// Oyun 1: Nişan / Refleks Testi (Aim Trainer)
(window.BoyzxinGames = window.BoyzxinGames || []).push({
  id: "aim-trainer",
  title: "Nişan & Refleks Testi",
  category: "Refleks",
  icon: "🎯",
  bannerGradient: "linear-gradient(135deg, rgba(0,240,255,0.28), rgba(99,102,241,0.32))",
  shortDesc: "30 saniye içinde beliren neon hedefleri kaybolmadan en yüksek isabet oranıyla vur!",
  controls: "Fare Sol Tık veya Dokunmatik Ekran ile hedeflere dokunun",
  featured: true,

  mount(stageEl, { onScore, onGameOver }) {
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 440;
    stageEl.innerHTML = "";
    stageEl.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    let animId = null;
    let lastTime = performance.now();

    let score = 0;
    let hits = 0;
    let shots = 0;
    let combo = 0;
    let timeLeft = 30;
    let running = true;
    let targets = [];
    let particles = [];
    let popups = [];

    function spawnTarget() {
      const maxR = 26 + Math.random() * 10;
      const margin = 52;
      targets.push({
        x: margin + Math.random() * (canvas.width - margin * 2),
        y: 68 + Math.random() * (canvas.height - 68 - margin),
        r: 4,
        maxR,
        phase: "grow", // grow -> shrink
        speed: 28 + Math.min(22, hits * 0.45),
        hue: Math.random() > 0.5 ? 186 : 285
      });
    }

    function resetState() {
      score = 0;
      hits = 0;
      shots = 0;
      combo = 0;
      timeLeft = 30;
      running = true;
      targets = [];
      particles = [];
      popups = [];
      onScore(0);
      for (let i = 0; i < 3; i++) spawnTarget();
      lastTime = performance.now();
    }

    function addExplosion(x, y, hue, text) {
      for (let i = 0; i < 14; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 150;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.45,
          maxLife: 0.45,
          hue
        });
      }
      popups.push({ x, y: y - 10, text, life: 0.65 });
    }

    function handlePointer(e) {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const px = (e.clientX - rect.left) * scaleX;
      const py = (e.clientY - rect.top) * scaleY;

      if (!running) {
        resetState();
        return;
      }

      shots++;
      let hitIndex = -1;
      let hitDist = Infinity;

      for (let i = targets.length - 1; i >= 0; i--) {
        const t = targets[i];
        const d = Math.hypot(px - t.x, py - t.y);
        if (d <= t.r + 4) {
          hitIndex = i;
          hitDist = d;
          break;
        }
      }

      if (hitIndex !== -1) {
        const t = targets[hitIndex];
        targets.splice(hitIndex, 1);
        hits++;
        combo++;
        const bullseye = hitDist <= t.r * 0.4;
        const pts = (bullseye ? 15 : 10) + Math.min(20, combo * 2);
        score += pts;
        onScore(score);
        addExplosion(t.x, t.y, t.hue, bullseye ? `TAM İSABET +${pts}` : `+${pts}`);
        spawnTarget();
      } else {
        combo = 0;
        score = Math.max(0, score - 3);
        onScore(score);
        popups.push({ x: px, y: py, text: "ISKA -3", life: 0.45, miss: true });
      }
    }

    canvas.addEventListener("pointerdown", handlePointer);

    function update(dt) {
      if (running) {
        timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          running = false;
          onGameOver(score);
        }

        for (let i = targets.length - 1; i >= 0; i--) {
          const t = targets[i];
          if (t.phase === "grow") {
            t.r += t.speed * dt;
            if (t.r >= t.maxR) t.phase = "shrink";
          } else {
            t.r -= t.speed * 0.78 * dt;
            if (t.r <= 2) {
              targets.splice(i, 1);
              combo = 0;
              spawnTarget();
            }
          }
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }

      for (let i = popups.length - 1; i >= 0; i--) {
        const pop = popups[i];
        pop.y -= 35 * dt;
        pop.life -= dt;
        if (pop.life <= 0) popups.splice(i, 1);
      }
    }

    function draw() {
      ctx.fillStyle = "#070b16";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Arka plan ızgarası
      ctx.strokeStyle = "rgba(0, 240, 255, 0.05)";
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      // Üst bilgi şeridi
      ctx.fillStyle = "rgba(13, 18, 34, 0.9)";
      ctx.fillRect(0, 0, canvas.width, 46);
      ctx.font = "600 14px Inter, sans-serif";
      ctx.fillStyle = "#94a3b8";
      const acc = shots > 0 ? Math.round((hits / shots) * 100) : 100;
      ctx.fillText(`Süre: ${timeLeft.toFixed(1)} sn`, 18, 28);
      ctx.fillText(`İsabet: %${acc} (${hits}/${shots})`, 210, 28);
      ctx.fillStyle = combo >= 3 ? "#00f0ff" : "#94a3b8";
      ctx.fillText(`Seri: x${combo}`, 440, 28);

      // Süre barı
      ctx.fillStyle = "#00f0ff";
      ctx.fillRect(0, 44, (timeLeft / 30) * canvas.width, 2);

      // Hedefler
      for (const t of targets) {
        ctx.save();
        ctx.shadowBlur = 18;
        ctx.shadowColor = `hsl(${t.hue}, 95%, 60%)`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, Math.max(2, t.r), 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${t.hue}, 95%, 55%, 0.25)`;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = `hsl(${t.hue}, 95%, 62%)`;
        ctx.stroke();

        // İç halka
        ctx.beginPath();
        ctx.arc(t.x, t.y, Math.max(1, t.r * 0.42), 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.restore();
      }

      // Parçacıklar
      for (const p of particles) {
        ctx.fillStyle = `hsla(${p.hue}, 95%, 65%, ${p.life / p.maxLife})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Uçuşan puanlar
      for (const pop of popups) {
        ctx.font = "700 14px 'JetBrains Mono', monospace";
        ctx.fillStyle = pop.miss ? "#fb7185" : "#67e8f9";
        ctx.textAlign = "center";
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.textAlign = "left";

      // Oyun sonu ekranı
      if (!running) {
        ctx.fillStyle = "rgba(5, 8, 18, 0.84)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = "center";
        ctx.fillStyle = "#00f0ff";
        ctx.font = "800 30px 'Plus Jakarta Sans', sans-serif";
        ctx.fillText("SÜRE DOLDU!", canvas.width / 2, 165);

        ctx.fillStyle = "#f8fafc";
        ctx.font = "700 20px Inter, sans-serif";
        ctx.fillText(`Toplam Skor: ${score}  •  İsabet: %${acc}`, canvas.width / 2, 212);

        ctx.fillStyle = "#94a3b8";
        ctx.font = "500 15px Inter, sans-serif";
        ctx.fillText("Tekrar oynamak için ekrana tıklayın veya 'Yeniden Başlat'a basın", canvas.width / 2, 260);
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
        canvas.removeEventListener("pointerdown", handlePointer);
      }
    };
  }
});
