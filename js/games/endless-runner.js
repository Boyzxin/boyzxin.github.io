// Oyun 3: Sonsuz Koşu / Engellerden Kaçış (Cyber Endless Runner)
(window.BoyzxinGames = window.BoyzxinGames || []).push({
  id: "endless-runner",
  title: "Sonsuz Koşu: Engellerden Kaçış",
  category: "Aksiyon",
  icon: "🏃",
  bannerGradient: "linear-gradient(135deg, rgba(168,85,247,0.3), rgba(244,63,94,0.28))",
  shortDesc: "Çift zıplama ve eğilme hareketleriyle lazer engellerden ve uçan dronlardan kaç!",
  controls: "Boşluk / Yukarı Ok: Zıpla (Çift Zıplama) • Aşağı Ok / S: Eğil • Dokunmatik Butonlar",
  featured: true,

  mount(stageEl, { onScore, onGameOver }) {
    stageEl.innerHTML = "";
    const canvas = document.createElement("canvas");
    canvas.width = 740;
    canvas.height = 380;

    const controlsBar = document.createElement("div");
    controlsBar.className = "touch-controls";
    controlsBar.innerHTML = `
      <button type="button" class="touch-btn" id="runnerJumpBtn">▲ Zıpla</button>
      <button type="button" class="touch-btn" id="runnerDuckBtn">▼ Eğil / Hızlı İn</button>
    `;

    stageEl.appendChild(canvas);
    stageEl.appendChild(controlsBar);

    const ctx = canvas.getContext("2d");
    const GROUND_Y = 315;

    let player = null;
    let obstacles = [];
    let orbs = [];
    let speed = 330;
    let spawnTimer = 0;
    let distanceScore = 0;
    let bonusScore = 0;
    let gameOver = false;
    let animId = null;
    let lastTime = performance.now();

    function resetState() {
      player = {
        x: 95,
        y: GROUND_Y - 48,
        w: 36,
        h: 48,
        vy: 0,
        jumps: 0,
        ducking: false
      };
      obstacles = [];
      orbs = [];
      speed = 330;
      spawnTimer = 0.9;
      distanceScore = 0;
      bonusScore = 0;
      gameOver = false;
      onScore(0);
      lastTime = performance.now();
    }

    function jump() {
      if (gameOver) {
        resetState();
        return;
      }
      if (player.jumps < 2) {
        player.vy = -540;
        player.jumps++;
        player.ducking = false;
      }
    }

    function setDuck(active) {
      if (gameOver) return;
      player.ducking = active;
      if (active && player.y + player.h < GROUND_Y) {
        player.vy = Math.max(player.vy, 520);
      }
    }

    function onKeyDown(e) {
      const k = e.key.toLowerCase();
      if ([" ", "arrowup", "w", "arrowdown", "s"].includes(k)) e.preventDefault();
      if (k === " " || k === "arrowup" || k === "w") jump();
      if (k === "arrowdown" || k === "s") setDuck(true);
    }

    function onKeyUp(e) {
      const k = e.key.toLowerCase();
      if (k === "arrowdown" || k === "s") setDuck(false);
    }

    canvas.addEventListener("pointerdown", jump);
    controlsBar.querySelector("#runnerJumpBtn").addEventListener("pointerdown", (e) => {
      e.preventDefault();
      jump();
    });
    const duckBtn = controlsBar.querySelector("#runnerDuckBtn");
    duckBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      setDuck(true);
    });
    duckBtn.addEventListener("pointerup", () => setDuck(false));
    duckBtn.addEventListener("pointerleave", () => setDuck(false));

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    function spawnObstacle() {
      const isDrone = Math.random() < 0.36 && speed > 360;
      if (isDrone) {
        // Baş hizasında uçan dron (eğilerek veya üstünden zıplayarak geçilebilir)
        obstacles.push({
          type: "drone",
          x: canvas.width + 30,
          y: GROUND_Y - 76,
          w: 44,
          h: 26
        });
      } else {
        const tall = Math.random() < 0.45;
        const h = tall ? 56 : 38;
        obstacles.push({
          type: "spike",
          x: canvas.width + 30,
          y: GROUND_Y - h,
          w: tall ? 30 : 38,
          h
        });
      }

      if (Math.random() < 0.5) {
        orbs.push({
          x: canvas.width + 140,
          y: GROUND_Y - (75 + Math.random() * 75),
          r: 10
        });
      }
    }

    function rectsOverlap(a, b) {
      return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    }

    function update(dt) {
      if (gameOver) return;

      speed += 12 * dt;
      distanceScore += dt * 18;
      const total = Math.floor(distanceScore) + bonusScore;
      onScore(total);

      const targetH = player.ducking && player.y + player.h >= GROUND_Y - 2 ? 26 : 48;
      if (targetH !== player.h) {
        player.y += player.h - targetH;
        player.h = targetH;
      }

      player.vy += 1350 * dt;
      player.y += player.vy * dt;

      if (player.y + player.h >= GROUND_Y) {
        player.y = GROUND_Y - player.h;
        player.vy = 0;
        player.jumps = 0;
      }

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnObstacle();
        spawnTimer = Math.max(0.68, 1.35 - (speed - 330) / 500) + Math.random() * 0.45;
      }

      const pBox = { x: player.x + 4, y: player.y + 4, w: player.w - 8, h: player.h - 6 };

      for (let i = obstacles.length - 1; i >= 0; i--) {
        const ob = obstacles[i];
        ob.x -= speed * dt;
        if (rectsOverlap(pBox, ob)) {
          gameOver = true;
          onGameOver(Math.floor(distanceScore) + bonusScore);
          return;
        }
        if (ob.x + ob.w < -40) obstacles.splice(i, 1);
      }

      for (let i = orbs.length - 1; i >= 0; i--) {
        const o = orbs[i];
        o.x -= speed * dt;
        const cx = Math.max(pBox.x, Math.min(o.x, pBox.x + pBox.w));
        const cy = Math.max(pBox.y, Math.min(o.y, pBox.y + pBox.h));
        if (Math.hypot(o.x - cx, o.y - cy) <= o.r) {
          bonusScore += 25;
          onScore(Math.floor(distanceScore) + bonusScore);
          orbs.splice(i, 1);
          continue;
        }
        if (o.x < -30) orbs.splice(i, 1);
      }
    }

    function draw() {
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, "#060914");
      grad.addColorStop(1, "#111936");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Zemin çizgisi
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(canvas.width, GROUND_Y);
      ctx.stroke();

      // Enerji küreleri
      for (const o of orbs) {
        ctx.save();
        ctx.shadowBlur = 14;
        ctx.shadowColor = "#fbbf24";
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Oyuncu
      ctx.save();
      ctx.shadowBlur = 18;
      ctx.shadowColor = "#00f0ff";
      ctx.fillStyle = "#00f0ff";
      ctx.beginPath();
      ctx.roundRect(player.x, player.y, player.w, player.h, 8);
      ctx.fill();
      ctx.fillStyle = "#05070e";
      ctx.fillRect(player.x + player.w - 13, player.y + 8, 8, 6);
      ctx.restore();

      // Engeller
      for (const ob of obstacles) {
        ctx.save();
        ctx.shadowBlur = 15;
        if (ob.type === "drone") {
          ctx.shadowColor = "#a855f7";
          ctx.fillStyle = "#c084fc";
          ctx.beginPath();
          ctx.roundRect(ob.x, ob.y, ob.w, ob.h, 8);
          ctx.fill();
        } else {
          ctx.shadowColor = "#f43f5e";
          ctx.fillStyle = "#f43f5e";
          ctx.beginPath();
          ctx.roundRect(ob.x, ob.y, ob.w, ob.h, 5);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 13px 'JetBrains Mono', monospace";
      ctx.fillText(`Hız: ${(speed / 100).toFixed(1)}x`, 18, 28);

      if (gameOver) {
        ctx.fillStyle = "rgba(5, 8, 18, 0.84)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = "center";
        ctx.fillStyle = "#f43f5e";
        ctx.font = "800 28px 'Plus Jakarta Sans', sans-serif";
        ctx.fillText("ENGELE ÇARPTIN!", canvas.width / 2, 155);
        ctx.fillStyle = "#f8fafc";
        ctx.font = "700 19px Inter, sans-serif";
        ctx.fillText(`Toplam Skor: ${Math.floor(distanceScore) + bonusScore}`, canvas.width / 2, 195);
        ctx.fillStyle = "#94a3b8";
        ctx.font = "500 14px Inter, sans-serif";
        ctx.fillText("Tekrar koşmak için Boşluk tuşuna veya ekrana dokunun", canvas.width / 2, 232);
        ctx.textAlign = "left";
      }
    }

    function loop(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      update(dt);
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
        window.removeEventListener("keyup", onKeyUp);
        canvas.removeEventListener("pointerdown", jump);
      }
    };
  }
});
