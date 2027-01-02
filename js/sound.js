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
    brassNote(392.00, 0.09, 0.10, 0.04);
    brassNote(493.88, 0.09, 0.11, 0.14);
    // 2. Energetic "Siuuu!" jump swoosh + landing thump + «سييي!» bubble pop
    glide(260, 860, 0.28, 'sine', 0.16, 0.34);
    tone(110, 0.14, 'triangle', 0.20, 0.62);
    glide(420, 880, 0.08, 'sine', 0.14, 0.58);
    // 3. Comic speech bubble pop ("ميسي!")
    glide(360, 790, 0.08, 'sine', 0.16, 1.08);
    // 4. Classic Sad Trombone + Cartoon Sigh exhale ("هااااه...")
    brassNote(311.13, 0.17, 0.13, 1.32);
    brassNote(293.66, 0.17, 0.13, 1.50);
    brassNote(277.18, 0.17, 0.13, 1.68);
    glide(261.63, 215.0, 0.36, 'sawtooth', 0.09, 1.85);
    noiseBurst(0.42, { filterType: 'bandpass', freq: 1100, endFreq: 420, q: 2.0, volume: 0.12, delay: 1.44 });
    // 5. Heavy Theater Curtain swoosh SHUT (1.92s) then grand swoosh OPEN (2.48s)
    noiseBurst(0.44, { filterType: 'bandpass', freq: 520, endFreq: 260, q: 1.6, volume: 0.16, delay: 1.92 });
    noiseBurst(0.56, { filterType: 'bandpass', freq: 280, endFreq: 780, q: 1.4, volume: 0.18, delay: 2.48 });
    brassNote(523.25, 0.12, 0.10, 2.62);
    brassNote(659.25, 0.18, 0.11, 2.74);
  }

  function transitionSeenJeem() {
    unlock();
    if (!getSettings().sfxEnabled) return;
    // 1. Quick playful teacher pickup
    brassNote(392.00, 0.08, 0.09, 0.04);
    brassNote(523.25, 0.08, 0.10, 0.13);
    // 2. THREE rapid escalating Wrong-Answer Buzzers (0.40s, 0.86s, 1.32s)
    // Wrong #1
    tone(155, 0.20, 'sawtooth', 0.12, 0.40);
    tone(162, 0.20, 'sawtooth', 0.11, 0.40);
    // Wrong #2 (slightly sharper & louder)
    tone(145, 0.22, 'sawtooth', 0.14, 0.86);
    tone(153, 0.22, 'sawtooth', 0.13, 0.86);
    // Wrong #3 (double rage alarm + steam hiss!)
    tone(132, 0.26, 'sawtooth', 0.16, 1.32);
    tone(142, 0.26, 'square', 0.13, 1.32);
    noiseBurst(0.24, { filterType: 'highpass', freq: 2100, endFreq: 1200, q: 1.4, volume: 0.12, delay: 1.44 });
    // 3. MASSIVE Full-Screen Cartoon Explosion & Shattering Shards (1.85s!)
    tone(88, 0.34, 'triangle', 0.28, 1.85);
    glide(180, 46, 0.38, 'sawtooth', 0.20, 1.85);
    noiseBurst(0.54, { filterType: 'bandpass', freq: 1650, endFreq: 260, q: 0.8, volume: 0.30, delay: 1.85 });
    // Flying glass/wood shard crackles
    [1.88, 1.94, 2.01, 2.09, 2.18].forEach((t, i) => {
      tone(520 + i * 115, 0.06, 'triangle', 0.13, t);
    });
  }

  function transitionTop10() {
    unlock();
    if (!getSettings().sfxEnabled) return;
    // 1. Confident swing pickup
    brassNote(392.00, 0.08, 0.09, 0.04);
    brassNote(523.25, 0.08, 0.10, 0.13);
    // 2. THREE rapid Forbidden Stamp thumps & buzzers (0.38s, 0.84s, 1.30s)
    // Forbidden #1
    tone(175, 0.18, 'square', 0.11, 0.38);
    tone(110, 0.10, 'triangle', 0.16, 0.38);
    // Forbidden #2
    tone(155, 0.20, 'square', 0.13, 0.84);
    tone(98, 0.12, 'triangle', 0.18, 0.84);
    // Forbidden #3 (urgent double buzz!)
    tone(135, 0.24, 'sawtooth', 0.15, 1.30);
    tone(142, 0.24, 'square', 0.13, 1.30);
    // 3. Classic Falling Whistle as giant heavy golden "10" plummets (1.56s -> 1.88s)
    glide(1560, 230, 0.34, 'sine', 0.18, 1.56);
    // 4. Heavy Cartoon Boing Squash Impact + dizzy stars chimes (1.88s)
    tone(88, 0.18, 'triangle', 0.26, 1.88);
    glide(140, 410, 0.16, 'triangle', 0.20, 1.89);
    glide(410, 195, 0.14, 'triangle', 0.16, 2.04);
    [1.96, 2.08, 2.20].forEach((t, i) => {
      tone(1046.5 + i * 240, 0.09, 'sine', 0.10, t);
    });
    // 5. Heavy downward slide/fold swoosh as the giant "10" drags the whole screen down (2.25s -> 2.95s)
    glide(540, 95, 0.62, 'triangle', 0.17, 2.25);
    noiseBurst(0.55, { filterType: 'lowpass', freq: 950, endFreq: 220, q: 1.0, volume: 0.15, delay: 2.25 });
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
