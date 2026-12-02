// Oyun 9: Refleks Kareleri (3x3 Neon Hız Izgarası)
(window.BoyzxinGames = window.BoyzxinGames || []).push({
  id: "reflex-click",
  title: "Refleks Kareleri (Hızlı Yakala)",
  category: "Refleks",
  icon: "⚡",
  bannerGradient: "linear-gradient(135deg, rgba(245,158,11,0.3), rgba(0,240,255,0.28))",
  shortDesc: "25 saniye boyunca 3x3 ızgarada parlayan mavi kareleri yakala, kırmızı tuzak karelere dokunma!",
  controls: "Fare Sol Tık veya Dokunmatik Ekran ile parlayan mavi karelere basın",
  featured: false,

  mount(stageEl, { onScore, onGameOver }) {
    stageEl.innerHTML = "";

    const wrap = document.createElement("div");
    wrap.className = "dom-game-wrap";

    const statusEl = document.createElement("div");
    statusEl.className = "game-status-banner";

    const gridEl = document.createElement("div");
    gridEl.style.cssText = `
      width: min(330px, 86vw);
      aspect-ratio: 1;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      padding: 14px;
      border-radius: 20px;
      background: #0b1122;
      border: 1px solid rgba(0, 240, 255, 0.25);
    `;

    wrap.appendChild(statusEl);
    wrap.appendChild(gridEl);
    stageEl.appendChild(wrap);

    const cells = [];
    for (let i = 0; i < 9; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.style.cssText = `
        border-radius: 14px;
        border: 1px solid rgba(255,255,255,0.1);
        background: #131c36;
        font-size: 1.8rem;
        cursor: pointer;
        transition: all 0.1s ease;
      `;
      gridEl.appendChild(btn);
      cells.push(btn);
    }

    let activeIdx = -1;
    let trapIdx = -1;
    let score = 0;
    let timeLeft = 25;
    let running = false;
    let tickTimer = null;
    let shiftTimer = null;

    function paintCells() {
      cells.forEach((btn, idx) => {
        if (idx === activeIdx) {
          btn.style.background = "linear-gradient(135deg, #06b6d4, #6366f1)";
          btn.style.borderColor = "#00f0ff";
          btn.style.boxShadow = "0 0 20px rgba(0,240,255,0.45)";
          btn.textContent = "⚡";
        } else if (idx === trapIdx) {
          btn.style.background = "rgba(244, 63, 94, 0.28)";
          btn.style.borderColor = "#f43f5e";
          btn.style.boxShadow = "0 0 14px rgba(244,63,94,0.3)";
          btn.textContent = "💣";
        } else {
          btn.style.background = "#131c36";
          btn.style.borderColor = "rgba(255,255,255,0.1)";
          btn.style.boxShadow = "none";
          btn.textContent = "";
        }
      });
    }

    function nextTargets() {
      if (!running) return;
      let next = Math.floor(Math.random() * 9);
      while (next === activeIdx) next = Math.floor(Math.random() * 9);
      activeIdx = next;

      if (Math.random() < 0.42) {
        let t = Math.floor(Math.random() * 9);
        while (t === activeIdx) t = Math.floor(Math.random() * 9);
        trapIdx = t;
      } else {
        trapIdx = -1;
      }
      paintCells();

      clearTimeout(shiftTimer);
      shiftTimer = setTimeout(nextTargets, Math.max(520, 980 - score * 2));
    }

    function startGame() {
      clearInterval(tickTimer);
      clearTimeout(shiftTimer);
      score = 0;
      timeLeft = 25;
      running = true;
      onScore(0);
      statusEl.textContent = `Süre: ${timeLeft} sn • Parlayan ⚡ kareleri yakalayın!`;
      nextTargets();

      tickTimer = setInterval(() => {
        timeLeft--;
        if (timeLeft <= 0) {
          timeLeft = 0;
          running = false;
          activeIdx = -1;
          trapIdx = -1;
          paintCells();
          clearInterval(tickTimer);
          clearTimeout(shiftTimer);
          statusEl.textContent = `Süre Doldu! Skor: ${score} • Tekrar başlamak için bir kareye dokunun`;
          onGameOver(score);
        } else {
          statusEl.textContent = `Süre: ${timeLeft} sn • Skor: ${score}`;
        }
      }, 1000);
    }

    cells.forEach((btn, idx) => {
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (!running) {
          startGame();
          return;
        }
        if (idx === activeIdx) {
          score += 15;
          onScore(score);
          nextTargets();
        } else if (idx === trapIdx) {
          score = Math.max(0, score - 20);
          onScore(score);
          nextTargets();
        } else {
          score = Math.max(0, score - 5);
          onScore(score);
        }
        statusEl.textContent = `Süre: ${timeLeft} sn • Skor: ${score}`;
      });
    });

    startGame();

    return {
      restart() {
        startGame();
      },
      destroy() {
        clearInterval(tickTimer);
        clearTimeout(shiftTimer);
      }
    };
  }
});
