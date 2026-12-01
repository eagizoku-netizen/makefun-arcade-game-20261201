// Synthesized sound effects through WebAudio — no audio files, no
// network. The context is created lazily on the first user gesture, so
// the page stays silent until the player interacts.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  /** Play one short oscillator blip. `type` is an oscillator waveform. */
  function tone(frequency, duration, type, gainValue, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    }
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    collect(comboStep) {
      tone(520 + comboStep * 60, 0.12, 'sine', 0.16, 880 + comboStep * 60);
    },
    gold() {
      tone(660, 0.1, 'triangle', 0.2, 990);
      tone(990, 0.16, 'triangle', 0.16, 1320);
    },
    hit() {
      tone(160, 0.3, 'sawtooth', 0.22, 55);
    },
    wave() {
      tone(392, 0.09, 'square', 0.1);
      tone(523, 0.14, 'square', 0.1, 784);
    },
    over() {
      tone(392, 0.22, 'triangle', 0.18, 311);
      tone(311, 0.3, 'triangle', 0.18, 233);
      tone(233, 0.5, 'triangle', 0.16, 116);
    },
  };
}
