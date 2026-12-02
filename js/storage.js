// localStorage En Yüksek Skor (High Score) Yöneticisi
(function () {
  const STORAGE_PREFIX = "boyzxin_hs_";

  function getHighScore(gameId) {
    try {
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${gameId}`);
      const parsed = parseInt(raw, 10);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  function setHighScore(gameId, score) {
    const cleanScore = Math.max(0, Math.floor(Number(score) || 0));
    const current = getHighScore(gameId);
    if (cleanScore > current) {
      try {
        localStorage.setItem(`${STORAGE_PREFIX}${gameId}`, String(cleanScore));
      } catch {
        // Depolama kısıtlamasında sessizce devam et
      }
      return cleanScore;
    }
    return current;
  }

  function getTotalHighScores(gameIds) {
    return gameIds.reduce((sum, id) => sum + getHighScore(id), 0);
  }

  window.BoyzxinStorage = {
    getHighScore,
    setHighScore,
    getTotalHighScores
  };
})();
