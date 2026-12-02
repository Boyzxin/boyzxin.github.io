// Oyun 10: Uzay Savunması (Neon Space Shooter)
(window.BoyzxinGames = window.BoyzxinGames || []).push({
  id: "space-shooter",
  title: "Uzay Savunması",
  category: "Aksiyon",
  icon: "🚀",
  bannerGradient: "linear-gradient(135deg, rgba(6,182,212,0.3), rgba(168,85,247,0.34))",
  shortDesc: "Yıldız geminle uzaylı filolarını lazer atışlarıyla durdur, çift lazer güçlendirmesini kap!",
  controls: "Sol / Sağ Ok veya A / D + Otomatik / Boşluk Ateş • Fare veya Dokunmatik Sürükleme",
  featured: false,

  mount(stageEl, { onScore, onGameOver }) {
    stageEl.innerHTML = "";
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 440;
    stageEl.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    const stars = Array.from({ length: 45 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      s: 1 + Math.random() * 2
    }));

    let ship = { x: 320, y: 392, w: 38, h: 32, dir: 0, fireCd: 0, doubleShot: 0 };
    let bullets = [];
    let enemies = [];
    let powerups = [];
    let particles = [];
    let spawnTimer = 0;
    let score = 0;
    let shields = 3;
    let gameOver = false;
    let animId = null;
    let lastTime = performance.now();

    function resetState() {
      ship = { x: 320, y: 392, w: 38, h: 32, dir: 0, fireCd: 0, doubleShot: 0 };
      bullets = [];
      enemies = [];
      powerups = [];
      particles = [];
      spawnTimer = 0.5;
      score = 0;
      shields = 3;
      gameOver = false;
      onScore(0);
      lastTime = performance.now();
    }

    function shoot() {
      if (ship.doubleShot > 0) {
        bullets.push({ x: ship.x - 11, y: ship.y - 16, vy: -460 });
        bullets.push({ x: ship.x + 11, y: ship.y - 16, vy: -460 });
      } else {
        bullets.push({ x: ship.x, y: ship.y - 18, vy: -460 });
      }
    }

    function burst(x, y, color) {
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 40 + Math.random() * 120;
        particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4, color });
      }
    }

    function onPointerMove(e) {
      if (gameOver) return;
      const rect = canvas.getBoundingClientRect();
      ship.x = Math.max(26, Math.min(canvas.width - 26, ((e.clientX - rect.left) / rect.width) * canvas.width));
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
      if (k === "arrowleft" || k === "a") ship.dir = -1;
      if (k === "arrowright" || k === "d") ship.dir = 1;
      if (k === " " && gameOver) resetState();
    }

    function onKeyUp(e) {
      const k = e.key.toLowerCase();
      if ((k === "arrowleft" || k === "a") && ship.dir === -1) ship.dir = 0;
      if ((k === "arrowright" || k === "d") && ship.dir === 1) ship.dir = 0;
    }

    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    function update(dt) {
      for (const st of stars) {
        st.y += st.s * 35 * dt;
        if (st.y > canvas.height) {
          st.y = 0;
          st.x = Math.random() * canvas.width;
        }
      }

      if (gameOver) return;

      if (ship.dir !== 0) {
        ship.x = Math.max(26, Math.min(canvas.width - 26, ship.x + ship.dir * 380 * dt));
      }

      if (ship.doubleShot > 0) ship.doubleShot -= dt;

      ship.fireCd -= dt;
      if (ship.fireCd <= 0) {
        shoot();
        ship.fireCd = 0.22;
      }

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        const elite = Math.random() < 0.25;
        enemies.push({
          x: 34 + Math.random() * (canvas.width - 68),
          y: -26,
          r: elite ? 20 : 15,
          hp: elite ? 2 : 1,
          vy: (elite ? 85 : 115) + Math.min(95, score * 0.12),
          phase: Math.random() * Math.PI * 2,
          color: elite ? "#a855f7" : "#f43f5e"
        });
        spawnTimer = Math.max(0.38, 0.9 - score * 0.0006);
      }

      for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].y += bullets[i].vy * dt;
        if (bullets[i].y < -20) bullets.splice(i, 1);
      }

      for (let i = enemies.length - 1; i >= 0; i--) {
        const en = enemies[i];
        en.y += en.vy * dt;
        en.x += Math.sin(en.y * 0.03 + en.phase) * 45 * dt;

        // Mermi isabeti
        let destroyed = false;
        for (let j = bullets.length - 1; j >= 0; j--) {
          const b = bullets[j];
          if (Math.hypot(b.x - en.x, b.y - en.y) < en.r + 5) {
            bullets.splice(j, 1);
            en.hp--;
            if (en.hp <= 0) {
              score += 20;
              onScore(score);
              burst(en.x, en.y, en.color);
              if (Math.random() < 0.14) {
                powerups.push({ x: en.x, y: en.y, vy: 110 });
              }
              enemies.splice(i, 1);
              destroyed = true;
            }
            break;
          }
        }
        if (destroyed) continue;

        // Gemiye çarpma veya üssü geçme
        if (Math.hypot(en.x - ship.x, en.y - ship.y) < en.r + 16 || en.y > canvas.height + 15) {
          burst(en.x, Math.min(canvas.height - 10, en.y), "#f43f5e");
          enemies.splice(i, 1);
          shields--;
          if (shields <= 0) {
            gameOver = true;
            onGameOver(score);
            return;
          }
        }
      }

      for (let i = powerups.length - 1; i >= 0; i--) {
        const p = powerups[i];
        p.y += p.vy * dt;
        if (Math.hypot(p.x - ship.x, p.y - ship.y) < 26) {
          ship.doubleShot = 7;
          score += 25;
          onScore(score);
          powerups.splice(i, 1);
          continue;
        }
        if (p.y > canvas.height + 20) powerups.splice(i, 1);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
    }

    function draw() {
      ctx.fillStyle = "#050711";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "rgba(255,255,255,0.6)";
      for (const st of stars) {
        ctx.fillRect(st.x, st.y, st.s, st.s);
      }

      ctx.font = "600 14px Inter, sans-serif";
      ctx.fillStyle = "#94a3b8";
      ctx.fillText(`Kalkan: ${"🛡️".repeat(shields)}`, 20, 28);
      if (ship.doubleShot > 0) {
        ctx.fillStyle = "#00f0ff";
        ctx.fillText(`Çift Lazer: ${ship.doubleShot.toFixed(1)}s`, canvas.width - 155, 28);
      }

      // Mermiler
      ctx.fillStyle = "#00f0ff";
      for (const b of bullets) {
        ctx.fillRect(b.x - 2, b.y - 8, 4, 14);
      }

      // Güçlendirmeler
      for (const p of powerups) {
        ctx.save();
        ctx.shadowBlur = 12;
        ctx.shadowColor = "#10b981";
        ctx.fillStyle = "#34d399";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Düşmanlar
      for (const en of enemies) {
        ctx.save();
        ctx.shadowBlur = 14;
        ctx.shadowColor = en.color;
        ctx.fillStyle = en.color;
        ctx.beginPath();
        ctx.arc(en.x, en.y, en.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Oyuncu Gemisi
      ctx.save();
      ctx.shadowBlur = 16;
      ctx.shadowColor = "#00f0ff";
      ctx.fillStyle = "#00f0ff";
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y - 20);
      ctx.lineTo(ship.x - 20, ship.y + 16);
      ctx.lineTo(ship.x, ship.y + 8);
      ctx.lineTo(ship.x + 20, ship.y + 16);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      for (const pt of particles) {
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, 3, 3);
      }

      if (gameOver) {
        ctx.fillStyle = "rgba(5, 8, 18, 0.86)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = "center";
        ctx.fillStyle = "#f43f5e";
        ctx.font = "800 28px 'Plus Jakarta Sans', sans-serif";
        ctx.fillText("KALKANLAR TÜKENDİ!", canvas.width / 2, 185);
        ctx.fillStyle = "#f8fafc";
        ctx.font = "700 19px Inter, sans-serif";
        ctx.fillText(`Toplam Skor: ${score}`, canvas.width / 2, 224);
        ctx.fillStyle = "#94a3b8";
        ctx.font = "500 14px Inter, sans-serif";
        ctx.fillText("Tekrar savaşmak için ekrana tıklayın", canvas.width / 2, 260);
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
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
      }
    };
  }
});
