// NOVA DRIFT — synthesised sound effects. No audio files: every blip is a
// small WebAudio oscillator (or a burst of filtered noise) built on the fly.
// The context is created lazily on the first user gesture, so loading the page
// never needs audio permission, and headless runs stay silent and safe.
export function makeSoundBank() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensureContext() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
    } catch (_e) {
      ctx = null;
    }
    return ctx;
  }

  // Called from the first real gesture (key, click) so the context may start.
  function unlock() {
    const c = ensureContext();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  }

  function tone({ freq, slideTo, seconds, type, gain, delay }) {
    if (muted) return;
    const c = ensureContext();
    if (!c || !master) return;
    try {
      const t0 = c.currentTime + (delay || 0);
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + seconds);
      g.gain.setValueAtTime(gain || 0.2, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + seconds + 0.02);
    } catch (_e) {
      // Sound is garnish: never let it break the game.
    }
  }

  function noiseBurst({ seconds, gain, cutoff }) {
    if (muted) return;
    const c = ensureContext();
    if (!c || !master) return;
    try {
      const len = Math.max(1, Math.floor(c.sampleRate * seconds));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff || 1200;
      const g = c.createGain();
      g.gain.value = gain || 0.25;
      src.connect(filter);
      filter.connect(g);
      g.connect(master);
      src.start();
    } catch (_e) {
      // See above.
    }
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    shoot() {
      tone({ freq: 920, slideTo: 420, seconds: 0.07, type: 'square', gain: 0.10 });
    },
    explosion() {
      noiseBurst({ seconds: 0.28, gain: 0.30, cutoff: 900 });
      tone({ freq: 170, slideTo: 38, seconds: 0.26, type: 'sawtooth', gain: 0.20 });
    },
    hit() {
      noiseBurst({ seconds: 0.35, gain: 0.34, cutoff: 500 });
      tone({ freq: 120, slideTo: 30, seconds: 0.4, type: 'sawtooth', gain: 0.26 });
    },
    pickup() {
      tone({ freq: 660, seconds: 0.09, type: 'sine', gain: 0.22 });
      tone({ freq: 990, seconds: 0.12, type: 'sine', gain: 0.22, delay: 0.08 });
    },
    graze() {
      tone({ freq: 1900, slideTo: 2400, seconds: 0.05, type: 'sine', gain: 0.12 });
    },
    waveClear() {
      tone({ freq: 523, seconds: 0.12, type: 'triangle', gain: 0.22 });
      tone({ freq: 659, seconds: 0.12, type: 'triangle', gain: 0.22, delay: 0.1 });
      tone({ freq: 784, seconds: 0.2, type: 'triangle', gain: 0.24, delay: 0.2 });
    },
    gameOver() {
      tone({ freq: 392, seconds: 0.22, type: 'triangle', gain: 0.22 });
      tone({ freq: 311, seconds: 0.22, type: 'triangle', gain: 0.22, delay: 0.2 });
      tone({ freq: 233, seconds: 0.45, type: 'triangle', gain: 0.24, delay: 0.4 });
    },
    shieldPop() {
      tone({ freq: 300, slideTo: 900, seconds: 0.14, type: 'sine', gain: 0.2 });
    },
  };
}
