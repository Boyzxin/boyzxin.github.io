// Araç & Oyun 11: Tepki Süresi Testi (ms)
(window.BoyzxinGames = window.BoyzxinGames || []).push({
  id: "reaction-test",
  title: "Tepki Süresi Testi (ms)",
  category: "Refleks",
  icon: "⏱️",
  scoreMode: "min",
  scoreSuffix: " ms",
  bannerGradient: "linear-gradient(135deg, rgba(16,185,129,0.34), rgba(6,182,212,0.3))",
  shortDesc: "Ekran kırmızıdan yeşile döndüğü milisaniyede tıklayın ve gerçek refleks hızınızı (ms) ölçün!",
  controls: "Fare Sol Tık, Boşluk (Space) Tuşu veya Dokunmatik Ekran",
  featured: true,

  mount(stageEl, { onScore, onGameOver }) {
    stageEl.innerHTML = "";

    const wrap = document.createElement("div");
    wrap.className = "dom-game-wrap";
    wrap.style.maxWidth = "600px";

    const statsRow = document.createElement("div");
    statsRow.style.cssText = `
      width: 100%;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    `;
    statsRow.innerHTML = `
      <div class="mini-metric-box">
        <span class="mini-metric-lbl">SON ÖLÇÜM</span>
        <strong class="mini-metric-val" id="rtLast">— ms</strong>
      </div>
      <div class="mini-metric-box">
        <span class="mini-metric-lbl">ORTALAMA (5 TUR)</span>
        <strong class="mini-metric-val" id="rtAvg">— ms</strong>
      </div>
      <div class="mini-metric-box">
        <span class="mini-metric-lbl">SEVİYE DEĞERİ</span>
        <strong class="mini-metric-val" id="rtRank">Hazır</strong>
      </div>
    `;

    const padEl = document.createElement("button");
    padEl.type = "button";
    padEl.style.cssText = `
      width: 100%;
      min-height: 255px;
      padding: 28px;
      border-radius: 22px;
      border: 2px solid rgba(0, 240, 255, 0.35);
      background: #0f172a;
      color: #f8fafc;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
      text-align: center;
      transition: background 0.1s ease, border-color 0.1s ease;
    `;

    const iconEl = document.createElement("div");
    iconEl.style.fontSize = "2.5rem";

    const titleEl = document.createElement("div");
    titleEl.style.cssText = "font-family:'Plus Jakarta Sans',sans-serif;font-size:1.85rem;font-weight:800;";

    const subEl = document.createElement("div");
    subEl.style.cssText = "font-size:0.96rem;color:#cbd5e1;max-width:440px;";

    padEl.appendChild(iconEl);
    padEl.appendChild(titleEl);
    padEl.appendChild(subEl);

    const historyRow = document.createElement("div");
    historyRow.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;justify-content:center;min-height:30px;";

    wrap.appendChild(statsRow);
    wrap.appendChild(padEl);
    wrap.appendChild(historyRow);
    stageEl.appendChild(wrap);

    const lastValEl = statsRow.querySelector("#rtLast");
    const avgValEl = statsRow.querySelector("#rtAvg");
    const rankValEl = statsRow.querySelector("#rtRank");

    let state = "idle"; // idle | waiting | ready | early | finished
    let waitTimer = null;
    let readyAt = 0;
    let attempts = [];

    function getRankLabel(ms) {
      if (ms < 190) return "⚡ E-Sporcu";
      if (ms < 235) return "🔥 Çok Hızlı";
      if (ms < 290) return "👍 İyi Refleks";
      if (ms < 360) return "🎯 Normal";
      return "🐢 Isınma";
    }

    function renderHistory() {
      historyRow.innerHTML = "";
      for (let i = 0; i < 5; i++) {
        const chip = document.createElement("span");
        chip.className = "tech-chip";
        chip.textContent = attempts[i] ? `${i + 1}. Tur: ${attempts[i]} ms` : `${i + 1}. Tur: —`;
        historyRow.appendChild(chip);
      }
    }

    function setVisual(bg, border, icon, title, sub) {
      padEl.style.background = bg;
      padEl.style.borderColor = border;
      iconEl.textContent = icon;
      titleEl.textContent = title;
      subEl.textContent = sub;
    }

    function startWaiting() {
      clearTimeout(waitTimer);
      state = "waiting";
      setVisual(
        "#581126",
        "#f43f5e",
        "🛑",
        "KIRMIZI — BEKLEYİN...",
        `Tur ${attempts.length + 1}/5 • Ekran YEŞİL olduğunda anında tıklayın!`
      );
      const delay = 1400 + Math.random() * 2600;
      waitTimer = setTimeout(() => {
        state = "ready";
        readyAt = performance.now();
        setVisual("#065f46", "#10b981", "⚡", "YEŞİL — ŞİMDİ TIKLA!", "Hemen dokunun veya Boşluk tuşuna basın!");
      }, delay);
    }

    function triggerAction() {
      if (state === "idle" || state === "early") {
        startWaiting();
      } else if (state === "finished") {
        attempts = [];
        renderHistory();
        startWaiting();
      } else if (state === "waiting") {
        clearTimeout(waitTimer);
        state = "early";
        setVisual(
          "#451a03",
          "#f59e0b",
          "⚠️",
          "Çok Erken Tıkladınız!",
          "Yeşil rengi görmeden tıklamayın. Tekrar denemek için tıklayın."
        );
      } else if (state === "ready") {
        const ms = Math.max(12, Math.round(performance.now() - readyAt));
        attempts.push(ms);
        lastValEl.textContent = `${ms} ms`;
        rankValEl.textContent = getRankLabel(ms);

        const avg = Math.round(attempts.reduce((a, b) => a + b, 0) / attempts.length);
        avgValEl.textContent = `${avg} ms`;
        renderHistory();

        // En iyi tepki süresini skora bildir (düşük ms daha iyidir)
        onScore(ms);

        if (attempts.length >= 5) {
          state = "finished";
          const best = Math.min(...attempts);
          onGameOver(best);
          setVisual(
            "#101c38",
            "#10b981",
            "🏆",
            `Ortalama: ${avg} ms • En İyi: ${best} ms`,
            `Değerlendirme: ${getRankLabel(avg)} — Yeni 5'li seri için tıklayın!`
          );
        } else {
          state = "idle";
          setVisual(
            "#0f2942",
            "#00f0ff",
            "⏱️",
            `${ms} ms!`,
            `Sıradaki tur (${attempts.length + 1}/5) için ekrana tıklayın.`
          );
        }
      }
    }

    function onKeyDown(e) {
      if (e.code === "Space") {
        e.preventDefault();
        triggerAction();
      }
    }

    padEl.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      triggerAction();
    });
    window.addEventListener("keydown", onKeyDown);

    function resetState() {
      clearTimeout(waitTimer);
      state = "idle";
      attempts = [];
      lastValEl.textContent = "— ms";
      avgValEl.textContent = "— ms";
      rankValEl.textContent = "Hazır";
      renderHistory();
      setVisual(
        "#0f172a",
        "rgba(0,240,255,0.35)",
        "⏱️",
        "Tepki Testini Başlat",
        "Başlamak için bu alana tıklayın (veya Boşluk tuşuna basın). Kırmızıda bekleyin, yeşilde tıklayın!"
      );
    }

    resetState();

    return {
      restart() {
        resetState();
      },
      destroy() {
        clearTimeout(waitTimer);
        window.removeEventListener("keydown", onKeyDown);
      }
    };
  }
});
