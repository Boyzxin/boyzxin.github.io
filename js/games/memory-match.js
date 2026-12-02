// Oyun 7: Hafıza Kartları (Memory Match)
(window.BoyzxinGames = window.BoyzxinGames || []).push({
  id: "memory-match",
  title: "Hafıza Kartları",
  category: "Bulmaca",
  icon: "🃏",
  bannerGradient: "linear-gradient(135deg, rgba(168,85,247,0.32), rgba(6,182,212,0.28))",
  shortDesc: "Kartların yerini aklında tut, en az hamleyle tüm neon sembol çiftlerini eşleştir!",
  controls: "Fare Sol Tık veya Dokunmatik Ekran ile kartları çevirin",
  featured: false,

  mount(stageEl, { onScore, onGameOver }) {
    stageEl.innerHTML = "";

    const wrap = document.createElement("div");
    wrap.className = "dom-game-wrap";

    const statusEl = document.createElement("div");
    statusEl.className = "game-status-banner";

    const gridEl = document.createElement("div");
    gridEl.style.cssText = `
      width: min(370px, 90vw);
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
    `;

    wrap.appendChild(statusEl);
    wrap.appendChild(gridEl);
    stageEl.appendChild(wrap);

    const SYMBOLS = ["🚀", "⚡", "💎", "🔥", "👾", "🛡️", "🎯", "🏆"];
    let deck = [];
    let opened = [];
    let matchedCount = 0;
    let moves = 0;
    let combo = 0;
    let score = 0;
    let locked = false;
    let flipTimer = null;

    function shuffle(arr) {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    function updateStatus(extra = "") {
      statusEl.textContent = extra || `Hamle: ${moves}  •  Eşleşen: ${matchedCount}/8  •  Seri: x${combo}`;
    }

    function renderCardStyle(btn, card) {
      if (card.matched) {
        btn.textContent = card.symbol;
        btn.style.background = "rgba(16, 185, 129, 0.22)";
        btn.style.borderColor = "#10b981";
        btn.style.boxShadow = "0 0 16px rgba(16,185,129,0.25)";
      } else if (card.open) {
        btn.textContent = card.symbol;
        btn.style.background = "rgba(0, 240, 255, 0.18)";
        btn.style.borderColor = "#00f0ff";
        btn.style.boxShadow = "0 0 16px rgba(0,240,255,0.25)";
      } else {
        btn.textContent = "?";
        btn.style.background = "#111933";
        btn.style.borderColor = "rgba(255,255,255,0.12)";
        btn.style.boxShadow = "none";
      }
    }

    function onCardClick(index, btn) {
      if (locked) return;
      const card = deck[index];
      if (card.open || card.matched) return;

      card.open = true;
      renderCardStyle(btn, card);
      opened.push({ index, btn, card });

      if (opened.length === 2) {
        moves++;
        const [first, second] = opened;

        if (first.card.symbol === second.card.symbol) {
          first.card.matched = true;
          second.card.matched = true;
          renderCardStyle(first.btn, first.card);
          renderCardStyle(second.btn, second.card);
          opened = [];
          matchedCount++;
          combo++;
          score += 60 + combo * 25;
          onScore(score);

          if (matchedCount === SYMBOLS.length) {
            const efficiencyBonus = Math.max(20, (26 - moves) * 15);
            score += efficiencyBonus;
            onScore(score);
            updateStatus(`🏆 Tüm çiftler bulundu! Bonus +${efficiencyBonus} • Skor: ${score}`);
            onGameOver(score);
          } else {
            updateStatus();
          }
        } else {
          combo = 0;
          score = Math.max(0, score - 5);
          onScore(score);
          updateStatus();
          locked = true;
          flipTimer = setTimeout(() => {
            first.card.open = false;
            second.card.open = false;
            renderCardStyle(first.btn, first.card);
            renderCardStyle(second.btn, second.card);
            opened = [];
            locked = false;
          }, 680);
        }
      }
    }

    function resetState() {
      clearTimeout(flipTimer);
      deck = shuffle([...SYMBOLS, ...SYMBOLS]).map((symbol) => ({
        symbol,
        open: false,
        matched: false
      }));
      opened = [];
      matchedCount = 0;
      moves = 0;
      combo = 0;
      score = 0;
      locked = false;
      onScore(0);
      updateStatus();

      gridEl.innerHTML = "";
      deck.forEach((card, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.style.cssText = `
          aspect-ratio: 1;
          border-radius: 14px;
          border: 1px solid rgba(255,255,255,0.12);
          color: #f8fafc;
          font-size: 1.75rem;
          font-weight: 800;
          cursor: pointer;
          transition: all 0.18s ease;
        `;
        renderCardStyle(btn, card);
        btn.addEventListener("click", () => onCardClick(idx, btn));
        gridEl.appendChild(btn);
      });
    }

    resetState();

    return {
      restart() {
        resetState();
      },
      destroy() {
        clearTimeout(flipTimer);
      }
    };
  }
});
