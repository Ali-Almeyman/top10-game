/**
 * data-loader.js
 * Loads pre-generated local JSON question banks from `data/{mode}/{categoryId}.json`.
 * Falls back gracefully to `window.PREGENERATED_DATA` (data/bundle.js) if opened directly via `file://`,
 * and also merges custom categories stored in localStorage.
 */
window.DataLoader = (function () {
  const cache = {};

  function getAllCategories() {
    const custom = window.StorageService.getCustomCategories();
    return [...window.BUILTIN_CATEGORIES, ...custom];
  }

  function getCategoryById(catId) {
    return getAllCategories().find((c) => c.id === catId) || null;
  }

  async function loadCategoryGames(mode, categoryId) {
    const cacheKey = `${mode}:${categoryId}`;
    if (cache[cacheKey]) return cache[cacheKey];

    // Check custom category first
    const customCat = window.StorageService.getCustomCategories().find((c) => c.id === categoryId);
    if (customCat && customCat.games && Array.isArray(customCat.games[mode])) {
      cache[cacheKey] = customCat.games[mode];
      return cache[cacheKey];
    }

    const folder = window.GAME_MODES[mode]?.folder || mode;
    const url = `data/${folder}/${categoryId}.json`;

    // Prefer HTTP fetch of the real local JSON files when served over http/https
    if (window.location.protocol !== 'file:') {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        if (res.ok) {
          const parsed = await res.json();
          const games = Array.isArray(parsed) ? parsed : (parsed.games || []);
          cache[cacheKey] = games;
          return games;
        }
      } catch (err) {
        console.warn(`[DataLoader] Fetch failed for ${url}, using local bundle fallback:`, err);
      }
    }

    // Fallback to synced local bundle (`data/bundle.js`)
    const bundled = window.PREGENERATED_DATA?.[mode]?.[categoryId];
    if (bundled) {
      const games = Array.isArray(bundled) ? bundled : (bundled.games || []);
      cache[cacheKey] = games;
      return games;
    }

    return [];
  }

  /**
   * Picks the next unplayed game for the active email in this mode & category.
   * If all currently populated games have been played, returns the first game and sets `allPlayed: true`.
   */
  async function pickNextUnplayedGame(mode, categoryId) {
    const games = await loadCategoryGames(mode, categoryId);
    if (!games.length) return { games: [], game: null, index: -1, allPlayed: false };

    const playedIds = window.StorageService.getPlayedIds(mode, categoryId);
    const unplayedIdx = games.findIndex((g) => !playedIds.includes(g.id));

    if (unplayedIdx !== -1) {
      return { games, game: games[unplayedIdx], index: unplayedIdx, allPlayed: false };
    }
    return { games, game: games[0], index: 0, allPlayed: true };
  }

  function getActualGameCount(mode, categoryId) {
    const cacheKey = `${mode}:${categoryId}`;
    if (Array.isArray(cache[cacheKey])) return cache[cacheKey].length;

    const customCat = window.StorageService.getCustomCategories().find((c) => c.id === categoryId);
    if (customCat && customCat.games && Array.isArray(customCat.games[mode])) {
      return customCat.games[mode].length;
    }

    const bundled = window.PREGENERATED_DATA?.[mode]?.[categoryId];
    if (Array.isArray(bundled)) return bundled.length;
    if (bundled && Array.isArray(bundled.games)) return bundled.games.length;
    return 0;
  }

  function invalidateCache(mode, categoryId) {
    if (mode && categoryId) delete cache[`${mode}:${categoryId}`];
    else Object.keys(cache).forEach((k) => delete cache[k]);
  }

  return {
    getAllCategories,
    getCategoryById,
    getActualGameCount,
    loadCategoryGames,
    pickNextUnplayedGame,
    invalidateCache
  };
})();
