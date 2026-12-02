// Araç & Oyun 12: CPS (Tıklama Hızı) Testi
(window.BoyzxinGames = window.BoyzxinGames || []).push({
  id: "cps-test",
  title: "CPS (Tıklama Hızı) Testi",
  category: "Refleks",
  icon: "🖱️",
  bannerGradient: "linear-gradient(135deg, rgba(168,85,247,0.35), rgba(244,63,94,0.3))",
  shortDesc: "Saniyede kaç kez tıklayabilirsin? 1, 5 veya 10 saniyelik modlarda CPS hızını test et!",
  controls: "Fare Sol Tık veya Dokunmatik Ekran ile seri tıklayın",
  featured: false,

  mount(stageEl, { onScore, onGameOver }) {
    stageEl.innerHTML = "";

    const wrap = document.createElement("div");
    wrap.className = "dom-game-wrap";
    wrap.style.maxWidth = "600px";

    const durationBar = document.createElement("div");
    durationBar.className = "touch-controls";
    durationBar.style.marginTop = "0";
    durationBar.innerHTML = `
      <button type="button" class="filter-chip" data-sec="1">1 Saniye</button>
      <button type="button" class="filter-chip active" data-sec="5">5 Saniye</button>
      <button type="button" class="filter-chip" data-sec="10">10 Saniye</button>
    `;

    const statsRow = document.createElement("div");
    statsRow.style.cssText = `
      width: 100%;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    `;
    statsRow.innerHTML = `
      <div class="mini-metric-box">
        <span class="mini-metric-lbl">KALAN SÜRE</span>
        <strong class="mini-metric-val" id="cpsTime">5.0 sn</strong>
      </div>
      <div class="mini-metric-box">
        <span class="mini-metric-lbl">TOPLAM TIK</span>
        <strong class="mini-metric-val" id="cpsCount">0</strong>
      </div>
      <div class="mini-metric-box">
        <span class="mini-metric-lbl">HIZ (CPS)</span>
        <strong class="mini-metric-val" id="cpsRate">0.00</strong>
      </div>
    `;

    const padEl = document.createElement("button");
    padEl.type = "button";
    padEl.style.cssText = `
      position: relative;
      overflow: hidden;
      width: 100%;
      min-height: 245px;
      padding: 28px;
      border-radius: 22px;
      border: 2px solid rgba(168, 85, 247, 0.45);
      background: #121833;
      color: #f8fafc;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      text-align: center;
      user-select: none;
      touch-action: manipulation;
    `;

    const mainText = document.createElement("div");
    mainText.style.cssText = "font-family:'Plus Jakarta Sans',sans-serif;font-size:2rem;font-weight:800;pointer-events:none;";

    const subText = document.createElement("div");
    subText.style.cssText = "font-size:0.95rem;color:#cbd5e1;pointer-events:none;";

    padEl.appendChild(mainText);
    padEl.appendChild(subText);

    wrap.appendChild(durationBar);
    wrap.appendChild(statsRow);
    wrap.appendChild(padEl);
    stageEl.appendChild(wrap);

    const timeEl = statsRow.querySelector("#cpsTime");
    const countEl = statsRow.querySelector("#cpsCount");
    const rateEl = statsRow.querySelector("#cpsRate");

    let durationSec = 5;
    let state = "idle"; // idle | running | cooldown | finished
    let clicks = 0;
    let startTime = 0;
    let timerId = null;
    let cooldownTimer = null;

    function getCpsRank(cps) {
      if (cps >= 11) return "🚀 Siber Fırtına";
      if (cps >= 8.5) return "⚡ E-Sporcu";
      if (cps >= 6.5) return "🔥 Hızlı Parmak";
      if (cps >= 4.5) return "👍 Dengeli Hız";
      return "🐢 Isınma Turu";
    }

    function spawnRipple(e) {
      const rect = padEl.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const dot = document.createElement("span");
      dot.style.cssText = `
        position: absolute;
        left: ${x}px;
        top: ${y}px;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: rgba(0, 240, 255, 0.45);
        transform: translate(-50%, -50%) scale(1);
        pointer-events: none;
        transition: transform 0.42s ease-out, opacity 0.42s ease-out;
      `;
      padEl.appendChild(dot);
      requestAnimationFrame(() => {
        dot.style.transform = "translate(-50%, -50%) scale(9)";
        dot.style.opacity = "0";
      });
      setTimeout(() => dot.remove(), 440);
    }

    function finishTest() {
      clearInterval(timerId);
      state = "cooldown";
      const cps = clicks / durationSec;
      timeEl.textContent = "0.0 sn";
      rateEl.textContent = cps.toFixed(2);

      // Standart 5 sn eşdeğer puanı veya doğrudan tıklama rekoru
      const finalScore = Math.max(clicks, Math.round(cps * 5));
      onScore(finalScore);
      onGameOver(finalScore);

      padEl.style.background = "#10233f";
      padEl.style.borderColor = "#10b981";
      mainText.textContent = `${cps.toFixed(2)} CPS! (${clicks} Tık)`;
      subText.textContent = `Rütbe: ${getCpsRank(cps)} • Kısa bekleme...`;

      cooldownTimer = setTimeout(() => {
        state = "finished";
        subText.textContent = `Rütbe: ${getCpsRank(cps)} • Tekrar denemek için tıklayın!`;
      }, 850);
    }

    function handlePadDown(e) {
      e.preventDefault();
      if (state === "cooldown") return;

      if (state === "finished") {
        resetState();
        return;
      }

      spawnRipple(e);

      if (state === "idle") {
        state = "running";
        clicks = 1;
        startTime = performance.now();
        padEl.style.background = "#231248";
        padEl.style.borderColor = "#00f0ff";

        timerId = setInterval(() => {
          const elapsed = (performance.now() - startTime) / 1000;
          const left = Math.max(0, durationSec - elapsed);
          const liveCps = elapsed > 0.08 ? clicks / elapsed : clicks;
          timeEl.textContent = `${left.toFixed(1)} sn`;
          rateEl.textContent = liveCps.toFixed(2);

          if (left <= 0) {
            finishTest();
          }
        }, 50);
      } else if (state === "running") {
        clicks++;
      }

      countEl.textContent = String(clicks);
      mainText.textContent = `${clicks} TIK!`;
      subText.textContent = "Hız kesmeden tıklamaya devam edin!";
      onScore(clicks);
    }

    function resetState() {
      clearInterval(timerId);
      clearTimeout(cooldownTimer);
      state = "idle";
      clicks = 0;
      timeEl.textContent = `${durationSec.toFixed(1)} sn`;
      countEl.textContent = "0";
      rateEl.textContent = "0.00";
      padEl.style.background = "#121833";
      padEl.style.borderColor = "rgba(168, 85, 247, 0.45)";
      mainText.textContent = "Tıklamaya Başla!";
      subText.textContent = `İlk tıklamanızla ${durationSec} saniyelik sayaç başlar.`;
    }

    durationBar.querySelectorAll(".filter-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        durationSec = parseInt(btn.dataset.sec, 10) || 5;
        durationBar.querySelectorAll(".filter-chip").forEach((b) => b.classList.toggle("active", b === btn));
        onScore(0);
        resetState();
      });
    });

    padEl.addEventListener("pointerdown", handlePadDown);
    resetState();

    return {
      restart() {
        onScore(0);
        resetState();
      },
      destroy() {
        clearInterval(timerId);
        clearTimeout(cooldownTimer);
        padEl.removeEventListener("pointerdown", handlePadDown);
      }
    };
  }
});
