/**
 * transitions.js
 * 1930s Retro Cartoon / Cuphead-Inspired Comedic Scene Transitions for «لمّة»
 * STRICTLY uses official transparent PNG poses from `assets/characters/*.png`
 * (ZERO manual SVG character drawings!). Motion driven by GPU-accelerated CSS
 * Squash & Stretch, Frame-Swapping, and subtle Camera Zoom-in (scale 1 -> 1.06).
 *
 * Scenes (2.4s - 2.6s max, click anywhere or Escape to skip):
 *  1. Start Game: Gravity drop -> Mascot chilling on floatie (floating.png) -> Giant emerald wave surge + bubbles
 *  2. Charades: Mascot Siuuu jump (siuuu.png) with «سييي!» bubble -> Buddy shouts «ميسي!» -> Shocked sigh «هااااه...»
 *  3. Seen Jeem: Mascot explaining 200/400/600 board (pointing.png) -> Red ❌ -> Smashes chalkboard & stomps off (angry-back.png)
 *  4. Top 10 (3-stage storyboard): Pointing eagerly -> Red «كلمة محجوبة» block explodes + shocked.png -> angry-back.png stomps away
 */
window.CartoonTransitions = (function () {
  let activeTimer = null;
  let activeCleanup = null;
  const videoCache = {};

  function getSettings() {
    if (window.StorageService && typeof window.StorageService.getSettings === 'function') {
      return window.StorageService.getSettings();
    }
    return { transitionsEnabled: true, sfxEnabled: true, masterVolume: 0.45 };
  }

  function isEnabled() {
    return getSettings().transitionsEnabled !== false;
  }

  function preloadVideo(src) {
    if (!src || typeof document === 'undefined') return null;
    if (videoCache[src]) return videoCache[src];
    const v = document.createElement('video');
    v.src = src;
    v.preload = 'auto';
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.muted = true;
    v.load();
    videoCache[src] = v;
    return v;
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
      const modes = window.GAME_MODES || {};
      Object.values(modes).forEach((m) => {
        if (m && m.transitionVideo) preloadVideo(m.transitionVideo);
      });
    });
  }

  function getOverlay() {
    let el = document.getElementById('cartoonTransitionOverlay');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cartoonTransitionOverlay';
      el.className = 'ct-overlay';
      el.hidden = true;
      document.body.appendChild(el);
    }
    return el;
  }

  // ==================== SCENE 1: «ابدأ اللعب» (FLOATIE -> GIANT WAVE SURGE & BUBBLES) ====================
  function buildStartGameHTML() {
    return `
      <div class="ct-camera ct-scene-start">
        <div class="ct-halftone"></div>
        <div class="ct-stage ct-start-stage">
          <div class="ct-sun-glow"></div>

          <!-- Layered Cartoon Emerald Waves (CSS/SVG background only, mascot is official PNG!) -->
          <svg class="ct-wave-svg ct-wave-back" viewBox="0 0 1440 420" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,110 Q180,55 360,110 T720,110 T1080,110 T1440,110 L1440,420 L0,420 Z"
                  fill="#2D7E72" stroke="#1E564E" stroke-width="6"/>
          </svg>

          <!-- Official Mascot Floating Peacefully on Swim Ring with Cold Drink & Umbrella -->
          <div class="ct-floater-wrap">
            <img class="ct-char-img ct-floater-img" src="assets/characters/floating.png" alt="لمّة على العوامة" style="object-fit: contain" />
          </div>

          <svg class="ct-wave-svg ct-wave-front" viewBox="0 0 1440 360" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,95 Q180,40 360,95 T720,95 T1080,95 T1440,95 L1440,360 L0,360 Z"
                  fill="#1E564E" stroke="#11372F" stroke-width="7"/>
            <path d="M20,115 Q200,62 380,115 T740,115 T1100,115 T1420,115"
                  fill="none" stroke="#FAF6EE" stroke-width="5" stroke-linecap="round" opacity="0.4"/>
          </svg>

          <!-- Sudden Giant Surge Wave swallowing the screen + rising air bubbles -->
          <div class="ct-surge-wall">
            <svg class="ct-surge-crest" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0,95 Q180,15 360,95 T720,95 T1080,95 T1440,95 L1440,160 L0,160 Z"
                    fill="#1E564E" stroke="#11372F" stroke-width="8"/>
              <path d="M0,102 Q180,22 360,102 T720,102 T1080,102 T1440,102"
                    fill="none" stroke="#FAF6EE" stroke-width="11" stroke-linecap="round"/>
            </svg>
            <div class="ct-surge-body">
              <span class="ct-bubble-dot b1"></span>
              <span class="ct-bubble-dot b2"></span>
              <span class="ct-bubble-dot b3"></span>
              <span class="ct-bubble-dot b4"></span>
              <span class="ct-bubble-dot b5"></span>
              <span class="ct-bubble-dot b6"></span>
              <span class="ct-bubble-dot b7"></span>
              <span class="ct-bubble-dot b8"></span>
            </div>
          </div>
        </div>

        <div class="ct-caption-pill">🌊 تجهّزوا… انطلاق المباراة!</div>
        <button type="button" class="ct-skip-pill">اضغط في أي مكان للتخطي ⏭</button>
      </div>
    `;
  }

  // ==================== SCENE 2: «ولا كلمة» (SIUUU + «سييي!» -> «ميسي!» -> SHOCKED SIGH «هااااه...») ====================
  function buildCharadesHTML() {
    return `
      <div class="ct-camera ct-scene-charades">
        <div class="ct-halftone"></div>
        <div class="ct-stage ct-charades-stage">
          <div class="ct-stage-floor"></div>

          <!-- Left: 3 Official-Style Cartoon Audience Spectators -->
          <div class="ct-audience-row">
            <div class="ct-spectator spec-1">
              <img class="ct-char-img" src="assets/characters/thinking.png" alt="مشاهد 1" style="object-fit: contain" />
            </div>
            <div class="ct-spectator spec-2">
              <div class="ct-comic-bubble ct-messi-bubble">ميسي!</div>
              <img class="ct-char-img spec-2-idle" src="assets/characters/thinking.png" alt="مشاهد 2" style="object-fit: contain" />
              <img class="ct-char-img spec-2-shout" src="assets/characters/happy.png" alt="مشاهد يجاوب" style="object-fit: contain" />
            </div>
            <div class="ct-spectator spec-3">
              <img class="ct-char-img" src="assets/characters/happy.png" alt="مشاهد 3" style="object-fit: contain" />
            </div>
          </div>

          <!-- Right: Our Official Mascot Frame-Swapping (siuuu.png + «سييي!» -> shocked/thinking + «هااااه...») -->
          <div class="ct-actor-spot">
            <div class="ct-comic-bubble ct-siuuu-bubble">سييي!</div>
            <img class="ct-char-img ct-actor-siuuu" src="assets/characters/siuuu.png" alt="احتفالية سييي" style="object-fit: contain" />

            <div class="ct-sigh-cloud-box">هااااه...</div>
            <img class="ct-char-img ct-actor-sigh" src="assets/characters/shocked.png" alt="صدمة وخيبة أمل" style="object-fit: contain" />
          </div>
        </div>

        <div class="ct-caption-pill">🤫 ولا كلمة — مثّلها صح ولا تنصدم!</div>
        <button type="button" class="ct-skip-pill">اضغط في أي مكان للتخطي ⏭</button>
      </div>
    `;
  }

  // ==================== SCENE 3: «سؤال وجواب» (POINTING -> RED ❌ -> SMASHES BOARD -> ANGRY-BACK WALK OFF) ====================
  function buildSeenJeemHTML() {
    return `
      <div class="ct-camera ct-scene-qa">
        <div class="ct-halftone"></div>
        <div class="ct-stage ct-qa-stage">
          <div class="ct-stage-floor qa-floor"></div>

          <!-- Right/Center: Official 200 / 400 / 600 Trivia Board (Shatters at 1.42s!) -->
          <div class="ct-qa-board-wrap">
            <div class="ct-qa-board-intact">
              <div class="ct-qa-board-head">لوحة الأسئلة</div>
              <div class="ct-qa-board-grid">
                <span class="ct-qtile t200">200</span><span class="ct-qtile t200">200</span><span class="ct-qtile t200">200</span>
                <span class="ct-qtile t400">400</span><span class="ct-qtile t400">400</span><span class="ct-qtile t400">400</span>
                <span class="ct-qtile t600">600</span><span class="ct-qtile t600">600</span><span class="ct-qtile t600">600</span>
              </div>
              <div class="ct-red-x-badge">✕</div>
            </div>

            <!-- Shattered flying cartoon board fragments -->
            <div class="ct-qa-shards-wrap" aria-hidden="true">
              <div class="ct-shard-piece s1">200</div>
              <div class="ct-shard-piece s2">400</div>
              <div class="ct-shard-piece s3">600</div>
              <div class="ct-shard-piece s4">✕</div>
              <div class="ct-shard-piece s5"></div>
              <div class="ct-smash-flash">💥</div>
            </div>
          </div>

          <!-- Left: Official Mascot Frame-Swapping (pointing.png -> shocked.png -> angry-back.png stomping off!) -->
          <div class="ct-qa-mascot-actor">
            <img class="ct-char-img ct-qa-pose-point" src="assets/characters/pointing.png" alt="يشرح على السبورة" style="object-fit: contain" />
            <img class="ct-char-img ct-qa-pose-shock" src="assets/characters/shocked.png" alt="انصدم من الخطأ" style="object-fit: contain" />
            <img class="ct-char-img ct-qa-pose-angry" src="assets/characters/angry-back.png" alt="معصب ويمشي" style="object-fit: contain" />
          </div>
        </div>

        <div class="ct-caption-pill">💬 سؤال وجواب — ركّز قبل ما تكسر السبورة!</div>
        <button type="button" class="ct-skip-pill">اضغط في أي مكان للتخطي ⏭</button>
      </div>
    `;
  }

  // ==================== SCENE 4: «توب 10» (3-STAGE STORYBOARD: TRY -> RED «كلمة محجوبة» BLOCK + SHOCKED -> ANGRY-BACK WALK OFF) ====================
  function buildTop10HTML() {
    const rows = Array.from({ length: 10 }, (_, idx) => {
      const n = idx + 1;
      const cls = n === 1 ? 'r-gold' : n === 10 ? 'r-rose' : '';
      return `<div class="ct-t10-row ${cls}"><span class="ct-t10-num">${n}</span><span class="ct-t10-bar"></span></div>`;
    }).join('');

    return `
      <div class="ct-camera ct-scene-top10">
        <div class="ct-halftone"></div>
        <div class="ct-stage ct-t10-stage">
          <div class="ct-stage-floor"></div>

          <!-- Official Top 10 Ranking Board + Exploding Red «كلمة محجوبة» Block! -->
          <div class="ct-t10-board-card">
            <div class="ct-t10-board-title">توب 10</div>
            <div class="ct-t10-rows">${rows}</div>
            <!-- Stage 2: Exploding Red Forbidden Word Block -->
            <div class="ct-t10-block-popup">
              <div class="ct-t10-block-spikes"></div>
              <div class="ct-t10-block-inner">
                <span class="ct-t10-block-ico">🚫</span>
                <span class="ct-t10-block-txt">كلمة محجوبة</span>
              </div>
            </div>
          </div>

          <!-- Mascot 3-Stage Storyboard Frame-Swap: pointing.png -> shocked.png -> angry-back.png stomping off! -->
          <div class="ct-t10-actor">
            <span class="ct-t10-exclaim">!</span>
            <img class="ct-char-img ct-t10-stage1" src="assets/characters/pointing.png" alt="محاولة الإجابة في توب 10" style="object-fit: contain" />
            <img class="ct-char-img ct-t10-stage2" src="assets/characters/shocked.png" alt="صدمة الكلمة المحجوبة" style="object-fit: contain" />
            <img class="ct-char-img ct-t10-stage3" src="assets/characters/angry-back.png" alt="يعصب ويمشي" style="object-fit: contain" />
          </div>
        </div>

        <div class="ct-caption-pill">🏆 توب 10 — احذر من الكلمات المحجوبة!</div>
        <button type="button" class="ct-skip-pill">اضغط في أي مكان للتخطي ⏭</button>
      </div>
    `;
  }

  // ==================== PLAY ENGINE ====================
  function playScene({ html, durationMs = 2500, onSound, gravityDrop = false, onDone }) {
    if (!isEnabled()) {
      if (typeof onDone === 'function') onDone();
      return;
    }

    if (activeCleanup) activeCleanup(true);

    const overlay = getOverlay();
    const appShell = document.getElementById('appShell');
    let finished = false;

    if (window.SoundFX) window.SoundFX.duckBgm(true);
    if (gravityDrop && appShell) {
      appShell.classList.add('ct-gravity-drop');
    }

    overlay.innerHTML = html;
    overlay.hidden = false;
    void overlay.offsetWidth;
    overlay.classList.add('is-active');

    if (typeof onSound === 'function') {
      try {
        onSound();
      } catch (_) {}
    }

    const complete = (wasCancelled = false) => {
      if (finished) return;
      finished = true;
      if (activeTimer) {
        clearTimeout(activeTimer);
        activeTimer = null;
      }
      overlay.removeEventListener('click', handleSkip);
      document.removeEventListener('keydown', handleKey);
      if (appShell) appShell.classList.remove('ct-gravity-drop');
      overlay.classList.remove('is-active');
      overlay.hidden = true;
      overlay.innerHTML = '';
      activeCleanup = null;
      if (window.SoundFX) window.SoundFX.duckBgm(false);

      if (!wasCancelled && typeof onDone === 'function') {
        onDone();
      }
    };

    const handleSkip = () => complete(false);
    const handleKey = (e) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') complete(false);
    };

    activeCleanup = complete;
    overlay.addEventListener('click', handleSkip);
    document.addEventListener('keydown', handleKey);
    activeTimer = setTimeout(() => complete(false), durationMs);
  }

  // ==================== SEAMLESS HERO ZOOM-TO-VIDEO + CARTOON WAVE WIPE ====================
  function playVideoTransition({ videoSrc, posterSrc, caption, sourceEl, onDone }) {
    if (!isEnabled()) {
      if (typeof onDone === 'function') onDone();
      return;
    }

    if (activeCleanup) activeCleanup(true);

    const overlay = getOverlay();
    const s = getSettings();
    let finished = false;
    let wipeStarted = false;
    let onDoneCalled = false;
    let zoomTimer = null;
    let safetyTimer = null;
    let wipeMidTimer = null;
    let wipeEndTimer = null;

    if (window.SoundFX) window.SoundFX.duckBgm(true);

    // Measure exact Home card image rect for seamless Hero Zoom-In
    let startRect = null;
    if (sourceEl && typeof sourceEl.getBoundingClientRect === 'function') {
      const r = sourceEl.getBoundingClientRect();
      if (r.width > 40 && r.height > 40) {
        startRect = { left: r.left, top: r.top, width: r.width, height: r.height };
      }
    }

    overlay.innerHTML = `
      <div class="ct-video-stage">
        <div class="ct-video-backdrop"></div>

        <!-- Subtle decorative entry wave ribbon along bottom edge -->
        <svg class="ct-video-entry-wave" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,78 Q240,28 480,78 T960,78 T1440,78 L1440,120 L0,120 Z" fill="#F2B705"/>
          <path d="M0,92 Q240,48 480,92 T960,92 T1440,92 L1440,120 L0,120 Z" fill="#1E564E"/>
        </svg>

        <!-- Hero Zoom Box: Starts at exact Home card rect -> smoothly expands to 100vw × 100vh! -->
        <div class="ct-video-hero-box" id="ctVideoHeroBox">
          <img class="ct-video-poster" src="${posterSrc}" alt="" />
          <div class="ct-video-mount" id="ctVideoMount"></div>
        </div>

        <!-- Cartoon 3-Layer Wave Wipe (sweeps up at end of video, switches screen, then recedes!) -->
        <div class="ct-wave-wipe" id="ctWaveWipe" aria-hidden="true">
          <svg class="ct-wave-wipe-crest" viewBox="0 0 1440 160" preserveAspectRatio="none">
            <path d="M0,82 Q180,10 360,82 T720,82 T1080,82 T1440,82 L1440,160 L0,160 Z" fill="#F2B705"/>
            <path d="M0,102 Q180,30 360,102 T720,102 T1080,102 T1440,102 L1440,160 L0,160 Z" fill="#1E564E"/>
            <path d="M0,114 Q180,44 360,114 T720,114 T1080,114 T1440,114" fill="none" stroke="#FAF6EE" stroke-width="8" stroke-linecap="round"/>
          </svg>
          <div class="ct-wave-wipe-fill"></div>
        </div>

        ${caption ? `<div class="ct-caption-pill ct-video-caption">${caption}</div>` : ''}
        <button type="button" class="ct-skip-pill ct-video-skip">اضغط في أي مكان للتخطي ⏭</button>
      </div>
    `;

    const heroBox = overlay.querySelector('#ctVideoHeroBox');
    const videoMount = overlay.querySelector('#ctVideoMount');
    const waveWipe = overlay.querySelector('#ctWaveWipe');

    // Reuse preloaded video element so Frame 0 is already decoded in memory!
    const videoEl = preloadVideo(videoSrc) || document.createElement('video');
    videoEl.className = 'ct-video-el';
    videoEl.playsInline = true;
    videoEl.setAttribute('playsinline', '');
    videoEl.setAttribute('webkit-playsinline', '');
    videoEl.preload = 'auto';
    videoEl.loop = false;
    videoEl.controls = false;
    try {
      videoEl.pause();
      videoEl.currentTime = 0;
    } catch (_) {}

    const shouldMute = !s.sfxEnabled || (typeof s.masterVolume === 'number' && s.masterVolume <= 0.01);
    videoEl.muted = shouldMute;
    videoEl.volume = Math.max(0, Math.min(1, typeof s.masterVolume === 'number' ? s.masterVolume : 0.45));
    videoMount.appendChild(videoEl);

    // Position Hero Box at exact clicked Home card artwork rect (or centered fallback)
    if (startRect) {
      heroBox.style.left = `${startRect.left}px`;
      heroBox.style.top = `${startRect.top}px`;
      heroBox.style.width = `${startRect.width}px`;
      heroBox.style.height = `${startRect.height}px`;
      heroBox.style.borderRadius = '18px';
    } else {
      heroBox.style.left = '15vw';
      heroBox.style.top = '15vh';
      heroBox.style.width = '70vw';
      heroBox.style.height = '70vh';
      heroBox.style.borderRadius = '18px';
    }

    overlay.hidden = false;
    void overlay.offsetWidth;
    overlay.classList.add('is-active');

    const fireOnDoneOnce = () => {
      if (onDoneCalled) return;
      onDoneCalled = true;
      if (typeof onDone === 'function') onDone();
    };

    const cleanupNow = (wasCancelled = false) => {
      if (finished) return;
      finished = true;
      [zoomTimer, safetyTimer, wipeMidTimer, wipeEndTimer, activeTimer].forEach((t) => {
        if (t) clearTimeout(t);
      });
      zoomTimer = safetyTimer = wipeMidTimer = wipeEndTimer = activeTimer = null;

      videoEl.removeEventListener('timeupdate', onTimeUpdate);
      videoEl.removeEventListener('ended', onVideoEnded);
      videoEl.removeEventListener('error', onVideoError);
      overlay.removeEventListener('click', handleSkip);
      document.removeEventListener('keydown', handleKey);

      try {
        videoEl.pause();
        videoEl.currentTime = 0;
      } catch (_) {}

      overlay.classList.remove('is-active');
      overlay.hidden = true;
      overlay.innerHTML = '';
      activeCleanup = null;
      if (window.SoundFX) window.SoundFX.duckBgm(false);

      if (!wasCancelled) fireOnDoneOnce();
    };

    const startWaveWipeOut = () => {
      if (wipeStarted || finished) return;
      wipeStarted = true;
      // Phase 1: Wave sweeps UP covering screen (0.40s)
      waveWipe?.classList.add('wipe-in');
      wipeMidTimer = setTimeout(() => {
        if (finished) return;
        // Screen fully covered by emerald/gold wave -> swap seamlessly to Lobby!
        try { videoEl.pause(); } catch (_) {}
        const stage = overlay.querySelector('.ct-video-stage');
        if (stage) stage.classList.add('is-revealing');
        fireOnDoneOnce();
        // Phase 2: Wave recedes downward revealing Category Picker (0.44s)
        waveWipe?.classList.remove('wipe-in');
        waveWipe?.classList.add('wipe-out');
        wipeEndTimer = setTimeout(() => cleanupNow(false), 450);
      }, 410);
    };

    const onTimeUpdate = () => {
      if (wipeStarted || finished) return;
      if (videoEl.duration && Number.isFinite(videoEl.duration)) {
        const remaining = videoEl.duration - videoEl.currentTime;
        if (remaining <= 0.45) {
          startWaveWipeOut();
        }
      }
    };

    const onVideoEnded = () => startWaveWipeOut();
    const onVideoError = () => startWaveWipeOut();

    const handleSkip = () => cleanupNow(false);
    const handleKey = (e) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') cleanupNow(false);
    };

    videoEl.addEventListener('timeupdate', onTimeUpdate);
    videoEl.addEventListener('ended', onVideoEnded);
    videoEl.addEventListener('error', onVideoError);
    overlay.addEventListener('click', handleSkip);
    document.addEventListener('keydown', handleKey);
    activeCleanup = cleanupNow;

    // Trigger smooth Hero Zoom-In to 100vw × 100vh on next animation frame
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (finished) return;
        heroBox.classList.add('is-expanded');
        overlay.querySelector('.ct-video-backdrop')?.classList.add('is-visible');
        overlay.querySelector('.ct-video-entry-wave')?.classList.add('is-visible');
      });
    });

    // The instant the Hero Zoom finishes (~480ms), reveal & play video seamlessly from Frame 0!
    zoomTimer = setTimeout(() => {
      if (finished) return;
      videoEl.classList.add('is-playing');
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // If browser blocks unmuted autoplay, retry muted cleanly with zero console error
          videoEl.muted = true;
          videoEl.play().catch(() => startWaveWipeOut());
        });
      }
    }, 480);

    // Safety fallback in case video stalls or codec unavailable
    safetyTimer = setTimeout(() => {
      if (!finished && !wipeStarted) startWaveWipeOut();
    }, 12000);
  }

  return {
    playStartGame(onDone) {
      playScene({
        html: buildStartGameHTML(),
        durationMs: 2450,
        gravityDrop: true,
        onSound: () => window.SoundFX?.transitionStartGame(),
        onDone
      });
    },
    playCharades(onDone, opts = {}) {
      const m = window.GAME_MODES?.charades;
      if (m && m.transitionVideo) {
        return playVideoTransition({
          videoSrc: m.transitionVideo,
          posterSrc: m.image,
          caption: '🤫 ولا كلمة — مثّلها صح!',
          sourceEl: opts.sourceEl,
          onDone
        });
      }
      playScene({
        html: buildCharadesHTML(),
        durationMs: 2600,
        onSound: () => window.SoundFX?.transitionCharades(),
        onDone
      });
    },
    playSeenJeem(onDone, opts = {}) {
      const m = window.GAME_MODES?.seen_jeem;
      if (m && m.transitionVideo) {
        return playVideoTransition({
          videoSrc: m.transitionVideo,
          posterSrc: m.image,
          caption: '💬 سؤال وجواب!',
          sourceEl: opts.sourceEl,
          onDone
        });
      }
      playScene({
        html: buildSeenJeemHTML(),
        durationMs: 2550,
        onSound: () => window.SoundFX?.transitionSeenJeem(),
        onDone
      });
    },
    playTop10(onDone, opts = {}) {
      const m = window.GAME_MODES?.top10;
      if (m && m.transitionVideo) {
        return playVideoTransition({
          videoSrc: m.transitionVideo,
          posterSrc: m.image || 'assets/characters/top10-card-frame0.png',
          caption: '🏆 توب 10 — احذر من الكلمات المحجوبة!',
          sourceEl: opts.sourceEl,
          onDone
        });
      }
      playScene({
        html: buildTop10HTML(),
        durationMs: 2600,
        onSound: () => window.SoundFX?.transitionTop10(),
        onDone
      });
    },
    playForMode(mode, onDone, opts = {}) {
      if (mode === 'charades') return this.playCharades(onDone, opts);
      if (mode === 'seen_jeem') return this.playSeenJeem(onDone, opts);
      if (mode === 'top10') return this.playTop10(onDone, opts);
      if (typeof onDone === 'function') onDone();
    }
  };
})();
