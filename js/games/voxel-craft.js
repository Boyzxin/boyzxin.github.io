// Oyun: 3D Blok Dünyası (Three.js Minecraft — 16x16 NearestFilter Dokular, 3D Kol/Kazma Viewmodel, 2x2 & 3x3 Craft, PC Kayıt)
(window.BoyzxinGames = window.BoyzxinGames || []).push({
  id: "voxel-craft",
  title: "3D Minecraft Dünyası (VoxelCraft)",
  category: "Aksiyon",
  icon: "⛏️",
  preventEscClose: true,
  bannerGradient: "linear-gradient(135deg, rgba(34,197,94,0.38), rgba(37,99,235,0.36))",
  shortDesc: "Three.js ile gerçek Minecraft deneyimi! Ağaç kes, Çalışma Masası ve Kazma üret (E / 3x3 Craft), inşa et ve dünyanı PC'ye kaydet!",
  controls: "WASD: Yürü • Shift: Koş • Space: Zıpla • Sol Tık (Basılı Tut): Kır • Sağ Tık: Koy / Çalışma Masası Aç • E: Envanter & 2x2 Craft • 1-9: Hotbar • ESC: Menü",
  featured: true,

  mount(stageEl, { onScore }) {
    stageEl.innerHTML = "";

    const THREE = window.THREE;
    const VData = window.BoyzxinVoxelData;
    if (!THREE || !VData) {
      stageEl.innerHTML = `<div style="padding:36px;text-align:center;">3D motor yüklenemedi. Lütfen sayfayı yenileyin.</div>`;
      return { restart() {}, destroy() {} };
    }

    const {
      ITEM,
      ITEMS_META,
      RECIPES,
      seededRng,
      createPerlin2D,
      createTexturesAndIcons,
      buildViewmodelMesh,
      matchCraftingGrid,
      playMcSound
    } = VData;

    const LS_SAVE = "boyzxin_mc_three_v2";

    // Dünya Boyutları: 64 x 32 x 64 (4x4 = 16 Chunk, her biri 16x32x16 -> Yüksek FPS!)
    const WX = 64;
    const WY = 32;
    const WZ = 64;
    const CHUNK_SIZE = 16;
    const CX_COUNT = WX / CHUNK_SIZE;
    const CZ_COUNT = WZ / CHUNK_SIZE;
    const WATER_LEVEL = 8;

    const DIFFICULTIES = {
      survival_normal: {
        id: "survival_normal",
        label: "⚔️ Hayatta Kalma (Normal)",
        desc: "Gerçek Minecraft deneyimi! Ağaç kır, 2x2'de Kalas ve Çalışma Masası üret, Kazma yap!",
        creative: false,
        breakMult: 1.0
      },
      survival_easy: {
        id: "survival_easy",
        label: "🌱 Kolay Başlangıç",
        desc: "Başlangıçta ekstra odun ve kalas verir, bloklar %35 daha hızlı kırılır.",
        creative: false,
        breakMult: 1.35
      },
      survival_hard: {
        id: "survival_hard",
        label: "💀 Zor Madenci",
        desc: "Sıfır başlangıç eşyası ve daha sert kayalar — kazma üretmek şart!",
        creative: false,
        breakMult: 0.78
      },
      creative: {
        id: "creative",
        label: "🕊️ Yaratıcı Mod (Sınırsız)",
        desc: "Tüm bloklardan sınırsız verir, bloklar anında kırılır, çift Space ile uçuş açılır.",
        creative: true,
        breakMult: 7.5
      }
    };

    // ==================== DOM & ARAYÜZ KURULUMU ====================
    const root = document.createElement("div");
    root.className = "mc-root";
    root.innerHTML = `
      <style>
        .mc-root {
          position: relative;
          width: min(940px, 100%);
          height: min(550px, 70vh);
          min-height: 430px;
          border-radius: 14px;
          overflow: hidden;
          border: 2px solid rgba(255,255,255,0.15);
          background: #69a7ff;
          user-select: none;
          font-family: 'Inter', system-ui, sans-serif;
        }
        .mc-canvas-wrap {
          width: 100%;
          height: 100%;
        }
        .mc-canvas-wrap canvas {
          width: 100% !important;
          height: 100% !important;
          display: block;
          max-height: none !important;
          border: none !important;
          border-radius: 0 !important;
        }
        .mc-topbar {
          position: absolute;
          top: 8px;
          left: 10px;
          right: 10px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
          z-index: 6;
          pointer-events: none;
        }
        .mc-pill {
          padding: 5px 11px;
          border-radius: 8px;
          background: rgba(12, 16, 26, 0.72);
          border: 1px solid rgba(255,255,255,0.18);
          color: #f8fafc;
          font-size: 0.76rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .mc-top-btns {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
          pointer-events: auto;
        }
        .mc-btn {
          padding: 5px 10px;
          border-radius: 7px;
          border: 1px solid rgba(255,255,255,0.24);
          background: rgba(15, 20, 34, 0.84);
          color: #f8fafc;
          font-size: 0.75rem;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.14s ease, border-color 0.14s ease;
        }
        .mc-btn:hover {
          background: rgba(34, 197, 94, 0.28);
          border-color: #4ade80;
        }
        .mc-btn-green {
          background: rgba(21, 128, 61, 0.92);
          border-color: #4ade80;
          color: #ffffff;
        }
        /* Merkez + Nişangah ve Kırma İlerleme Çubuğu */
        .mc-crosshair {
          position: absolute;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          width: 18px;
          height: 18px;
          pointer-events: none;
          z-index: 5;
        }
        .mc-crosshair::before, .mc-crosshair::after {
          content: "";
          position: absolute;
          background: rgba(255,255,255,0.92);
          box-shadow: 0 0 2px rgba(0,0,0,0.95);
        }
        .mc-crosshair::before { left: 8px; top: 1px; width: 2px; height: 16px; }
        .mc-crosshair::after { left: 1px; top: 8px; width: 16px; height: 2px; }

        .mc-break-bar {
          position: absolute;
          left: 50%;
          top: calc(50% + 18px);
          transform: translateX(-50%);
          width: 54px;
          height: 6px;
          border-radius: 4px;
          background: rgba(0,0,0,0.65);
          border: 1px solid rgba(255,255,255,0.35);
          overflow: hidden;
          display: none;
          pointer-events: none;
          z-index: 5;
        }
        .mc-break-fill {
          height: 100%;
          width: 0%;
          background: #4ade80;
        }

        .mc-item-label {
          position: absolute;
          bottom: 66px;
          left: 50%;
          transform: translateX(-50%);
          padding: 3px 12px;
          border-radius: 6px;
          background: rgba(0,0,0,0.62);
          color: #f8fafc;
          font-size: 0.78rem;
          font-weight: 700;
          pointer-events: none;
          z-index: 6;
          white-space: nowrap;
        }
        .mc-toast {
          position: absolute;
          top: 46px;
          left: 50%;
          transform: translateX(-50%);
          padding: 6px 15px;
          border-radius: 8px;
          background: rgba(15, 23, 42, 0.9);
          border: 1px solid #4ade80;
          color: #bbf7d0;
          font-size: 0.79rem;
          font-weight: 700;
          opacity: 0;
          transition: opacity 0.22s ease;
          pointer-events: none;
          z-index: 9;
          white-space: nowrap;
        }

        /* Alt 9'lu Minecraft Hotbar */
        .mc-hotbar {
          position: absolute;
          bottom: 10px;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          gap: 4px;
          padding: 5px;
          background: rgba(20, 22, 28, 0.88);
          border: 2px solid #52525b;
          border-radius: 8px;
          z-index: 6;
        }
        .mc-slot {
          width: 44px;
          height: 44px;
          background: #27272a;
          border: 2px solid #3f3f46;
          border-radius: 5px;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          padding: 0;
        }
        .mc-slot:hover { border-color: #a1a1aa; }
        .mc-slot.selected {
          border-color: #f8fafc;
          box-shadow: 0 0 0 2px #22c55e, inset 0 0 8px rgba(255,255,255,0.22);
          transform: translateY(-2px);
        }
        .mc-slot img {
          width: 30px;
          height: 30px;
          image-rendering: pixelated;
          pointer-events: none;
        }
        .mc-slot-key {
          position: absolute;
          top: 2px;
          left: 3px;
          font-size: 0.58rem;
          color: #a1a1aa;
          font-family: monospace;
          line-height: 1;
        }
        .mc-slot-cnt {
          position: absolute;
          bottom: 2px;
          right: 3px;
          font-size: 0.68rem;
          font-weight: 800;
          color: #ffffff;
          text-shadow: 1px 1px 0 #000;
          font-family: monospace;
          line-height: 1;
        }

        /* E Envanter & 2x2 / 3x3 Craft Modalı */
        .mc-overlay {
          position: absolute;
          inset: 0;
          background: rgba(6, 9, 16, 0.8);
          backdrop-filter: blur(4px);
          display: none;
          align-items: center;
          justify-content: center;
          padding: 12px;
          z-index: 15;
        }
        .mc-overlay.open { display: flex; }
        .mc-window {
          width: min(760px, 98%);
          max-height: 94%;
          overflow-y: auto;
          background: #1f2430;
          border: 2px solid #525b70;
          border-radius: 12px;
          padding: 16px;
          color: #f1f5f9;
          box-shadow: 0 24px 60px rgba(0,0,0,0.85);
        }
        .mc-inv-layout {
          display: grid;
          grid-template-columns: 1.25fr 0.95fr;
          gap: 14px;
        }
        .mc-craft-area {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 14px;
          padding: 12px;
          background: #151922;
          border-radius: 10px;
          border: 1px solid #333b4d;
          margin-bottom: 12px;
        }
        .mc-craft-grid {
          display: grid;
          gap: 5px;
        }
        .mc-grid-9 {
          display: grid;
          grid-template-columns: repeat(9, 40px);
          gap: 4px;
          justify-content: center;
        }
        .mc-grid-9 .mc-slot { width: 40px; height: 40px; }
        .mc-craft-grid .mc-slot { width: 42px; height: 42px; }

        .mc-recipe-book {
          background: #151922;
          border: 1px solid #333b4d;
          border-radius: 10px;
          padding: 10px;
          display: flex;
          flex-direction: column;
          gap: 7px;
          max-height: 360px;
          overflow-y: auto;
        }
        .mc-recipe-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 7px 9px;
          border-radius: 8px;
          background: #1e2432;
          border: 1px solid #2e374a;
        }
        .mc-recipe-item img {
          width: 26px;
          height: 26px;
          image-rendering: pixelated;
          flex-shrink: 0;
        }
        .mc-cursor-item {
          position: fixed;
          width: 34px;
          height: 34px;
          pointer-events: none;
          z-index: 999;
          display: none;
          transform: translate(-50%, -50%);
        }
        .mc-cursor-item img {
          width: 32px;
          height: 32px;
          image-rendering: pixelated;
        }
        .mc-cursor-item span {
          position: absolute;
          bottom: -2px;
          right: -2px;
          font-size: 0.72rem;
          font-weight: 800;
          color: #fff;
          text-shadow: 1px 1px 0 #000;
          font-family: monospace;
        }
        @media (max-width: 760px) {
          .mc-inv-layout { grid-template-columns: 1fr; }
          .mc-grid-9 { grid-template-columns: repeat(9, 33px); }
          .mc-grid-9 .mc-slot, .mc-hotbar .mc-slot { width: 34px; height: 34px; }
          .mc-slot img { width: 22px; height: 22px; }
        }
      </style>

      <div class="mc-canvas-wrap" id="mcCanvasWrap"></div>

      <!-- Üst Bilgi ve Hızlı Kontroller -->
      <div class="mc-topbar">
        <div class="mc-pill" id="mcStatusPill">☀️ Gündüz • ⚔️ Hayatta Kalma</div>
        <div class="mc-top-btns">
          <button type="button" class="mc-btn" id="mcOpenInvBtn" title="Envanter ve 2x2 Üretim (E)">🎒 Envanter / Craft (E)</button>
          <button type="button" class="mc-btn" id="mcQuickSaveBtn">💾 Kaydet</button>
          <button type="button" class="mc-btn mc-btn-green" id="mcExportPcBtn">📥 PC'ye Kaydet</button>
          <button type="button" class="mc-btn" id="mcOpenMenuBtn">⚙️ Dünya / Zorluk (ESC)</button>
          <input type="file" id="mcImportInput" accept=".json,.boyzworld" hidden />
        </div>
      </div>

      <div class="mc-crosshair"></div>
      <div class="mc-break-bar" id="mcBreakBar"><div class="mc-break-fill" id="mcBreakFill"></div></div>
      <div class="mc-toast" id="mcToast"></div>
      <div class="mc-item-label" id="mcItemLabel">Boş El</div>
      <div class="mc-hotbar" id="mcHotbar"></div>

      <!-- E ENVANTER & 2x2 / 3x3 CRAFT EKRANI -->
      <div class="mc-overlay" id="mcCraftOverlay">
        <div class="mc-window">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h3 id="mcCraftTitle" style="font-size:1.05rem;font-weight:800;">🎒 Envanter &amp; 2x2 Üretim (Craft)</h3>
            <button type="button" class="mc-btn" id="mcCloseCraftBtn">✕ Kapat (E)</button>
          </div>

          <div class="mc-inv-layout">
            <div>
              <div class="mc-craft-area">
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

              <div style="font-size:0.73rem;color:#94a3b8;margin-bottom:5px;">Çanta Envanteri (Sol tık: Al/Koy • Sağ tık: Tekli Koy)</div>
              <div class="mc-grid-9" id="mcBackpackGrid" style="margin-bottom:10px;"></div>

              <div style="font-size:0.73rem;color:#94a3b8;margin-bottom:5px;">Hızlı Çubuk (Hotbar 1-9)</div>
              <div class="mc-grid-9" id="mcModalHotbarGrid"></div>
            </div>

            <div>
              <div style="font-size:0.8rem;font-weight:800;margin-bottom:6px;color:#4ade80;">📖 Tarif Kitabı (Tek Tıkla Üret)</div>
              <div style="font-size:0.71rem;color:#94a3b8;margin-bottom:6px;">
                İpucu: <b>Taş</b> kırdığınızda <b>Kırıktaş</b> düşer. Kazma üretmek için önce <b>Çalışma Masası</b> yapıp yere koyun ve sağ tıklayın!
              </div>
              <div class="mc-recipe-book" id="mcRecipeBook"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- ESC DÜNYA / ZORLUK / PC KAYIT MENÜSÜ -->
      <div class="mc-overlay open" id="mcPauseOverlay">
        <div class="mc-window" style="max-width:520px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h3 style="font-size:1.15rem;font-weight:800;">⛏️ 3D Minecraft Dünyası (Three.js)</h3>
            <span id="mcSeedBadge" style="font-family:monospace;font-size:0.75rem;color:#4ade80;"></span>
          </div>

          <div style="margin-bottom:12px;">
            <div style="font-size:0.78rem;color:#94a3b8;margin-bottom:6px;font-weight:600;">Zorluk / Oyun Modu Seçin:</div>
            <div id="mcDiffButtons" style="display:grid;grid-template-columns:1fr 1fr;gap:7px;"></div>
            <p id="mcDiffInfo" style="font-size:0.76rem;color:#cbd5e1;margin-top:6px;min-height:2.1em;"></p>
          </div>

          <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
            <input type="text" id="mcWorldName" value="minecraft-dunyam" placeholder="Dünya Adı" style="flex:1;min-width:140px;padding:7px 11px;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff;font-size:0.84rem;" />
            <button type="button" class="mc-btn" id="mcNewWorldBtn" style="padding:8px 12px;">🌍 Yeni Dünya Oluştur</button>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">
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
    const statusPill = root.querySelector("#mcStatusPill");
    const breakBar = root.querySelector("#mcBreakBar");
    const breakFill = root.querySelector("#mcBreakFill");
    const toastEl = root.querySelector("#mcToast");
    const itemLabelEl = root.querySelector("#mcItemLabel");
    const hotbarEl = root.querySelector("#mcHotbar");

    const craftOverlay = root.querySelector("#mcCraftOverlay");
    const craftTitle = root.querySelector("#mcCraftTitle");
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
      toastTimer = setTimeout(() => { toastEl.style.opacity = "0"; }, 2200);
    }

    // ==================== THREE.JS SAHNE, IŞIKLAR, GÖKYÜZÜ, BULUTLAR VE VIEWMODEL ====================
    const { atlasTexture, tileTextures, iconUrls } = createTexturesAndIcons(THREE);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.autoClear = false;
    canvasWrap.appendChild(renderer.domElement);
    const canvas = renderer.domElement;

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x78b7ff);
    scene.background = skyColor;
    scene.fog = new THREE.Fog(skyColor, 26, 68);

    const camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.08, 130);
    camera.rotation.order = "YXZ";

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.66);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfff7e6, 0.82);
    sunLight.position.set(30, 55, 25);
    scene.add(sunLight);

    // Güneş & Ay Gökyüzü Yörüngesi
    const skyPivot = new THREE.Group();
    scene.add(skyPivot);

    const sunMesh = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 6.5, 0.6),
      new THREE.MeshBasicMaterial({ color: 0xfff08a, fog: false })
    );
    sunMesh.position.set(0, 56, 0);
    skyPivot.add(sunMesh);

    const moonMesh = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 5.2, 0.6),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false })
    );
    moonMesh.position.set(0, -56, 0);
    skyPivot.add(moonMesh);

    // 3D Piksel Bulut Katmanı
    const cloudsGroup = new THREE.Group();
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.84
    });
    for (let i = 0; i < 16; i++) {
      const cw = 6 + (i % 4) * 3;
      const cd = 5 + ((i * 3) % 4) * 2.5;
      const cloud = new THREE.Mesh(new THREE.BoxGeometry(cw, 1.1, cd), cloudMat);
      cloud.position.set(((i * 17) % 90) - 13, 28 + (i % 2) * 1.2, ((i * 29) % 90) - 13);
      cloudsGroup.add(cloud);
    }
    scene.add(cloudsGroup);

    // Bakılan Blok İnce Siyah Çerçeve (Wireframe Highlight) + Kırılma Kaplaması
    const highlightGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006));
    const highlightLine = new THREE.LineSegments(
      highlightGeo,
      new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.88 })
    );
    highlightLine.visible = false;
    scene.add(highlightLine);

    const crackBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.01, 1.01, 1.01),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false })
    );
    crackBox.visible = false;
    scene.add(crackBox);

    // Kırılma Parçacıkları Grubu
    const particlesGroup = new THREE.Group();
    scene.add(particlesGroup);
    const activeParticles = [];
    const sharedParticleGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);

    // Sağ Alt 3D Oyuncu Kolu ve Eşya Görünümü (Viewmodel HUD Sahnesi)
    const hudScene = new THREE.Scene();
    const hudCamera = new THREE.PerspectiveCamera(54, 16 / 9, 0.05, 10);
    hudScene.add(new THREE.AmbientLight(0xffffff, 0.78));
    const hudDirLight = new THREE.DirectionalLight(0xffffff, 0.65);
    hudDirLight.position.set(1.5, 2.5, 2.0);
    hudScene.add(hudDirLight);

    const handAnchor = new THREE.Group();
    hudScene.add(handAnchor);
    let currentHandMesh = null;
    let currentHandItemId = -1;

    function refreshViewmodelMesh() {
      const slot = invSlots[selectedHotbar];
      const itemId = slot && slot.count > 0 ? slot.id : 0;
      if (itemId === currentHandItemId && currentHandMesh) return;
      currentHandItemId = itemId;
      if (currentHandMesh) handAnchor.remove(currentHandMesh);
      currentHandMesh = buildViewmodelMesh(THREE, itemId, tileTextures);
      handAnchor.add(currentHandMesh);

      const meta = itemId ? ITEMS_META[itemId] : null;
      itemLabelEl.textContent = meta ? meta.name : "Boş El";
    }

    // ==================== DÜNYA VERİSİ & YÜZ GİZLEMELİ CHUNK MOTORU ====================
    const voxels = new Uint8Array(WX * WY * WZ);
    let editsMap = {};
    let worldSeed = 424242;
    let worldName = "minecraft-dunyam";
    let difficultyId = "survival_normal";
    let score = 0;
    let dayTime = 0.23; // Gündüz başlangıcı

    // 36 Envanter Slotu (0..8 = Hotbar, 9..35 = Çanta)
    let invSlots = Array.from({ length: 36 }, () => null);
    let selectedHotbar = 0;
    let craftModeSize = 2; // 2 (E Envanter) veya 3 (Çalışma Masası)
    let craftSlots = Array.from({ length: 9 }, () => null);
    let cursorSlot = null; // Fareyle taşınan eşya

    const solidMat = new THREE.MeshLambertMaterial({
      map: atlasTexture,
      vertexColors: true
    });

    const waterMat = new THREE.MeshLambertMaterial({
      map: atlasTexture,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    const chunks = [];
    for (let cx = 0; cx < CX_COUNT; cx++) {
      for (let cz = 0; cz < CZ_COUNT; cz++) {
        chunks.push({
          cx,
          cz,
          solidMesh: null,
          waterMesh: null,
          dirty: true
        });
      }
    }

    function vIdx(x, y, z) {
      return y * WX * WZ + z * WX + x;
    }

    function getBlock(x, y, z) {
      if (x < 0 || x >= WX || y < 0 || y >= WY || z < 0 || z >= WZ) return 0;
      return voxels[vIdx(x, y, z)];
    }

    function isSolid(id) {
      return id !== 0 && id !== ITEM.WATER;
    }

    function setBlockRaw(x, y, z, id) {
      if (x < 0 || x >= WX || y < 0 || y >= WY || z < 0 || z >= WZ) return;
      voxels[vIdx(x, y, z)] = id;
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

    // Three.js CanvasTexture flipY=true olduğu için v=1 dokunun üstü, v=0 dokunun altıdır!
    const CUBE_FACES = [
      { dir: [0, 1, 0], face: "top", shade: 1.0, norm: [0, 1, 0], corners: [[0,1,1, 0,0],[1,1,1, 1,0],[1,1,0, 1,1],[0,1,0, 0,1]] },
      { dir: [0, -1, 0], face: "bottom", shade: 0.55, norm: [0, -1, 0], corners: [[0,0,0, 0,0],[1,0,0, 1,0],[1,0,1, 1,1],[0,0,1, 0,1]] },
      { dir: [0, 0, 1], face: "side", shade: 0.86, norm: [0, 0, 1], corners: [[0,0,1, 0,0],[1,0,1, 1,0],[1,1,1, 1,1],[0,1,1, 0,1]] },
      { dir: [0, 0, -1], face: "side", shade: 0.82, norm: [0, 0, -1], corners: [[1,0,0, 0,0],[0,0,0, 1,0],[0,1,0, 1,1],[1,1,0, 0,1]] },
      { dir: [1, 0, 0], face: "side", shade: 0.74, norm: [1, 0, 0], corners: [[1,0,1, 0,0],[1,0,0, 1,0],[1,1,0, 1,1],[1,1,1, 0,1]] },
      { dir: [-1, 0, 0], face: "side", shade: 0.70, norm: [-1, 0, 0], corners: [[0,0,0, 0,0],[0,0,1, 1,0],[0,1,1, 1,1],[0,1,0, 0,1]] }
    ];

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
      const tileW = 1 / 16;
      const eps = 0.0018;

      for (let x = x0; x < x0 + CHUNK_SIZE; x++) {
        for (let y = 0; y < WY; y++) {
          for (let z = z0; z < z0 + CHUNK_SIZE; z++) {
            const id = getBlock(x, y, z);
            if (id === 0) continue;
            const meta = ITEMS_META[id];
            if (!meta || !meta.isBlock) continue;

            const isWater = id === ITEM.WATER;

            for (const f of CUBE_FACES) {
              const nid = getBlock(x + f.dir[0], y + f.dir[1], z + f.dir[2]);

              // Görünmeyen blok yüzlerini çizme (Face Culling):
              if (isWater) {
                if (nid !== 0) continue;
              } else {
                if (nid !== 0 && nid !== ITEM.WATER) continue;
              }

              const tileIdx = meta.faces[f.face];
              const u0 = tileIdx * tileW + eps;
              const u1 = (tileIdx + 1) * tileW - eps;
              const yOffset = isWater && f.face === "top" ? -0.12 : 0;

              if (isWater) {
                for (let c = 0; c < 4; c++) {
                  const [cxp, cyp, czp, u, v] = f.corners[c];
                  wPos.push(x + cxp, y + cyp + yOffset, z + czp);
                  wNorm.push(f.norm[0], f.norm[1], f.norm[2]);
                  wUV.push(u === 0 ? u0 : u1, v === 0 ? eps : 1 - eps);
                }
                wIdx.push(wVerts, wVerts + 1, wVerts + 2, wVerts, wVerts + 2, wVerts + 3);
                wVerts += 4;
              } else {
                const ao = f.shade * (0.88 + (y / WY) * 0.12);
                for (let c = 0; c < 4; c++) {
                  const [cxp, cyp, czp, u, v] = f.corners[c];
                  sPos.push(x + cxp, y + cyp, z + czp);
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

    // Perlin Noise ile Tepeler, Düzlükler, Su Göletleri ve Ağaçlar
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
              if (h <= WATER_LEVEL + 1) setBlockRaw(x, y, z, ITEM.SAND);
              else setBlockRaw(x, y, z, ITEM.GRASS);
            } else if (y >= h - 3) {
              setBlockRaw(x, y, z, h <= WATER_LEVEL + 1 ? ITEM.SAND : ITEM.DIRT);
            } else {
              setBlockRaw(x, y, z, ITEM.STONE);
            }
          }

          // Alçak bölgeleri yarı saydam Su ile doldur
          if (h < WATER_LEVEL) {
            for (let wy = h + 1; wy <= WATER_LEVEL; wy++) {
              setBlockRaw(x, wy, z, ITEM.WATER);
            }
          }
        }
      }

      // Meşe Ağaçları (Gövdesi Odun Kütüğü, Tepesi Yaprak)
      for (let x = 4; x < WX - 4; x += 5) {
        for (let z = 4; z < WZ - 4; z += 5) {
          const tx = x + Math.floor(rnd() * 3) - 1;
          const tz = z + Math.floor(rnd() * 3) - 1;
          if (Math.hypot(tx - WX / 2, tz - WZ / 2) < 4.5) continue;
          if (rnd() > 0.56) continue;

          let gy = WY - 2;
          while (gy > 1 && getBlock(tx, gy, tz) === 0) gy--;
          if (getBlock(tx, gy, tz) !== ITEM.GRASS || gy <= WATER_LEVEL || gy > WY - 9) continue;

          const trunkH = 4 + Math.floor(rnd() * 2);
          for (let ly = 1; ly <= trunkH; ly++) {
            setBlockRaw(tx, gy + ly, tz, ITEM.OAK_LOG);
          }
          for (let ox = -2; ox <= 2; ox++) {
            for (let oz = -2; oz <= 2; oz++) {
              for (let oy = trunkH - 1; oy <= trunkH + 2; oy++) {
                const dist = Math.abs(ox) + Math.abs(oz) + (oy === trunkH + 2 ? 2 : 0);
                if (dist > 3) continue;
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

    // ==================== ENVANTER VE 2x2 / 3x3 CRAFT SİSTEMİ ====================
    function countItemInInv(itemId) {
      return invSlots.reduce((sum, s) => sum + (s && s.id === itemId ? s.count : 0), 0);
    }

    function addItemToInventory(itemId, amount = 1) {
      const meta = ITEMS_META[itemId];
      if (!meta) return false;
      const stackable = meta.isBlock || itemId === ITEM.STICK;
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
      return rem === 0;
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

    function setupStarterInventory(diffKey) {
      invSlots = Array.from({ length: 36 }, () => null);
      if (diffKey === "creative") {
        const creativeSet = [
          ITEM.GRASS, ITEM.DIRT, ITEM.STONE, ITEM.COBBLESTONE,
          ITEM.OAK_LOG, ITEM.PLANKS, ITEM.LEAVES, ITEM.SAND, ITEM.CRAFTING_TABLE
        ];
        creativeSet.forEach((id, i) => { invSlots[i] = { id, count: 99 }; });
        invSlots[9] = { id: ITEM.STONE_PICKAXE, count: 1 };
        invSlots[10] = { id: ITEM.WOOD_AXE, count: 1 };
      } else if (diffKey === "survival_easy") {
        invSlots[0] = { id: ITEM.OAK_LOG, count: 4 };
        invSlots[1] = { id: ITEM.PLANKS, count: 8 };
        invSlots[2] = { id: ITEM.DIRT, count: 12 };
      } else if (diffKey === "survival_normal") {
        invSlots[0] = { id: ITEM.OAK_LOG, count: 2 };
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
          cnt.textContent = DIFFICULTIES[difficultyId].creative && ITEMS_META[slotData.id]?.isBlock ? "∞" : String(slotData.count);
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
        const stackable = ITEMS_META[cursorSlot.id]?.isBlock || cursorSlot.id === ITEM.STICK;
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
          // Takas et
          arr[idx] = { ...cursorSlot };
          cursorSlot = { ...target };
        }
      }
      syncCursorFloat();
      renderCraftModalUI();
      renderHotbarUI();
      refreshViewmodelMesh();
    }

    function renderCraftModalUI() {
      craftTitle.textContent =
        craftModeSize === 3
          ? "🛠️ Çalışma Masası — 3x3 Üretim (Crafting Table)"
          : "🎒 Envanter & 2x2 Üretim (Craft)";
      gridLabel.textContent = `${craftModeSize}x${craftModeSize} Üretim Alanı`;
      craftGridEl.style.gridTemplateColumns = `repeat(${craftModeSize}, 42px)`;

      // Craft Grid
      craftGridEl.innerHTML = "";
      const activeCraftSlice = craftSlots.slice(0, craftModeSize * craftModeSize);
      for (let i = 0; i < craftModeSize * craftModeSize; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mc-slot";
        fillSlotDOM(btn, craftSlots[i]);
        btn.addEventListener("mousedown", (e) => handleSlotClick(craftSlots, i, e));
        btn.addEventListener("contextmenu", (e) => e.preventDefault());
        craftGridEl.appendChild(btn);
      }

      // Eşleşen Çıktı
      const matched = matchCraftingGrid(activeCraftSlice, craftModeSize);
      fillSlotDOM(craftOutputBtn, matched ? matched.output : null);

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

      // Modal içindeki Hotbar (0..8)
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

      // Tarif Kitabı
      recipeBookEl.innerHTML = "";
      RECIPES.forEach((rec) => {
        const needs3x3 = rec.minGrid > craftModeSize;
        const hasMaterials = rec.ingredients.every((ing) => countItemInInv(ing.id) >= ing.count);
        const canQuickCraft = !needs3x3 && hasMaterials;

        const row = document.createElement("div");
        row.className = "mc-recipe-item";
        row.innerHTML = `
          <div style="display:flex;align-items:center;gap:8px;min-width:0;">
            <img src="${iconUrls[rec.output.id]}" alt="${rec.name}" />
            <div style="min-width:0;">
              <div style="font-size:0.78rem;font-weight:700;color:#f8fafc;">${rec.name}</div>
              <div style="font-size:0.68rem;color:#94a3b8;">${rec.desc}</div>
              ${needs3x3 ? `<div style="font-size:0.65rem;color:#fbbf24;">⚠️ Çalışma Masası (3x3) Gerekir</div>` : ""}
            </div>
          </div>
          <button type="button" class="mc-btn ${canQuickCraft ? "mc-btn-green" : ""}" ${canQuickCraft ? "" : "disabled"} style="opacity:${canQuickCraft ? 1 : 0.45};flex-shrink:0;">
            Üret
          </button>
        `;

        row.querySelector("button").addEventListener("click", () => {
          if (!canQuickCraft) return;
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

    craftOutputBtn.addEventListener("mousedown", (e) => {
      e.preventDefault();
      const matched = matchCraftingGrid(craftSlots.slice(0, craftModeSize * craftModeSize), craftModeSize);
      if (!matched) return;

      for (let i = 0; i < craftModeSize * craftModeSize; i++) {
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

    let uiState = "pause"; // "playing" | "craft" | "pause"

    function safePointerLock() {
      try {
        const p = canvas.requestPointerLock?.();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch {}
    }

    function openCraftUI(size = 2) {
      returnCraftItemsToInventory();
      craftModeSize = size;
      uiState = "craft";
      pauseOverlay.classList.remove("open");
      craftOverlay.classList.add("open");
      if (document.pointerLockElement === canvas) document.exitPointerLock?.();
      renderCraftModalUI();
    }

    function closeCraftUI() {
      returnCraftItemsToInventory();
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

    // ==================== OYUNCU FİZİĞİ, VOXEL RAYCAST, KIRMA PARÇACIKLARI & ETKİLEŞİM ====================
    const player = {
      x: WX / 2 + 0.5,
      y: 18,
      z: WZ / 2 + 0.5,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0.4,
      pitch: -0.18,
      onGround: false,
      flying: false
    };

    const keys = {};
    let leftMouseHeld = false;
    let lastSpaceTime = 0;
    let walkBobPhase = 0;
    let stepSoundTimer = 0;
    let swingPhase = 0; // 0..1 vuruş/koyma kol animasyonu
    let miningState = { key: "", progress: 0, hitSoundCd: 0 };

    function findSafeSpawnY(x, z) {
      let y = WY - 2;
      while (y > 2 && !isSolid(getBlock(Math.floor(x), y, Math.floor(z)))) y--;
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
            if (isSolid(getBlock(x, y, z))) return true;
          }
        }
      }
      return false;
    }

    // Hassas Voxel DDA Raycast (Suyu delip altındaki katı bloğu hedefler)
    function raycastSolidBlock(maxDist = 5.8) {
      const dir = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation).normalize();
      const ox = camera.position.x;
      const oy = camera.position.y;
      const oz = camera.position.z;

      let x = Math.floor(ox);
      let y = Math.floor(oy);
      let z = Math.floor(oz);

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
        if (isSolid(b)) {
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

    function spawnBreakParticles(bx, by, bz, blockId) {
      const meta = ITEMS_META[blockId];
      if (!meta) return;
      const tex = tileTextures[meta.faces.side];
      const mat = new THREE.MeshLambertMaterial({ map: tex });

      for (let i = 0; i < 16; i++) {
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
          life: 0.55 + Math.random() * 0.25
        });
      }
    }

    function setBlockWithEdit(x, y, z, id) {
      if (x < 0 || x >= WX || y <= 0 || y >= WY || z < 0 || z >= WZ) return false;
      setBlockRaw(x, y, z, id);
      editsMap[`${x},${y},${z}`] = id;
      markChunkDirty(x, z);
      return true;
    }

    function triggerSwing() {
      if (swingPhase <= 0) swingPhase = 1.0;
    }

    function getMiningDuration(blockId) {
      const meta = ITEMS_META[blockId];
      if (!meta || meta.unbreakable) return Infinity;
      const diff = DIFFICULTIES[difficultyId];
      if (diff.creative) return 0.13;

      let speed = diff.breakMult;
      const held = invSlots[selectedHotbar];
      const heldMeta = held && held.count > 0 ? ITEMS_META[held.id] : null;
      if (heldMeta && heldMeta.toolType && heldMeta.toolType === meta.prefTool) {
        speed *= heldMeta.speedMult;
      }
      return Math.max(0.09, meta.hardness / speed);
    }

    function handleRightClickAction() {
      const hit = raycastSolidBlock();
      if (!hit) return;

      // Çalışma Masasına sağ tıklandıysa (Shift basılı değilse) 3x3 Craft Ekranını Aç!
      if (hit.blockId === ITEM.CRAFTING_TABLE && !keys["shift"]) {
        openCraftUI(3);
        return;
      }

      if (hit.nx === 0 && hit.ny === 0 && hit.nz === 0) return;
      const slot = invSlots[selectedHotbar];
      if (!slot || slot.count <= 0) return;
      const meta = ITEMS_META[slot.id];
      if (!meta || !meta.isBlock) return;

      const tx = hit.x + hit.nx;
      const ty = hit.y + hit.ny;
      const tz = hit.z + hit.nz;
      if (tx < 0 || tx >= WX || ty <= 0 || ty >= WY || tz < 0 || tz >= WZ) return;
      if (isSolid(getBlock(tx, ty, tz))) return;

      // Oyuncunun kendi içine blok koymasını engelle
      const prev = getBlock(tx, ty, tz);
      setBlockRaw(tx, ty, tz, slot.id);
      if (collidesAABB(player.x, player.y, player.z)) {
        setBlockRaw(tx, ty, tz, prev);
        return;
      }

      setBlockWithEdit(tx, ty, tz, slot.id);
      playMcSound("place", meta.soundMat);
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
      return {
        format: "boyzxin-mc-three-v2",
        savedAt: new Date().toISOString(),
        worldName: worldName || "minecraft-dunyam",
        seed: worldSeed,
        difficulty: difficultyId,
        score,
        dayTime,
        selectedHotbar,
        invSlots,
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
      const dataStr = JSON.stringify(serializeWorld(), null, 2);
      const blob = new Blob([dataStr], { type: "application/json" });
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
      worldSeed = data.seed;
      worldName = data.worldName || "minecraft-dunyam";
      difficultyId = DIFFICULTIES[data.difficulty] ? data.difficulty : "survival_normal";
      score = Number(data.score) || 0;
      dayTime = Number.isFinite(data.dayTime) ? data.dayTime : 0.23;
      selectedHotbar = Number.isFinite(data.selectedHotbar) ? data.selectedHotbar : 0;

      generateWorldTerrain(worldSeed);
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
      chunks.forEach((c) => { c.dirty = true; });

      if (Array.isArray(data.invSlots) && data.invSlots.length === 36) {
        invSlots = data.invSlots;
      } else {
        setupStarterInventory(difficultyId);
      }

      if (data.player) {
        player.x = Number(data.player.x) || WX / 2 + 0.5;
        player.y = Number(data.player.y) || findSafeSpawnY(player.x, player.z);
        player.z = Number(data.player.z) || WZ / 2 + 0.5;
        player.yaw = Number(data.player.yaw) || 0.4;
        player.pitch = Number(data.player.pitch) || -0.18;
        player.flying = Boolean(data.player.flying) && DIFFICULTIES[difficultyId].creative;
      }

      onScore(score);
      renderHotbarUI();
      refreshViewmodelMesh();
      renderPauseUI();
      return true;
    }

    function createNewWorld(seed = Math.floor(10000 + Math.random() * 900000)) {
      worldSeed = seed;
      editsMap = {};
      score = 0;
      dayTime = 0.23;
      generateWorldTerrain(worldSeed);
      setupStarterInventory(difficultyId);

      // Ağaçların yakınında karada güvenli başlangıç noktası seç
      let sx = Math.floor(WX / 2) + 0.5;
      let sz = Math.floor(WZ / 2) + 0.5;
      for (let r = 0; r < 14; r++) {
        const tx = Math.floor(WX / 2) + r;
        const tz = Math.floor(WZ / 2);
        const sy = findSafeSpawnY(tx, tz);
        if (sy > WATER_LEVEL + 1) {
          sx = tx + 0.5;
          sz = tz + 0.5;
          break;
        }
      }
      player.x = sx;
      player.z = sz;
      player.y = findSafeSpawnY(sx, sz);
      player.vx = 0;
      player.vy = 0;
      player.vz = 0;
      player.flying = false;

      onScore(0);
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
          renderHotbarUI();
          refreshViewmodelMesh();
          saveLocal(true);
        });
        diffButtonsEl.appendChild(btn);
      });
      diffInfoEl.textContent = DIFFICULTIES[difficultyId].desc;
    }

    // ==================== OLAY DİNLEYİCİLERİ ====================
    worldNameInput.addEventListener("input", (e) => {
      worldName = e.target.value.trim() || "minecraft-dunyam";
    });

    root.querySelector("#mcOpenInvBtn").addEventListener("click", () => openCraftUI(2));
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
      showNote("🌍 Yeni Perlin 3D dünya oluşturuldu!");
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

    function onMouseDown(e) {
      if (uiState !== "playing") return;
      if (document.pointerLockElement !== canvas) {
        safePointerLock();
        dragLook = true;
        lastMouse = { x: e.clientX, y: e.clientY };
      }
      if (e.button === 0) {
        leftMouseHeld = true;
        triggerSwing();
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

    function onPointerLockChange() {
      // Fare kilidi ESC ile çözüldüğünde oyun içindeysek duraklatma menüsünü aç
      if (document.pointerLockElement !== canvas && uiState === "playing" && !dragLook) {
        leftMouseHeld = false;
      }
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
    document.addEventListener("pointerlockchange", onPointerLockChange);

    function onKeyDown(e) {
      if (document.activeElement === worldNameInput) return;
      const k = e.key.toLowerCase();

      if (k === "e") {
        e.preventDefault();
        if (uiState === "craft") closeCraftUI();
        else if (uiState === "playing") openCraftUI(2);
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
        leftMouseHeld = true;
        triggerSwing();
      }
      if (k === "r") {
        handleRightClickAction();
      }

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

    // ==================== GÜNCELLEME VE RENDER DÖNGÜSÜ ====================
    function updateGame(dt) {
      // 1. Gündüz / Gece Döngüsü ve Bulut Hareketi
      dayTime = (dayTime + dt * 0.0055) % 1;
      const sunAngle = dayTime * Math.PI * 2;
      skyPivot.rotation.z = sunAngle - Math.PI * 0.5;
      skyPivot.position.set(player.x, 4, player.z);

      const dayFactor = Math.max(0.14, Math.min(1.0, 0.52 + Math.sin(sunAngle) * 0.58));
      skyColor.setRGB(
        0.04 + dayFactor * 0.43,
        0.07 + dayFactor * 0.65,
        0.16 + dayFactor * 0.84
      );
      scene.fog.color.copy(skyColor);
      ambientLight.intensity = 0.28 + dayFactor * 0.48;
      sunLight.intensity = 0.12 + dayFactor * 0.78;
      sunLight.position.set(
        player.x + Math.cos(sunAngle) * 40,
        10 + Math.sin(sunAngle) * 45,
        player.z + 20
      );

      cloudsGroup.children.forEach((c) => {
        c.position.x += dt * 0.85;
        if (c.position.x > WX + 20) c.position.x = -20;
      });

      if (uiState === "playing") {
        // 2. Hareket, Sprint (FOV) ve Su Yüzme Fiziği
        let fwd = 0;
        let strafe = 0;
        if (keys["w"] || keys["arrowup"]) fwd += 1;
        if (keys["s"] || keys["arrowdown"]) fwd -= 1;
        if (keys["d"] || keys["arrowright"]) strafe += 1;
        if (keys["a"] || keys["arrowleft"]) strafe -= 1;

        const moveMag = Math.hypot(fwd, strafe);
        if (moveMag > 0) {
          fwd /= moveMag;
          strafe /= moveMag;
        }

        const isSprinting = Boolean(keys["shift"]) && fwd > 0 && !player.flying;
        const targetFov = isSprinting ? 82 : 72;
        if (Math.abs(camera.fov - targetFov) > 0.1) {
          camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 10);
          camera.updateProjectionMatrix();
        }

        const inWater =
          getBlock(Math.floor(player.x), Math.floor(player.y + 0.6), Math.floor(player.z)) === ITEM.WATER;

        const baseSpeed = player.flying ? 9.2 : inWater ? 3.2 : isSprinting ? 6.6 : 4.5;
        const sinY = Math.sin(player.yaw);
        const cosY = Math.cos(player.yaw);
        const dx = (-sinY * fwd + cosY * strafe) * baseSpeed;
        const dz = (-cosY * fwd - sinY * strafe) * baseSpeed;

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
            player.y = nextY;
            player.onGround = false;
          } else {
            player.vy = 0;
            player.onGround = true;
          }
        } else {
          player.vy -= 23.0 * dt;
          const nextY = player.y + player.vy * dt;
          if (!collidesAABB(player.x, nextY, player.z)) {
            player.y = nextY;
            player.onGround = false;
          } else {
            if (player.vy < 0) player.onGround = true;
            player.vy = 0;
          }
        }

        // Yürüme Sallanması (View Bobbing) & Adım Sesi (SFX)
        if (moveMag > 0 && player.onGround && !player.flying) {
          const bobRate = isSprinting ? 13.5 : 9.5;
          walkBobPhase += dt * bobRate;
          stepSoundTimer -= dt;
          if (stepSoundTimer <= 0) {
            const groundId = getBlock(Math.floor(player.x), Math.floor(player.y - 0.2), Math.floor(player.z));
            playMcSound("step", ITEMS_META[groundId]?.soundMat || "grass");
            stepSoundTimer = isSprinting ? 0.28 : 0.4;
          }
        } else {
          walkBobPhase *= 0.88;
        }
      }

      // Kamera Konumu + View Bobbing
      const bobOffsetY = Math.sin(walkBobPhase * 2) * 0.042 * (player.onGround ? 1 : 0);
      const bobOffsetX = Math.cos(walkBobPhase) * 0.028 * (player.onGround ? 1 : 0);
      camera.rotation.y = player.yaw;
      camera.rotation.x = player.pitch;
      camera.position.set(player.x + bobOffsetX, player.y + 1.58 + bobOffsetY, player.z);

      // 3. Bakılan Blok Siyah Çerçeve & Basılı Tutarak Blok Kırma
      const hit = uiState === "playing" ? raycastSolidBlock() : null;
      if (hit) {
        highlightLine.visible = true;
        highlightLine.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);

        if (leftMouseHeld) {
          if (swingPhase <= 0.05) swingPhase = 1.0; // Kazarken kol sürekli vursun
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

            breakBar.style.display = "block";
            breakFill.style.width = `${Math.min(100, miningState.progress * 100)}%`;
            crackBox.visible = true;
            crackBox.position.copy(highlightLine.position);
            crackBox.material.opacity = Math.min(0.55, miningState.progress * 0.55);

            if (miningState.progress >= 1.0) {
              const brokenId = hit.blockId;
              const meta = ITEMS_META[brokenId];
              if (setBlockWithEdit(hit.x, hit.y, hit.z, 0)) {
                spawnBreakParticles(hit.x, hit.y, hit.z, brokenId);
                playMcSound("break", meta?.soundMat || "stone");
                if (!DIFFICULTIES[difficultyId].creative && meta?.dropId) {
                  addItemToInventory(meta.dropId, 1);
                }
                score += brokenId === ITEM.STONE ? 8 : 5;
                onScore(score);
              }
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

      // 4. Sağ Alt 3D Kol / Eşya Sallanma ve Vurma (Swing) Animasyonu
      if (swingPhase > 0) {
        swingPhase = Math.max(0, swingPhase - dt * 4.6);
      }
      const swingArc = Math.sin((1 - swingPhase) * Math.PI);
      const handBobX = Math.cos(walkBobPhase) * 0.032;
      const handBobY = Math.abs(Math.sin(walkBobPhase)) * -0.032;
      const baseHandX = Math.min(0.62, Math.max(0.28, 0.34 * (hudCamera.aspect || 1.6)));

      handAnchor.position.set(
        baseHandX + handBobX - swingArc * 0.16,
        -0.34 + handBobY - swingArc * 0.11,
        -0.88 - swingArc * 0.14
      );
      handAnchor.rotation.set(
        -swingArc * 0.85,
        swingArc * 0.35,
        swingArc * 0.25
      );

      // 5. Blok Kırılma Parçacıkları Fiziği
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
        const isDay = dayTime > 0.08 && dayTime < 0.56;
        statusPill.textContent = `${isDay ? "☀️ Gündüz" : "🌙 Gece"} • ${DIFFICULTIES[difficultyId].label}${player.flying ? " • 🪽 Uçuş" : ""}`;
      }

      // 1. Geçiş: 3D Dünya
      renderer.clear();
      renderer.render(scene, camera);

      // 2. Geçiş: Derinlik tamponunu temizle ve Sağ Alt 3D Kol/Eşya Viewmodel'i çiz
      renderer.clearDepth();
      renderer.render(hudScene, hudCamera);

      animId = requestAnimationFrame(renderFrame);
    }

    // Kayıtlı dünya varsa yükle, yoksa yeni dünya üret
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
        document.removeEventListener("pointerlockchange", onPointerLockChange);

        chunks.forEach((c) => {
          c.solidMesh?.geometry.dispose();
          c.waterMesh?.geometry.dispose();
        });
        sharedParticleGeo.dispose();
        highlightGeo.dispose();
        atlasTexture.dispose();
        tileTextures.forEach((t) => t.dispose());
        renderer.dispose();
      }
    };
  }
});
