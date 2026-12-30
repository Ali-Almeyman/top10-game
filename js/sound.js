/**
 * sound.js
 * Zero-dependency Web Audio API retro Neo-Brutalist sound effects.
 */
window.SoundFX = (function () {
  let ctx = null;

  function getCtx() {
    if (!window.StorageService.getSettings().soundEnabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = 'triangle', volume = 0.14, delay = 0) {
    const ac = getCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    click() {
      tone(520, 0.06, 'square', 0.06);
    },
    reveal() {
      tone(523.25, 0.11, 'triangle', 0.14, 0);
      tone(659.25, 0.14, 'triangle', 0.14, 0.08);
      tone(783.99, 0.22, 'triangle', 0.15, 0.16);
    },
    wrong() {
      tone(220, 0.16, 'sawtooth', 0.13, 0);
      tone(155, 0.28, 'sawtooth', 0.13, 0.13);
    },
    tick() {
      tone(880, 0.04, 'sine', 0.06);
    },
    timeout() {
      tone(330, 0.18, 'sawtooth', 0.14, 0);
      tone(262, 0.18, 'sawtooth', 0.14, 0.18);
      tone(196, 0.36, 'sawtooth', 0.15, 0.36);
    },
    win() {
      tone(523.25, 0.12, 'triangle', 0.15, 0);
      tone(659.25, 0.12, 'triangle', 0.15, 0.10);
      tone(783.99, 0.12, 'triangle', 0.15, 0.20);
      tone(1046.5, 0.35, 'triangle', 0.18, 0.30);
    },
    lifeline() {
      tone(440, 0.09, 'sine', 0.13, 0);
      tone(660, 0.12, 'sine', 0.13, 0.08);
      tone(880, 0.18, 'sine', 0.14, 0.16);
    },
    trap() {
      // Dramatic descending alarm siren + heavy bass thud for Forbidden Word trap
      tone(480, 0.13, 'sawtooth', 0.17, 0);
      tone(340, 0.15, 'sawtooth', 0.18, 0.11);
      tone(210, 0.18, 'sawtooth', 0.19, 0.23);
      tone(115, 0.42, 'square', 0.17, 0.36);
    }
  };
})();
