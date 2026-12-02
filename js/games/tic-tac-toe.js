// Oyun 8: XOX (Tic-Tac-Toe - Yapay Zekaya Karşı)
(window.BoyzxinGames = window.BoyzxinGames || []).push({
  id: "tic-tac-toe",
  title: "XOX (Yapay Zekaya Karşı)",
  category: "Bulmaca",
  icon: "❌",
  bannerGradient: "linear-gradient(135deg, rgba(0,240,255,0.28), rgba(244,63,94,0.3))",
  shortDesc: "Taktiksel yapay zekaya karşı XOX mücadelesine gir, galibiyet serisi yakalayarak puan topla!",
  controls: "Karelere tıklayarak veya dokunarak X yerleştirin",
  featured: false,

  mount(stageEl, { onScore, onGameOver }) {
    stageEl.innerHTML = "";

    const wrap = document.createElement("div");
    wrap.className = "dom-game-wrap";

    const modeBar = document.createElement("div");
    modeBar.className = "touch-controls";
    modeBar.style.marginTop = "0";
    modeBar.innerHTML = `
      <button type="button" class="filter-chip active" data-diff="normal">Zorluk: Normal</button>
      <button type="button" class="filter-chip" data-diff="hard">Zorluk: Usta YZ</button>
    `;

    const statusEl = document.createElement("div");
    statusEl.className = "game-status-banner";

    const boardEl = document.createElement("div");
    boardEl.style.cssText = `
      display: grid;
      grid-template-columns: repeat(3, min(96px, 25vw));
      gap: 12px;
      padding: 14px;
      border-radius: 18px;
      background: #0b1122;
      border: 1px solid rgba(0,240,255,0.25);
    `;

    const nextRoundBtn = document.createElement("button");
    nextRoundBtn.type = "button";
    nextRoundBtn.className = "btn btn-sm btn-neon";
    nextRoundBtn.textContent = "Sonraki Tur →";
    nextRoundBtn.hidden = true;

    wrap.appendChild(modeBar);
    wrap.appendChild(statusEl);
    wrap.appendChild(boardEl);
    wrap.appendChild(nextRoundBtn);
    stageEl.appendChild(wrap);

    const WIN_LINES = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];

    let board = Array(9).fill(null);
    let difficulty = "normal";
    let roundOver = false;
    let aiThinking = false;
    let aiTimer = null;
    let score = 0;
    let streak = 0;

    function getWinner(b) {
      for (const [a, c, d] of WIN_LINES) {
        if (b[a] && b[a] === b[c] && b[a] === b[d]) {
          return { winner: b[a], line: [a, c, d] };
        }
      }
      if (b.every(Boolean)) return { winner: "DRAW", line: [] };
      return null;
    }

    function minimax(b, isMax) {
      const res = getWinner(b);
      if (res) {
        if (res.winner === "O") return 10;
        if (res.winner === "X") return -10;
        return 0;
      }
      if (isMax) {
        let best = -Infinity;
        for (let i = 0; i < 9; i++) {
          if (!b[i]) {
            b[i] = "O";
            best = Math.max(best, minimax(b, false));
            b[i] = null;
          }
        }
        return best;
      } else {
        let best = Infinity;
        for (let i = 0; i < 9; i++) {
          if (!b[i]) {
            b[i] = "X";
            best = Math.min(best, minimax(b, true));
            b[i] = null;
          }
        }
        return best;
      }
    }

    function chooseAiMove() {
      const empties = board.map((v, i) => (v ? -1 : i)).filter((i) => i !== -1);
      if (!empties.length) return -1;

      // Normal modda %42 rastgele taktik hamle, %58 optimal hamle
      if (difficulty === "normal" && Math.random() < 0.42) {
        // Önce anında kazanma şansı varsa değerlendir
        for (const idx of empties) {
          board[idx] = "O";
          if (getWinner(board)?.winner === "O") {
            board[idx] = null;
            return idx;
          }
          board[idx] = null;
        }
        return empties[Math.floor(Math.random() * empties.length)];
      }

      let bestScore = -Infinity;
      let move = empties[0];
      for (const idx of empties) {
        board[idx] = "O";
        const val = minimax(board, false);
        board[idx] = null;
        if (val > bestScore) {
          bestScore = val;
          move = idx;
        }
      }
      return move;
    }

    function renderBoard(winLine = []) {
      boardEl.innerHTML = "";
      board.forEach((val, idx) => {
        const cell = document.createElement("button");
        cell.type = "button";
        const isWin = winLine.includes(idx);
        cell.style.cssText = `
          height: min(96px, 25vw);
          border-radius: 14px;
          border: 1px solid ${isWin ? "#10b981" : "rgba(255,255,255,0.12)"};
          background: ${isWin ? "rgba(16,185,129,0.22)" : "#131c36"};
          color: ${val === "X" ? "#00f0ff" : "#f43f5e"};
          font-family: 'JetBrains Mono', monospace;
          font-size: 2.2rem;
          font-weight: 800;
          cursor: ${val || roundOver ? "default" : "pointer"};
          transition: all 0.15s ease;
        `;
        cell.textContent = val || "";
        cell.addEventListener("click", () => handlePlayerMove(idx));
        boardEl.appendChild(cell);
      });
    }

    function finishRound(result) {
      roundOver = true;
      nextRoundBtn.hidden = false;
      renderBoard(result.line);

      if (result.winner === "X") {
        streak++;
        const pts = (difficulty === "hard" ? 150 : 100) + streak * 20;
        score += pts;
        onScore(score);
        statusEl.textContent = `🎉 Kazandınız! (+${pts} Puan • Seri: ${streak})`;
      } else if (result.winner === "DRAW") {
        const pts = difficulty === "hard" ? 45 : 25;
        score += pts;
        onScore(score);
        statusEl.textContent = `🤝 Berabere! (+${pts} Puan)`;
      } else {
        streak = 0;
        statusEl.textContent = "🤖 Yapay Zeka kazandı! Yeni turda rövanşı alın.";
        onGameOver(score);
      }
    }

    function handlePlayerMove(idx) {
      if (roundOver || aiThinking || board[idx]) return;
      board[idx] = "X";
      const res = getWinner(board);
      if (res) {
        finishRound(res);
        return;
      }

      aiThinking = true;
      statusEl.textContent = "Yapay Zeka hamlesini düşünüyor...";
      renderBoard();

      aiTimer = setTimeout(() => {
        const aiIdx = chooseAiMove();
        if (aiIdx !== -1) board[aiIdx] = "O";
        aiThinking = false;
        const afterAi = getWinner(board);
        if (afterAi) {
          finishRound(afterAi);
        } else {
          statusEl.textContent = `Sıra sizde (X) • Seri: ${streak}`;
          renderBoard();
        }
      }, 280);
    }

    function startNewRound(resetAllScore = false) {
      clearTimeout(aiTimer);
      board = Array(9).fill(null);
      roundOver = false;
      aiThinking = false;
      nextRoundBtn.hidden = true;
      if (resetAllScore) {
        score = 0;
        streak = 0;
        onScore(0);
      }
      statusEl.textContent = `Sıra sizde (X) • Seri: ${streak}`;
      renderBoard();
    }

    nextRoundBtn.addEventListener("click", () => startNewRound(false));

    modeBar.querySelectorAll(".filter-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        difficulty = btn.dataset.diff;
        modeBar.querySelectorAll(".filter-chip").forEach((b) => b.classList.toggle("active", b === btn));
        startNewRound(false);
      });
    });

    startNewRound(true);

    return {
      restart() {
        startNewRound(true);
      },
      destroy() {
        clearTimeout(aiTimer);
      }
    };
  }
});
