/**
 * sound.js
 * 1930s Retro Cartoon Swing / Big Band Jazz Sound Engine & Slapstick SFX
 * Zero-dependency Web Audio API synthesizer + optional local MP3 BGM drop-in support
 * (e.g., set settings.customBgmUrl = 'assets/audio/retro-swing.mp3').
 *
 * Strictly obeys browser autoplay policies: audio unlocks seamlessly on the first
 * user click/tap/keypress with zero console errors.
 */
window.SoundFX = (function () {
  let ctx = null;
  let masterGain = null;
  let sfxGain = null;
  let bgmGain = null;
  let unlocked = false;

  // BGM state
  let currentContext = 'home'; // 'home' | 'lobby' | 'setup' | 'game' | 'question'
  let bgmDucked = false;
  let bgmInterval = null;
  let bgmBeat = 0;
  let htmlAudioEl = null;
  let htmlAudioFailed = false;
  let noiseBuffer = null;

  function getSettings() {
    if (window.StorageService && typeof window.StorageService.getSettings === 'function') {
      return window.StorageService.getSettings();
    }
    return { sfxEnabled: true, soundEnabled: true, bgmEnabled: true, masterVolume: 0.45, customBgmUrl: '' };
  }

  function ensureAudioContext() {
    if (!unlocked) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      sfxGain = ctx.createGain();
      bgmGain = ctx.createGain();

      sfxGain.connect(masterGain);
      bgmGain.connect(masterGain);
      masterGain.connect(ctx.destination);
      syncGainLevels();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function getNoiseBuffer(ac) {
    if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) return noiseBuffer;
    const len = ac.sampleRate * 1.5;
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buf;
    return buf;
  }

  function isBgmAllowedNow() {
    const s = getSettings();
    if (!s.bgmEnabled) return false;
    // Play cozy Vintage Swing BGM on Home & Lobby only; silence during active questions/gameplay
    return currentContext === 'home' || currentContext === 'lobby';
  }

  function syncGainLevels() {
    const s = getSettings();
    const vol = Math.max(0, Math.min(1, typeof s.masterVolume === 'number' ? s.masterVolume : 0.45));

    if (masterGain && ctx) {
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(vol, now, 0.03);
    }
    if (sfxGain && ctx) {
      const now = ctx.currentTime;
      sfxGain.gain.cancelScheduledValues(now);
      sfxGain.gain.setTargetAtTime(s.sfxEnabled ? 1.0 : 0.0, now, 0.02);
    }
    if (bgmGain && ctx) {
      const now = ctx.currentTime;
      const targetBgm = !isBgmAllowedNow() ? 0.0 : bgmDucked ? 0.07 : 0.28;
      bgmGain.gain.cancelScheduledValues(now);
      bgmGain.gain.setTargetAtTime(targetBgm, now, 0.12);
    }

    if (htmlAudioEl) {
      const targetHtmlVol = !isBgmAllowedNow() ? 0.0 : vol * (bgmDucked ? 0.08 : 0.34);
      htmlAudioEl.volume = Math.max(0, Math.min(1, targetHtmlVol));
      if (isBgmAllowedNow() && unlocked && htmlAudioEl.paused && !htmlAudioFailed) {
        htmlAudioEl.play().catch(() => {});
      } else if (!isBgmAllowedNow() && !htmlAudioEl.paused) {
        htmlAudioEl.pause();
      }
    }
  }

  // ==================== LOW-LEVEL SYNTH PRIMITIVES ====================
  function tone(freq, duration, type = 'triangle', volume = 0.16, delay = 0, targetBus = null) {
    const s = getSettings();
    if (!targetBus && !s.sfxEnabled) return;
    const ac = ensureAudioContext();
    if (!ac) return;

    const bus = targetBus || sfxGain;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freq), now);

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(0.03, duration));

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function glide(startFreq, endFreq, duration, type = 'sine', volume = 0.18, delay = 0, exp = true) {
    const s = getSettings();
    if (!s.sfxEnabled) return;
    const ac = ensureAudioContext();
    if (!ac) return;

    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, startFreq), now);
    if (exp) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    } else {
      osc.frequency.linearRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function noiseBurst(duration, { filterType = 'bandpass', freq = 1000, endFreq = null, q = 1.2, volume = 0.15, delay = 0, bus = null } = {}) {
    const s = getSettings();
    if (!bus && !s.sfxEnabled) return;
    const ac = ensureAudioContext();
    if (!ac) return;

    const now = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = getNoiseBuffer(ac);

    const filter = ac.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    filter.Q.value = q;

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus || sfxGain);
    src.start(now);
    src.stop(now + duration + 0.03);
  }

  function brassNote(freq, duration, volume = 0.13, delay = 0, bus = null) {
    const s = getSettings();
    if (!bus && !s.sfxEnabled) return;
    const ac = ensureAudioContext();
    if (!ac) return;

    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const filter = ac.createBiquadFilter();
    const gain = ac.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    // Warm 1930s muted brass envelope
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 2.2, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 4.5, now + 0.04);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.9, now + duration);
    filter.Q.value = 2.0;

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(volume * 0.72, now + duration * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus || sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  // ==================== 1930s VINTAGE CARTOON SWING BGM LOOP ====================
  // 16-beat playful C6 -> A7 -> Dm7 -> G7 Ragtime / Big Band Walking Swing loop
  const WALKING_BASS = [
    130.81, 164.81, 196.00, 220.00, // C3 E3 G3 A3
    220.00, 196.00, 174.61, 164.81, // A3 G3 F3 E3
    146.83, 174.61, 220.00, 246.94, // D3 F3 A3 B3
    196.00, 164.81, 146.83, 123.47  // G3 E3 D3 B2
  ];
  // Syncopated jaunty 1930s cartoon melody (null = rest)
  const SWING_MELODY = [
    523.25, null, 659.25, 587.33,
    523.25, 440.00, null, 392.00,
    440.00, null, 587.33, 523.25,
    493.88, 392.00, 440.00, 493.88
  ];
  // Warm comping chords on off-beats
  const COMP_CHORDS = {
    1: [261.63, 329.63, 392.00, 440.00], // C6
    5: [220.00, 277.18, 329.63, 392.00], // A7
    9: [293.66, 349.23, 440.00, 523.25], // Dm7
    13: [246.94, 349.23, 392.00, 493.88] // G7
  };

  function scheduleSwingBeat() {
    if (!unlocked || !isBgmAllowedNow()) return;
    const ac = ensureAudioContext();
    if (!ac || !bgmGain) return;

    const step = bgmBeat % 16;
    const beatDur = 0.39; // ~154 BPM joyful cartoon swing

    // 1. Walking upright bass (warm plucked triangle)
    tone(WALKING_BASS[step], beatDur * 0.82, 'triangle', 0.24, 0, bgmGain);

    // 2. Brushed jazz ride cymbal swing ("ting ... ting-a-ting")
    noiseBurst(0.055, { filterType: 'highpass', freq: 5200, q: 0.9, volume: 0.055, delay: 0, bus: bgmGain });
    if (step % 2 === 1) {
      // Classic swing triplet skip note (2/3 of beat)
      noiseBurst(0.045, { filterType: 'highpass', freq: 5800, q: 1.1, volume: 0.042, delay: beatDur * 0.66, bus: bgmGain });
    }

    // 3. Soft muted brass comp chord on beats 2 & 4
    if (COMP_CHORDS[step]) {
      COMP_CHORDS[step].forEach((f) => {
        brassNote(f, 0.14, 0.032, 0.02, bgmGain);
      });
    }

    // 4. Playful vintage clarinet / muted horn melody
    const mel = SWING_MELODY[step];
    if (mel) {
      const swingOffset = step % 2 === 1 ? 0.04 : 0;
      brassNote(mel, 0.22, 0.068, swingOffset, bgmGain);
    }

    bgmBeat = (bgmBeat + 1) % 16;
  }

  function startBgmLoop() {
    if (!unlocked || !isBgmAllowedNow()) return;
    const s = getSettings();

    // Support optional local audio file drop-in (e.g. assets/audio/retro-swing.mp3)
    if (s.customBgmUrl && !htmlAudioFailed) {
      stopSynthBgm();
      if (!htmlAudioEl || htmlAudioEl.dataset.src !== s.customBgmUrl) {
        htmlAudioEl = new Audio(s.customBgmUrl);
        htmlAudioEl.dataset.src = s.customBgmUrl;
        htmlAudioEl.loop = true;
        htmlAudioEl.addEventListener('error', () => {
          htmlAudioFailed = true;
          startSynthBgm();
        });
      }
      syncGainLevels();
      htmlAudioEl.play().catch(() => {});
      return;
    }

    startSynthBgm();
  }

  function startSynthBgm() {
    ensureAudioContext();
    syncGainLevels();
    if (bgmInterval) return;
    scheduleSwingBeat();
    bgmInterval = setInterval(scheduleSwingBeat, 390);
  }

  function stopSynthBgm() {
    if (bgmInterval) {
      clearInterval(bgmInterval);
      bgmInterval = null;
    }
  }

  function updateBgmPlayback() {
    syncGainLevels();
    if (!unlocked) return;
    if (isBgmAllowedNow()) {
      startBgmLoop();
    } else {
      stopSynthBgm();
      if (htmlAudioEl && !htmlAudioEl.paused) htmlAudioEl.pause();
    }
  }

  // ==================== FIRST-GESTURE AUTOPLAY UNLOCK ====================
  function unlock() {
    if (!unlocked) {
      unlocked = true;
      ensureAudioContext();
      updateBgmPlayback();
    } else if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  if (typeof document !== 'undefined') {
    const onFirstGesture = () => {
      unlock();
      document.removeEventListener('pointerdown', onFirstGesture);
      document.removeEventListener('keydown', onFirstGesture);
    };
    document.addEventListener('pointerdown', onFirstGesture, { passive: true });
    document.addEventListener('keydown', onFirstGesture, { passive: true });
  }

  // ==================== 1930s CARTOON TRANSITION JINGLES & SLAPSTICK SFX ====================
  function playSwingPickup(delay = 0) {
    // Upbeat 1930s Big Band 4-note pickup!
    brassNote(261.63, 0.11, 0.11, delay);
    brassNote(329.63, 0.11, 0.12, delay + 0.10);
    brassNote(392.00, 0.12, 0.13, delay + 0.20);
    brassNote(523.25, 0.24, 0.15, delay + 0.30);
    tone(130.81, 0.22, 'triangle', 0.16, delay + 0.30);
  }

  function transitionStartGame() {
    unlock();
    if (!getSettings().sfxEnabled) return;
    // 1. Upbeat swing fanfare + cartoon gravity drop whoosh
    playSwingPickup(0);
    glide(680, 150, 0.34, 'triangle', 0.14, 0.12);
    // 2. Gentle ocean wave swell
    noiseBurst(0.85, { filterType: 'bandpass', freq: 340, endFreq: 860, q: 1.4, volume: 0.15, delay: 0.42 });
    // 3. Big wave surge + descending Slide Whistle + cartoon water bubbles!
    noiseBurst(0.75, { filterType: 'bandpass', freq: 420, endFreq: 1350, q: 1.1, volume: 0.20, delay: 1.38 });
    glide(1280, 230, 0.56, 'sine', 0.19, 1.42);
    // Bloop-bloop-bloop rising air bubbles
    const bubbleTimes = [1.52, 1.66, 1.78, 1.92, 2.04];
    bubbleTimes.forEach((t, i) => {
      const base = 310 + i * 75;
      glide(base, base * 1.95, 0.09, 'sine', 0.14, t);
    });
  }

  function transitionCharades() {
    unlock();
    if (!getSettings().sfxEnabled) return;
    // 1. Quick playful swing bounce
    brassNote(392.00, 0.09, 0.11, 0.04);
    brassNote(493.88, 0.09, 0.12, 0.14);
    // 2. Energetic "Siuuu" jump swoosh + landing thump
    glide(260, 860, 0.28, 'sine', 0.17, 0.38);
    tone(110, 0.14, 'triangle', 0.22, 0.68);
    // 3. Comic speech bubble pop ("ميسي!")
    glide(380, 820, 0.08, 'sine', 0.17, 1.05);
    // 4. Classic Sad Trombone (Wah-Wah-Wah-Waaaaah) + Cartoon Sigh exhale
    brassNote(311.13, 0.19, 0.14, 1.34); // Eb4
    brassNote(293.66, 0.19, 0.14, 1.54); // D4
    brassNote(277.18, 0.19, 0.14, 1.74); // Db4
    glide(261.63, 218.0, 0.48, 'sawtooth', 0.10, 1.94); // C4 drooping down
    // Airy cartoon sigh puff ("هااااه...")
    noiseBurst(0.50, { filterType: 'bandpass', freq: 1100, endFreq: 420, q: 2.0, volume: 0.13, delay: 1.48 });
  }

  function transitionSeenJeem() {
    unlock();
    if (!getSettings().sfxEnabled) return;
    // 1. Enthusiastic teacher swing intro + wooden pointer taps on 200 & 400
    playSwingPickup(0);
    tone(920, 0.045, 'square', 0.12, 0.44);
    tone(1060, 0.045, 'square', 0.12, 0.68);
    // 2. Comic Wrong Answer Buzzer (red X)
    tone(148, 0.34, 'sawtooth', 0.15, 0.94);
    tone(156, 0.34, 'sawtooth', 0.15, 0.94);
    // 3. Snappy cartoon chalkboard smash & splintering wood!
    noiseBurst(0.28, { filterType: 'bandpass', freq: 1450, endFreq: 380, q: 0.9, volume: 0.28, delay: 1.42 });
    tone(420, 0.07, 'square', 0.18, 1.43);
    tone(250, 0.09, 'sawtooth', 0.18, 1.48);
    tone(610, 0.06, 'triangle', 0.15, 1.53);
    // 4. Grumpy fast stomp footsteps walking off-screen
    [1.76, 1.92, 2.08, 2.22].forEach((t, idx) => {
      tone(135 - idx * 6, 0.08, 'triangle', 0.17, t);
    });
  }

  function transitionTop10() {
    unlock();
    if (!getSettings().sfxEnabled) return;
    // 1. Proud Big Band trumpet fanfare
    brassNote(392.00, 0.11, 0.12, 0.04);
    brassNote(523.25, 0.11, 0.13, 0.15);
    brassNote(659.25, 0.12, 0.14, 0.26);
    brassNote(783.99, 0.28, 0.15, 0.38);
    // 2. Classic Falling Whistle as giant golden "10" plummets
    glide(1520, 240, 0.44, 'sine', 0.18, 0.72);
    // 3. Elastic Cartoon Boing on squash impact + spinning dizzy stars chimes!
    tone(95, 0.14, 'triangle', 0.24, 1.16);
    glide(150, 440, 0.16, 'triangle', 0.20, 1.17);
    glide(440, 210, 0.14, 'triangle', 0.17, 1.33);
    glide(210, 380, 0.16, 'triangle', 0.14, 1.47);
    // Spinning dizzy star twinkles
    [1.36, 1.52, 1.68, 1.84, 2.00].forEach((t, i) => {
      tone(1046.5 + (i % 3) * 240, 0.11, 'sine', 0.11, t);
    });
  }

  // ==================== PUBLIC API ====================
  return {
    unlock,
    setScreenContext(view) {
      currentContext = view || 'home';
      updateBgmPlayback();
    },
    duckBgm(isDucked) {
      bgmDucked = !!isDucked;
      syncGainLevels();
    },
    refreshAudioSettings() {
      htmlAudioFailed = false;
      updateBgmPlayback();
    },
    toggleBgm() {
      unlock();
      const s = getSettings();
      const next = !s.bgmEnabled;
      window.StorageService.saveSettings({ bgmEnabled: next });
      updateBgmPlayback();
      return next;
    },
    toggleSfx() {
      unlock();
      const s = getSettings();
      const next = !s.sfxEnabled;
      window.StorageService.saveSettings({ sfxEnabled: next, soundEnabled: next });
      syncGainLevels();
      if (next) tone(620, 0.07, 'triangle', 0.13);
      return next;
    },
    setMasterVolume(vol01) {
      unlock();
      const clean = Math.max(0, Math.min(1, Number(vol01) || 0));
      window.StorageService.saveSettings({ masterVolume: clean });
      syncGainLevels();
      return clean;
    },

    // Retro Cartoon Transition Jingles & Slapstick SFX
    transitionStartGame,
    transitionCharades,
    transitionSeenJeem,
    transitionTop10,

    // Gentle soft category selection SFX (quiet, cozy, non-fatiguing for rapid clicking)
    selectCat() {
      unlock();
      if (!getSettings().sfxEnabled) return;
      glide(440, 560, 0.065, 'sine', 0.048, 0);
    },
    deselectCat() {
      unlock();
      if (!getSettings().sfxEnabled) return;
      glide(440, 340, 0.055, 'sine', 0.036, 0);
    },

    // Classic Gameplay SFX (Preserved & Volume-Aware)
    click() {
      unlock();
      tone(480, 0.045, 'sine', 0.055);
    },
    reveal() {
      unlock();
      brassNote(523.25, 0.11, 0.14, 0);
      brassNote(659.25, 0.13, 0.14, 0.08);
      brassNote(783.99, 0.22, 0.16, 0.16);
    },
    wrong() {
      unlock();
      tone(215, 0.16, 'sawtooth', 0.13, 0);
      tone(152, 0.28, 'sawtooth', 0.13, 0.13);
    },
    tick() {
      unlock();
      tone(880, 0.04, 'sine', 0.075);
    },
    timeout() {
      unlock();
      tone(330, 0.18, 'sawtooth', 0.14, 0);
      tone(262, 0.18, 'sawtooth', 0.14, 0.18);
      tone(196, 0.36, 'sawtooth', 0.15, 0.36);
    },
    win() {
      unlock();
      brassNote(523.25, 0.12, 0.15, 0);
      brassNote(659.25, 0.12, 0.15, 0.10);
      brassNote(783.99, 0.12, 0.16, 0.20);
      brassNote(1046.5, 0.38, 0.18, 0.30);
    },
    lifeline() {
      unlock();
      tone(440, 0.09, 'sine', 0.14, 0);
      tone(660, 0.12, 'triangle', 0.14, 0.08);
      tone(880, 0.18, 'triangle', 0.15, 0.16);
    },
    trap() {
      unlock();
      tone(480, 0.13, 'sawtooth', 0.17, 0);
      tone(340, 0.15, 'sawtooth', 0.18, 0.11);
      tone(210, 0.18, 'sawtooth', 0.19, 0.23);
      tone(115, 0.42, 'square', 0.17, 0.36);
    }
  };
})();
