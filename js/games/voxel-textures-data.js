// boyzxin Three.js Minecraft Veri, 16x16 Piksel Dokular, 3D El/Eşya Modelleri, Craft Tarifleri ve SFX
(function () {
  // Eşya ve Blok Kimlikleri
  const ITEM = {
    GRASS: 1,
    DIRT: 2,
    STONE: 3,
    COBBLESTONE: 4,
    OAK_LOG: 5,
    PLANKS: 6,
    LEAVES: 7,
    SAND: 8,
    WATER: 9,
    CRAFTING_TABLE: 10,
    BEDROCK: 11,
    STICK: 101,
    WOOD_PICKAXE: 102,
    STONE_PICKAXE: 103,
    WOOD_AXE: 104
  };

  // Atlas Karo Sırası (Her biri 16x16 piksel, toplam 16 karo = 256x16)
  // 0:GrassTop, 1:GrassSide, 2:Dirt, 3:Stone, 4:Cobble, 5:LogSide, 6:LogTop,
  // 7:Planks, 8:Leaves, 9:Sand, 10:Water, 11:CraftTop, 12:CraftSide, 13:Bedrock, 14:SkinArm
  const ITEMS_META = {
    [ITEM.GRASS]: {
      id: ITEM.GRASS,
      name: "Çimen Bloğu",
      isBlock: true,
      hardness: 0.45,
      prefTool: "shovel",
      dropId: ITEM.GRASS,
      soundMat: "grass",
      faces: { top: 0, bottom: 2, side: 1 }
    },
    [ITEM.DIRT]: {
      id: ITEM.DIRT,
      name: "Toprak",
      isBlock: true,
      hardness: 0.42,
      prefTool: "shovel",
      dropId: ITEM.DIRT,
      soundMat: "grass",
      faces: { top: 2, bottom: 2, side: 2 }
    },
    [ITEM.STONE]: {
      id: ITEM.STONE,
      name: "Taş",
      isBlock: true,
      hardness: 1.65,
      prefTool: "pickaxe",
      dropId: ITEM.COBBLESTONE, // Gerçek Minecraft gibi Taş kırılınca Kırıktaş düşer
      soundMat: "stone",
      faces: { top: 3, bottom: 3, side: 3 }
    },
    [ITEM.COBBLESTONE]: {
      id: ITEM.COBBLESTONE,
      name: "Kırıktaş",
      isBlock: true,
      hardness: 1.75,
      prefTool: "pickaxe",
      dropId: ITEM.COBBLESTONE,
      soundMat: "stone",
      faces: { top: 4, bottom: 4, side: 4 }
    },
    [ITEM.OAK_LOG]: {
      id: ITEM.OAK_LOG,
      name: "Odun Kütüğü",
      isBlock: true,
      hardness: 0.85,
      prefTool: "axe",
      dropId: ITEM.OAK_LOG,
      soundMat: "wood",
      faces: { top: 6, bottom: 6, side: 5 }
    },
    [ITEM.PLANKS]: {
      id: ITEM.PLANKS,
      name: "Tahta Kalas",
      isBlock: true,
      hardness: 0.75,
      prefTool: "axe",
      dropId: ITEM.PLANKS,
      soundMat: "wood",
      faces: { top: 7, bottom: 7, side: 7 }
    },
    [ITEM.LEAVES]: {
      id: ITEM.LEAVES,
      name: "Yaprak",
      isBlock: true,
      hardness: 0.22,
      prefTool: "any",
      dropId: ITEM.LEAVES,
      soundMat: "grass",
      faces: { top: 8, bottom: 8, side: 8 }
    },
    [ITEM.SAND]: {
      id: ITEM.SAND,
      name: "Kum",
      isBlock: true,
      hardness: 0.38,
      prefTool: "shovel",
      dropId: ITEM.SAND,
      soundMat: "sand",
      faces: { top: 9, bottom: 9, side: 9 }
    },
    [ITEM.WATER]: {
      id: ITEM.WATER,
      name: "Su",
      isBlock: true,
      transparent: true,
      liquid: true,
      unbreakable: true,
      hardness: 999,
      soundMat: "water",
      faces: { top: 10, bottom: 10, side: 10 }
    },
    [ITEM.CRAFTING_TABLE]: {
      id: ITEM.CRAFTING_TABLE,
      name: "Çalışma Masası",
      isBlock: true,
      hardness: 0.85,
      prefTool: "axe",
      dropId: ITEM.CRAFTING_TABLE,
      soundMat: "wood",
      faces: { top: 11, bottom: 7, side: 12 }
    },
    [ITEM.BEDROCK]: {
      id: ITEM.BEDROCK,
      name: "Katman Kayası",
      isBlock: true,
      unbreakable: true,
      hardness: 999,
      soundMat: "stone",
      faces: { top: 13, bottom: 13, side: 13 }
    },
    [ITEM.STICK]: {
      id: ITEM.STICK,
      name: "Çubuk",
      isBlock: false,
      toolType: "stick",
      speedMult: 1
    },
    [ITEM.WOOD_PICKAXE]: {
      id: ITEM.WOOD_PICKAXE,
      name: "Tahta Kazma",
      isBlock: false,
      toolType: "pickaxe",
      speedMult: 3.4
    },
    [ITEM.STONE_PICKAXE]: {
      id: ITEM.STONE_PICKAXE,
      name: "Taş Kazma",
      isBlock: false,
      toolType: "pickaxe",
      speedMult: 6.0
    },
    [ITEM.WOOD_AXE]: {
      id: ITEM.WOOD_AXE,
      name: "Tahta Balta",
      isBlock: false,
      toolType: "axe",
      speedMult: 3.2
    }
  };

  // ==================== 16x16 PİKSEL SANATI DOKU ÜRETİCİSİ ====================
  function seededRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function makeTileCanvas() {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 16;
    return c;
  }

  function drawSpeckled(ctx, seed, palette) {
    const rnd = seededRng(seed);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const r = rnd();
        let col = palette[0];
        if (r < 0.22) col = palette[1];
        else if (r < 0.42) col = palette[2];
        else if (r > 0.88 && palette[3]) col = palette[3];
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  function buildAllTileCanvases() {
    const tiles = [];
    for (let i = 0; i < 16; i++) tiles.push(makeTileCanvas());

    // 0: Çimen Üst (Grass Top)
    drawSpeckled(tiles[0].getContext("2d"), 101, ["#52a535", "#438e29", "#61b842", "#6ec94d"]);

    // 2: Toprak (Dirt)
    {
      const g = tiles[2].getContext("2d");
      drawSpeckled(g, 202, ["#79553a", "#63432c", "#8a6245", "#523622"]);
      g.fillStyle = "#948b82";
      g.fillRect(3, 5, 1, 1);
      g.fillRect(11, 12, 1, 1);
      g.fillRect(13, 3, 1, 1);
    }

    // 1: Çimen Yan (Grass Side — üstü çimen saçaklı, altı toprak)
    {
      const g = tiles[1].getContext("2d");
      g.drawImage(tiles[2], 0, 0);
      const heights = [3, 4, 3, 2, 4, 5, 3, 2, 3, 4, 3, 5, 4, 2, 3, 4];
      const rnd = seededRng(155);
      for (let x = 0; x < 16; x++) {
        const h = heights[x];
        for (let y = 0; y < h; y++) {
          g.fillStyle = rnd() > 0.45 ? "#52a535" : "#438e29";
          g.fillRect(x, y, 1, 1);
        }
        g.fillStyle = "#4a311f"; // Çimen altı gölge pikseli
        g.fillRect(x, h, 1, 1);
      }
    }

    // 3: Taş (Stone — katmanlı doğal kaya dokusu)
    {
      const g = tiles[3].getContext("2d");
      drawSpeckled(g, 303, ["#7d7d7d", "#707070", "#8a8a8a", "#636363"]);
      g.fillStyle = "#5c5c5c";
      g.fillRect(2, 3, 4, 1);
      g.fillRect(9, 7, 5, 1);
      g.fillRect(1, 11, 5, 1);
      g.fillRect(8, 14, 4, 1);
    }

    // 4: Kırıktaş (Cobblestone — belirgin taş derzleri)
    {
      const g = tiles[4].getContext("2d");
      drawSpeckled(g, 404, ["#767676", "#626262", "#8f8f8f", "#9e9e9e"]);
      const stones = [
        [0, 0, 6, 5], [6, 0, 6, 4], [12, 0, 4, 6],
        [0, 5, 5, 6], [5, 4, 6, 6], [11, 6, 5, 5],
        [0, 11, 7, 5], [7, 10, 5, 6], [12, 11, 4, 5]
      ];
      stones.forEach(([sx, sy, sw, sh], idx) => {
        g.fillStyle = idx % 2 === 0 ? "#858585" : "#707070";
        g.fillRect(sx + 1, sy + 1, sw - 1, sh - 1);
        g.fillStyle = "#9c9c9c";
        g.fillRect(sx + 1, sy + 1, Math.max(1, sw - 2), 1);
        g.fillStyle = "#424242";
        g.fillRect(sx, sy, sw, 1);
        g.fillRect(sx, sy, 1, sh);
      });
    }

    // 5: Odun Kütüğü Yan (Oak Log Bark)
    {
      const g = tiles[5].getContext("2d");
      const rnd = seededRng(505);
      for (let x = 0; x < 16; x++) {
        const stripe = x % 4 === 0 ? "#42311d" : x % 2 === 0 ? "#59432a" : "#6b5133";
        for (let y = 0; y < 16; y++) {
          g.fillStyle = rnd() < 0.2 ? "#382816" : stripe;
          g.fillRect(x, y, 1, 1);
        }
      }
    }

    // 6: Odun Kütüğü Üst/Alt (Oak Log Rings)
    {
      const g = tiles[6].getContext("2d");
      g.fillStyle = "#59432a";
      g.fillRect(0, 0, 16, 16);
      g.fillStyle = "#b8945f";
      g.fillRect(2, 2, 12, 12);
      g.fillStyle = "#9c7a49";
      g.fillRect(4, 4, 8, 8);
      g.fillStyle = "#c7a46f";
      g.fillRect(5, 5, 6, 6);
      g.fillStyle = "#87673b";
      g.fillRect(7, 7, 2, 2);
    }

    // 7: Tahta Kalas (Oak Planks)
    {
      const g = tiles[7].getContext("2d");
      drawSpeckled(g, 707, ["#a8844c", "#9c7842", "#b8935a", "#c49f66"]);
      for (let row = 0; row < 4; row++) {
        const y = row * 4;
        g.fillStyle = "#6e5229";
        g.fillRect(0, y + 3, 16, 1);
        const jointX = (row * 6 + 4) % 15;
        g.fillRect(jointX, y, 1, 4);
      }
    }

    // 8: Yaprak (Leaves)
    {
      const g = tiles[8].getContext("2d");
      drawSpeckled(g, 808, ["#2e7322", "#1e5215", "#3d8c2f", "#14380d"]);
    }

    // 9: Kum (Sand)
    {
      const g = tiles[9].getContext("2d");
      drawSpeckled(g, 909, ["#dcd39e", "#cfc48a", "#e8e0b0", "#c2b578"]);
    }

    // 10: Su (Water)
    {
      const g = tiles[10].getContext("2d");
      drawSpeckled(g, 1010, ["#2563eb", "#1d4ed8", "#3b82f6", "#60a5fa"]);
      g.fillStyle = "#93c5fd";
      g.fillRect(2, 3, 4, 1);
      g.fillRect(9, 8, 5, 1);
      g.fillRect(4, 13, 4, 1);
    }

    // 11: Çalışma Masası Üst (Crafting Table Top — 3x3 Izgara)
    {
      const g = tiles[11].getContext("2d");
      g.drawImage(tiles[7], 0, 0);
      g.fillStyle = "#543b1c";
      g.fillRect(1, 1, 14, 14);
      g.fillStyle = "#b8935a";
      g.fillRect(2, 2, 12, 12);
      g.fillStyle = "#4a3216";
      // 3x3 çizgiler
      g.fillRect(5, 2, 1, 12);
      g.fillRect(10, 2, 1, 12);
      g.fillRect(2, 5, 12, 1);
      g.fillRect(2, 10, 12, 1);
    }

    // 12: Çalışma Masası Yan (Crafting Table Side — Alet Silüetli)
    {
      const g = tiles[12].getContext("2d");
      g.drawImage(tiles[7], 0, 0);
      g.fillStyle = "#4a3216";
      g.fillRect(0, 0, 16, 3);
      g.fillRect(1, 0, 1, 16);
      g.fillRect(14, 0, 1, 16);
      // Küçük testere & çekiç piksel motifi
      g.fillStyle = "#cbd5e1";
      g.fillRect(4, 5, 2, 5);
      g.fillRect(10, 5, 3, 2);
      g.fillStyle = "#5c3d1e";
      g.fillRect(4, 10, 2, 3);
      g.fillRect(11, 7, 1, 6);
    }

    // 13: Katman Kayası (Bedrock)
    drawSpeckled(tiles[13].getContext("2d"), 1313, ["#242424", "#121212", "#3d3d3d", "#575757"]);

    // 14: Oyuncu Kolu (Skin + Kıyafet)
    {
      const g = tiles[14].getContext("2d");
      drawSpeckled(g, 1414, ["#d9a077", "#c98e65", "#e3ad86", "#bf835a"]);
      g.fillStyle = "#0891b2";
      g.fillRect(0, 11, 16, 5);
    }

    return tiles;
  }

  // 16x16 Alet Piksel Matrisleri (Hem 2D Envanter İkonu hem 3D Elde Tutulan Voxel Modeli için!)
  // '.' = Boş, 'S' = Çubuk Sap (#7c562b), 'W' = Tahta Başlık (#b8935a), 'B' = Tahta Koyu (#856332),
  // 'C' = Taş Başlık (#8a8a8a), 'D' = Taş Koyu (#5c5c5c)
  const TOOL_SPRITES = {
    [ITEM.STICK]: [
      "................",
      "................",
      "............SS..",
      "...........SS...",
      "..........SS....",
      ".........SS.....",
      "........SS......",
      ".......SS.......",
      "......SS........",
      ".....SS.........",
      "....SS..........",
      "...SS...........",
      "..SS............",
      "................",
      "................",
      "................"
    ],
    [ITEM.WOOD_PICKAXE]: [
      "................",
      ".....WWWWWW.....",
      "...WWWWWWWWW....",
      "..WWB....SWWW...",
      "..WB....SS.WW...",
      ".......SS...WB..",
      "......SS....B...",
      ".....SS.........",
      "....SS..........",
      "...SS...........",
      "..SS............",
      ".SS.............",
      ".S..............",
      "................",
      "................",
      "................"
    ],
    [ITEM.STONE_PICKAXE]: [
      "................",
      ".....CCCCCC.....",
      "...CCCCCCCCC....",
      "..CCD....SCCC...",
      "..CD....SS.CC...",
      ".......SS...CD..",
      "......SS....D...",
      ".....SS.........",
      "....SS..........",
      "...SS...........",
      "..SS............",
      ".SS.............",
      ".S..............",
      "................",
      "................",
      "................"
    ],
    [ITEM.WOOD_AXE]: [
      "................",
      ".......WWWW.....",
      "......WWWWW.....",
      ".....WWWWWW.....",
      ".....WWB.SS.....",
      "......B.SS......",
      ".......SS.......",
      "......SS........",
      ".....SS.........",
      "....SS..........",
      "...SS...........",
      "..SS............",
      ".SS.............",
      "................",
      "................",
      "................"
    ]
  };

  const PIXEL_COLORS = {
    S: "#7c562b",
    W: "#b8935a",
    B: "#78582b",
    C: "#969696",
    D: "#5e5e5e"
  };

  function createTexturesAndIcons(THREE) {
    const tiles = buildAllTileCanvases();

    // 256x16 Birleşik Atlas
    const atlasCanvas = document.createElement("canvas");
    atlasCanvas.width = 256;
    atlasCanvas.height = 16;
    const actx = atlasCanvas.getContext("2d");
    tiles.forEach((t, idx) => actx.drawImage(t, idx * 16, 0));

    const atlasTexture = new THREE.CanvasTexture(atlasCanvas);
    atlasTexture.magFilter = THREE.NearestFilter;
    atlasTexture.minFilter = THREE.NearestFilter;
    atlasTexture.generateMipmaps = false;

    const tileTextures = tiles.map((t) => {
      const tex = new THREE.CanvasTexture(t);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      return tex;
    });

    // Envanter / Hotbar için 32x32 Net Piksel İkon URL'leri
    const iconUrls = {};
    Object.values(ITEMS_META).forEach((meta) => {
      const c = document.createElement("canvas");
      c.width = 32;
      c.height = 32;
      const g = c.getContext("2d");
      g.imageSmoothingEnabled = false;

      if (meta.isBlock) {
        // İzometrik/Ön-Üst hissedilen net blok ikonu
        g.drawImage(tiles[meta.faces.side], 2, 6, 28, 24);
        g.drawImage(tiles[meta.faces.top], 4, 2, 24, 7);
        g.strokeStyle = "rgba(0,0,0,0.45)";
        g.strokeRect(2.5, 2.5, 27, 27);
      } else {
        const sprite = TOOL_SPRITES[meta.id];
        if (sprite) {
          for (let y = 0; y < 16; y++) {
            for (let x = 0; x < 16; x++) {
              const ch = sprite[y][x];
              if (ch !== "." && PIXEL_COLORS[ch]) {
                g.fillStyle = PIXEL_COLORS[ch];
                g.fillRect(x * 2, y * 2, 2, 2);
              }
            }
          }
        }
      }
      iconUrls[meta.id] = c.toDataURL();
    });

    return { atlasTexture, tileTextures, iconUrls };
  }

  // ==================== 3D SAĞ EL / BLOK / KAZMA MODELİ (VIEWMODEL) ====================
  function buildViewmodelMesh(THREE, itemId, tileTextures) {
    const group = new THREE.Group();
    const meta = itemId ? ITEMS_META[itemId] : null;

    if (!meta) {
      // Boş El: Gerçek Minecraft tarzı sağ oyuncu kolu
      const armGeo = new THREE.BoxGeometry(0.24, 0.68, 0.24);
      const armMat = new THREE.MeshLambertMaterial({ map: tileTextures[14] });
      const arm = new THREE.Mesh(armGeo, armMat);
      arm.rotation.z = 0.28;
      arm.rotation.x = -0.75;
      group.add(arm);
      return group;
    }

    if (meta.isBlock) {
      // Elde tutulan küçük 3D dokulu blok
      const mats = [
        new THREE.MeshLambertMaterial({ map: tileTextures[meta.faces.side] }),
        new THREE.MeshLambertMaterial({ map: tileTextures[meta.faces.side] }),
        new THREE.MeshLambertMaterial({ map: tileTextures[meta.faces.top] }),
        new THREE.MeshLambertMaterial({ map: tileTextures[meta.faces.bottom] }),
        new THREE.MeshLambertMaterial({ map: tileTextures[meta.faces.side] }),
        new THREE.MeshLambertMaterial({ map: tileTextures[meta.faces.side] })
      ];
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), mats);
      cube.rotation.y = Math.PI * 0.25;
      cube.rotation.x = 0.2;
      group.add(cube);
      return group;
    }

    // Elde tutulan 3D Kazma / Balta / Çubuk Voxel Modeli
    const sprite = TOOL_SPRITES[itemId] || TOOL_SPRITES[ITEM.STICK];
    const pxSize = 0.032;
    const boxGeo = new THREE.BoxGeometry(pxSize, pxSize, pxSize * 1.35);
    const matCache = {};

    const toolHolder = new THREE.Group();
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const ch = sprite[y][x];
        if (ch === "." || !PIXEL_COLORS[ch]) continue;
        if (!matCache[ch]) {
          matCache[ch] = new THREE.MeshLambertMaterial({ color: PIXEL_COLORS[ch] });
        }
        const voxel = new THREE.Mesh(boxGeo, matCache[ch]);
        voxel.position.set((x - 8) * pxSize, (8 - y) * pxSize, 0);
        toolHolder.add(voxel);
      }
    }
    toolHolder.rotation.y = -0.45;
    toolHolder.rotation.z = -0.15;
    group.add(toolHolder);
    return group;
  }

  // ==================== 2D PERLIN / GRADIENT NOISE ====================
  function createPerlin2D(seed) {
    const p = new Uint8Array(512);
    const perm = new Uint8Array(256);
    for (let i = 0; i < 256; i++) perm[i] = i;
    const rnd = seededRng(seed);
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const tmp = perm[i];
      perm[i] = perm[j];
      perm[j] = tmp;
    }
    for (let i = 0; i < 512; i++) p[i] = perm[i & 255];

    function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
    function lerp(a, b, t) { return a + t * (b - a); }
    function grad(hash, x, y) {
      const h = hash & 7;
      const u = h < 4 ? x : y;
      const v = h < 4 ? y : x;
      return ((h & 1) ? -u : u) + ((h & 2) ? -2.0 * v : 2.0 * v);
    }

    return function noise(x, y) {
      const X = Math.floor(x) & 255;
      const Y = Math.floor(y) & 255;
      const xf = x - Math.floor(x);
      const yf = y - Math.floor(y);
      const u = fade(xf);
      const v = fade(yf);
      const aa = p[p[X] + Y];
      const ab = p[p[X] + Y + 1];
      const ba = p[p[X + 1] + Y];
      const bb = p[p[X + 1] + Y + 1];
      const x1 = lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u);
      const x2 = lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u);
      return lerp(x1, x2, v) * 0.35; // -1..1 aralığı
    };
  }

  // ==================== CRAFT (ÜRETİM) TARİFLERİ & EŞLEŞTİRİCİ ====================
  const RECIPES = [
    {
      id: "planks",
      name: "Tahta Kalas (x4)",
      desc: "1 Odun Kütüğü → 4 Tahta Kalas",
      minGrid: 2,
      shapeless: [ITEM.OAK_LOG],
      ingredients: [{ id: ITEM.OAK_LOG, count: 1 }],
      output: { id: ITEM.PLANKS, count: 4 }
    },
    {
      id: "crafting_table",
      name: "Çalışma Masası",
      desc: "4 Tahta Kalas (2x2) → 1 Çalışma Masası",
      minGrid: 2,
      pattern: [
        [ITEM.PLANKS, ITEM.PLANKS],
        [ITEM.PLANKS, ITEM.PLANKS]
      ],
      ingredients: [{ id: ITEM.PLANKS, count: 4 }],
      output: { id: ITEM.CRAFTING_TABLE, count: 1 }
    },
    {
      id: "sticks",
      name: "Çubuk (x4)",
      desc: "2 Tahta Kalas (alt alta) → 4 Çubuk",
      minGrid: 2,
      pattern: [
        [ITEM.PLANKS],
        [ITEM.PLANKS]
      ],
      ingredients: [{ id: ITEM.PLANKS, count: 2 }],
      output: { id: ITEM.STICK, count: 4 }
    },
    {
      id: "wood_pickaxe",
      name: "Tahta Kazma",
      desc: "3 Tahta Kalas + 2 Çubuk (Taşları hızlı kırar)",
      minGrid: 3,
      pattern: [
        [ITEM.PLANKS, ITEM.PLANKS, ITEM.PLANKS],
        [0, ITEM.STICK, 0],
        [0, ITEM.STICK, 0]
      ],
      ingredients: [
        { id: ITEM.PLANKS, count: 3 },
        { id: ITEM.STICK, count: 2 }
      ],
      output: { id: ITEM.WOOD_PICKAXE, count: 1 }
    },
    {
      id: "stone_pickaxe",
      name: "Taş Kazma",
      desc: "3 Kırıktaş + 2 Çubuk (Taşları çok hızlı kırar)",
      minGrid: 3,
      pattern: [
        [ITEM.COBBLESTONE, ITEM.COBBLESTONE, ITEM.COBBLESTONE],
        [0, ITEM.STICK, 0],
        [0, ITEM.STICK, 0]
      ],
      ingredients: [
        { id: ITEM.COBBLESTONE, count: 3 },
        { id: ITEM.STICK, count: 2 }
      ],
      output: { id: ITEM.STONE_PICKAXE, count: 1 }
    },
    {
      id: "wood_axe",
      name: "Tahta Balta",
      desc: "3 Tahta Kalas + 2 Çubuk (Odunları hızlı kırar)",
      minGrid: 3,
      pattern: [
        [ITEM.PLANKS, ITEM.PLANKS],
        [ITEM.PLANKS, ITEM.STICK],
        [0, ITEM.STICK]
      ],
      ingredients: [
        { id: ITEM.PLANKS, count: 3 },
        { id: ITEM.STICK, count: 2 }
      ],
      output: { id: ITEM.WOOD_AXE, count: 1 }
    }
  ];

  // 2x2 veya 3x3 ızgaradaki dolu alanı kırpar (Trim) ve tariflerle eşleştirir
  function trimMatrix(matrix) {
    let minR = matrix.length, maxR = -1, minC = matrix[0].length, maxC = -1;
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (matrix[r][c] > 0) {
          if (r < minR) minR = r;
          if (r > maxR) maxR = r;
          if (c < minC) minC = c;
          if (c > maxC) maxC = c;
        }
      }
    }
    if (maxR === -1) return [];
    const out = [];
    for (let r = minR; r <= maxR; r++) {
      const row = [];
      for (let c = minC; c <= maxC; c++) {
        row.push(matrix[r][c] || 0);
      }
      out.push(row);
    }
    return out;
  }

  function matchCraftingGrid(flatSlots, size) {
    const matrix = [];
    const nonZero = [];
    for (let r = 0; r < size; r++) {
      const row = [];
      for (let c = 0; c < size; c++) {
        const slot = flatSlots[r * size + c];
        const id = slot && slot.count > 0 ? slot.id : 0;
        row.push(id);
        if (id > 0) nonZero.push(id);
      }
      matrix.push(row);
    }
    if (nonZero.length === 0) return null;

    const trimmed = trimMatrix(matrix);

    for (const rec of RECIPES) {
      if (rec.minGrid > size) continue;

      if (rec.shapeless) {
        if (nonZero.length === rec.shapeless.length) {
          const a = [...nonZero].sort((x, y) => x - y);
          const b = [...rec.shapeless].sort((x, y) => x - y);
          if (a.every((v, idx) => v === b[idx])) return rec;
        }
      } else if (rec.pattern) {
        const pat = rec.pattern;
        if (trimmed.length === pat.length && trimmed[0].length === pat[0].length) {
          let ok = true;
          for (let r = 0; r < pat.length; r++) {
            for (let c = 0; c < pat[0].length; c++) {
              if (trimmed[r][c] !== pat[r][c]) {
                ok = false;
                break;
              }
            }
            if (!ok) break;
          }
          if (ok) return rec;
        }
      }
    }
    return null;
  }

  // ==================== WEB AUDIO MINECRAFT SES EFEKTLERİ (SFX) ====================
  let sfxCtx = null;
  let sfxNoiseBuf = null;

  function playMcSound(action, mat = "grass") {
    if (window.BoyzxinAudio) {
      const st = window.BoyzxinAudio.getState();
      if (!st.sfxEnabled || st.volume <= 0.01) return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sfxCtx) {
      sfxCtx = new AudioCtx();
      const len = Math.floor(sfxCtx.sampleRate * 0.25);
      sfxNoiseBuf = sfxCtx.createBuffer(1, len, sfxCtx.sampleRate);
      const d = sfxNoiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (sfxCtx.state === "suspended") sfxCtx.resume().catch(() => {});

    const volScale = window.BoyzxinAudio ? window.BoyzxinAudio.getState().volume : 0.5;
    const now = sfxCtx.currentTime;

    if (action === "step" || action === "hit") {
      const src = sfxCtx.createBufferSource();
      src.buffer = sfxNoiseBuf;
      const filter = sfxCtx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = mat === "stone" ? 1300 : mat === "wood" ? 800 : mat === "sand" ? 2100 : 1650;
      filter.Q.value = 1.6;

      const env = sfxCtx.createGain();
      const peak = (action === "step" ? 0.08 : 0.12) * volScale;
      env.gain.setValueAtTime(peak, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

      src.connect(filter);
      filter.connect(env);
      env.connect(sfxCtx.destination);
      src.start(now);
      src.stop(now + 0.07);
    } else if (action === "break") {
      // Kırılma çatırtısı + tok bas vuruşu
      const src = sfxCtx.createBufferSource();
      src.buffer = sfxNoiseBuf;
      const filter = sfxCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(mat === "stone" ? 1900 : 1400, now);
      filter.frequency.exponentialRampToValueAtTime(260, now + 0.16);

      const env = sfxCtx.createGain();
      env.gain.setValueAtTime(0.24 * volScale, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);

      src.connect(filter);
      filter.connect(env);
      env.connect(sfxCtx.destination);
      src.start(now);
      src.stop(now + 0.18);
    } else if (action === "place") {
      const osc = sfxCtx.createOscillator();
      const env = sfxCtx.createGain();
      osc.type = "triangle";
      const baseFreq = mat === "stone" ? 195 : mat === "wood" ? 165 : 145;
      osc.frequency.setValueAtTime(baseFreq * 1.35, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.75, now + 0.08);
      env.gain.setValueAtTime(0.22 * volScale, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(env);
      env.connect(sfxCtx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (action === "craft") {
      [523.25, 659.25].forEach((f, idx) => {
        const osc = sfxCtx.createOscillator();
        const env = sfxCtx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, now + idx * 0.05);
        env.gain.setValueAtTime(0.15 * volScale, now + idx * 0.05);
        env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.05 + 0.11);
        osc.connect(env);
        env.connect(sfxCtx.destination);
        osc.start(now + idx * 0.05);
        osc.stop(now + idx * 0.05 + 0.12);
      });
    }
  }

  window.BoyzxinVoxelData = {
    ITEM,
    ITEMS_META,
    RECIPES,
    seededRng,
    createPerlin2D,
    createTexturesAndIcons,
    buildViewmodelMesh,
    matchCraftingGrid,
    playMcSound
  };
})();
