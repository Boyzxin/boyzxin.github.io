// localStorage En Yüksek Skor (High Score) & Favori Yöneticisi
(function () {
  const STORAGE_PREFIX = "boyzxin_hs_";
  const FAV_KEY = "boyzxin_favorites";

  function getHighScore(gameId) {
    try {
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${gameId}`);
      const parsed = parseInt(raw, 10);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  function setHighScore(gameId, score, mode = "max") {
    const cleanScore = Math.max(0, Math.floor(Number(score) || 0));
    if (cleanScore <= 0) return getHighScore(gameId);

    const current = getHighScore(gameId);
    const isNewRecord = mode === "min" ? current === 0 || cleanScore < current : cleanScore > current;

    if (isNewRecord) {
      try {
        localStorage.setItem(`${STORAGE_PREFIX}${gameId}`, String(cleanScore));
      } catch {}
      return cleanScore;
    }
    return current;
  }

  function getTotalHighScores(games) {
    return games.reduce((sum, g) => {
      const id = typeof g === "string" ? g : g.id;
      const val = getHighScore(id);
      if (typeof g === "object" && g.scoreMode === "min") {
        return sum + (val > 0 ? Math.max(50, 600 - val) : 0);
      }
      return sum + val;
    }, 0);
  }

  function getFavorites() {
    try {
      const raw = JSON.parse(localStorage.getItem(FAV_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }

  function isFavorite(gameId) {
    return getFavorites().includes(gameId);
  }

  function toggleFavorite(gameId) {
    const favs = getFavorites();
    const idx = favs.indexOf(gameId);
    let added = false;
    if (idx === -1) {
      favs.push(gameId);
      added = true;
    } else {
      favs.splice(idx, 1);
    }
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(favs));
    } catch {}
    return { added, favorites: favs };
  }

  window.BoyzxinStorage = {
    getHighScore,
    setHighScore,
    getTotalHighScores,
    getFavorites,
    isFavorite,
    toggleFavorite
  };
})();
