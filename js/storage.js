/**
 * storage.js
 * Handles:
 *  - Email-only authentication (no password needed)
 *  - Permanent per-email played history stored strictly under `played_games_${email}` (NEVER auto-reset!)
 *  - Team names & session scores
 *  - Game settings (timer duration, sound effects, Top 10 scoring mode, LAN base URL for QR)
 *  - Custom user-added categories & games
 */
window.StorageService = (function () {
  const CURRENT_EMAIL_KEY = 'top10_current_email';
  const SETTINGS_KEY = 'top10_settings_v1';
  const SCORES_KEY = 'top10_scores_v1';
  const CUSTOM_CATS_KEY = 'top10_custom_categories_v1';

  const DEFAULT_EMAIL = 'alimi@estiraha.sa';

  const DEFAULT_SETTINGS = {
    blueTeamName: 'الفريق الأزرق',
    redTeamName: 'الفريق الأحمر',
    top10TimerSec: 60,
    seenJeemTimerSec: 45,
    charadesTimerSec: 60,
    forbiddenPenalty: 200, // 200 or 300 default trap deduction in Top 10
    allowNegativeScore: false, // allow going below 0 on trap deductions
    soundEnabled: true, // synced with sfxEnabled for legacy compatibility
    sfxEnabled: true,
    bgmEnabled: true,
    masterVolume: 0.45,
    transitionsEnabled: true,
    customBgmUrl: '', // Optional local MP3 override e.g. 'assets/audio/retro-swing.mp3'
    qrBaseUrl: '' // Optional custom LAN URL e.g. http://192.168.1.5:8000
  };

  function safeParse(str, fallback) {
    try {
      return str ? JSON.parse(str) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  function getCurrentEmail() {
    let email = localStorage.getItem(CURRENT_EMAIL_KEY);
    if (!email) {
      email = DEFAULT_EMAIL;
      localStorage.setItem(CURRENT_EMAIL_KEY, email);
    }
    return normalizeEmail(email);
  }

  function setCurrentEmail(email) {
    const clean = normalizeEmail(email);
    if (!clean || !clean.includes('@')) return false;
    localStorage.setItem(CURRENT_EMAIL_KEY, clean);
    // Ensure played_games_${email} record exists without overwriting any prior record!
    getPlayedRecord(clean);
    return true;
  }

  function getDisplayEmail(email) {
    const e = email || getCurrentEmail();
    const parts = e.split('@');
    if (parts[0].length > 9) {
      return parts[0].slice(0, 8) + '@...';
    }
    return parts[0] + '@...';
  }

  function getPlayedKey(email) {
    return `played_games_${normalizeEmail(email || getCurrentEmail())}`;
  }

  function createEmptyPlayedRecord() {
    return {
      top10: {},
      seen_jeem: {},
      charades: {},
      stats: {
        totalGamesFinished: 0,
        blueWins: 0,
        redWins: 0,
        draws: 0,
        history: []
      }
    };
  }

  function getPlayedRecord(email) {
    const key = getPlayedKey(email);
    const data = safeParse(localStorage.getItem(key), null);
    if (!data || typeof data !== 'object') {
      const fresh = createEmptyPlayedRecord();
      localStorage.setItem(key, JSON.stringify(fresh));
      return fresh;
    }
    data.top10 = data.top10 || {};
    data.seen_jeem = data.seen_jeem || {};
    data.charades = data.charades || {};
    data.stats = data.stats || { totalGamesFinished: 0, blueWins: 0, redWins: 0, draws: 0, history: [] };
    data.stats.history = Array.isArray(data.stats.history) ? data.stats.history : [];
    return data;
  }

  function savePlayedRecord(record, email) {
    const key = getPlayedKey(email);
    localStorage.setItem(key, JSON.stringify(record));
  }

  function getPlayedIds(mode, categoryId, email) {
    const rec = getPlayedRecord(email);
    const modeBucket = rec[mode] || {};
    const list = modeBucket[categoryId];
    return Array.isArray(list) ? list : [];
  }

  function getPlayedCount(mode, categoryId, email) {
    return getPlayedIds(mode, categoryId, email).length;
  }

  function isGamePlayed(mode, categoryId, gameId, email) {
    return getPlayedIds(mode, categoryId, email).includes(gameId);
  }

  /** Explicit manual reset of a single category's played list (only when user clicks Reset at 0 remaining) */
  function resetCategoryProgress(mode, categoryId, email) {
    const cleanEmail = email || getCurrentEmail();
    const rec = getPlayedRecord(cleanEmail);
    if (rec[mode] && Array.isArray(rec[mode][categoryId])) {
      rec[mode][categoryId] = [];
      savePlayedRecord(rec, cleanEmail);
    }
    return rec;
  }

  /**
   * Permanently records a completed game for the active email under `played_games_${email}`.
   * Never resets previously played games!
   */
  function markGamePlayed({ mode, categoryId, categoryName, gameId, gameTitle, blueDelta, redDelta, winner }) {
    const email = getCurrentEmail();
    const rec = getPlayedRecord(email);

    if (!rec[mode]) rec[mode] = {};
    if (!Array.isArray(rec[mode][categoryId])) rec[mode][categoryId] = [];

    if (gameId && !rec[mode][categoryId].includes(gameId)) {
      rec[mode][categoryId].push(gameId);
    }

    rec.stats.totalGamesFinished += 1;
    if (winner === 'blue') rec.stats.blueWins += 1;
    else if (winner === 'red') rec.stats.redWins += 1;
    else rec.stats.draws += 1;

    rec.stats.history.unshift({
      timestamp: new Date().toISOString(),
      mode,
      categoryId,
      categoryName,
      gameId,
      gameTitle,
      blueDelta: blueDelta || 0,
      redDelta: redDelta || 0,
      winner: winner || 'draw'
    });
    // Keep last 120 log entries for UI display while keeping all played IDs permanently!
    if (rec.stats.history.length > 120) {
      rec.stats.history = rec.stats.history.slice(0, 120);
    }

    savePlayedRecord(rec, email);
    return rec;
  }

  function getAllKnownEmails() {
    const emails = new Set([getCurrentEmail()]);
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('played_games_')) {
        emails.add(k.replace('played_games_', ''));
      }
    }
    return Array.from(emails);
  }

  // ---- Settings ----
  function getSettings() {
    const merged = Object.assign({}, DEFAULT_SETTINGS, safeParse(localStorage.getItem(SETTINGS_KEY), {}));
    if (typeof merged.sfxEnabled !== 'boolean') merged.sfxEnabled = !!merged.soundEnabled;
    if (typeof merged.bgmEnabled !== 'boolean') merged.bgmEnabled = true;
    if (typeof merged.transitionsEnabled !== 'boolean') merged.transitionsEnabled = true;
    if (typeof merged.masterVolume !== 'number' || Number.isNaN(merged.masterVolume)) {
      merged.masterVolume = 0.45;
    }
    merged.masterVolume = Math.max(0, Math.min(1, merged.masterVolume));
    merged.soundEnabled = merged.sfxEnabled;
    return merged;
  }

  function saveSettings(partial) {
    const next = Object.assign({}, partial);
    if (typeof next.sfxEnabled === 'boolean') next.soundEnabled = next.sfxEnabled;
    else if (typeof next.soundEnabled === 'boolean') next.sfxEnabled = next.soundEnabled;
    const merged = Object.assign({}, getSettings(), next);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged));
    return merged;
  }

  // ---- Team Scores ----
  function getScores() {
    const s = safeParse(localStorage.getItem(SCORES_KEY), { blue: 0, red: 0 });
    return {
      blue: Number(s.blue) || 0,
      red: Number(s.red) || 0
    };
  }

  function saveScores(scores) {
    const allowNeg = !!getSettings().allowNegativeScore;
    const rawBlue = Number(scores.blue) || 0;
    const rawRed = Number(scores.red) || 0;
    const clean = {
      blue: allowNeg ? rawBlue : Math.max(0, rawBlue),
      red: allowNeg ? rawRed : Math.max(0, rawRed)
    };
    localStorage.setItem(SCORES_KEY, JSON.stringify(clean));
    return clean;
  }

  function addScore(team, delta) {
    const current = getScores();
    const allowNeg = !!getSettings().allowNegativeScore;
    if (team === 'blue') {
      const next = current.blue + delta;
      current.blue = allowNeg ? next : Math.max(0, next);
    }
    if (team === 'red') {
      const next = current.red + delta;
      current.red = allowNeg ? next : Math.max(0, next);
    }
    return saveScores(current);
  }

  // ---- Custom Categories ----
  function getCustomCategories() {
    const list = safeParse(localStorage.getItem(CUSTOM_CATS_KEY), []);
    return Array.isArray(list) ? list : [];
  }

  function addCustomCategory(catObj) {
    const list = getCustomCategories();
    list.push(catObj);
    localStorage.setItem(CUSTOM_CATS_KEY, JSON.stringify(list));
    return list;
  }

  function removeCustomCategory(catId) {
    const list = getCustomCategories().filter((c) => c.id !== catId);
    localStorage.setItem(CUSTOM_CATS_KEY, JSON.stringify(list));
    return list;
  }

  return {
    getCurrentEmail,
    setCurrentEmail,
    getDisplayEmail,
    getPlayedKey,
    getPlayedRecord,
    getPlayedIds,
    getPlayedCount,
    isGamePlayed,
    resetCategoryProgress,
    markGamePlayed,
    getAllKnownEmails,
    getSettings,
    saveSettings,
    getScores,
    saveScores,
    addScore,
    getCustomCategories,
    addCustomCategory,
    removeCustomCategory
  };
})();
