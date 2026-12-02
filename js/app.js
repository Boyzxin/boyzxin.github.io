// boyzxin Ana Uygulama Yöneticisi
(function () {
  document.addEventListener("DOMContentLoaded", () => {
    const GAMES = window.BoyzxinGames || [];
    const Storage = window.BoyzxinStorage;

    // 1. Eleman Referansları
    const navTabs = document.querySelectorAll(".nav-tab");
    const tabPanels = {
      "ana-sayfa": document.getElementById("panel-ana-sayfa"),
      "oyunlar": document.getElementById("panel-oyunlar"),
      "iletisim": document.getElementById("panel-iletisim")
    };
    const navTabsContainer = document.getElementById("navTabs");
    const mobileMenuBtn = document.getElementById("mobileMenuBtn");

    const totalGamesBadge = document.getElementById("totalGamesBadge");
    const statGameCount = document.getElementById("statGameCount");
    const statTotalScore = document.getElementById("statTotalScore");

    const featuredGrid = document.getElementById("featuredGamesGrid");
    const allGamesGrid = document.getElementById("allGamesGrid");
    const emptyGamesState = document.getElementById("emptyGamesState");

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
    const modalCurrentScore = document.getElementById("modalCurrentScore");
    const modalHighScore = document.getElementById("modalHighScore");
    const modalControlsHint = document.getElementById("modalControlsHint");
    const modalRestartBtn = document.getElementById("modalRestartBtn");
    const modalFullscreenBtn = document.getElementById("modalFullscreenBtn");
    const modalCloseBtn = document.getElementById("modalCloseBtn");

    // İletişim Elemanları
    const copyEmailBtn = document.getElementById("copyEmailBtn");
    const copyEmailBtnText = document.getElementById("copyEmailBtnText");
    const toast = document.getElementById("toast");

    let activeCategory = "Tümü";
    let searchQuery = "";
    let activeGame = null;
    let activeInstance = null;

    // Sayaçları Güncelle
    if (totalGamesBadge) totalGamesBadge.textContent = String(GAMES.length);
    if (statGameCount) statGameCount.textContent = String(GAMES.length);

    function refreshTotalStats() {
      if (statTotalScore) {
        const total = Storage.getTotalHighScores(GAMES.map((g) => g.id));
        statTotalScore.textContent = total.toLocaleString("tr-TR");
      }
    }

    // 2. Sekme Geçiş Sistemi (Varsayılan: Ana Sayfa)
    function switchTab(tabId) {
      const target = tabPanels[tabId] ? tabId : "ana-sayfa";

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

      try {
        history.replaceState(null, "", `#${target}`);
      } catch {
        // file:// protokolünde sessizce geç
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    navTabs.forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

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

    // Ana Sayfa CTA Butonları
    const exploreBtn = document.getElementById("exploreGamesBtn");
    if (exploreBtn) {
      exploreBtn.addEventListener("click", () => switchTab("oyunlar"));
    }

    const seeAllBtn = document.getElementById("seeAllFeaturedBtn");
    if (seeAllBtn) {
      seeAllBtn.addEventListener("click", () => switchTab("oyunlar"));
    }

    const randomBtn = document.getElementById("randomGameBtn");
    if (randomBtn) {
      randomBtn.addEventListener("click", () => {
        if (!GAMES.length) return;
        const pick = GAMES[Math.floor(Math.random() * GAMES.length)];
        openGameModal(pick);
      });
    }

    // 3. Oyun Kartı Oluşturucu
    function buildGameCard(game) {
      const highScore = Storage.getHighScore(game.id);
      const card = document.createElement("article");
      card.className = "game-card";
      card.setAttribute("tabindex", "0");
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `${game.title} oyununu başlat`);

      card.innerHTML = `
        <div class="game-card-banner" style="background: ${game.bannerGradient};">
          <span class="game-card-cat">${game.category}</span>
          <span class="game-card-record">🏆 Rekor: ${highScore}</span>
          <span class="game-card-emoji" aria-hidden="true">${game.icon}</span>
        </div>
        <div class="game-card-body">
          <h3 class="game-card-title">${game.title}</h3>
          <p class="game-card-desc">${game.shortDesc}</p>
          <div class="game-card-footer">
            <span class="game-controls-tag">PC &amp; Mobil Uyumlu</span>
            <span class="play-pill">Oyna ▶</span>
          </div>
        </div>
      `;

      card.addEventListener("click", () => openGameModal(game));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openGameModal(game);
        }
      });
      return card;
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

      const filtered = GAMES.filter((game) => {
        const catOk = activeCategory === "Tümü" || game.category === activeCategory;
        const searchOk =
          !q ||
          game.title.toLocaleLowerCase("tr-TR").includes(q) ||
          game.shortDesc.toLocaleLowerCase("tr-TR").includes(q) ||
          game.category.toLocaleLowerCase("tr-TR").includes(q);
        return catOk && searchOk;
      });

      if (emptyGamesState) {
        emptyGamesState.hidden = filtered.length > 0;
      }

      filtered.forEach((game) => allGamesGrid.appendChild(buildGameCard(game)));
    }

    // 4. Kategori Filtreleme & Arama
    categoryChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        activeCategory = chip.dataset.category;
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

    // 5. Oyun Ekranı Modal Yönetimi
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

      const best = Storage.getHighScore(game.id);
      modalGameIcon.textContent = game.icon;
      modalGameTitle.textContent = game.title;
      modalGameCategory.textContent = game.category;
      modalCurrentScore.textContent = "0";
      modalHighScore.textContent = String(best);
      modalControlsHint.textContent = `Kontroller: ${game.controls}`;

      gameModal.hidden = false;
      document.body.classList.add("modal-open");

      activeInstance = game.mount(gameStage, {
        onScore(newScore) {
          const clean = Math.max(0, Math.floor(Number(newScore) || 0));
          modalCurrentScore.textContent = String(clean);
          const updatedBest = Storage.setHighScore(game.id, clean);
          modalHighScore.textContent = String(updatedBest);
        },
        onGameOver(finalScore) {
          const updatedBest = Storage.setHighScore(game.id, finalScore);
          modalHighScore.textContent = String(updatedBest);
          refreshTotalStats();
        }
      });
    }

    function closeGameModal(goToGamesTab = false) {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      stopCurrentGame();
      activeGame = null;
      gameModal.hidden = true;
      document.body.classList.remove("modal-open");

      renderFeaturedGames();
      renderAllGames();
      refreshTotalStats();

      if (goToGamesTab) {
        switchTab("oyunlar");
      }
    }

    modalRestartBtn.addEventListener("click", () => {
      if (!activeGame) return;
      modalCurrentScore.textContent = "0";
      if (activeInstance && typeof activeInstance.restart === "function") {
        activeInstance.restart();
      } else {
        openGameModal(activeGame);
      }
    });

    modalCloseBtn.addEventListener("click", () => closeGameModal(true));
    modalBackdrop.addEventListener("click", () => closeGameModal(false));

    modalFullscreenBtn.addEventListener("click", () => {
      if (!document.fullscreenElement) {
        gameArena.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    });

    document.addEventListener("fullscreenchange", () => {
      modalFullscreenBtn.textContent = document.fullscreenElement ? "⛶ Küçült" : "⛶ Tam Ekran";
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !gameModal.hidden) {
        closeGameModal(false);
      }
    });

    // 6. İletişim E-posta Kopyalama
    function showToast(msg) {
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.add("show");
      setTimeout(() => toast.classList.remove("show"), 2600);
    }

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
        if (copyEmailBtnText) copyEmailBtnText.textContent = "✓ Kopyalandı!";
        showToast("boyzxin@mail.ru panoya kopyalandı!");
        setTimeout(() => {
          if (copyEmailBtnText) copyEmailBtnText.textContent = "E-postayı Kopyala";
        }, 2200);
      });
    }

    // 7. İlk Açılış: Doğrudan Ana Sayfa
    renderFeaturedGames();
    renderAllGames();
    refreshTotalStats();
    switchTab("ana-sayfa");
  });
})();
