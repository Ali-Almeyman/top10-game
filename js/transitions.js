/**
 * transitions.js
 * 1930s Retro Cartoon / Cuphead-Inspired Comedic SVG & CSS Transitions for «لمّة»
 * Palette: Warm Cream (#FAF6EE), Deep Emerald (#1E564E), Warm Gold (#F2B705)
 *
 * Features:
 *  - Unified Fade-in + gentle Camera Zoom-in (scale 1 -> 1.06) on every scene
 *  - Classic 1930s rubber-hose outlines (#1E564E), subtle halftone grain, Squash & Stretch (60fps GPU transforms)
 *  - Duration: 2.35s - 2.55s max, click anywhere or press Escape to skip immediately
 *  - Respects `transitionsEnabled` setting in StorageService
 *  - Synchronized with Web Audio 1930s Retro Cartoon Swing & Slapstick SFX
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

  /**
   * Reusable 1930s Cuphead-style «لمّة» Beret Mascot head SVG fragment
   * expressions: 'happy' | 'chill' | 'shock' | 'angry' | 'dizzy'
   */
  function mascotHeadSVG(expression = 'happy') {
    let eyes = `
      <!-- Classic 1930s pie-cut eyes -->
      <ellipse cx="-14" cy="-5" rx="7.5" ry="12" fill="#1E564E"/>
      <polygon points="-14,-5 -6,-11 -6,-1" fill="#FAF6EE"/>
      <ellipse cx="12" cy="-5" rx="7.5" ry="12" fill="#1E564E"/>
      <polygon points="12,-5 20,-11 20,-1" fill="#FAF6EE"/>
      <path d="M-21,-20 Q-14,-25 -7,-20" fill="none" stroke="#1E564E" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M5,-20 Q12,-25 19,-20" fill="none" stroke="#1E564E" stroke-width="3.2" stroke-linecap="round"/>
    `;
    let mouth = `
      <path d="M-19,12 Q0,31 19,11 Q10,16 -19,12 Z" fill="#1E564E" stroke="#1E564E" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M-9,22 Q0,17 10,21 Q0,27 -9,22 Z" fill="#F2B705"/>
    `;

    if (expression === 'chill') {
      eyes = `
        <!-- Cool 1930s shades / relaxed closed happy eyes -->
        <rect x="-25" y="-14" width="21" height="14" rx="6" fill="#1E564E" stroke="#1E564E" stroke-width="3"/>
        <rect x="3" y="-14" width="21" height="14" rx="6" fill="#1E564E" stroke="#1E564E" stroke-width="3"/>
        <line x1="-4" y1="-8" x2="3" y2="-8" stroke="#1E564E" stroke-width="3.5"/>
        <line x1="-21" y1="-10" x2="-15" y2="-4" stroke="#FAF6EE" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>
        <line x1="7" y1="-10" x2="13" y2="-4" stroke="#FAF6EE" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>
      `;
      mouth = `<path d="M-15,12 Q2,24 17,10" fill="none" stroke="#1E564E" stroke-width="4" stroke-linecap="round"/>`;
    } else if (expression === 'shock') {
      eyes = `
        <!-- Droopy deadpan disappointed half-closed eyes -->
        <ellipse cx="-14" cy="-2" rx="8" ry="10" fill="#FAF6EE" stroke="#1E564E" stroke-width="3"/>
        <ellipse cx="12" cy="-2" rx="8" ry="10" fill="#FAF6EE" stroke="#1E564E" stroke-width="3"/>
        <circle cx="-13" cy="1" r="3.6" fill="#1E564E"/>
        <circle cx="11" cy="1" r="3.6" fill="#1E564E"/>
        <path d="M-23,-6 L-5,-4" stroke="#1E564E" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M3,-4 L21,-6" stroke="#1E564E" stroke-width="4.5" stroke-linecap="round"/>
      `;
      mouth = `<ellipse cx="0" cy="17" rx="9" ry="5.5" fill="#1E564E"/>`;
    } else if (expression === 'angry') {
      eyes = `
        <!-- Furious V-brows & glowing rage cheeks -->
        <circle cx="-22" cy="8" r="7" fill="#D94E3B" opacity="0.55"/>
        <circle cx="22" cy="8" r="7" fill="#D94E3B" opacity="0.55"/>
        <ellipse cx="-14" cy="-3" rx="7" ry="9" fill="#1E564E"/>
        <ellipse cx="12" cy="-3" rx="7" ry="9" fill="#1E564E"/>
        <circle cx="-12" cy="-6" r="2.2" fill="#FAF6EE"/>
        <circle cx="14" cy="-6" r="2.2" fill="#FAF6EE"/>
        <path d="M-25,-18 L-3,-8" stroke="#1E564E" stroke-width="5" stroke-linecap="round"/>
        <path d="M23,-18 L1,-8" stroke="#1E564E" stroke-width="5" stroke-linecap="round"/>
      `;
      mouth = `
        <path d="M-16,18 Q0,7 16,18 Z" fill="#D94E3B" stroke="#1E564E" stroke-width="3.2" stroke-linejoin="round"/>
        <line x1="-8" y1="15" x2="8" y2="15" stroke="#FAF6EE" stroke-width="3"/>
      `;
    } else if (expression === 'dizzy') {
      eyes = `
        <!-- Spiral dizzy cartoon eyes -->
        <circle cx="-14" cy="-3" r="9" fill="#FAF6EE" stroke="#1E564E" stroke-width="3"/>
        <path d="M-14,-3 m-4,0 a4,4 0 1,0 8,0 a2.5,2.5 0 1,0 -5,0" fill="none" stroke="#1E564E" stroke-width="2.5"/>
        <circle cx="12" cy="-3" r="9" fill="#FAF6EE" stroke="#1E564E" stroke-width="3"/>
        <path d="M12,-3 m-4,0 a4,4 0 1,0 8,0 a2.5,2.5 0 1,0 -5,0" fill="none" stroke="#1E564E" stroke-width="2.5"/>
      `;
      mouth = `<path d="M-14,16 Q-7,11 0,16 Q7,21 14,15" fill="none" stroke="#1E564E" stroke-width="3.6" stroke-linecap="round"/>`;
    }

    return `
      <g class="ct-mascot-head">
        <!-- Cream cartoon face -->
        <circle cx="0" cy="0" r="36" fill="#FAF6EE" stroke="#1E564E" stroke-width="4.5"/>
        <!-- Iconic French Beret -->
        <g transform="rotate(-12)">
          <path d="M-38,-18 C-42,-44 10,-52 36,-32 C46,-24 38,-10 24,-14 C6,-18 -20,-16 -38,-18 Z"
                fill="#1E564E" stroke="#11372F" stroke-width="4" stroke-linejoin="round"/>
          <path d="M-14,-44 L-18,-54 L-10,-56 L-7,-45 Z" fill="#8A5A2B" stroke="#1E564E" stroke-width="3" stroke-linejoin="round"/>
          <path d="M-24,-28 Q2,-38 22,-25" fill="none" stroke="#2D9481" stroke-width="2.5" stroke-linecap="round" opacity="0.65"/>
        </g>
        ${eyes}
        <!-- Golden button nose -->
        <ellipse cx="0" cy="6" rx="5.5" ry="4" fill="#F2B705" stroke="#1E564E" stroke-width="2.6"/>
        ${mouth}
      </g>
    `;
  }

  // ==================== SCENE 1: «ابدأ اللعب» (GRAVITY DROP -> FLOATIE -> WAVE SURGE) ====================
  function buildStartGameHTML() {
    return `
      <div class="ct-camera ct-scene-start">
        <div class="ct-halftone"></div>
        <svg class="ct-stage-svg" viewBox="0 0 1200 675" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <!-- Warm vintage cream sky with subtle sun rays -->
          <rect width="1200" height="675" fill="#FAF6EE"/>
          <g class="ct-sunburst" transform="translate(600, 310)">
            <circle r="175" fill="#F2B705" opacity="0.16"/>
            <circle r="120" fill="#F2B705" opacity="0.22"/>
          </g>

          <!-- Background wave layer -->
          <g class="ct-wave-back">
            <path d="M-200,455 Q-50,415 100,455 T400,455 T700,455 T1000,455 T1300,455 T1600,455 L1600,900 L-200,900 Z"
                  fill="#2D7E72" stroke="#1E564E" stroke-width="5"/>
          </g>

          <!-- Mascot floating peacefully on golden swim ring with drink & swaying umbrella -->
          <g class="ct-floater-group">
            <g transform="translate(600, 425)">
              <!-- Swaying mini beach umbrella -->
              <g class="ct-umbrella" transform="translate(52, -25)">
                <line x1="0" y1="35" x2="12" y2="-98" stroke="#1E564E" stroke-width="6" stroke-linecap="round"/>
                <g transform="translate(12, -98) rotate(8)">
                  <path d="M-78,12 C-66,-44 66,-44 78,12 Z" fill="#F2B705" stroke="#1E564E" stroke-width="5" stroke-linejoin="round"/>
                  <path d="M-34,12 C-26,-38 26,-38 34,12 Z" fill="#1E564E" stroke="#1E564E" stroke-width="3"/>
                  <path d="M-10,12 C-6,-36 6,-36 10,12 Z" fill="#FAF6EE"/>
                  <circle cx="0" cy="-35" r="7" fill="#FAF6EE" stroke="#1E564E" stroke-width="3.5"/>
                </g>
              </g>

              <!-- Back half of swim ring -->
              <ellipse cx="0" cy="22" rx="95" ry="30" fill="#F2B705" stroke="#1E564E" stroke-width="5"/>
              <ellipse cx="0" cy="22" rx="52" ry="15" fill="#1E564E"/>

              <!-- Relaxed Mascot torso -->
              <g transform="translate(0, -18)">
                <rect x="-26" y="-8" width="52" height="44" rx="18" fill="#1E564E" stroke="#11372F" stroke-width="4.5"/>
                <!-- Left arm holding chilled drink -->
                <path d="M-24,4 Q-54,10 -66,-8" fill="none" stroke="#1E564E" stroke-width="11" stroke-linecap="round"/>
                <circle cx="-68" cy="-10" r="11" fill="#FAF6EE" stroke="#1E564E" stroke-width="3.8"/>
                <!-- Chilled drink cup + striped straw -->
                <g transform="translate(-76, -34) rotate(-8)">
                  <line x1="6" y1="-22" x2="2" y2="2" stroke="#D94E3B" stroke-width="4.5" stroke-linecap="round"/>
                  <polygon points="-11,0 13,0 9,28 -7,28" fill="#FAF6EE" stroke="#1E564E" stroke-width="3.5" stroke-linejoin="round"/>
                  <rect x="-9" y="8" width="20" height="8" fill="#F2B705"/>
                </g>
                <!-- Right arm resting back -->
                <path d="M24,4 Q54,12 64,22" fill="none" stroke="#1E564E" stroke-width="11" stroke-linecap="round"/>
                <circle cx="66" cy="22" r="10" fill="#FAF6EE" stroke="#1E564E" stroke-width="3.8"/>
                <!-- Chill mascot head -->
                <g transform="translate(0, -40)">
                  ${mascotHeadSVG('chill')}
                </g>
              </g>

              <!-- Front half of golden striped swim ring -->
              <path d="M-95,22 A95,30 0 0,0 95,22 L52,22 A52,15 0 0,1 -52,22 Z"
                    fill="#F2B705" stroke="#1E564E" stroke-width="5" stroke-linejoin="round"/>
              <path d="M-42,46 L-30,34 M30,34 L42,46" stroke="#FAF6EE" stroke-width="9" stroke-linecap="round"/>
            </g>
          </g>

          <!-- Foreground wave layer -->
          <g class="ct-wave-front">
            <path d="M-200,480 Q-40,440 120,480 T440,480 T760,480 T1080,480 T1400,480 L1400,900 L-200,900 Z"
                  fill="#1E564E" stroke="#11372F" stroke-width="6"/>
            <path d="M-180,495 Q-20,458 140,495 T460,495 T780,495 T1100,495"
                  fill="none" stroke="#FAF6EE" stroke-width="5" stroke-linecap="round" opacity="0.45"/>
          </g>

          <!-- Sudden Giant Surge Wave swallowing the screen + cartoon bubbles -->
          <g class="ct-surge-wave">
            <path d="M-120,90 Q60,15 240,90 T600,90 T960,90 T1320,90 L1320,920 L-120,920 Z"
                  fill="#1E564E" stroke="#11372F" stroke-width="7"/>
            <path d="M-100,96 Q80,22 260,96 T620,96 T980,96 T1340,96"
                  fill="none" stroke="#FAF6EE" stroke-width="11" stroke-linecap="round"/>
            <!-- Rising cartoon air bubbles -->
            <g class="ct-bubbles">
              <circle class="ct-bub b1" cx="460" cy="480" r="24" fill="#FAF6EE" fill-opacity="0.32" stroke="#FAF6EE" stroke-width="4"/>
              <circle class="ct-bub b2" cx="560" cy="540" r="16" fill="#FAF6EE" fill-opacity="0.38" stroke="#FAF6EE" stroke-width="3.5"/>
              <circle class="ct-bub b3" cx="635" cy="450" r="30" fill="#FAF6EE" fill-opacity="0.30" stroke="#FAF6EE" stroke-width="4.5"/>
              <circle class="ct-bub b4" cx="720" cy="560" r="18" fill="#FAF6EE" fill-opacity="0.38" stroke="#FAF6EE" stroke-width="3.5"/>
              <circle class="ct-bub b5" cx="520" cy="610" r="22" fill="#FAF6EE" fill-opacity="0.34" stroke="#FAF6EE" stroke-width="4"/>
              <circle class="ct-bub b6" cx="680" cy="630" r="13" fill="#FAF6EE" fill-opacity="0.42" stroke="#FAF6EE" stroke-width="3"/>
              <circle class="ct-bub b7" cx="380" cy="570" r="19" fill="#FAF6EE" fill-opacity="0.32" stroke="#FAF6EE" stroke-width="3.5"/>
              <circle class="ct-bub b8" cx="810" cy="510" r="25" fill="#FAF6EE" fill-opacity="0.30" stroke="#FAF6EE" stroke-width="4"/>
            </g>
          </g>
        </svg>

        <div class="ct-caption-pill">🌊 تجهّزوا… انطلاق المباراة!</div>
        <button type="button" class="ct-skip-pill">اضغط في أي مكان للتخطي ⏭</button>
      </div>
    `;
  }

  // ==================== SCENE 2: «ولا كلمة» (SIUUU MIME -> "ميسي!" -> COMEDIC SIGH) ====================
  function buildCharadesHTML() {
    const miniBuddy = (x, y, hatColor, delayCls = '') => `
      <g class="ct-buddy ${delayCls}" transform="translate(${x}, ${y})">
        <!-- Body -->
        <ellipse cx="0" cy="58" rx="34" ry="11" fill="#1E564E" opacity="0.14"/>
        <rect x="-22" y="-4" width="44" height="44" rx="16" fill="${hatColor}" stroke="#1E564E" stroke-width="4.2"/>
        <rect x="-20" y="28" width="40" height="22" rx="8" fill="#1E564E"/>
        <!-- Head -->
        <circle cx="0" cy="-28" r="27" fill="#FAF6EE" stroke="#1E564E" stroke-width="4.2"/>
        <!-- Cap -->
        <path d="M-24,-40 Q0,-60 24,-40 Z" fill="${hatColor}" stroke="#1E564E" stroke-width="3.8"/>
        <!-- Pie-cut eyes looking right toward mascot -->
        <ellipse cx="6" cy="-30" rx="5.5" ry="8.5" fill="#1E564E"/>
        <ellipse cx="18" cy="-30" rx="5.5" ry="8.5" fill="#1E564E"/>
        <circle cx="8" cy="-33" r="2" fill="#FAF6EE"/>
        <circle cx="20" cy="-33" r="2" fill="#FAF6EE"/>
        <path d="M2,-16 Q11,-10 19,-16" fill="none" stroke="#1E564E" stroke-width="3.2" stroke-linecap="round"/>
      </g>
    `;

    return `
      <div class="ct-camera ct-scene-charades">
        <div class="ct-halftone"></div>
        <svg class="ct-stage-svg" viewBox="0 0 1200 675" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <rect width="1200" height="675" fill="#FAF6EE"/>
          <!-- Vintage theater floor ellipse -->
          <ellipse cx="600" cy="540" rx="500" ry="72" fill="#EFE7D3" stroke="#1E564E" stroke-width="4"/>

          <!-- 3 Cartoon Audience Buddies on the Left -->
          ${miniBuddy(215, 455, '#2D9481', 'b-left')}
          ${miniBuddy(430, 455, '#D94E3B', 'b-right')}

          <!-- Center Buddy who raises hand excitedly and shouts "ميسي!" -->
          <g class="ct-buddy b-center" transform="translate(322, 465)">
            <ellipse cx="0" cy="58" rx="36" ry="12" fill="#1E564E" opacity="0.16"/>
            <rect x="-24" y="-4" width="48" height="46" rx="16" fill="#F2B705" stroke="#1E564E" stroke-width="4.2"/>
            <rect x="-21" y="30" width="42" height="22" rx="8" fill="#1E564E"/>
            <!-- Animated raising hand -->
            <g class="ct-raise-arm">
              <path d="M20,6 Q46,-34 38,-82" fill="none" stroke="#1E564E" stroke-width="11" stroke-linecap="round"/>
              <circle cx="38" cy="-86" r="12" fill="#FAF6EE" stroke="#1E564E" stroke-width="3.8"/>
            </g>
            <circle cx="0" cy="-28" r="28" fill="#FAF6EE" stroke="#1E564E" stroke-width="4.2"/>
            <path d="M-25,-42 Q0,-64 25,-42 Z" fill="#1E564E" stroke="#1E564E" stroke-width="3.8"/>
            <ellipse cx="6" cy="-30" rx="5.5" ry="9" fill="#1E564E"/>
            <ellipse cx="19" cy="-30" rx="5.5" ry="9" fill="#1E564E"/>
            <circle cx="8" cy="-33" r="2" fill="#FAF6EE"/>
            <circle cx="21" cy="-33" r="2" fill="#FAF6EE"/>
            <ellipse cx="12" cy="-14" rx="7" ry="6" fill="#1E564E"/>
          </g>

          <!-- Comic Speech Bubble popping at 1.0s: "ميسي!" -->
          <g class="ct-messi-bubble" transform="translate(355, 225)">
            <path d="M-110,-62 H110 Q140,-62 140,-32 V36 Q140,66 110,66 H18 L-12,102 L-16,66 H-110 Q-140,66 -140,36 V-32 Q-140,-62 -110,-62 Z"
                  fill="#FFFFFF" stroke="#1E564E" stroke-width="6" stroke-linejoin="round"/>
            <text x="0" y="18" text-anchor="middle" font-family="Cairo, sans-serif" font-size="56" font-weight="900" fill="#1E564E">ميسي!</text>
          </g>

          <!-- Our Beret Mascot on the Right: Phase 1 (Siuuu Jump & Pose) -> Phase 2 (Shocked Sigh "هااااه...") -->
          <g transform="translate(835, 455)">
            <ellipse cx="0" cy="72" rx="68" ry="18" fill="#1E564E" opacity="0.18"/>

            <!-- PHASE 1: Iconic "Siuuu!" Jump & Spread-Arms Celebration Pose -->
            <g class="ct-siuuu-pose">
              <!-- Motion / energy lines -->
              <g class="ct-action-lines" stroke="#F2B705" stroke-width="5" stroke-linecap="round">
                <line x1="-115" y1="-90" x2="-155" y2="-115"/>
                <line x1="115" y1="-90" x2="155" y2="-115"/>
                <line x1="-125" y1="5" x2="-165" y2="12"/>
                <line x1="125" y1="5" x2="165" y2="12"/>
              </g>
              <!-- Wide triumphant legs -->
              <path d="M-14,22 L-48,66" stroke="#1E564E" stroke-width="14" stroke-linecap="round"/>
              <path d="M14,22 L48,66" stroke="#1E564E" stroke-width="14" stroke-linecap="round"/>
              <ellipse cx="-56" cy="70" rx="22" ry="11" fill="#F2B705" stroke="#1E564E" stroke-width="4.5"/>
              <ellipse cx="56" cy="70" rx="22" ry="11" fill="#F2B705" stroke="#1E564E" stroke-width="4.5"/>
              <!-- Iconic Siuuu wide downward-angled spread arms -->
              <path d="M-28,-36 L-98,14" stroke="#1E564E" stroke-width="13" stroke-linecap="round"/>
              <path d="M28,-36 L98,14" stroke="#1E564E" stroke-width="13" stroke-linecap="round"/>
              <circle cx="-104" cy="18" r="15" fill="#FAF6EE" stroke="#1E564E" stroke-width="4.2"/>
              <circle cx="104" cy="18" r="15" fill="#FAF6EE" stroke="#1E564E" stroke-width="4.2"/>
              <!-- Torso & yellow two-button shorts -->
              <rect x="-32" y="-56" width="64" height="58" rx="20" fill="#1E564E" stroke="#11372F" stroke-width="4.5"/>
              <rect x="-34" y="-8" width="68" height="36" rx="12" fill="#F2B705" stroke="#1E564E" stroke-width="4.5"/>
              <circle cx="-13" cy="10" r="5.5" fill="#FAF6EE" stroke="#1E564E" stroke-width="2.5"/>
              <circle cx="13" cy="10" r="5.5" fill="#FAF6EE" stroke="#1E564E" stroke-width="2.5"/>
              <!-- Proud Happy Head -->
              <g transform="translate(0, -94) scale(1.18)">
                ${mascotHeadSVG('happy')}
              </g>
            </g>

            <!-- PHASE 2: Shocked & Disappointed Slumped Mascot + Comedic Sigh Cloud "هااااه..." -->
            <g class="ct-sigh-pose">
              <!-- Slumped straight legs -->
              <path d="M-14,24 L-18,68" stroke="#1E564E" stroke-width="13" stroke-linecap="round"/>
              <path d="M14,24 L18,68" stroke="#1E564E" stroke-width="13" stroke-linecap="round"/>
              <ellipse cx="-24" cy="72" rx="20" ry="10" fill="#F2B705" stroke="#1E564E" stroke-width="4.2"/>
              <ellipse cx="24" cy="72" rx="20" ry="10" fill="#F2B705" stroke="#1E564E" stroke-width="4.2"/>
              <!-- Drooped heavy arms -->
              <path d="M-30,-30 Q-48,14 -36,48" fill="none" stroke="#1E564E" stroke-width="12" stroke-linecap="round"/>
              <path d="M30,-30 Q48,14 36,48" fill="none" stroke="#1E564E" stroke-width="12" stroke-linecap="round"/>
              <circle cx="-36" cy="52" r="13" fill="#FAF6EE" stroke="#1E564E" stroke-width="4"/>
              <circle cx="36" cy="52" r="13" fill="#FAF6EE" stroke="#1E564E" stroke-width="4"/>
              <!-- Slumped torso -->
              <rect x="-32" y="-44" width="64" height="52" rx="20" fill="#1E564E" stroke="#11372F" stroke-width="4.5"/>
              <rect x="-34" y="-4" width="68" height="34" rx="12" fill="#F2B705" stroke="#1E564E" stroke-width="4.5"/>
              <circle cx="-13" cy="12" r="5" fill="#FAF6EE" stroke="#1E564E" stroke-width="2.5"/>
              <circle cx="13" cy="12" r="5" fill="#FAF6EE" stroke="#1E564E" stroke-width="2.5"/>
              <!-- Shocked/Disappointed Head -->
              <g transform="translate(0, -80) scale(1.18)">
                ${mascotHeadSVG('shock')}
              </g>
              <!-- Drifting cartoon sigh puff cloud: "هااااه..." -->
              <g class="ct-sigh-cloud" transform="translate(-140, -96)">
                <path d="M-68,0 C-74,-28 -36,-42 -14,-30 C4,-50 48,-46 58,-20 C84,-16 84,22 54,26 C38,40 -14,40 -34,26 C-62,30 -76,16 -68,0 Z"
                      fill="#FFFFFF" stroke="#1E564E" stroke-width="4.5" stroke-linejoin="round"/>
                <text x="6" y="10" text-anchor="middle" font-family="Cairo, sans-serif" font-size="34" font-weight="900" fill="#1E564E">هااااه...</text>
              </g>
            </g>
          </g>
        </svg>

        <div class="ct-caption-pill">🤫 ولا كلمة — مثّلها صح ولا تنصدم!</div>
        <button type="button" class="ct-skip-pill">اضغط في أي مكان للتخطي ⏭</button>
      </div>
    `;
  }

  // ==================== SCENE 3: «سؤال وجواب» (TEACHER -> RED X -> SMASHES BOARD -> STOMPS OFF) ====================
  function buildSeenJeemHTML() {
    return `
      <div class="ct-camera ct-scene-qa">
        <div class="ct-halftone"></div>
        <svg class="ct-stage-svg" viewBox="0 0 1200 675" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <!-- Clean crisp cream/white spotlight stage -->
          <rect width="1200" height="675" fill="#FFFDF8"/>
          <ellipse cx="600" cy="575" rx="460" ry="52" fill="#EFE7D3" opacity="0.8"/>

          <!-- INTACT OFFICIAL 200 / 400 / 600 TRIVIA CHALKBOARD (Breaks at 1.4s!) -->
          <g class="ct-qa-board-intact" transform="translate(650, 315)">
            <rect x="-200" y="-175" width="400" height="310" rx="22" fill="#1E564E" stroke="#11372F" stroke-width="8"/>
            <rect x="-182" y="-157" width="364" height="274" rx="14" fill="#FAF6EE" stroke="#11372F" stroke-width="4"/>
            <!-- Board top title -->
            <rect x="-182" y="-157" width="364" height="44" rx="10" fill="#1E564E"/>
            <text x="0" y="-127" text-anchor="middle" font-family="Cairo, sans-serif" font-size="24" font-weight="900" fill="#F2B705">لوحة الأسئلة</text>
            <!-- 3x3 Tiles (200 / 400 / 600) -->
            <g font-family="Cairo, sans-serif" font-size="28" font-weight="900" text-anchor="middle" fill="#1E564E">
              <rect x="-162" y="-96" width="98" height="54" rx="10" fill="#D4EFE4" stroke="#1E564E" stroke-width="3.5"/>
              <text x="-113" y="-59">200</text>
              <rect x="-49" y="-96" width="98" height="54" rx="10" fill="#D4EFE4" stroke="#1E564E" stroke-width="3.5"/>
              <text x="0" y="-59">200</text>
              <rect x="64" y="-96" width="98" height="54" rx="10" fill="#D4EFE4" stroke="#1E564E" stroke-width="3.5"/>
              <text x="113" y="-59">200</text>

              <rect x="-162" y="-26" width="98" height="54" rx="10" fill="#FCEBA2" stroke="#1E564E" stroke-width="3.5"/>
              <text x="-113" y="11">400</text>
              <rect x="-49" y="-26" width="98" height="54" rx="10" fill="#FCEBA2" stroke="#1E564E" stroke-width="3.5"/>
              <text x="0" y="11">400</text>
              <rect x="64" y="-26" width="98" height="54" rx="10" fill="#FCEBA2" stroke="#1E564E" stroke-width="3.5"/>
              <text x="113" y="11">400</text>

              <rect x="-162" y="44" width="98" height="54" rx="10" fill="#FAD5CD" stroke="#1E564E" stroke-width="3.5"/>
              <text x="-113" y="81">600</text>
              <rect x="-49" y="44" width="98" height="54" rx="10" fill="#FAD5CD" stroke="#1E564E" stroke-width="3.5"/>
              <text x="0" y="81">600</text>
              <rect x="64" y="44" width="98" height="54" rx="10" fill="#FAD5CD" stroke="#1E564E" stroke-width="3.5"/>
              <text x="113" y="81">600</text>
            </g>

            <!-- Big Red Wrong Answer X popping at 0.95s! -->
            <g class="ct-red-x" transform="translate(0, 0)">
              <circle r="76" fill="#D94E3B" stroke="#1E564E" stroke-width="6"/>
              <path d="M-34,-34 L34,34 M34,-34 L-34,34" stroke="#FFFFFF" stroke-width="18" stroke-linecap="round"/>
            </g>
          </g>

          <!-- SHATTERED CHALKBOARD PIECES flying outward at 1.42s! -->
          <g class="ct-qa-shards" transform="translate(650, 315)">
            <g class="ct-shard s1">
              <polygon points="-140,-120 -30,-110 -50,-30 -160,-50" fill="#1E564E" stroke="#11372F" stroke-width="5"/>
              <text x="-95" y="-65" text-anchor="middle" font-family="Cairo, sans-serif" font-size="26" font-weight="900" fill="#D4EFE4">200</text>
            </g>
            <g class="ct-shard s2">
              <polygon points="30,-130 165,-115 140,-20 15,-40" fill="#FCEBA2" stroke="#1E564E" stroke-width="5"/>
              <text x="90" y="-65" text-anchor="middle" font-family="Cairo, sans-serif" font-size="28" font-weight="900" fill="#1E564E">400</text>
            </g>
            <g class="ct-shard s3">
              <polygon points="-160,20 -40,10 -60,115 -175,95" fill="#FAD5CD" stroke="#1E564E" stroke-width="5"/>
              <text x="-105" y="74" text-anchor="middle" font-family="Cairo, sans-serif" font-size="26" font-weight="900" fill="#1E564E">600</text>
            </g>
            <g class="ct-shard s4">
              <polygon points="20,10 160,30 140,125 10,100" fill="#1E564E" stroke="#11372F" stroke-width="5"/>
            </g>
            <g class="ct-shard s5">
              <polygon points="-40,-35 45,-25 30,45 -50,35" fill="#D94E3B" stroke="#1E564E" stroke-width="5"/>
              <path d="M-16,-14 L16,18 M16,-14 L-16,18" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round"/>
            </g>
            <!-- Cartoon impact starburst -->
            <polygon class="ct-smash-burst" points="0,-105 25,-35 98,-50 42,6 88,70 15,40 -18,105 -32,35 -102,42 -48,-10 -86,-72 -18,-42"
                     fill="#F2B705" stroke="#1E564E" stroke-width="5" stroke-linejoin="round"/>
          </g>

          <!-- Mascot on Left: Teacher Explaining -> Furious Smash -> Stomping Off Screen! -->
          <g class="ct-qa-mascot-wrap" transform="translate(335, 455)">
            <ellipse cx="0" cy="82" rx="60" ry="15" fill="#1E564E" opacity="0.18"/>

            <!-- Phase A: Happy Enthusiastic Teacher pointing stick at 200 & 400 -->
            <g class="ct-qa-happy">
              <path d="M-14,24 L-20,76" stroke="#1E564E" stroke-width="14" stroke-linecap="round"/>
              <path d="M14,24 L20,76" stroke="#1E564E" stroke-width="14" stroke-linecap="round"/>
              <ellipse cx="-26" cy="80" rx="22" ry="11" fill="#F2B705" stroke="#1E564E" stroke-width="4.5"/>
              <ellipse cx="26" cy="80" rx="22" ry="11" fill="#F2B705" stroke="#1E564E" stroke-width="4.5"/>
              <rect x="-32" y="-54" width="64" height="56" rx="20" fill="#1E564E" stroke="#11372F" stroke-width="4.5"/>
              <rect x="-34" y="-6" width="68" height="36" rx="12" fill="#F2B705" stroke="#1E564E" stroke-width="4.5"/>
              <circle cx="-13" cy="12" r="5" fill="#FAF6EE" stroke="#1E564E" stroke-width="2.5"/>
              <circle cx="13" cy="12" r="5" fill="#FAF6EE" stroke="#1E564E" stroke-width="2.5"/>
              <!-- Pointing arm + wooden stick -->
              <g class="ct-pointer-arm">
                <path d="M26,-34 L84,-52" stroke="#1E564E" stroke-width="13" stroke-linecap="round"/>
                <circle cx="88" cy="-54" r="14" fill="#FAF6EE" stroke="#1E564E" stroke-width="4"/>
                <line x1="94" y1="-58" x2="215" y2="-135" stroke="#8A5A2B" stroke-width="7" stroke-linecap="round"/>
              </g>
              <g transform="translate(0, -92) scale(1.18)">
                ${mascotHeadSVG('happy')}
              </g>
            </g>

            <!-- Phase B: Furious Mascot smashing board & stomping angrily off-screen! -->
            <g class="ct-qa-angry">
              <!-- Steam puffs from ears -->
              <circle class="ct-steam-l" cx="-62" cy="-108" r="16" fill="#FFFFFF" stroke="#1E564E" stroke-width="3.5"/>
              <circle class="ct-steam-r" cx="62" cy="-108" r="16" fill="#FFFFFF" stroke="#1E564E" stroke-width="3.5"/>
              <!-- Stomping legs -->
              <path d="M-16,24 L-36,74" stroke="#1E564E" stroke-width="14" stroke-linecap="round"/>
              <path d="M16,24 L36,62" stroke="#1E564E" stroke-width="14" stroke-linecap="round"/>
              <ellipse cx="-42" cy="78" rx="22" ry="11" fill="#F2B705" stroke="#1E564E" stroke-width="4.5"/>
              <ellipse cx="42" cy="66" rx="22" ry="11" fill="#F2B705" stroke="#1E564E" stroke-width="4.5"/>
              <!-- Angry clenched swinging fists -->
              <path d="M-28,-32 L-72,-10" stroke="#1E564E" stroke-width="13" stroke-linecap="round"/>
              <path d="M28,-32 L82,-22" stroke="#1E564E" stroke-width="13" stroke-linecap="round"/>
              <circle cx="-76" cy="-8" r="15" fill="#FAF6EE" stroke="#1E564E" stroke-width="4"/>
              <circle cx="88" cy="-22" r="15" fill="#FAF6EE" stroke="#1E564E" stroke-width="4"/>
              <rect x="-32" y="-54" width="64" height="56" rx="20" fill="#1E564E" stroke="#11372F" stroke-width="4.5"/>
              <rect x="-34" y="-6" width="68" height="36" rx="12" fill="#F2B705" stroke="#1E564E" stroke-width="4.5"/>
              <circle cx="-13" cy="12" r="5" fill="#FAF6EE" stroke="#1E564E" stroke-width="2.5"/>
              <circle cx="13" cy="12" r="5" fill="#FAF6EE" stroke="#1E564E" stroke-width="2.5"/>
              <g transform="translate(0, -92) scale(1.18)">
                ${mascotHeadSVG('angry')}
              </g>
            </g>
          </g>
        </svg>

        <div class="ct-caption-pill">💬 سؤال وجواب — ركّز قبل ما تكسر السبورة!</div>
        <button type="button" class="ct-skip-pill">اضغط في أي مكان للتخطي ⏭</button>
      </div>
    `;
  }

  // ==================== SCENE 4: «توب 10» (PROUD BOARD -> GIANT GOLD "10" SQUASH -> STARS -> EXPAND) ====================
  function buildTop10HTML() {
    const rows = Array.from({ length: 10 }, (_, idx) => {
      const y = -162 + idx * 34;
      const num = idx + 1;
      const bg = num === 1 ? '#F2B705' : num === 10 ? '#FAD5CD' : '#FAF6EE';
      return `
        <rect x="-112" y="${y}" width="224" height="27" rx="8" fill="${bg}" stroke="#1E564E" stroke-width="2.8"/>
        <text x="88" y="${y + 20}" text-anchor="middle" font-family="Cairo, sans-serif" font-size="17" font-weight="900" fill="#1E564E">${num}</text>
        <line x1="-88" y1="${y + 13}" x2="54" y2="${y + 13}" stroke="#1E564E" stroke-width="3.5" stroke-linecap="round" opacity="0.28"/>
      `;
    }).join('');

    return `
      <div class="ct-camera ct-scene-top10">
        <div class="ct-halftone"></div>
        <svg class="ct-stage-svg" viewBox="0 0 1200 675" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <rect width="1200" height="675" fill="#FAF6EE"/>
          <ellipse cx="600" cy="565" rx="460" ry="56" fill="#EFE7D3" stroke="#1E564E" stroke-width="3.5"/>

          <!-- Gleaming 1..10 Ranking Board (Expands toward camera at end!) -->
          <g class="ct-t10-board" transform="translate(740, 335)">
            <rect x="-136" y="-225" width="272" height="432" rx="22" fill="#FFFFFF" stroke="#1E564E" stroke-width="7"/>
            <rect x="-110" y="-248" width="220" height="52" rx="16" fill="#F2B705" stroke="#1E564E" stroke-width="6"/>
            <text x="0" y="-212" text-anchor="middle" font-family="Cairo, sans-serif" font-size="30" font-weight="900" fill="#1E564E">توب 10</text>
            ${rows}
          </g>

          <!-- Proud Mascot on Left who gets hilariously squashed by a giant falling golden "10" -->
          <g transform="translate(415, 480)">
            <ellipse cx="0" cy="76" rx="74" ry="18" fill="#1E564E" opacity="0.2"/>

            <g class="ct-t10-mascot-squash">
              <!-- Legs -->
              <path d="M-15,24 L-20,72" stroke="#1E564E" stroke-width="14" stroke-linecap="round"/>
              <path d="M15,24 L20,72" stroke="#1E564E" stroke-width="14" stroke-linecap="round"/>
              <ellipse cx="-26" cy="76" rx="22" ry="11" fill="#F2B705" stroke="#1E564E" stroke-width="4.5"/>
              <ellipse cx="26" cy="76" rx="22" ry="11" fill="#F2B705" stroke="#1E564E" stroke-width="4.5"/>
              <!-- Proud arms on hips / thumbs up -->
              <path d="M-30,-34 Q-64,-12 -40,8" fill="none" stroke="#1E564E" stroke-width="13" stroke-linecap="round"/>
              <path d="M30,-34 Q68,-34 78,-58" fill="none" stroke="#1E564E" stroke-width="13" stroke-linecap="round"/>
              <circle cx="80" cy="-64" r="15" fill="#FAF6EE" stroke="#1E564E" stroke-width="4"/>
              <rect x="-32" y="-54" width="64" height="56" rx="20" fill="#1E564E" stroke="#11372F" stroke-width="4.5"/>
              <rect x="-34" y="-6" width="68" height="36" rx="12" fill="#F2B705" stroke="#1E564E" stroke-width="4.5"/>
              <circle cx="-13" cy="12" r="5" fill="#FAF6EE" stroke="#1E564E" stroke-width="2.5"/>
              <circle cx="13" cy="12" r="5" fill="#FAF6EE" stroke="#1E564E" stroke-width="2.5"/>

              <!-- Happy head before impact -->
              <g class="ct-t10-head-happy" transform="translate(0, -94) scale(1.18)">
                ${mascotHeadSVG('happy')}
              </g>
              <!-- Dizzy head after impact -->
              <g class="ct-t10-head-dizzy" transform="translate(0, -94) scale(1.18)">
                ${mascotHeadSVG('dizzy')}
              </g>
            </g>

            <!-- Giant Heavy Golden "10" plummeting onto the mascot! -->
            <g class="ct-giant-10">
              <text x="0" y="-120" text-anchor="middle" font-family="Cairo, sans-serif" font-size="195" font-weight="900"
                    fill="#F2B705" stroke="#1E564E" stroke-width="11" paint-order="stroke">10</text>
            </g>

            <!-- Spinning Dizzy Golden Cartoon Stars orbiting above head -->
            <g class="ct-dizzy-stars" transform="translate(0, -172)">
              <ellipse cx="0" cy="0" rx="82" ry="22" fill="none" stroke="#1E564E" stroke-width="3" stroke-dasharray="8 8" opacity="0.55"/>
              <text class="ct-star st1" x="-78" y="8" font-size="34" fill="#F2B705" stroke="#1E564E" stroke-width="2">★</text>
              <text class="ct-star st2" x="0" y="-16" font-size="38" fill="#F2B705" stroke="#1E564E" stroke-width="2">★</text>
              <text class="ct-star st3" x="72" y="10" font-size="32" fill="#F2B705" stroke="#1E564E" stroke-width="2">★</text>
            </g>
          </g>
        </svg>

        <div class="ct-caption-pill">🏆 توب 10 — احذر من الفخوخ الثقيلة!</div>
        <button type="button" class="ct-skip-pill">اضغط في أي مكان للتخطي ⏭</button>
      </div>
    `;
  }

  // ==================== PLAY ENGINE ====================
  function playScene({ html, durationMs = 2450, onSound, gravityDrop = false, onDone }) {
    // Immediate callback if transitions disabled in settings
    if (!isEnabled()) {
      if (typeof onDone === 'function') onDone();
      return;
    }

    // Cancel any overlapping transition cleanly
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
    // Force reflow so CSS entry animations start crisply from frame 0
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

    const handleSkip = () => {
      complete(false);
    };

    const handleKey = (e) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        complete(false);
      }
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
        durationMs: 2550,
        onSound: () => window.SoundFX?.transitionCharades(),
        onDone
      });
    },
    playSeenJeem(onDone) {
      playScene({
        html: buildSeenJeemHTML(),
        durationMs: 2480,
        onSound: () => window.SoundFX?.transitionSeenJeem(),
        onDone
      });
    },
    playTop10(onDone) {
      playScene({
        html: buildTop10HTML(),
        durationMs: 2480,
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
