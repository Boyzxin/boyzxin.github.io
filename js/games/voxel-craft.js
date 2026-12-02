// Oyun: 3D Minecraft Dünyası (Three.js — Yavaş Gündüz/Gece, Q Eşya Atma, Yatak/Kapı/Meşale/Sandık/Fırın, Zombi AABB & Can/Açlık)
(window.BoyzxinGames = window.BoyzxinGames || []).push({
  id: "voxel-craft",
  title: "3D Minecraft Dünyası (VoxelCraft)",
  category: "Aksiyon",
  icon: "⛏️",
  preventEscClose: true,
  bannerGradient: "linear-gradient(135deg, rgba(34,197,94,0.38), rgba(37,99,235,0.36))",
  shortDesc: "Gerçek Minecraft deneyimi! Ağaç kes, Kılıç/Kazma/Yatak/Kapı/Meşale/Sandık üret, zombilerle savaş, uyu ve dünyanı PC'ye kaydet!",
  controls: "WASD: Yürü • Shift: Koş • Space: Zıpla • Sol Tık: Kır / Saldır • Sağ Tık: Koy / Kapı-Yatak-Sandık Aç / Ye • E: Envanter • Q: Eşya At • 1-9: Hotbar",
  featured: true,

  mount(stageEl, { onScore, onGameOver }) {
    stageEl.innerHTML = "";

    const THREE = window.THREE;
    const VData = window.BoyzxinVoxelData;
    const VEntities = window.BoyzxinVoxelEntities;
    if (!THREE || !VData || !VEntities) {
      stageEl.innerHTML = `<div style="padding:36px;text-align:center;">3D Minecraft modülleri yüklenemedi. Lütfen sayfayı yenileyin.</div>`;
      return { restart() {}, destroy() {} };
    }

    const {
      ITEM,
      ITEMS_META,
      RECIPES,
      isStackableItem,
      seededRng,
      createPerlin2D,
      createTexturesAndIcons,
      buildViewmodelMesh,
      matchCraftingGrid,
      playMcSound
    } = VData;

    const LS_SAVE = "boyzxin_mc_three_v4";

    // 64 x 32 x 64 Dünya (4x4 = 16 Chunk)
    const WX = 64;
    const WY = 32;
    const WZ = 64;
    const CHUNK_SIZE = 16;
    const CX_COUNT = WX / CHUNK_SIZE;
    const CZ_COUNT = WZ / CHUNK_SIZE;
    const WATER_LEVEL = 8;

    // Gerçekçi Gündüz/Gece Süresi: 10 dk Gündüz (600 sn) + 6 dk Gece (360 sn) = 960 saniye!
    const FULL_DAY_SECONDS = 960;

    const DIFFICULTIES = {
      survival_normal: {
        id: "survival_normal",
        label: "⚔️ Hayatta Kalma (Normal)",
        desc: "Gerçek Minecraft! Gece zombiler doğar, yatağında uyu, kılıç ve meşale üret.",
        creative: false,
        breakMult: 1.0,
        maxZombies: 5,
        zombieDmg: 3,
        zombieSpeed: 2.8,
        zombieHp: 14
      },
      survival_easy: {
        id: "survival_easy",
        label: "🌱 Kolay Başlangıç",
        desc: "Başlangıçta odun, meşale, yün ve yiyecek verir; zombiler daha yavaş ve azdır.",
        creative: false,
        breakMult: 1.35,
        maxZombies: 3,
        zombieDmg: 2,
        zombieSpeed: 2.2,
        zombieHp: 11
      },
      survival_hard: {
        id: "survival_hard",
        label: "💀 Zor (Hardcore)",
        desc: "Sıfır başlangıç eşyası, sert kayalar, geceleri güçlü ve hızlı zombi sürüleri!",
        creative: false,
        breakMult: 0.85,
        maxZombies: 8,
        zombieDmg: 5,
        zombieSpeed: 3.4,
        zombieHp: 18
      },
      creative: {
        id: "creative",
        label: "🕊️ Yaratıcı Mod (Sınırsız)",
        desc: "Ölümsüzlük, sınırsız blok/eşya, zombi yok, çift Space ile uçuş açık.",
        creative: true,
        breakMult: 8.0,
        maxZombies: 0,
        zombieDmg: 0,
        zombieSpeed: 0,
        zombieHp: 10
      }
    };

    // ==================== DOM & STİL KURULUMU ====================
    const root = document.createElement("div");
    root.className = "mc-root";
    root.innerHTML = `
      <style>
        .mc-root {
          position: relative;
          width: min(960px, 100%);
          height: min(560px, 72vh);
          min-height: 440px;
          border-radius: 14px;
          overflow: hidden;
          border: 2px solid rgba(255,255,255,0.16);
          background: #69a7ff;
          user-select: none;
          font-family: 'Inter', system-ui, sans-serif;
        }
        .mc-canvas-wrap { width: 100%; height: 100%; }
        .mc-canvas-wrap canvas {
          width: 100% !important; height: 100% !important;
          display: block; max-height: none !important;
          border: none !important; border-radius: 0 !important;
        }
        .mc-hurt-flash {
          position: absolute; inset: 0;
          background: radial-gradient(circle, transparent 45%, rgba(220, 38, 38, 0.52) 100%);
          opacity: 0; pointer-events: none; transition: opacity 0.16s ease; z-index: 4;
        }
        .mc-topbar {
          position: absolute; top: 8px; left: 10px; right: 10px;
          display: flex; justify-content: space-between; align-items: center;
          gap: 8px; flex-wrap: wrap; z-index: 6; pointer-events: none;
        }
        .mc-pill {
          padding: 5px 11px; border-radius: 8px;
          background: rgba(12, 16, 26, 0.76);
          border: 1px solid rgba(255,255,255,0.18);
          color: #f8fafc; font-size: 0.75rem; font-weight: 700;
          display: inline-flex; align-items: center; gap: 8px;
        }
        .mc-top-btns { display: flex; gap: 6px; flex-wrap: wrap; pointer-events: auto; }
        .mc-btn {
          padding: 5px 10px; border-radius: 7px;
          border: 1px solid rgba(255,255,255,0.24);
          background: rgba(15, 20, 34, 0.86);
          color: #f8fafc; font-size: 0.74rem; font-weight: 700;
          cursor: pointer; transition: background 0.14s ease, border-color 0.14s ease;
        }
        .mc-btn:hover { background: rgba(34, 197, 94, 0.28); border-color: #4ade80; }
        .mc-btn-green { background: rgba(21, 128, 61, 0.94); border-color: #4ade80; color: #fff; }
        .mc-btn-amber { background: rgba(180, 83, 9, 0.92); border-color: #fbbf24; color: #fff; }

        .mc-crosshair {
          position: absolute; left: 50%; top: 50%;
          transform: translate(-50%, -50%);
          width: 18px; height: 18px; pointer-events: none; z-index: 5;
        }
        .mc-crosshair::before, .mc-crosshair::after {
          content: ""; position: absolute;
          background: rgba(255,255,255,0.92);
          box-shadow: 0 0 2px rgba(0,0,0,0.95);
        }
        .mc-crosshair::before { left: 8px; top: 1px; width: 2px; height: 16px; }
        .mc-crosshair::after { left: 1px; top: 8px; width: 16px; height: 2px; }

        .mc-break-bar {
          position: absolute; left: 50%; top: calc(50% + 17px);
          transform: translateX(-50%);
          width: 54px; height: 6px; border-radius: 4px;
          background: rgba(0,0,0,0.68); border: 1px solid rgba(255,255,255,0.35);
          overflow: hidden; display: none; pointer-events: none; z-index: 5;
        }
        .mc-break-fill { height: 100%; width: 0%; background: #4ade80; }

        .mc-toast {
          position: absolute; top: 46px; left: 50%;
          transform: translateX(-50%);
          padding: 6px 15px; border-radius: 8px;
          background: rgba(15, 23, 42, 0.92); border: 1px solid #4ade80;
          color: #bbf7d0; font-size: 0.79rem; font-weight: 700;
          opacity: 0; transition: opacity 0.22s ease;
          pointer-events: none; z-index: 9; white-space: nowrap;
        }

        /* Hotbar Üstü Can (Kalpler) + Açlık (Butlar) + Eşya Etiketi */
        .mc-bottom-hud {
          position: absolute; bottom: 8px; left: 50%;
          transform: translateX(-50%);
          display: flex; flex-direction: column; align-items: center;
          gap: 4px; z-index: 6; pointer-events: none;
        }
        .mc-item-label {
          padding: 2px 11px; border-radius: 6px;
          background: rgba(0,0,0,0.62); color: #f8fafc;
          font-size: 0.76rem; font-weight: 700; white-space: nowrap;
        }
        .mc-vitals-bar {
          width: 100%;
          display: flex; justify-content: space-between; align-items: center;
          gap: 12px; padding: 2px 4px;
          text-shadow: 1px 1px 2px #000;
          font-size: 0.86rem; letter-spacing: 1px;
        }
        .mc-hearts, .mc-hunger {
          display: flex; gap: 1px;
          background: rgba(10, 14, 22, 0.55);
          padding: 2px 6px; border-radius: 6px;
        }
        .mc-hotbar {
          display: flex; gap: 4px; padding: 5px;
          background: rgba(20, 22, 28, 0.9);
          border: 2px solid #52525b; border-radius: 8px;
          pointer-events: auto;
        }
        .mc-slot {
          width: 44px; height: 44px;
          background: #27272a; border: 2px solid #3f3f46;
          border-radius: 5px; position: relative;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; padding: 0;
        }
        .mc-slot:hover { border-color: #a1a1aa; }
        .mc-slot.selected {
          border-color: #f8fafc;
          box-shadow: 0 0 0 2px #22c55e, inset 0 0 8px rgba(255,255,255,0.22);
          transform: translateY(-2px);
        }
        .mc-slot img { width: 30px; height: 30px; image-rendering: pixelated; pointer-events: none; }
        .mc-slot-key {
          position: absolute; top: 2px; left: 3px;
          font-size: 0.58rem; color: #a1a1aa; font-family: monospace; line-height: 1;
        }
        .mc-slot-cnt {
          position: absolute; bottom: 2px; right: 3px;
          font-size: 0.68rem; font-weight: 800; color: #fff;
          text-shadow: 1px 1px 0 #000; font-family: monospace; line-height: 1;
        }

        /* Envanter, Craft, Sandık ve Fırın Modalları */
        .mc-overlay {
          position: absolute; inset: 0;
          background: rgba(6, 9, 16, 0.8); backdrop-filter: blur(4px);
          display: none; align-items: center; justify-content: center;
          padding: 12px; z-index: 15;
        }
        .mc-overlay.open { display: flex; }
        .mc-window {
          width: min(800px, 98%); max-height: 94%; overflow-y: auto;
          background: #1f2430; border: 2px solid #525b70;
          border-radius: 12px; padding: 15px; color: #f1f5f9;
          box-shadow: 0 24px 60px rgba(0,0,0,0.85);
        }
        .mc-inv-layout { display: grid; grid-template-columns: 1.25fr 0.95fr; gap: 14px; }
        .mc-craft-area {
          display: flex; align-items: center; justify-content: center;
          gap: 14px; padding: 12px; background: #151922;
          border-radius: 10px; border: 1px solid #333b4d; margin-bottom: 10px;
        }
        .mc-craft-grid { display: grid; gap: 5px; }
        .mc-grid-9 {
          display: grid; grid-template-columns: repeat(9, 40px);
          gap: 4px; justify-content: center;
        }
        .mc-grid-9 .mc-slot { width: 40px; height: 40px; }
        .mc-craft-grid .mc-slot { width: 42px; height: 42px; }

        .mc-recipe-book {
          background: #151922; border: 1px solid #333b4d;
          border-radius: 10px; padding: 10px;
          display: flex; flex-direction: column; gap: 6px;
          max-height: 360px; overflow-y: auto;
        }
        .mc-recipe-item {
          display: flex; align-items: center; justify-content: space-between;
          gap: 8px; padding: 6px 8px; border-radius: 8px;
          background: #1e2432; border: 1px solid #2e374a;
        }
        .mc-recipe-item img { width: 26px; height: 26px; image-rendering: pixelated; flex-shrink: 0; }

        .mc-cursor-item {
          position: fixed; width: 34px; height: 34px;
          pointer-events: none; z-index: 999; display: none;
          transform: translate(-50%, -50%);
        }
        .mc-cursor-item img { width: 32px; height: 32px; image-rendering: pixelated; }
        .mc-cursor-item span {
          position: absolute; bottom: -2px; right: -2px;
          font-size: 0.72rem; font-weight: 800; color: #fff;
          text-shadow: 1px 1px 0 #000; font-family: monospace;
        }
        @media (max-width: 760px) {
          .mc-inv-layout { grid-template-columns: 1fr; }
          .mc-grid-9 { grid-template-columns: repeat(9, 32px); }
          .mc-grid-9 .mc-slot, .mc-hotbar .mc-slot { width: 34px; height: 34px; }
          .mc-slot img { width: 22px; height: 22px; }
        }
      </style>

      <div class="mc-canvas-wrap" id="mcCanvasWrap"></div>
      <div class="mc-hurt-flash" id="mcHurtFlash"></div>

      <div class="mc-topbar">
        <div class="mc-pill" id="mcStatusPill">☀️ Gündüz • ⚔️ Hayatta Kalma</div>
        <div class="mc-top-btns">
          <button type="button" class="mc-btn" id="mcOpenInvBtn">🎒 Envanter / Craft (E)</button>
          <button type="button" class="mc-btn" id="mcDropBtn" title="Seçili Eşyayı Yere At (Q)">📤 Eşya At (Q)</button>
          <button type="button" class="mc-btn" id="mcQuickSaveBtn">💾 Kaydet</button>
          <button type="button" class="mc-btn mc-btn-green" id="mcExportPcBtn">📥 PC'ye Kaydet</button>
          <button type="button" class="mc-btn" id="mcOpenMenuBtn">⚙️ Menü (ESC)</button>
          <input type="file" id="mcImportInput" accept=".json,.boyzworld" hidden />
        </div>
      </div>

      <div class="mc-crosshair"></div>
      <div class="mc-break-bar" id="mcBreakBar"><div class="mc-break-fill" id="mcBreakFill"></div></div>
      <div class="mc-toast" id="mcToast"></div>

      <div class="mc-bottom-hud">
        <div class="mc-item-label" id="mcItemLabel">Boş El</div>
        <div class="mc-vitals-bar" id="mcVitalsBar">
          <div class="mc-hearts" id="mcHeartsRow" title="Can (Kalpler)"></div>
          <div class="mc-hunger" id="mcHungerRow" title="Açlık (Et yiyerek doldurun)"></div>
        </div>
        <div class="mc-hotbar" id="mcHotbar"></div>
      </div>

      <!-- ENVANTER / CRAFT / SANDIK / FIRIN MODALI -->
      <div class="mc-overlay" id="mcCraftOverlay">
        <div class="mc-window" id="mcCraftWindow">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
            <h3 id="mcCraftTitle" style="font-size:1.03rem;font-weight:800;">🎒 Envanter &amp; 2x2 Üretim</h3>
            <div style="display:flex;gap:6px;">
              <button type="button" class="mc-btn mc-btn-amber" id="mcThrowCursorBtn" title="Eldeki/Seçili eşyayı yere fırlat">🗑️ Yere At (Q)</button>
              <button type="button" class="mc-btn" id="mcCloseCraftBtn">✕ Kapat (E)</button>
            </div>
          </div>

          <div class="mc-inv-layout" id="mcInvLayout">
            <div>
              <!-- Craft Bölümü (2x2 veya 3x3 modunda görünür) -->
              <div class="mc-craft-area" id="mcCraftPanel">
                <div>
                  <div style="font-size:0.72rem;color:#94a3b8;margin-bottom:4px;text-align:center;" id="mcGridLabel">2x2 Üretim Alanı</div>
                  <div class="mc-craft-grid" id="mcCraftGrid"></div>
                </div>
                <div style="font-size:1.4rem;color:#94a3b8;">➔</div>
                <div>
                  <div style="font-size:0.72rem;color:#94a3b8;margin-bottom:4px;text-align:center;">Çıktı</div>
                  <button type="button" class="mc-slot" id="mcCraftOutputSlot" title="Üretmek için tıklayın"></button>
                </div>
              </div>

              <!-- Sandık Bölümü (Sandığa sağ tıklayınca görünür) -->
              <div id="mcChestPanel" style="display:none;padding:10px;background:#151922;border-radius:10px;border:1px solid #333b4d;margin-bottom:10px;">
                <div style="font-size:0.75rem;color:#fbbf24;font-weight:700;margin-bottom:6px;">📦 Sandık İçi (27 Slot)</div>
                <div class="mc-grid-9" id="mcChestGrid"></div>
              </div>

              <!-- Fırın Bölümü (Fırına sağ tıklayınca görünür) -->
              <div id="mcFurnacePanel" style="display:none;padding:12px;background:#151922;border-radius:10px;border:1px solid #333b4d;margin-bottom:10px;">
                <div style="font-size:0.8rem;color:#fb923c;font-weight:800;margin-bottom:8px;">🔥 Taş Fırın — Pişirme &amp; Eritme</div>
                <div id="mcFurnaceActions" style="display:flex;flex-direction:column;gap:7px;"></div>
              </div>

              <!-- Köylü Ticaret Bölümü (Köylü NPC'ye sağ tıklayınca görünür) -->
              <div id="mcTradePanel" style="display:none;padding:12px;background:#151922;border-radius:10px;border:1px solid #10b981;margin-bottom:10px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">
                  <div style="font-size:0.84rem;color:#4ade80;font-weight:800;" id="mcTraderHeading">🤝 Köylü Ticareti</div>
                  <div style="font-size:0.76rem;background:rgba(16,185,129,0.18);border:1px solid #10b981;padding:3px 10px;border-radius:999px;color:#a7f3d0;" id="mcEmeraldCountBadge">💚 Zümrüt: 0</div>
                </div>
                <div id="mcTradeList" style="display:flex;flex-direction:column;gap:7px;max-height:220px;overflow-y:auto;"></div>
              </div>

              <div style="font-size:0.72rem;color:#94a3b8;margin-bottom:4px;">Çanta Envanteri *(Pencere dışına tıklayarak da yere eşya atabilirsiniz)*</div>
              <div class="mc-grid-9" id="mcBackpackGrid" style="margin-bottom:10px;"></div>

              <div style="font-size:0.72rem;color:#94a3b8;margin-bottom:4px;">Hızlı Çubuk (Hotbar 1-9)</div>
              <div class="mc-grid-9" id="mcModalHotbarGrid"></div>
            </div>

            <div id="mcRightBookCol">
              <div style="font-size:0.8rem;font-weight:800;margin-bottom:5px;color:#4ade80;">📖 Tarif Kitabı (Yatak, Kapı, Meşale, Aletler)</div>
              <div style="font-size:0.7rem;color:#94a3b8;margin-bottom:6px;">
                İpucu: Yün için <b>Koyunlardan</b> veya 4 Yapraktan yararlanın. 3x3 tarifler için <b>Çalışma Masası</b> koyup sağ tıklayın!
              </div>
              <div class="mc-recipe-book" id="mcRecipeBook"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- ESC DURAKLATMA / ZORLUK / ZAMAN / PC KAYIT MENÜSÜ -->
      <div class="mc-overlay open" id="mcPauseOverlay">
        <div class="mc-window" style="max-width:540px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h3 style="font-size:1.14rem;font-weight:800;">⛏️ 3D Minecraft Dünyası</h3>
            <span id="mcSeedBadge" style="font-family:monospace;font-size:0.75rem;color:#4ade80;"></span>
          </div>

          <div style="margin-bottom:11px;">
            <div style="font-size:0.77rem;color:#94a3b8;margin-bottom:5px;font-weight:600;">Zorluk / Mod Seçin:</div>
            <div id="mcDiffButtons" style="display:grid;grid-template-columns:1fr 1fr;gap:7px;"></div>
            <p id="mcDiffInfo" style="font-size:0.75rem;color:#cbd5e1;margin-top:5px;min-height:2em;"></p>
          </div>

          <div style="margin-bottom:11px;">
            <div style="font-size:0.75rem;color:#94a3b8;margin-bottom:5px;font-weight:600;">Hızlı Zaman Testi *(Normal akış: 10 dk Gündüz / 6 dk Gece)*:</div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
              <button type="button" class="mc-btn" data-settime="0.18">☀️ Gündüz Yap</button>
              <button type="button" class="mc-btn" data-settime="0.58">🌅 Gün Batımı</button>
              <button type="button" class="mc-btn" data-settime="0.72">🌙 Gece Yap</button>
            </div>
          </div>

          <div style="display:flex;gap:8px;margin-bottom:11px;flex-wrap:wrap;">
            <input type="text" id="mcWorldName" value="minecraft-dunyam" placeholder="Dünya Adı" style="flex:1;min-width:140px;padding:7px 11px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff;font-size:0.84rem;" />
            <button type="button" class="mc-btn" id="mcNewWorldBtn" style="padding:8px 12px;">🌍 Yeni Dünya</button>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:13px;">
            <button type="button" class="mc-btn mc-btn-green" id="mcMenuExportBtn" style="padding:10px;">📥 PC'ye Kaydet (.json)</button>
            <button type="button" class="mc-btn" id="mcMenuImportBtn" style="padding:10px;">📂 PC'den Dünya Yükle</button>
          </div>

          <button type="button" class="btn btn-neon" id="mcPlayResumeBtn" style="width:100%;padding:11px;font-size:0.95rem;">
            ▶ Dünyaya Gir ve Oyna
          </button>
        </div>
      </div>

      <div class="mc-cursor-item" id="mcCursorItem"><img alt="" /><span></span></div>
    `;

    stageEl.appendChild(root);

    const canvasWrap = root.querySelector("#mcCanvasWrap");
    const hurtFlashEl = root.querySelector("#mcHurtFlash");
    const statusPill = root.querySelector("#mcStatusPill");
    const breakBar = root.querySelector("#mcBreakBar");
    const breakFill = root.querySelector("#mcBreakFill");
    const toastEl = root.querySelector("#mcToast");
    const itemLabelEl = root.querySelector("#mcItemLabel");
    const vitalsBarEl = root.querySelector("#mcVitalsBar");
    const heartsRowEl = root.querySelector("#mcHeartsRow");
    const hungerRowEl = root.querySelector("#mcHungerRow");
    const hotbarEl = root.querySelector("#mcHotbar");

    const craftOverlay = root.querySelector("#mcCraftOverlay");
    const craftWindow = root.querySelector("#mcCraftWindow");
    const craftTitle = root.querySelector("#mcCraftTitle");
    const craftPanel = root.querySelector("#mcCraftPanel");
    const chestPanel = root.querySelector("#mcChestPanel");
    const chestGridEl = root.querySelector("#mcChestGrid");
    const furnacePanel = root.querySelector("#mcFurnacePanel");
    const furnaceActionsEl = root.querySelector("#mcFurnaceActions");
    const tradePanel = root.querySelector("#mcTradePanel");
    const traderHeadingEl = root.querySelector("#mcTraderHeading");
    const emeraldCountBadge = root.querySelector("#mcEmeraldCountBadge");
    const tradeListEl = root.querySelector("#mcTradeList");
    const rightBookCol = root.querySelector("#mcRightBookCol");
    const invLayout = root.querySelector("#mcInvLayout");
    const gridLabel = root.querySelector("#mcGridLabel");
    const craftGridEl = root.querySelector("#mcCraftGrid");
    const craftOutputBtn = root.querySelector("#mcCraftOutputSlot");
    const backpackGridEl = root.querySelector("#mcBackpackGrid");
    const modalHotbarGridEl = root.querySelector("#mcModalHotbarGrid");
    const recipeBookEl = root.querySelector("#mcRecipeBook");

    const pauseOverlay = root.querySelector("#mcPauseOverlay");
    const diffButtonsEl = root.querySelector("#mcDiffButtons");
    const diffInfoEl = root.querySelector("#mcDiffInfo");
    const worldNameInput = root.querySelector("#mcWorldName");
    const seedBadge = root.querySelector("#mcSeedBadge");
    const importInput = root.querySelector("#mcImportInput");
    const cursorItemEl = root.querySelector("#mcCursorItem");

    let toastTimer = null;
    function showNote(msg) {
      clearTimeout(toastTimer);
      toastEl.textContent = msg;
      toastEl.style.opacity = "1";
      toastTimer = setTimeout(() => { toastEl.style.opacity = "0"; }, 2500);
    }

    function flashHurt() {
      hurtFlashEl.style.opacity = "1";
      setTimeout(() => { hurtFlashEl.style.opacity = "0"; }, 220);
    }

    // ==================== THREE.JS SAHNE, GÖKYÜZÜ, BULUTLAR VE 6 AŞAMALI ÇATLAK KAPLAMASI ====================
    const { atlasTexture, tileTextures, crackTextures, iconUrls, tileCount } = createTexturesAndIcons(THREE);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.autoClear = false;
    canvasWrap.appendChild(renderer.domElement);
    const canvas = renderer.domElement;

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x78b7ff);
    scene.background = skyColor;
    scene.fog = new THREE.Fog(skyColor, 26, 70);

    const camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.08, 135);
    camera.rotation.order = "YXZ";

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfff7e6, 0.82);
    scene.add(sunLight);

    // Güneş & Ay Yörüngesi
    const skyPivot = new THREE.Group();
    scene.add(skyPivot);

    const sunMesh = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 6.8, 0.6),
      new THREE.MeshBasicMaterial({ color: 0xffe566, fog: false })
    );
    sunMesh.position.set(0, 58, 0);
    skyPivot.add(sunMesh);

    const moonMesh = new THREE.Mesh(
      new THREE.BoxGeometry(5.4, 5.4, 0.6),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false })
    );
    moonMesh.position.set(0, -58, 0);
    skyPivot.add(moonMesh);

    // Bulutlar
    const cloudsGroup = new THREE.Group();
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.84 });
    for (let i = 0; i < 16; i++) {
      const cw = 6 + (i % 4) * 3;
      const cd = 5 + ((i * 3) % 4) * 2.5;
      const cloud = new THREE.Mesh(new THREE.BoxGeometry(cw, 1.1, cd), cloudMat);
      cloud.position.set(((i * 17) % 92) - 14, 28 + (i % 2) * 1.2, ((i * 29) % 92) - 14);
      cloudsGroup.add(cloud);
    }
    scene.add(cloudsGroup);

    // Bakılan Blok İnce Siyah Çerçeve + Gerçek 6 Aşamalı Piksel Çatlama Küpü
    const highlightGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006));
    const highlightLine = new THREE.LineSegments(
      highlightGeo,
      new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.88 })
    );
    highlightLine.visible = false;
    scene.add(highlightLine);

    const crackMat = new THREE.MeshBasicMaterial({
      map: crackTextures[0],
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2
    });
    const crackBox = new THREE.Mesh(new THREE.BoxGeometry(1.012, 1.012, 1.012), crackMat);
    crackBox.visible = false;
    scene.add(crackBox);

    // Kırılma Parçacıkları + Özel Bloklar (Kapı & Meşale) Grupları
    const particlesGroup = new THREE.Group();
    scene.add(particlesGroup);
    const activeParticles = [];
    const sharedParticleGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);

    const specialBlocksGroup = new THREE.Group();
    scene.add(specialBlocksGroup);

    // Sağ Alt 3D Kol / Eşya Viewmodel HUD Sahnesi
    const hudScene = new THREE.Scene();
    const hudCamera = new THREE.PerspectiveCamera(54, 16 / 9, 0.05, 10);
    hudScene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const hudDirLight = new THREE.DirectionalLight(0xffffff, 0.65);
    hudDirLight.position.set(1.5, 2.5, 2.0);
    hudScene.add(hudDirLight);

    const handAnchor = new THREE.Group();
    hudScene.add(handAnchor);
    let currentHandMesh = null;
    let currentHandItemId = -1;

    // ==================== DÜNYA, KAPI, YATAK, MEŞALE VE SANDIK VERİSİ ====================
    const voxels = new Uint8Array(WX * WY * WZ);
    let editsMap = {};
    let doorsMap = {};   // "x,y,z" (alt blok) -> { x, y, z, facing: 0..3, open: false, pivot }
    let torchesMap = {}; // "x,y,z" -> { x, y, z, nx, ny, nz, obj, light }
    let bedsMap = {};    // "x,y,z" -> { partnerKey, isHead }
    let chestsData = {}; // "x,y,z" -> Array(27)
    let activeChestKey = null;
    let activeVillagerInfo = null;
    let lastVillageInfo = null;

    let worldSeed = 424242;
    let worldName = "minecraft-dunyam";
    let difficultyId = "survival_normal";
    let score = 0;
    let dayTime = 0.14; // Güzel bir sabah saati (0.00 - 0.625 Gündüz, 0.625 - 1.00 Gece)

    // Oyuncu Durumu, Can (0..20) & Açlık (0..20) & Zırh & Doğma Noktası
    let health = 20;
    let hunger = 20;
    let equippedArmorId = 0;
    let hungerTimer = 0;
    let regenTimer = 0;
    let spawnPoint = { x: WX / 2 + 0.5, y: 18, z: WZ / 2 + 0.5 };

    let invSlots = Array.from({ length: 36 }, () => null);
    let selectedHotbar = 0;
    let modalMode = "craft2"; // "craft2" | "craft3" | "chest" | "furnace"
    let craftSlots = Array.from({ length: 9 }, () => null);
    let cursorSlot = null;

    function vIdx(x, y, z) {
      return y * WX * WZ + z * WX + x;
    }

    function getBlock(x, y, z) {
      if (x < 0 || x >= WX || y < 0 || y >= WY || z < 0 || z >= WZ) return 0;
      return voxels[vIdx(x, y, z)];
    }

    function setBlockRaw(x, y, z, id) {
      if (x < 0 || x >= WX || y < 0 || y >= WY || z < 0 || z >= WZ) return;
      voxels[vIdx(x, y, z)] = id;
    }

    // Fizik için katı mı? (Su, Meşale, Buğday Ekini geçilebilir; Çit 1.5 blok yüksekliğinde!)
    function isSolidAt(x, y, z, entityBaseY = -999) {
      if (y > 0 && getBlock(x, y - 1, z) === ITEM.FENCE && entityBaseY < y + 0.52) {
        return true; // 1.5 blok çit yüksekliği: hayvanlar ve zombiler çitten atlayamaz!
      }
      const id = getBlock(x, y, z);
      if (id === 0 || id === ITEM.WATER || id === ITEM.TORCH || id === ITEM.WHEAT_CROP) return false;
      if (id === ITEM.DOOR_LOWER || id === ITEM.DOOR_UPPER) {
        const lowerY = id === ITEM.DOOR_UPPER ? y - 1 : y;
        const d = doorsMap[`${x},${lowerY},${z}`];
        return d ? !d.open : true;
      }
      if (id === ITEM.BED_FOOT || id === ITEM.BED_HEAD) {
        if (entityBaseY >= y + 0.52) return false;
        return true;
      }
      return true;
    }

    // Raycast ile seçilebilir/hedeflenebilir blok mu? (Su hariç tüm bloklar, Meşale ve Kapı dahil!)
    function isTargetableBlock(id) {
      return id !== 0 && id !== ITEM.WATER;
    }

    function nearTorch(px, py, pz, radius) {
      for (const k in torchesMap) {
        const t = torchesMap[k];
        if (Math.hypot(t.x + 0.5 - px, t.y + 0.5 - py, t.z + 0.5 - pz) <= radius) return true;
      }
      return false;
    }

    // ==================== KAPI, MEŞALE, AHŞAP ÇİT VE BUĞDAY EKİNİ 3D NESNELERİ ====================
    const doorGeo = new THREE.BoxGeometry(0.98, 1.98, 0.16);
    const doorMat = new THREE.MeshLambertMaterial({ map: tileTextures[23] });
    const torchStickGeo = new THREE.BoxGeometry(0.13, 0.54, 0.13);
    const torchStickMat = new THREE.MeshLambertMaterial({ color: 0x7c562b });
    const torchFlameGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const torchFlameMat = new THREE.MeshBasicMaterial({ color: 0xffcf40 });

    const fencePostGeo = new THREE.BoxGeometry(0.24, 1.0, 0.24);
    const fenceRailXGeo = new THREE.BoxGeometry(0.5, 0.12, 0.1);
    const fenceRailZGeo = new THREE.BoxGeometry(0.1, 0.12, 0.5);
    const fenceMat = new THREE.MeshLambertMaterial({ map: tileTextures[7] });
    const wheatStalkGeo = new THREE.BoxGeometry(0.12, 0.72, 0.12);
    const wheatMat = new THREE.MeshLambertMaterial({ color: 0xeab308 });

    function canFenceConnect(nx, ny, nz) {
      const b = getBlock(nx, ny, nz);
      if (b === 0 || b === ITEM.WATER || b === ITEM.TORCH || b === ITEM.WHEAT_CROP) return false;
      return true;
    }

    function rebuildSpecialMeshes() {
      while (specialBlocksGroup.children.length) {
        specialBlocksGroup.remove(specialBlocksGroup.children[0]);
      }

      // Kapılar (Menteşe etrafında 90 derece döner!)
      Object.values(doorsMap).forEach((d) => {
        const wrapper = new THREE.Group();
        wrapper.position.set(d.x + 0.5, d.y, d.z + 0.5);
        wrapper.rotation.y = (d.facing || 0) * (Math.PI / 2);

        const hinge = new THREE.Group();
        hinge.position.set(-0.49, 0, -0.41);
        hinge.rotation.y = d.open ? Math.PI / 2 : 0;

        const panel = new THREE.Mesh(doorGeo, doorMat);
        panel.position.set(0.49, 0.99, 0.08);
        hinge.add(panel);
        wrapper.add(hinge);

        d.hinge = hinge;
        specialBlocksGroup.add(wrapper);
      });

      // Meşaleler + PointLight
      const torchList = Object.values(torchesMap);
      torchList.forEach((t, idx) => {
        const g = new THREE.Group();
        g.position.set(t.x + 0.5, t.y + 0.3, t.z + 0.5);

        if (t.ny === 0 && (t.nx !== 0 || t.nz !== 0)) {
          g.position.x -= t.nx * 0.28;
          g.position.z -= t.nz * 0.28;
          g.position.y += 0.14;
          g.rotation.z = -t.nx * 0.38;
          g.rotation.x = t.nz * 0.38;
        }

        const stick = new THREE.Mesh(torchStickGeo, torchStickMat);
        const head = new THREE.Mesh(torchFlameGeo, torchFlameMat);
        head.position.y = 0.31;
        g.add(stick, head);

        if (idx < 14) {
          const light = new THREE.PointLight(0xffa94d, 1.45, 13, 1.5);
          light.position.set(0, 0.38, 0);
          g.add(light);
        }

        t.meshGroup = g;
        specialBlocksGroup.add(g);
      });

      // Bağlantılı 3D Ahşap Çitler & Altın Sarısı Buğday Ekinleri
      for (let x = 0; x < WX; x++) {
        for (let y = 1; y < WY; y++) {
          for (let z = 0; z < WZ; z++) {
            const bid = getBlock(x, y, z);
            if (bid === ITEM.FENCE) {
              const fg = new THREE.Group();
              fg.position.set(x + 0.5, y + 0.5, z + 0.5);
              fg.add(new THREE.Mesh(fencePostGeo, fenceMat));

              const addRails = (geo, ox, oz) => {
                const rTop = new THREE.Mesh(geo, fenceMat);
                rTop.position.set(ox, 0.26, oz);
                const rBot = new THREE.Mesh(geo, fenceMat);
                rBot.position.set(ox, -0.1, oz);
                fg.add(rTop, rBot);
              };

              if (canFenceConnect(x + 1, y, z)) addRails(fenceRailXGeo, 0.25, 0);
              if (canFenceConnect(x - 1, y, z)) addRails(fenceRailXGeo, -0.25, 0);
              if (canFenceConnect(x, y, z + 1)) addRails(fenceRailZGeo, 0, 0.25);
              if (canFenceConnect(x, y, z - 1)) addRails(fenceRailZGeo, 0, -0.25);

              specialBlocksGroup.add(fg);
            } else if (bid === ITEM.WHEAT_CROP) {
              const wg = new THREE.Group();
              wg.position.set(x + 0.5, y + 0.36, z + 0.5);
              [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]].forEach(([sx, sz]) => {
                const st = new THREE.Mesh(wheatStalkGeo, wheatMat);
                st.position.set(sx, 0, sz);
                wg.add(st);
              });
              specialBlocksGroup.add(wg);
            }
          }
        }
      }
    }

    // ==================== YÜZ GİZLEMELİ (FACE-CULLED) CHUNK SİSTEMİ ====================
    const solidMat = new THREE.MeshLambertMaterial({ map: atlasTexture, vertexColors: true });
    const waterMat = new THREE.MeshLambertMaterial({
      map: atlasTexture, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide
    });

    const chunks = [];
    for (let cx = 0; cx < CX_COUNT; cx++) {
      for (let cz = 0; cz < CZ_COUNT; cz++) {
        chunks.push({ cx, cz, solidMesh: null, waterMesh: null, dirty: true });
      }
    }

    function markChunkDirty(x, z) {
      const cx = Math.floor(x / CHUNK_SIZE);
      const cz = Math.floor(z / CHUNK_SIZE);
      const touch = (ix, iz) => {
        if (ix < 0 || ix >= CX_COUNT || iz < 0 || iz >= CZ_COUNT) return;
        chunks[ix * CZ_COUNT + iz].dirty = true;
      };
      touch(cx, cz);
      if (x % CHUNK_SIZE === 0) touch(cx - 1, cz);
      if (x % CHUNK_SIZE === CHUNK_SIZE - 1) touch(cx + 1, cz);
      if (z % CHUNK_SIZE === 0) touch(cx, cz - 1);
      if (z % CHUNK_SIZE === CHUNK_SIZE - 1) touch(cx, cz + 1);
    }

    const CUBE_FACES = [
      { dir: [0, 1, 0], face: "top", shade: 1.0, norm: [0, 1, 0], corners: [[0,1,1, 0,0],[1,1,1, 1,0],[1,1,0, 1,1],[0,1,0, 0,1]] },
      { dir: [0, -1, 0], face: "bottom", shade: 0.55, norm: [0, -1, 0], corners: [[0,0,0, 0,0],[1,0,0, 1,0],[1,0,1, 1,1],[0,0,1, 0,1]] },
      { dir: [0, 0, 1], face: "side", shade: 0.86, norm: [0, 0, 1], corners: [[0,0,1, 0,0],[1,0,1, 1,0],[1,1,1, 1,1],[0,1,1, 0,1]] },
      { dir: [0, 0, -1], face: "side", shade: 0.82, norm: [0, 0, -1], corners: [[1,0,0, 0,0],[0,0,0, 1,0],[0,1,0, 1,1],[1,1,0, 0,1]] },
      { dir: [1, 0, 0], face: "side", shade: 0.74, norm: [1, 0, 0], corners: [[1,0,1, 0,0],[1,0,0, 1,0],[1,1,0, 1,1],[1,1,1, 0,1]] },
      { dir: [-1, 0, 0], face: "side", shade: 0.70, norm: [-1, 0, 0], corners: [[0,0,0, 0,0],[0,0,1, 1,0],[0,1,1, 1,1],[0,1,0, 0,1]] }
    ];

    function isOpaqueFullCube(id) {
      if (id === 0 || id === ITEM.WATER || id === ITEM.GLASS || id === ITEM.TORCH || id === ITEM.FENCE || id === ITEM.WHEAT_CROP) return false;
      if (id === ITEM.BED_FOOT || id === ITEM.BED_HEAD) return false;
      if (id === ITEM.DOOR_LOWER || id === ITEM.DOOR_UPPER) return false;
      return true;
    }

    function rebuildChunk(chunk) {
      if (chunk.solidMesh) {
        scene.remove(chunk.solidMesh);
        chunk.solidMesh.geometry.dispose();
        chunk.solidMesh = null;
      }
      if (chunk.waterMesh) {
        scene.remove(chunk.waterMesh);
        chunk.waterMesh.geometry.dispose();
        chunk.waterMesh = null;
      }

      const sPos = [], sNorm = [], sUV = [], sCol = [], sIdx = [];
      const wPos = [], wNorm = [], wUV = [], wIdx = [];
      let sVerts = 0;
      let wVerts = 0;

      const x0 = chunk.cx * CHUNK_SIZE;
      const z0 = chunk.cz * CHUNK_SIZE;
      const tileW = 1 / tileCount;
      const eps = 0.0015;

      for (let x = x0; x < x0 + CHUNK_SIZE; x++) {
        for (let y = 0; y < WY; y++) {
          for (let z = z0; z < z0 + CHUNK_SIZE; z++) {
            const id = getBlock(x, y, z);
            if (id === 0) continue;
            const meta = ITEMS_META[id];
            if (!meta || !meta.isBlock || meta.customMesh) continue;

            const isWater = id === ITEM.WATER;
            const isGlass = id === ITEM.GLASS;
            const isTrans = isWater || isGlass;
            const isBed = meta.halfBlock;
            const topHeight = isBed ? 0.56 : 1.0;

            for (const f of CUBE_FACES) {
              const nid = getBlock(x + f.dir[0], y + f.dir[1], z + f.dir[2]);

              if (isWater) {
                if (nid !== 0 && nid !== ITEM.TORCH && nid !== ITEM.WHEAT_CROP) continue;
              } else if (isGlass) {
                if (nid === ITEM.GLASS || isOpaqueFullCube(nid)) continue;
              } else if (!isBed) {
                if (isOpaqueFullCube(nid)) continue;
              }

              const tileIdx = meta.faces[f.face];
              const u0 = tileIdx * tileW + eps;
              const u1 = (tileIdx + 1) * tileW - eps;

              // Meşale yakınındaki blokları ekstra aydınlat
              const torchBoost = nearTorch(x + 0.5, y + 0.5, z + 0.5, 6.5) ? 1.18 : 1.0;

              if (isTrans) {
                const yOff = isWater && f.face === "top" ? -0.12 : 0;
                for (let c = 0; c < 4; c++) {
                  const [cxp, cyp, czp, u, v] = f.corners[c];
                  wPos.push(x + cxp, y + cyp + yOff, z + czp);
                  wNorm.push(f.norm[0], f.norm[1], f.norm[2]);
                  wUV.push(u === 0 ? u0 : u1, v === 0 ? eps : 1 - eps);
                }
                wIdx.push(wVerts, wVerts + 1, wVerts + 2, wVerts, wVerts + 2, wVerts + 3);
                wVerts += 4;
              } else {
                const ao = Math.min(1.25, f.shade * (0.88 + (y / WY) * 0.12) * torchBoost);
                for (let c = 0; c < 4; c++) {
                  const [cxp, cyp, czp, u, v] = f.corners[c];
                  const py = cyp === 1 ? topHeight : 0;
                  sPos.push(x + cxp, y + py, z + czp);
                  sNorm.push(f.norm[0], f.norm[1], f.norm[2]);
                  sUV.push(u === 0 ? u0 : u1, v === 0 ? eps : 1 - eps);
                  sCol.push(ao, ao, ao);
                }
                sIdx.push(sVerts, sVerts + 1, sVerts + 2, sVerts, sVerts + 2, sVerts + 3);
                sVerts += 4;
              }
            }
          }
        }
      }

      if (sVerts > 0) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(sPos, 3));
        geo.setAttribute("normal", new THREE.Float32BufferAttribute(sNorm, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(sUV, 2));
        geo.setAttribute("color", new THREE.Float32BufferAttribute(sCol, 3));
        geo.setIndex(sIdx);
        chunk.solidMesh = new THREE.Mesh(geo, solidMat);
        scene.add(chunk.solidMesh);
      }

      if (wVerts > 0) {
        const wGeo = new THREE.BufferGeometry();
        wGeo.setAttribute("position", new THREE.Float32BufferAttribute(wPos, 3));
        wGeo.setAttribute("normal", new THREE.Float32BufferAttribute(wNorm, 3));
        wGeo.setAttribute("uv", new THREE.Float32BufferAttribute(wUV, 2));
        wGeo.setIndex(wIdx);
        chunk.waterMesh = new THREE.Mesh(wGeo, waterMat);
        scene.add(chunk.waterMesh);
      }

      chunk.dirty = false;
    }

    // ==================== PERLIN ARAZİ, KÖMÜR DAMARLARI VE AĞAÇLAR ====================
    function generateWorldTerrain(seed) {
      voxels.fill(0);
      const perlin = createPerlin2D(seed);
      const rnd = seededRng(seed + 991);

      for (let x = 0; x < WX; x++) {
        for (let z = 0; z < WZ; z++) {
          const n1 = perlin(x / 20, z / 20);
          const n2 = perlin(x / 9, z / 9) * 0.35;
          const h = Math.max(4, Math.min(20, Math.floor(10 + (n1 + n2) * 8.5)));

          setBlockRaw(x, 0, z, ITEM.BEDROCK);

          for (let y = 1; y <= h; y++) {
            if (y === h) {
              setBlockRaw(x, y, z, h <= WATER_LEVEL + 1 ? ITEM.SAND : ITEM.GRASS);
            } else if (y >= h - 3) {
              setBlockRaw(x, y, z, h <= WATER_LEVEL + 1 ? ITEM.SAND : ITEM.DIRT);
            } else {
              // Derinliğe göre Kömür, Demir, Altın, Elmas ve Zümrüt Cevheri Damarları!
              const oreRoll = rnd();
              if (y <= 5 && oreRoll < 0.042) {
                setBlockRaw(x, y, z, ITEM.DIAMOND_ORE);
              } else if (y <= 6 && oreRoll >= 0.042 && oreRoll < 0.064) {
                setBlockRaw(x, y, z, ITEM.EMERALD_ORE);
              } else if (y <= 9 && oreRoll >= 0.064 && oreRoll < 0.125) {
                setBlockRaw(x, y, z, ITEM.GOLD_ORE);
              } else if (y <= 14 && oreRoll >= 0.125 && oreRoll < 0.22) {
                setBlockRaw(x, y, z, ITEM.IRON_ORE);
              } else if (oreRoll >= 0.22 && oreRoll < 0.305) {
                setBlockRaw(x, y, z, ITEM.COAL_ORE);
              } else {
                setBlockRaw(x, y, z, ITEM.STONE);
              }
            }
          }

          if (h < WATER_LEVEL) {
            for (let wy = h + 1; wy <= WATER_LEVEL; wy++) {
              setBlockRaw(x, wy, z, ITEM.WATER);
            }
          }
        }
      }

      // Doğal Basamaklı Maden Kanyonu (Köyün batı yamacında, x=10..20, z=20)
      const caveStartX = 10;
      const caveZ = 20;
      for (let step = 0; step < 11; step++) {
        const cx = caveStartX + step;
        const floorY = Math.max(2, 12 - step);
        for (let dz = -1; dz <= 1; dz++) {
          for (let cy = floorY; cy <= floorY + 4 && cy < WY - 1; cy++) {
            if (getBlock(cx, cy, caveZ + dz) !== ITEM.WATER) {
              setBlockRaw(cx, cy, caveZ + dz, 0);
            }
          }
        }
        if (step >= 4 && floorY >= 2) {
          setBlockRaw(caveStartX + step, floorY, caveZ - 2, step >= 8 ? ITEM.DIAMOND_ORE : step >= 6 ? ITEM.GOLD_ORE : ITEM.IRON_ORE);
          setBlockRaw(caveStartX + step, floorY + 1, caveZ + 2, step >= 9 ? ITEM.EMERALD_ORE : step >= 6 ? ITEM.GOLD_ORE : ITEM.COAL_ORE);
        }
      }

      for (let x = 4; x < WX - 4; x += 5) {
        for (let z = 4; z < WZ - 4; z += 5) {
          const tx = x + Math.floor(rnd() * 3) - 1;
          const tz = z + Math.floor(rnd() * 3) - 1;
          // Köy platosunun (21..46, 22..46) içine rastgele ağaç dikme
          if (tx >= 21 && tx <= 46 && tz >= 22 && tz <= 46) continue;
          if (rnd() > 0.58) continue;

          let gy = WY - 2;
          while (gy > 1 && getBlock(tx, gy, tz) === 0) gy--;
          if (getBlock(tx, gy, tz) !== ITEM.GRASS || gy <= WATER_LEVEL || gy > WY - 9) continue;

          const trunkH = 4 + Math.floor(rnd() * 2);
          for (let ly = 1; ly <= trunkH; ly++) setBlockRaw(tx, gy + ly, tz, ITEM.OAK_LOG);
          for (let ox = -2; ox <= 2; ox++) {
            for (let oz = -2; oz <= 2; oz++) {
              for (let oy = trunkH - 1; oy <= trunkH + 2; oy++) {
                if (Math.abs(ox) + Math.abs(oz) + (oy === trunkH + 2 ? 2 : 0) > 3) continue;
                if (getBlock(tx + ox, gy + oy, tz + oz) === 0) {
                  setBlockRaw(tx + ox, gy + oy, tz + oz, ITEM.LEAVES);
                }
              }
            }
          }
        }
      }

      chunks.forEach((c) => { c.dirty = true; });
    }

    // ==================== 3D KÖY MİMARİSİ (EVLER, ÇİTLİ AĞIL, BUĞDAY TARLASI, KUYU VE SANDIKLAR) ====================
    function buildVillageStructures() {
      const baseY = 11;
      const centerX = 33;
      const centerZ = 34;

      // 1. Köy Platosunu Düzleştir (x=22..45, z=23..46)
      for (let x = 22; x <= 45; x++) {
        for (let z = 23; z <= 46; z++) {
          for (let y = 1; y <= baseY - 1; y++) {
            setBlockRaw(x, y, z, y <= baseY - 3 ? ITEM.STONE : ITEM.DIRT);
          }
          setBlockRaw(x, baseY, z, ITEM.GRASS);
          for (let y = baseY + 1; y < WY - 1; y++) {
            setBlockRaw(x, y, z, 0);
          }
        }
      }

      // 2. Kırıktaş Köy Yolları
      for (let x = 25; x <= 42; x++) {
        setBlockRaw(x, baseY, 31, ITEM.COBBLESTONE);
        setBlockRaw(x, baseY, 32, ITEM.COBBLESTONE);
        setBlockRaw(x, baseY, 36, ITEM.COBBLESTONE);
        setBlockRaw(x, baseY, 37, ITEM.COBBLESTONE);
      }
      for (let z = 29; z <= 45; z++) {
        setBlockRaw(32, baseY, z, ITEM.COBBLESTONE);
        setBlockRaw(33, baseY, z, ITEM.COBBLESTONE);
        setBlockRaw(34, baseY, z, ITEM.COBBLESTONE);
      }

      // 3. Köy Meydanı Kuyusu & Sokak Meşaleleri
      for (let kx = 32; kx <= 34; kx++) {
        for (let kz = 33; kz <= 35; kz++) {
          setBlockRaw(kx, baseY + 1, kz, ITEM.COBBLESTONE);
          setBlockRaw(kx, baseY + 4, kz, ITEM.PLANKS);
        }
      }
      setBlockRaw(33, baseY, 34, ITEM.COBBLESTONE);
      setBlockRaw(33, baseY + 1, 34, ITEM.WATER);
      [[32, 33], [34, 33], [32, 35], [34, 35]].forEach(([px, pz]) => {
        setBlockRaw(px, baseY + 2, pz, ITEM.FENCE);
        setBlockRaw(px, baseY + 3, pz, ITEM.FENCE);
      });

      const addVillageTorch = (tx, ty, tz) => {
        setBlockRaw(tx, ty, tz, ITEM.TORCH);
        torchesMap[`${tx},${ty},${tz}`] = { x: tx, y: ty, z: tz, nx: 0, ny: 1, nz: 0 };
      };
      addVillageTorch(31, baseY + 1, 32);
      addVillageTorch(35, baseY + 1, 32);
      addVillageTorch(31, baseY + 1, 37);
      addVillageTorch(35, baseY + 1, 37);

      // Ev İnşa Yardımcısı (x0..x1, z0..z1, kapısı Güney z=z1 ortasında)
      function buildHouse(x0, z0, x1, z1, wallBlock) {
        const doorX = Math.floor((x0 + x1) / 2);
        for (let x = x0; x <= x1; x++) {
          for (let z = z0; z <= z1; z++) {
            setBlockRaw(x, baseY, z, ITEM.PLANKS);
            const isCorner = (x === x0 || x === x1) && (z === z0 || z === z1);
            const isEdge = x === x0 || x === x1 || z === z0 || z === z1;

            for (let y = baseY + 1; y <= baseY + 3; y++) {
              if (x === doorX && z === z1 && (y === baseY + 1 || y === baseY + 2)) continue;
              if (isCorner) {
                setBlockRaw(x, y, z, ITEM.OAK_LOG);
              } else if (isEdge) {
                const isWindow =
                  y === baseY + 2 &&
                  ((z === z0 && x === doorX) || ((x === x0 || x === x1) && z === Math.floor((z0 + z1) / 2)));
                setBlockRaw(x, y, z, isWindow ? ITEM.GLASS : wallBlock);
              }
            }
          }
        }

        // Basamaklı Çatı
        for (let x = x0 - 1; x <= x1 + 1; x++) {
          for (let z = z0 - 1; z <= z1 + 1; z++) {
            setBlockRaw(x, baseY + 4, z, ITEM.PLANKS);
          }
        }
        for (let x = x0; x <= x1; x++) {
          for (let z = z0; z <= z1; z++) {
            setBlockRaw(x, baseY + 5, z, ITEM.OAK_LOG);
          }
        }

        // Kapı Ekle
        doorsMap[`${doorX},${baseY + 1},${z1}`] = { x: doorX, y: baseY + 1, z: z1, facing: 0, open: false };
        setBlockRaw(doorX, baseY + 1, z1, ITEM.DOOR_LOWER);
        setBlockRaw(doorX, baseY + 2, z1, ITEM.DOOR_UPPER);
        addVillageTorch(doorX - 1, baseY + 2, z1 + 1);
      }

      // 4. Ev 1: Kuzeybatı Ahşap Çiftçi Evi (Yatak + Çalışma Masası + Hediye Sandığı)
      buildHouse(24, 24, 29, 29, ITEM.PLANKS);
      const bFoot = `${25},${baseY + 1},${26}`;
      const bHead = `${25},${baseY + 1},${25}`;
      bedsMap[bFoot] = { partnerKey: bHead, isHead: false };
      bedsMap[bHead] = { partnerKey: bFoot, isHead: true };
      setBlockRaw(25, baseY + 1, 26, ITEM.BED_FOOT);
      setBlockRaw(25, baseY + 1, 25, ITEM.BED_HEAD);
      setBlockRaw(28, baseY + 1, 25, ITEM.CRAFTING_TABLE);
      setBlockRaw(28, baseY + 1, 26, ITEM.CHEST);
      const chest1 = Array.from({ length: 27 }, () => null);
      chest1[0] = { id: ITEM.WHEAT, count: 12 };
      chest1[1] = { id: ITEM.EMERALD, count: 5 };
      chest1[2] = { id: ITEM.BREAD, count: 5 };
      chest1[3] = { id: ITEM.GOLDEN_APPLE, count: 1 };
      chestsData[`28,${baseY + 1},26`] = chest1;

      // 5. Ev 2: Kuzeydoğu Taş Demirci Evi (Fırın + Çalışma Masası + Demir/Altın Sandığı)
      buildHouse(38, 24, 43, 29, ITEM.COBBLESTONE);
      setBlockRaw(39, baseY + 1, 25, ITEM.FURNACE);
      setBlockRaw(40, baseY + 1, 25, ITEM.CRAFTING_TABLE);
      setBlockRaw(42, baseY + 1, 25, ITEM.IRON_BLOCK);
      setBlockRaw(42, baseY + 1, 26, ITEM.CHEST);
      const chest2 = Array.from({ length: 27 }, () => null);
      chest2[0] = { id: ITEM.IRON_INGOT, count: 4 };
      chest2[1] = { id: ITEM.GOLD_INGOT, count: 4 };
      chest2[2] = { id: ITEM.COAL, count: 8 };
      chest2[3] = { id: ITEM.IRON_SWORD, count: 1 };
      chestsData[`42,${baseY + 1},26`] = chest2;

      // 6. Güneybatı Çitli Hayvan Çiftliği (Ağıl: x=24..30, z=38..44)
      for (let x = 24; x <= 30; x++) {
        for (let z = 38; z <= 44; z++) {
          const isBorder = x === 24 || x === 30 || z === 38 || z === 44;
          if (!isBorder) continue;
          if (x === 27 && z === 38) {
            // Ağıl Giriş Kapısı
            doorsMap[`27,${baseY + 1},38`] = { x: 27, y: baseY + 1, z: 38, facing: 2, open: false };
            setBlockRaw(27, baseY + 1, 38, ITEM.DOOR_LOWER);
            setBlockRaw(27, baseY + 2, 38, ITEM.DOOR_UPPER);
          } else {
            setBlockRaw(x, baseY + 1, z, ITEM.FENCE);
          }
        }
      }
      addVillageTorch(24, baseY + 2, 38);
      addVillageTorch(30, baseY + 2, 38);

      // 7. Güneydoğu Sulamalı Buğday Tarlası (x=37..43, z=38..44)
      for (let x = 37; x <= 43; x++) {
        for (let z = 38; z <= 44; z++) {
          const isRim = x === 37 || x === 43 || z === 38 || z === 44;
          if (isRim) {
            setBlockRaw(x, baseY, z, ITEM.OAK_LOG);
          } else if (x === 40) {
            setBlockRaw(x, baseY, z, ITEM.WATER);
          } else {
            setBlockRaw(x, baseY, z, ITEM.DIRT);
            setBlockRaw(x, baseY + 1, z, ITEM.WHEAT_CROP);
          }
        }
      }
      addVillageTorch(37, baseY + 1, 38);
      addVillageTorch(43, baseY + 1, 38);

      chunks.forEach((c) => { c.dirty = true; });
      return {
        baseY,
        centerX,
        centerZ,
        penBounds: { minX: 25.25, maxX: 29.75, minZ: 39.25, maxZ: 43.75 }
      };
    }

    // ==================== PARÇACIK & ENTITY YÖNETİCİSİ ====================
    function spawnBreakParticles(bx, by, bz, blockId) {
      const meta = ITEMS_META[blockId] || ITEMS_META[ITEM.DIRT];
      const tex = tileTextures[meta.faces ? meta.faces.side : 2];
      const mat = new THREE.MeshLambertMaterial({ map: tex });

      for (let i = 0; i < 15; i++) {
        const pMesh = new THREE.Mesh(sharedParticleGeo, mat);
        pMesh.position.set(
          bx + 0.2 + Math.random() * 0.6,
          by + 0.2 + Math.random() * 0.6,
          bz + 0.2 + Math.random() * 0.6
        );
        particlesGroup.add(pMesh);
        activeParticles.push({
          mesh: pMesh,
          mat,
          vx: (Math.random() - 0.5) * 3.8,
          vy: 1.8 + Math.random() * 3.2,
          vz: (Math.random() - 0.5) * 3.8,
          life: 0.52 + Math.random() * 0.25
        });
      }
    }

    const player = {
      x: WX / 2 + 0.5,
      y: 18,
      z: WZ / 2 + 0.5,
      vx: 0,
      vy: 0,
      vz: 0,
      knockVx: 0,
      knockVz: 0,
      yaw: 0.4,
      pitch: -0.18,
      onGround: false,
      flying: false
    };

    const entities = VEntities.createEntityManager({
      THREE,
      scene,
      VData,
      tileTextures,
      WX,
      WY,
      WZ,
      getBlock,
      isSolidAt,
      nearTorch,
      onCollectItem(itemId, count) {
        return addItemToInventory(itemId, count);
      },
      onDamagePlayer(dmg, dirX, dirZ) {
        if (DIFFICULTIES[difficultyId].creative) return;
        const armorMeta = equippedArmorId ? ITEMS_META[equippedArmorId] : null;
        const reduction = armorMeta && armorMeta.armorReduction ? armorMeta.armorReduction : 0;
        const finalDmg = Math.max(0.5, dmg * (1 - reduction));
        health = Math.max(0, health - finalDmg);
        player.knockVx = dirX * 6.8;
        player.knockVz = dirZ * 6.8;
        if (player.onGround) {
          player.vy = 4.4;
          player.onGround = false;
        }
        playMcSound("hurt");
        flashHurt();
        renderVitalsUI();

        if (health <= 0) {
          onGameOver?.(score);
          health = 20;
          hunger = 20;
          player.x = spawnPoint.x;
          player.y = spawnPoint.y;
          player.z = spawnPoint.z;
          player.vy = 0;
          renderVitalsUI();
          showNote("💀 Yatağınızda / Doğma noktanızda yeniden doğdunuz!");
        }
      },
      onMobKilled(mobType, pts, xpGain) {
        score += pts;
        onScore(score);
        if (window.BoyzxinProgression) window.BoyzxinProgression.addXP(xpGain);
        if (mobType === "golem_kill") {
          showNote("🛡️ Demir Golem köyü korudu, bir zombiyi yok etti!");
          return;
        }
        showNote(mobType === "zombie" ? `⚔️ Zombi avlandı! +${pts} Skor & +${xpGain} XP` : `🐑 Yün ve Çiğ Et düştü!`);
      },
      spawnBurstParticles: spawnBreakParticles
    });

    // ==================== CAN (KALPLER), AÇLIK (BUTLAR) VE ENVANTER ====================
    function renderVitalsUI() {
      const creative = DIFFICULTIES[difficultyId].creative;
      vitalsBarEl.style.display = creative ? "none" : "flex";
      if (creative) return;

      let heartsHtml = "";
      if (equippedArmorId && ITEMS_META[equippedArmorId]) {
        const isDia = equippedArmorId === ITEM.DIAMOND_ARMOR;
        heartsHtml += `<span style="font-size:0.72rem;font-weight:800;color:${isDia ? "#22d3ee" : "#e2e8f0"};margin-right:5px;">${isDia ? "💎" : "🛡️"}</span>`;
      }
      for (let i = 0; i < 10; i++) {
        const hpVal = health - i * 2;
        if (hpVal >= 2) heartsHtml += `<span>❤️</span>`;
        else if (hpVal >= 1) heartsHtml += `<span>💔</span>`;
        else heartsHtml += `<span style="opacity:0.32;">🖤</span>`;
      }
      heartsRowEl.innerHTML = heartsHtml;

      let hungerHtml = "";
      for (let i = 0; i < 10; i++) {
        const hgVal = hunger - i * 2;
        if (hgVal >= 1) hungerHtml += `<span style="opacity:${hgVal >= 2 ? 1 : 0.65};">🍗</span>`;
        else hungerHtml += `<span style="opacity:0.25;filter:grayscale(1);">🍗</span>`;
      }
      hungerRowEl.innerHTML = hungerHtml;
    }

    function refreshViewmodelMesh() {
      const slot = invSlots[selectedHotbar];
      const itemId = slot && slot.count > 0 ? slot.id : 0;
      if (itemId !== currentHandItemId || !currentHandMesh) {
        currentHandItemId = itemId;
        if (currentHandMesh) handAnchor.remove(currentHandMesh);
        currentHandMesh = buildViewmodelMesh(THREE, itemId, tileTextures, 1.0);
        handAnchor.add(currentHandMesh);
      }
      const meta = itemId ? ITEMS_META[itemId] : null;
      itemLabelEl.textContent = meta ? meta.name : "Boş El";
    }

    function countItemInInv(itemId) {
      return invSlots.reduce((sum, s) => sum + (s && s.id === itemId ? s.count : 0), 0);
    }

    function addItemToInventory(itemId, amount = 1) {
      const meta = ITEMS_META[itemId];
      if (!meta) return false;
      const stackable = isStackableItem(itemId);
      let rem = amount;

      if (stackable) {
        for (let i = 0; i < 36 && rem > 0; i++) {
          if (invSlots[i] && invSlots[i].id === itemId && invSlots[i].count < 99) {
            const add = Math.min(rem, 99 - invSlots[i].count);
            invSlots[i].count += add;
            rem -= add;
          }
        }
      }

      for (let i = 0; i < 36 && rem > 0; i++) {
        if (!invSlots[i] || invSlots[i].count <= 0) {
          const add = stackable ? Math.min(rem, 99) : 1;
          invSlots[i] = { id: itemId, count: add };
          rem -= add;
        }
      }

      renderHotbarUI();
      refreshViewmodelMesh();
      if (uiState === "craft") renderCraftModalUI();
      return rem < amount;
    }

    function consumeFromInventory(itemId, amount) {
      let rem = amount;
      for (let i = 0; i < 36 && rem > 0; i++) {
        if (invSlots[i] && invSlots[i].id === itemId) {
          const take = Math.min(rem, invSlots[i].count);
          invSlots[i].count -= take;
          rem -= take;
          if (invSlots[i].count <= 0) invSlots[i] = null;
        }
      }
      return rem === 0;
    }

    // Q TUŞU VE ENVANTERDEN EŞYA ATMA
    function throwItemForward(itemId, count) {
      if (!itemId || count <= 0) return;
      const dir = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation).normalize();
      entities.spawnDroppedItem({
        x: player.x + dir.x * 0.65,
        y: player.y + 1.35,
        z: player.z + dir.z * 0.65,
        itemId,
        count,
        vx: dir.x * 5.2,
        vy: Math.max(1.8, dir.y * 3.5 + 2.4),
        vz: dir.z * 5.2,
        pickupDelay: 1.35 // Atılan eşyayı hemen geri yutmaması için 1.35s gecikme
      });
      triggerSwing();
      playMcSound("place", "grass");
    }

    function dropSelectedItem(dropEntireStack = false) {
      if (uiState === "craft" && cursorSlot && cursorSlot.count > 0) {
        const cnt = dropEntireStack ? cursorSlot.count : 1;
        const id = cursorSlot.id;
        cursorSlot.count -= cnt;
        if (cursorSlot.count <= 0) cursorSlot = null;
        syncCursorFloat();
        throwItemForward(id, cnt);
        renderCraftModalUI();
        return;
      }

      const slot = invSlots[selectedHotbar];
      if (!slot || slot.count <= 0) return;
      const cnt = dropEntireStack ? slot.count : 1;
      const id = slot.id;
      if (!DIFFICULTIES[difficultyId].creative) {
        slot.count -= cnt;
        if (slot.count <= 0) invSlots[selectedHotbar] = null;
      }
      throwItemForward(id, cnt);
      renderHotbarUI();
      refreshViewmodelMesh();
      if (uiState === "craft") renderCraftModalUI();
    }

    function setupStarterInventory(diffKey) {
      invSlots = Array.from({ length: 36 }, () => null);
      if (diffKey === "creative") {
        const hot = [
          ITEM.DIAMOND_SWORD, ITEM.DIAMOND_PICKAXE, ITEM.WHEAT, ITEM.EMERALD,
          ITEM.FENCE, ITEM.TORCH, ITEM.BED_ITEM, ITEM.DOOR_ITEM, ITEM.GOLDEN_APPLE
        ];
        hot.forEach((id, i) => { invSlots[i] = { id, count: isStackableItem(id) ? 64 : 1 }; });
        invSlots[9] = { id: ITEM.DIAMOND_ARMOR, count: 1 };
        invSlots[10] = { id: ITEM.GOLD_BLOCK, count: 64 };
        invSlots[11] = { id: ITEM.DIAMOND_BLOCK, count: 64 };
        invSlots[12] = { id: ITEM.GLASS, count: 64 };
        invSlots[13] = { id: ITEM.BREAD, count: 64 };
        invSlots[14] = { id: ITEM.EMERALD_ORE, count: 64 };
        invSlots[15] = { id: ITEM.CRAFTING_TABLE, count: 64 };
        invSlots[16] = { id: ITEM.FURNACE, count: 64 };
        invSlots[17] = { id: ITEM.CHEST, count: 64 };
        invSlots[18] = { id: ITEM.PLANKS, count: 64 };
      } else if (diffKey === "survival_easy") {
        invSlots[0] = { id: ITEM.WOOD_SWORD, count: 1 };
        invSlots[1] = { id: ITEM.STONE_PICKAXE, count: 1 };
        invSlots[2] = { id: ITEM.WHEAT, count: 8 };
        invSlots[3] = { id: ITEM.EMERALD, count: 4 };
        invSlots[4] = { id: ITEM.OAK_LOG, count: 5 };
        invSlots[5] = { id: ITEM.TORCH, count: 8 };
        invSlots[6] = { id: ITEM.BREAD, count: 5 };
      } else if (diffKey === "survival_normal") {
        invSlots[0] = { id: ITEM.OAK_LOG, count: 3 };
        invSlots[1] = { id: ITEM.WHEAT, count: 6 };
        invSlots[2] = { id: ITEM.EMERALD, count: 3 };
        invSlots[3] = { id: ITEM.TORCH, count: 4 };
        invSlots[4] = { id: ITEM.BREAD, count: 3 };
      }
      renderHotbarUI();
      refreshViewmodelMesh();
    }

    function fillSlotDOM(btn, slotData, keyLabel = "") {
      btn.innerHTML = "";
      if (keyLabel) {
        const k = document.createElement("span");
        k.className = "mc-slot-key";
        k.textContent = keyLabel;
        btn.appendChild(k);
      }
      if (slotData && slotData.count > 0 && iconUrls[slotData.id]) {
        const img = document.createElement("img");
        img.src = iconUrls[slotData.id];
        img.alt = ITEMS_META[slotData.id]?.name || "";
        btn.appendChild(img);
        if (slotData.count > 1) {
          const cnt = document.createElement("span");
          cnt.className = "mc-slot-cnt";
          cnt.textContent = DIFFICULTIES[difficultyId].creative && isStackableItem(slotData.id) ? "∞" : String(slotData.count);
          btn.appendChild(cnt);
        }
        btn.title = ITEMS_META[slotData.id]?.name || "";
      } else {
        btn.title = "Boş Slot";
      }
    }

    function renderHotbarUI() {
      hotbarEl.innerHTML = "";
      for (let i = 0; i < 9; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `mc-slot${i === selectedHotbar ? " selected" : ""}`;
        fillSlotDOM(btn, invSlots[i], String(i + 1));
        btn.addEventListener("click", () => {
          selectedHotbar = i;
          renderHotbarUI();
          refreshViewmodelMesh();
        });
        hotbarEl.appendChild(btn);
      }
    }

    function syncCursorFloat() {
      if (cursorSlot && cursorSlot.count > 0) {
        cursorItemEl.style.display = "block";
        cursorItemEl.querySelector("img").src = iconUrls[cursorSlot.id];
        cursorItemEl.querySelector("span").textContent = cursorSlot.count > 1 ? String(cursorSlot.count) : "";
      } else {
        cursorItemEl.style.display = "none";
      }
    }

    function handleSlotClick(arr, idx, e) {
      e.preventDefault();
      e.stopPropagation();
      const rightClick = e.button === 2;
      const target = arr[idx];

      if (!cursorSlot) {
        if (!target) return;
        if (rightClick && target.count > 1) {
          const half = Math.ceil(target.count / 2);
          cursorSlot = { id: target.id, count: half };
          target.count -= half;
          if (target.count <= 0) arr[idx] = null;
        } else {
          cursorSlot = { ...target };
          arr[idx] = null;
        }
      } else {
        const stackable = isStackableItem(cursorSlot.id);
        if (!target) {
          if (rightClick && cursorSlot.count > 1) {
            arr[idx] = { id: cursorSlot.id, count: 1 };
            cursorSlot.count--;
          } else {
            arr[idx] = { ...cursorSlot };
            cursorSlot = null;
          }
        } else if (target.id === cursorSlot.id && stackable) {
          const add = rightClick ? 1 : cursorSlot.count;
          const canFit = Math.min(add, 99 - target.count);
          target.count += canFit;
          cursorSlot.count -= canFit;
          if (cursorSlot.count <= 0) cursorSlot = null;
        } else {
          arr[idx] = { ...cursorSlot };
          cursorSlot = { ...target };
        }
      }
      syncCursorFloat();
      renderCraftModalUI();
      renderHotbarUI();
      refreshViewmodelMesh();
    }

    const VILLAGER_TRADES = {
      farmer: [
        { giveId: ITEM.WHEAT, giveCnt: 5, getId: ITEM.EMERALD, getCnt: 2, label: "5 Buğday ➔ 2 💚 Zümrüt" },
        { giveId: ITEM.OAK_LOG, giveCnt: 5, getId: ITEM.EMERALD, getCnt: 2, label: "5 Odun Kütüğü ➔ 2 💚 Zümrüt" },
        { giveId: ITEM.EMERALD, giveCnt: 1, getId: ITEM.BREAD, getCnt: 4, label: "1 💚 Zümrüt ➔ 4 🍞 Ekmek" },
        { giveId: ITEM.EMERALD, giveCnt: 1, getId: ITEM.WHEAT, getCnt: 6, label: "1 💚 Zümrüt ➔ 6 🌾 Buğday (Yem)" },
        { giveId: ITEM.EMERALD, giveCnt: 3, getId: ITEM.GOLDEN_APPLE, getCnt: 1, label: "3 💚 Zümrüt ➔ 🌟 Altın Elma" }
      ],
      blacksmith: [
        { giveId: ITEM.COBBLESTONE, giveCnt: 10, getId: ITEM.EMERALD, getCnt: 1, label: "10 Kırıktaş ➔ 1 💚 Zümrüt" },
        { giveId: ITEM.COAL, giveCnt: 3, getId: ITEM.EMERALD, getCnt: 1, label: "3 Kömür ➔ 1 💚 Zümrüt" },
        { giveId: ITEM.IRON_INGOT, giveCnt: 2, getId: ITEM.EMERALD, getCnt: 2, label: "2 Demir Külçesi ➔ 2 💚 Zümrüt" },
        { giveId: ITEM.EMERALD, giveCnt: 3, getId: ITEM.IRON_SWORD, getCnt: 1, label: "3 💚 Zümrüt ➔ 🔩 Demir Kılıç" },
        { giveId: ITEM.EMERALD, giveCnt: 4, getId: ITEM.IRON_ARMOR, getCnt: 1, label: "4 💚 Zümrüt ➔ 🛡️ Demir Zırh" },
        { giveId: ITEM.EMERALD, giveCnt: 6, getId: ITEM.DIAMOND_PICKAXE, getCnt: 1, label: "6 💚 Zümrüt ➔ 💎 Elmas Kazma" },
        { giveId: ITEM.EMERALD, giveCnt: 7, getId: ITEM.DIAMOND_SWORD, getCnt: 1, label: "7 💚 Zümrüt ➔ 💎 Elmas Kılıç" }
      ],
      merchant: [
        { giveId: ITEM.ROTTEN_FLESH, giveCnt: 3, getId: ITEM.EMERALD, getCnt: 1, label: "3 Çürük Et ➔ 1 💚 Zümrüt" },
        { giveId: ITEM.GOLD_INGOT, giveCnt: 2, getId: ITEM.EMERALD, getCnt: 3, label: "2 Altın Külçesi ➔ 3 💚 Zümrüt" },
        { giveId: ITEM.EMERALD, giveCnt: 1, getId: ITEM.TORCH, getCnt: 8, label: "1 💚 Zümrüt ➔ 8 🔥 Meşale" },
        { giveId: ITEM.EMERALD, giveCnt: 2, getId: ITEM.BED_ITEM, getCnt: 1, label: "2 💚 Zümrüt ➔ 🛏️ Yatak" },
        { giveId: ITEM.EMERALD, giveCnt: 8, getId: ITEM.DIAMOND_ARMOR, getCnt: 1, label: "8 💚 Zümrüt ➔ 💎 Elmas Zırh" }
      ]
    };

    function renderCraftModalUI() {
      const isCraft2 = modalMode === "craft2";
      const isCraft3 = modalMode === "craft3";
      const isChest = modalMode === "chest";
      const isFurnace = modalMode === "furnace";
      const isTrade = modalMode === "trade";

      craftPanel.style.display = isCraft2 || isCraft3 ? "flex" : "none";
      chestPanel.style.display = isChest ? "block" : "none";
      furnacePanel.style.display = isFurnace ? "block" : "none";
      tradePanel.style.display = isTrade ? "block" : "none";
      rightBookCol.style.display = isCraft2 || isCraft3 ? "block" : "none";
      invLayout.style.gridTemplateColumns = isCraft2 || isCraft3 ? "1.25fr 0.95fr" : "1fr";

      if (isCraft2) craftTitle.textContent = "🎒 Envanter & 2x2 Üretim (Craft)";
      else if (isCraft3) craftTitle.textContent = "🛠️ Çalışma Masası — 3x3 Üretim";
      else if (isChest) craftTitle.textContent = "📦 Sandık Eşya Deposu";
      else if (isFurnace) craftTitle.textContent = "🔥 Taş Fırın (Pişirme & Eritme)";
      else if (isTrade) craftTitle.textContent = `🤝 Köylü Pazarı — ${activeVillagerInfo?.title?.replace(" (Sağ Tık)", "") || "Köylü"}`;

      if (isCraft2 || isCraft3) {
        const gSize = isCraft3 ? 3 : 2;
        gridLabel.textContent = `${gSize}x${gSize} Üretim Alanı`;
        craftGridEl.style.gridTemplateColumns = `repeat(${gSize}, 42px)`;
        craftGridEl.innerHTML = "";

        const slice = craftSlots.slice(0, gSize * gSize);
        for (let i = 0; i < gSize * gSize; i++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "mc-slot";
          fillSlotDOM(btn, craftSlots[i]);
          btn.addEventListener("mousedown", (e) => handleSlotClick(craftSlots, i, e));
          btn.addEventListener("contextmenu", (e) => e.preventDefault());
          craftGridEl.appendChild(btn);
        }

        const matched = matchCraftingGrid(slice, gSize);
        fillSlotDOM(craftOutputBtn, matched ? matched.output : null);

        recipeBookEl.innerHTML = "";
        RECIPES.forEach((rec) => {
          const needs3x3 = rec.minGrid > gSize;
          const hasMat = rec.ingredients.every((ing) => countItemInInv(ing.id) >= ing.count);
          const canDo = !needs3x3 && hasMat;

          const row = document.createElement("div");
          row.className = "mc-recipe-item";
          row.innerHTML = `
            <div style="display:flex;align-items:center;gap:8px;min-width:0;">
              <img src="${iconUrls[rec.output.id]}" alt="${rec.name}" />
              <div style="min-width:0;">
                <div style="font-size:0.77rem;font-weight:700;color:#f8fafc;">${rec.name}</div>
                <div style="font-size:0.67rem;color:#94a3b8;">${rec.desc}</div>
                ${needs3x3 ? `<div style="font-size:0.64rem;color:#fbbf24;">⚠️ Çalışma Masası (3x3) Gerekir</div>` : ""}
              </div>
            </div>
            <button type="button" class="mc-btn ${canDo ? "mc-btn-green" : ""}" ${canDo ? "" : "disabled"} style="opacity:${canDo ? 1 : 0.42};flex-shrink:0;">Üret</button>
          `;
          row.querySelector("button").addEventListener("click", () => {
            if (!canDo) return;
            rec.ingredients.forEach((ing) => consumeFromInventory(ing.id, ing.count));
            addItemToInventory(rec.output.id, rec.output.count);
            playMcSound("craft");
            score += 15;
            onScore(score);
            showNote(`🛠️ ${rec.name} üretildi!`);
            renderCraftModalUI();
          });
          recipeBookEl.appendChild(row);
        });
      }

      if (isChest && activeChestKey) {
        if (!chestsData[activeChestKey]) {
          chestsData[activeChestKey] = Array.from({ length: 27 }, () => null);
        }
        const chestArr = chestsData[activeChestKey];
        chestGridEl.innerHTML = "";
        for (let i = 0; i < 27; i++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "mc-slot";
          fillSlotDOM(btn, chestArr[i]);
          btn.addEventListener("mousedown", (e) => handleSlotClick(chestArr, i, e));
          btn.addEventListener("contextmenu", (e) => e.preventDefault());
          chestGridEl.appendChild(btn);
        }
      }

      if (isFurnace) {
        const smelts = [
          {
            title: "🔩 Ham Demiri Erit → Demir Külçesi",
            inId: ITEM.RAW_IRON, inCnt: 1,
            fuelIds: [ITEM.COAL, ITEM.OAK_LOG, ITEM.PLANKS],
            outId: ITEM.IRON_INGOT, outCnt: 1
          },
          {
            title: "🪙 Ham Altını Erit → Altın Külçesi",
            inId: ITEM.RAW_GOLD, inCnt: 1,
            fuelIds: [ITEM.COAL, ITEM.OAK_LOG, ITEM.PLANKS],
            outId: ITEM.GOLD_INGOT, outCnt: 1
          },
          {
            title: "🍖 Çiğ Eti Pişir → Pişmiş Et (+8 Açlık, +3 Can)",
            inId: ITEM.RAW_MEAT, inCnt: 1,
            fuelIds: [ITEM.COAL, ITEM.OAK_LOG, ITEM.PLANKS],
            outId: ITEM.COOKED_MEAT, outCnt: 1
          },
          {
            title: "🪨 Odun Kütüğünden Odun Kömürü Üret → 2 Kömür",
            inId: ITEM.OAK_LOG, inCnt: 1,
            fuelIds: [ITEM.PLANKS, ITEM.STICK],
            outId: ITEM.COAL, outCnt: 2
          },
          {
            title: "🪟 Kumu Erit → Cam Blok (Pencere Camı)",
            inId: ITEM.SAND, inCnt: 1,
            fuelIds: [ITEM.COAL, ITEM.OAK_LOG, ITEM.PLANKS],
            outId: ITEM.GLASS, outCnt: 1
          }
        ];

        furnaceActionsEl.innerHTML = "";
        smelts.forEach((sm) => {
          const hasInput = countItemInInv(sm.inId) >= sm.inCnt;
          const availFuel = sm.fuelIds.find((fid) => countItemInInv(fid) >= 1);
          const ok = hasInput && Boolean(availFuel);
          const line = document.createElement("div");
          line.className = "mc-recipe-item";
          line.innerHTML = `
            <div style="display:flex;align-items:center;gap:8px;">
              <img src="${iconUrls[sm.outId]}" alt="" />
              <span style="font-size:0.78rem;font-weight:700;">${sm.title}</span>
            </div>
            <button type="button" class="mc-btn ${ok ? "mc-btn-amber" : ""}" ${ok ? "" : "disabled"} style="opacity:${ok ? 1 : 0.45};">🔥 Pişir</button>
          `;
          line.querySelector("button").addEventListener("click", () => {
            if (!ok) return;
            consumeFromInventory(sm.inId, sm.inCnt);
            consumeFromInventory(availFuel, 1);
            addItemToInventory(sm.outId, sm.outCnt);
            playMcSound("craft");
            score += 20;
            onScore(score);
            showNote("🔥 Fırında pişirildi!");
            renderCraftModalUI();
          });
          furnaceActionsEl.appendChild(line);
        });
      }

      if (isTrade && activeVillagerInfo) {
        const prof = activeVillagerInfo.profession || "farmer";
        const offers = VILLAGER_TRADES[prof] || VILLAGER_TRADES.farmer;
        traderHeadingEl.textContent = `🤝 ${activeVillagerInfo.title?.replace(" (Sağ Tık)", "") || "Köylü"} — Teklifler`;
        emeraldCountBadge.textContent = `💚 Zümrüt: ${countItemInInv(ITEM.EMERALD)}`;

        tradeListEl.innerHTML = "";
        offers.forEach((of) => {
          const haveCnt = countItemInInv(of.giveId);
          const canBuy = DIFFICULTIES[difficultyId].creative || haveCnt >= of.giveCnt;

          const row = document.createElement("div");
          row.className = "mc-recipe-item";
          row.innerHTML = `
            <div style="display:flex;align-items:center;gap:8px;min-width:0;">
              <img src="${iconUrls[of.giveId]}" alt="" />
              <span style="font-size:0.74rem;color:#cbd5e1;">x${of.giveCnt}</span>
              <span style="color:#4ade80;font-weight:800;">➔</span>
              <img src="${iconUrls[of.getId]}" alt="" />
              <span style="font-size:0.78rem;font-weight:700;color:#f8fafc;">${of.label}</span>
            </div>
            <button type="button" class="mc-btn ${canBuy ? "mc-btn-green" : ""}" ${canBuy ? "" : "disabled"} style="opacity:${canBuy ? 1 : 0.42};flex-shrink:0;">
              🤝 Takas Et
            </button>
          `;
          row.querySelector("button").addEventListener("click", () => {
            if (!canBuy) return;
            if (!DIFFICULTIES[difficultyId].creative) {
              consumeFromInventory(of.giveId, of.giveCnt);
            }
            addItemToInventory(of.getId, of.getCnt);
            playMcSound("villager");
            playMcSound("craft");
            score += 25;
            onScore(score);
            if (window.BoyzxinProgression) window.BoyzxinProgression.addXP(15);
            showNote(`🤝 Ticaret başarılı: ${ITEMS_META[of.getId]?.name} (+${of.getCnt})`);
            renderCraftModalUI();
          });
          tradeListEl.appendChild(row);
        });
      }

      // Çanta (9..35)
      backpackGridEl.innerHTML = "";
      for (let i = 9; i < 36; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mc-slot";
        fillSlotDOM(btn, invSlots[i]);
        btn.addEventListener("mousedown", (e) => handleSlotClick(invSlots, i, e));
        btn.addEventListener("contextmenu", (e) => e.preventDefault());
        backpackGridEl.appendChild(btn);
      }

      // Modal Hotbar (0..8)
      modalHotbarGridEl.innerHTML = "";
      for (let i = 0; i < 9; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `mc-slot${i === selectedHotbar ? " selected" : ""}`;
        fillSlotDOM(btn, invSlots[i], String(i + 1));
        btn.addEventListener("mousedown", (e) => handleSlotClick(invSlots, i, e));
        btn.addEventListener("contextmenu", (e) => e.preventDefault());
        modalHotbarGridEl.appendChild(btn);
      }
    }

    craftOutputBtn.addEventListener("mousedown", (e) => {
      e.preventDefault();
      const gSize = modalMode === "craft3" ? 3 : 2;
      const matched = matchCraftingGrid(craftSlots.slice(0, gSize * gSize), gSize);
      if (!matched) return;
      for (let i = 0; i < gSize * gSize; i++) {
        if (craftSlots[i]) {
          craftSlots[i].count--;
          if (craftSlots[i].count <= 0) craftSlots[i] = null;
        }
      }
      addItemToInventory(matched.output.id, matched.output.count);
      playMcSound("craft");
      score += 15;
      onScore(score);
      showNote(`🛠️ ${matched.name} üretildi!`);
      renderCraftModalUI();
    });

    // Envanter açıkken pencere dışına tıklanınca eldeki eşyayı 3D dünyaya fırlat!
    craftOverlay.addEventListener("mousedown", (e) => {
      if (e.target === craftOverlay && cursorSlot && cursorSlot.count > 0) {
        e.preventDefault();
        const dumpAll = e.button === 0;
        const cnt = dumpAll ? cursorSlot.count : 1;
        const id = cursorSlot.id;
        cursorSlot.count -= cnt;
        if (cursorSlot.count <= 0) cursorSlot = null;
        syncCursorFloat();
        throwItemForward(id, cnt);
        renderCraftModalUI();
      }
    });
    craftOverlay.addEventListener("contextmenu", (e) => e.preventDefault());

    function returnCraftItemsToInventory() {
      for (let i = 0; i < craftSlots.length; i++) {
        if (craftSlots[i] && craftSlots[i].count > 0) {
          addItemToInventory(craftSlots[i].id, craftSlots[i].count);
          craftSlots[i] = null;
        }
      }
      if (cursorSlot && cursorSlot.count > 0) {
        addItemToInventory(cursorSlot.id, cursorSlot.count);
        cursorSlot = null;
        syncCursorFloat();
      }
    }

    let uiState = "pause";

    function safePointerLock() {
      try {
        const p = canvas.requestPointerLock?.();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch {}
    }

    function openModalMode(mode, chestKey = null) {
      returnCraftItemsToInventory();
      modalMode = mode;
      activeChestKey = chestKey;
      uiState = "craft";
      pauseOverlay.classList.remove("open");
      craftOverlay.classList.add("open");
      if (document.pointerLockElement === canvas) document.exitPointerLock?.();
      renderCraftModalUI();
    }

    function closeCraftUI() {
      returnCraftItemsToInventory();
      activeChestKey = null;
      craftOverlay.classList.remove("open");
      uiState = "playing";
      renderHotbarUI();
      refreshViewmodelMesh();
      safePointerLock();
    }

    function openPauseUI() {
      returnCraftItemsToInventory();
      craftOverlay.classList.remove("open");
      pauseOverlay.classList.add("open");
      uiState = "pause";
      if (document.pointerLockElement === canvas) document.exitPointerLock?.();
      renderPauseUI();
    }

    function resumePlaying() {
      returnCraftItemsToInventory();
      craftOverlay.classList.remove("open");
      pauseOverlay.classList.remove("open");
      uiState = "playing";
      safePointerLock();
    }

    // ==================== FİZİK, RAYCAST, BLOK KIRMA & ÖZEL BLOK ETKİLEŞİMLERİ ====================
    const keys = {};
    let leftMouseHeld = false;
    let lastSpaceTime = 0;
    let walkBobPhase = 0;
    let stepSoundTimer = 0;
    let swingPhase = 0;
    let miningState = { key: "", progress: 0, hitSoundCd: 0 };

    function isNightTime() {
      return dayTime >= 0.625 && dayTime < 0.985;
    }

    function findSafeSpawnY(x, z) {
      let y = WY - 2;
      while (y > 2 && !isSolidAt(Math.floor(x), y, Math.floor(z))) y--;
      return y + 1.05;
    }

    function collidesAABB(px, py, pz) {
      const r = 0.29;
      const h = 1.74;
      const x0 = Math.floor(px - r);
      const x1 = Math.floor(px + r);
      const y0 = Math.floor(py + 0.001);
      const y1 = Math.floor(py + h);
      const z0 = Math.floor(pz - r);
      const z1 = Math.floor(pz + r);

      for (let x = x0; x <= x1; x++) {
        for (let y = y0; y <= y1; y++) {
          for (let z = z0; z <= z1; z++) {
            if (x < 0 || x >= WX || z < 0 || z >= WZ || y < 0) return true;
            if (isSolidAt(x, y, z, py)) return true;
          }
        }
      }
      return false;
    }

    function raycastTargetBlock(maxDist = 5.8) {
      const dir = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation).normalize();
      const ox = camera.position.x, oy = camera.position.y, oz = camera.position.z;

      let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
      const stepX = dir.x >= 0 ? 1 : -1;
      const stepY = dir.y >= 0 ? 1 : -1;
      const stepZ = dir.z >= 0 ? 1 : -1;

      const tDeltaX = dir.x !== 0 ? Math.abs(1 / dir.x) : 1e9;
      const tDeltaY = dir.y !== 0 ? Math.abs(1 / dir.y) : 1e9;
      const tDeltaZ = dir.z !== 0 ? Math.abs(1 / dir.z) : 1e9;

      let tMaxX = dir.x >= 0 ? (x + 1 - ox) * tDeltaX : (ox - x) * tDeltaX;
      let tMaxY = dir.y >= 0 ? (y + 1 - oy) * tDeltaY : (oy - y) * tDeltaY;
      let tMaxZ = dir.z >= 0 ? (z + 1 - oz) * tDeltaZ : (oz - z) * tDeltaZ;

      let nx = 0, ny = 0, nz = 0;
      let dist = 0;

      while (dist <= maxDist) {
        const b = getBlock(x, y, z);
        if (isTargetableBlock(b)) {
          return { x, y, z, nx, ny, nz, blockId: b };
        }
        if (tMaxX < tMaxY) {
          if (tMaxX < tMaxZ) {
            dist = tMaxX; tMaxX += tDeltaX; x += stepX;
            nx = -stepX; ny = 0; nz = 0;
          } else {
            dist = tMaxZ; tMaxZ += tDeltaZ; z += stepZ;
            nx = 0; ny = 0; nz = -stepZ;
          }
        } else {
          if (tMaxY < tMaxZ) {
            dist = tMaxY; tMaxY += tDeltaY; y += stepY;
            nx = 0; ny = -stepY; nz = 0;
          } else {
            dist = tMaxZ; tMaxZ += tDeltaZ; z += stepZ;
            nx = 0; ny = 0; nz = -stepZ;
          }
        }
      }
      return null;
    }

    function setBlockWithEdit(x, y, z, id) {
      if (x < 0 || x >= WX || y <= 0 || y >= WY || z < 0 || z >= WZ) return false;
      setBlockRaw(x, y, z, id);
      editsMap[`${x},${y},${z}`] = id;
      markChunkDirty(x, z);
      return true;
    }

    function breakBlockProperly(bx, by, bz) {
      const id = getBlock(bx, by, bz);
      if (id === 0) return;
      const meta = ITEMS_META[id];
      if (!meta || meta.unbreakable) return;

      const key = `${bx},${by},${bz}`;

      // Yatak kırılırsa iki parçayı birden kaldır
      if (id === ITEM.BED_FOOT || id === ITEM.BED_HEAD) {
        const info = bedsMap[key];
        setBlockWithEdit(bx, by, bz, 0);
        delete bedsMap[key];
        if (info && info.partnerKey) {
          const [px, py, pz] = info.partnerKey.split(",").map(Number);
          setBlockWithEdit(px, py, pz, 0);
          delete bedsMap[info.partnerKey];
        }
      } else if (id === ITEM.DOOR_LOWER || id === ITEM.DOOR_UPPER) {
        const lowerY = id === ITEM.DOOR_UPPER ? by - 1 : by;
        setBlockWithEdit(bx, lowerY, bz, 0);
        setBlockWithEdit(bx, lowerY + 1, bz, 0);
        delete doorsMap[`${bx},${lowerY},${bz}`];
        rebuildSpecialMeshes();
      } else if (id === ITEM.TORCH) {
        setBlockWithEdit(bx, by, bz, 0);
        delete torchesMap[key];
        rebuildSpecialMeshes();
      } else if (id === ITEM.FENCE || id === ITEM.WHEAT_CROP) {
        setBlockWithEdit(bx, by, bz, 0);
        rebuildSpecialMeshes();
        if (id === ITEM.WHEAT_CROP && !DIFFICULTIES[difficultyId].creative) {
          addItemToInventory(ITEM.WHEAT, 1); // Ekstra 1 Buğday (toplam 2 Buğday verir!)
        }
      } else if (id === ITEM.CHEST) {
        const stored = chestsData[key];
        if (Array.isArray(stored)) {
          stored.forEach((st) => {
            if (st && st.count > 0) {
              entities.spawnDroppedItem({
                x: bx + 0.5, y: by + 0.5, z: bz + 0.5,
                itemId: st.id, count: st.count,
                vx: (Math.random() - 0.5) * 3, vy: 3, vz: (Math.random() - 0.5) * 3,
                pickupDelay: 0.25
              });
            }
          });
          delete chestsData[key];
        }
        setBlockWithEdit(bx, by, bz, 0);
      } else {
        setBlockWithEdit(bx, by, bz, 0);
      }

      spawnBreakParticles(bx, by, bz, id);
      playMcSound("break", meta.soundMat || "stone");

      if (!DIFFICULTIES[difficultyId].creative && meta.dropId) {
        // Kırılan bloğu envantere ekle (doluysa 3D olarak yere düşür!)
        if (!addItemToInventory(meta.dropId, 1)) {
          entities.spawnDroppedItem({
            x: bx + 0.5, y: by + 0.4, z: bz + 0.5,
            itemId: meta.dropId, count: 1, pickupDelay: 0.15
          });
        }
      }

      score +=
        id === ITEM.DIAMOND_ORE ? 60 :
        id === ITEM.EMERALD_ORE ? 50 :
        id === ITEM.GOLD_ORE ? 35 :
        id === ITEM.IRON_ORE ? 20 :
        id === ITEM.COAL_ORE ? 12 :
        id === ITEM.STONE ? 8 : 5;
      if (id === ITEM.DIAMOND_ORE && window.BoyzxinProgression) {
        window.BoyzxinProgression.addXP(35);
        showNote("💎 ELMAS BULDUNUZ! +60 Skor & +35 XP");
      }
      onScore(score);
    }

    function triggerSwing() {
      if (swingPhase <= 0.05) swingPhase = 1.0;
    }

    function getMiningDuration(blockId) {
      const meta = ITEMS_META[blockId];
      if (!meta || meta.unbreakable) return Infinity;
      const diff = DIFFICULTIES[difficultyId];
      if (diff.creative) return 0.11;

      let speed = diff.breakMult;
      const held = invSlots[selectedHotbar];
      const heldMeta = held && held.count > 0 ? ITEMS_META[held.id] : null;
      if (heldMeta && heldMeta.toolType && heldMeta.toolType === meta.prefTool) {
        speed *= heldMeta.speedMult;
      }
      return Math.max(0.08, meta.hardness / speed);
    }

    function getHeldAttackDamage() {
      const held = invSlots[selectedHotbar];
      const meta = held && held.count > 0 ? ITEMS_META[held.id] : null;
      return meta && meta.attackDmg ? meta.attackDmg : 2.0;
    }

    function tryEatHeldFood() {
      const slot = invSlots[selectedHotbar];
      if (!slot || slot.count <= 0) return false;
      const meta = ITEMS_META[slot.id];
      if (!meta || !meta.foodRestore) return false;
      if (hunger >= 20 && health >= 20) {
        showNote("🍗 Karnınız tok!");
        return true;
      }

      hunger = Math.min(20, hunger + meta.foodRestore);
      if (meta.healRestore) health = Math.min(20, health + meta.healRestore);
      if (!DIFFICULTIES[difficultyId].creative) {
        slot.count--;
        if (slot.count <= 0) invSlots[selectedHotbar] = null;
      }
      playMcSound("eat");
      triggerSwing();
      renderVitalsUI();
      renderHotbarUI();
      refreshViewmodelMesh();
      showNote(`🍖 Afiyet olsun! (+${meta.foodRestore} Açlık)`);
      return true;
    }

    function getFacingCardinal() {
      const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, player.yaw, 0, "YXZ"));
      if (Math.abs(dir.x) > Math.abs(dir.z)) {
        return dir.x > 0 ? { dx: 1, dz: 0, rot: 1 } : { dx: -1, dz: 0, rot: 3 };
      }
      return dir.z > 0 ? { dx: 0, dz: 1, rot: 0 } : { dx: 0, dz: -1, rot: 2 };
    }

    function handleRightClickAction() {
      // 0. Önce Köylü NPC (Ticaret) veya Koyun/İnek (Buğday ile Besleme) Kontrolü!
      const lookDir = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation).normalize();
      const curSlot = invSlots[selectedHotbar];
      const curItemId = curSlot && curSlot.count > 0 ? curSlot.id : 0;
      const entityAct = entities.tryPlayerInteractEntity(camera.position, lookDir, curItemId);

      if (entityAct) {
        if (entityAct.action === "trade") {
          activeVillagerInfo = entityAct;
          openModalMode("trade");
          return;
        }
        if (entityAct.action === "golem_repaired") {
          triggerSwing();
          if (!DIFFICULTIES[difficultyId].creative && curSlot) {
            curSlot.count--;
            if (curSlot.count <= 0) invSlots[selectedHotbar] = null;
          }
          score += 20;
          onScore(score);
          if (window.BoyzxinProgression) window.BoyzxinProgression.addXP(12);
          renderHotbarUI();
          refreshViewmodelMesh();
          showNote(`🛡️ Demir Golem onarıldı! Can: ${entityAct.hp}/${entityAct.maxHp} (+20 Skor)`);
          return;
        }
        if (entityAct.action === "golem_status") {
          triggerSwing();
          showNote(`🛡️ Demir Golem • Can: ${entityAct.hp}/${entityAct.maxHp} • Avlanan Zombi: ${entityAct.kills} (Onarmak için elinize 🔩 Demir Külçesi alın)`);
          return;
        }
        if (entityAct.action === "fed") {
          triggerSwing();
          if (!DIFFICULTIES[difficultyId].creative && curSlot) {
            curSlot.count--;
            if (curSlot.count <= 0) invSlots[selectedHotbar] = null;
          }
          const pts = entityAct.spawnedBaby ? 40 : 18;
          score += pts;
          onScore(score);
          if (window.BoyzxinProgression) window.BoyzxinProgression.addXP(entityAct.spawnedBaby ? 25 : 10);
          renderHotbarUI();
          refreshViewmodelMesh();
          showNote(
            entityAct.spawnedBaby
              ? `💕 Harika! Yavru ${entityAct.mobType === "cow" ? "buzağı" : "kuzu"} dünyaya geldi! (+${pts} Skor)`
              : "💕 Hayvan beslendi! (Bir kez daha veya eşini beslerseniz yavru doğar)"
          );
          return;
        }
      }

      const hit = raycastTargetBlock();

      // 1. Önce Etkileşimli Blok Kontrolü (Shift basılı değilse)
      if (hit && !keys["shift"]) {
        if (hit.blockId === ITEM.CRAFTING_TABLE) {
          openModalMode("craft3");
          return;
        }
        if (hit.blockId === ITEM.CHEST) {
          openModalMode("chest", `${hit.x},${hit.y},${hit.z}`);
          return;
        }
        if (hit.blockId === ITEM.FURNACE) {
          openModalMode("furnace");
          return;
        }
        if (hit.blockId === ITEM.DOOR_LOWER || hit.blockId === ITEM.DOOR_UPPER) {
          const lowerY = hit.blockId === ITEM.DOOR_UPPER ? hit.y - 1 : hit.y;
          const dKey = `${hit.x},${lowerY},${hit.z}`;
          if (doorsMap[dKey]) {
            doorsMap[dKey].open = !doorsMap[dKey].open;
            if (doorsMap[dKey].hinge) {
              doorsMap[dKey].hinge.rotation.y = doorsMap[dKey].open ? Math.PI / 2 : 0;
            }
            playMcSound("door");
            triggerSwing();
          }
          return;
        }
        if (hit.blockId === ITEM.BED_FOOT || hit.blockId === ITEM.BED_HEAD) {
          spawnPoint = { x: hit.x + 0.5, y: hit.y + 1.05, z: hit.z + 0.5 };
          if (dayTime >= 0.55 || dayTime < 0.04) {
            dayTime = 0.06; // Sabahı getir!
            health = Math.min(20, health + 8);
            renderVitalsUI();
            saveLocal(true);
            showNote("☀️ Uyudunuz ve gün aydınlandı! Doğma noktası kaydedildi.");
          } else {
            saveLocal(true);
            showNote("🛏️ Doğma noktası kaydedildi! (Sadece akşam/gece uyuyabilirsiniz)");
          }
          return;
        }
      }

      // 2. Elde Zırh Varsa Kuşan, Yiyecek Varsa Ye
      const heldSlot = invSlots[selectedHotbar];
      const heldMeta = heldSlot && heldSlot.count > 0 ? ITEMS_META[heldSlot.id] : null;
      if (heldMeta && heldMeta.armorReduction) {
        const prevArmor = equippedArmorId;
        equippedArmorId = heldSlot.id;
        if (!DIFFICULTIES[difficultyId].creative) {
          heldSlot.count--;
          if (heldSlot.count <= 0) invSlots[selectedHotbar] = null;
          if (prevArmor) addItemToInventory(prevArmor, 1);
        }
        playMcSound("craft");
        renderVitalsUI();
        renderHotbarUI();
        refreshViewmodelMesh();
        showNote(`🛡️ ${heldMeta.armorTier} kuşanıldı! (%${Math.round(heldMeta.armorReduction * 100)} koruma)`);
        return;
      }

      if (tryEatHeldFood()) return;

      if (!hit || (hit.nx === 0 && hit.ny === 0 && hit.nz === 0)) return;
      const slot = invSlots[selectedHotbar];
      if (!slot || slot.count <= 0) return;
      const meta = ITEMS_META[slot.id];
      if (!meta) return;

      const tx = hit.x + hit.nx;
      const ty = hit.y + hit.ny;
      const tz = hit.z + hit.nz;
      if (tx < 0 || tx >= WX || ty <= 0 || ty >= WY - 1 || tz < 0 || tz >= WZ) return;

      // 3. Yatak Yerleştirme (2 Blok Uzunluk)
      if (meta.placesSpecial === "bed") {
        const f = getFacingCardinal();
        const hx = tx + f.dx;
        const hz = tz + f.dz;
        if (hx < 0 || hx >= WX || hz < 0 || hz >= WZ) return;
        if (getBlock(tx, ty, tz) !== 0 || getBlock(hx, ty, hz) !== 0) {
          showNote("⚠️ Yatak için 2 blokluk boş alan gerekli!");
          return;
        }
        if (!isSolidAt(tx, ty - 1, tz) || !isSolidAt(hx, ty - 1, hz)) return;

        const footKey = `${tx},${ty},${tz}`;
        const headKey = `${hx},${ty},${hz}`;
        bedsMap[footKey] = { partnerKey: headKey, isHead: false };
        bedsMap[headKey] = { partnerKey: footKey, isHead: true };
        setBlockWithEdit(tx, ty, tz, ITEM.BED_FOOT);
        setBlockWithEdit(hx, ty, hz, ITEM.BED_HEAD);

        playMcSound("place", "wood");
        triggerSwing();
        if (!DIFFICULTIES[difficultyId].creative) {
          slot.count--;
          if (slot.count <= 0) invSlots[selectedHotbar] = null;
        }
        renderHotbarUI();
        refreshViewmodelMesh();
        return;
      }

      // 4. Tahta Kapı Yerleştirme (2 Blok Yükseklik)
      if (meta.placesSpecial === "door") {
        if (getBlock(tx, ty, tz) !== 0 || getBlock(tx, ty + 1, tz) !== 0) {
          showNote("⚠️ Kapı için 2 blok yüksekliğinde boşluk gerekli!");
          return;
        }
        const f = getFacingCardinal();
        doorsMap[`${tx},${ty},${tz}`] = { x: tx, y: ty, z: tz, facing: f.rot, open: false };
        setBlockWithEdit(tx, ty, tz, ITEM.DOOR_LOWER);
        setBlockWithEdit(tx, ty + 1, tz, ITEM.DOOR_UPPER);
        rebuildSpecialMeshes();
        playMcSound("place", "wood");
        triggerSwing();
        if (!DIFFICULTIES[difficultyId].creative) {
          slot.count--;
          if (slot.count <= 0) invSlots[selectedHotbar] = null;
        }
        renderHotbarUI();
        refreshViewmodelMesh();
        return;
      }

      // 5. Meşale Yerleştirme (Zemine veya Duvara, Gerçek PointLight Yayarak!)
      if (slot.id === ITEM.TORCH) {
        if (hit.ny < 0) return; // Tavana meşale asılmaz
        if (getBlock(tx, ty, tz) !== 0) return;
        torchesMap[`${tx},${ty},${tz}`] = { x: tx, y: ty, z: tz, nx: hit.nx, ny: hit.ny, nz: hit.nz };
        setBlockWithEdit(tx, ty, tz, ITEM.TORCH);
        rebuildSpecialMeshes();
        playMcSound("place", "wood");
        triggerSwing();
        if (!DIFFICULTIES[difficultyId].creative) {
          slot.count--;
          if (slot.count <= 0) invSlots[selectedHotbar] = null;
        }
        renderHotbarUI();
        refreshViewmodelMesh();
        return;
      }

      // 6. Standart Blok Koyma
      if (!meta.isBlock) return;
      if (isSolidAt(tx, ty, tz)) return;

      const prev = getBlock(tx, ty, tz);
      setBlockRaw(tx, ty, tz, slot.id);
      if (collidesAABB(player.x, player.y, player.z)) {
        setBlockRaw(tx, ty, tz, prev);
        return;
      }

      setBlockWithEdit(tx, ty, tz, slot.id);
      if (slot.id === ITEM.FENCE || getBlock(tx + 1, ty, tz) === ITEM.FENCE || getBlock(tx - 1, ty, tz) === ITEM.FENCE || getBlock(tx, ty, tz + 1) === ITEM.FENCE || getBlock(tx, ty, tz - 1) === ITEM.FENCE) {
        rebuildSpecialMeshes();
      }
      playMcSound("place", meta.soundMat || "stone");
      triggerSwing();

      if (!DIFFICULTIES[difficultyId].creative) {
        slot.count--;
        if (slot.count <= 0) invSlots[selectedHotbar] = null;
      }
      score += 4;
      onScore(score);
      renderHotbarUI();
      refreshViewmodelMesh();
    }

    // ==================== PC'YE DÜNYA KAYDETME / YÜKLEME ====================
    function serializeWorld() {
      const cleanDoors = {};
      Object.entries(doorsMap).forEach(([k, d]) => {
        cleanDoors[k] = { x: d.x, y: d.y, z: d.z, facing: d.facing, open: d.open };
      });
      const cleanTorches = {};
      Object.entries(torchesMap).forEach(([k, t]) => {
        cleanTorches[k] = { x: t.x, y: t.y, z: t.z, nx: t.nx, ny: t.ny, nz: t.nz };
      });

      return {
        format: "boyzxin-mc-three-v3",
        savedAt: new Date().toISOString(),
        worldName: worldName || "minecraft-dunyam",
        seed: worldSeed,
        difficulty: difficultyId,
        score,
        dayTime,
        health,
        hunger,
        equippedArmorId,
        spawnPoint,
        selectedHotbar,
        invSlots,
        doors: cleanDoors,
        torches: cleanTorches,
        beds: bedsMap,
        chests: chestsData,
        player: {
          x: Number(player.x.toFixed(2)),
          y: Number(player.y.toFixed(2)),
          z: Number(player.z.toFixed(2)),
          yaw: Number(player.yaw.toFixed(3)),
          pitch: Number(player.pitch.toFixed(3)),
          flying: player.flying
        },
        edits: editsMap
      };
    }

    function saveLocal(silent = false) {
      try {
        localStorage.setItem(LS_SAVE, JSON.stringify(serializeWorld()));
        if (!silent) showNote("💾 Dünya tarayıcıya kaydedildi!");
      } catch {}
    }

    function exportToPC() {
      saveLocal(true);
      const blob = new Blob([JSON.stringify(serializeWorld(), null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const safeName = (worldName || "minecraft-dunyam").replace(/[^a-zA-Z0-9_-]/g, "-");
      const a = document.createElement("a");
      a.href = url;
      a.download = `${safeName}.boyzworld.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showNote(`📥 "${safeName}.boyzworld.json" bilgisayarınıza indirildi!`);
    }

    function loadWorldState(data) {
      if (!data || typeof data.seed !== "number") return false;
      entities.clearAll();
      worldSeed = data.seed;
      worldName = data.worldName || "minecraft-dunyam";
      difficultyId = DIFFICULTIES[data.difficulty] ? data.difficulty : "survival_normal";
      score = Number(data.score) || 0;
      dayTime = Number.isFinite(data.dayTime) ? data.dayTime : 0.14;
      health = Number.isFinite(data.health) ? data.health : 20;
      hunger = Number.isFinite(data.hunger) ? data.hunger : 20;
      equippedArmorId = Number.isFinite(data.equippedArmorId) ? data.equippedArmorId : 0;
      selectedHotbar = Number.isFinite(data.selectedHotbar) ? data.selectedHotbar : 0;

      generateWorldTerrain(worldSeed);
      lastVillageInfo = buildVillageStructures();
      editsMap = {};
      if (data.edits && typeof data.edits === "object") {
        Object.entries(data.edits).forEach(([k, val]) => {
          const [x, y, z] = k.split(",").map(Number);
          if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
            setBlockRaw(x, y, z, Number(val) || 0);
            editsMap[k] = Number(val) || 0;
          }
        });
      }

      if (data.doors && typeof data.doors === "object") doorsMap = { ...doorsMap, ...data.doors };
      if (data.torches && typeof data.torches === "object") torchesMap = { ...torchesMap, ...data.torches };
      if (data.beds && typeof data.beds === "object") bedsMap = { ...bedsMap, ...data.beds };
      if (data.chests && typeof data.chests === "object") chestsData = { ...chestsData, ...data.chests };
      rebuildSpecialMeshes();
      chunks.forEach((c) => { c.dirty = true; });

      if (Array.isArray(data.invSlots) && data.invSlots.length === 36) {
        invSlots = data.invSlots;
      } else {
        setupStarterInventory(difficultyId);
      }

      if (data.player) {
        player.x = Number(data.player.x) || WX / 2 + 0.5;
        player.z = Number(data.player.z) || WZ / 2 + 0.5;
        player.y = Number(data.player.y) || findSafeSpawnY(player.x, player.z);
        player.yaw = Number(data.player.yaw) || 0.4;
        player.pitch = Number(data.player.pitch) || -0.18;
        player.flying = Boolean(data.player.flying) && DIFFICULTIES[difficultyId].creative;
      }
      spawnPoint = data.spawnPoint || { x: player.x, y: player.y, z: player.z };
      entities.populateVillageEntities(lastVillageInfo);
      entities.spawnInitialSheep(player);

      onScore(score);
      renderVitalsUI();
      renderHotbarUI();
      refreshViewmodelMesh();
      renderPauseUI();
      return true;
    }

    function createNewWorld(seed = Math.floor(10000 + Math.random() * 900000)) {
      entities.clearAll();
      worldSeed = seed;
      editsMap = {};
      doorsMap = {};
      torchesMap = {};
      bedsMap = {};
      chestsData = {};
      rebuildSpecialMeshes();

      score = 0;
      dayTime = 0.14;
      health = 20;
      hunger = 20;
      equippedArmorId = 0;
      generateWorldTerrain(worldSeed);
      lastVillageInfo = buildVillageStructures();
      rebuildSpecialMeshes();
      setupStarterInventory(difficultyId);

      // Oyuncuyu doğrudan Köy Giriş Yolunda, Evlere, Kuyuya, Ağıla ve Tarlaya Bakacak Şekilde Doğur!
      player.x = 33.5;
      player.z = 43.5;
      player.y = lastVillageInfo.baseY + 1.05;
      player.yaw = 0.0;
      player.pitch = -0.06;
      player.vx = 0; player.vy = 0; player.vz = 0;
      player.knockVx = 0; player.knockVz = 0;
      player.flying = false;
      spawnPoint = { x: player.x, y: player.y, z: player.z };

      entities.populateVillageEntities(lastVillageInfo);
      entities.spawnInitialSheep(player);

      onScore(0);
      renderVitalsUI();
      renderHotbarUI();
      refreshViewmodelMesh();
      renderPauseUI();
      saveLocal(true);
    }

    function renderPauseUI() {
      worldNameInput.value = worldName;
      seedBadge.textContent = `Seed: #${worldSeed}`;
      diffButtonsEl.innerHTML = "";
      Object.values(DIFFICULTIES).forEach((d) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `mc-btn ${d.id === difficultyId ? "mc-btn-green" : ""}`;
        btn.style.cssText = "padding:8px 10px;text-align:left;";
        btn.textContent = d.label;
        btn.addEventListener("click", () => {
          const prevCreative = DIFFICULTIES[difficultyId].creative;
          difficultyId = d.id;
          if (!d.creative) player.flying = false;
          if (d.creative && !prevCreative) setupStarterInventory("creative");
          renderPauseUI();
          renderVitalsUI();
          renderHotbarUI();
          refreshViewmodelMesh();
          saveLocal(true);
        });
        diffButtonsEl.appendChild(btn);
      });
      diffInfoEl.textContent = DIFFICULTIES[difficultyId].desc;
    }

    // ==================== KULLANICI GİRDİLERİ ====================
    worldNameInput.addEventListener("input", (e) => {
      worldName = e.target.value.trim() || "minecraft-dunyam";
    });

    pauseOverlay.querySelectorAll("[data-settime]").forEach((btn) => {
      btn.addEventListener("click", () => {
        dayTime = parseFloat(btn.dataset.settime) || 0.18;
        showNote("🕒 Gökyüzü saati güncellendi!");
      });
    });

    root.querySelector("#mcOpenInvBtn").addEventListener("click", () => openModalMode("craft2"));
    root.querySelector("#mcDropBtn").addEventListener("click", () => dropSelectedItem(false));
    root.querySelector("#mcThrowCursorBtn").addEventListener("click", () => dropSelectedItem(false));
    root.querySelector("#mcCloseCraftBtn").addEventListener("click", closeCraftUI);
    root.querySelector("#mcQuickSaveBtn").addEventListener("click", () => saveLocal(false));
    root.querySelector("#mcExportPcBtn").addEventListener("click", exportToPC);
    root.querySelector("#mcOpenMenuBtn").addEventListener("click", openPauseUI);
    root.querySelector("#mcPlayResumeBtn").addEventListener("click", resumePlaying);
    root.querySelector("#mcMenuExportBtn").addEventListener("click", exportToPC);
    root.querySelector("#mcMenuImportBtn").addEventListener("click", () => importInput.click());
    root.querySelector("#mcNewWorldBtn").addEventListener("click", () => {
      worldName = worldNameInput.value.trim() || "minecraft-dunyam";
      createNewWorld();
      showNote("🌍 Yeni 3D dünya oluşturuldu!");
    });

    importInput.addEventListener("change", (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (loadWorldState(parsed)) {
            saveLocal(true);
            showNote(`📂 "${parsed.worldName || f.name}" dünyası yüklendi!`);
          } else {
            showNote("⚠️ Geçersiz dünya dosyası!");
          }
        } catch {
          showNote("⚠️ Dünya dosyası okunamadı!");
        }
      };
      reader.readAsText(f);
      importInput.value = "";
    });

    let dragLook = false;
    let lastMouse = { x: 0, y: 0 };

    function onMouseMove(e) {
      if (uiState === "craft") {
        cursorItemEl.style.left = `${e.clientX}px`;
        cursorItemEl.style.top = `${e.clientY}px`;
        return;
      }
      if (uiState !== "playing") return;

      if (document.pointerLockElement === canvas) {
        player.yaw -= e.movementX * 0.0024;
        player.pitch = Math.max(-1.52, Math.min(1.52, player.pitch - e.movementY * 0.0024));
      } else if (dragLook) {
        player.yaw -= (e.clientX - lastMouse.x) * 0.0045;
        player.pitch = Math.max(-1.52, Math.min(1.52, player.pitch - (e.clientY - lastMouse.y) * 0.0045));
        lastMouse = { x: e.clientX, y: e.clientY };
      }
    }

    function attemptMeleeOrStartMine() {
      triggerSwing();
      const lookDir = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation).normalize();
      const hitMob = entities.tryPlayerMeleeAttack(camera.position, lookDir, getHeldAttackDamage());
      if (!hitMob) {
        leftMouseHeld = true;
      }
    }

    function onMouseDown(e) {
      if (uiState !== "playing") return;
      if (document.pointerLockElement !== canvas) {
        safePointerLock();
        dragLook = true;
        lastMouse = { x: e.clientX, y: e.clientY };
      }
      if (e.button === 0) {
        attemptMeleeOrStartMine();
      } else if (e.button === 2) {
        handleRightClickAction();
      }
    }

    function onMouseUp(e) {
      if (e.button === 0) {
        leftMouseHeld = false;
        miningState.progress = 0;
        breakBar.style.display = "none";
        crackBox.visible = false;
      }
      dragLook = false;
    }

    canvas.addEventListener("mousedown", onMouseDown);
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener("wheel", (e) => {
      if (uiState !== "playing") return;
      e.preventDefault();
      selectedHotbar = (selectedHotbar + (e.deltaY > 0 ? 1 : 8)) % 9;
      renderHotbarUI();
      refreshViewmodelMesh();
    }, { passive: false });

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);

    function onKeyDown(e) {
      if (document.activeElement === worldNameInput) return;
      const k = e.key.toLowerCase();

      if (k === "e") {
        e.preventDefault();
        if (uiState === "craft") closeCraftUI();
        else if (uiState === "playing") openModalMode("craft2");
        return;
      }

      if (k === "q") {
        e.preventDefault();
        if (uiState === "playing" || uiState === "craft") {
          dropSelectedItem(e.ctrlKey);
        }
        return;
      }

      if (k === "escape" || k === "m") {
        if (uiState === "craft") closeCraftUI();
        else if (uiState === "playing") openPauseUI();
        return;
      }

      if (uiState !== "playing") return;

      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        e.preventDefault();
      }

      if (k >= "1" && k <= "9") {
        selectedHotbar = parseInt(k, 10) - 1;
        renderHotbarUI();
        refreshViewmodelMesh();
      }

      if (k === "f") {
        if (!keys["f"]) attemptMeleeOrStartMine();
        leftMouseHeld = true;
      }
      if (k === "r") handleRightClickAction();

      if (k === " " && !keys[" "]) {
        const now = performance.now();
        if (DIFFICULTIES[difficultyId].creative && now - lastSpaceTime < 300) {
          player.flying = !player.flying;
          showNote(player.flying ? "🪽 Uçuş Modu Açık" : "🚶 Yürüyüş Modu");
        } else if (!player.flying && player.onGround) {
          player.vy = 7.9;
          player.onGround = false;
        }
        lastSpaceTime = now;
      }

      keys[k] = true;
    }

    function onKeyUp(e) {
      const k = e.key.toLowerCase();
      keys[k] = false;
      if (k === "f") {
        leftMouseHeld = false;
        miningState.progress = 0;
        breakBar.style.display = "none";
        crackBox.visible = false;
      }
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    // ==================== GÖKYÜZÜ GÜNDÜZ / GÜN BATIMI TURUNCUSU / GECE GEÇİŞİ ====================
    const COL_DAY = new THREE.Color(0x78b7ff);
    const COL_SUNSET = new THREE.Color(0xf97316);
    const COL_NIGHT = new THREE.Color(0x070b19);

    function updateSkyAndSun(dt) {
      dayTime = (dayTime + dt / FULL_DAY_SECONDS) % 1;

      // 0.00..0.625 Gündüz (10 dk), 0.625..1.00 Gece (6 dk)
      let sunElevAngle = 0;
      if (dayTime < 0.625) {
        sunElevAngle = (dayTime / 0.625) * Math.PI; // 0 -> PI (Ufuktan doğup batar)
      } else {
        sunElevAngle = Math.PI + ((dayTime - 0.625) / 0.375) * Math.PI; // PI -> 2PI (Gece)
      }

      skyPivot.rotation.z = sunElevAngle - Math.PI * 0.5;
      skyPivot.position.set(player.x, 4, player.z);

      // Yumuşak Gün Doğumu & Gün Batımı Turuncusu
      if (dayTime < 0.055) {
        const t = dayTime / 0.055;
        skyColor.copy(COL_SUNSET).lerp(COL_DAY, t);
        sunLight.color.setHex(0xffb36b);
      } else if (dayTime < 0.54) {
        skyColor.copy(COL_DAY);
        sunLight.color.setHex(0xfff9eb);
      } else if (dayTime < 0.625) {
        // Gün batımı: Mavi -> Turuncu
        const t = (dayTime - 0.54) / 0.085;
        skyColor.copy(COL_DAY).lerp(COL_SUNSET, t);
        sunLight.color.setHex(0xff8c42);
      } else if (dayTime < 0.68) {
        // Alacakaranlık: Turuncu -> Gece Laciverti
        const t = (dayTime - 0.625) / 0.055;
        skyColor.copy(COL_SUNSET).lerp(COL_NIGHT, t);
        sunLight.color.setHex(0x64748b);
      } else if (dayTime < 0.955) {
        skyColor.copy(COL_NIGHT);
        sunLight.color.setHex(0x475569);
      } else {
        // Şafak sökümü: Gece -> Gün Doğumu Turuncusu
        const t = (dayTime - 0.955) / 0.045;
        skyColor.copy(COL_NIGHT).lerp(COL_SUNSET, t);
        sunLight.color.setHex(0xfb923c);
      }

      scene.fog.color.copy(skyColor);
      const sinSun = Math.max(0, Math.sin(sunElevAngle));
      ambientLight.intensity = 0.24 + sinSun * 0.5;
      sunLight.intensity = 0.1 + sinSun * 0.82;
      sunLight.position.set(
        player.x + Math.cos(sunElevAngle) * 45,
        8 + Math.sin(sunElevAngle) * 48,
        player.z + 18
      );

      cloudsGroup.children.forEach((c) => {
        c.position.x += dt * 0.65;
        if (c.position.x > WX + 22) c.position.x = -22;
      });
    }

    // ==================== ANA OYUN FİZİK VE GÜNCELLEME DÖNGÜSÜ ====================
    function updateGame(dt) {
      updateSkyAndSun(dt);

      if (uiState === "playing") {
        let fwd = 0, strafe = 0;
        if (keys["w"] || keys["arrowup"]) fwd += 1;
        if (keys["s"] || keys["arrowdown"]) fwd -= 1;
        if (keys["d"] || keys["arrowright"]) strafe += 1;
        if (keys["a"] || keys["arrowleft"]) strafe -= 1;

        const moveMag = Math.hypot(fwd, strafe);
        if (moveMag > 0) { fwd /= moveMag; strafe /= moveMag; }

        const isSprinting = Boolean(keys["shift"]) && fwd > 0 && !player.flying && hunger > 4;
        const targetFov = isSprinting ? 82 : 72;
        if (Math.abs(camera.fov - targetFov) > 0.1) {
          camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 10);
          camera.updateProjectionMatrix();
        }

        // Açlık ve Doğal Can Yenilenmesi
        if (!DIFFICULTIES[difficultyId].creative) {
          hungerTimer += dt * (isSprinting ? 2.2 : moveMag > 0 ? 1.0 : 0.22);
          if (hungerTimer >= 26) {
            hungerTimer = 0;
            hunger = Math.max(0, hunger - 1);
            renderVitalsUI();
          }
          if (hunger >= 16 && health < 20) {
            regenTimer += dt;
            if (regenTimer >= 4.0) {
              regenTimer = 0;
              health = Math.min(20, health + 1);
              renderVitalsUI();
            }
          }
        }

        const inWater = getBlock(Math.floor(player.x), Math.floor(player.y + 0.6), Math.floor(player.z)) === ITEM.WATER;
        const baseSpeed = player.flying ? 9.4 : inWater ? 3.2 : isSprinting ? 6.6 : 4.5;

        player.knockVx *= Math.pow(0.015, dt);
        player.knockVz *= Math.pow(0.015, dt);

        const sinY = Math.sin(player.yaw), cosY = Math.cos(player.yaw);
        const dx = (-sinY * fwd + cosY * strafe) * baseSpeed + player.knockVx;
        const dz = (-cosY * fwd - sinY * strafe) * baseSpeed + player.knockVz;

        const nextX = player.x + dx * dt;
        if (!collidesAABB(nextX, player.y, player.z)) player.x = nextX;

        const nextZ = player.z + dz * dt;
        if (!collidesAABB(player.x, player.y, nextZ)) player.z = nextZ;

        if (player.flying) {
          let vy = 0;
          if (keys[" "]) vy += 7.0;
          if (keys["shift"]) vy -= 7.0;
          const nextY = Math.max(1.05, Math.min(WY - 2, player.y + vy * dt));
          if (!collidesAABB(player.x, nextY, player.z)) player.y = nextY;
          player.vy = 0;
        } else if (inWater) {
          player.vy = keys[" "] ? 3.8 : Math.max(-2.2, player.vy - 6.0 * dt);
          const nextY = player.y + player.vy * dt;
          if (!collidesAABB(player.x, nextY, player.z)) {
            player.y = nextY; player.onGround = false;
          } else {
            player.vy = 0; player.onGround = true;
          }
        } else {
          player.vy -= 23.0 * dt;
          const nextY = player.y + player.vy * dt;
          if (!collidesAABB(player.x, nextY, player.z)) {
            player.y = nextY; player.onGround = false;
          } else {
            if (player.vy < 0) player.onGround = true;
            player.vy = 0;
          }
        }

        // Basılan Bloğa Duyarlı Adım Sesi & View Bobbing
        if (moveMag > 0 && (player.onGround || inWater) && !player.flying) {
          walkBobPhase += dt * (isSprinting ? 13.5 : 9.5);
          stepSoundTimer -= dt;
          if (stepSoundTimer <= 0) {
            if (inWater) {
              playMcSound("step", "water");
            } else {
              const groundId = getBlock(Math.floor(player.x), Math.floor(player.y - 0.2), Math.floor(player.z));
              playMcSound("step", ITEMS_META[groundId]?.soundMat || "grass");
            }
            stepSoundTimer = isSprinting ? 0.28 : 0.4;
          }
        } else {
          walkBobPhase *= 0.88;
        }

        // Zombi, Koyun, İnek, Köylü NPC ve Yere Atılan 3D Eşyaları Güncelle
        const heldNow = invSlots[selectedHotbar];
        player.holdingFeed = Boolean(heldNow && heldNow.count > 0 && (heldNow.id === ITEM.WHEAT || heldNow.id === ITEM.LEAVES));
        entities.update(dt, player, isNightTime(), DIFFICULTIES[difficultyId]);
      }

      const bobOffsetY = Math.sin(walkBobPhase * 2) * 0.042 * (player.onGround ? 1 : 0);
      const bobOffsetX = Math.cos(walkBobPhase) * 0.028 * (player.onGround ? 1 : 0);
      camera.rotation.y = player.yaw;
      camera.rotation.x = player.pitch;
      camera.position.set(player.x + bobOffsetX, player.y + 1.58 + bobOffsetY, player.z);

      // Bakılan Blok İnce Siyah Çerçeve & 6 Aşamalı Piksel Çatlama Efekti
      const hit = uiState === "playing" ? raycastTargetBlock() : null;
      if (hit) {
        highlightLine.visible = true;
        highlightLine.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);

        if (leftMouseHeld) {
          if (swingPhase <= 0.05) swingPhase = 1.0;
          const key = `${hit.x},${hit.y},${hit.z}`;
          if (miningState.key !== key) {
            miningState.key = key;
            miningState.progress = 0;
          }

          const dur = getMiningDuration(hit.blockId);
          if (Number.isFinite(dur)) {
            miningState.progress += dt / dur;
            miningState.hitSoundCd -= dt;
            if (miningState.hitSoundCd <= 0) {
              playMcSound("hit", ITEMS_META[hit.blockId]?.soundMat || "stone");
              miningState.hitSoundCd = 0.22;
            }

            const stageIdx = Math.min(5, Math.floor(miningState.progress * 6));
            crackMat.map = crackTextures[stageIdx];
            crackMat.needsUpdate = true;
            crackBox.visible = true;
            crackBox.position.copy(highlightLine.position);

            breakBar.style.display = "block";
            breakFill.style.width = `${Math.min(100, miningState.progress * 100)}%`;

            if (miningState.progress >= 1.0) {
              breakBlockProperly(hit.x, hit.y, hit.z);
              miningState.progress = 0;
              breakBar.style.display = "none";
              crackBox.visible = false;
            }
          }
        } else {
          breakBar.style.display = "none";
          crackBox.visible = false;
        }
      } else {
        highlightLine.visible = false;
        breakBar.style.display = "none";
        crackBox.visible = false;
        miningState.progress = 0;
      }

      // Sağ Alt 3D Kol / Eşya Viewmodel Animasyonu
      if (swingPhase > 0) swingPhase = Math.max(0, swingPhase - dt * 4.8);
      const swingArc = Math.sin((1 - swingPhase) * Math.PI);
      const handBobX = Math.cos(walkBobPhase) * 0.032;
      const handBobY = Math.abs(Math.sin(walkBobPhase)) * -0.032;
      const baseHandX = Math.min(0.62, Math.max(0.28, 0.34 * (hudCamera.aspect || 1.6)));

      handAnchor.position.set(
        baseHandX + handBobX - swingArc * 0.16,
        -0.34 + handBobY - swingArc * 0.11,
        -0.88 - swingArc * 0.14
      );
      handAnchor.rotation.set(-swingArc * 0.85, swingArc * 0.35, swingArc * 0.25);

      // Kırılma Parçacıkları
      for (let i = activeParticles.length - 1; i >= 0; i--) {
        const p = activeParticles[i];
        p.vy -= 14.0 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += 5 * dt;
        p.mesh.rotation.y += 4 * dt;
        p.life -= dt;
        if (p.life <= 0) {
          particlesGroup.remove(p.mesh);
          p.mat.dispose();
          activeParticles.splice(i, 1);
        }
      }
    }

    let animId = null;
    let lastTime = performance.now();
    let statusTimer = 0;

    function syncViewportSize() {
      const rect = canvasWrap.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        hudCamera.aspect = w / h;
        hudCamera.updateProjectionMatrix();
      }
    }

    function renderFrame(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      for (const ch of chunks) {
        if (ch.dirty) rebuildChunk(ch);
      }

      updateGame(dt);
      syncViewportSize();

      statusTimer += dt;
      if (statusTimer > 0.6) {
        statusTimer = 0;
        const phaseTxt =
          dayTime < 0.54 ? "☀️ Gündüz" :
          dayTime < 0.635 ? "🌅 Gün Batımı" :
          dayTime < 0.955 ? "🌙 Gece (Zombiler Aktif)" : "🌅 Şafak";
        statusPill.textContent = `${phaseTxt} • ${DIFFICULTIES[difficultyId].label}${player.flying ? " • 🪽 Uçuş" : ""}`;
      }

      renderer.clear();
      renderer.render(scene, camera);
      renderer.clearDepth();
      renderer.render(hudScene, hudCamera);

      animId = requestAnimationFrame(renderFrame);
    }

    try {
      const raw = localStorage.getItem(LS_SAVE);
      if (!raw || !loadWorldState(JSON.parse(raw))) {
        createNewWorld();
      }
    } catch {
      createNewWorld();
    }

    animId = requestAnimationFrame(renderFrame);

    return {
      restart() {
        createNewWorld();
        openPauseUI();
      },
      destroy() {
        saveLocal(true);
        cancelAnimationFrame(animId);
        clearTimeout(toastTimer);
        if (document.pointerLockElement === canvas) document.exitPointerLock?.();
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);

        entities.destroy();
        chunks.forEach((c) => {
          c.solidMesh?.geometry.dispose();
          c.waterMesh?.geometry.dispose();
        });
        doorGeo.dispose();
        doorMat.dispose();
        torchStickGeo.dispose();
        torchStickMat.dispose();
        torchFlameGeo.dispose();
        torchFlameMat.dispose();
        fencePostGeo.dispose();
        fenceRailXGeo.dispose();
        fenceRailZGeo.dispose();
        fenceMat.dispose();
        wheatStalkGeo.dispose();
        wheatMat.dispose();
        solidMat.dispose();
        waterMat.dispose();
        sharedParticleGeo.dispose();
        highlightGeo.dispose();
        atlasTexture.dispose();
        tileTextures.forEach((t) => t.dispose());
        crackTextures.forEach((t) => t.dispose());
        renderer.dispose();
      }
    };
  }
});
