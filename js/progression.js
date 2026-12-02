// boyzxin XP / Seviye & Başarım Rozetleri (Achievements) Sistemi
(function () {
  const XP_KEY = "boyzxin_xp";
  const PLAYED_KEY = "boyzxin_played_games";
  const ACH_KEY = "boyzxin_achievements";
  const FAST_KEY = "boyzxin_fast_reflex";

  const ACHIEVEMENTS = [
    {
      id: "first_play",
      icon: "🎮",
      title: "İlk Adım",
      desc: "Platformda ilk oyununu başlat ve oyna.",
      xpBonus: 50
    },
    {
      id: "score_100",
      icon: "🔥",
      title: "Rekor Kıran",
      desc: "Herhangi bir oyunda 100 veya üzeri skora ulaş.",
      xpBonus: 60
    },
    {
      id: "explorer_5",
      icon: "🧭",
      title: "Oyun Kaşifi",
      desc: "En az 5 farklı oyunu deneyimle.",
      xpBonus: 75
    },
    {
      id: "collector_3",
      icon: "⭐",
      title: "Koleksiyoncu",
      desc: "Favorilerine en az 3 oyun ekle.",
      xpBonus: 50
    },
    {
      id: "light_speed",
      icon: "⚡",
      title: "Işık Hızı",
      desc: "Tepki Testinde 300 ms altına in veya CPS Testinde 7+ CPS yap.",
      xpBonus: 90
    },
    {
      id: "level_5",
      icon: "👑",
      title: "boyzxin Ustası",
      desc: "XP toplayarak Seviye 5'e ulaş.",
      xpBonus: 120
    }
  ];

  const RANKS = [
    "Çaylak Oyuncu",
    "Atari Meraklısı",
    "Neon Avcısı",
    "Refleks Şövalyesi",
    "boyzxin Ustası",
    "Siber Efsane"
  ];

  let unlockCallback = null;

  function getXP() {
    try {
      const val = parseInt(localStorage.getItem(XP_KEY), 10);
      return Number.isFinite(val) && val > 0 ? val : 0;
    } catch {
      return 0;
    }
  }

  function saveXP(val) {
    try { localStorage.setItem(XP_KEY, String(Math.max(0, Math.floor(val)))); } catch {}
  }

  function getLevelInfo(xp = getXP()) {
    // Her seviye için 150 XP (Seviye 1: 0-149, Seviye 2: 150-299, ...)
    const XP_PER_LEVEL = 150;
    const level = Math.floor(xp / XP_PER_LEVEL) + 1;
    const currentLevelXp = xp % XP_PER_LEVEL;
    const rankIndex = Math.min(RANKS.length - 1, Math.floor((level - 1) / 1));
    return {
      xp,
      level,
      currentLevelXp,
      nextLevelXp: XP_PER_LEVEL,
      percent: Math.min(100, Math.round((currentLevelXp / XP_PER_LEVEL) * 100)),
      rankTitle: RANKS[rankIndex]
    };
  }

  function getPlayedGames() {
    try {
      const arr = JSON.parse(localStorage.getItem(PLAYED_KEY) || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function getUnlockedMap() {
    try {
      const obj = JSON.parse(localStorage.getItem(ACH_KEY) || "{}");
      return obj && typeof obj === "object" ? obj : {};
    } catch {
      return {};
    }
  }

  function addXP(amount) {
    const before = getLevelInfo();
    const updated = before.xp + Math.max(0, Math.floor(amount));
    saveXP(updated);
    const after = getLevelInfo(updated);

    if (after.level > before.level && window.BoyzxinAudio) {
      window.BoyzxinAudio.playSfx("levelup");
    }
    checkAchievements();
    return after;
  }

  function unlockAchievement(id) {
    const unlocked = getUnlockedMap();
    if (unlocked[id]) return false;

    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return false;

    unlocked[id] = Date.now();
    try { localStorage.setItem(ACH_KEY, JSON.stringify(unlocked)); } catch {}

    // Rozet XP ödülü
    saveXP(getXP() + def.xpBonus);

    if (window.BoyzxinAudio) {
      window.BoyzxinAudio.playSfx("achievement");
    }
    if (typeof unlockCallback === "function") {
      unlockCallback(def);
    }
    return true;
  }

  function checkAchievements(extraContext = {}) {
    const played = getPlayedGames();
    const favs = window.BoyzxinStorage ? window.BoyzxinStorage.getFavorites() : [];
    const hasFast = localStorage.getItem(FAST_KEY) === "1" || Boolean(extraContext.fastReflex);

    if (extraContext.fastReflex) {
      try { localStorage.setItem(FAST_KEY, "1"); } catch {}
    }

    if (played.length >= 1) unlockAchievement("first_play");
    if (played.length >= 5) unlockAchievement("explorer_5");
    if (favs.length >= 3) unlockAchievement("collector_3");
    if (extraContext.standardScore >= 100) unlockAchievement("score_100");
    if (hasFast) unlockAchievement("light_speed");

    // Seviye 5 kontrolü en son (rozet bonusları sonrası da açılabilir)
    if (getLevelInfo().level >= 5) unlockAchievement("level_5");
  }

  function recordGameOpened(gameId) {
    const played = getPlayedGames();
    const isFirstTimeForGame = !played.includes(gameId);
    if (isFirstTimeForGame) {
      played.push(gameId);
      try { localStorage.setItem(PLAYED_KEY, JSON.stringify(played)); } catch {}
    }
    addXP(isFirstTimeForGame ? 25 : 10);
    checkAchievements();
  }

  function recordScoreProgress({ game, score, isNewRecord }) {
    const extra = {};
    if (game.id === "reaction-test" && score > 0 && score < 300) {
      extra.fastReflex = true;
    } else if (game.id === "cps-test" && score >= 35) {
      extra.fastReflex = true;
    } else if (game.scoreMode !== "min") {
      extra.standardScore = score;
    }

    if (isNewRecord) {
      addXP(20);
    }
    checkAchievements(extra);
  }

  function getAchievementsWithState() {
    const unlocked = getUnlockedMap();
    return ACHIEVEMENTS.map((a) => ({
      ...a,
      unlocked: Boolean(unlocked[a.id]),
      unlockedAt: unlocked[a.id] || null
    }));
  }

  window.BoyzxinProgression = {
    getLevelInfo,
    addXP,
    recordGameOpened,
    recordScoreProgress,
    checkAchievements,
    getAchievementsWithState,
    getPlayedCount: () => getPlayedGames().length,
    onUnlock(fn) {
      unlockCallback = fn;
    }
  };
})();
