// boyzxin Three.js Minecraft — Blok/Eşya Tanımları, 16x16 Piksel Dokular, Çatlak Aşamaları, Craft Tarifleri & Yüzey Sesleri
(function () {
  const ITEM = {
    // Katı & Sıvı Bloklar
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
    COAL_ORE: 12,
    WOOL: 13,
    TORCH: 14,
    BED_FOOT: 15,
    BED_HEAD: 16,
    DOOR_LOWER: 17,
    DOOR_UPPER: 18,
    CHEST: 19,
    FURNACE: 20,

    // Üretilen Eşyalar, Aletler, Silahlar ve Yiyecekler
    STICK: 101,
    WOOD_PICKAXE: 102,
    STONE_PICKAXE: 103,
    WOOD_AXE: 104,
    STONE_AXE: 105,
    WOOD_SHOVEL: 106,
    STONE_SHOVEL: 107,
    WOOD_SWORD: 108,
    STONE_SWORD: 109,
    COAL: 110,
    BED_ITEM: 111,
    DOOR_ITEM: 112,
    RAW_MEAT: 113,
    COOKED_MEAT: 114,
    ROTTEN_FLESH: 115
  };

  // Atlas Karoları (Her biri 16x16 piksel, toplam 24 karo = 384x16):
  // 0:GrassTop, 1:GrassSide, 2:Dirt, 3:Stone, 4:Cobble, 5:LogSide, 6:LogTop,
  // 7:Planks, 8:Leaves, 9:Sand, 10:Water, 11:CraftTop, 12:CraftSide, 13:Bedrock,
  // 14:SkinArm, 15:CoalOre, 16:Wool, 17:ChestTop, 18:ChestFront, 19:FurnaceFront,
  // 20:BedFootTop, 21:BedHeadTop, 22:BedSide, 23:DoorTex
  const TILE_COUNT = 24;

  const ITEMS_META = {
    [ITEM.GRASS]: {
      id: ITEM.GRASS, name: "Çimen Bloğu", isBlock: true, hardness: 0.55,
      prefTool: "shovel", dropId: ITEM.DIRT, soundMat: "grass",
      faces: { top: 0, bottom: 2, side: 1 }
    },
    [ITEM.DIRT]: {
      id: ITEM.DIRT, name: "Toprak", isBlock: true, hardness: 0.5,
      prefTool: "shovel", dropId: ITEM.DIRT, soundMat: "grass",
      faces: { top: 2, bottom: 2, side: 2 }
    },
    [ITEM.STONE]: {
      id: ITEM.STONE, name: "Taş", isBlock: true, hardness: 2.1,
      prefTool: "pickaxe", dropId: ITEM.COBBLESTONE, soundMat: "stone",
      faces: { top: 3, bottom: 3, side: 3 }
    },
    [ITEM.COBBLESTONE]: {
      id: ITEM.COBBLESTONE, name: "Kırıktaş", isBlock: true, hardness: 2.2,
      prefTool: "pickaxe", dropId: ITEM.COBBLESTONE, soundMat: "stone",
      faces: { top: 4, bottom: 4, side: 4 }
    },
    [ITEM.OAK_LOG]: {
      id: ITEM.OAK_LOG, name: "Odun Kütüğü", isBlock: true, hardness: 1.05,
      prefTool: "axe", dropId: ITEM.OAK_LOG, soundMat: "wood",
      faces: { top: 6, bottom: 6, side: 5 }
    },
    [ITEM.PLANKS]: {
      id: ITEM.PLANKS, name: "Tahta Kalas", isBlock: true, hardness: 0.95,
      prefTool: "axe", dropId: ITEM.PLANKS, soundMat: "wood",
      faces: { top: 7, bottom: 7, side: 7 }
    },
    [ITEM.LEAVES]: {
      id: ITEM.LEAVES, name: "Yaprak", isBlock: true, hardness: 0.24,
      prefTool: "any", dropId: ITEM.LEAVES, soundMat: "grass",
      faces: { top: 8, bottom: 8, side: 8 }
    },
    [ITEM.SAND]: {
      id: ITEM.SAND, name: "Kum", isBlock: true, hardness: 0.45,
      prefTool: "shovel", dropId: ITEM.SAND, soundMat: "sand",
      faces: { top: 9, bottom: 9, side: 9 }
    },
    [ITEM.WATER]: {
      id: ITEM.WATER, name: "Su", isBlock: true, transparent: true, liquid: true,
      unbreakable: true, hardness: 999, soundMat: "water",
      faces: { top: 10, bottom: 10, side: 10 }
    },
    [ITEM.CRAFTING_TABLE]: {
      id: ITEM.CRAFTING_TABLE, name: "Çalışma Masası", isBlock: true, hardness: 1.0,
      prefTool: "axe", dropId: ITEM.CRAFTING_TABLE, soundMat: "wood",
      faces: { top: 11, bottom: 7, side: 12 }
    },
    [ITEM.BEDROCK]: {
      id: ITEM.BEDROCK, name: "Katman Kayası", isBlock: true, unbreakable: true,
      hardness: 999, soundMat: "stone",
      faces: { top: 13, bottom: 13, side: 13 }
    },
    [ITEM.COAL_ORE]: {
      id: ITEM.COAL_ORE, name: "Kömür Cevheri", isBlock: true, hardness: 2.3,
      prefTool: "pickaxe", dropId: ITEM.COAL, soundMat: "stone",
      faces: { top: 15, bottom: 15, side: 15 }
    },
    [ITEM.WOOL]: {
      id: ITEM.WOOL, name: "Beyaz Yün", isBlock: true, hardness: 0.45,
      prefTool: "any", dropId: ITEM.WOOL, soundMat: "grass",
      faces: { top: 16, bottom: 16, side: 16 }
    },
    [ITEM.TORCH]: {
      id: ITEM.TORCH, name: "Meşale", isBlock: true, nonSolid: true, customMesh: true,
      hardness: 0.08, prefTool: "any", dropId: ITEM.TORCH, soundMat: "wood",
      faces: { top: 7, bottom: 7, side: 7 }
    },
    [ITEM.BED_FOOT]: {
      id: ITEM.BED_FOOT, name: "Yatak", isBlock: true, halfBlock: true,
      hardness: 0.45, prefTool: "axe", dropId: ITEM.BED_ITEM, soundMat: "wood",
      faces: { top: 20, bottom: 7, side: 22 }
    },
    [ITEM.BED_HEAD]: {
      id: ITEM.BED_HEAD, name: "Yatak", isBlock: true, halfBlock: true,
      hardness: 0.45, prefTool: "axe", dropId: ITEM.BED_ITEM, soundMat: "wood",
      faces: { top: 21, bottom: 7, side: 22 }
    },
    [ITEM.DOOR_LOWER]: {
      id: ITEM.DOOR_LOWER, name: "Tahta Kapı", isBlock: true, customMesh: true,
      hardness: 1.1, prefTool: "axe", dropId: ITEM.DOOR_ITEM, soundMat: "wood",
      faces: { top: 23, bottom: 23, side: 23 }
    },
    [ITEM.DOOR_UPPER]: {
      id: ITEM.DOOR_UPPER, name: "Tahta Kapı", isBlock: true, customMesh: true,
      hardness: 1.1, prefTool: "axe", dropId: ITEM.DOOR_ITEM, soundMat: "wood",
      faces: { top: 23, bottom: 23, side: 23 }
    },
    [ITEM.CHEST]: {
      id: ITEM.CHEST, name: "Sandık", isBlock: true, hardness: 1.1,
      prefTool: "axe", dropId: ITEM.CHEST, soundMat: "wood",
      faces: { top: 17, bottom: 17, side: 18 }
    },
    [ITEM.FURNACE]: {
      id: ITEM.FURNACE, name: "Fırın", isBlock: true, hardness: 2.3,
      prefTool: "pickaxe", dropId: ITEM.FURNACE, soundMat: "stone",
      faces: { top: 3, bottom: 3, side: 19 }
    },

    // Aletler, Silahlar ve Eşyalar
    [ITEM.STICK]: { id: ITEM.STICK, name: "Çubuk", isBlock: false, stackable: true, attackDmg: 2 },
    [ITEM.COAL]: { id: ITEM.COAL, name: "Kömür", isBlock: false, stackable: true, attackDmg: 2 },
    [ITEM.BED_ITEM]: { id: ITEM.BED_ITEM, name: "Yatak", isBlock: false, stackable: false, placesSpecial: "bed", attackDmg: 2 },
    [ITEM.DOOR_ITEM]: { id: ITEM.DOOR_ITEM, name: "Tahta Kapı", isBlock: false, stackable: true, placesSpecial: "door", attackDmg: 2 },

    [ITEM.WOOD_PICKAXE]: { id: ITEM.WOOD_PICKAXE, name: "Tahta Kazma", isBlock: false, toolType: "pickaxe", speedMult: 3.8, attackDmg: 3.5 },
    [ITEM.STONE_PICKAXE]: { id: ITEM.STONE_PICKAXE, name: "Taş Kazma", isBlock: false, toolType: "pickaxe", speedMult: 6.5, attackDmg: 4.5 },
    [ITEM.WOOD_AXE]: { id: ITEM.WOOD_AXE, name: "Tahta Balta", isBlock: false, toolType: "axe", speedMult: 3.6, attackDmg: 5.0 },
    [ITEM.STONE_AXE]: { id: ITEM.STONE_AXE, name: "Taş Balta", isBlock: false, toolType: "axe", speedMult: 6.0, attackDmg: 6.5 },
    [ITEM.WOOD_SHOVEL]: { id: ITEM.WOOD_SHOVEL, name: "Tahta Kürek", isBlock: false, toolType: "shovel", speedMult: 3.8, attackDmg: 3.0 },
    [ITEM.STONE_SHOVEL]: { id: ITEM.STONE_SHOVEL, name: "Taş Kürek", isBlock: false, toolType: "shovel", speedMult: 6.5, attackDmg: 4.0 },
    [ITEM.WOOD_SWORD]: { id: ITEM.WOOD_SWORD, name: "Tahta Kılıç", isBlock: false, toolType: "sword", speedMult: 1.5, attackDmg: 6.5 },
    [ITEM.STONE_SWORD]: { id: ITEM.STONE_SWORD, name: "Taş Kılıç", isBlock: false, toolType: "sword", speedMult: 1.5, attackDmg: 9.0 },

    [ITEM.RAW_MEAT]: { id: ITEM.RAW_MEAT, name: "Çiğ Et (Sağ Tık: Ye)", isBlock: false, stackable: true, foodRestore: 3, healRestore: 1 },
    [ITEM.COOKED_MEAT]: { id: ITEM.COOKED_MEAT, name: "Pişmiş Et (Sağ Tık: Ye)", isBlock: false, stackable: true, foodRestore: 8, healRestore: 3 },
    [ITEM.ROTTEN_FLESH]: { id: ITEM.ROTTEN_FLESH, name: "Çürük Et (Sağ Tık: Ye)", isBlock: false, stackable: true, foodRestore: 2, healRestore: 0 }
  };

  function isStackableItem(id) {
    const m = ITEMS_META[id];
    if (!m) return false;
    return Boolean(m.isBlock || m.stackable);
  }

  // ==================== 16x16 PİKSEL DOKU ÜRETİCİSİ ====================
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
    const tiles = Array.from({ length: TILE_COUNT }, () => makeTileCanvas());

    // 0: Grass Top
    drawSpeckled(tiles[0].getContext("2d"), 101, ["#52a535", "#438e29", "#61b842", "#6ec94d"]);

    // 2: Dirt
    {
      const g = tiles[2].getContext("2d");
      drawSpeckled(g, 202, ["#79553a", "#63432c", "#8a6245", "#523622"]);
      g.fillStyle = "#948b82";
      g.fillRect(3, 5, 1, 1);
      g.fillRect(11, 12, 1, 1);
    }

    // 1: Grass Side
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
        g.fillStyle = "#4a311f";
        g.fillRect(x, h, 1, 1);
      }
    }

    // 3: Stone
    {
      const g = tiles[3].getContext("2d");
      drawSpeckled(g, 303, ["#7d7d7d", "#707070", "#8a8a8a", "#636363"]);
      g.fillStyle = "#5c5c5c";
      g.fillRect(2, 3, 4, 1);
      g.fillRect(9, 7, 5, 1);
      g.fillRect(1, 11, 5, 1);
      g.fillRect(8, 14, 4, 1);
    }

    // 4: Cobblestone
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

    // 5: Oak Log Bark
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

    // 6: Oak Log Top
    {
      const g = tiles[6].getContext("2d");
      g.fillStyle = "#59432a"; g.fillRect(0, 0, 16, 16);
      g.fillStyle = "#b8945f"; g.fillRect(2, 2, 12, 12);
      g.fillStyle = "#9c7a49"; g.fillRect(4, 4, 8, 8);
      g.fillStyle = "#c7a46f"; g.fillRect(5, 5, 6, 6);
      g.fillStyle = "#87673b"; g.fillRect(7, 7, 2, 2);
    }

    // 7: Planks
    {
      const g = tiles[7].getContext("2d");
      drawSpeckled(g, 707, ["#a8844c", "#9c7842", "#b8935a", "#c49f66"]);
      for (let row = 0; row < 4; row++) {
        const y = row * 4;
        g.fillStyle = "#6e5229";
        g.fillRect(0, y + 3, 16, 1);
        g.fillRect((row * 6 + 4) % 15, y, 1, 4);
      }
    }

    // 8: Leaves
    drawSpeckled(tiles[8].getContext("2d"), 808, ["#2e7322", "#1e5215", "#3d8c2f", "#14380d"]);

    // 9: Sand
    drawSpeckled(tiles[9].getContext("2d"), 909, ["#dcd39e", "#cfc48a", "#e8e0b0", "#c2b578"]);

    // 10: Water
    {
      const g = tiles[10].getContext("2d");
      drawSpeckled(g, 1010, ["#2563eb", "#1d4ed8", "#3b82f6", "#60a5fa"]);
      g.fillStyle = "#93c5fd";
      g.fillRect(2, 3, 4, 1);
      g.fillRect(9, 8, 5, 1);
      g.fillRect(4, 13, 4, 1);
    }

    // 11: Crafting Table Top
    {
      const g = tiles[11].getContext("2d");
      g.drawImage(tiles[7], 0, 0);
      g.fillStyle = "#543b1c"; g.fillRect(1, 1, 14, 14);
      g.fillStyle = "#b8935a"; g.fillRect(2, 2, 12, 12);
      g.fillStyle = "#4a3216";
      g.fillRect(5, 2, 1, 12); g.fillRect(10, 2, 1, 12);
      g.fillRect(2, 5, 12, 1); g.fillRect(2, 10, 12, 1);
    }

    // 12: Crafting Table Side
    {
      const g = tiles[12].getContext("2d");
      g.drawImage(tiles[7], 0, 0);
      g.fillStyle = "#4a3216";
      g.fillRect(0, 0, 16, 3); g.fillRect(1, 0, 1, 16); g.fillRect(14, 0, 1, 16);
      g.fillStyle = "#cbd5e1";
      g.fillRect(4, 5, 2, 5); g.fillRect(10, 5, 3, 2);
      g.fillStyle = "#5c3d1e";
      g.fillRect(4, 10, 2, 3); g.fillRect(11, 7, 1, 6);
    }

    // 13: Bedrock
    drawSpeckled(tiles[13].getContext("2d"), 1313, ["#242424", "#121212", "#3d3d3d", "#575757"]);

    // 14: Player Arm Skin
    {
      const g = tiles[14].getContext("2d");
      drawSpeckled(g, 1414, ["#d9a077", "#c98e65", "#e3ad86", "#bf835a"]);
      g.fillStyle = "#0891b2";
      g.fillRect(0, 11, 16, 5);
    }

    // 15: Coal Ore (Taş üzerine siyah kömür damarları)
    {
      const g = tiles[15].getContext("2d");
      g.drawImage(tiles[3], 0, 0);
      const spots = [[3,3],[4,3],[3,4], [10,4],[11,4],[11,5], [5,10],[6,10],[6,11],[7,10], [11,11],[12,12]];
      spots.forEach(([x, y], i) => {
        g.fillStyle = i % 3 === 0 ? "#262626" : "#111111";
        g.fillRect(x, y, 1, 1);
      });
    }

    // 16: White Wool (Yumuşak dokulu beyaz yün)
    drawSpeckled(tiles[16].getContext("2d"), 1616, ["#f1f5f9", "#e2e8f0", "#ffffff", "#cbd5e1"]);

    // 17: Chest Top
    {
      const g = tiles[17].getContext("2d");
      drawSpeckled(g, 1717, ["#9c6628", "#85551f", "#b07632", "#704617"]);
      g.strokeStyle = "#2b1c0c";
      g.strokeRect(0.5, 0.5, 15, 15);
    }

    // 18: Chest Front (Altın kilitli sandık)
    {
      const g = tiles[18].getContext("2d");
      g.drawImage(tiles[17], 0, 0);
      g.fillStyle = "#2b1c0c";
      g.fillRect(0, 5, 16, 2);
      g.fillStyle = "#facc15";
      g.fillRect(7, 4, 2, 4);
    }

    // 19: Furnace Front (Taş fırın ağzı ve kor ateş)
    {
      const g = tiles[19].getContext("2d");
      g.drawImage(tiles[4], 0, 0);
      g.fillStyle = "#18181b";
      g.fillRect(4, 3, 8, 5);
      g.fillRect(4, 10, 8, 4);
      g.fillStyle = "#f97316";
      g.fillRect(5, 11, 6, 2);
      g.fillStyle = "#fde047";
      g.fillRect(7, 12, 2, 1);
    }

    // 20: Bed Foot Top (Kırmızı yorgan)
    {
      const g = tiles[20].getContext("2d");
      drawSpeckled(g, 2020, ["#dc2626", "#b91c1c", "#ef4444", "#991b1b"]);
    }

    // 21: Bed Head Top (Beyaz yastık + kırmızı yorgan kenarı)
    {
      const g = tiles[21].getContext("2d");
      g.drawImage(tiles[20], 0, 0);
      g.fillStyle = "#f8fafc";
      g.fillRect(1, 2, 14, 9);
      g.fillStyle = "#cbd5e1";
      g.fillRect(1, 10, 14, 1);
    }

    // 22: Bed Side (Ahşap baza + kırmızı yatak)
    {
      const g = tiles[22].getContext("2d");
      g.fillStyle = "#dc2626";
      g.fillRect(0, 0, 16, 9);
      g.fillStyle = "#9c7842";
      g.fillRect(0, 9, 16, 7);
    }

    // 23: Wooden Door Texture
    {
      const g = tiles[23].getContext("2d");
      g.drawImage(tiles[7], 0, 0);
      g.fillStyle = "#5c3d1e";
      g.fillRect(0, 0, 16, 2);
      g.fillRect(0, 14, 16, 2);
      g.fillRect(0, 0, 2, 16);
      g.fillRect(14, 0, 2, 16);
      g.fillStyle = "#1e293b";
      g.fillRect(4, 3, 3, 4);
      g.fillRect(9, 3, 3, 4);
      g.fillStyle = "#facc15";
      g.fillRect(12, 9, 2, 2);
    }

    return tiles;
  }

  // ==================== 6 AŞAMALI GERÇEK PİKSEL ÇATLAMA (CRACK) DOKUSU ====================
  function createCrackTextures(THREE) {
    const stages = [];
    const crackSegments = [
      [[8,8],[7,6],[9,9]],
      [[6,5],[7,4],[10,10],[8,11]],
      [[5,4],[4,3],[11,11],[12,10],[6,9],[5,10]],
      [[3,2],[13,12],[4,11],[3,13],[10,5],[12,4],[8,3]],
      [[2,1],[14,13],[2,14],[13,3],[7,2],[9,13],[4,7],[12,8]],
      [[1,1],[14,14],[1,14],[14,2],[6,1],[10,14],[2,6],[13,9],[5,12],[11,6]]
    ];

    const c = makeTileCanvas();
    const g = c.getContext("2d");

    for (let s = 0; s < 6; s++) {
      crackSegments[s].forEach(([x, y]) => {
        g.fillStyle = "rgba(10, 10, 10, 0.88)";
        g.fillRect(x, y, 1, 1);
        g.fillStyle = "rgba(35, 35, 35, 0.65)";
        if (x + 1 < 16) g.fillRect(x + 1, y, 1, 1);
      });

      const snap = makeTileCanvas();
      snap.getContext("2d").drawImage(c, 0, 0);
      const tex = new THREE.CanvasTexture(snap);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      stages.push(tex);
    }
    return stages;
  }

  // ==================== 16x16 EŞYA & ALET PİKSEL MATRİSLERİ ====================
  const PIXEL_COLORS = {
    S: "#7c562b", // Çubuk
    W: "#b8935a", // Tahta açık
    B: "#78582b", // Tahta koyu
    C: "#9ca3af", // Taş açık
    D: "#52525b", // Taş koyu
    K: "#18181b", // Kömür siyah
    G: "#3f3f46", // Kömür gri
    F: "#f97316", // Ateş turuncu
    Y: "#fef08a", // Ateş sarı
    R: "#dc2626", // Kırmızı (Yatak / Çiğ Et)
    P: "#fca5a5", // Pembe yağ (Çiğ Et)
    M: "#92400e", // Pişmiş Et kahve
    N: "#d97706", // Pişmiş Et açık
    Z: "#65a30d", // Çürük Et yeşil
    L: "#f8fafc"  // Beyaz yastık
  };

  const TOOL_SPRITES = {
    [ITEM.STICK]: [
      "................","................","............SS..","...........SS...",
      "..........SS....",".........SS.....","........SS......",".......SS.......",
      "......SS........",".....SS.........","....SS..........","...SS...........",
      "..SS............","................","................","................"
    ],
    [ITEM.COAL]: [
      "................","................","......KKKK......","....KKKKKKKK....",
      "...KKGGKKKKKK...","...KKGKKKKKKK...","..KKKKKKKKKKKK..","..KKKKKKKKGKKK..",
      "..KKKKKKKKKKKK..","...KKKKKKKKKK...","....KKKKKKKK....",".....KKKKKK.....",
      "................","................","................","................"
    ],
    [ITEM.TORCH]: [
      "................",".......YY.......","......YYYY......","......FFYF......",
      "......FFFF......",".......SS.......",".......SS.......",".......SS.......",
      ".......SS.......",".......SS.......",".......SS.......",".......SS.......",
      ".......SS.......",".......SS.......","................","................"
    ],
    [ITEM.WOOD_PICKAXE]: [
      "................",".....WWWWWW.....","...WWWWWWWWW....","..WWB....SWWW...",
      "..WB....SS.WW...",".......SS...WB..","......SS....B...",".....SS.........",
      "....SS..........","...SS...........","..SS............",".SS.............",
      ".S..............","................","................","................"
    ],
    [ITEM.STONE_PICKAXE]: [
      "................",".....CCCCCC.....","...CCCCCCCCC....","..CCD....SCCC...",
      "..CD....SS.CC...",".......SS...CD..","......SS....D...",".....SS.........",
      "....SS..........","...SS...........","..SS............",".SS.............",
      ".S..............","................","................","................"
    ],
    [ITEM.WOOD_AXE]: [
      "................",".......WWWW.....","......WWWWW.....",".....WWWWWW.....",
      ".....WWB.SS.....","......B.SS......",".......SS.......","......SS........",
      ".....SS.........","....SS..........","...SS...........","..SS............",
      ".SS.............","................","................","................"
    ],
    [ITEM.STONE_AXE]: [
      "................",".......CCCC.....","......CCCCC.....",".....CCCCCC.....",
      ".....CCD.SS.....","......D.SS......",".......SS.......","......SS........",
      ".....SS.........","....SS..........","...SS...........","..SS............",
      ".SS.............","................","................","................"
    ],
    [ITEM.WOOD_SHOVEL]: [
      "................","..........WWW...",".........WWWWW..",".........WWWWB..",
      ".........SWWB...","........SS......",".......SS.......","......SS........",
      ".....SS.........","....SS..........","...SS...........","..SS............",
      ".SS.............","................","................","................"
    ],
    [ITEM.STONE_SHOVEL]: [
      "................","..........CCC...",".........CCCCC..",".........CCCCD..",
      ".........SCCD...","........SS......",".......SS.......","......SS........",
      ".....SS.........","....SS..........","...SS...........","..SS............",
      ".SS.............","................","................","................"
    ],
    [ITEM.WOOD_SWORD]: [
      ".............WW.","............WWW.","...........WWWB.","..........WWWB..",
      ".........WWWB...","........WWWB....","....BB..WWB.....",".....BBWWB......",
      "......BBB.......",".....SSBB.......","....SS..B.......","...SS...........",
      "..SS............",".BB.............","................","................"
    ],
    [ITEM.STONE_SWORD]: [
      ".............CC.","............CCC.","...........CCCD.","..........CCCD..",
      ".........CCCD...","........CCCD....","....BB..CCD.....",".....BBCCD......",
      "......BBB.......",".....SSBB.......","....SS..B.......","...SS...........",
      "..SS............",".BB.............","................","................"
    ],
    [ITEM.BED_ITEM]: [
      "................","................","................","................",
      "..LLLLRRRRRRRR..","..LLLLRRRRRRRR..","..LLLLRRRRRRRR..","..LLLLRRRRRRRR..",
      "..WWWWWWWWWWWW..","..BBBBBBBBBBBB..","..BB........BB..","..BB........BB..",
      "................","................","................","................"
    ],
    [ITEM.DOOR_ITEM]: [
      "....WWWWWWWW....","....WBBBBBBW....","....WB..B..W....","....WB..B..W....",
      "....WBBBBBBW....","....WWWWWWWW....","....WWWWWWYW....","....WBBBBBBW....",
      "....WBBBBBBW....","....WBBBBBBW....","....WBBBBBBW....","....WWWWWWWW....",
      "................","................","................","................"
    ],
    [ITEM.RAW_MEAT]: [
      "................","................",".....RRRRRR.....","...RRRRPPRRRR...",
      "..RRRRPPPPRRRR..","..RRRRRRRRRRRR..","...RRRRRRRRRR...","....RRRRRRRR....",
      ".....RRRRRR.....","................","................","................",
      "................","................","................","................"
    ],
    [ITEM.COOKED_MEAT]: [
      "................","................",".....MMMMMM.....","...MMMMNNMMMM...",
      "..MMMMNNNNMMMM..","..MMMMMMMMMMMM..","...MMMMMMMMMM...","....MMMMMMMM....",
      ".....MMMMMM.....","................","................","................",
      "................","................","................","................"
    ],
    [ITEM.ROTTEN_FLESH]: [
      "................","................",".....ZZZZRR.....","...ZZZZRRRRZZ...",
      "..ZZZZZRRRZZZZ..","..ZZZRRRRZZZZZ..","...ZZZZZZZZZZ...","....ZZZZZZZZ....",
      ".....ZZZZZZ.....","................","................","................",
      "................","................","................","................"
    ]
  };

  function createTexturesAndIcons(THREE) {
    const tiles = buildAllTileCanvases();

    const atlasCanvas = document.createElement("canvas");
    atlasCanvas.width = TILE_COUNT * 16;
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

    const crackTextures = createCrackTextures(THREE);

    const iconUrls = {};
    Object.values(ITEMS_META).forEach((meta) => {
      const c = document.createElement("canvas");
      c.width = 32;
      c.height = 32;
      const g = c.getContext("2d");
      g.imageSmoothingEnabled = false;

      if (TOOL_SPRITES[meta.id]) {
        const sprite = TOOL_SPRITES[meta.id];
        for (let y = 0; y < 16; y++) {
          for (let x = 0; x < 16; x++) {
            const ch = sprite[y][x];
            if (ch !== "." && PIXEL_COLORS[ch]) {
              g.fillStyle = PIXEL_COLORS[ch];
              g.fillRect(x * 2, y * 2, 2, 2);
            }
          }
        }
      } else if (meta.isBlock) {
        g.drawImage(tiles[meta.faces.side], 2, 6, 28, 24);
        g.drawImage(tiles[meta.faces.top], 4, 2, 24, 7);
        g.strokeStyle = "rgba(0,0,0,0.45)";
        g.strokeRect(2.5, 2.5, 27, 27);
      }
      iconUrls[meta.id] = c.toDataURL();
    });

    return { atlasTexture, tileTextures, crackTextures, iconUrls, tileCount: TILE_COUNT };
  }

  // ==================== 3D SAĞ EL / BLOK / SİLAH / MEŞALE MODELİ ====================
  function buildViewmodelMesh(THREE, itemId, tileTextures, scale = 1.0) {
    const group = new THREE.Group();
    const meta = itemId ? ITEMS_META[itemId] : null;

    if (!meta) {
      const armGeo = new THREE.BoxGeometry(0.24 * scale, 0.68 * scale, 0.24 * scale);
      const armMat = new THREE.MeshLambertMaterial({ map: tileTextures[14] });
      const arm = new THREE.Mesh(armGeo, armMat);
      arm.rotation.z = 0.28;
      arm.rotation.x = -0.75;
      group.add(arm);
      return group;
    }

    if (TOOL_SPRITES[itemId]) {
      const sprite = TOOL_SPRITES[itemId];
      const pxSize = 0.032 * scale;
      const boxGeo = new THREE.BoxGeometry(pxSize, pxSize, pxSize * 1.4);
      const matCache = {};
      const holder = new THREE.Group();

      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const ch = sprite[y][x];
          if (ch === "." || !PIXEL_COLORS[ch]) continue;
          if (!matCache[ch]) {
            matCache[ch] = new THREE.MeshLambertMaterial({ color: PIXEL_COLORS[ch] });
          }
          const voxel = new THREE.Mesh(boxGeo, matCache[ch]);
          voxel.position.set((x - 8) * pxSize, (8 - y) * pxSize, 0);
          holder.add(voxel);
        }
      }
      holder.rotation.y = -0.42;
      holder.rotation.z = -0.14;
      group.add(holder);
      return group;
    }

    // 3D Küp Modeli
    const s = 0.36 * scale;
    const mats = [
      new THREE.MeshLambertMaterial({ map: tileTextures[meta.faces.side] }),
      new THREE.MeshLambertMaterial({ map: tileTextures[meta.faces.side] }),
      new THREE.MeshLambertMaterial({ map: tileTextures[meta.faces.top] }),
      new THREE.MeshLambertMaterial({ map: tileTextures[meta.faces.bottom] }),
      new THREE.MeshLambertMaterial({ map: tileTextures[meta.faces.side] }),
      new THREE.MeshLambertMaterial({ map: tileTextures[meta.faces.side] })
    ];
    const cube = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), mats);
    cube.rotation.y = Math.PI * 0.25;
    cube.rotation.x = 0.2;
    group.add(cube);
    return group;
  }

  // ==================== 2D PERLIN NOISE ====================
  function createPerlin2D(seed) {
    const p = new Uint8Array(512);
    const perm = new Uint8Array(256);
    for (let i = 0; i < 256; i++) perm[i] = i;
    const rnd = seededRng(seed);
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const tmp = perm[i]; perm[i] = perm[j]; perm[j] = tmp;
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
      const aa = p[p[X] + Y], ab = p[p[X] + Y + 1];
      const ba = p[p[X + 1] + Y], bb = p[p[X + 1] + Y + 1];
      const x1 = lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u);
      const x2 = lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u);
      return lerp(x1, x2, v) * 0.35;
    };
  }

  // ==================== GENİŞLETİLMİŞ CRAFT TARİFLERİ ====================
  const RECIPES = [
    {
      id: "planks", name: "Tahta Kalas (x4)", desc: "1 Odun Kütüğü → 4 Tahta Kalas",
      minGrid: 2, shapeless: [ITEM.OAK_LOG],
      ingredients: [{ id: ITEM.OAK_LOG, count: 1 }],
      output: { id: ITEM.PLANKS, count: 4 }
    },
    {
      id: "crafting_table", name: "Çalışma Masası", desc: "4 Tahta Kalas (2x2)",
      minGrid: 2, pattern: [[ITEM.PLANKS, ITEM.PLANKS], [ITEM.PLANKS, ITEM.PLANKS]],
      ingredients: [{ id: ITEM.PLANKS, count: 4 }],
      output: { id: ITEM.CRAFTING_TABLE, count: 1 }
    },
    {
      id: "sticks", name: "Çubuk (x4)", desc: "2 Tahta Kalas (alt alta)",
      minGrid: 2, pattern: [[ITEM.PLANKS], [ITEM.PLANKS]],
      ingredients: [{ id: ITEM.PLANKS, count: 2 }],
      output: { id: ITEM.STICK, count: 4 }
    },
    {
      id: "torch_coal", name: "Meşale (x4) [Kömürlü]", desc: "1 Kömür + 1 Çubuk → Geceyi aydınlatır",
      minGrid: 2, pattern: [[ITEM.COAL], [ITEM.STICK]],
      ingredients: [{ id: ITEM.COAL, count: 1 }, { id: ITEM.STICK, count: 1 }],
      output: { id: ITEM.TORCH, count: 4 }
    },
    {
      id: "torch_wood", name: "Meşale (x4) [Odunlu]", desc: "1 Odun Kütüğü + 1 Çubuk → Geceyi aydınlatır",
      minGrid: 2, pattern: [[ITEM.OAK_LOG], [ITEM.STICK]],
      ingredients: [{ id: ITEM.OAK_LOG, count: 1 }, { id: ITEM.STICK, count: 1 }],
      output: { id: ITEM.TORCH, count: 4 }
    },
    {
      id: "bed", name: "Yatak (Gece Uyuma)", desc: "3 Beyaz Yün + 3 Tahta Kalas",
      minGrid: 3,
      pattern: [
        [ITEM.WOOL, ITEM.WOOL, ITEM.WOOL],
        [ITEM.PLANKS, ITEM.PLANKS, ITEM.PLANKS]
      ],
      ingredients: [{ id: ITEM.WOOL, count: 3 }, { id: ITEM.PLANKS, count: 3 }],
      output: { id: ITEM.BED_ITEM, count: 1 }
    },
    {
      id: "wool_from_leaves", name: "Beyaz Yün (Liften)", desc: "4 Yaprak (2x2) → 1 Yün (veya Koyunlardan)",
      minGrid: 2, pattern: [[ITEM.LEAVES, ITEM.LEAVES], [ITEM.LEAVES, ITEM.LEAVES]],
      ingredients: [{ id: ITEM.LEAVES, count: 4 }],
      output: { id: ITEM.WOOL, count: 1 }
    },
    {
      id: "door", name: "Tahta Kapı (x2)", desc: "6 Tahta Kalas (2x3) → Açılır/kapanır kapı",
      minGrid: 3,
      pattern: [
        [ITEM.PLANKS, ITEM.PLANKS],
        [ITEM.PLANKS, ITEM.PLANKS],
        [ITEM.PLANKS, ITEM.PLANKS]
      ],
      ingredients: [{ id: ITEM.PLANKS, count: 6 }],
      output: { id: ITEM.DOOR_ITEM, count: 2 }
    },
    {
      id: "chest", name: "Sandık (Eşya Deposu)", desc: "8 Tahta Kalas (halka)",
      minGrid: 3,
      pattern: [
        [ITEM.PLANKS, ITEM.PLANKS, ITEM.PLANKS],
        [ITEM.PLANKS, 0, ITEM.PLANKS],
        [ITEM.PLANKS, ITEM.PLANKS, ITEM.PLANKS]
      ],
      ingredients: [{ id: ITEM.PLANKS, count: 8 }],
      output: { id: ITEM.CHEST, count: 1 }
    },
    {
      id: "furnace", name: "Fırın (Et Pişirme)", desc: "8 Kırıktaş (halka)",
      minGrid: 3,
      pattern: [
        [ITEM.COBBLESTONE, ITEM.COBBLESTONE, ITEM.COBBLESTONE],
        [ITEM.COBBLESTONE, 0, ITEM.COBBLESTONE],
        [ITEM.COBBLESTONE, ITEM.COBBLESTONE, ITEM.COBBLESTONE]
      ],
      ingredients: [{ id: ITEM.COBBLESTONE, count: 8 }],
      output: { id: ITEM.FURNACE, count: 1 }
    },
    {
      id: "wood_sword", name: "Tahta Kılıç", desc: "2 Tahta Kalas + 1 Çubuk (Zombilere güçlü hasar)",
      minGrid: 3, pattern: [[ITEM.PLANKS], [ITEM.PLANKS], [ITEM.STICK]],
      ingredients: [{ id: ITEM.PLANKS, count: 2 }, { id: ITEM.STICK, count: 1 }],
      output: { id: ITEM.WOOD_SWORD, count: 1 }
    },
    {
      id: "stone_sword", name: "Taş Kılıç", desc: "2 Kırıktaş + 1 Çubuk (Çok yüksek hasar)",
      minGrid: 3, pattern: [[ITEM.COBBLESTONE], [ITEM.COBBLESTONE], [ITEM.STICK]],
      ingredients: [{ id: ITEM.COBBLESTONE, count: 2 }, { id: ITEM.STICK, count: 1 }],
      output: { id: ITEM.STONE_SWORD, count: 1 }
    },
    {
      id: "wood_pickaxe", name: "Tahta Kazma", desc: "3 Tahta Kalas + 2 Çubuk (Taşları hızlı kırar)",
      minGrid: 3,
      pattern: [[ITEM.PLANKS, ITEM.PLANKS, ITEM.PLANKS], [0, ITEM.STICK, 0], [0, ITEM.STICK, 0]],
      ingredients: [{ id: ITEM.PLANKS, count: 3 }, { id: ITEM.STICK, count: 2 }],
      output: { id: ITEM.WOOD_PICKAXE, count: 1 }
    },
    {
      id: "stone_pickaxe", name: "Taş Kazma", desc: "3 Kırıktaş + 2 Çubuk (Taşları çok hızlı kırar)",
      minGrid: 3,
      pattern: [[ITEM.COBBLESTONE, ITEM.COBBLESTONE, ITEM.COBBLESTONE], [0, ITEM.STICK, 0], [0, ITEM.STICK, 0]],
      ingredients: [{ id: ITEM.COBBLESTONE, count: 3 }, { id: ITEM.STICK, count: 2 }],
      output: { id: ITEM.STONE_PICKAXE, count: 1 }
    },
    {
      id: "wood_axe", name: "Tahta Balta", desc: "3 Tahta Kalas + 2 Çubuk (Odunu hızlı kırar)",
      minGrid: 3,
      pattern: [[ITEM.PLANKS, ITEM.PLANKS], [ITEM.PLANKS, ITEM.STICK], [0, ITEM.STICK]],
      ingredients: [{ id: ITEM.PLANKS, count: 3 }, { id: ITEM.STICK, count: 2 }],
      output: { id: ITEM.WOOD_AXE, count: 1 }
    },
    {
      id: "stone_axe", name: "Taş Balta", desc: "3 Kırıktaş + 2 Çubuk (Odunu çok hızlı kırar)",
      minGrid: 3,
      pattern: [[ITEM.COBBLESTONE, ITEM.COBBLESTONE], [ITEM.COBBLESTONE, ITEM.STICK], [0, ITEM.STICK]],
      ingredients: [{ id: ITEM.COBBLESTONE, count: 3 }, { id: ITEM.STICK, count: 2 }],
      output: { id: ITEM.STONE_AXE, count: 1 }
    },
    {
      id: "wood_shovel", name: "Tahta Kürek", desc: "1 Tahta Kalas + 2 Çubuk (Toprak/Kumu hızlı kazar)",
      minGrid: 3, pattern: [[ITEM.PLANKS], [ITEM.STICK], [ITEM.STICK]],
      ingredients: [{ id: ITEM.PLANKS, count: 1 }, { id: ITEM.STICK, count: 2 }],
      output: { id: ITEM.WOOD_SHOVEL, count: 1 }
    },
    {
      id: "stone_shovel", name: "Taş Kürek", desc: "1 Kırıktaş + 2 Çubuk (Toprak/Kumu çok hızlı kazar)",
      minGrid: 3, pattern: [[ITEM.COBBLESTONE], [ITEM.STICK], [ITEM.STICK]],
      ingredients: [{ id: ITEM.COBBLESTONE, count: 1 }, { id: ITEM.STICK, count: 2 }],
      output: { id: ITEM.STONE_SHOVEL, count: 1 }
    }
  ];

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
      for (let c = minC; c <= maxC; c++) row.push(matrix[r][c] || 0);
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
    if (!nonZero.length) return null;
    const trimmed = trimMatrix(matrix);

    for (const rec of RECIPES) {
      if (rec.minGrid > size) continue;
      if (rec.shapeless) {
        if (nonZero.length === rec.shapeless.length) {
          const a = [...nonZero].sort((x, y) => x - y);
          const b = [...rec.shapeless].sort((x, y) => x - y);
          if (a.every((v, i) => v === b[i])) return rec;
        }
      } else if (rec.pattern) {
        const pat = rec.pattern;
        if (trimmed.length === pat.length && trimmed[0].length === pat[0].length) {
          let ok = true;
          for (let r = 0; r < pat.length; r++) {
            for (let c = 0; c < pat[0].length; c++) {
              if (trimmed[r][c] !== pat[r][c]) { ok = false; break; }
            }
            if (!ok) break;
          }
          if (ok) return rec;
        }
      }
    }
    return null;
  }

  // ==================== ZEMİN TÜRÜNE GÖRE GERÇEKÇİ SES EFEKTLERİ (SFX) ====================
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
      const len = Math.floor(sfxCtx.sampleRate * 0.3);
      sfxNoiseBuf = sfxCtx.createBuffer(1, len, sfxCtx.sampleRate);
      const d = sfxNoiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (sfxCtx.state === "suspended") sfxCtx.resume().catch(() => {});

    const volScale = window.BoyzxinAudio ? window.BoyzxinAudio.getState().volume : 0.5;
    const now = sfxCtx.currentTime;

    if (action === "step") {
      // Çimen, Taş, Tahta, Kum ve Su için ayrı adım tınıları!
      if (mat === "wood") {
        const osc = sfxCtx.createOscillator();
        const env = sfxCtx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(175 + Math.random() * 25, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.075);
        env.gain.setValueAtTime(0.14 * volScale, now);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
        osc.connect(env);
        env.connect(sfxCtx.destination);
        osc.start(now);
        osc.stop(now + 0.09);
      } else if (mat === "stone") {
        const src = sfxCtx.createBufferSource();
        src.buffer = sfxNoiseBuf;
        const bp = sfxCtx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 1050 + Math.random() * 200;
        bp.Q.value = 2.8;
        const env = sfxCtx.createGain();
        env.gain.setValueAtTime(0.11 * volScale, now);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
        src.connect(bp); bp.connect(env); env.connect(sfxCtx.destination);
        src.start(now); src.stop(now + 0.06);
      } else if (mat === "sand") {
        const src = sfxCtx.createBufferSource();
        src.buffer = sfxNoiseBuf;
        const hp = sfxCtx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 2600;
        const env = sfxCtx.createGain();
        env.gain.setValueAtTime(0.075 * volScale, now);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
        src.connect(hp); hp.connect(env); env.connect(sfxCtx.destination);
        src.start(now); src.stop(now + 0.09);
      } else if (mat === "water") {
        const osc = sfxCtx.createOscillator();
        const env = sfxCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(580, now + 0.09);
        env.gain.setValueAtTime(0.09 * volScale, now);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
        osc.connect(env); env.connect(sfxCtx.destination);
        osc.start(now); osc.stop(now + 0.11);
      } else {
        // Çimen hışırtısı
        const src = sfxCtx.createBufferSource();
        src.buffer = sfxNoiseBuf;
        const bp = sfxCtx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 1850 + Math.random() * 250;
        bp.Q.value = 1.4;
        const env = sfxCtx.createGain();
        env.gain.setValueAtTime(0.09 * volScale, now);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
        src.connect(bp); bp.connect(env); env.connect(sfxCtx.destination);
        src.start(now); src.stop(now + 0.075);
      }
    } else if (action === "hit") {
      const src = sfxCtx.createBufferSource();
      src.buffer = sfxNoiseBuf;
      const bp = sfxCtx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = mat === "stone" ? 1350 : mat === "wood" ? 760 : 1650;
      const env = sfxCtx.createGain();
      env.gain.setValueAtTime(0.12 * volScale, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      src.connect(bp); bp.connect(env); env.connect(sfxCtx.destination);
      src.start(now); src.stop(now + 0.065);
    } else if (action === "break") {
      const src = sfxCtx.createBufferSource();
      src.buffer = sfxNoiseBuf;
      const lp = sfxCtx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(mat === "stone" ? 1950 : 1450, now);
      lp.frequency.exponentialRampToValueAtTime(240, now + 0.17);
      const env = sfxCtx.createGain();
      env.gain.setValueAtTime(0.24 * volScale, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      src.connect(lp); lp.connect(env); env.connect(sfxCtx.destination);
      src.start(now); src.stop(now + 0.19);
    } else if (action === "place" || action === "door") {
      const osc = sfxCtx.createOscillator();
      const env = sfxCtx.createGain();
      osc.type = "triangle";
      const f = action === "door" ? 210 : mat === "stone" ? 195 : 155;
      osc.frequency.setValueAtTime(f * 1.3, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.085);
      env.gain.setValueAtTime(0.2 * volScale, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
      osc.connect(env); env.connect(sfxCtx.destination);
      osc.start(now); osc.stop(now + 0.1);
    } else if (action === "pickup") {
      const osc = sfxCtx.createOscillator();
      const env = sfxCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.075);
      env.gain.setValueAtTime(0.16 * volScale, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      osc.connect(env); env.connect(sfxCtx.destination);
      osc.start(now); osc.stop(now + 0.09);
    } else if (action === "hurt" || action === "mobhit") {
      const osc = sfxCtx.createOscillator();
      const env = sfxCtx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(action === "hurt" ? 190 : 260, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.13);
      env.gain.setValueAtTime(0.18 * volScale, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(env); env.connect(sfxCtx.destination);
      osc.start(now); osc.stop(now + 0.15);
    } else if (action === "eat") {
      [0, 0.08].forEach((delay) => {
        const src = sfxCtx.createBufferSource();
        src.buffer = sfxNoiseBuf;
        const bp = sfxCtx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 950;
        const env = sfxCtx.createGain();
        env.gain.setValueAtTime(0.14 * volScale, now + delay);
        env.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.06);
        src.connect(bp); bp.connect(env); env.connect(sfxCtx.destination);
        src.start(now + delay); src.stop(now + delay + 0.065);
      });
    } else if (action === "craft") {
      [523.25, 659.25].forEach((f, idx) => {
        const osc = sfxCtx.createOscillator();
        const env = sfxCtx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, now + idx * 0.05);
        env.gain.setValueAtTime(0.15 * volScale, now + idx * 0.05);
        env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.05 + 0.11);
        osc.connect(env); env.connect(sfxCtx.destination);
        osc.start(now + idx * 0.05); osc.stop(now + idx * 0.05 + 0.12);
      });
    }
  }

  window.BoyzxinVoxelData = {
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
  };
})();
