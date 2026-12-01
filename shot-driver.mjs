// Screenshot driver for ORBIT HARVEST: serves repo/game on :8080, drives
// the headless Chrome shell over CDP, opens each ?shot= scene, waits for
// window.__shotReady, and saves a JPEG into repo/screenshots.
// Run: node shot-driver.mjs
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const REPO = '/home/hatch/workspace/teams/makefun/entries/best-arcade-game-20261201-2000/repo';
const CHROME = '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';
const DEBUG_PORT = 9223;
const SCENES = [
  { file: '1-title.jpg', scene: 'title' },
  { file: '2-play.jpg', scene: 'play' },
  { file: '3-surge.jpg', scene: 'surge' },
  { file: '4-over.jpg', scene: 'over' },
];

const server = spawn('node', ['serve.ts', '--port', '8080'], { cwd: REPO, stdio: 'ignore' });
const chrome = spawn(CHROME, [
  '--headless',
  '--no-sandbox',
  '--disable-gpu',
  '--hide-scrollbars',
  '--window-size=1280,720',
  `--remote-debugging-port=${DEBUG_PORT}`,
  'about:blank',
], { stdio: 'ignore' });

async function waitForDebugger() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
      if (res.ok) return;
    } catch { /* not up yet */ }
    await sleep(500);
  }
  throw new Error('chrome did not start');
}

async function openTab(url) {
  const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  if (!res.ok) throw new Error(`new tab failed: ${res.status}`);
  return res.json();
}

function connectDebugger(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    let nextId = 1;
    const pending = new Map();
    ws.onopen = () => resolve({
      send(method, params = {}) {
        return new Promise((res, rej) => {
          const id = nextId;
          nextId += 1;
          pending.set(id, { res, rej });
          ws.send(JSON.stringify({ id, method, params }));
        });
      },
      close() { ws.close(); },
    });
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        const entry = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) entry.rej(new Error(msg.error.message));
        else entry.res(msg.result);
      }
    };
    ws.onerror = (err) => reject(err);
  });
}

async function shoot(scene) {
  const tab = await openTab(`http://127.0.0.1:8080/?shot=${scene.scene}&seed=1`);
  const session = await connectDebugger(tab.webSocketDebuggerUrl);
  try {
    await session.send('Page.enable');
    await session.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    let ready = false;
    for (let i = 0; i < 100; i += 1) {
      const result = await session.send('Runtime.evaluate', { expression: 'window.__shotReady === true' });
      if (result?.result?.value === true) { ready = true; break; }
      await sleep(100);
    }
    if (!ready) throw new Error(`scene ${scene.scene} never became ready`);
    const state = await session.send('Runtime.evaluate', { expression: 'window.__shotState', returnByValue: true });
    console.log(`state ${scene.scene}:`, JSON.stringify(state?.result?.value));
    const image = await session.send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
    writeFileSync(`${REPO}/screenshots/${scene.file}`, Buffer.from(image.data, 'base64'));
    console.log(`saved ${scene.file} (${scene.scene})`);
  } finally {
    session.close();
    await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/close/${tab.id}`).catch(() => {});
  }
}

try {
  await waitForDebugger();
  await sleep(1500);
  for (const scene of SCENES) await shoot(scene);
  console.log('all screenshots done');
} finally {
  chrome.kill();
  server.kill();
}
process.exit(0);
