// Oyun 2: Yılan Oyunu (Neon Snake)
(window.BoyzxinGames = window.BoyzxinGames || []).push({
  id: "snake",
  title: "Yılan Oyunu (Neon Snake)",
  category: "Klasik",
  icon: "🐍",
  bannerGradient: "linear-gradient(135deg, rgba(16,185,129,0.28), rgba(6,182,212,0.32))",
  shortDesc: "Neon yemleri toplayarak büyü, altın küreleri yakala ve duvarlara ya da kuyruğuna çarpma!",
  controls: "Yön Tuşları / WASD veya Mobil Yön Tuşları / Kaydırma",
  featured: true,

  mount(stageEl, { onScore, onGameOver }) {
    stageEl.innerHTML = "";
    const canvas = document.createElement("canvas");
    canvas.width = 440;
    canvas.height = 440;

    const controlsBar = document.createElement("div");
    controlsBar.className = "touch-controls";
    controlsBar.innerHTML = `
      <button type="button" class="touch-btn" data-dir="UP">▲</button>
      <button type="button" class="touch-btn" data-dir="LEFT">◀</button>
      <button type="button" class="touch-btn" data-dir="DOWN">▼</button>
      <button type="button" class="touch-btn" data-dir="RIGHT">▶</button>
    `;

    stageEl.appendChild(canvas);
    stageEl.appendChild(controlsBar);

    const ctx = canvas.getContext("2d");
    const GRID = 20;
    const CELL = canvas.width / GRID;

    let snake = [];
    let dir = { x: 1, y: 0 };
    let nextDir = { x: 1, y: 0 };
    let food = { x: 12, y: 10 };
    let bonusFood = null;
    let score = 0;
    let gameOver = false;
    let animId = null;
    let stepTimer = 0;
    let lastTime = performance.now();

    function randomEmptyCell() {
      while (true) {
        const pos = {
          x: Math.floor(Math.random() * GRID),
          y: Math.floor(Math.random() * GRID)
        };
        const hitSnake = snake.some((s) => s.x === pos.x && s.y === pos.y);
        if (!hitSnake) return pos;
      }
    }

    function resetState() {
      snake = [
        { x: 6, y: 10 },
        { x: 5, y: 10 },
        { x: 4, y: 10 }
      ];
      dir = { x: 1, y: 0 };
      nextDir = { x: 1, y: 0 };
      score = 0;
      gameOver = false;
      bonusFood = null;
      food = randomEmptyCell();
      onScore(0);
      stepTimer = 0;
      lastTime = performance.now();
    }

    function setDirection(nx, ny) {
      if (gameOver) {
        resetState();
        return;
      }
      if (nx === -dir.x && ny === -dir.y) return;
      nextDir = { x: nx, y: ny };
    }

    function onKeyDown(e) {
      const key = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
        e.preventDefault();
      }
      if (key === "arrowup" || key === "w") setDirection(0, -1);
      else if (key === "arrowdown" || key === "s") setDirection(0, 1);
      else if (key === "arrowleft" || key === "a") setDirection(-1, 0);
      else if (key === "arrowright" || key === "d") setDirection(1, 0);
      else if (key === " " && gameOver) resetState();
    }

    // Dokunmatik kaydırma (Swipe)
    let touchStart = null;
    function onTouchStart(e) {
      if (gameOver) {
        resetState();
        return;
      }
      const t = e.touches[0];
      touchStart = { x: t.clientX, y: t.clientY };
    }
    function onTouchEnd(e) {
      if (!touchStart) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - touchStart.x;
      const dy = t.clientY - touchStart.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 22) {
        if (Math.abs(dx) > Math.abs(dy)) {
          setDirection(dx > 0 ? 1 : -1, 0);
        } else {
          setDirection(0, dy > 0 ? 1 : -1);
        }
      }
      touchStart = null;
    }

    controlsBar.querySelectorAll(".touch-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = btn.dataset.dir;
        if (d === "UP") setDirection(0, -1);
        if (d === "DOWN") setDirection(0, 1);
        if (d === "LEFT") setDirection(-1, 0);
        if (d === "RIGHT") setDirection(1, 0);
      });
    });

    canvas.addEventListener("click", () => {
      if (gameOver) resetState();
    });
    canvas.addEventListener("touchstart", onTouchStart, { passive: true });
    canvas.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKeyDown);

    function stepSnake() {
      dir = nextDir;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

      // Duvar veya kuyruk çarpışması
      if (
        head.x < 0 ||
        head.x >= GRID ||
        head.y < 0 ||
        head.y >= GRID ||
        snake.some((s) => s.x === head.x && s.y === head.y)
      ) {
        gameOver = true;
        onGameOver(score);
        return;
      }

      snake.unshift(head);

      if (head.x === food.x && head.y === food.y) {
        score += 10;
        onScore(score);
        food = randomEmptyCell();
        if (!bonusFood && Math.random() < 0.28) {
          bonusFood = { ...randomEmptyCell(), ttl: 35 };
        }
      } else if (bonusFood && head.x === bonusFood.x && head.y === bonusFood.y) {
        score += 30;
        onScore(score);
        bonusFood = null;
      } else {
        snake.pop();
      }

      if (bonusFood) {
        bonusFood.ttl--;
        if (bonusFood.ttl <= 0) bonusFood = null;
      }
    }

    function draw() {
      ctx.fillStyle = "#060a14";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Hafif dama ızgarası
      for (let x = 0; x < GRID; x++) {
        for (let y = 0; y < GRID; y++) {
          if ((x + y) % 2 === 0) {
            ctx.fillStyle = "rgba(255,255,255,0.015)";
            ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
          }
        }
      }

      // Yem
      ctx.save();
      ctx.shadowBlur = 14;
      ctx.shadowColor = "#f43f5e";
      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Altın bonus yem
      if (bonusFood) {
        ctx.save();
        ctx.shadowBlur = 16;
        ctx.shadowColor = "#f59e0b";
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.arc(bonusFood.x * CELL + CELL / 2, bonusFood.y * CELL + CELL / 2, CELL * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Yılan
      snake.forEach((seg, idx) => {
        const isHead = idx === 0;
        ctx.fillStyle = isHead ? "#00f0ff" : `hsl(${165 - Math.min(45, idx * 2)}, 85%, 50%)`;
        const pad = isHead ? 1.5 : 2.5;
        ctx.beginPath();
        ctx.roundRect(seg.x * CELL + pad, seg.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, 5);
        ctx.fill();
      });

      if (gameOver) {
        ctx.fillStyle = "rgba(5, 8, 18, 0.84)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = "center";
        ctx.fillStyle = "#f43f5e";
        ctx.font = "800 28px 'Plus Jakarta Sans', sans-serif";
        ctx.fillText("OYUN BİTTİ!", canvas.width / 2, 185);
        ctx.fillStyle = "#f8fafc";
        ctx.font = "700 18px Inter, sans-serif";
        ctx.fillText(`Skorunuz: ${score}`, canvas.width / 2, 222);
        ctx.fillStyle = "#94a3b8";
        ctx.font = "500 14px Inter, sans-serif";
        ctx.fillText("Tekrar başlamak için Boşluk tuşuna veya ekrana dokunun", canvas.width / 2, 258);
        ctx.textAlign = "left";
      }
    }

    function loop(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!gameOver) {
        const interval = Math.max(0.068, 0.135 - Math.floor(score / 40) * 0.008);
        stepTimer += dt;
        if (stepTimer >= interval) {
          stepTimer -= interval;
          stepSnake();
        }
      }

      draw();
      animId = requestAnimationFrame(loop);
    }

    resetState();
    animId = requestAnimationFrame(loop);

    return {
      restart() {
        resetState();
      },
      destroy() {
        cancelAnimationFrame(animId);
        window.removeEventListener("keydown", onKeyDown);
        canvas.removeEventListener("touchstart", onTouchStart);
        canvas.removeEventListener("touchend", onTouchEnd);
      }
    };
  }
});
