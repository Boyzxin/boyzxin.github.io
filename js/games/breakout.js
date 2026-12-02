// Oyun 5: Tuğla Kırma (Neon Breakout)
(window.BoyzxinGames = window.BoyzxinGames || []).push({
  id: "breakout",
  title: "Tuğla Kırma (Breakout)",
  category: "Klasik",
  icon: "🧱",
  bannerGradient: "linear-gradient(135deg, rgba(59,130,246,0.3), rgba(0,240,255,0.28))",
  shortDesc: "Enerji topunu raketle yönlendir, tüm neon tuğla katmanlarını parçala ve seviyeleri geç!",
  controls: "Fare / Dokunmatik Sürükleme veya Sol / Sağ Ok Tuşları",
  featured: false,

  mount(stageEl, { onScore, onGameOver }) {
    stageEl.innerHTML = "";
    const canvas = document.createElement("canvas");
    canvas.width = 680;
    canvas.height = 440;
    stageEl.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    const COLS = 9;
    const ROWS = 5;

    let paddle = { x: 280, y: 405, w: 112, h: 14, dir: 0 };
    let ball = { x: 340, y: 380, vx: 230, vy: -260, r: 8 };
    let bricks = [];
    let score = 0;
    let lives = 3;
    let level = 1;
    let gameOver = false;
    let animId = null;
    let lastTime = performance.now();

    function buildBricks() {
      bricks = [];
      const pad = 8;
      const offsetTop = 54;
      const offsetLeft = 24;
      const bw = (canvas.width - offsetLeft * 2 - pad * (COLS - 1)) / COLS;
      const bh = 22;
      const rowColors = ["#f43f5e", "#f59e0b", "#10b981", "#00f0ff", "#a855f7"];

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          bricks.push({
            x: offsetLeft + c * (bw + pad),
            y: offsetTop + r * (bh + pad),
            w: bw,
            h: bh,
            hp: r === 0 && level > 1 ? 2 : 1,
            color: rowColors[r % rowColors.length]
          });
        }
      }
    }

    function resetBall() {
      ball.x = paddle.x + paddle.w / 2;
      ball.y = paddle.y - 14;
      const spd = 290 + (level - 1) * 28;
      ball.vx = (Math.random() > 0.5 ? 1 : -1) * spd * 0.7;
      ball.vy = -spd;
    }

    function resetState() {
      score = 0;
      lives = 3;
      level = 1;
      gameOver = false;
      paddle.x = (canvas.width - paddle.w) / 2;
      buildBricks();
      resetBall();
      onScore(0);
      lastTime = performance.now();
    }

    function onPointerMove(e) {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
      paddle.x = Math.max(0, Math.min(canvas.width - paddle.w, x - paddle.w / 2));
    }

    function onPointerDown(e) {
      if (gameOver) {
        resetState();
        return;
      }
      onPointerMove(e);
    }

    function onKeyDown(e) {
      const k = e.key.toLowerCase();
      if (["arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      if (k === "arrowleft" || k === "a") paddle.dir = -1;
      if (k === "arrowright" || k === "d") paddle.dir = 1;
      if (k === " " && gameOver) resetState();
    }

    function onKeyUp(e) {
      const k = e.key.toLowerCase();
      if ((k === "arrowleft" || k === "a") && paddle.dir === -1) paddle.dir = 0;
      if ((k === "arrowright" || k === "d") && paddle.dir === 1) paddle.dir = 0;
    }

    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    function update(dt) {
      if (gameOver) return;

      if (paddle.dir !== 0) {
        paddle.x = Math.max(0, Math.min(canvas.width - paddle.w, paddle.x + paddle.dir * 460 * dt));
      }

      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      if (ball.x - ball.r < 0) {
        ball.x = ball.r;
        ball.vx = Math.abs(ball.vx);
      } else if (ball.x + ball.r > canvas.width) {
        ball.x = canvas.width - ball.r;
        ball.vx = -Math.abs(ball.vx);
      }

      if (ball.y - ball.r < 0) {
        ball.y = ball.r;
        ball.vy = Math.abs(ball.vy);
      }

      // Raket çarpışması
      if (
        ball.vy > 0 &&
        ball.y + ball.r >= paddle.y &&
        ball.y - ball.r <= paddle.y + paddle.h &&
        ball.x >= paddle.x &&
        ball.x <= paddle.x + paddle.w
      ) {
        const hitOffset = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
        const speed = Math.hypot(ball.vx, ball.vy);
        ball.vx = hitOffset * speed * 0.85;
        ball.vy = -Math.sqrt(Math.max(180 * 180, speed * speed - ball.vx * ball.vx));
        ball.y = paddle.y - ball.r;
      }

      // Tuğla çarpışması
      for (let i = bricks.length - 1; i >= 0; i--) {
        const b = bricks[i];
        if (
          ball.x + ball.r > b.x &&
          ball.x - ball.r < b.x + b.w &&
          ball.y + ball.r > b.y &&
          ball.y - ball.r < b.y + b.h
        ) {
          ball.vy *= -1;
          b.hp--;
          if (b.hp <= 0) {
            bricks.splice(i, 1);
            score += 15;
          } else {
            score += 5;
          }
          onScore(score);
          break;
        }
      }

      if (bricks.length === 0) {
        level++;
        score += 100;
        onScore(score);
        buildBricks();
        resetBall();
      }

      if (ball.y - ball.r > canvas.height) {
        lives--;
        if (lives <= 0) {
          gameOver = true;
          onGameOver(score);
        } else {
          resetBall();
        }
      }
    }

    function draw() {
      ctx.fillStyle = "#060914";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.font = "600 14px Inter, sans-serif";
      ctx.fillStyle = "#94a3b8";
      ctx.fillText(`Seviye: ${level}`, 24, 30);
      ctx.fillText(`Can: ${"❤️".repeat(lives)}`, canvas.width - 125, 30);

      for (const b of bricks) {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 6);
        ctx.fill();
        if (b.hp > 1) {
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      // Raket
      ctx.save();
      ctx.shadowBlur = 14;
      ctx.shadowColor = "#00f0ff";
      ctx.fillStyle = "#00f0ff";
      ctx.beginPath();
      ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 7);
      ctx.fill();
      ctx.restore();

      // Top
      ctx.save();
      ctx.shadowBlur = 14;
      ctx.shadowColor = "#ffffff";
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (gameOver) {
        ctx.fillStyle = "rgba(5, 8, 18, 0.86)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = "center";
        ctx.fillStyle = "#f43f5e";
        ctx.font = "800 28px 'Plus Jakarta Sans', sans-serif";
        ctx.fillText("OYUN BİTTİ!", canvas.width / 2, 185);
        ctx.fillStyle = "#f8fafc";
        ctx.font = "700 19px Inter, sans-serif";
        ctx.fillText(`Toplam Skor: ${score}`, canvas.width / 2, 224);
        ctx.fillStyle = "#94a3b8";
        ctx.font = "500 14px Inter, sans-serif";
        ctx.fillText("Tekrar oynamak için ekrana tıklayın", canvas.width / 2, 260);
        ctx.textAlign = "left";
      }
    }

    function loop(now) {
      const dt = Math.min(0.04, (now - lastTime) / 1000);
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
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
      }
    };
  }
});
