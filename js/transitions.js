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

  function isEnabled() {
    if (window.StorageService && typeof window.StorageService.getSettings === 'function') {
      return window.StorageService.getSettings().transitionsEnabled !== false;
    }
    return true;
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
    playCharades(onDone) {
      playScene({
        html: buildCharadesHTML(),
        durationMs: 2600,
        onSound: () => window.SoundFX?.transitionCharades(),
        onDone
      });
    },
    playSeenJeem(onDone) {
      playScene({
        html: buildSeenJeemHTML(),
        durationMs: 2550,
        onSound: () => window.SoundFX?.transitionSeenJeem(),
        onDone
      });
    },
    playTop10(onDone) {
      playScene({
        html: buildTop10HTML(),
        durationMs: 2600,
        onSound: () => window.SoundFX?.transitionTop10(),
        onDone
      });
    },
    playForMode(mode, onDone) {
      if (mode === 'charades') return this.playCharades(onDone);
      if (mode === 'seen_jeem') return this.playSeenJeem(onDone);
      if (mode === 'top10') return this.playTop10(onDone);
      if (typeof onDone === 'function') onDone();
    }
  };
})();
