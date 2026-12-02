// boyzxin Ana Uygulama Yöneticisi (Ses, Tema, Favoriler, XP/Başarımlar & Modüler Oyunlar)
(function () {
  const THEME_KEY = "boyzxin_theme";

  // Sayfa çizilmeden önce kayıtlı temayı uygula
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (["blue", "purple", "red", "green"].includes(savedTheme)) {
      document.documentElement.setAttribute("data-theme", savedTheme);
    }
  } catch {}

  document.addEventListener("DOMContentLoaded", () => {
    const GAMES = window.BoyzxinGames || [];
    const Storage = window.BoyzxinStorage;
    const AudioEngine = window.BoyzxinAudio;
    const Progression = window.BoyzxinProgression;

    // 1. Eleman Referansları
    const navTabs = document.querySelectorAll(".nav-tab");
    const tabPanels = {
      "ana-sayfa": document.getElementById("panel-ana-sayfa"),
      "oyunlar": document.getElementById("panel-oyunlar"),
      "iletisim": document.getElementById("panel-iletisim")
    };
    const navTabsContainer = document.getElementById("navTabs");
    const mobileMenuBtn = document.getElementById("mobileMenuBtn");

    // Ses ve Tema Kontrolleri
    const musicToggleBtn = document.getElementById("musicToggleBtn");
    const musicBtnIcon = document.getElementById("musicBtnIcon");
    const musicTrackSelect = document.getElementById("musicTrackSelect");
    const nextTrackBtn = document.getElementById("nextTrackBtn");
    const sfxToggleBtn = document.getElementById("sfxToggleBtn");
    const sfxBtnIcon = document.getElementById("sfxBtnIcon");
    const volumeSlider = document.getElementById("volumeSlider");
    const themeDots = document.querySelectorAll("#themePicker .theme-dot");

    // Sayaç & İlerleme Elemanları
    const totalGamesBadge = document.getElementById("totalGamesBadge");
    const statGameCount = document.getElementById("statGameCount");
    const statPlayerLevel = document.getElementById("statPlayerLevel");
    const statPlayerRank = document.getElementById("statPlayerRank");
    const statFavCount = document.getElementById("statFavCount");
    const statTotalScore = document.getElementById("statTotalScore");

    const xpLevelBadge = document.getElementById("xpLevelBadge");
    const xpRankTitle = document.getElementById("xpRankTitle");
    const achSummaryBadge = document.getElementById("achSummaryBadge");
    const xpNumbersText = document.getElementById("xpNumbersText");
    const xpBarFill = document.getElementById("xpBarFill");
    const xpProgressBarWrap = document.getElementById("xpProgressBarWrap");
    const achievementsGrid = document.getElementById("achievementsGrid");

    // Oyun Izgaraları
    const favoriteGamesGrid = document.getElementById("favoriteGamesGrid");
    const emptyFavoritesBox = document.getElementById("emptyFavoritesBox");
    const featuredGrid = document.getElementById("featuredGamesGrid");
    const allGamesGrid = document.getElementById("allGamesGrid");
    const emptyGamesState = document.getElementById("emptyGamesState");
    const emptyGamesTitle = document.getElementById("emptyGamesTitle");
    const emptyGamesDesc = document.getElementById("emptyGamesDesc");

    const categoryChips = document.querySelectorAll("#categoryFilters .filter-chip");
    const searchInput = document.getElementById("gameSearchInput");
    const resetFiltersBtn = document.getElementById("resetFiltersBtn");

    // Modal Elemanları
    const gameModal = document.getElementById("gameModal");
    const modalBackdrop = document.getElementById("modalBackdrop");
    const gameArena = document.getElementById("gameArena");
    const gameStage = document.getElementById("gameStage");
    const modalGameIcon = document.getElementById("modalGameIcon");
    const modalGameTitle = document.getElementById("modalGameTitle");
    const modalGameCategory = document.getElementById("modalGameCategory");
    const modalFavBtn = document.getElementById("modalFavBtn");
    const modalCurrentScore = document.getElementById("modalCurrentScore");
    const modalHighScore = document.getElementById("modalHighScore");
    const modalControlsHint = document.getElementById("modalControlsHint");
    const modalRestartBtn = document.getElementById("modalRestartBtn");
    const modalFullscreenBtn = document.getElementById("modalFullscreenBtn");
    const modalCloseBtn = document.getElementById("modalCloseBtn");

    // İletişim & Toast
    const copyEmailBtn = document.getElementById("copyEmailBtn");
    const copyEmailBtnText = document.getElementById("copyEmailBtnText");
    const toast = document.getElementById("toast");

    let activeCategory = "Tümü";
    let searchQuery = "";
    let activeGame = null;
    let activeInstance = null;
    let lastKnownScore = 0;
    let toastTimer = null;

    if (totalGamesBadge) totalGamesBadge.textContent = String(GAMES.length);
    if (statGameCount) statGameCount.textContent = String(GAMES.length);

    function showToast(msg) {
      if (!toast) return;
      clearTimeout(toastTimer);
      toast.textContent = msg;
      toast.classList.add("show");
      toastTimer = setTimeout(() => toast.classList.remove("show"), 2900);
    }

    function formatScoreValue(game, val) {
      if (!val || val <= 0) return game.scoreMode === "min" ? "—" : "0";
      return `${val}${game.scoreSuffix || ""}`;
    }

    // 2. Ses Kontrolleri Bağlantısı
    function syncAudioUI(state) {
      if (musicToggleBtn) {
        musicToggleBtn.classList.toggle("active", state.musicEnabled);
        musicToggleBtn.setAttribute("aria-pressed", String(state.musicEnabled));
      }
      if (musicBtnIcon) {
        musicBtnIcon.textContent = state.musicEnabled ? "🎵" : "🔇";
      }
      if (musicTrackSelect && state.trackId) {
        musicTrackSelect.value = state.trackId;
      }
      if (sfxToggleBtn) {
        sfxToggleBtn.classList.toggle("active", state.sfxEnabled);
        sfxToggleBtn.setAttribute("aria-pressed", String(state.sfxEnabled));
      }
      if (sfxBtnIcon) {
        sfxBtnIcon.textContent = state.sfxEnabled ? "🔊" : "🔈";
      }
      if (volumeSlider && document.activeElement !== volumeSlider) {
        volumeSlider.value = String(Math.round(state.volume * 100));
      }
    }

    if (AudioEngine) {
      syncAudioUI(AudioEngine.getState());
      AudioEngine.onChange(syncAudioUI);

      if (musicToggleBtn) {
        musicToggleBtn.addEventListener("click", () => {
          const on = AudioEngine.toggleMusic();
          showToast(on ? `🎵 Çalıyor: ${AudioEngine.getState().trackName}` : "🔇 Arka plan müziği kapatıldı");
        });
      }

      if (musicTrackSelect) {
        musicTrackSelect.addEventListener("change", (e) => {
          const track = AudioEngine.setTrack(e.target.value);
          showToast(`🎵 Müzik Değiştirildi: ${track.name}`);
        });
      }

      if (nextTrackBtn) {
        nextTrackBtn.addEventListener("click", () => {
          const track = AudioEngine.nextTrack();
          showToast(`⏭ Sonraki İstasyon: ${track.name}`);
        });
      }

      if (sfxToggleBtn) {
        sfxToggleBtn.addEventListener("click", () => {
          const on = AudioEngine.toggleSfx();
          showToast(on ? "🔊 Oyun ses efektleri açıldı" : "🔈 Oyun ses efektleri kapatıldı");
        });
      }

      if (volumeSlider) {
        const handleVolumeInput = (e) => {
          const newVol = Number(e.target.value) / 100;
          AudioEngine.setVolume(newVol);
          AudioEngine.unlock();
        };
        volumeSlider.addEventListener("input", handleVolumeInput);
        volumeSlider.addEventListener("change", handleVolumeInput);
      }
    }

    // 3. Neon Tema Seçici (Mavi, Mor, Kırmızı, Yeşil)
    function applyTheme(themeName, announce = false) {
      if (!["blue", "purple", "red", "green"].includes(themeName)) return;
      document.documentElement.setAttribute("data-theme", themeName);
      try { localStorage.setItem(THEME_KEY, themeName); } catch {}
      themeDots.forEach((dot) => {
        dot.classList.toggle("active", dot.dataset.theme === themeName);
      });
      if (announce) {
        const names = { blue: "Mavi", purple: "Mor", red: "Kırmızı", green: "Yeşil" };
        if (AudioEngine) AudioEngine.playSfx("click");
        showToast(`🎨 ${names[themeName]} neon tema etkinleştirildi`);
      }
    }

    applyTheme(document.documentElement.getAttribute("data-theme") || "blue", false);
    themeDots.forEach((dot) => {
      dot.addEventListener("click", () => applyTheme(dot.dataset.theme, true));
    });

    // 4. XP, Seviye & Başarım Rozetleri Görünümü
    function renderProgression() {
      if (!Progression) return;
      const info = Progression.getLevelInfo();
      const achievements = Progression.getAchievementsWithState();
      const unlockedCount = achievements.filter((a) => a.unlocked).length;
      const favCount = Storage.getFavorites().length;
      const totalScore = Storage.getTotalHighScores(GAMES);

      if (statPlayerLevel) statPlayerLevel.textContent = `Sv. ${info.level}`;
      if (statPlayerRank) statPlayerRank.textContent = info.rankTitle;
      if (statFavCount) statFavCount.textContent = String(favCount);
      if (statTotalScore) statTotalScore.textContent = totalScore.toLocaleString("tr-TR");

      if (xpLevelBadge) xpLevelBadge.textContent = String(info.level);
      if (xpRankTitle) xpRankTitle.textContent = `Seviye ${info.level} — ${info.rankTitle}`;
      if (achSummaryBadge) achSummaryBadge.textContent = `${unlockedCount} / ${achievements.length} Rozet`;
      if (xpNumbersText) xpNumbersText.textContent = `${info.currentLevelXp} / ${info.nextLevelXp} XP (Toplam: ${info.xp} XP)`;
      if (xpBarFill) xpBarFill.style.width = `${info.percent}%`;
      if (xpProgressBarWrap) xpProgressBarWrap.setAttribute("aria-valuenow", String(info.percent));

      if (achievementsGrid) {
        achievementsGrid.innerHTML = "";
        achievements.forEach((ach) => {
          const item = document.createElement("div");
          item.className = `ach-badge${ach.unlocked ? " unlocked" : ""}`;
          item.innerHTML = `
            <span class="ach-icon" aria-hidden="true">${ach.unlocked ? ach.icon : "🔒"}</span>
            <div>
              <span class="ach-title">${ach.title}</span>
              <span class="ach-desc">${ach.desc}</span>
              <span class="ach-xp">+${ach.xpBonus} XP ${ach.unlocked ? "• Açıldı ✓" : ""}</span>
            </div>
          `;
          achievementsGrid.appendChild(item);
        });
      }
    }

    if (Progression) {
      Progression.onUnlock((ach) => {
        showToast(`🏆 Başarım Açıldı: ${ach.title} (+${ach.xpBonus} XP)!`);
        renderProgression();
      });
    }

    // 5. Sekme Geçiş Sistemi
    function switchTab(tabId) {
      const target = tabPanels[tabId] ? tabId : "ana-sayfa";
      if (AudioEngine) AudioEngine.playSfx("click");

      Object.entries(tabPanels).forEach(([id, panel]) => {
        if (!panel) return;
        const isMatch = id === target;
        panel.hidden = !isMatch;
        panel.classList.toggle("active", isMatch);
      });

      navTabs.forEach((btn) => {
        const isMatch = btn.dataset.tab === target;
        btn.classList.toggle("active", isMatch);
        btn.setAttribute("aria-selected", String(isMatch));
      });

      if (navTabsContainer) navTabsContainer.classList.remove("open");
      if (mobileMenuBtn) mobileMenuBtn.setAttribute("aria-expanded", "false");

      try { history.replaceState(null, "", `#${target}`); } catch {}
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    navTabs.forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));

    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        switchTab(el.dataset.nav);
      });
    });

    document.querySelectorAll(".footer-link[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    if (mobileMenuBtn && navTabsContainer) {
      mobileMenuBtn.addEventListener("click", () => {
        const open = navTabsContainer.classList.toggle("open");
        mobileMenuBtn.setAttribute("aria-expanded", String(open));
      });
    }

    // Rastgele Oyun Açma Yardımcısı
    function openRandomGame() {
      if (!GAMES.length) return;
      const pick = GAMES[Math.floor(Math.random() * GAMES.length)];
      openGameModal(pick);
    }

    document.getElementById("exploreGamesBtn")?.addEventListener("click", () => switchTab("oyunlar"));
    document.getElementById("seeAllFeaturedBtn")?.addEventListener("click", () => switchTab("oyunlar"));
    document.getElementById("browseForFavsBtn")?.addEventListener("click", () => switchTab("oyunlar"));
    document.getElementById("randomGameBtn")?.addEventListener("click", openRandomGame);
    document.getElementById("homeRandomFavAreaBtn")?.addEventListener("click", openRandomGame);
    document.getElementById("gamesTabRandomBtn")?.addEventListener("click", openRandomGame);

    // 6. Favori Ekleme / Çıkarma İşlemi
    function handleToggleFavorite(gameId) {
      const result = Storage.toggleFavorite(gameId);
      if (AudioEngine) AudioEngine.playSfx("fav");
      if (Progression) Progression.checkAchievements();

      if (activeGame && activeGame.id === gameId && modalFavBtn) {
        const fav = Storage.isFavorite(gameId);
        modalFavBtn.classList.toggle("is-fav", fav);
        modalFavBtn.textContent = fav ? "★" : "☆";
      }

      const game = GAMES.find((g) => g.id === gameId);
      if (game) {
        showToast(result.added ? `⭐ ${game.title} favorilere eklendi!` : `${game.title} favorilerden çıkarıldı`);
      }

      renderFavoritesSection();
      renderFeaturedGames();
      renderAllGames();
      renderProgression();
    }

    // 7. Oyun Kartı Oluşturucu (Favori Yıldızlı + Kontrol İpuçlu)
    function buildGameCard(game) {
      const highScore = Storage.getHighScore(game.id);
      const isFav = Storage.isFavorite(game.id);

      const card = document.createElement("article");
      card.className = "game-card";
      card.setAttribute("tabindex", "0");
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `${game.title} oyununu başlat`);

      card.innerHTML = `
        <div class="game-card-banner" style="background: ${game.bannerGradient};">
          <span class="game-card-cat">${game.category}</span>
          <button type="button" class="fav-star-btn${isFav ? " is-fav" : ""}" title="${isFav ? "Favorilerden Çıkar" : "Favorilere Ekle"}" aria-label="${game.title} favori durumu">
            ${isFav ? "★" : "☆"}
          </button>
          <span class="game-card-emoji" aria-hidden="true">${game.icon}</span>
          <span class="game-card-record">🏆 Rekor: ${formatScoreValue(game, highScore)}</span>
        </div>
        <div class="game-card-body">
          <h3 class="game-card-title">${game.title}</h3>
          <p class="game-card-desc">${game.shortDesc}</p>
          <div class="game-card-footer">
            <span class="game-controls-tag" title="${game.controls}">🎮 ${game.controls}</span>
            <span class="play-pill">Oyna ▶</span>
          </div>
        </div>
      `;

      const starBtn = card.querySelector(".fav-star-btn");
      starBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        handleToggleFavorite(game.id);
      });

      card.addEventListener("click", () => openGameModal(game));
      card.addEventListener("keydown", (e) => {
        if (e.target === starBtn) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openGameModal(game);
        }
      });
      return card;
    }

    function renderFavoritesSection() {
      if (!favoriteGamesGrid || !emptyFavoritesBox) return;
      const favIds = Storage.getFavorites();
      const favGames = GAMES.filter((g) => favIds.includes(g.id));

      favoriteGamesGrid.innerHTML = "";
      if (favGames.length === 0) {
        favoriteGamesGrid.hidden = true;
        emptyFavoritesBox.hidden = false;
      } else {
        favoriteGamesGrid.hidden = false;
        emptyFavoritesBox.hidden = true;
        favGames.forEach((game) => favoriteGamesGrid.appendChild(buildGameCard(game)));
      }
    }

    function renderFeaturedGames() {
      if (!featuredGrid) return;
      featuredGrid.innerHTML = "";
      const featured = GAMES.filter((g) => g.featured).slice(0, 4);
      featured.forEach((game) => featuredGrid.appendChild(buildGameCard(game)));
    }

    function renderAllGames() {
      if (!allGamesGrid) return;
      allGamesGrid.innerHTML = "";
      const q = searchQuery.trim().toLocaleLowerCase("tr-TR");
      const favIds = Storage.getFavorites();

      const filtered = GAMES.filter((game) => {
        const catOk =
          activeCategory === "Tümü"
            ? true
            : activeCategory === "Favoriler"
              ? favIds.includes(game.id)
              : game.category === activeCategory;
        const searchOk =
          !q ||
          game.title.toLocaleLowerCase("tr-TR").includes(q) ||
          game.shortDesc.toLocaleLowerCase("tr-TR").includes(q) ||
          game.category.toLocaleLowerCase("tr-TR").includes(q);
        return catOk && searchOk;
      });

      if (emptyGamesState) {
        emptyGamesState.hidden = filtered.length > 0;
        if (filtered.length === 0) {
          if (activeCategory === "Favoriler" && !q) {
            emptyGamesTitle.textContent = "Henüz favori oyun seçmediniz";
            emptyGamesDesc.textContent = "Oyun kartlarındaki yıldız (☆) simgesine basarak favorilerinizi oluşturabilirsiniz.";
          } else {
            emptyGamesTitle.textContent = "Aramanızla eşleşen oyun bulunamadı";
            emptyGamesDesc.textContent = "Farklı bir anahtar kelime deneyin veya kategori filtresini sıfırlayın.";
          }
        }
      }

      filtered.forEach((game) => allGamesGrid.appendChild(buildGameCard(game)));
    }

    // Kategori Filtreleme & Arama
    categoryChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        activeCategory = chip.dataset.category;
        if (AudioEngine) AudioEngine.playSfx("click");
        categoryChips.forEach((c) => c.classList.toggle("active", c === chip));
        renderAllGames();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        searchQuery = e.target.value;
        renderAllGames();
      });
    }

    if (resetFiltersBtn) {
      resetFiltersBtn.addEventListener("click", () => {
        activeCategory = "Tümü";
        searchQuery = "";
        if (searchInput) searchInput.value = "";
        categoryChips.forEach((c) => c.classList.toggle("active", c.dataset.category === "Tümü"));
        renderAllGames();
      });
    }

    // 8. Oyun Ekranı Modal Yönetimi (Tam Ekran + Kontroller + SFX + XP)
    function stopCurrentGame() {
      if (activeInstance && typeof activeInstance.destroy === "function") {
        activeInstance.destroy();
      }
      activeInstance = null;
      gameStage.innerHTML = "";
    }

    function openGameModal(game) {
      stopCurrentGame();
      activeGame = game;
      lastKnownScore = 0;

      if (AudioEngine) AudioEngine.playSfx("start");
      if (Progression) Progression.recordGameOpened(game.id);

      const best = Storage.getHighScore(game.id);
      const isFav = Storage.isFavorite(game.id);

      modalGameIcon.textContent = game.icon;
      modalGameTitle.textContent = game.title;
      modalGameCategory.textContent = game.category;
      modalCurrentScore.textContent = game.scoreMode === "min" ? "—" : "0";
      modalHighScore.textContent = formatScoreValue(game, best);
      modalControlsHint.textContent = game.controls;

      if (modalFavBtn) {
        modalFavBtn.classList.toggle("is-fav", isFav);
        modalFavBtn.textContent = isFav ? "★" : "☆";
      }

      gameModal.hidden = false;
      document.body.classList.add("modal-open");

      const scoreMode = game.scoreMode || "max";

      activeInstance = game.mount(gameStage, {
        onScore(newScore) {
          const clean = Math.max(0, Math.floor(Number(newScore) || 0));
          modalCurrentScore.textContent = clean === 0 && scoreMode === "min" ? "—" : `${clean}${game.scoreSuffix || ""}`;

          if (clean > 0 && clean !== lastKnownScore) {
            if (scoreMode === "min" || clean > lastKnownScore) {
              if (AudioEngine) AudioEngine.playSfx("score");
            }
            lastKnownScore = clean;
          }

          const prevBest = Storage.getHighScore(game.id);
          const updatedBest = Storage.setHighScore(game.id, clean, scoreMode);
          modalHighScore.textContent = formatScoreValue(game, updatedBest);

          const isNewRecord = clean > 0 && updatedBest !== prevBest;
          if (Progression) {
            Progression.recordScoreProgress({ game, score: clean, isNewRecord });
          }
        },
        onGameOver(finalScore) {
          const clean = Math.max(0, Math.floor(Number(finalScore) || 0));
          if (AudioEngine) AudioEngine.playSfx("gameover");
          const prevBest = Storage.getHighScore(game.id);
          const updatedBest = Storage.setHighScore(game.id, clean, scoreMode);
          modalHighScore.textContent = formatScoreValue(game, updatedBest);

          if (Progression) {
            Progression.addXP(15);
            Progression.recordScoreProgress({
              game,
              score: clean,
              isNewRecord: clean > 0 && updatedBest !== prevBest
            });
          }
          renderProgression();
        }
      });

      renderProgression();
    }

    function closeGameModal(goToGamesTab = false) {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      gameArena.classList.remove("is-maximized");
      modalFullscreenBtn.textContent = "⛶ Tam Ekran";

      stopCurrentGame();
      activeGame = null;
      gameModal.hidden = true;
      document.body.classList.remove("modal-open");

      renderFavoritesSection();
      renderFeaturedGames();
      renderAllGames();
      renderProgression();

      if (goToGamesTab) {
        switchTab("oyunlar");
      }
    }

    modalFavBtn?.addEventListener("click", () => {
      if (activeGame) handleToggleFavorite(activeGame.id);
    });

    modalRestartBtn.addEventListener("click", () => {
      if (!activeGame) return;
      lastKnownScore = 0;
      modalCurrentScore.textContent = activeGame.scoreMode === "min" ? "—" : "0";
      if (AudioEngine) AudioEngine.playSfx("start");
      if (activeInstance && typeof activeInstance.restart === "function") {
        activeInstance.restart();
      } else {
        openGameModal(activeGame);
      }
    });

    modalCloseBtn.addEventListener("click", () => closeGameModal(true));
    modalBackdrop.addEventListener("click", () => closeGameModal(false));

    // Tam Ekran Desteği (Native Fullscreen + CSS Yedek Mod)
    function toggleArenaFullscreen() {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
        return;
      }
      if (gameArena.classList.contains("is-maximized")) {
        gameArena.classList.remove("is-maximized");
        modalFullscreenBtn.textContent = "⛶ Tam Ekran";
        return;
      }

      const req = gameArena.requestFullscreen || gameArena.webkitRequestFullscreen;
      if (req) {
        req.call(gameArena).catch(() => {
          gameArena.classList.add("is-maximized");
          modalFullscreenBtn.textContent = "⛶ Küçült";
        });
      } else {
        gameArena.classList.add("is-maximized");
        modalFullscreenBtn.textContent = "⛶ Küçült";
      }
    }

    modalFullscreenBtn.addEventListener("click", toggleArenaFullscreen);

    document.addEventListener("fullscreenchange", () => {
      const isFull = Boolean(document.fullscreenElement) || gameArena.classList.contains("is-maximized");
      modalFullscreenBtn.textContent = isFull ? "⛶ Küçült" : "⛶ Tam Ekran";
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !gameModal.hidden) {
        if (gameArena.classList.contains("is-maximized")) {
          gameArena.classList.remove("is-maximized");
          modalFullscreenBtn.textContent = "⛶ Tam Ekran";
        } else if (activeGame && activeGame.preventEscClose) {
          return;
        } else {
          closeGameModal(false);
        }
      }
    });

    // 9. İletişim E-posta Kopyalama
    if (copyEmailBtn) {
      copyEmailBtn.addEventListener("click", async () => {
        const email = "boyzxin@mail.ru";
        try {
          await navigator.clipboard.writeText(email);
        } catch {
          const temp = document.createElement("input");
          temp.value = email;
          document.body.appendChild(temp);
          temp.select();
          document.execCommand("copy");
          document.body.removeChild(temp);
        }
        if (AudioEngine) AudioEngine.playSfx("fav");
        if (copyEmailBtnText) copyEmailBtnText.textContent = "✓ Kopyalandı!";
        showToast("boyzxin@mail.ru panoya kopyalandı!");
        setTimeout(() => {
          if (copyEmailBtnText) copyEmailBtnText.textContent = "E-postayı Kopyala";
        }, 2200);
      });
    }

    // 10. Başlangıç: Ana Sayfa
    renderFavoritesSection();
    renderFeaturedGames();
    renderAllGames();
    renderProgression();
    switchTab("ana-sayfa");
  });
})();
