// Oyun 6: 2048 Bulmaca
(window.BoyzxinGames = window.BoyzxinGames || []).push({
  id: "game-2048",
  title: "2048 Bulmaca",
  category: "Bulmaca",
  icon: "🔢",
  bannerGradient: "linear-gradient(135deg, rgba(245,158,11,0.3), rgba(168,85,247,0.32))",
  shortDesc: "Aynı sayıdaki neon blokları kaydırarak birleştir ve 2048 karosuna ulaş!",
  controls: "Yön Tuşları / WASD • Dokunmatik Kaydırma (Swipe) veya Yön Butonları",
  featured: false,

  mount(stageEl, { onScore, onGameOver }) {
    stageEl.innerHTML = "";

    const wrap = document.createElement("div");
    wrap.className = "dom-game-wrap";

    const statusEl = document.createElement("div");
    statusEl.className = "game-status-banner";
    statusEl.textContent = "Aynı sayıları birleştirerek 2048'e ulaşın!";

    const boardEl = document.createElement("div");
    boardEl.style.cssText = `
      width: min(350px, 88vw);
      aspect-ratio: 1;
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      padding: 12px;
      border-radius: 18px;
      background: #0b1122;
      border: 1px solid rgba(0, 240, 255, 0.28);
      box-shadow: 0 14px 36px rgba(0,0,0,0.6);
      touch-action: none;
    `;

    const controlsBar = document.createElement("div");
    controlsBar.className = "touch-controls";
    controlsBar.innerHTML = `
      <button type="button" class="touch-btn" data-dir="UP">▲</button>
      <button type="button" class="touch-btn" data-dir="LEFT">◀</button>
      <button type="button" class="touch-btn" data-dir="DOWN">▼</button>
      <button type="button" class="touch-btn" data-dir="RIGHT">▶</button>
    `;

    wrap.appendChild(statusEl);
    wrap.appendChild(boardEl);
    wrap.appendChild(controlsBar);
    stageEl.appendChild(wrap);

    const tilePalette = {
      0: { bg: "rgba(255,255,255,0.04)", fg: "transparent", border: "rgba(255,255,255,0.05)" },
      2: { bg: "#172554", fg: "#e0f2fe", border: "#3b82f6" },
      4: { bg: "#1e1b4b", fg: "#e0e7ff", border: "#6366f1" },
      8: { bg: "#3b0764", fg: "#f3e8ff", border: "#a855f7" },
      16: { bg: "#4c0519", fg: "#ffe4e6", border: "#f43f5e" },
      32: { bg: "#431407", fg: "#ffedd5", border: "#f97316" },
      64: { bg: "#422006", fg: "#fef9c3", border: "#eab308" },
      128: { bg: "#064e3b", fg: "#d1fae5", border: "#10b981" },
      256: { bg: "#083344", fg: "#cffafe", border: "#06b6d4" },
      512: { bg: "#0c4a6e", fg: "#e0f2fe", border: "#00f0ff" },
      1024: { bg: "#581c87", fg: "#fae8ff", border: "#e879f9" },
      2048: { bg: "linear-gradient(135deg,#06b6d4,#a855f7)", fg: "#ffffff", border: "#ffffff" }
    };

    let grid = [];
    let score = 0;
    let over = false;
    let won = false;

    function addRandomTile() {
      const empties = [];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (grid[r][c] === 0) empties.push([r, c]);
        }
      }
      if (!empties.length) return;
      const [r, c] = empties[Math.floor(Math.random() * empties.length)];
      grid[r][c] = Math.random() < 0.9 ? 2 : 4;
    }

    function canMove() {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (grid[r][c] === 0) return true;
          if (c < 3 && grid[r][c] === grid[r][c + 1]) return true;
          if (r < 3 && grid[r][c] === grid[r + 1][c]) return true;
        }
      }
      return false;
    }

    function render() {
      boardEl.innerHTML = "";
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const val = grid[r][c];
          const style = tilePalette[val] || tilePalette[2048];
          const cell = document.createElement("div");
          cell.style.cssText = `
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 12px;
            background: ${style.bg};
            border: 1px solid ${style.border};
            color: ${style.fg};
            font-family: 'JetBrains Mono', monospace;
            font-weight: 800;
            font-size: ${val >= 1024 ? "1.1rem" : val >= 128 ? "1.3rem" : "1.5rem"};
            transition: transform 0.12s ease;
          `;
          cell.textContent = val > 0 ? String(val) : "";
          boardEl.appendChild(cell);
        }
      }
    }

    function slideLine(line) {
      const filtered = line.filter((n) => n !== 0);
      const out = [];
      let gained = 0;
      for (let i = 0; i < filtered.length; i++) {
        if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
          const merged = filtered[i] * 2;
          out.push(merged);
          gained += merged;
          if (merged === 2048 && !won) {
            won = true;
            statusEl.textContent = "🎉 Tebrikler! 2048'e ulaştınız! Devam edebilirsiniz.";
          }
          i++;
        } else {
          out.push(filtered[i]);
        }
      }
      while (out.length < 4) out.push(0);
      return { out, gained };
    }

    function move(direction) {
      if (over) return;
      let moved = false;
      let totalGained = 0;

      for (let i = 0; i < 4; i++) {
        let line = [];
        for (let j = 0; j < 4; j++) {
          if (direction === "LEFT") line.push(grid[i][j]);
          else if (direction === "RIGHT") line.push(grid[i][3 - j]);
          else if (direction === "UP") line.push(grid[j][i]);
          else if (direction === "DOWN") line.push(grid[3 - j][i]);
        }

        const { out, gained } = slideLine(line);
        totalGained += gained;

        for (let j = 0; j < 4; j++) {
          let r = i, c = j;
          if (direction === "RIGHT") c = 3 - j;
          else if (direction === "UP") { r = j; c = i; }
          else if (direction === "DOWN") { r = 3 - j; c = i; }

          if (grid[r][c] !== out[j]) moved = true;
          grid[r][c] = out[j];
        }
      }

      if (moved) {
        score += totalGained;
        onScore(score);
        addRandomTile();
        render();

        if (!canMove()) {
          over = true;
          statusEl.textContent = `Hamle kalmadı! Toplam Skor: ${score}`;
          onGameOver(score);
        }
      }
    }

    function resetState() {
      grid = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
      score = 0;
      over = false;
      won = false;
      statusEl.textContent = "Aynı sayıları birleştirerek 2048'e ulaşın!";
      onScore(0);
      addRandomTile();
      addRandomTile();
      render();
    }

    function onKeyDown(e) {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
      if (k === "arrowleft" || k === "a") move("LEFT");
      else if (k === "arrowright" || k === "d") move("RIGHT");
      else if (k === "arrowup" || k === "w") move("UP");
      else if (k === "arrowdown" || k === "s") move("DOWN");
    }

    let touchStart = null;
    boardEl.addEventListener("pointerdown", (e) => {
      touchStart = { x: e.clientX, y: e.clientY };
    });
    boardEl.addEventListener("pointerup", (e) => {
      if (!touchStart) return;
      const dx = e.clientX - touchStart.x;
      const dy = e.clientY - touchStart.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) {
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "RIGHT" : "LEFT");
        else move(dy > 0 ? "DOWN" : "UP");
      }
      touchStart = null;
    });

    controlsBar.querySelectorAll(".touch-btn").forEach((btn) => {
      btn.addEventListener("click", () => move(btn.dataset.dir));
    });

    window.addEventListener("keydown", onKeyDown);
    resetState();

    return {
      restart() {
        resetState();
      },
      destroy() {
        window.removeEventListener("keydown", onKeyDown);
      }
    };
  }
});
