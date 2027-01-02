/**
 * transitions.js
 * 1930s Retro Cartoon / Cuphead-Inspired Comedic SVG & CSS Seamless Transitions for «لمّة»
 * Palette: Warm Cream (#FAF6EE), Deep Emerald (#1E564E), Warm Gold (#F2B705)
 *
 * Key Architecture:
 *  - Seamless Reveal: The real target Category Lobby is rendered LIVE underneath the overlay
 *    before the exit motion begins, so the Curtain Open (Charades), Full-Screen Shatter (Seen Jeem),
 *    and Heavy Top-Down Collapse (Top 10) directly unveil the live UI with zero harsh cuts.
 *  - Upgraded 1930s Rubber-Hose SVG art: curved flexible limbs, real 3-line cartoon gloves,
 *    cel-shaded beret/shorts/shoes, expressive animated brows & cheeks, and dynamic floor shadows.
 *  - Click anywhere or press Escape/Space/Enter to skip instantaneously with 100% clean teardown.
 */
window.CartoonTransitions = (function () {
  let activeTimers = [];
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
   * 1930s Cartoon Glove SVG (real thumb, fingers, wrist cuff & 3 back stitch lines)
   */
  function gloveSVG(x, y, rot = 0, scale = 1, flipX = false) {
    const sx = flipX ? -scale : scale;
    return `
      <g transform="translate(${x}, ${y}) rotate(${rot}) scale(${sx}, ${scale})">
        <!-- Wrist cuff -->
        <rect x="-11" y="9" width="22" height="7" rx="3.5" fill="#FAF6EE" stroke="#1E564E" stroke-width="3.2"/>
        <!-- Plump cartoon glove palm + thumb + 3 curved fingers -->
        <path d="M-10,10 C-15,5 -18,-3 -13,-8 C-10,-11 -6,-7 -6,-4 C-7,-12 -4,-18 1,-18 C5,-18 6,-12 6,-7 C8,-14 12,-16 15,-12 C18,-8 15,-1 13,3 C16,1 18,4 16,8 C13,12 4,13 -10,10 Z"
              fill="#FAF6EE" stroke="#1E564E" stroke-width="3.4" stroke-linejoin="round"/>
        <!-- Cel-shade crescent on lower palm -->
        <path d="M-7,8 Q3,11 12,7" fill="none" stroke="#DFD5BF" stroke-width="3" stroke-linecap="round"/>
        <!-- Classic 3 parallel 1930s glove stitch lines -->
        <line x1="-4" y1="-2" x2="-3" y2="5" stroke="#1E564E" stroke-width="2.1" stroke-linecap="round"/>
        <line x1="1" y1="-3" x2="2" y2="5" stroke="#1E564E" stroke-width="2.1" stroke-linecap="round"/>
        <line x1="6" y1="-1" x2="6" y2="5" stroke="#1E564E" stroke-width="2.1" stroke-linecap="round"/>
      </g>
    `;
  }

  /**
   * Plump 1930s Cel-Shaded Cartoon Shoe
   */
  function shoeSVG(x, y, rot = 0, flipX = false) {
    const sx = flipX ? -1 : 1;
    return `
      <g transform="translate(${x}, ${y}) rotate(${rot}) scale(${sx}, 1)">
        <!-- Dark sole -->
        <ellipse cx="4" cy="9" rx="23" ry="6" fill="#11372F"/>
        <!-- Bulbous golden shoe body -->
        <path d="M-18,6 C-20,-7 -6,-13 6,-10 C19,-8 28,-2 26,6 C24,11 -16,11 -18,6 Z"
              fill="#F2B705" stroke="#1E564E" stroke-width="4" stroke-linejoin="round"/>
        <!-- Cel-shading bottom edge -->
        <path d="M-14,7 Q6,10 22,5" fill="none" stroke="#C98E00" stroke-width="3.5" stroke-linecap="round"/>
        <!-- Glossy toe highlight -->
        <ellipse cx="12" cy="-3" rx="7" ry="3" transform="rotate(14 12 -3)" fill="#FFF4C2" opacity="0.85"/>
      </g>
    `;
  }

  /**
   * Cel-Shaded 1930s Torso + Two-Button Yellow Shorts
   */
  function torsoShortsSVG(lean = 0) {
    return `
      <g transform="rotate(${lean})">
        <!-- Deep emerald turtleneck torso -->
        <path d="M-30,-52 C-34,-26 -34,-8 -32,6 L32,6 C34,-8 34,-26 30,-52 C18,-60 -18,-60 -30,-52 Z"
              fill="#1E564E" stroke="#11372F" stroke-width="4.5" stroke-linejoin="round"/>
        <!-- Cel-shade torso right rim & chest specular -->
        <path d="M18,-52 C24,-30 24,-10 22,3" fill="none" stroke="#11372F" stroke-width="8" stroke-linecap="round" opacity="0.38"/>
        <path d="M-18,-44 C-21,-28 -20,-16 -18,-8" fill="none" stroke="#378E7F" stroke-width="4.5" stroke-linecap="round" opacity="0.5"/>
        <!-- Golden cel-shaded 1930s shorts -->
        <path d="M-35,-4 C-38,14 -36,28 -24,33 L-4,33 L0,22 L4,33 L24,33 C36,28 38,14 35,-4 Z"
              fill="#F2B705" stroke="#1E564E" stroke-width="4.5" stroke-linejoin="round"/>
        <!-- Shorts cel-shadow & highlight -->
        <path d="M22,-1 C28,12 27,23 18,29 L-22,29" fill="none" stroke="#D19300" stroke-width="5.5" stroke-linecap="round" opacity="0.55"/>
        <path d="M-25,3 Q-14,0 -6,3" fill="none" stroke="#FFF4C2" stroke-width="3.5" stroke-linecap="round" opacity="0.7"/>
        <!-- Two signature cream buttons with tiny shine -->
        <ellipse cx="-13" cy="13" rx="5.5" ry="7.2" fill="#FAF6EE" stroke="#1E564E" stroke-width="2.6"/>
        <ellipse cx="13" cy="13" rx="5.5" ry="7.2" fill="#FAF6EE" stroke="#1E564E" stroke-width="2.6"/>
        <circle cx="-14.5" cy="10.5" r="1.4" fill="#FFFFFF"/>
        <circle cx="11.5" cy="10.5" r="1.4" fill="#FFFFFF"/>
      </g>
    `;
  }

  /**
   * Upgraded 1930s Cuphead-style «لمّة» Beret Mascot Head
   * expressions: 'happy' | 'chill' | 'shock' | 'worried' | 'angry' | 'furious' | 'dizzy'
   */
  function mascotHeadSVG(expression = 'happy') {
    let cheeks = `
      <ellipse cx="-24" cy="10" rx="7.5" ry="5" fill="#F29E74" opacity="0.48"/>
      <ellipse cx="24" cy="10" rx="7.5" ry="5" fill="#F29E74" opacity="0.48"/>
    `;
    let eyes = `
      <ellipse cx="-13" cy="-5" rx="8.2" ry="13.5" fill="#FFFFFF" stroke="#1E564E" stroke-width="2.8"/>
      <ellipse cx="13" cy="-5" rx="8.2" ry="13.5" fill="#FFFFFF" stroke="#1E564E" stroke-width="2.8"/>
      <ellipse cx="-11" cy="-5" rx="5.6" ry="9.8" fill="#1E564E"/>
      <polygon points="-11,-5 -4,-11 -4,-1" fill="#FAF6EE"/>
      <ellipse cx="11" cy="-5" rx="5.6" ry="9.8" fill="#1E564E"/>
      <polygon points="11,-5 18,-11 18,-1" fill="#FAF6EE"/>
      <path class="ct-brow-l" d="M-23,-21 Q-14,-28 -5,-21" fill="none" stroke="#1E564E" stroke-width="3.6" stroke-linecap="round"/>
      <path class="ct-brow-r" d="M5,-21 Q14,-28 23,-21" fill="none" stroke="#1E564E" stroke-width="3.6" stroke-linecap="round"/>
    `;
    let mouth = `
      <path d="M-19,12 Q0,32 19,11 Q9,17 -19,12 Z" fill="#1E564E" stroke="#1E564E" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M-9,22 Q0,17 10,21 Q0,27 -9,22 Z" fill="#E86A58"/>
      <path d="M-14,13 Q0,17 14,13" fill="none" stroke="#FAF6EE" stroke-width="2.4" stroke-linecap="round"/>
    `;
    let extra = '';

    if (expression === 'chill') {
      eyes = `
        <rect x="-26" y="-14" width="22" height="15" rx="6" fill="#1E564E" stroke="#11372F" stroke-width="3.2"/>
        <rect x="4" y="-14" width="22" height="15" rx="6" fill="#1E564E" stroke="#11372F" stroke-width="3.2"/>
        <line x1="-4" y1="-8" x2="4" y2="-8" stroke="#11372F" stroke-width="3.6"/>
        <line x1="-22" y1="-10" x2="-15" y2="-3" stroke="#FAF6EE" stroke-width="2.6" stroke-linecap="round" opacity="0.75"/>
        <line x1="8" y1="-10" x2="15" y2="-3" stroke="#FAF6EE" stroke-width="2.6" stroke-linecap="round" opacity="0.75"/>
      `;
      mouth = `<path d="M-15,12 Q2,24 18,10" fill="none" stroke="#1E564E" stroke-width="4" stroke-linecap="round"/>`;
    } else if (expression === 'shock') {
      cheeks = `
        <ellipse cx="-24" cy="11" rx="6.5" ry="4" fill="#9BB8B2" opacity="0.5"/>
        <ellipse cx="24" cy="11" rx="6.5" ry="4" fill="#9BB8B2" opacity="0.5"/>
      `;
      eyes = `
        <ellipse cx="-14" cy="-2" rx="8.5" ry="10.5" fill="#FFFFFF" stroke="#1E564E" stroke-width="3.2"/>
        <ellipse cx="14" cy="-2" rx="8.5" ry="10.5" fill="#FFFFFF" stroke="#1E564E" stroke-width="3.2"/>
        <circle cx="-13" cy="2" r="3.6" fill="#1E564E"/>
        <circle cx="13" cy="2" r="3.6" fill="#1E564E"/>
        <path d="M-24,-7 L-4,-4" stroke="#1E564E" stroke-width="4.8" stroke-linecap="round"/>
        <path d="M4,-4 L24,-7" stroke="#1E564E" stroke-width="4.8" stroke-linecap="round"/>
      `;
      mouth = `<ellipse cx="0" cy="18" rx="9" ry="5.5" fill="#1E564E"/>`;
      extra = `<path d="M32,-18 C36,-8 38,-2 33,2 C28,-2 30,-8 32,-18 Z" fill="#8CD4E8" stroke="#1E564E" stroke-width="2.4"/>`;
    } else if (expression === 'worried') {
      cheeks = `
        <ellipse cx="-24" cy="11" rx="7.5" ry="4.8" fill="#E67A68" opacity="0.5"/>
        <ellipse cx="24" cy="11" rx="7.5" ry="4.8" fill="#E67A68" opacity="0.5"/>
      `;
      eyes = `
        <ellipse cx="-13" cy="-3" rx="9" ry="12" fill="#FFFFFF" stroke="#1E564E" stroke-width="3.2"/>
        <ellipse cx="13" cy="-3" rx="9" ry="12" fill="#FFFFFF" stroke="#1E564E" stroke-width="3.2"/>
        <circle cx="-12" cy="-2" r="4" fill="#1E564E"/>
        <circle cx="14" cy="-2" r="4" fill="#1E564E"/>
        <circle cx="-10.5" cy="-4" r="1.5" fill="#FFFFFF"/>
        <circle cx="15.5" cy="-4" r="1.5" fill="#FFFFFF"/>
        <path d="M-24,-13 Q-14,-21 -5,-18" fill="none" stroke="#1E564E" stroke-width="4" stroke-linecap="round"/>
        <path d="M5,-18 Q14,-21 24,-13" fill="none" stroke="#1E564E" stroke-width="4" stroke-linecap="round"/>
      `;
      mouth = `<path d="M-15,19 Q-7,13 0,18 Q7,23 15,17" fill="none" stroke="#1E564E" stroke-width="3.8" stroke-linecap="round"/>`;
      extra = `
        <path class="ct-sweat-drop" d="M31,-22 C36,-11 39,-3 33,2 C27,-3 29,-11 31,-22 Z" fill="#8CD4E8" stroke="#1E564E" stroke-width="2.5"/>
        <path class="ct-sweat-drop s2" d="M-33,-8 C-37,1 -39,7 -34,11 C-29,7 -31,1 -33,-8 Z" fill="#8CD4E8" stroke="#1E564E" stroke-width="2.3"/>
      `;
    } else if (expression === 'angry' || expression === 'furious') {
      const isFurious = expression === 'furious';
      cheeks = `
        <circle cx="-22" cy="9" r="${isFurious ? 10 : 8}" fill="#D94E3B" opacity="${isFurious ? 0.72 : 0.55}"/>
        <circle cx="22" cy="9" r="${isFurious ? 10 : 8}" fill="#D94E3B" opacity="${isFurious ? 0.72 : 0.55}"/>
      `;
      eyes = `
        <ellipse cx="-13" cy="-3" rx="8.5" ry="10.5" fill="#FFFFFF" stroke="#1E564E" stroke-width="3"/>
        <ellipse cx="13" cy="-3" rx="8.5" ry="10.5" fill="#FFFFFF" stroke="#1E564E" stroke-width="3"/>
        <ellipse cx="-12" cy="-2" rx="5" ry="6.5" fill="#1E564E"/>
        <ellipse cx="12" cy="-2" rx="5" ry="6.5" fill="#1E564E"/>
        <circle cx="-10" cy="-5" r="2" fill="#FFFFFF"/>
        <circle cx="14" cy="-5" r="2" fill="#FFFFFF"/>
        <path d="M-26,-19 L-3,-8" stroke="#1E564E" stroke-width="5.5" stroke-linecap="round"/>
        <path d="M26,-19 L3,-8" stroke="#1E564E" stroke-width="5.5" stroke-linecap="round"/>
      `;
      mouth = `
        <path d="M-18,21 Q0,7 18,21 Z" fill="#D94E3B" stroke="#1E564E" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M-11,17 L11,17" stroke="#FAF6EE" stroke-width="3.6" stroke-linecap="round"/>
      `;
      if (isFurious) {
        extra = `
          <!-- Classic anime/cartoon anger vein + sparks -->
          <path d="M24,-28 L29,-23 M34,-28 L29,-23 M26,-18 L31,-23 M36,-18 L31,-23" stroke="#D94E3B" stroke-width="3.2" stroke-linecap="round"/>
        `;
      }
    } else if (expression === 'dizzy') {
      eyes = `
        <circle cx="-14" cy="-3" r="9.5" fill="#FFFFFF" stroke="#1E564E" stroke-width="3.2"/>
        <path d="M-14,-3 m-4.5,0 a4.5,4.5 0 1,0 9,0 a2.6,2.6 0 1,0 -5.2,0" fill="none" stroke="#1E564E" stroke-width="2.6"/>
        <circle cx="14" cy="-3" r="9.5" fill="#FFFFFF" stroke="#1E564E" stroke-width="3.2"/>
        <path d="M14,-3 m-4.5,0 a4.5,4.5 0 1,0 9,0 a2.6,2.6 0 1,0 -5.2,0" fill="none" stroke="#1E564E" stroke-width="2.6"/>
        <path d="M-22,-16 Q-14,-21 -6,-15" fill="none" stroke="#1E564E" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M6,-15 Q14,-21 22,-16" fill="none" stroke="#1E564E" stroke-width="3.2" stroke-linecap="round"/>
      `;
      mouth = `<path d="M-15,17 Q-7,11 0,17 Q7,23 15,16" fill="none" stroke="#1E564E" stroke-width="3.8" stroke-linecap="round"/>`;
    }

    const faceFill = expression === 'furious' ? '#FFE4DB' : '#FAF6EE';

    return `
      <g class="ct-mascot-head">
        <!-- Small cartoon ears -->
        <ellipse cx="-35" cy="2" rx="6" ry="9" fill="${faceFill}" stroke="#1E564E" stroke-width="3.6"/>
        <ellipse cx="35" cy="2" rx="6" ry="9" fill="${faceFill}" stroke="#1E564E" stroke-width="3.6"/>
        <!-- Cream cartoon face with cel-shadow -->
        <circle cx="0" cy="0" r="37" fill="${faceFill}" stroke="#1E564E" stroke-width="4.6"/>
        <path d="M24,-24 A34,34 0 0,1 -16,32 A35,35 0 0,0 24,-24 Z" fill="#E6DAC2" opacity="0.55"/>
        <!-- Iconic French Beret with cel-shading & glossy highlight -->
        <g transform="rotate(-12)">
          <path d="M-40,-18 C-44,-46 12,-55 38,-33 C48,-24 40,-9 24,-13 C6,-18 -20,-15 -40,-18 Z"
                fill="#1E564E" stroke="#11372F" stroke-width="4.2" stroke-linejoin="round"/>
          <!-- Beret deep cel-shadow along brim -->
          <path d="M-36,-19 Q2,-16 32,-17 C36,-21 36,-26 30,-28 C12,-20 -18,-23 -36,-19 Z" fill="#11372F" opacity="0.45"/>
          <!-- Beret stem -->
          <path d="M-14,-45 L-18,-56 L-9,-58 L-6,-46 Z" fill="#8A5A2B" stroke="#1E564E" stroke-width="3.2" stroke-linejoin="round"/>
          <!-- Beret top glossy highlight -->
          <path d="M-24,-30 Q2,-41 22,-28" fill="none" stroke="#42AD9B" stroke-width="3.4" stroke-linecap="round" opacity="0.72"/>
        </g>
        ${cheeks}
        ${eyes}
        <!-- Cel-shaded Golden Button Nose -->
        <ellipse cx="0" cy="6" rx="6" ry="4.4" fill="#F2B705" stroke="#1E564E" stroke-width="2.7"/>
        <ellipse cx="-2" cy="4.8" rx="2" ry="1.1" fill="#FFF7D4"/>
        ${mouth}
        ${extra}
      </g>
    `;
  }

  // ==================== SCENE 1: «ابدأ اللعب» (PRESERVED & UPGRADED GLOVES/CEL-SHADING) ====================
  function buildStartGameHTML() {
    return `
      <div class="ct-camera ct-scene-start">
        <div class="ct-halftone"></div>
        <svg class="ct-stage-svg" viewBox="0 0 1200 675" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="1200" height="675" fill="#FAF6EE"/>
          <g class="ct-sunburst" transform="translate(600, 310)">
            <circle r="175" fill="#F2B705" opacity="0.16"/>
            <circle r="120" fill="#F2B705" opacity="0.22"/>
          </g>

          <g class="ct-wave-back">
            <path d="M-200,455 Q-50,415 100,455 T400,455 T700,455 T1000,455 T1300,455 T1600,455 L1600,900 L-200,900 Z"
                  fill="#2D7E72" stroke="#1E564E" stroke-width="5"/>
          </g>

          <g class="ct-floater-group">
            <g transform="translate(600, 425)">
              <g class="ct-umbrella" transform="translate(52, -25)">
                <line x1="0" y1="35" x2="12" y2="-98" stroke="#1E564E" stroke-width="6" stroke-linecap="round"/>
                <g transform="translate(12, -98) rotate(8)">
                  <path d="M-78,12 C-66,-44 66,-44 78,12 Z" fill="#F2B705" stroke="#1E564E" stroke-width="5" stroke-linejoin="round"/>
                  <path d="M-34,12 C-26,-38 26,-38 34,12 Z" fill="#1E564E" stroke="#1E564E" stroke-width="3"/>
                  <path d="M-10,12 C-6,-36 6,-36 10,12 Z" fill="#FAF6EE"/>
                  <circle cx="0" cy="-35" r="7" fill="#FAF6EE" stroke="#1E564E" stroke-width="3.5"/>
                </g>
              </g>

              <ellipse cx="0" cy="22" rx="95" ry="30" fill="#F2B705" stroke="#1E564E" stroke-width="5"/>
              <ellipse cx="0" cy="22" rx="52" ry="15" fill="#1E564E"/>

              <g transform="translate(0, -18)">
                <path d="M-28,-8 C-30,10 -28,26 -24,34 L24,34 C28,26 30,10 28,-8 C16,-14 -16,-14 -28,-8 Z"
                      fill="#1E564E" stroke="#11372F" stroke-width="4.5"/>
                <path d="M-24,2 C-44,12 -58,8 -68,-10" fill="none" stroke="#1E564E" stroke-width="11" stroke-linecap="round"/>
                ${gloveSVG(-70, -14, -22, 0.86, true)}
                <g transform="translate(-80, -40) rotate(-10)">
                  <line x1="6" y1="-22" x2="2" y2="2" stroke="#D94E3B" stroke-width="4.5" stroke-linecap="round"/>
                  <polygon points="-11,0 13,0 9,28 -7,28" fill="#FAF6EE" stroke="#1E564E" stroke-width="3.5" stroke-linejoin="round"/>
                  <rect x="-9" y="8" width="20" height="8" fill="#F2B705"/>
                </g>
                <path d="M24,2 C44,10 56,14 66,22" fill="none" stroke="#1E564E" stroke-width="11" stroke-linecap="round"/>
                ${gloveSVG(68, 22, 40, 0.82, false)}
                <g transform="translate(0, -42)">
                  ${mascotHeadSVG('chill')}
                </g>
              </g>

              <path d="M-95,22 A95,30 0 0,0 95,22 L52,22 A52,15 0 0,1 -52,22 Z"
                    fill="#F2B705" stroke="#1E564E" stroke-width="5" stroke-linejoin="round"/>
              <path d="M-42,46 L-30,34 M30,34 L42,46" stroke="#FAF6EE" stroke-width="9" stroke-linecap="round"/>
            </g>
          </g>

          <g class="ct-wave-front">
            <path d="M-200,480 Q-40,440 120,480 T440,480 T760,480 T1080,480 T1400,480 L1400,900 L-200,900 Z"
                  fill="#1E564E" stroke="#11372F" stroke-width="6"/>
            <path d="M-180,495 Q-20,458 140,495 T460,495 T780,495 T1100,495"
                  fill="none" stroke="#FAF6EE" stroke-width="5" stroke-linecap="round" opacity="0.45"/>
          </g>

          <g class="ct-surge-wave">
            <path d="M-120,90 Q60,15 240,90 T600,90 T960,90 T1320,90 L1320,920 L-120,920 Z"
                  fill="#1E564E" stroke="#11372F" stroke-width="7"/>
            <path d="M-100,96 Q80,22 260,96 T620,96 T980,96 T1340,96"
                  fill="none" stroke="#FAF6EE" stroke-width="11" stroke-linecap="round"/>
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

        <div class="ct-caption-pill">${window.LammaIcons ? window.LammaIcons.svg('wave', { size: 20 }) : ''} تجهّزوا… انطلاق المباراة!</div>
        <button type="button" class="ct-skip-pill">اضغط في أي مكان للتخطي ${window.LammaIcons ? window.LammaIcons.svg('skip', { size: 15 }) : ''}</button>
      </div>
    `;
  }

  // ==================== SCENE 2: «ولا كلمة» (SIUUU + «سييي!» -> «ميسي!» -> SIGH -> THEATER CURTAIN CLOSE & OPEN!) ====================
  function buildCharadesHTML() {
    const audienceBuddy = (x, y, shirtColor, hatColor, delayCls, isCenter = false) => `
      <g class="ct-buddy ${delayCls}" transform="translate(${x}, ${y})">
        <!-- Dynamic floor shadow -->
        <ellipse cx="0" cy="64" rx="${isCenter ? 42 : 36}" ry="11" fill="#1E564E" opacity="0.16"/>
        <!-- Curved rubber-hose legs & mini shoes -->
        <path d="M-11,40 Q-14,52 -13,59" fill="none" stroke="#1E564E" stroke-width="10" stroke-linecap="round"/>
        <path d="M11,40 Q14,52 13,59" fill="none" stroke="#1E564E" stroke-width="10" stroke-linecap="round"/>
        <ellipse cx="-16" cy="61" rx="14" ry="7" fill="#F2B705" stroke="#1E564E" stroke-width="3.2"/>
        <ellipse cx="16" cy="61" rx="14" ry="7" fill="#F2B705" stroke="#1E564E" stroke-width="3.2"/>
        <!-- Rounded shoulders & cel-shaded torso -->
        <path d="M-26,4 C-28,-8 -14,-13 0,-13 C14,-13 28,-8 26,4 L24,36 L-24,36 Z"
              fill="${shirtColor}" stroke="#1E564E" stroke-width="4.2" stroke-linejoin="round"/>
        <path d="M12,-10 C20,-6 21,10 19,32" fill="none" stroke="#11372F" stroke-width="6" stroke-linecap="round" opacity="0.22"/>
        <!-- Pants -->
        <rect x="-23" y="27" width="46" height="19" rx="7" fill="#1E564E"/>
        <!-- Curved Left Arm + Glove resting thoughtfully -->
        <path d="M-24,2 C-38,12 -36,28 -22,30" fill="none" stroke="#1E564E" stroke-width="9.5" stroke-linecap="round"/>
        ${gloveSVG(-22, 31, 70, 0.68, true)}
        ${isCenter ? `
          <!-- Excited Raising Arm with real cartoon glove! -->
          <g class="ct-raise-arm">
            <path d="M22,2 C46,-18 52,-54 44,-88" fill="none" stroke="#1E564E" stroke-width="10.5" stroke-linecap="round"/>
            ${gloveSVG(44, -96, 8, 0.85, false)}
          </g>
        ` : `
          <!-- Curved Right Arm + Glove leaning in attentively -->
          <path d="M24,2 C38,10 40,24 28,28" fill="none" stroke="#1E564E" stroke-width="9.5" stroke-linecap="round"/>
          ${gloveSVG(30, 28, -50, 0.68, false)}
        `}
        <!-- Expressive Head looking intently right at mascot -->
        <g transform="translate(0, -34)">
          <circle cx="-26" cy="2" r="5" fill="#FAF6EE" stroke="#1E564E" stroke-width="3"/>
          <circle cx="0" cy="0" r="28" fill="#FAF6EE" stroke="#1E564E" stroke-width="4.2"/>
          <!-- Cap / Hat -->
          <path d="M-26,-12 C-24,-34 18,-36 28,-12 Z" fill="${hatColor}" stroke="#1E564E" stroke-width="3.8" stroke-linejoin="round"/>
          <path d="M10,-13 L33,-10" stroke="#1E564E" stroke-width="4.5" stroke-linecap="round"/>
          <!-- Rosy cheek -->
          <ellipse cx="18" cy="7" rx="5.5" ry="3.6" fill="#F29E74" opacity="0.55"/>
          <!-- Tracking eyes focused on mascot -->
          <g class="ct-audience-eyes">
            <ellipse cx="5" cy="-3" rx="6" ry="9" fill="#FFFFFF" stroke="#1E564E" stroke-width="2.5"/>
            <ellipse cx="18" cy="-3" rx="6" ry="9" fill="#FFFFFF" stroke="#1E564E" stroke-width="2.5"/>
            <circle cx="7.5" cy="-3" r="3.6" fill="#1E564E"/>
            <circle cx="20.5" cy="-3" r="3.6" fill="#1E564E"/>
            <circle cx="8.8" cy="-5" r="1.4" fill="#FFFFFF"/>
            <circle cx="21.8" cy="-5" r="1.4" fill="#FFFFFF"/>
          </g>
          <!-- Expressive Brows -->
          <path d="M0,-15 Q6,-19 11,-15" fill="none" stroke="#1E564E" stroke-width="3" stroke-linecap="round"/>
          <path d="M13,-15 Q19,-19 24,-15" fill="none" stroke="#1E564E" stroke-width="3" stroke-linecap="round"/>
          <!-- Mouth -->
          ${isCenter
            ? `<ellipse cx="13" cy="12" rx="7.5" ry="6.5" fill="#1E564E"/><ellipse cx="13" cy="14" rx="4" ry="2.5" fill="#E86A58"/>`
            : `<path d="M4,11 Q13,17 21,10" fill="none" stroke="#1E564E" stroke-width="3.2" stroke-linecap="round"/>`
          }
        </g>
      </g>
    `;

    // Theater curtain folds SVG helper (deep emerald #1E564E with dark folds + warm gold #F2B705 trim & tassel)
    const curtainPanelSVG = (side) => {
      const isLeft = side === 'left';
      return `
        <svg class="ct-curtain-svg" viewBox="0 0 640 720" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="ctCurtainGrad_${side}" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#143D37"/>
              <stop offset="14%" stop-color="#1E564E"/>
              <stop offset="28%" stop-color="#123832"/>
              <stop offset="44%" stop-color="#23655B"/>
              <stop offset="58%" stop-color="#133933"/>
              <stop offset="74%" stop-color="#1E564E"/>
              <stop offset="88%" stop-color="#11342F"/>
              <stop offset="100%" stop-color="#1E564E"/>
            </linearGradient>
          </defs>
          <!-- Main pleated velvet fabric -->
          <rect x="0" y="0" width="640" height="720" fill="url(#ctCurtainGrad_${side})"/>
          <!-- Deep vertical drapery fold outlines -->
          <path d="M90,0 Q105,360 85,720 M190,0 Q210,360 185,720 M300,0 Q320,360 295,720 M410,0 Q428,360 405,720 M520,0 Q536,360 515,720"
                fill="none" stroke="#0C2622" stroke-width="5" opacity="0.55"/>
          <!-- Subtle warm gold sheen highlights along ridges -->
          <path d="M138,0 Q150,360 132,720 M355,0 Q370,360 350,720 M465,0 Q478,360 460,720"
                fill="none" stroke="#378B7D" stroke-width="4" opacity="0.35"/>
          <!-- Gold ornate inner hem + rope tieback -->
          <rect x="${isLeft ? 612 : 0}" y="0" width="28" height="720" fill="#F2B705" stroke="#11372F" stroke-width="5"/>
          <path d="M${isLeft ? 626 : 14},0 V720" stroke="#FFF1B8" stroke-width="3" stroke-dasharray="14 12" opacity="0.8"/>
          <!-- Gold braided tieback tassel -->
          <path d="M${isLeft ? 620 : 20},410 Q${isLeft ? 480 : 160},445 ${isLeft ? 390 : 250},400"
                fill="none" stroke="#F2B705" stroke-width="14" stroke-linecap="round"/>
          <path d="M${isLeft ? 620 : 20},410 Q${isLeft ? 480 : 160},445 ${isLeft ? 390 : 250},400"
                fill="none" stroke="#11372F" stroke-width="3.5" stroke-dasharray="8 8"/>
          <circle cx="${isLeft ? 620 : 20}" cy="410" r="18" fill="#F2B705" stroke="#11372F" stroke-width="4.5"/>
          <!-- Top golden scalloped valance -->
          <path d="M0,0 H640 V54 Q560,92 480,54 Q400,92 320,54 Q240,92 160,54 Q80,92 0,54 Z"
                fill="#143D37" stroke="#F2B705" stroke-width="6"/>
        </svg>
      `;
    };

    return `
      <div class="ct-seamless-root ct-scene-charades">
        <!-- Inner animated stage (auto-hides while curtains are closed so real Lobby shines through!) -->
        <div class="ct-stage-layer ct-ch-stage-layer">
          <div class="ct-camera ct-ch-camera">
            <div class="ct-halftone"></div>
            <svg class="ct-stage-svg" viewBox="0 0 1200 675" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
              <rect width="1200" height="675" fill="#FAF6EE"/>
              <!-- Warm stage spotlight beam -->
              <polygon points="840,0 590,565 1090,565" fill="#F2B705" opacity="0.11"/>
              <!-- Vintage theater floor ellipse -->
              <ellipse cx="600" cy="548" rx="510" ry="74" fill="#EFE7D3" stroke="#1E564E" stroke-width="4.5"/>

              <!-- 3 Upgraded Expressive Audience Buddies on the Left -->
              ${audienceBuddy(188, 456, '#2D9481', '#1E564E', 'b-left', false)}
              ${audienceBuddy(448, 456, '#D94E3B', '#8A5A2B', 'b-right', false)}
              ${audienceBuddy(318, 466, '#F2B705', '#1E564E', 'b-center', true)}

              <!-- Comic Speech Bubble #1 above Mascot during Ronaldo Siuuu Pose: «سييي!» -->
              <g class="ct-siuuu-bubble" transform="translate(835, 138)">
                <path d="M-108,-54 H108 Q138,-54 138,-24 V28 Q138,58 108,58 H16 L0,92 L-16,58 H-108 Q-138,58 -138,28 V-24 Q-138,-54 -108,-54 Z"
                      fill="#F2B705" stroke="#1E564E" stroke-width="6" stroke-linejoin="round"/>
                <path d="M-116,-36 Q-60,-46 -20,-42" fill="none" stroke="#FFF6D6" stroke-width="5" stroke-linecap="round" opacity="0.75"/>
                <text x="0" y="18" text-anchor="middle" font-family="Cairo, sans-serif" font-size="54" font-weight="900" fill="#1E564E">سييي!</text>
              </g>

              <!-- Comic Speech Bubble #2 above Center Buddy: «ميسي!» -->
              <g class="ct-messi-bubble" transform="translate(360, 224)">
                <path d="M-108,-58 H108 Q138,-58 138,-28 V32 Q138,62 108,62 H18 L-12,98 L-16,62 H-108 Q-138,62 -138,32 V-28 Q-138,-58 -108,-58 Z"
                      fill="#FFFFFF" stroke="#1E564E" stroke-width="6" stroke-linejoin="round"/>
                <text x="0" y="16" text-anchor="middle" font-family="Cairo, sans-serif" font-size="54" font-weight="900" fill="#1E564E">ميسي!</text>
              </g>

              <!-- Our Upgraded Rubber-Hose Beret Mascot on the Right -->
              <g transform="translate(835, 456)">
                <!-- Dynamic floor shadow (shrinks on Siuuu jump!) -->
                <ellipse class="ct-siuuu-shadow" cx="0" cy="78" rx="74" ry="18" fill="#1E564E" opacity="0.20"/>

                <!-- PHASE 1: Iconic Ronaldo "Siuuu!" Jump & Spread-Arms Pose -->
                <g class="ct-siuuu-pose">
                  <g class="ct-action-lines" stroke="#F2B705" stroke-width="5.5" stroke-linecap="round">
                    <line x1="-122" y1="-92" x2="-165" y2="-118"/>
                    <line x1="122" y1="-92" x2="165" y2="-118"/>
                    <line x1="-132" y1="6" x2="-174" y2="14"/>
                    <line x1="132" y1="6" x2="174" y2="14"/>
                  </g>
                  <!-- Curved Rubber-Hose Wide Legs + Cel-Shaded Shoes -->
                  <path d="M-14,24 C-26,44 -38,56 -52,68" fill="none" stroke="#1E564E" stroke-width="14" stroke-linecap="round"/>
                  <path d="M14,24 C26,44 38,56 52,68" fill="none" stroke="#1E564E" stroke-width="14" stroke-linecap="round"/>
                  ${shoeSVG(-58, 72, -12, true)}
                  ${shoeSVG(58, 72, 12, false)}
                  <!-- Curved Rubber-Hose Spread Arms + Real 3-Line Cartoon Gloves -->
                  <path d="M-28,-38 C-56,-22 -80,-4 -102,16" fill="none" stroke="#1E564E" stroke-width="13" stroke-linecap="round"/>
                  <path d="M28,-38 C56,-22 80,-4 102,16" fill="none" stroke="#1E564E" stroke-width="13" stroke-linecap="round"/>
                  ${gloveSVG(-110, 22, -135, 1.05, true)}
                  ${gloveSVG(110, 22, 135, 1.05, false)}
                  ${torsoShortsSVG(0)}
                  <g transform="translate(0, -96) scale(1.18)">
                    ${mascotHeadSVG('happy')}
                  </g>
                </g>

                <!-- PHASE 2: Shocked & Disappointed Slumped Mascot + Comedic Sigh Cloud «هااااه...» -->
                <g class="ct-sigh-pose">
                  <path d="M-14,26 C-18,46 -18,58 -18,70" fill="none" stroke="#1E564E" stroke-width="13.5" stroke-linecap="round"/>
                  <path d="M14,26 C18,46 18,58 18,70" fill="none" stroke="#1E564E" stroke-width="13.5" stroke-linecap="round"/>
                  ${shoeSVG(-24, 74, 0, true)}
                  ${shoeSVG(24, 74, 0, false)}
                  <!-- Heavy drooped curved rubber-hose arms + gloves -->
                  <path d="M-30,-30 C-50,4 -48,34 -36,52" fill="none" stroke="#1E564E" stroke-width="12.5" stroke-linecap="round"/>
                  <path d="M30,-30 C50,4 48,34 36,52" fill="none" stroke="#1E564E" stroke-width="12.5" stroke-linecap="round"/>
                  ${gloveSVG(-36, 58, 175, 0.96, true)}
                  ${gloveSVG(36, 58, -175, 0.96, false)}
                  <g transform="translate(0, 10)">
                    ${torsoShortsSVG(0)}
                  </g>
                  <g transform="translate(0, -82) scale(1.18)">
                    ${mascotHeadSVG('shock')}
                  </g>
                  <g class="ct-sigh-cloud" transform="translate(-142, -96)">
                    <path d="M-68,0 C-74,-28 -36,-42 -14,-30 C4,-50 48,-46 58,-20 C84,-16 84,22 54,26 C38,40 -14,40 -34,26 C-62,30 -76,16 -68,0 Z"
                          fill="#FFFFFF" stroke="#1E564E" stroke-width="4.5" stroke-linejoin="round"/>
                    <text x="6" y="10" text-anchor="middle" font-family="Cairo, sans-serif" font-size="34" font-weight="900" fill="#1E564E">هااااه...</text>
                  </g>
                </g>
              </g>
            </svg>
            <div class="ct-caption-pill">${window.LammaIcons ? window.LammaIcons.svg('shush', { size: 20 }) : ''} ولا كلمة — مثّلها صح ولا تنصدم!</div>
          </div>
        </div>

        <!-- THEATER CURTAINS (Emerald #1E564E + Gold #F2B705): Sweep SHUT then PART OPEN to reveal live Lobby! -->
        <div class="ct-curtain-wrap" aria-hidden="true">
          <div class="ct-curtain ct-curtain-left">${curtainPanelSVG('left')}</div>
          <div class="ct-curtain ct-curtain-right">${curtainPanelSVG('right')}</div>
        </div>

        <button type="button" class="ct-skip-pill">اضغط في أي مكان للتخطي ${window.LammaIcons ? window.LammaIcons.svg('skip', { size: 15 }) : ''}</button>
      </div>
    `;
  }

  // ==================== SCENE 3: «سؤال وجواب» (3 RAPID WRONG X's -> ESCALATING RAGE -> FULL-SCREEN SHATTER REVEAL!) ====================
  function buildSeenJeemHTML() {
    // 14 Full-Screen Backdrop Wall Shards that tile the entire 1200x675 canvas seamlessly,
    // then BLAST OUTWARD to reveal the real Seen Jeem Lobby directly behind!
    const wallShards = [
      { cls: 'ws1',  pts: '0,0 320,0 260,210 0,235',           fill: '#FAF6EE' },
      { cls: 'ws2',  pts: '320,0 640,0 595,195 260,210',       fill: '#FFFDF8' },
      { cls: 'ws3',  pts: '640,0 940,0 910,220 595,195',       fill: '#FAF6EE' },
      { cls: 'ws4',  pts: '940,0 1200,0 1200,245 910,220',     fill: '#F3ECE0' },
      { cls: 'ws5',  pts: '0,235 260,210 290,455 0,470',       fill: '#FFFDF8' },
      { cls: 'ws6',  pts: '260,210 595,195 570,440 290,455',   fill: '#FAF6EE' },
      { cls: 'ws7',  pts: '595,195 910,220 885,450 570,440',   fill: '#FFFDF8' },
      { cls: 'ws8',  pts: '910,220 1200,245 1200,480 885,450', fill: '#FAF6EE' },
      { cls: 'ws9',  pts: '0,470 290,455 340,675 0,675',       fill: '#EFE7D3' },
      { cls: 'ws10', pts: '290,455 570,440 620,675 340,675',   fill: '#FAF6EE' },
      { cls: 'ws11', pts: '570,440 885,450 925,675 620,675',   fill: '#EFE7D3' },
      { cls: 'ws12', pts: '885,450 1200,480 1200,675 925,675', fill: '#FAF6EE' }
    ].map(
      (s) => `<polygon class="ct-wall-shard ${s.cls}" points="${s.pts}" fill="${s.fill}" stroke="#1E564E" stroke-width="5" stroke-linejoin="round"/>`
    ).join('');

    return `
      <div class="ct-seamless-root ct-scene-qa">
        <!-- Pre-explosion opaque stage (vanishes right at explosion instant so shattered wall + live Lobby show through!) -->
        <div class="ct-stage-layer ct-qa-pre-stage">
          <div class="ct-camera ct-qa-camera">
            <div class="ct-halftone"></div>
            <svg class="ct-stage-svg" viewBox="0 0 1200 675" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <rect width="1200" height="675" fill="#FFFDF8"/>
              <ellipse cx="600" cy="576" rx="470" ry="54" fill="#EFE7D3" opacity="0.85"/>

              <!-- OFFICIAL 200 / 400 / 600 BOARD (shakes on each of the 3 wrong X's!) -->
              <g class="ct-qa-board-intact" transform="translate(665, 315)">
                <rect x="-204" y="-178" width="408" height="316" rx="22" fill="#1E564E" stroke="#11372F" stroke-width="8"/>
                <rect x="-184" y="-158" width="368" height="276" rx="14" fill="#FAF6EE" stroke="#11372F" stroke-width="4"/>
                <rect x="-184" y="-158" width="368" height="44" rx="10" fill="#1E564E"/>
                <text x="0" y="-128" text-anchor="middle" font-family="Cairo, sans-serif" font-size="24" font-weight="900" fill="#F2B705">لوحة الأسئلة</text>

                <!-- 3x3 Tiles (200 / 400 / 600) -->
                <g font-family="Cairo, sans-serif" font-size="28" font-weight="900" text-anchor="middle" fill="#1E564E">
                  <rect x="-164" y="-96" width="98" height="54" rx="10" fill="#D4EFE4" stroke="#1E564E" stroke-width="3.5"/>
                  <text x="-115" y="-59">200</text>
                  <rect x="-49" y="-96" width="98" height="54" rx="10" fill="#D4EFE4" stroke="#1E564E" stroke-width="3.5"/>
                  <text x="0" y="-59">200</text>
                  <rect x="66" y="-96" width="98" height="54" rx="10" fill="#D4EFE4" stroke="#1E564E" stroke-width="3.5"/>
                  <text x="115" y="-59">200</text>

                  <rect x="-164" y="-26" width="98" height="54" rx="10" fill="#FCEBA2" stroke="#1E564E" stroke-width="3.5"/>
                  <text x="-115" y="11">400</text>
                  <rect x="-49" y="-26" width="98" height="54" rx="10" fill="#FCEBA2" stroke="#1E564E" stroke-width="3.5"/>
                  <text x="0" y="11">400</text>
                  <rect x="66" y="-26" width="98" height="54" rx="10" fill="#FCEBA2" stroke="#1E564E" stroke-width="3.5"/>
                  <text x="115" y="11">400</text>

                  <rect x="-164" y="44" width="98" height="54" rx="10" fill="#FAD5CD" stroke="#1E564E" stroke-width="3.5"/>
                  <text x="-115" y="81">600</text>
                  <rect x="-49" y="44" width="98" height="54" rx="10" fill="#FAD5CD" stroke="#1E564E" stroke-width="3.5"/>
                  <text x="0" y="81">600</text>
                  <rect x="66" y="44" width="98" height="54" rx="10" fill="#FAD5CD" stroke="#1E564E" stroke-width="3.5"/>
                  <text x="115" y="81">600</text>
                </g>

                <!-- 3 Sequential Red Wrong X Stamps (Attempt 1 -> 2 -> 3!) -->
                <g class="ct-red-x-1" transform="translate(-115, -69)">
                  <circle r="38" fill="#D94E3B" stroke="#1E564E" stroke-width="5"/>
                  <path d="M-16,-16 L16,16 M16,-16 L-16,16" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round"/>
                </g>
                <g class="ct-red-x-2" transform="translate(0, 1)">
                  <circle r="44" fill="#D94E3B" stroke="#1E564E" stroke-width="5.5"/>
                  <path d="M-19,-19 L19,19 M19,-19 L-19,19" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round"/>
                </g>
                <g class="ct-red-x-3" transform="translate(95, 58)">
                  <circle r="56" fill="#D94E3B" stroke="#1E564E" stroke-width="6"/>
                  <path d="M-25,-25 L25,25 M25,-25 L-25,25" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round"/>
                </g>
              </g>

              <!-- Upgraded Rubber-Hose Mascot on Left: Escalating Rage across 3 Wrong X's -> Lunge Smash! -->
              <g class="ct-qa-mascot-wrap" transform="translate(330, 456)">
                <ellipse cx="0" cy="84" rx="64" ry="16" fill="#1E564E" opacity="0.18"/>

                <!-- Curved legs & shoes -->
                <path d="M-15,24 C-22,48 -24,62 -22,76" fill="none" stroke="#1E564E" stroke-width="14" stroke-linecap="round"/>
                <path d="M15,24 C22,48 24,62 22,76" fill="none" stroke="#1E564E" stroke-width="14" stroke-linecap="round"/>
                ${shoeSVG(-28, 80, -4, true)}
                ${shoeSVG(28, 80, 4, false)}
                <!-- Left curved rubber-hose arm + glove -->
                <path d="M-30,-32 C-62,-16 -56,12 -36,16" fill="none" stroke="#1E564E" stroke-width="13" stroke-linecap="round"/>
                ${gloveSVG(-38, 16, 85, 0.92, true)}
                ${torsoShortsSVG(0)}

                <!-- Pointing arm + wooden stick tapping 3 attempts -->
                <g class="ct-pointer-arm">
                  <path d="M26,-34 C56,-42 74,-48 92,-56" fill="none" stroke="#1E564E" stroke-width="13" stroke-linecap="round"/>
                  <line x1="94" y1="-60" x2="215" y2="-135" stroke="#8A5A2B" stroke-width="7.5" stroke-linecap="round"/>
                  ${gloveSVG(94, -58, 25, 0.95, false)}
                </g>

                <!-- 3-Stage Escalating Facial Expressions (Happy -> Angry -> Furious with Steam & Sparks!) -->
                <g class="ct-qa-face-1" transform="translate(0, -94) scale(1.18)">
                  ${mascotHeadSVG('happy')}
                </g>
                <g class="ct-qa-face-2" transform="translate(0, -94) scale(1.18)">
                  ${mascotHeadSVG('angry')}
                </g>
                <g class="ct-qa-face-3" transform="translate(0, -94) scale(1.18)">
                  ${mascotHeadSVG('furious')}
                  <!-- Cartoon rage steam & lightning sparks -->
                  <g class="ct-rage-fx">
                    <circle cx="-54" cy="-16" r="14" fill="#FFFFFF" stroke="#1E564E" stroke-width="3.2"/>
                    <circle cx="54" cy="-16" r="14" fill="#FFFFFF" stroke="#1E564E" stroke-width="3.2"/>
                    <path d="M-26,-56 L-36,-76 L-22,-74 L-30,-94" fill="none" stroke="#F2B705" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M26,-56 L36,-76 L22,-74 L30,-94" fill="none" stroke="#D94E3B" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
                  </g>
                </g>
              </g>
            </svg>
            <div class="ct-caption-pill">${window.LammaIcons ? window.LammaIcons.svg('chat', { size: 20 }) : ''} سؤال وجواب — ثلاث أخطاء وتنفجر اللوحة!</div>
          </div>
        </div>

        <!-- FULL-SCREEN SHATTER LAYER (Explodes at 1.85s — ENTIRE backdrop + board tiles blast outward revealing live Lobby!) -->
        <div class="ct-qa-explosion-layer" aria-hidden="true">
          <svg class="ct-stage-svg" viewBox="0 0 1200 675" preserveAspectRatio="xMidYMid slice">
            <!-- 12 Full-viewport backdrop wall shards that blast apart -->
            ${wallShards}
            <!-- Flying chalkboard & 200/400/600 tile shards -->
            <g transform="translate(600, 338)">
              <g class="ct-shard s1">
                <polygon points="-180,-140 -50,-125 -75,-35 -200,-55" fill="#1E564E" stroke="#11372F" stroke-width="5"/>
                <text x="-125" y="-75" text-anchor="middle" font-family="Cairo, sans-serif" font-size="30" font-weight="900" fill="#D4EFE4">200</text>
              </g>
              <g class="ct-shard s2">
                <polygon points="40,-150 190,-130 165,-30 25,-50" fill="#FCEBA2" stroke="#1E564E" stroke-width="5"/>
                <text x="108" y="-78" text-anchor="middle" font-family="Cairo, sans-serif" font-size="30" font-weight="900" fill="#1E564E">400</text>
              </g>
              <g class="ct-shard s3">
                <polygon points="-200,30 -55,15 -80,130 -210,110" fill="#FAD5CD" stroke="#1E564E" stroke-width="5"/>
                <text x="-135" y="85" text-anchor="middle" font-family="Cairo, sans-serif" font-size="30" font-weight="900" fill="#1E564E">600</text>
              </g>
              <g class="ct-shard s4">
                <polygon points="35,20 185,40 165,140 20,115" fill="#1E564E" stroke="#11372F" stroke-width="5"/>
                <text x="102" y="92" text-anchor="middle" font-family="Cairo, sans-serif" font-size="26" font-weight="900" fill="#F2B705">س ج</text>
              </g>
              <g class="ct-shard s5">
                <polygon points="-50,-45 55,-35 40,55 -60,45" fill="#D94E3B" stroke="#1E564E" stroke-width="5"/>
                <path d="M-20,-18 L20,22 M20,-18 L-20,22" stroke="#FFFFFF" stroke-width="9" stroke-linecap="round"/>
              </g>
              <!-- Giant Cartoon Explosion Starburst + Comic Smoke Puffs -->
              <polygon class="ct-smash-burst"
                       points="0,-210 50,-75 195,-110 85,12 175,145 30,82 -38,210 -65,70 -205,88 -95,-22 -175,-145 -38,-85"
                       fill="#F2B705" stroke="#1E564E" stroke-width="7" stroke-linejoin="round"/>
              <g class="ct-smoke-ring">
                <circle cx="-170" cy="-95" r="56" fill="#FAF6EE" stroke="#1E564E" stroke-width="5"/>
                <circle cx="175" cy="-85" r="52" fill="#FAF6EE" stroke="#1E564E" stroke-width="5"/>
                <circle cx="-150" cy="115" r="58" fill="#EFE7D3" stroke="#1E564E" stroke-width="5"/>
                <circle cx="165" cy="110" r="60" fill="#EFE7D3" stroke="#1E564E" stroke-width="5"/>
              </g>
            </g>
          </svg>
        </div>

        <button type="button" class="ct-skip-pill">اضغط في أي مكان للتخطي ${window.LammaIcons ? window.LammaIcons.svg('skip', { size: 15 }) : ''}</button>
      </div>
    `;
  }

  // ==================== SCENE 4: «توب 10» (3 FORBIDDEN STAMPS -> GIANT GOLD "10" CRUSH -> PULLS ENTIRE SCREEN DOWN!) ====================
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
      <div class="ct-seamless-root ct-scene-top10">
        <!-- Entire animation sheet gets dragged & folded straight DOWN by the falling weight of "10", unveiling live Lobby! -->
        <div class="ct-t10-collapse-sheet">
          <!-- Gold-trimmed top crease bar visible as the screen pulls downward from top to bottom -->
          <div class="ct-t10-pull-rim" aria-hidden="true"></div>
          <div class="ct-camera ct-t10-camera">
            <div class="ct-halftone"></div>
            <svg class="ct-stage-svg" viewBox="0 0 1200 675" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <rect width="1200" height="675" fill="#FAF6EE"/>
              <ellipse cx="600" cy="566" rx="475" ry="56" fill="#EFE7D3" stroke="#1E564E" stroke-width="4"/>

              <!-- Gleaming 1..10 Ranking Board (shakes on each forbidden hit!) -->
              <g class="ct-t10-board-wrap" transform="translate(755, 336)">
                <rect x="-138" y="-226" width="276" height="436" rx="22" fill="#FFFFFF" stroke="#1E564E" stroke-width="7"/>
                <rect x="-112" y="-250" width="224" height="52" rx="16" fill="#F2B705" stroke="#1E564E" stroke-width="6"/>
                <text x="0" y="-214" text-anchor="middle" font-family="Cairo, sans-serif" font-size="30" font-weight="900" fill="#1E564E">توب 10</text>
                ${rows}

                <!-- 3 Sequential Red «محظور! / كلمة محظورة!» Stamps -->
                <g class="ct-forb-stamp fs1" transform="translate(-18, -110) rotate(-11)">
                  <rect x="-120" y="-30" width="240" height="60" rx="12" fill="#D94E3B" stroke="#11372F" stroke-width="5"/>
                  <g transform="translate(88, 0)">
                    <circle cx="0" cy="0" r="13" fill="#FAF6EE" stroke="#11372F" stroke-width="3"/>
                    <line x1="-8" y1="-8" x2="8" y2="8" stroke="#D94E3B" stroke-width="4" stroke-linecap="round"/>
                  </g>
                  <text x="-14" y="10" text-anchor="middle" font-family="Cairo, sans-serif" font-size="27" font-weight="900" fill="#FFFFFF">محظور! -200</text>
                </g>
                <g class="ct-forb-stamp fs2" transform="translate(18, 6) rotate(9)">
                  <rect x="-140" y="-32" width="280" height="64" rx="12" fill="#C93322" stroke="#11372F" stroke-width="5"/>
                  <g transform="translate(110, 0)">
                    <circle cx="0" cy="0" r="13" fill="#FAF6EE" stroke="#11372F" stroke-width="3"/>
                    <line x1="-8" y1="-8" x2="8" y2="8" stroke="#C93322" stroke-width="4" stroke-linecap="round"/>
                  </g>
                  <text x="-14" y="10" text-anchor="middle" font-family="Cairo, sans-serif" font-size="25" font-weight="900" fill="#FFFFFF">كلمة محظورة! -300</text>
                </g>
                <g class="ct-forb-stamp fs3" transform="translate(-8, 120) rotate(-6)">
                  <rect x="-146" y="-36" width="292" height="72" rx="14" fill="#B51F14" stroke="#F2B705" stroke-width="5.5"/>
                  <g transform="translate(106, 0)">
                    <circle cx="0" cy="0" r="15" fill="#F2B705" stroke="#11372F" stroke-width="3"/>
                    <line x1="-9" y1="-9" x2="9" y2="9" stroke="#B51F14" stroke-width="4.5" stroke-linecap="round"/>
                  </g>
                  <text x="-16" y="12" text-anchor="middle" font-family="Cairo, sans-serif" font-size="31" font-weight="900" fill="#FFFFFF">محظور ×3!</text>
                </g>
              </g>

              <!-- Upgraded Rubber-Hose Mascot on Left: 3 Guesses -> Panic Sweat -> Crushed by Giant "10"! -->
              <g transform="translate(405, 480)">
                <ellipse class="ct-t10-shadow" cx="0" cy="80" rx="76" ry="18" fill="#1E564E" opacity="0.22"/>

                <g class="ct-t10-mascot-squash">
                  <!-- Curved rubber-hose legs & cel-shaded shoes -->
                  <path d="M-15,24 C-22,46 -22,60 -20,74" fill="none" stroke="#1E564E" stroke-width="14" stroke-linecap="round"/>
                  <path d="M15,24 C22,46 22,60 20,74" fill="none" stroke="#1E564E" stroke-width="14" stroke-linecap="round"/>
                  ${shoeSVG(-26, 78, -5, true)}
                  ${shoeSVG(26, 78, 5, false)}
                  <!-- Curved arms + real cartoon gloves -->
                  <path d="M-30,-34 C-66,-12 -52,14 -34,14" fill="none" stroke="#1E564E" stroke-width="13" stroke-linecap="round"/>
                  ${gloveSVG(-36, 14, 90, 0.92, true)}
                  <g class="ct-t10-guess-arm">
                    <path d="M30,-34 C66,-36 82,-48 92,-68" fill="none" stroke="#1E564E" stroke-width="13" stroke-linecap="round"/>
                    ${gloveSVG(94, -74, 15, 0.96, false)}
                  </g>
                  ${torsoShortsSVG(0)}

                  <!-- 3-Stage Facial Expressions: Confident -> Sweating Worried -> Dizzy Squashed -->
                  <g class="ct-t10-head-happy" transform="translate(0, -96) scale(1.18)">
                    ${mascotHeadSVG('happy')}
                  </g>
                  <g class="ct-t10-head-worried" transform="translate(0, -96) scale(1.18)">
                    ${mascotHeadSVG('worried')}
                  </g>
                  <g class="ct-t10-head-dizzy" transform="translate(0, -96) scale(1.18)">
                    ${mascotHeadSVG('dizzy')}
                  </g>
                </g>

                <!-- Giant Heavy Cel-Shaded Golden "10" plummeting after 3rd Forbidden hit! -->
                <g class="ct-giant-10">
                  <text x="8" y="-112" text-anchor="middle" font-family="Cairo, sans-serif" font-size="210" font-weight="900"
                        fill="#11372F" opacity="0.28">10</text>
                  <text x="0" y="-120" text-anchor="middle" font-family="Cairo, sans-serif" font-size="210" font-weight="900"
                        fill="#F2B705" stroke="#1E564E" stroke-width="12" paint-order="stroke">10</text>
                </g>

                <!-- Orbiting Golden Dizzy Stars after impact -->
                <g class="ct-dizzy-stars" transform="translate(0, -172)">
                  <ellipse cx="0" cy="0" rx="86" ry="23" fill="none" stroke="#1E564E" stroke-width="3" stroke-dasharray="8 8" opacity="0.55"/>
                  <polygon class="ct-star st1" transform="translate(-72, -2)" points="0,-16 4.5,-5 16,-4 7,4 9.5,15 0,9 -9.5,15 -7,4 -16,-4 -4.5,-5" fill="#F2B705" stroke="#1E564E" stroke-width="2.5" stroke-linejoin="round"/>
                  <polygon class="ct-star st2" transform="translate(0, -24)" points="0,-18 5,-5.5 18,-4.5 8,4.5 10.5,17 0,10 -10.5,17 -8,4.5 -18,-4.5 -5,-5.5" fill="#F2B705" stroke="#1E564E" stroke-width="2.5" stroke-linejoin="round"/>
                  <polygon class="ct-star st3" transform="translate(74, 2)" points="0,-15 4,-4.5 15,-3.5 6.5,3.5 9,14 0,8.5 -9,14 -6.5,3.5 -15,-3.5 -4,-4.5" fill="#F2B705" stroke="#1E564E" stroke-width="2.5" stroke-linejoin="round"/>
                </g>
              </g>
            </svg>
            <div class="ct-caption-pill">${window.LammaIcons ? window.LammaIcons.svg('trophy', { size: 20 }) : ''} توب 10 — احذر من الفخوخ الثقيلة!</div>
          </div>
        </div>

        <button type="button" class="ct-skip-pill">اضغط في أي مكان للتخطي ${window.LammaIcons ? window.LammaIcons.svg('skip', { size: 15 }) : ''}</button>
      </div>
    `;
  }

  // ==================== SEAMLESS PLAY ENGINE ====================
  function playScene({
    html,
    durationMs = 2850,
    revealAtMs = null,
    seamless = false,
    onSound,
    gravityDrop = false,
    onDone
  }) {
    if (!isEnabled()) {
      if (typeof onDone === 'function') onDone();
      return;
    }

    // Cleanly cancel any overlapping transition
    if (activeCleanup) activeCleanup(true);

    const overlay = getOverlay();
    const appShell = document.getElementById('appShell');
    let finished = false;
    let revealed = false;

    const triggerUnderlyingReveal = () => {
      if (revealed) return;
      revealed = true;
      if (typeof onDone === 'function') {
        onDone();
      }
    };

    if (window.SoundFX) window.SoundFX.duckBgm(true);
    if (gravityDrop && appShell) {
      appShell.classList.add('ct-gravity-drop');
    }

    overlay.className = seamless ? 'ct-overlay ct-overlay-seamless' : 'ct-overlay';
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
      activeTimers.forEach((id) => clearTimeout(id));
      activeTimers = [];
      overlay.removeEventListener('click', handleSkip);
      document.removeEventListener('keydown', handleKey);
      if (appShell) appShell.classList.remove('ct-gravity-drop');
      overlay.classList.remove('is-active', 'ct-overlay-seamless');
      overlay.hidden = true;
      overlay.innerHTML = '';
      activeCleanup = null;
      if (window.SoundFX) window.SoundFX.duckBgm(false);

      if (!wasCancelled) {
        triggerUnderlyingReveal();
      }
    };

    const handleSkip = () => complete(false);
    const handleKey = (e) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        complete(false);
      }
    };

    activeCleanup = complete;
    overlay.addEventListener('click', handleSkip);
    document.addEventListener('keydown', handleKey);

    // Pre-mount real Category Lobby silently UNDER the opaque stage/curtain right before the exit reveal!
    if (seamless && typeof revealAtMs === 'number') {
      activeTimers.push(setTimeout(() => {
        if (!finished) triggerUnderlyingReveal();
      }, revealAtMs));
    }

    activeTimers.push(setTimeout(() => complete(false), durationMs));
  }

  return {
    playStartGame(onDone) {
      playScene({
        html: buildStartGameHTML(),
        durationMs: 2450,
        seamless: false,
        gravityDrop: true,
        onSound: () => window.SoundFX?.transitionStartGame(),
        onDone
      });
    },
    playCharades(onDone) {
      // Curtains close tightly at 2.38s -> mount Lobby at 2.40s -> curtains open 2.48s..3.15s revealing live Lobby!
      playScene({
        html: buildCharadesHTML(),
        durationMs: 3180,
        revealAtMs: 2400,
        seamless: true,
        onSound: () => window.SoundFX?.transitionCharades(),
        onDone
      });
    },
    playSeenJeem(onDone) {
      // 3 wrong X's (0.40s, 0.86s, 1.32s) -> mount Lobby at 1.65s -> Full-Screen Shatter 1.85s..2.85s revealing live Lobby!
      playScene({
        html: buildSeenJeemHTML(),
        durationMs: 2880,
        revealAtMs: 1650,
        seamless: true,
        onSound: () => window.SoundFX?.transitionSeenJeem(),
        onDone
      });
    },
    playTop10(onDone) {
      // 3 forbidden hits (0.38s, 0.84s, 1.30s) -> mount Lobby at 1.70s -> giant "10" crushes 1.88s & pulls sheet down 2.25s..3.05s!
      playScene({
        html: buildTop10HTML(),
        durationMs: 3080,
        revealAtMs: 1700,
        seamless: true,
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
