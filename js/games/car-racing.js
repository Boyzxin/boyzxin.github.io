// Oyun 4: Araba Yarışı / Trafikten Kaçış (Neon Highway)
(window.BoyzxinGames = window.BoyzxinGames || []).push({
  id: "car-racing",
  title: "Araba Yarışı: Trafikten Kaçış",
  category: "Aksiyon",
  icon: "🏎️",
  bannerGradient: "linear-gradient(135deg, rgba(245,158,11,0.28), rgba(244,63,94,0.32))",
  shortDesc: "Yüksek hızda 4 şeritli neon otoyolda makas at, turbo altınları topla ve kaza yapma!",
  controls: "Sol / Sağ Ok veya A / D Tuşları • Mobil Şerit Butonları",
  featured: true,

  mount(stageEl, { onScore, onGameOver }) {
    stageEl.innerHTML = "";
    const canvas = document.createElement("canvas");
    canvas.width = 400;
    canvas.height = 480;

    const controlsBar = document.createElement("div");
    controlsBar.className = "touch-controls";
    controlsBar.innerHTML = `
      <button type="button" class="touch-btn" id="carLeftBtn">◀ Sol Şerit</button>
      <button type="button" class="touch-btn" id="carRightBtn">Sağ Şerit ▶</button>
    `;

    stageEl.appendChild(canvas);
    stageEl.appendChild(controlsBar);

    const ctx = canvas.getContext("2d");
    const ROAD_X = 44;
    const ROAD_W = 312;
    const LANES = 4;
    const LANE_W = ROAD_W / LANES;

    let playerLane = 1;
    let playerX = 0;
    let traffic = [];
    let coins = [];
    let roadOffset = 0;
    let speed = 290;
    let spawnTimer = 0;
    let score = 0;
    let gameOver = false;
    let animId = null;
    let lastTime = performance.now();

    function laneCenterX(lane) {
      return ROAD_X + lane * LANE_W + LANE_W / 2;
    }

    function resetState() {
      playerLane = 1;
      playerX = laneCenterX(playerLane);
      traffic = [];
      coins = [];
      roadOffset = 0;
      speed = 290;
      spawnTimer = 0.5;
      score = 0;
      gameOver = false;
      onScore(0);
      lastTime = performance.now();
    }

    function moveLane(delta) {
      if (gameOver) {
        resetState();
        return;
      }
      playerLane = Math.max(0, Math.min(LANES - 1, playerLane + delta));
    }

    function onKeyDown(e) {
      const k = e.key.toLowerCase();
      if (["arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      if (k === "arrowleft" || k === "a") moveLane(-1);
      else if (k === "arrowright" || k === "d") moveLane(1);
      else if (k === " " && gameOver) resetState();
    }

    canvas.addEventListener("pointerdown", (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      if (gameOver) {
        resetState();
        return;
      }
      moveLane(x < rect.width / 2 ? -1 : 1);
    });

    controlsBar.querySelector("#carLeftBtn").addEventListener("click", () => moveLane(-1));
    controlsBar.querySelector("#carRightBtn").addEventListener("click", () => moveLane(1));
    window.addEventListener("keydown", onKeyDown);

    function spawnWave() {
      const count = Math.random() < 0.38 ? 2 : 1;
      const used = new Set();
      for (let i = 0; i < count; i++) {
        let lane = Math.floor(Math.random() * LANES);
        while (used.has(lane)) lane = (lane + 1) % LANES;
        used.add(lane);
        const colors = ["#f43f5e", "#a855f7", "#f59e0b", "#38bdf8"];
        traffic.push({
          lane,
          x: laneCenterX(lane),
          y: -80 - i * 45,
          w: 42,
          h: 72,
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      }

      if (Math.random() < 0.55) {
        let freeLane = Math.floor(Math.random() * LANES);
        if (!used.has(freeLane)) {
          coins.push({ x: laneCenterX(freeLane), y: -40, r: 11 });
        }
      }
    }

    function drawCar(cx, cy, w, h, bodyColor, isPlayer) {
      ctx.save();
      ctx.shadowBlur = 14;
      ctx.shadowColor = bodyColor;
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 10);
      ctx.fill();

      // Cam
      ctx.fillStyle = "#08101f";
      ctx.beginPath();
      ctx.roundRect(cx - w / 2 + 6, cy - h / 2 + (isPlayer ? 14 : 26), w - 12, 20, 5);
      ctx.fill();

      // Farlar
      ctx.fillStyle = isPlayer ? "#fef08a" : "#fda4af";
      const lightY = isPlayer ? cy - h / 2 + 3 : cy + h / 2 - 6;
      ctx.fillRect(cx - w / 2 + 6, lightY, 8, 4);
      ctx.fillRect(cx + w / 2 - 14, lightY, 8, 4);
      ctx.restore();
    }

    function update(dt) {
      if (gameOver) return;

      speed += 9 * dt;
      roadOffset = (roadOffset + speed * dt) % 48;
      score += dt * 20;
      onScore(Math.floor(score));

      const targetX = laneCenterX(playerLane);
      playerX += (targetX - playerX) * Math.min(1, dt * 16);

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnWave();
        spawnTimer = Math.max(0.46, 0.92 - (speed - 290) / 600);
      }

      const py = canvas.height - 76;
      for (let i = traffic.length - 1; i >= 0; i--) {
        const car = traffic[i];
        car.y += speed * 0.85 * dt;
        if (Math.abs(car.x - playerX) < 34 && Math.abs(car.y - py) < 62) {
          gameOver = true;
          onGameOver(Math.floor(score));
          return;
        }
        if (car.y > canvas.height + 80) traffic.splice(i, 1);
      }

      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i];
        c.y += speed * 0.85 * dt;
        if (Math.hypot(c.x - playerX, c.y - py) < 32) {
          score += 30;
          onScore(Math.floor(score));
          coins.splice(i, 1);
          continue;
        }
        if (c.y > canvas.height + 40) coins.splice(i, 1);
      }
    }

    function draw() {
      ctx.fillStyle = "#050811";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Otoyol zemini
      ctx.fillStyle = "#0e1526";
      ctx.fillRect(ROAD_X, 0, ROAD_W, canvas.height);

      // Kenar neon bariyerler
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ROAD_X, 0);
      ctx.lineTo(ROAD_X, canvas.height);
      ctx.moveTo(ROAD_X + ROAD_W, 0);
      ctx.lineTo(ROAD_X + ROAD_W, canvas.height);
      ctx.stroke();

      // Şerit çizgileri
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 2;
      ctx.setLineDash([24, 24]);
      ctx.lineDashOffset = -roadOffset;
      for (let i = 1; i < LANES; i++) {
        const lx = ROAD_X + i * LANE_W;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, canvas.height);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Altınlar
      for (const c of coins) {
        ctx.save();
        ctx.shadowBlur = 12;
        ctx.shadowColor = "#fbbf24";
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Trafik araçları
      for (const car of traffic) {
        drawCar(car.x, car.y, car.w, car.h, car.color, false);
      }

      // Oyuncu aracı
      drawCar(playerX, canvas.height - 76, 42, 74, "#00f0ff", true);

      if (gameOver) {
        ctx.fillStyle = "rgba(5, 8, 18, 0.86)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = "center";
        ctx.fillStyle = "#f43f5e";
        ctx.font = "800 28px 'Plus Jakarta Sans', sans-serif";
        ctx.fillText("KAZA YAPTIN!", canvas.width / 2, 200);
        ctx.fillStyle = "#f8fafc";
        ctx.font = "700 18px Inter, sans-serif";
        ctx.fillText(`Skor: ${Math.floor(score)}`, canvas.width / 2, 238);
        ctx.fillStyle = "#94a3b8";
        ctx.font = "500 14px Inter, sans-serif";
        ctx.fillText("Tekrar yarışmak için ekrana dokunun", canvas.width / 2, 274);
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
      }
    };
  }
});
