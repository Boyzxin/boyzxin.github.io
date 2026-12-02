// Oyun 13: 3D Blok Dünyası (VoxelCraft — Minecraft Benzeri 3D Dünya + Zorluk Seçimi + PC'ye Kaydet/Yükle)
(window.BoyzxinGames = window.BoyzxinGames || []).push({
  id: "voxel-craft",
  title: "3D Blok Dünyası (Minecraft Benzeri)",
  category: "Aksiyon",
  icon: "⛏️",
  preventEscClose: true,
  bannerGradient: "linear-gradient(135deg, rgba(16,185,129,0.38), rgba(59,130,246,0.35))",
  shortDesc: "Kendi 3D blok dünyanı oluştur, zorluğunu seç, maden kaz, inşa et ve dünyanı kendi bilgisayarına kaydet!",
  controls: "WASD: Hareket • Fare: Bakış • Sol Tık / F: Blok Kır & Vur • Sağ Tık / R: Blok Koy • Space: Zıpla • 1-9: Blok Seç • M: Dünya/Kayıt Menüsü",
  featured: true,

  mount(stageEl, { onScore, onGameOver }) {
    stageEl.innerHTML = "";

    const LS_AUTOSAVE = "boyzxin_voxel_world_v1";

    // Dünya Boyutları (48 x 32 x 48 = 73.728 Voxel, 3x3 Chunk = 16x32x16)
    const WX = 48;
    const WY = 32;
    const WZ = 48;
    const CHUNK_SIZE = 16;
    const CX_COUNT = WX / CHUNK_SIZE;
    const CZ_COUNT = WZ / CHUNK_SIZE;

    // Blok Tanımları (Texture Atlas İndeksleri: 0..11)
    // Atlas: 0=GrassTop, 1=GrassSide, 2=Dirt, 3=Stone, 4=WoodSide, 5=WoodTop, 6=Leaves, 7=Planks, 8=Brick, 9=Sand, 10=GlowGold, 11=Crystal, 12=Bedrock
    const BLOCKS = {
      1: { id: 1, name: "Çimen", top: 0, side: 1, bot: 2, color: "#22c55e" },
      2: { id: 2, name: "Toprak", top: 2, side: 2, bot: 2, color: "#92400e" },
      3: { id: 3, name: "Taş", top: 3, side: 3, bot: 3, color: "#64748b" },
      4: { id: 4, name: "Odun", top: 5, side: 4, bot: 5, color: "#854d0e" },
      5: { id: 5, name: "Yaprak", top: 6, side: 6, bot: 6, color: "#15803d" },
      6: { id: 6, name: "Kalas", top: 7, side: 7, bot: 7, color: "#d97706" },
      7: { id: 7, name: "Tuğla", top: 8, side: 8, bot: 8, color: "#dc2626" },
      8: { id: 8, name: "Kum", top: 9, side: 9, bot: 9, color: "#fde047" },
      9: { id: 9, name: "Işıktaşı", top: 10, side: 10, bot: 10, color: "#f59e0b" },
      10: { id: 10, name: "Elmas", top: 11, side: 11, bot: 11, color: "#06b6d4" },
      11: { id: 11, name: "Ana Kaya", top: 12, side: 12, bot: 12, color: "#1e293b", unbreakable: true }
    };

    const HOTBAR_BLOCKS = [1, 2, 3, 4, 6, 7, 8, 9, 10];

    const DIFFICULTIES = {
      peaceful: {
        id: "peaceful",
        label: "🕊️ Barışçıl (Yaratıcı)",
        desc: "Can azalmaz, sınırsız blok, çift Space ile Uçuş (Fly) açık, yaratık yok.",
        maxMobs: 0,
        mobSpeed: 0,
        mobDamage: 0,
        fallDmg: 0,
        infiniteBlocks: true,
        starterCount: 999,
        scoreMult: 1
      },
      easy: {
        id: "easy",
        label: "🌱 Kolay",
        desc: "Bol başlangıç bloğu, az ve yavaş yaratık, düşük düşme hasarı ve can yenilenmesi.",
        maxMobs: 2,
        mobSpeed: 2.1,
        mobDamage: 1,
        fallDmg: 0.4,
        infiniteBlocks: false,
        starterCount: 40,
        scoreMult: 1.2
      },
      normal: {
        id: "normal",
        label: "⚔️ Normal",
        desc: "Standart hayatta kalma! Kırdığın blokları topla, yaratıkları savuştur.",
        maxMobs: 4,
        mobSpeed: 2.9,
        mobDamage: 2,
        fallDmg: 0.85,
        infiniteBlocks: false,
        starterCount: 20,
        scoreMult: 1.6
      },
      hard: {
        id: "hard",
        label: "💀 Zor (Hardcore)",
        desc: "Az başlangıç kaynağı, hızlı ve güçlü yaratıklar, yüksek düşme hasarı, 2.5x Puan!",
        maxMobs: 7,
        mobSpeed: 3.8,
        mobDamage: 3,
        fallDmg: 1.35,
        infiniteBlocks: false,
        starterCount: 8,
        scoreMult: 2.5
      }
    };

    // Ana Konteyner
    const root = document.createElement("div");
    root.style.cssText = `
      position: relative;
      width: min(900px, 100%);
      height: min(520px, 68vh);
      min-height: 410px;
      border-radius: 16px;
      overflow: hidden;
      border: 1px solid rgba(0, 240, 255, 0.28);
      background: #0a1020;
      box-shadow: 0 18px 42px rgba(0,0,0,0.65);
      user-select: none;
    `;

    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 520;
    canvas.style.cssText = "width:100%;height:100%;display:block;max-height:none;border:none;border-radius:0;";

    // Üst Oyun İçi HUD
    const hudTop = document.createElement("div");
    hudTop.style.cssText = `
      position: absolute;
      top: 10px;
      left: 10px;
      right: 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      pointer-events: none;
      z-index: 5;
    `;

    const hudStatus = document.createElement("div");
    hudStatus.style.cssText = `
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      padding: 6px 12px;
      border-radius: 999px;
      background: rgba(5, 8, 18, 0.78);
      border: 1px solid rgba(255,255,255,0.14);
      font-size: 0.78rem;
      font-weight: 700;
      color: #f8fafc;
    `;

    const hudActions = document.createElement("div");
    hudActions.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;pointer-events:auto;";
    hudActions.innerHTML = `
      <button type="button" class="voxel-hud-btn" id="vxMenuBtn" title="Zorluk ve Dünya Ayarları (M)">⚙️ Dünya / Zorluk</button>
      <button type="button" class="voxel-hud-btn" id="vxQuickSaveBtn" title="Tarayıcıya Hızlı Kaydet">💾 Kaydet</button>
      <button type="button" class="voxel-hud-btn vx-accent" id="vxExportPcBtn" title="3D Dünyayı Bilgisayara Dosya Olarak İndir">📥 PC'ye İndir</button>
      <button type="button" class="voxel-hud-btn" id="vxImportPcBtn" title="Bilgisayardaki Dünya Dosyasını Yükle">📂 PC'den Aç</button>
      <input type="file" id="vxFileInput" accept=".json,.boyzworld" hidden />
    `;

    hudTop.appendChild(hudStatus);
    hudTop.appendChild(hudActions);

    // Nişangah (Crosshair)
    const crosshair = document.createElement("div");
    crosshair.style.cssText = `
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      width: 18px;
      height: 18px;
      pointer-events: none;
      z-index: 4;
    `;
    crosshair.innerHTML = `
      <span style="position:absolute;left:8px;top:1px;width:2px;height:16px;background:rgba(255,255,255,0.9);box-shadow:0 0 4px #000;"></span>
      <span style="position:absolute;left:1px;top:8px;width:16px;height:2px;background:rgba(255,255,255,0.9);box-shadow:0 0 4px #000;"></span>
    `;

    // Oyun İçi Bildirim Bandı
    const bannerMsg = document.createElement("div");
    bannerMsg.style.cssText = `
      position: absolute;
      top: 54px;
      left: 50%;
      transform: translateX(-50%);
      padding: 6px 16px;
      border-radius: 999px;
      background: rgba(6, 182, 212, 0.9);
      color: #031b24;
      font-size: 0.8rem;
      font-weight: 800;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.25s ease;
      z-index: 6;
      white-space: nowrap;
    `;

    // Alt 9'lu Blok Envanteri (Hotbar)
    const hotbarEl = document.createElement("div");
    hotbarEl.style.cssText = `
      position: absolute;
      bottom: 10px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      gap: 5px;
      padding: 6px;
      border-radius: 14px;
      background: rgba(5, 8, 18, 0.84);
      border: 1px solid rgba(255,255,255,0.16);
      z-index: 5;
      max-width: 96%;
      overflow-x: auto;
    `;

    // Mobil / Hızlı Tuşlar Küçük Yardımcı Barı
    const touchPad = document.createElement("div");
    touchPad.style.cssText = `
      position: absolute;
      bottom: 68px;
      left: 10px;
      right: 10px;
      display: none;
      justify-content: space-between;
      pointer-events: none;
      z-index: 5;
    `;
    touchPad.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(3,40px);gap:4px;pointer-events:auto;">
        <span></span>
        <button type="button" class="voxel-touch" data-mv="fwd">▲</button>
        <span></span>
        <button type="button" class="voxel-touch" data-mv="left">◀</button>
        <button type="button" class="voxel-touch" data-mv="back">▼</button>
        <button type="button" class="voxel-touch" data-mv="right">▶</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:5px;pointer-events:auto;">
        <div style="display:flex;gap:5px;">
          <button type="button" class="voxel-touch" id="vxTouchBreak">⛏️ Kır</button>
          <button type="button" class="voxel-touch" id="vxTouchPlace">🧱 Koy</button>
        </div>
        <button type="button" class="voxel-touch" id="vxTouchJump">▲ Zıpla</button>
      </div>
    `;

    // Dünya Kurulum / Zorluk / Kayıt Menüsü (Overlay)
    const menuOverlay = document.createElement("div");
    menuOverlay.style.cssText = `
      position: absolute;
      inset: 0;
      background: rgba(5, 8, 18, 0.86);
      backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 12;
    `;

    menuOverlay.innerHTML = `
      <div style="width:min(520px,100%);background:#0e1528;border:1px solid rgba(0,240,255,0.35);border-radius:18px;padding:20px;color:#f8fafc;box-shadow:0 20px 50px rgba(0,0,0,0.8);">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <h3 style="font-size:1.2rem;font-weight:800;">⛏️ 3D Blok Dünyası Kurulum &amp; Kayıt</h3>
          <span id="vxWorldSeedTag" style="font-family:monospace;font-size:0.75rem;color:#67e8f9;"></span>
        </div>

        <div style="margin-bottom:12px;">
          <label style="display:block;font-size:0.78rem;color:#94a3b8;margin-bottom:5px;font-weight:600;">1. Zorluk Seviyesi Seçin:</label>
          <div id="vxDiffGrid" style="display:grid;grid-template-columns:1fr 1fr;gap:7px;"></div>
          <p id="vxDiffDesc" style="font-size:0.77rem;color:#cbd5e1;margin-top:6px;min-height:2.1em;"></p>
        </div>

        <div style="display:flex;gap:8px;margin-bottom:14px;align-items:center;flex-wrap:wrap;">
          <input id="vxWorldNameInput" type="text" value="boyzxin-dunyam" placeholder="Dünya adı" style="flex:1;min-width:150px;padding:8px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:#070b16;color:#fff;font-size:0.85rem;" />
          <button type="button" id="vxNewWorldBtn" class="voxel-hud-btn" style="padding:8px 12px;">🌍 Yeni Rastgele Dünya Oluştur</button>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">
          <button type="button" id="vxOverlayExportBtn" class="voxel-hud-btn vx-accent" style="padding:10px;justify-content:center;">📥 Dünyayı PC'ye Kaydet (.json)</button>
          <button type="button" id="vxOverlayImportBtn" class="voxel-hud-btn" style="padding:10px;justify-content:center;">📂 PC'den Dünya Dosyası Aç</button>
        </div>

        <button type="button" id="vxResumePlayBtn" class="btn btn-neon" style="width:100%;padding:11px;font-size:0.95rem;">
          ▶ Dünyaya Gir ve Oyna (Fare Kilidi)
        </button>
      </div>
    `;

    // Yardımcı mini stiller
    const localStyle = document.createElement("style");
    localStyle.textContent = `
      .voxel-hud-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 5px 10px;
        border-radius: 9px;
        border: 1px solid rgba(255,255,255,0.18);
        background: rgba(10, 15, 30, 0.85);
        color: #f8fafc;
        font-size: 0.75rem;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .voxel-hud-btn:hover {
        border-color: #00f0ff;
        background: rgba(0, 240, 255, 0.16);
      }
      .voxel-hud-btn.vx-accent {
        border-color: #10b981;
        background: rgba(6, 95, 70, 0.92);
        color: #ecfdf5;
      }
      .vx-diff-btn {
        padding: 8px 10px;
        border-radius: 10px;
        border: 1px solid rgba(255,255,255,0.14);
        background: rgba(255,255,255,0.04);
        color: #cbd5e1;
        font-size: 0.8rem;
        font-weight: 700;
        text-align: left;
        cursor: pointer;
      }
      .vx-diff-btn.active {
        border-color: #00f0ff;
        background: rgba(0, 240, 255, 0.18);
        color: #ffffff;
      }
      .vx-slot {
        width: 44px;
        height: 44px;
        border-radius: 9px;
        border: 2px solid rgba(255,255,255,0.14);
        background: rgba(15, 23, 42, 0.9);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: space-between;
        padding: 3px 4px;
        cursor: pointer;
        position: relative;
        flex-shrink: 0;
      }
      .vx-slot.active {
        border-color: #00f0ff;
        box-shadow: 0 0 12px rgba(0,240,255,0.45);
        transform: translateY(-2px);
      }
      .voxel-touch {
        min-width: 40px;
        height: 38px;
        padding: 0 10px;
        border-radius: 10px;
        border: 1px solid rgba(0,240,255,0.35);
        background: rgba(8,12,24,0.82);
        color: #fff;
        font-weight: 700;
        font-size: 0.78rem;
        cursor: pointer;
      }
      @media (pointer: coarse), (max-width: 800px) {
        .vx-touch-enable { display: flex !important; }
      }
    `;
    touchPad.classList.add("vx-touch-enable");

    root.appendChild(localStyle);
    root.appendChild(canvas);
    root.appendChild(hudTop);
    root.appendChild(crosshair);
    root.appendChild(bannerMsg);
    root.appendChild(touchPad);
    root.appendChild(hotbarEl);
    root.appendChild(menuOverlay);
    stageEl.appendChild(root);

    // WebGL Başlatma
    const gl = canvas.getContext("webgl", { antialias: true, alpha: false });
    if (!gl) {
      root.innerHTML = `<div style="padding:40px;text-align:center;">Tarayıcınız WebGL 3D desteklemiyor.</div>`;
      return { restart() {}, destroy() {} };
    }

    // Shader Derleme
    function compileShader(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    }

    function createProgram(vsSrc, fsSrc) {
      const p = gl.createProgram();
      gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(p);
      return p;
    }

    const worldProgram = createProgram(
      `
      attribute vec3 aPos;
      attribute vec2 aUV;
      attribute float aLight;
      uniform mat4 uProjView;
      varying vec2 vUV;
      varying float vLight;
      varying float vDist;
      uniform vec3 uCamPos;
      void main() {
        vUV = aUV;
        vLight = aLight;
        vDist = distance(aPos, uCamPos);
        gl_Position = uProjView * vec4(aPos, 1.0);
      }
      `,
      `
      precision mediump float;
      varying vec2 vUV;
      varying float vLight;
      varying float vDist;
      uniform sampler2D uTex;
      uniform vec3 uSkyColor;
      uniform float uDayFactor;
      void main() {
        vec4 texColor = texture2D(uTex, vUV);
        float ambient = mix(0.38, 1.0, uDayFactor);
        vec3 lit = texColor.rgb * vLight * ambient;
        float fog = clamp((vDist - 20.0) / 28.0, 0.0, 1.0);
        vec3 finalCol = mix(lit, uSkyColor, fog);
        gl_FragColor = vec4(finalCol, 1.0);
      }
      `
    );

    const lineProgram = createProgram(
      `
      attribute vec3 aPos;
      uniform mat4 uProjView;
      void main() {
        gl_Position = uProjView * vec4(aPos, 1.0);
      }
      `,
      `
      precision mediump float;
      uniform vec4 uColor;
      void main() {
        gl_FragColor = uColor;
      }
      `
    );

    const wLoc = {
      aPos: gl.getAttribLocation(worldProgram, "aPos"),
      aUV: gl.getAttribLocation(worldProgram, "aUV"),
      aLight: gl.getAttribLocation(worldProgram, "aLight"),
      uProjView: gl.getUniformLocation(worldProgram, "uProjView"),
      uCamPos: gl.getUniformLocation(worldProgram, "uCamPos"),
      uTex: gl.getUniformLocation(worldProgram, "uTex"),
      uSkyColor: gl.getUniformLocation(worldProgram, "uSkyColor"),
      uDayFactor: gl.getUniformLocation(worldProgram, "uDayFactor")
    };

    const lLoc = {
      aPos: gl.getAttribLocation(lineProgram, "aPos"),
      uProjView: gl.getUniformLocation(lineProgram, "uProjView"),
      uColor: gl.getUniformLocation(lineProgram, "uColor")
    };

    // Prosedürel 16x16 Piksel Sanatı Texture Atlas (16 kutu yan yana = 256x16)
    function createAtlasTexture() {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 16;
      const g = c.getContext("2d");

      function fillNoise(tileIdx, baseHex, darkHex, lightHex, extraFn) {
        const ox = tileIdx * 16;
        g.fillStyle = baseHex;
        g.fillRect(ox, 0, 16, 16);
        let s = (tileIdx + 1) * 9173;
        for (let y = 0; y < 16; y++) {
          for (let x = 0; x < 16; x++) {
            s = (s * 16807) % 2147483647;
            const r = (s % 100) / 100;
            if (r < 0.22) {
              g.fillStyle = darkHex;
              g.fillRect(ox + x, y, 1, 1);
            } else if (r > 0.82) {
              g.fillStyle = lightHex;
              g.fillRect(ox + x, y, 1, 1);
            }
          }
        }
        if (extraFn) extraFn(ox);
      }

      // 0: Grass Top
      fillNoise(0, "#2ea043", "#238636", "#4ac26b");
      // 1: Grass Side
      fillNoise(1, "#7c4a21", "#5c3415", "#965d30", (ox) => {
        for (let x = 0; x < 16; x++) {
          const h = 3 + ((x * 7) % 3);
          g.fillStyle = x % 2 === 0 ? "#2ea043" : "#3fb950";
          g.fillRect(ox + x, 0, 1, h);
        }
      });
      // 2: Dirt
      fillNoise(2, "#7c4a21", "#5c3415", "#965d30");
      // 3: Stone
      fillNoise(3, "#64748b", "#475569", "#94a3b8");
      // 4: Wood Bark
      fillNoise(4, "#6b4226", "#4a2c18", "#855433", (ox) => {
        g.fillStyle = "#3d2210";
        for (let x = 2; x < 16; x += 4) g.fillRect(ox + x, 0, 1, 16);
      });
      // 5: Wood Top
      fillNoise(5, "#b8864b", "#8f6332", "#cfa165", (ox) => {
        g.strokeStyle = "#6b4226";
        g.strokeRect(ox + 1.5, 1.5, 13, 13);
        g.strokeRect(ox + 4.5, 4.5, 7, 7);
      });
      // 6: Leaves
      fillNoise(6, "#15803d", "#0f5328", "#22c55e");
      // 7: Planks
      fillNoise(7, "#b4783c", "#915d29", "#ca8f52", (ox) => {
        g.fillStyle = "#6b4226";
        for (let y = 3; y < 16; y += 4) g.fillRect(ox, y, 16, 1);
      });
      // 8: Brick
      fillNoise(8, "#b91c1c", "#991b1b", "#dc2626", (ox) => {
        g.fillStyle = "#cbd5e1";
        for (let y = 3; y < 16; y += 4) {
          g.fillRect(ox, y, 16, 1);
          const shift = (y / 4) % 2 === 0 ? 0 : 4;
          g.fillRect(ox + shift, y - 3, 1, 3);
          g.fillRect(ox + shift + 8, y - 3, 1, 3);
        }
      });
      // 9: Sand
      fillNoise(9, "#eab308", "#ca8a04", "#fef08a");
      // 10: Glowstone / Gold
      fillNoise(10, "#f59e0b", "#b45309", "#fef9c3");
      // 11: Crystal / Diamond
      fillNoise(11, "#06b6d4", "#0e7490", "#a5f3fc", (ox) => {
        g.strokeStyle = "#ecfeff";
        g.strokeRect(ox + 2.5, 2.5, 11, 11);
      });
      // 12: Bedrock
      fillNoise(12, "#1e293b", "#0f172a", "#334155");
      // 13: Zombie Mob Skin
      fillNoise(13, "#166534", "#14532d", "#4ade80", (ox) => {
        g.fillStyle = "#ef4444";
        g.fillRect(ox + 3, 5, 3, 2);
        g.fillRect(ox + 10, 5, 3, 2);
      });

      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    }

    const atlasTex = createAtlasTexture();
    const lineBuffer = gl.createBuffer();
    const mobBuffer = gl.createBuffer();

    // Voxel Dünyası Verisi
    const voxels = new Uint8Array(WX * WY * WZ);
    let editsMap = {}; // "x,y,z" -> blockId
    let worldSeed = 1337;
    let worldName = "boyzxin-dunyam";
    let difficultyId = "normal";
    let selectedSlot = 0;
    let inventory = {};
    let score = 0;
    let health = 10;
    let maxHealth = 10;
    let dayTime = 0.22; // 0..1 (0.15-0.70 gündüz, kalanı gece)
    let mobs = [];
    let mobSpawnTimer = 4;
    let hurtCooldown = 0;

    let player = {
      x: WX / 2 + 0.5,
      y: 20,
      z: WZ / 2 + 0.5,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0.6,
      pitch: -0.25,
      onGround: false,
      flying: false,
      peakFallVy: 0
    };

    const keys = {};
    const touchMove = { fwd: false, back: false, left: false, right: false };
    let lastSpaceTap = 0;
    let menuOpen = true;
    let animId = null;
    let lastTime = performance.now();
    let bannerTimer = null;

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

    function showBanner(text) {
      clearTimeout(bannerTimer);
      bannerMsg.textContent = text;
      bannerMsg.style.opacity = "1";
      bannerTimer = setTimeout(() => {
        bannerMsg.style.opacity = "0";
      }, 2200);
    }

    // Tohumlu Rastgele Sayı & Arazi Gürültüsü
    function hash2D(x, z, seed) {
      let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041);
      n = (n ^ (n >>> 13)) >>> 0;
      n = Math.imul(n, 1274126177) >>> 0;
      return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
    }

    function smoothNoise(x, z, seed) {
      const ix = Math.floor(x);
      const iz = Math.floor(z);
      const fx = x - ix;
      const fz = z - iz;
      const ux = fx * fx * (3 - 2 * fx);
      const uz = fz * fz * (3 - 2 * fz);

      const a = hash2D(ix, iz, seed);
      const b = hash2D(ix + 1, iz, seed);
      const c = hash2D(ix, iz + 1, seed);
      const d = hash2D(ix + 1, iz + 1, seed);

      return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
    }

    function generateBaseTerrain(seed) {
      voxels.fill(0);
      for (let x = 0; x < WX; x++) {
        for (let z = 0; z < WZ; z++) {
          const n1 = smoothNoise(x / 12, z / 12, seed);
          const n2 = smoothNoise(x / 5, z / 5, seed + 77) * 0.35;
          const h = Math.max(4, Math.min(18, Math.floor(6 + (n1 + n2) * 8.5)));

          setBlockRaw(x, 0, z, 11); // Ana kaya
          for (let y = 1; y <= h; y++) {
            if (y === h) {
              setBlockRaw(x, y, z, h <= 7 ? 8 : 1); // Kum veya Çimen
            } else if (y >= h - 2) {
              setBlockRaw(x, y, z, h <= 7 ? 8 : 2); // Kum veya Toprak
            } else {
              // Taş + Cevher Damarları
              const oreRoll = hash2D(x * 3 + y, z * 3 + y, seed + 303);
              if (oreRoll > 0.965 && y <= 8) setBlockRaw(x, y, z, 10); // Elmas
              else if (oreRoll > 0.93 && y <= 11) setBlockRaw(x, y, z, 9); // Işıktaşı/Altın
              else setBlockRaw(x, y, z, 3);
            }
          }
        }
      }

      // Ağaçlar
      for (let x = 4; x < WX - 4; x += 4) {
        for (let z = 4; z < WZ - 4; z += 4) {
          if (Math.hypot(x - WX / 2, z - WZ / 2) < 5) continue; // Başlangıç noktasını açık bırak
          if (hash2D(x, z, seed + 999) > 0.72) {
            let gy = WY - 2;
            while (gy > 1 && getBlock(x, gy, z) === 0) gy--;
            if (getBlock(x, gy, z) === 1 && gy < WY - 8) {
              const trunkH = 4 + Math.floor(hash2D(x + 1, z, seed) * 2);
              for (let ty = 1; ty <= trunkH; ty++) {
                setBlockRaw(x, gy + ty, z, 4);
              }
              for (let lx = -2; lx <= 2; lx++) {
                for (let lz = -2; lz <= 2; lz++) {
                  for (let ly = trunkH - 1; ly <= trunkH + 1; ly++) {
                    if (Math.abs(lx) === 2 && Math.abs(lz) === 2 && ly === trunkH + 1) continue;
                    if (getBlock(x + lx, gy + ly, z + lz) === 0) {
                      setBlockRaw(x + lx, gy + ly, z + lz, 5);
                    }
                  }
                }
              }
            }
          }
        }
      }
    }

    // Chunk Mesh Yöneticisi
    const chunks = [];
    for (let cx = 0; cx < CX_COUNT; cx++) {
      for (let cz = 0; cz < CZ_COUNT; cz++) {
        chunks.push({
          cx,
          cz,
          vbo: gl.createBuffer(),
          vertexCount: 0,
          dirty: true
        });
      }
    }

    function markChunkAt(x, z) {
      const cx = Math.floor(x / CHUNK_SIZE);
      const cz = Math.floor(z / CHUNK_SIZE);
      const mark = (ix, iz) => {
        if (ix < 0 || ix >= CX_COUNT || iz < 0 || iz >= CZ_COUNT) return;
        chunks[ix * CZ_COUNT + iz].dirty = true;
      };
      mark(cx, cz);
      if (x % CHUNK_SIZE === 0) mark(cx - 1, cz);
      if (x % CHUNK_SIZE === CHUNK_SIZE - 1) mark(cx + 1, cz);
      if (z % CHUNK_SIZE === 0) mark(cx, cz - 1);
      if (z % CHUNK_SIZE === CHUNK_SIZE - 1) mark(cx, cz + 1);
    }

    const FACES = [
      // +Y (Üst)
      { dir: [0, 1, 0], light: 1.0, face: "top", verts: [[0,1,1],[1,1,1],[1,1,0],[0,1,0]], uvs: [[0,1],[1,1],[1,0],[0,0]] },
      // -Y (Alt)
      { dir: [0, -1, 0], light: 0.52, face: "bot", verts: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]], uvs: [[0,1],[1,1],[1,0],[0,0]] },
      // +Z (Ön)
      { dir: [0, 0, 1], light: 0.86, face: "side", verts: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]], uvs: [[0,1],[1,1],[1,0],[0,0]] },
      // -Z (Arka)
      { dir: [0, 0, -1], light: 0.82, face: "side", verts: [[1,0,0],[0,0,0],[0,1,0],[1,1,0]], uvs: [[0,1],[1,1],[1,0],[0,0]] },
      // +X (Sağ)
      { dir: [1, 0, 0], light: 0.74, face: "side", verts: [[1,0,1],[1,0,0],[1,1,0],[1,1,1]], uvs: [[0,1],[1,1],[1,0],[0,0]] },
      // -X (Sol)
      { dir: [-1, 0, 0], light: 0.70, face: "side", verts: [[0,0,0],[0,0,1],[0,1,1],[0,1,0]], uvs: [[0,1],[1,1],[1,0],[0,0]] }
    ];

    function rebuildChunk(chunk) {
      const data = [];
      const x0 = chunk.cx * CHUNK_SIZE;
      const z0 = chunk.cz * CHUNK_SIZE;
      const tileW = 1 / 16;
      const eps = 0.0015;

      for (let x = x0; x < x0 + CHUNK_SIZE; x++) {
        for (let y = 0; y < WY; y++) {
          for (let z = z0; z < z0 + CHUNK_SIZE; z++) {
            const id = getBlock(x, y, z);
            if (id === 0) continue;
            const def = BLOCKS[id] || BLOCKS[3];

            for (const f of FACES) {
              if (getBlock(x + f.dir[0], y + f.dir[1], z + f.dir[2]) !== 0) continue;
              const tileIdx = def[f.face];
              const u0 = tileIdx * tileW + eps;
              const u1 = (tileIdx + 1) * tileW - eps;
              const light = id === 9 ? 1.15 : f.light * (0.86 + (y / WY) * 0.18);

              const quadIdx = [0, 1, 2, 0, 2, 3];
              for (const qi of quadIdx) {
                const v = f.verts[qi];
                const uv = f.uvs[qi];
                data.push(
                  x + v[0],
                  y + v[1],
                  z + v[2],
                  uv[0] === 0 ? u0 : u1,
                  uv[1] === 0 ? eps : 1 - eps,
                  light
                );
              }
            }
          }
        }
      }

      const arr = new Float32Array(data);
      gl.bindBuffer(gl.ARRAY_BUFFER, chunk.vbo);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.DYNAMIC_DRAW);
      chunk.vertexCount = arr.length / 6;
      chunk.dirty = false;
    }

    function markAllChunksDirty() {
      chunks.forEach((c) => { c.dirty = true; });
    }

    function setWorldBlock(x, y, z, id) {
      if (x < 0 || x >= WX || y <= 0 || y >= WY || z < 0 || z >= WZ) return false;
      setBlockRaw(x, y, z, id);
      editsMap[`${x},${y},${z}`] = id;
      markChunkAt(x, z);
      return true;
    }

    // Envanter ve HUD Çizimi
    function initInventoryForDiff(diffKey) {
      const cfg = DIFFICULTIES[diffKey] || DIFFICULTIES.normal;
      inventory = {};
      HOTBAR_BLOCKS.forEach((bid) => {
        inventory[bid] = cfg.infiniteBlocks ? 999 : cfg.starterCount;
      });
    }

    function renderHotbar() {
      const cfg = DIFFICULTIES[difficultyId];
      hotbarEl.innerHTML = "";
      HOTBAR_BLOCKS.forEach((bid, idx) => {
        const b = BLOCKS[bid];
        const slot = document.createElement("button");
        slot.type = "button";
        slot.className = `vx-slot${idx === selectedSlot ? " active" : ""}`;
        const countTxt = cfg.infiniteBlocks ? "∞" : String(inventory[bid] || 0);
        slot.innerHTML = `
          <span style="font-size:0.62rem;color:#94a3b8;width:100%;display:flex;justify-content:space-between;">
            <b>${idx + 1}</b><span>${countTxt}</span>
          </span>
          <span style="width:18px;height:18px;border-radius:4px;background:${b.color};border:1px solid rgba(255,255,255,0.35);"></span>
          <span style="font-size:0.56rem;color:#e2e8f0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${b.name}</span>
        `;
        slot.addEventListener("click", () => {
          selectedSlot = idx;
          renderHotbar();
        });
        hotbarEl.appendChild(slot);
      });
    }

    function renderTopHud() {
      const cfg = DIFFICULTIES[difficultyId];
      const hearts = cfg.id === "peaceful"
        ? "🕊️ Ölümsüz"
        : `${"❤️".repeat(Math.max(0, Math.ceil(health / 2))) || "💔"} (${Math.max(0, Math.ceil(health))}/10)`;
      const timeIcon = dayTime > 0.12 && dayTime < 0.72 ? "☀️ Gündüz" : "🌙 Gece";
      const flyTxt = player.flying ? " • 🪽 Uçuş" : "";
      hudStatus.textContent = `${hearts}  •  ${cfg.label}  •  ${timeIcon}${flyTxt}`;
    }

    // Dünya Serileştirme (Tarayıcı localStorage + PC'ye .json Dosya İndirme / Yükleme)
    function serializeWorld() {
      return {
        format: "boyzxin-voxelworld-v1",
        savedAt: new Date().toISOString(),
        worldName: worldName || "boyzxin-dunyam",
        seed: worldSeed,
        difficulty: difficultyId,
        score,
        health,
        dayTime,
        selectedSlot,
        inventory,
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

    function saveToBrowser(silent = false) {
      try {
        localStorage.setItem(LS_AUTOSAVE, JSON.stringify(serializeWorld()));
        if (!silent) showBanner("💾 Dünya tarayıcıya kaydedildi!");
      } catch {
        if (!silent) showBanner("⚠️ Kayıt alanı dolu!");
      }
    }

    function exportWorldToPC() {
      saveToBrowser(true);
      const payload = JSON.stringify(serializeWorld(), null, 2);
      const blob = new Blob([payload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const cleanName = (worldName || "boyzxin-dunyam").replace(/[^a-zA-Z0-9_-]/g, "-");
      const a = document.createElement("a");
      a.href = url;
      a.download = `${cleanName}.boyzworld.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showBanner(`📥 "${cleanName}.boyzworld.json" bilgisayarınıza indirildi!`);
    }

    function loadFromData(data) {
      if (!data || typeof data.seed !== "number") return false;
      worldSeed = data.seed;
      worldName = data.worldName || "boyzxin-dunyam";
      difficultyId = DIFFICULTIES[data.difficulty] ? data.difficulty : "normal";
      score = Number(data.score) || 0;
      health = Number.isFinite(data.health) ? data.health : 10;
      dayTime = Number.isFinite(data.dayTime) ? data.dayTime : 0.22;
      selectedSlot = Number.isFinite(data.selectedSlot) ? data.selectedSlot : 0;

      generateBaseTerrain(worldSeed);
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

      if (data.inventory && typeof data.inventory === "object") {
        inventory = { ...data.inventory };
      } else {
        initInventoryForDiff(difficultyId);
      }

      if (data.player) {
        player.x = Number(data.player.x) || WX / 2 + 0.5;
        player.y = Number(data.player.y) || 20;
        player.z = Number(data.player.z) || WZ / 2 + 0.5;
        player.yaw = Number(data.player.yaw) || 0.6;
        player.pitch = Number(data.player.pitch) || -0.25;
        player.flying = Boolean(data.player.flying) && difficultyId === "peaceful";
      }
      player.vx = 0;
      player.vy = 0;
      player.vz = 0;
      mobs = [];

      markAllChunksDirty();
      onScore(Math.floor(score));
      syncOverlayUI();
      renderHotbar();
      renderTopHud();
      return true;
    }

    function findSpawnY(cx, cz) {
      let y = WY - 2;
      while (y > 2 && getBlock(Math.floor(cx), y, Math.floor(cz)) === 0) y--;
      return y + 2.3;
    }

    function createFreshWorld(seed = Math.floor(1000 + Math.random() * 900000)) {
      worldSeed = seed;
      editsMap = {};
      mobs = [];
      score = 0;
      health = 10;
      dayTime = 0.22;
      generateBaseTerrain(worldSeed);
      initInventoryForDiff(difficultyId);

      player.x = WX / 2 + 0.5;
      player.z = WZ / 2 + 0.5;
      player.y = findSpawnY(player.x, player.z);
      player.vx = 0;
      player.vy = 0;
      player.vz = 0;
      player.flying = false;

      markAllChunksDirty();
      onScore(0);
      syncOverlayUI();
      renderHotbar();
      renderTopHud();
      saveToBrowser(true);
    }

    // 3D Voxel DDA Raycast (Hedeflenen bloğu ve komşu yüzeyi bulur)
    function raycastBlock(maxDist = 6.5) {
      const dx = Math.sin(player.yaw) * Math.cos(player.pitch);
      const dy = Math.sin(player.pitch);
      const dz = -Math.cos(player.yaw) * Math.cos(player.pitch);

      const ox = player.x;
      const oy = player.y + 1.52;
      const oz = player.z;

      let x = Math.floor(ox);
      let y = Math.floor(oy);
      let z = Math.floor(oz);

      const stepX = dx > 0 ? 1 : -1;
      const stepY = dy > 0 ? 1 : -1;
      const stepZ = dz > 0 ? 1 : -1;

      const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : 1e9;
      const tDeltaY = dy !== 0 ? Math.abs(1 / dy) : 1e9;
      const tDeltaZ = dz !== 0 ? Math.abs(1 / dz) : 1e9;

      let tMaxX = dx > 0 ? (x + 1 - ox) * tDeltaX : (ox - x) * tDeltaX;
      let tMaxY = dy > 0 ? (y + 1 - oy) * tDeltaY : (oy - y) * tDeltaY;
      let tMaxZ = dz > 0 ? (z + 1 - oz) * tDeltaZ : (oz - z) * tDeltaZ;

      let nx = 0, ny = 0, nz = 0;
      let dist = 0;

      while (dist <= maxDist) {
        const b = getBlock(x, y, z);
        if (b !== 0) {
          return { x, y, z, nx, ny, nz, blockId: b };
        }
        if (tMaxX < tMaxY) {
          if (tMaxX < tMaxZ) {
            dist = tMaxX;
            tMaxX += tDeltaX;
            x += stepX;
            nx = -stepX; ny = 0; nz = 0;
          } else {
            dist = tMaxZ;
            tMaxZ += tDeltaZ;
            z += stepZ;
            nx = 0; ny = 0; nz = -stepZ;
          }
        } else {
          if (tMaxY < tMaxZ) {
            dist = tMaxY;
            tMaxY += tDeltaY;
            y += stepY;
            nx = 0; ny = -stepY; nz = 0;
          } else {
            dist = tMaxZ;
            tMaxZ += tDeltaZ;
            z += stepZ;
            nx = 0; ny = 0; nz = -stepZ;
          }
        }
      }
      return null;
    }

    // Yaratığa Vuruş Kontrolü (Sol Tık)
    function tryAttackMob() {
      const dx = Math.sin(player.yaw) * Math.cos(player.pitch);
      const dy = Math.sin(player.pitch);
      const dz = -Math.cos(player.yaw) * Math.cos(player.pitch);
      const ox = player.x;
      const oy = player.y + 1.5;
      const oz = player.z;

      for (let i = mobs.length - 1; i >= 0; i--) {
        const m = mobs[i];
        const vx = m.x - ox;
        const vy = (m.y + 0.8) - oy;
        const vz = m.z - oz;
        const dist = Math.hypot(vx, vy, vz);
        if (dist < 4.2) {
          const dot = (vx * dx + vy * dy + vz * dz) / Math.max(0.001, dist);
          if (dot > 0.86) {
            m.hp--;
            m.vy = 5.5;
            m.x += dx * 0.7;
            m.z += dz * 0.7;
            if (m.hp <= 0) {
              mobs.splice(i, 1);
              const pts = Math.round(35 * DIFFICULTIES[difficultyId].scoreMult);
              score += pts;
              onScore(score);
              showBanner(`⚔️ Yaratık Yok Edildi! +${pts} Puan`);
            }
            return true;
          }
        }
      }
      return false;
    }

    function doBreakOrAttack() {
      if (tryAttackMob()) return;
      const hit = raycastBlock();
      if (!hit) return;
      const def = BLOCKS[hit.blockId];
      if (def && def.unbreakable) {
        showBanner("⛏️ Ana kaya kırılamaz!");
        return;
      }
      if (setWorldBlock(hit.x, hit.y, hit.z, 0)) {
        // Yaprak kırıldığında Odun veya Elmas/Işıktaşı şansı, diğerlerinde kendi bloğunu verir
        const gainId = hit.blockId === 5 ? 4 : hit.blockId;
        if (!DIFFICULTIES[difficultyId].infiniteBlocks && inventory[gainId] !== undefined) {
          inventory[gainId] = (inventory[gainId] || 0) + 1;
        }
        const basePts = hit.blockId === 10 ? 40 : hit.blockId === 9 ? 25 : 5;
        score += Math.round(basePts * DIFFICULTIES[difficultyId].scoreMult);
        onScore(score);
        if (hit.blockId === 10 || hit.blockId === 9) {
          health = Math.min(maxHealth, health + 1);
        }
        renderHotbar();
        renderTopHud();
      }
    }

    function playerIntersectsBlock(bx, by, bz) {
      const r = 0.3;
      return (
        player.x + r > bx &&
        player.x - r < bx + 1 &&
        player.y + 1.72 > by &&
        player.y < by + 1 &&
        player.z + r > bz &&
        player.z - r < bz + 1
      );
    }

    function doPlaceBlock() {
      const hit = raycastBlock();
      if (!hit || (hit.nx === 0 && hit.ny === 0 && hit.nz === 0)) return;
      const tx = hit.x + hit.nx;
      const ty = hit.y + hit.ny;
      const tz = hit.z + hit.nz;
      if (tx < 0 || tx >= WX || ty <= 0 || ty >= WY || tz < 0 || tz >= WZ) return;
      if (getBlock(tx, ty, tz) !== 0) return;
      if (playerIntersectsBlock(tx, ty, tz)) return;

      const blockId = HOTBAR_BLOCKS[selectedSlot];
      const cfg = DIFFICULTIES[difficultyId];
      if (!cfg.infiniteBlocks) {
        if ((inventory[blockId] || 0) <= 0) {
          showBanner("⚠️ Bu bloktan kalmadı! Blok kırarak toplayın.");
          return;
        }
        inventory[blockId]--;
      }

      if (setWorldBlock(tx, ty, tz, blockId)) {
        score += Math.round(4 * cfg.scoreMult);
        onScore(score);
        renderHotbar();
      }
    }

    // AABB Çarpışma ve Fizik
    function collidesAt(px, py, pz) {
      const r = 0.3;
      const minX = Math.floor(px - r);
      const maxX = Math.floor(px + r);
      const minY = Math.floor(py);
      const maxY = Math.floor(py + 1.72);
      const minZ = Math.floor(pz - r);
      const maxZ = Math.floor(pz + r);

      for (let x = minX; x <= maxX; x++) {
        for (let y = minY; y <= maxY; y++) {
          for (let z = minZ; z <= maxZ; z++) {
            if (x < 0 || x >= WX || z < 0 || z >= WZ || y < 0) return true;
            if (getBlock(x, y, z) !== 0) return true;
          }
        }
      }
      return false;
    }

    function updatePhysics(dt) {
      const cfg = DIFFICULTIES[difficultyId];
      dayTime = (dayTime + dt * 0.008) % 1;

      if (cfg.id === "easy" && health < maxHealth) {
        health = Math.min(maxHealth, health + dt * 0.12);
      }
      if (hurtCooldown > 0) hurtCooldown -= dt;

      let fwd = 0;
      let strafe = 0;
      if (keys["w"] || keys["arrowup"] || touchMove.fwd) fwd += 1;
      if (keys["s"] || keys["arrowdown"] || touchMove.back) fwd -= 1;
      if (keys["d"] || keys["arrowright"] || touchMove.right) strafe += 1;
      if (keys["a"] || keys["arrowleft"] || touchMove.left) strafe -= 1;

      const len = Math.hypot(fwd, strafe);
      if (len > 0) {
        fwd /= len;
        strafe /= len;
      }

      const speed = player.flying ? 8.5 : keys["shift"] ? 6.4 : 4.6;
      const sinY = Math.sin(player.yaw);
      const cosY = Math.cos(player.yaw);

      const moveX = (fwd * sinY + strafe * cosY) * speed;
      const moveZ = (fwd * -cosY + strafe * sinY) * speed;

      // X ekseni
      const nx = player.x + moveX * dt;
      if (!collidesAt(nx, player.y, player.z)) player.x = nx;

      // Z ekseni
      const nz = player.z + moveZ * dt;
      if (!collidesAt(player.x, player.y, nz)) player.z = nz;

      // Y ekseni (Yerçekimi veya Uçuş)
      if (player.flying) {
        let up = 0;
        if (keys[" "]) up += 6.5;
        if (keys["shift"]) up -= 6.5;
        const ny = Math.min(WY - 2, Math.max(1.2, player.y + up * dt));
        if (!collidesAt(player.x, ny, player.z)) player.y = ny;
        player.vy = 0;
      } else {
        player.vy -= 21 * dt;
        if (player.vy < player.peakFallVy) player.peakFallVy = player.vy;

        const ny = player.y + player.vy * dt;
        if (!collidesAt(player.x, ny, player.z)) {
          player.y = ny;
          player.onGround = false;
        } else {
          if (player.vy < 0) {
            // Düşme hasarı kontrolü
            if (player.peakFallVy < -13.5 && cfg.fallDmg > 0) {
              const dmg = Math.round((Math.abs(player.peakFallVy) - 13) * cfg.fallDmg);
              if (dmg > 0) applyDamage(dmg, "Yüksekten düştün!");
            }
            player.onGround = true;
          }
          player.peakFallVy = 0;
          player.vy = 0;
        }
      }

      // Yaratık (Zombie) Sistemi (Kolay / Normal / Zor)
      if (cfg.maxMobs === 0) {
        mobs = [];
      } else {
        mobSpawnTimer -= dt;
        if (mobSpawnTimer <= 0 && mobs.length < cfg.maxMobs) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 10 + Math.random() * 8;
          const mx = Math.max(2, Math.min(WX - 3, player.x + Math.cos(ang) * dist));
          const mz = Math.max(2, Math.min(WZ - 3, player.z + Math.sin(ang) * dist));
          mobs.push({
            x: mx,
            y: findSpawnY(mx, mz),
            z: mz,
            vy: 0,
            hp: cfg.id === "hard" ? 4 : 3
          });
          mobSpawnTimer = cfg.id === "hard" ? 4.5 : 7.5;
        }

        for (const m of mobs) {
          const dx = player.x - m.x;
          const dz = player.z - m.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.75) {
            const vx = (dx / d) * cfg.mobSpeed * dt;
            const vz = (dz / d) * cfg.mobSpeed * dt;
            if (!collidesAt(m.x + vx, m.y, m.z)) {
              m.x += vx;
            } else if (m.vy === 0) {
              m.vy = 6.8; // Engele takılınca zıpla
            }
            if (!collidesAt(m.x, m.y, m.z + vz)) {
              m.z += vz;
            } else if (m.vy === 0) {
              m.vy = 6.8;
            }
          } else if (Math.abs(player.y - m.y) < 1.8 && hurtCooldown <= 0) {
            hurtCooldown = 1.1;
            applyDamage(cfg.mobDamage, "🧟 Yaratık saldırdı!");
          }

          m.vy -= 20 * dt;
          const my = m.y + m.vy * dt;
          if (!collidesAt(m.x, my, m.z)) {
            m.y = my;
          } else {
            m.vy = 0;
          }
        }
      }
    }

    function applyDamage(amount, reason) {
      if (DIFFICULTIES[difficultyId].id === "peaceful") return;
      health -= amount;
      renderTopHud();
      showBanner(`💔 ${reason} (-${amount} Can)`);
      if (health <= 0) {
        health = 10;
        player.x = WX / 2 + 0.5;
        player.z = WZ / 2 + 0.5;
        player.y = findSpawnY(player.x, player.z);
        mobs = [];
        onGameOver(score);
        renderTopHud();
        showBanner("💀 Yeniden doğdun! Skorun kaydedildi.");
      }
    }

    // Matris Yardımcıları (WebGL Column-Major)
    function perspectiveMat(fovRad, aspect, near, far) {
      const f = 1.0 / Math.tan(fovRad / 2);
      const nf = 1 / (near - far);
      return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, 2 * far * near * nf, 0
      ]);
    }

    function mulMat4(a, b) {
      const out = new Float32Array(16);
      for (let col = 0; col < 4; col++) {
        for (let row = 0; row < 4; row++) {
          out[col * 4 + row] =
            a[0 * 4 + row] * b[col * 4 + 0] +
            a[1 * 4 + row] * b[col * 4 + 1] +
            a[2 * 4 + row] * b[col * 4 + 2] +
            a[3 * 4 + row] * b[col * 4 + 3];
        }
      }
      return out;
    }

    function viewMatrix(ex, ey, ez, yaw, pitch) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);

      // Forward = (sy*cp, sp, -cy*cp), Right = (cy, 0, sy), Up = Right x Forward = (-sy*sp, cp, cy*sp)
      const rx = cy, ry = 0, rz = sy;
      const ux = -sy * sp, uy = cp, uz = cy * sp;
      const fx = sy * cp, fy = sp, fz = -cy * cp;

      return new Float32Array([
        rx, ux, -fx, 0,
        ry, uy, -fy, 0,
        rz, uz, -fz, 0,
        -(rx * ex + ry * ey + rz * ez),
        -(ux * ex + uy * ey + uz * ez),
        fx * ex + fy * ey + fz * ez,
        1
      ]);
    }

    // 3D Çizim Döngüsü
    function drawScene() {
      const rect = canvas.getBoundingClientRect();
      const cw = Math.max(320, Math.floor(rect.width));
      const ch = Math.max(240, Math.floor(rect.height));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      gl.viewport(0, 0, canvas.width, canvas.height);

      // Gündüz / Gece Gökyüzü Rengi
      const dayFactor = Math.max(0.15, Math.min(1, 0.5 + Math.sin(dayTime * Math.PI * 2) * 0.55));
      const skyR = 0.05 + dayFactor * 0.33;
      const skyG = 0.08 + dayFactor * 0.54;
      const skyB = 0.18 + dayFactor * 0.72;

      gl.clearColor(skyR, skyG, skyB, 1.0);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const camX = player.x;
      const camY = player.y + 1.52;
      const camZ = player.z;

      const proj = perspectiveMat((70 * Math.PI) / 180, canvas.width / canvas.height, 0.1, 65.0);
      const view = viewMatrix(camX, camY, camZ, player.yaw, player.pitch);
      const pv = mulMat4(proj, view);

      gl.useProgram(worldProgram);
      gl.uniformMatrix4fv(wLoc.uProjView, false, pv);
      gl.uniform3f(wLoc.uCamPos, camX, camY, camZ);
      gl.uniform3f(wLoc.uSkyColor, skyR, skyG, skyB);
      gl.uniform1f(wLoc.uDayFactor, dayFactor);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.uniform1i(wLoc.uTex, 0);

      gl.enableVertexAttribArray(wLoc.aPos);
      gl.enableVertexAttribArray(wLoc.aUV);
      gl.enableVertexAttribArray(wLoc.aLight);

      const stride = 6 * 4;
      for (const chunk of chunks) {
        if (chunk.dirty) rebuildChunk(chunk);
        if (chunk.vertexCount === 0) continue;
        gl.bindBuffer(gl.ARRAY_BUFFER, chunk.vbo);
        gl.vertexAttribPointer(wLoc.aPos, 3, gl.FLOAT, false, stride, 0);
        gl.vertexAttribPointer(wLoc.aUV, 2, gl.FLOAT, false, stride, 12);
        gl.vertexAttribPointer(wLoc.aLight, 1, gl.FLOAT, false, stride, 20);
        gl.drawArrays(gl.TRIANGLES, 0, chunk.vertexCount);
      }

      // 3D Yaratıkları Çiz (Tile 13)
      if (mobs.length > 0) {
        const mobVerts = [];
        const u0 = 13 / 16 + 0.002;
        const u1 = 14 / 16 - 0.002;
        for (const m of mobs) {
          const r = 0.36;
          const h = 1.55;
          for (const f of FACES) {
            const qi = [0, 1, 2, 0, 2, 3];
            for (const i of qi) {
              const v = f.verts[i];
              const uv = f.uvs[i];
              mobVerts.push(
                m.x - r + v[0] * r * 2,
                m.y + v[1] * h,
                m.z - r + v[2] * r * 2,
                uv[0] === 0 ? u0 : u1,
                uv[1] === 0 ? 0.01 : 0.99,
                f.light
              );
            }
          }
        }
        gl.disable(gl.CULL_FACE);
        gl.bindBuffer(gl.ARRAY_BUFFER, mobBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mobVerts), gl.DYNAMIC_DRAW);
        gl.vertexAttribPointer(wLoc.aPos, 3, gl.FLOAT, false, stride, 0);
        gl.vertexAttribPointer(wLoc.aUV, 2, gl.FLOAT, false, stride, 12);
        gl.vertexAttribPointer(wLoc.aLight, 1, gl.FLOAT, false, stride, 20);
        gl.drawArrays(gl.TRIANGLES, 0, mobVerts.length / 6);
      }

      // Seçili Bloğun Çevresine Neon/Siyah 3D Çerçeve Çiz
      const hit = raycastBlock();
      if (hit) {
        const pad = 0.006;
        const x0 = hit.x - pad, x1 = hit.x + 1 + pad;
        const y0 = hit.y - pad, y1 = hit.y + 1 + pad;
        const z0 = hit.z - pad, z1 = hit.z + 1 + pad;
        const boxLines = new Float32Array([
          x0,y0,z0, x1,y0,z0,  x1,y0,z0, x1,y0,z1,  x1,y0,z1, x0,y0,z1,  x0,y0,z1, x0,y0,z0,
          x0,y1,z0, x1,y1,z0,  x1,y1,z0, x1,y1,z1,  x1,y1,z1, x0,y1,z1,  x0,y1,z1, x0,y1,z0,
          x0,y0,z0, x0,y1,z0,  x1,y0,z0, x1,y1,z0,  x1,y0,z1, x1,y1,z1,  x0,y0,z1, x0,y1,z1
        ]);
        gl.useProgram(lineProgram);
        gl.uniformMatrix4fv(lLoc.uProjView, false, pv);
        gl.uniform4f(lLoc.uColor, 0.0, 0.95, 1.0, 1.0);
        gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, boxLines, gl.DYNAMIC_DRAW);
        gl.disableVertexAttribArray(wLoc.aUV);
        gl.disableVertexAttribArray(wLoc.aLight);
        gl.enableVertexAttribArray(lLoc.aPos);
        gl.vertexAttribPointer(lLoc.aPos, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.LINES, 0, 24);
      }
    }

    // Menü & Kontroller Etkileşimi
    const diffGrid = menuOverlay.querySelector("#vxDiffGrid");
    const diffDesc = menuOverlay.querySelector("#vxDiffDesc");
    const worldNameInput = menuOverlay.querySelector("#vxWorldNameInput");
    const seedTag = menuOverlay.querySelector("#vxWorldSeedTag");

    function syncOverlayUI() {
      worldNameInput.value = worldName;
      seedTag.textContent = `Tohum: #${worldSeed}`;
      diffGrid.innerHTML = "";
      Object.values(DIFFICULTIES).forEach((d) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `vx-diff-btn${d.id === difficultyId ? " active" : ""}`;
        btn.textContent = d.label;
        btn.addEventListener("click", () => {
          difficultyId = d.id;
          if (difficultyId !== "peaceful") player.flying = false;
          initInventoryForDiff(difficultyId);
          syncOverlayUI();
          renderHotbar();
          renderTopHud();
          saveToBrowser(true);
        });
        diffGrid.appendChild(btn);
      });
      diffDesc.textContent = DIFFICULTIES[difficultyId].desc;
    }

    worldNameInput.addEventListener("input", (e) => {
      worldName = e.target.value.trim() || "boyzxin-dunyam";
    });

    function openMenuOverlay() {
      menuOpen = true;
      menuOverlay.style.display = "flex";
      if (document.pointerLockElement === canvas) {
        document.exitPointerLock?.();
      }
      syncOverlayUI();
    }

    function safePointerLock() {
      try {
        const res = canvas.requestPointerLock?.();
        if (res && typeof res.catch === "function") res.catch(() => {});
      } catch {}
    }

    function closeMenuAndPlay() {
      menuOpen = false;
      menuOverlay.style.display = "none";
      safePointerLock();
    }

    menuOverlay.querySelector("#vxResumePlayBtn").addEventListener("click", closeMenuAndPlay);
    menuOverlay.querySelector("#vxNewWorldBtn").addEventListener("click", () => {
      worldName = worldNameInput.value.trim() || "boyzxin-dunyam";
      createFreshWorld();
      showBanner("🌍 Yeni 3D dünya oluşturuldu!");
    });

    // Kayıt / İndirme / Yükleme Butonları
    hudActions.querySelector("#vxMenuBtn").addEventListener("click", openMenuOverlay);
    hudActions.querySelector("#vxQuickSaveBtn").addEventListener("click", () => saveToBrowser(false));
    hudActions.querySelector("#vxExportPcBtn").addEventListener("click", exportWorldToPC);
    menuOverlay.querySelector("#vxOverlayExportBtn").addEventListener("click", exportWorldToPC);

    const fileInput = hudActions.querySelector("#vxFileInput");
    hudActions.querySelector("#vxImportPcBtn").addEventListener("click", () => fileInput.click());
    menuOverlay.querySelector("#vxOverlayImportBtn").addEventListener("click", () => fileInput.click());

    fileInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (loadFromData(parsed)) {
            saveToBrowser(true);
            showBanner(`📂 "${parsed.worldName || file.name}" dünyası yüklendi!`);
          } else {
            showBanner("⚠️ Geçersiz dünya dosyası!");
          }
        } catch {
          showBanner("⚠️ Dosya okunamadı!");
        }
      };
      reader.readAsText(file);
      fileInput.value = "";
    });

    // Fare Bakışı & Tıklama (Pointer Lock + Sürükleme Desteği)
    let isDraggingLook = false;
    let lastDragPos = null;

    function onMouseMove(e) {
      if (menuOpen) return;
      if (document.pointerLockElement === canvas) {
        player.yaw += e.movementX * 0.0026;
        player.pitch = Math.max(-1.5, Math.min(1.5, player.pitch - e.movementY * 0.0026));
      } else if (isDraggingLook && lastDragPos) {
        const dx = e.clientX - lastDragPos.x;
        const dy = e.clientY - lastDragPos.y;
        player.yaw += dx * 0.005;
        player.pitch = Math.max(-1.5, Math.min(1.5, player.pitch - dy * 0.005));
        lastDragPos = { x: e.clientX, y: e.clientY };
      }
    }

    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    canvas.addEventListener("mousedown", (e) => {
      if (menuOpen) return;
      if (document.pointerLockElement !== canvas) {
        safePointerLock();
        isDraggingLook = true;
        lastDragPos = { x: e.clientX, y: e.clientY };
      }
      if (e.button === 0) doBreakOrAttack();
      else if (e.button === 2) doPlaceBlock();
    });

    window.addEventListener("mouseup", () => { isDraggingLook = false; });
    window.addEventListener("mousemove", onMouseMove);

    canvas.addEventListener("wheel", (e) => {
      if (menuOpen) return;
      e.preventDefault();
      selectedSlot = (selectedSlot + (e.deltaY > 0 ? 1 : 8)) % 9;
      renderHotbar();
    }, { passive: false });

    // Dokunmatik Kontroller
    let touchLookId = null;
    let touchLookPos = null;
    canvas.addEventListener("touchstart", (e) => {
      if (menuOpen) return;
      const t = e.changedTouches[0];
      touchLookId = t.identifier;
      touchLookPos = { x: t.clientX, y: t.clientY };
    }, { passive: true });

    canvas.addEventListener("touchmove", (e) => {
      if (menuOpen || touchLookId === null) return;
      for (const t of e.changedTouches) {
        if (t.identifier === touchLookId && touchLookPos) {
          player.yaw += (t.clientX - touchLookPos.x) * 0.006;
          player.pitch = Math.max(-1.5, Math.min(1.5, player.pitch - (t.clientY - touchLookPos.y) * 0.006));
          touchLookPos = { x: t.clientX, y: t.clientY };
        }
      }
    }, { passive: true });

    touchPad.querySelectorAll("[data-mv]").forEach((btn) => {
      const k = btn.dataset.mv;
      btn.addEventListener("pointerdown", (e) => { e.preventDefault(); touchMove[k] = true; });
      btn.addEventListener("pointerup", () => { touchMove[k] = false; });
      btn.addEventListener("pointerleave", () => { touchMove[k] = false; });
    });
    touchPad.querySelector("#vxTouchBreak").addEventListener("click", doBreakOrAttack);
    touchPad.querySelector("#vxTouchPlace").addEventListener("click", doPlaceBlock);
    touchPad.querySelector("#vxTouchJump").addEventListener("click", () => {
      if (player.onGround) player.vy = 7.6;
    });

    // Klavye Kontrolleri
    function onKeyDown(e) {
      if (document.activeElement === worldNameInput) return;
      const k = e.key.toLowerCase();

      if (k === "m" || k === "escape") {
        if (!menuOpen) {
          openMenuOverlay();
        }
        return;
      }

      if (menuOpen) return;

      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        e.preventDefault();
      }

      if (k >= "1" && k <= "9") {
        selectedSlot = parseInt(k, 10) - 1;
        renderHotbar();
      }

      if (k === "f") doBreakOrAttack();
      if (k === "r" || k === "e") doPlaceBlock();

      if (k === " " && !keys[" "]) {
        const now = performance.now();
        if (difficultyId === "peaceful" && now - lastSpaceTap < 320) {
          player.flying = !player.flying;
          renderTopHud();
          showBanner(player.flying ? "🪽 Uçuş Modu Açık" : "🚶 Yürüyüş Modu");
        } else if (!player.flying && player.onGround) {
          player.vy = 7.6;
          player.onGround = false;
        }
        lastSpaceTap = now;
      }

      keys[k] = true;
    }

    function onKeyUp(e) {
      keys[e.key.toLowerCase()] = false;
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    // Başlangıç: Varsa otomatik kayıtlı dünyayı aç, yoksa taze dünya üret
    try {
      const savedRaw = localStorage.getItem(LS_AUTOSAVE);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw);
        if (!loadFromData(parsed)) createFreshWorld();
      } else {
        createFreshWorld();
      }
    } catch {
      createFreshWorld();
    }

    // Ana Oyun Döngüsü
    let hudTick = 0;
    function loop(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!menuOpen) {
        updatePhysics(dt);
        hudTick += dt;
        if (hudTick > 0.5) {
          hudTick = 0;
          renderTopHud();
        }
      }

      drawScene();
      animId = requestAnimationFrame(loop);
    }

    animId = requestAnimationFrame(loop);

    return {
      restart() {
        createFreshWorld();
        openMenuOverlay();
      },
      destroy() {
        saveToBrowser(true);
        cancelAnimationFrame(animId);
        clearTimeout(bannerTimer);
        if (document.pointerLockElement === canvas) {
          document.exitPointerLock?.();
        }
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("mousemove", onMouseMove);
      }
    };
  }
});
