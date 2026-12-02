// Oyun 9: Refleks Tıklama / Hız Testi (Reaksiyon ms + CPS Testi)
(window.BoyzxinGames = window.BoyzxinGames || []).push({
  id: "reflex-click",
  title: "Refleks Tıklama & Hız Testi",
  category: "Refleks",
  icon: "⚡",
  bannerGradient: "linear-gradient(135deg, rgba(16,185,129,0.32), rgba(245,158,11,0.28))",
  shortDesc: "Renk yeşile döndüğü milisaniyede tıkla veya 5 saniyelik CPS tıklama hızı rekorunu kır!",
  controls: "Fare Sol Tık veya Dokunmatik Ekran",
  featured: false,

  mount(stageEl, { onScore, onGameOver }) {
    stageEl.innerHTML = "";

    const wrap = document.createElement("div");
    wrap.className = "dom-game-wrap";
    wrap.style.maxWidth = "580px";

    const modeSwitch = document.createElement("div");
    modeSwitch.className = "touch-controls";
    modeSwitch.style.marginTop = "0";
    modeSwitch.innerHTML = `
      <button type="button" class="filter-chip active" data-mode="reaction">⚡ Refleks (ms) Testi</button>
      <button type="button" class="filter-chip" data-mode="cps">🔥 5 Sn Tıklama Hızı (CPS)</button>
    `;

    const padEl = document.createElement("button");
    padEl.type = "button";
    padEl.style.cssText = `
      width: 100%;
      min-height: 270px;
      padding: 28px;
      border-radius: 22px;
      border: 2px solid rgba(0, 240, 255, 0.35);
      background: #101935;
      color: #f8fafc;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
      text-align: center;
      transition: background 0.12s ease, border-color 0.12s ease, transform 0.08s ease;
    `;

    const titleEl = document.createElement("div");
    titleEl.style.cssText = "font-family:'Plus Jakarta Sans',sans-serif;font-size:1.85rem;font-weight:800;";

    const subEl = document.createElement("div");
    subEl.style.cssText = "font-size:0.98rem;color:#cbd5e1;max-width:420px;";

    padEl.appendChild(titleEl);
    padEl.appendChild(subEl);
    wrap.appendChild(modeSwitch);
    wrap.appendChild(padEl);
    stageEl.appendChild(wrap);

    let mode = "reaction";
    let state = "idle";
    let waitTimer = null;
    let cpsInterval = null;
    let greenAt = 0;
    let times = [];
    let clicks = 0;
    let cpsEndTime = 0;

    function setPadVisual(bg, border, heading, desc) {
      padEl.style.background = bg;
      padEl.style.borderColor = border;
      titleEl.textContent = heading;
      subEl.textContent = desc;
    }

    function resetState() {
      clearTimeout(waitTimer);
      clearInterval(cpsInterval);
      state = "idle";
      times = [];
      clicks = 0;

      if (mode === "reaction") {
        setPadVisual(
          "#101935",
          "rgba(0,240,255,0.35)",
          "Refleks Testine Başla",
          "Tıklayın ve ekran YEŞİL olana kadar bekleyin. 3 denemenin hız puanı hesaplanır!"
        );
      } else {
        setPadVisual(
          "#101935",
          "rgba(168,85,247,0.45)",
          "5 Saniye Hız Testi",
          "İlk tıklamanızla süre başlar! 5 saniyede olabildiğince hızlı tıklayın."
        );
      }
    }

    function startReactionWait() {
      state = "waiting";
      setPadVisual(
        "#581126",
        "#f43f5e",
        "BEKLEYİN...",
        `Deneme ${times.length + 1}/3 — Ekran yeşile dönmeden tıklamayın!`
      );
      const delay = 1300 + Math.random() * 2400;
      waitTimer = setTimeout(() => {
        state = "ready";
        greenAt = performance.now();
        setPadVisual("#065f46", "#10b981", "ŞİMDİ TIKLA!", "Hemen dokunun!");
      }, delay);
    }

    function handlePadPress(e) {
      e.preventDefault();

      if (mode === "reaction") {
        if (state === "idle" || state === "done") {
          if (state === "done") times = [];
          startReactionWait();
        } else if (state === "waiting") {
          clearTimeout(waitTimer);
          state = "idle";
          setPadVisual("#451a03", "#f59e0b", "Çok Erken!", "Yeşil ışığı beklemelisiniz. Tekrar denemek için tıklayın.");
        } else if (state === "ready") {
          const ms = Math.max(15, Math.round(performance.now() - greenAt));
          times.push(ms);
          if (times.length < 3) {
            state = "between";
            setPadVisual("#0f2942", "#00f0ff", `${ms} ms!`, `Harika! Sıradaki deneme (${times.length + 1}/3) için tıklayın.`);
          } else {
            state = "done";
            const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
            const pts = Math.max(80, Math.round(1150 - avg * 2));
            onScore(pts);
            onGameOver(pts);
            setPadVisual(
              "#111c3a",
              "#10b981",
              `Ortalama: ${avg} ms (${pts} Puan)`,
              `Denemeler: ${times.join(" ms, ")} ms • Yeni seri için tıklayın.`
            );
          }
        } else if (state === "between") {
          startReactionWait();
        }
      } else {
        // CPS Modu
        if (state === "idle") {
          state = "cps_running";
          clicks = 1;
          cpsEndTime = performance.now() + 5000;
          onScore(20);
          cpsInterval = setInterval(() => {
            const left = Math.max(0, (cpsEndTime - performance.now()) / 1000);
            if (left <= 0) {
              clearInterval(cpsInterval);
              state = "cps_cooldown";
              const cps = (clicks / 5).toFixed(1);
              const pts = clicks * 20;
              onScore(pts);
              onGameOver(pts);
              setPadVisual(
                "#111c3a",
                "#10b981",
                `${clicks} Tık • ${cps} CPS!`,
                `Toplam Puan: ${pts} • Kısa bir an sonra tekrar deneyebilirsiniz.`
              );
              waitTimer = setTimeout(() => {
                state = "done";
                subEl.textContent = `Toplam Puan: ${pts} • Tekrar denemek için tıklayın!`;
              }, 900);
            } else {
              setPadVisual(
                "#2e1065",
                "#a855f7",
                `${clicks} TIK!`,
                `Kalan Süre: ${left.toFixed(1)} sn — Hız kesmeyin!`
              );
            }
          }, 60);
        } else if (state === "cps_running") {
          clicks++;
          onScore(clicks * 20);
          titleEl.textContent = `${clicks} TIK!`;
        } else if (state === "done") {
          resetState();
        }
      }
    }

    padEl.addEventListener("pointerdown", handlePadPress);

    modeSwitch.querySelectorAll(".filter-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.mode;
        modeSwitch.querySelectorAll(".filter-chip").forEach((b) => b.classList.toggle("active", b === btn));
        onScore(0);
        resetState();
      });
    });

    resetState();

    return {
      restart() {
        onScore(0);
        resetState();
      },
      destroy() {
        clearTimeout(waitTimer);
        clearInterval(cpsInterval);
        padEl.removeEventListener("pointerdown", handlePadPress);
      }
    };
  }
});
