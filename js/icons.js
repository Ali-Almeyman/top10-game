/**
 * icons.js
 * Unified Custom SVG Icon System for «لمّة» (Lammah)
 * - Tier 1: 1930s Retro Cartoon Filled Icons (thick #163B35 ink, #1E564E emerald, #F2B705 gold, #FAF6EE cream)
 * - Tier 2: Crisp Minimal Linear Control Icons (sound, settings, +, back, close, search, edit, play/pause)
 * Replaces all native OS/phone emojis across index.html, referee.html, reveal.html, and all JS modules.
 * Note: Built-in Mode Cards, 8 Sections, and 49+ Categories continue using official PNGs from assets/icons/.
 */
window.LammaIcons = (function () {
  const INK = '#163B35';
  const EMERALD = '#1E564E';
  const MINT = '#D6EDE6';
  const GOLD = '#F2B705';
  const GOLD_LT = '#FDE68A';
  const CREAM = '#FAF6EE';
  const RED = '#D94848';
  const RED_LT = '#FCA5A5';
  const BLUE = '#2563EB';
  const BLUE_LT = '#93C5FD';

  // Each entry is the inner SVG markup for a 24x24 viewBox.
  const DEFS = {
    // ==================== TIER 1: 1930s RETRO CARTOON GAME ICONS ====================
    trophy: `
      <path d="M7 5H4.5C3.7 5 3 5.7 3 6.5V8C3 10.2 4.6 12 6.8 12.2" fill="none" stroke="${INK}" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M17 5H19.5C20.3 5 21 5.7 21 6.5V8C21 10.2 19.4 12 17.2 12.2" fill="none" stroke="${INK}" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M6.5 4H17.5V10C17.5 13.2 15.1 15.5 12 15.5C8.9 15.5 6.5 13.2 6.5 10V4Z" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M8.7 5.8V9.6C8.7 11.4 9.7 12.7 11 13.3" fill="none" stroke="${GOLD_LT}" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M10.2 15.3H13.8V18.2H10.2Z" fill="${GOLD}" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
      <rect x="6.5" y="18.2" width="11" height="3.2" rx="1.2" fill="${EMERALD}" stroke="${INK}" stroke-width="1.9"/>
      <polygon points="12,6.4 12.9,8.4 15,8.6 13.4,10 13.9,12.1 12,11 10.1,12.1 10.6,10 9,8.6 11.1,8.4" fill="${CREAM}" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>
    `,

    crown: `
      <path d="M3.2 17.5L4.6 7.8L9.2 12L12 5.8L14.8 12L19.4 7.8L20.8 17.5Z" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <rect x="3.5" y="17.2" width="17" height="3.2" rx="1.3" fill="${EMERALD}" stroke="${INK}" stroke-width="1.9"/>
      <circle cx="12" cy="5.2" r="1.5" fill="${CREAM}" stroke="${INK}" stroke-width="1.5"/>
      <circle cx="4.4" cy="7.3" r="1.3" fill="${CREAM}" stroke="${INK}" stroke-width="1.4"/>
      <circle cx="19.6" cy="7.3" r="1.3" fill="${CREAM}" stroke="${INK}" stroke-width="1.4"/>
      <circle cx="12" cy="14.2" r="1.3" fill="${RED}" stroke="${INK}" stroke-width="1.2"/>
    `,

    stats: `
      <rect x="2.6" y="3.2" width="18.8" height="17.6" rx="3.2" fill="${CREAM}" stroke="${INK}" stroke-width="2"/>
      <rect x="5.4" y="12.2" width="3.4" height="5.6" rx="1" fill="${EMERALD}" stroke="${INK}" stroke-width="1.6"/>
      <rect x="10.3" y="8.8" width="3.4" height="9" rx="1" fill="${GOLD}" stroke="${INK}" stroke-width="1.6"/>
      <rect x="15.2" y="6" width="3.4" height="11.8" rx="1" fill="${EMERALD}" stroke="${INK}" stroke-width="1.6"/>
      <line x1="4.6" y1="18" x2="19.4" y2="18" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
    `,

    target: `
      <circle cx="12" cy="12" r="9.2" fill="${CREAM}" stroke="${INK}" stroke-width="2"/>
      <circle cx="12" cy="12" r="6" fill="${GOLD}" stroke="${INK}" stroke-width="1.8"/>
      <circle cx="12" cy="12" r="2.7" fill="${EMERALD}" stroke="${INK}" stroke-width="1.7"/>
      <line x1="15.5" y1="8.5" x2="20.6" y2="3.4" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
      <path d="M18.2 3.2H20.8V5.8" fill="none" stroke="${RED}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    `,

    fire: `
      <path d="M12.3 2.5C12.3 2.5 18 6.8 18 12.6C18 16.5 15.3 19.8 12 20.8C8.3 19.8 6 16.5 6 12.8C6 10 7.4 7.8 8.7 6.5C8.5 8.2 9.4 9.2 10.2 9.5C9.7 7 10.8 4.4 12.3 2.5Z" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M12.2 11.2C12.2 11.2 14.8 13.1 14.8 15.6C14.8 17.5 13.5 19.1 12 19.6C10.4 19.1 9.2 17.5 9.2 15.6C9.2 13.9 10.5 12.3 12.2 11.2Z" fill="${RED}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
    `,

    star: `
      <polygon points="12,2.8 14.9,8.5 21.1,9.4 16.6,13.7 17.7,19.9 12,16.9 6.3,19.9 7.4,13.7 2.9,9.4 9.1,8.5" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M12 6.2L13.4 9.2L16.5 9.7" fill="none" stroke="${GOLD_LT}" stroke-width="1.4" stroke-linecap="round"/>
    `,

    sparkles: `
      <path d="M12 2.8L13.8 8.4L19.4 10.2L13.8 12L12 17.6L10.2 12L4.6 10.2L10.2 8.4Z" fill="${GOLD}" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
      <path d="M18.6 14.8L19.4 17.2L21.8 18L19.4 18.8L18.6 21.2L17.8 18.8L15.4 18L17.8 17.2Z" fill="${CREAM}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M5.2 3.2L5.9 5.1L7.8 5.8L5.9 6.5L5.2 8.4L4.5 6.5L2.6 5.8L4.5 5.1Z" fill="${MINT}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
    `,

    masks: `
      <path d="M3.2 5.4C3.2 4.6 3.9 4 4.7 4H13.3C14.1 4 14.8 4.6 14.8 5.4V11.2C14.8 14.6 12.1 17 9 17C5.9 17 3.2 14.6 3.2 11.2V5.4Z" fill="${GOLD}" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
      <circle cx="6.8" cy="8.6" r="1.1" fill="${INK}"/>
      <circle cx="11.2" cy="8.6" r="1.1" fill="${INK}"/>
      <path d="M6.4 11.8C7.2 13.3 10.8 13.3 11.6 11.8" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M11 8.5H19.4C20.2 8.5 20.8 9.1 20.8 9.9V14.8C20.8 18 18.3 20.2 15.3 20.2C12.3 20.2 9.8 18 9.8 14.8V9.9C9.8 9.1 10.3 8.5 11 8.5Z" fill="${CREAM}" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
      <circle cx="13.4" cy="13.2" r="1" fill="${INK}"/>
      <circle cx="17.2" cy="13.2" r="1" fill="${INK}"/>
      <path d="M13.2 17.2C14.1 15.9 16.5 15.9 17.4 17.2" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
    `,

    shush: `
      <circle cx="12" cy="11.6" r="8.6" fill="${CREAM}" stroke="${INK}" stroke-width="2"/>
      <ellipse cx="9.2" cy="9.4" rx="1.2" ry="1.8" fill="${INK}"/>
      <path d="M13.8 9.3C14.5 8.5 15.8 8.5 16.5 9.3" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
      <rect x="10.4" y="12.2" width="3.2" height="8.6" rx="1.6" fill="${GOLD}" stroke="${INK}" stroke-width="1.8"/>
      <path d="M8.8 16.4H15.2" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
    `,

    chat: `
      <path d="M4.2 5.2H19.8C20.7 5.2 21.4 5.9 21.4 6.8V15.4C21.4 16.3 20.7 17 19.8 17H11.5L6.8 20.4V17H4.2C3.3 17 2.6 16.3 2.6 15.4V6.8C2.6 5.9 3.3 5.2 4.2 5.2Z" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="8.2" cy="11.1" r="1.4" fill="${CREAM}" stroke="${INK}" stroke-width="1.3"/>
      <circle cx="12" cy="11.1" r="1.4" fill="${CREAM}" stroke="${INK}" stroke-width="1.3"/>
      <circle cx="15.8" cy="11.1" r="1.4" fill="${CREAM}" stroke="${INK}" stroke-width="1.3"/>
    `,

    question: `
      <circle cx="12" cy="12" r="9.2" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>
      <path d="M9.4 9.3C9.4 7.7 10.6 6.7 12.1 6.7C13.7 6.7 14.8 7.7 14.8 9.1C14.8 10.4 13.7 11 12.7 11.6C12.1 12 11.9 12.4 11.9 13.4" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="12" cy="16.8" r="1.4" fill="${INK}"/>
    `,

    dice: `
      <rect x="3.5" y="3.5" width="17" height="17" rx="3.8" fill="${CREAM}" stroke="${INK}" stroke-width="2"/>
      <rect x="5.4" y="5.4" width="13.2" height="13.2" rx="2.2" fill="${GOLD_LT}" opacity="0.45"/>
      <circle cx="8.2" cy="8.2" r="1.5" fill="${EMERALD}" stroke="${INK}" stroke-width="0.9"/>
      <circle cx="15.8" cy="8.2" r="1.5" fill="${EMERALD}" stroke="${INK}" stroke-width="0.9"/>
      <circle cx="12" cy="12" r="1.6" fill="${RED}" stroke="${INK}" stroke-width="0.9"/>
      <circle cx="8.2" cy="15.8" r="1.5" fill="${EMERALD}" stroke="${INK}" stroke-width="0.9"/>
      <circle cx="15.8" cy="15.8" r="1.5" fill="${EMERALD}" stroke="${INK}" stroke-width="0.9"/>
    `,

    gamepad: `
      <path d="M6.6 7.5H17.4C19.8 7.5 21.4 9.6 21 12.2L20.1 16.5C19.8 18 18.4 18.9 17.1 18.3L14.7 16.4H9.3L6.9 18.3C5.6 18.9 4.2 18 3.9 16.5L3 12.2C2.6 9.6 4.2 7.5 6.6 7.5Z" fill="${EMERALD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M7.8 10.4V13.8M6.1 12.1H9.5" stroke="${CREAM}" stroke-width="2" stroke-linecap="round"/>
      <circle cx="15.6" cy="11.2" r="1.15" fill="${GOLD}"/>
      <circle cx="17.8" cy="13" r="1.15" fill="${CREAM}"/>
    `,

    books: `
      <rect x="3.5" y="4.2" width="5.2" height="15.6" rx="1.2" fill="${EMERALD}" stroke="${INK}" stroke-width="1.9"/>
      <rect x="9.3" y="3.2" width="5.4" height="16.6" rx="1.2" fill="${GOLD}" stroke="${INK}" stroke-width="1.9"/>
      <path d="M15.3 5.2L19.9 4.4L21.3 19L16.7 19.8Z" fill="${CREAM}" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
      <line x1="5.2" y1="8.2" x2="7" y2="8.2" stroke="${CREAM}" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="11" y1="7.8" x2="13" y2="7.8" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>
    `,

    puzzle: `
      <path d="M6 6H10.2C10.2 4.6 11.1 3.6 12.3 3.6C13.5 3.6 14.4 4.6 14.4 6H18.4V10.1C19.8 10.1 20.8 11 20.8 12.2C20.8 13.4 19.8 14.3 18.4 14.3V18.6H6V14.3C7.4 14.3 8.4 13.4 8.4 12.2C8.4 11 7.4 10.1 6 10.1Z" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="12.6" cy="12.2" r="2.1" fill="${EMERALD}" stroke="${INK}" stroke-width="1.4"/>
    `,

    letters: `
      <polygon points="12,2.6 19.8,7 19.8,17 12,21.4 4.2,17 4.2,7" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <polygon points="12,5.3 17.4,8.4 17.4,15.6 12,18.7 6.6,15.6 6.6,8.4" fill="${CREAM}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M12.2 8.2V15.4M10.4 8.4C11 7.5 13.3 7.5 13.9 8.4" fill="none" stroke="${EMERALD}" stroke-width="2.1" stroke-linecap="round"/>
    `,

    bolt: `
      <polygon points="13.5,2.4 5.2,13.2 11.2,13.2 9.8,21.6 18.8,10.5 12.7,10.5" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    `,

    pit: `
      <ellipse cx="12" cy="13.2" rx="9" ry="5.8" fill="${EMERALD}" stroke="${INK}" stroke-width="2"/>
      <ellipse cx="12" cy="13.6" rx="5.5" ry="3.2" fill="${INK}"/>
      <path d="M12 4V11.5M9.2 8.8L12 11.8L14.8 8.8" fill="none" stroke="${RED}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    `,

    phone: `
      <path d="M6.4 4.4L9.7 4.1C10.5 4.1 11.1 4.6 11.3 5.4L12 8.2C12.2 8.9 11.9 9.7 11.2 10.1L9.6 11.1C10.5 12.8 11.8 14.1 13.5 15L14.5 13.4C14.9 12.7 15.7 12.4 16.4 12.6L19.2 13.3C20 13.5 20.5 14.1 20.5 14.9L20.2 18.2C20.1 19.4 19.1 20.3 17.9 20.2C10.2 19.7 4.9 14.4 4.4 6.7C4.3 5.5 5.2 4.5 6.4 4.4Z" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    `,

    two: `
      <circle cx="12" cy="12" r="9.2" fill="${EMERALD}" stroke="${INK}" stroke-width="2"/>
      <circle cx="12" cy="12" r="6.8" fill="${CREAM}" stroke="${INK}" stroke-width="1.3"/>
      <path d="M9.6 9.3L14.4 14.7M14.4 9.3L9.6 14.7" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" opacity="0.25"/>
      <path d="M8.5 9.8C8.5 8.2 9.8 7.3 11.6 7.3C13.4 7.3 14.6 8.2 14.6 9.6C14.6 11.3 12.2 12.4 8.7 15.6H15" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="17.8" cy="6.6" r="2.4" fill="${GOLD}" stroke="${INK}" stroke-width="1.4"/>
    `,

    ban: `
      <circle cx="12" cy="12" r="9" fill="${RED}" stroke="${INK}" stroke-width="2"/>
      <circle cx="12" cy="12" r="5.6" fill="${CREAM}" stroke="${INK}" stroke-width="1.7"/>
      <line x1="8" y1="8" x2="16" y2="16" stroke="${RED}" stroke-width="2.8" stroke-linecap="round"/>
      <line x1="8" y1="8" x2="16" y2="16" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>
    `,

    warning: `
      <path d="M12 3.2L21 19.2C21.4 19.9 20.9 20.8 20.1 20.8H3.9C3.1 20.8 2.6 19.9 3 19.2L12 3.2Z" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <line x1="12" y1="9.2" x2="12" y2="14.2" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="12" cy="17.4" r="1.35" fill="${INK}"/>
    `,

    gavel: `
      <rect x="9.8" y="3.8" width="9.2" height="5" rx="1.5" transform="rotate(38 14.4 6.3)" fill="${GOLD}" stroke="${INK}" stroke-width="1.9"/>
      <line x1="11.2" y1="9.8" x2="4.4" y2="16.6" stroke="${EMERALD}" stroke-width="3.2" stroke-linecap="round"/>
      <line x1="11.2" y1="9.8" x2="4.4" y2="16.6" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>
      <rect x="11.2" y="17.4" width="9.8" height="3.2" rx="1.2" fill="${EMERALD}" stroke="${INK}" stroke-width="1.8"/>
    `,

    mobile: `
      <rect x="5.5" y="2.6" width="13" height="18.8" rx="2.6" fill="${EMERALD}" stroke="${INK}" stroke-width="2"/>
      <rect x="7.6" y="5.2" width="8.8" height="12" rx="1.1" fill="${CREAM}" stroke="${INK}" stroke-width="1.4"/>
      <rect x="9" y="6.8" width="2.4" height="2.4" fill="${INK}"/>
      <rect x="12.6" y="6.8" width="2.4" height="2.4" fill="${INK}"/>
      <rect x="9" y="10.4" width="2.4" height="2.4" fill="${INK}"/>
      <rect x="12.6" y="10.4" width="2.4" height="2.4" fill="${GOLD}" stroke="${INK}" stroke-width="0.9"/>
      <circle cx="12" cy="19.3" r="0.9" fill="${GOLD}"/>
    `,

    timer: `
      <line x1="9.4" y1="2.8" x2="14.6" y2="2.8" stroke="${INK}" stroke-width="2.1" stroke-linecap="round"/>
      <line x1="12" y1="2.8" x2="12" y2="5.4" stroke="${INK}" stroke-width="2.1"/>
      <circle cx="12" cy="13.2" r="7.8" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>
      <circle cx="12" cy="13.2" r="5.5" fill="${CREAM}" stroke="${INK}" stroke-width="1.3"/>
      <path d="M12 9.4V13.2L14.8 14.8" fill="none" stroke="${EMERALD}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    `,

    alarm: `
      <path d="M4.2 6.8L7.2 4.2M19.8 6.8L16.8 4.2" stroke="${RED}" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="12" cy="13.2" r="7.4" fill="${RED}" stroke="${INK}" stroke-width="2"/>
      <circle cx="12" cy="13.2" r="5.1" fill="${CREAM}" stroke="${INK}" stroke-width="1.3"/>
      <path d="M12 9.8V13.2L14.4 14.6" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
      <line x1="7.4" y1="19.6" x2="5.8" y2="21.2" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
      <line x1="16.6" y1="19.6" x2="18.2" y2="21.2" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    `,

    hourglass: `
      <line x1="6" y1="3.2" x2="18" y2="3.2" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
      <line x1="6" y1="20.8" x2="18" y2="20.8" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M7.4 3.4V7.2C7.4 9.6 10.2 11.4 12 12C10.2 12.6 7.4 14.4 7.4 16.8V20.6H16.6V16.8C16.6 14.4 13.8 12.6 12 12C13.8 11.4 16.6 9.6 16.6 7.2V3.4Z" fill="${CREAM}" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
      <path d="M8.8 19.4H15.2L12 14.6Z" fill="${GOLD}"/>
      <path d="M9.4 5.8H14.6L12 9.2Z" fill="${GOLD}"/>
    `,

    flag: `
      <line x1="5.6" y1="3.2" x2="5.6" y2="21" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>
      <path d="M6.2 4.2H19.4L17 9.1L19.4 14H6.2Z" fill="${CREAM}" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
      <rect x="6.8" y="4.8" width="4" height="4.2" fill="${EMERALD}"/>
      <rect x="10.8" y="9" width="4" height="4.2" fill="${EMERALD}"/>
      <rect x="14.8" y="4.8" width="3.2" height="4.2" fill="${GOLD}"/>
      <circle cx="5.6" cy="3.2" r="1.4" fill="${GOLD}" stroke="${INK}" stroke-width="1.2"/>
    `,

    handshake: `
      <circle cx="12" cy="12" r="9.2" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>
      <path d="M5.8 12.4L9.2 9.4L12.2 11.4L15 9.2L18.2 12.2L14.2 15.8C13.1 16.7 11.3 16.7 10.2 15.8Z" fill="${CREAM}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <line x1="10.4" y1="12.8" x2="13.6" y2="12.8" stroke="${EMERALD}" stroke-width="1.8" stroke-linecap="round"/>
    `,

    celebrate: `
      <polygon points="4.2,19.8 9.2,7.4 16.6,14.8" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <line x1="7.4" y1="12.4" x2="11.6" y2="16.6" stroke="${EMERALD}" stroke-width="1.9"/>
      <circle cx="15.8" cy="5.2" r="1.5" fill="${RED}" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="19.6" cy="9.4" r="1.5" fill="${EMERALD}" stroke="${INK}" stroke-width="1.2"/>
      <path d="M13 8.5L14.6 6.2M17.2 12.4L19.8 13.4" stroke="${GOLD}" stroke-width="2" stroke-linecap="round"/>
    `,

    medal: `
      <path d="M8 3H16L14 10H10Z" fill="${EMERALD}" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
      <circle cx="12" cy="15.4" r="5.8" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>
      <polygon points="12,12 13,14.1 15.3,14.4 13.6,16 14,18.2 12,17.1 10,18.2 10.4,16 8.7,14.4 11,14.1" fill="${CREAM}" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>
    `,

    lightbulb: `
      <path d="M8.5 14.4C7 13.1 6.2 11.4 6.2 9.4C6.2 6.1 8.8 3.6 12 3.6C15.2 3.6 17.8 6.1 17.8 9.4C17.8 11.4 17 13.1 15.5 14.4L14.8 17H9.2Z" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <rect x="9.3" y="17.2" width="5.4" height="3.2" rx="1.2" fill="${EMERALD}" stroke="${INK}" stroke-width="1.8"/>
      <path d="M10.4 9.6C10.4 8.2 11.2 7.2 12.2 6.8" fill="none" stroke="${CREAM}" stroke-width="1.6" stroke-linecap="round"/>
    `,

    key: `
      <circle cx="8.4" cy="12" r="4.6" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>
      <circle cx="7.8" cy="12" r="1.5" fill="${CREAM}" stroke="${INK}" stroke-width="1.4"/>
      <path d="M13 12H20.8V15M17.5 12V14.6" fill="none" stroke="${INK}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M13 12H20.4" stroke="${GOLD}" stroke-width="1" stroke-linecap="round"/>
    `,

    lock: `
      <path d="M8 10.6V7.8C8 5.4 9.8 3.6 12 3.6C14.2 3.6 16 5.4 16 7.8V10.6" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="5" y="10.4" width="14" height="10.4" rx="2.6" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>
      <circle cx="12" cy="14.8" r="1.6" fill="${EMERALD}" stroke="${INK}" stroke-width="1.2"/>
      <line x1="12" y1="16.4" x2="12" y2="18.3" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
    `,

    tag: `
      <path d="M3.8 11.4V4.8C3.8 4.2 4.2 3.8 4.8 3.8H11.4L20.4 12.8L12.8 20.4Z" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="8.2" cy="8.2" r="1.6" fill="${CREAM}" stroke="${INK}" stroke-width="1.5"/>
    `,

    quill: `
      <path d="M18.6 3.6C14.2 4.2 9.4 7.8 6.8 13.6L5.4 19.6L11.4 18.2C16.8 15.8 20 11 20.4 5.4C20.4 4.3 19.6 3.5 18.6 3.6Z" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <line x1="6.4" y1="18.6" x2="15.8" y2="9.2" stroke="${EMERALD}" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="4" y1="20.6" x2="19.6" y2="20.6" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
    `,

    clapper: `
      <rect x="3.5" y="9.4" width="17" height="11" rx="2" fill="${EMERALD}" stroke="${INK}" stroke-width="2"/>
      <path d="M3.8 9.2L19.8 5.2L18.8 2.8L3 6.8Z" fill="${GOLD}" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>
      <line x1="8" y1="5.6" x2="9.8" y2="7.7" stroke="${INK}" stroke-width="1.7"/>
      <line x1="13.4" y1="4.2" x2="15.2" y2="6.3" stroke="${INK}" stroke-width="1.7"/>
      <rect x="6.2" y="12.4" width="11.6" height="5.2" rx="1" fill="${CREAM}" stroke="${INK}" stroke-width="1.3"/>
    `,

    wave: `
      <path d="M2.6 15.6C5 15.6 5.4 11.4 9.2 11.4C11.4 11.4 12.2 12.8 11.6 14C10.9 15.2 9.4 14.5 9.8 13.4C8.4 14.2 8.8 16.4 11.5 16.4C14.8 16.4 16 11.8 21.4 12.8V19.6H2.6Z" fill="${EMERALD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M3.5 9.2C6.4 6.6 11 6.4 14.2 8.2" fill="none" stroke="${GOLD}" stroke-width="2" stroke-linecap="round"/>
    `,

    trumpet: `
      <path d="M4.2 13.8L14.2 10.6L19.6 5.8V18.2L14.2 13.4L4.2 16.2Z" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="10.2" cy="8.4" r="1.3" fill="${CREAM}" stroke="${INK}" stroke-width="1.4"/>
      <circle cx="13.2" cy="7.4" r="1.3" fill="${CREAM}" stroke="${INK}" stroke-width="1.4"/>
      <line x1="3.4" y1="12.8" x2="3.4" y2="17.2" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    `,

    teamBlue: `
      <circle cx="12" cy="12" r="8.6" fill="${BLUE}" stroke="${INK}" stroke-width="2.2"/>
      <path d="M8.5 8.6C9.6 7.3 11.6 6.8 13.4 7.3" fill="none" stroke="${BLUE_LT}" stroke-width="2" stroke-linecap="round"/>
    `,

    teamRed: `
      <circle cx="12" cy="12" r="8.6" fill="${RED}" stroke="${INK}" stroke-width="2.2"/>
      <path d="M8.5 8.6C9.6 7.3 11.6 6.8 13.4 7.3" fill="none" stroke="${RED_LT}" stroke-width="2" stroke-linecap="round"/>
    `,

    teamNeutral: `
      <circle cx="12" cy="12" r="8.6" fill="${CREAM}" stroke="${INK}" stroke-width="2.2"/>
      <circle cx="12" cy="12" r="3.4" fill="${MINT}" stroke="${INK}" stroke-width="1.4"/>
    `,

    checkCircle: `
      <circle cx="12" cy="12" r="9.2" fill="${EMERALD}" stroke="${INK}" stroke-width="2"/>
      <path d="M7.6 12.2L10.6 15.2L16.6 9.2" fill="none" stroke="${CREAM}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    `,

    crossCircle: `
      <circle cx="12" cy="12" r="9.2" fill="${RED}" stroke="${INK}" stroke-width="2"/>
      <path d="M8.6 8.6L15.4 15.4M15.4 8.6L8.6 15.4" fill="none" stroke="${CREAM}" stroke-width="2.5" stroke-linecap="round"/>
    `,

    // ==================== TIER 2: CLEAN LINEAR UI CONTROL ICONS ====================
    user: `
      <circle cx="12" cy="8.2" r="3.8" fill="none" stroke="currentColor" stroke-width="2.2"/>
      <path d="M5 19.6C5.8 15.9 8.6 14 12 14C15.4 14 18.2 15.9 19 19.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    `,

    music: `
      <path d="M9.5 17.6V6.2L19 4.4V15.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="7.2" cy="17.8" r="2.4" fill="none" stroke="currentColor" stroke-width="2.1"/>
      <circle cx="16.7" cy="16" r="2.4" fill="none" stroke="currentColor" stroke-width="2.1"/>
    `,

    musicOff: `
      <path d="M9.5 17.6V8.6M11.6 5.8L19 4.4V15.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="7.2" cy="17.8" r="2.4" fill="none" stroke="currentColor" stroke-width="2.1"/>
      <line x1="3.4" y1="3.4" x2="20.6" y2="20.6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    `,

    volume: `
      <path d="M4.2 9.4H8L13.2 5.2V18.8L8 14.6H4.2Z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M16.2 9.2C17.4 10.6 17.4 13.4 16.2 14.8M18.8 6.8C21 9.6 21 14.4 18.8 17.2" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    `,

    volumeOff: `
      <path d="M4.2 9.4H8L13.2 5.2V18.8L8 14.6H4.2Z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M16.4 9.6L20.6 14.4M20.6 9.6L16.4 14.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    `,

    settings: `
      <circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2.1"/>
      <path d="M12 3.2V5.4M12 18.6V20.8M3.2 12H5.4M18.6 12H20.8M5.8 5.8L7.4 7.4M16.6 16.6L18.2 18.2M18.2 5.8L16.6 7.4M7.4 16.6L5.8 18.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="12" cy="12" r="6.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="3.2 2.4"/>
    `,

    plus: `
      <path d="M12 5V19M5 12H19" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
    `,

    minus: `
      <path d="M5 12H19" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
    `,

    back: `
      <path d="M9.5 6.5L4.5 11.2L9.5 15.9" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M5.2 11.2H15.2C17.9 11.2 19.6 12.9 19.6 15.3C19.6 17.5 17.9 19 15.4 19H12.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    `,

    edit: `
      <path d="M4.5 19.5L5.6 15.1L15.8 4.9C16.5 4.2 17.7 4.2 18.4 4.9L19.1 5.6C19.8 6.3 19.8 7.5 19.1 8.2L8.9 18.4Z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>
      <line x1="13.8" y1="6.9" x2="17.1" y2="10.2" stroke="currentColor" stroke-width="2"/>
    `,

    search: `
      <circle cx="10.6" cy="10.6" r="6.4" fill="none" stroke="currentColor" stroke-width="2.3"/>
      <line x1="15.4" y1="15.4" x2="20.2" y2="20.2" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
    `,

    close: `
      <path d="M6.4 6.4L17.6 17.6M17.6 6.4L6.4 17.6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
    `,

    check: `
      <path d="M5.2 12.4L9.8 17L19 7.6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    `,

    home: `
      <path d="M4 11L12 4.2L20 11V19.4C20 20 19.5 20.4 18.9 20.4H14.5V14.8H9.5V20.4H5.1C4.5 20.4 4 20 4 19.4Z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>
    `,

    exit: `
      <path d="M13 4.5H6.4C5.6 4.5 5 5.1 5 5.9V18.1C5 18.9 5.6 19.5 6.4 19.5H13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M10.5 12H19.4M16.2 8.6L19.6 12L16.2 15.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    `,

    play: `
      <polygon points="7.5,5.2 19,12 7.5,18.8" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
    `,

    pause: `
      <rect x="6.4" y="5.4" width="4" height="13.2" rx="1.2" fill="currentColor"/>
      <rect x="13.6" y="5.4" width="4" height="13.2" rx="1.2" fill="currentColor"/>
    `,

    skip: `
      <polygon points="5.2,5.8 14.2,12 5.2,18.2" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
      <rect x="16.4" y="5.6" width="2.8" height="12.8" rx="1" fill="currentColor"/>
    `,

    eye: `
      <path d="M2.6 12C4.6 7.8 8 5.8 12 5.8C16 5.8 19.4 7.8 21.4 12C19.4 16.2 16 18.2 12 18.2C8 18.2 4.6 16.2 2.6 12Z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>
      <circle cx="12" cy="12" r="2.8" fill="none" stroke="currentColor" stroke-width="2.1"/>
    `,

    eyeOff: `
      <path d="M3 12C5 8.1 8.2 6.2 12 6.2C15.8 6.2 19 8.1 21 12C19.8 14.4 18 16.2 15.8 17.2M9.6 17.6C6.9 16.9 4.6 14.9 3 12" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
      <line x1="4" y1="4" x2="20" y2="20" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    `,

    trash: `
      <path d="M4.5 7H19.5M9.2 7V4.6C9.2 4.1 9.6 3.7 10.1 3.7H13.9C14.4 3.7 14.8 4.1 14.8 4.6V7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M6.6 7L7.6 19.2C7.7 19.9 8.3 20.4 9 20.4H15C15.7 20.4 16.3 19.9 16.4 19.2L17.4 7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>
      <line x1="10.2" y1="10.6" x2="10.2" y2="16.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
      <line x1="13.8" y1="10.6" x2="13.8" y2="16.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
    `,

    info: `
      <circle cx="12" cy="12" r="8.8" fill="none" stroke="currentColor" stroke-width="2.1"/>
      <line x1="12" y1="11" x2="12" y2="16.4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="12" cy="7.8" r="1.2" fill="currentColor"/>
    `,

    link: `
      <path d="M10.2 13.8L13.8 10.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M8.6 15.4L6.8 17.2C5.4 18.6 3.2 18.6 3.2 16.4C3.2 15.4 3.6 14.6 4.4 13.8L6.6 11.6C7.8 10.4 9.7 10.4 10.8 11.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
      <path d="M15.4 8.6L17.2 6.8C18.6 5.4 20.8 5.4 20.8 7.6C20.8 8.6 20.4 9.4 19.6 10.2L17.4 12.4C16.2 13.6 14.3 13.6 13.2 12.6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    `,

    download: `
      <path d="M12 4.2V14.8M8.2 11.4L12 15.2L15.8 11.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M4.8 16.2V18.4C4.8 19.1 5.4 19.7 6.1 19.7H17.9C18.6 19.7 19.2 19.1 19.2 18.4V16.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    `,

    sliders: `
      <line x1="4.5" y1="7" x2="19.5" y2="7" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
      <circle cx="9.2" cy="7" r="2.2" fill="${GOLD}" stroke="${INK}" stroke-width="1.8"/>
      <line x1="4.5" y1="12.5" x2="19.5" y2="12.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
      <circle cx="15.2" cy="12.5" r="2.2" fill="${GOLD}" stroke="${INK}" stroke-width="1.8"/>
      <line x1="4.5" y1="18" x2="19.5" y2="18" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
      <circle cx="10.8" cy="18" r="2.2" fill="${GOLD}" stroke="${INK}" stroke-width="1.8"/>
    `,

    chevronLeft: `
      <path d="M14.5 6.5L9 12L14.5 17.5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    `,

    chevronDown: `
      <path d="M6.5 9.5L12 15L17.5 9.5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    `
  };

  // Custom category icon preset keys (no system emojis)
  const CUSTOM_CATEGORY_PRESETS = [
    { key: 'star', label: 'نجمة' },
    { key: 'clapper', label: 'أفلام' },
    { key: 'trophy', label: 'بطولة' },
    { key: 'gamepad', label: 'ألعاب' },
    { key: 'books', label: 'ثقافة' },
    { key: 'target', label: 'تحدي' },
    { key: 'fire', label: 'حماس' },
    { key: 'masks', label: 'تمثيل' }
  ];

  // Legacy emoji -> icon key mapping so previously saved custom categories in localStorage also render cleanly!
  const LEGACY_EMOJI_MAP = {
    '⭐': 'star',
    '🎬': 'clapper',
    '🏆': 'trophy',
    '🎮': 'gamepad',
    '📚': 'books',
    '🎯': 'target',
    '🔥': 'fire',
    '🎭': 'masks',
    '⚡': 'bolt',
    '🕳️': 'pit',
    '📞': 'phone',
    '✌️': 'two'
  };

  function resolveKey(nameOrLegacy, fallback = 'star') {
    if (!nameOrLegacy) return fallback;
    if (DEFS[nameOrLegacy]) return nameOrLegacy;
    if (LEGACY_EMOJI_MAP[nameOrLegacy]) return LEGACY_EMOJI_MAP[nameOrLegacy];
    return fallback;
  }

  function svg(name, opts = {}) {
    const key = resolveKey(name, opts.fallback || 'star');
    const body = DEFS[key] || DEFS.star;
    const size = opts.size || 20;
    const cls = opts.className ? `lamma-ico ${opts.className}` : 'lamma-ico';
    const style = opts.style ? ` style="${opts.style}"` : '';
    return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"${style}>${body}</svg>`;
  }

  function hydrate(root = document) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('[data-icon]').forEach((el) => {
      const key = el.getAttribute('data-icon');
      if (!key) return;
      const size = Number(el.getAttribute('data-icon-size')) || 19;
      el.innerHTML = svg(key, { size });
    });
  }

  // Auto-hydrate static HTML placeholders once DOM is ready
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => hydrate(document));
    } else {
      hydrate(document);
    }
  }

  return {
    svg,
    hydrate,
    resolveKey,
    CUSTOM_CATEGORY_PRESETS,
    has: (k) => Boolean(DEFS[k])
  };
})();
