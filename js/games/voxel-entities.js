// boyzxin Three.js Minecraft — 3D Köylü NPC'ler (Ticaret), Koyun/İnek Besleme & Yavrulama, Zombiler ve Q Eşya Mıknatısı
(function () {
  function createEntityManager({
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
    onCollectItem,
    onDamagePlayer,
    onMobKilled,
    spawnBurstParticles
  }) {
    const { ITEM, buildViewmodelMesh, playMcSound } = VData;

    const group = new THREE.Group();
    scene.add(group);

    const droppedItems = [];
    const mobs = [];
    let zombieSpawnCd = 3.5;
    let sheepSpawnCd = 3.0;

    // ==================== ORTAK AABB ÇARPIŞMA MOTORU (ÇİTLER 1.5 BLOK ENGEL!) ====================
    function boxCollidesWorld(cx, baseY, cz, radius, height) {
      const x0 = Math.floor(cx - radius);
      const x1 = Math.floor(cx + radius);
      const y0 = Math.floor(baseY + 0.001);
      const y1 = Math.floor(baseY + height);
      const z0 = Math.floor(cz - radius);
      const z1 = Math.floor(cz + radius);

      for (let x = x0; x <= x1; x++) {
        for (let y = y0; y <= y1; y++) {
          for (let z = z0; z <= z1; z++) {
            if (x < 0 || x >= WX || z < 0 || z >= WZ || y < 0) return true;
            if (isSolidAt(x, y, z, baseY)) return true;
          }
        }
      }
      return false;
    }

    function findSurfaceY(x, z) {
      const ix = Math.floor(x);
      const iz = Math.floor(z);
      if (ix < 1 || ix >= WX - 1 || iz < 1 || iz >= WZ - 1) return -1;
      for (let y = WY - 3; y >= 1; y--) {
        const b = getBlock(ix, y, iz);
        if (b === ITEM.WATER) return -1;
        if (isSolidAt(ix, y, iz, y + 1)) {
          if (!boxCollidesWorld(ix + 0.5, y + 1.02, iz + 0.5, 0.29, 1.78)) {
            return y + 1.02;
          }
          return -1;
        }
      }
      return -1;
    }

    function hasSkyExposure(x, y, z) {
      const ix = Math.floor(x);
      const iz = Math.floor(z);
      for (let cy = Math.floor(y + 1.8); cy < WY; cy++) {
        const b = getBlock(ix, cy, iz);
        if (b !== 0 && b !== ITEM.TORCH && b !== ITEM.WHEAT_CROP) return false;
      }
      return true;
    }

    // ==================== 1. YERE ATILAN 3D EŞYALAR (Q TUŞU & MIKNATIS) ====================
    function spawnDroppedItem({ x, y, z, itemId, count = 1, vx = 0, vy = 2.4, vz = 0, pickupDelay = 0.45 }) {
      if (!itemId || count <= 0) return;
      const mesh = buildViewmodelMesh(THREE, itemId, tileTextures, 0.55);
      mesh.position.set(x, y, z);
      group.add(mesh);

      droppedItems.push({
        mesh,
        itemId,
        count,
        x, y, z,
        vx, vy, vz,
        pickupDelay,
        age: Math.random() * 6,
        ttl: 180
      });
    }

    function removeDroppedAt(idx) {
      const d = droppedItems[idx];
      if (!d) return;
      group.remove(d.mesh);
      droppedItems.splice(idx, 1);
    }

    function updateDroppedItems(dt, player) {
      const px = player.x;
      const py = player.y + 0.85;
      const pz = player.z;

      for (let i = droppedItems.length - 1; i >= 0; i--) {
        const it = droppedItems[i];
        it.age += dt;
        it.ttl -= dt;
        if (it.pickupDelay > 0) it.pickupDelay -= dt;
        if (it.ttl <= 0) { removeDroppedAt(i); continue; }

        const dx = px - it.x;
        const dy = py - it.y;
        const dz = pz - it.z;
        const dist = Math.hypot(dx, dy, dz);

        if (it.pickupDelay <= 0 && dist < 2.55) {
          const pull = (1 - dist / 2.55) * 14.5 + 4.0;
          it.vx += (dx / Math.max(0.05, dist)) * pull * dt * 8;
          it.vy += (dy / Math.max(0.05, dist)) * pull * dt * 8;
          it.vz += (dz / Math.max(0.05, dist)) * pull * dt * 8;

          if (dist < 0.88) {
            if (onCollectItem(it.itemId, it.count)) {
              playMcSound("pickup");
              removeDroppedAt(i);
              continue;
            }
          }
        }

        it.vy -= 18.0 * dt;
        it.vx *= Math.pow(0.15, dt);
        it.vz *= Math.pow(0.15, dt);

        const nx = it.x + it.vx * dt;
        if (!boxCollidesWorld(nx, it.y, it.z, 0.16, 0.3)) it.x = nx;
        else it.vx *= -0.3;

        const nz = it.z + it.vz * dt;
        if (!boxCollidesWorld(it.x, it.y, nz, 0.16, 0.3)) it.z = nz;
        else it.vz *= -0.3;

        const ny = it.y + it.vy * dt;
        if (!boxCollidesWorld(it.x, ny, it.z, 0.16, 0.3)) it.y = ny;
        else if (it.vy < 0) it.vy = 0;

        it.mesh.rotation.y += dt * 2.4;
        it.mesh.position.set(it.x, it.y + 0.16 + Math.sin(it.age * 3.5) * 0.06, it.z);
      }
    }

    // ==================== 2. KÖYLÜ NPC, DEMİR GOLEM, KOYUN, İNEK VE ZOMBİ 3D MODELLERİ ====================
    function makeNameTagSprite(text, accentColor = "#4ade80") {
      const c = document.createElement("canvas");
      c.width = 304;
      c.height = 56;
      const g = c.getContext("2d");
      g.fillStyle = "rgba(10, 15, 28, 0.84)";
      g.beginPath();
      g.roundRect(8, 8, 288, 40, 10);
      g.fill();
      g.strokeStyle = accentColor;
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = "#ffffff";
      g.font = "bold 17px Inter, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, 152, 28);

      const tex = new THREE.CanvasTexture(c);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
      sp.scale.set(2.2, 0.42, 1);
      return { sprite: sp, tex };
    }

    function buildHeartIndicator() {
      const hGroup = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.08), mat);
      b1.position.set(-0.07, 0.06, 0);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.08), mat);
      b2.position.set(0.07, 0.06, 0);
      const b3 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.08), mat);
      b3.position.set(0, -0.05, 0);
      hGroup.add(b1, b2, b3);
      hGroup.visible = false;
      return { hGroup, mat };
    }

    // 3D Köylü NPC Modeli (Kavuşturulmuş kollar, burun, cübbe ve meslek şapkası!)
    function buildVillagerMesh(profession, labelText) {
      const root = new THREE.Group();
      const mats = [];
      const mkMat = (hex) => {
        const m = new THREE.MeshLambertMaterial({ color: hex });
        m.userData.baseHex = hex;
        mats.push(m);
        return m;
      };

      const robeColors = {
        farmer: 0x78492a,
        blacksmith: 0x3f3f46,
        merchant: 0x6b21a8
      };
      const trimColors = {
        farmer: 0xeab308,
        blacksmith: 0x18181b,
        merchant: 0xfacc15
      };

      const skinMat = mkMat(0xd69e72);
      const robeMat = mkMat(robeColors[profession] || 0x78492a);
      const trimMat = mkMat(trimColors[profession] || 0xeab308);
      const eyeMat = mkMat(0x10b981);
      const browMat = mkMat(0x3f2716);

      // Baş ve Köylü Burnu
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.46), skinMat);
      head.position.set(0, 1.54, 0);

      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.2, 0.12), skinMat);
      nose.position.set(0, 1.44, 0.26);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.05), browMat);
      brow.position.set(0, 1.6, 0.23);

      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.05), eyeMat);
      eyeL.position.set(-0.1, 1.54, 0.23);
      const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.05), eyeMat);
      eyeR.position.set(0.1, 1.54, 0.23);

      // Çiftçi ise Hasır Şapka
      if (profession === "farmer") {
        const brim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.7), trimMat);
        brim.position.set(0, 1.81, 0);
        root.add(brim);
      }

      // Uzun Cübbe & Önlük
      const robe = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.88, 0.3), robeMat);
      robe.position.set(0, 0.84, 0);

      const apron = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.72, 0.32), trimMat);
      apron.position.set(0, 0.8, 0);

      // Kavuşturulmuş Köylü Kolları
      const foldedArms = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.2, 0.24), robeMat);
      foldedArms.position.set(0, 1.04, 0.16);

      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.42, 0.19), robeMat);
      legL.position.set(-0.12, 0.21, 0);
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.42, 0.19), robeMat);
      legR.position.set(0.12, 0.21, 0);

      const tag = makeNameTagSprite(labelText, profession === "merchant" ? "#c084fc" : "#4ade80");
      tag.sprite.position.set(0, 2.18, 0);

      root.add(head, nose, brow, eyeL, eyeR, robe, apron, foldedArms, legL, legR, tag.sprite);
      return { root, mats, legL, legR, tagTex: tag.tex };
    }

    // 3D Demir Golem Modeli (Geniş omuzlu demir gövde, sarmaşıklar, uzun ağır kollar, kızıl gözler ve gelincik çiçeği!)
    function buildIronGolemMesh(labelText = "🛡️ Demir Golem (Koruyucu)") {
      const root = new THREE.Group();
      const mats = [];
      const mkMat = (hex) => {
        const m = new THREE.MeshLambertMaterial({ color: hex });
        m.userData.baseHex = hex;
        mats.push(m);
        return m;
      };

      const ironMain = mkMat(0xe4e4e7);
      const ironShade = mkMat(0xd4d4d8);
      const ironDark = mkMat(0xa1a1aa);
      const vineDark = mkMat(0x4d7c0f);
      const vineLight = mkMat(0x65a30d);
      const eyeMat = mkMat(0xdc2626);
      const browMat = mkMat(0x52525b);
      const poppyPetalMat = mkMat(0xef4444);

      // Kalın Demir Bacaklar
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.78, 0.28), ironShade);
      legL.position.set(-0.2, 0.39, 0);
      const legVine = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.3), vineDark);
      legVine.position.set(0, 0.1, 0);
      legL.add(legVine);

      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.78, 0.28), ironShade);
      legR.position.set(0.2, 0.39, 0);

      // Bel ve Geniş Demir Göğüs
      const waist = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.3, 0.34), ironDark);
      waist.position.set(0, 0.92, 0);

      const chest = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.76, 0.54), ironMain);
      chest.position.set(0, 1.44, 0);

      // Göğüs üzerindeki karakteristik yeşil sarmaşıklar
      const vine1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.57), vineDark);
      vine1.position.set(-0.28, 1.48, 0);
      const vine2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.58), vineLight);
      vine2.position.set(-0.1, 1.32, 0);
      const vine3 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.57), vineLight);
      vine3.position.set(-0.34, 1.76, 0);

      // Uzun Dikdörtgen Golem Başı + İri Demir Burun + Kızıl Koruyucu Gözler
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.46), ironMain);
      head.position.set(0, 2.1, 0.08);

      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.14), ironDark);
      nose.position.set(0, 1.98, 0.34);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.06), browMat);
      brow.position.set(0, 2.19, 0.31);

      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.06), eyeMat);
      eyeL.position.set(-0.11, 2.12, 0.31);
      const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.06), eyeMat);
      eyeR.position.set(0.11, 2.12, 0.31);

      // Omuzdan Sallanan Uzun Ağır Demir Kollar (Zombileri havaya fırlatır!)
      const armLPivot = new THREE.Group();
      armLPivot.position.set(-0.67, 1.74, 0);
      const armLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.32, 0.26), ironShade);
      armLMesh.position.set(0, -0.58, 0);
      const armLVine = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.28), vineDark);
      armLVine.position.set(0, -0.18, 0);
      armLPivot.add(armLMesh, armLVine);

      const armRPivot = new THREE.Group();
      armRPivot.position.set(0.67, 1.74, 0);
      const armRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.32, 0.26), ironShade);
      armRMesh.position.set(0, -0.58, 0);

      // Köylülere barışçıl devriyede uzattığı kırmızı Gelincik çiçeği!
      const flowerGroup = new THREE.Group();
      flowerGroup.position.set(0, -1.16, 0.2);
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.05), vineLight);
      const petal = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.16), poppyPetalMat);
      petal.position.set(0, 0.14, 0);
      flowerGroup.add(stem, petal);
      flowerGroup.visible = false;
      armRPivot.add(armRMesh, flowerGroup);

      const heartInfo = buildHeartIndicator();
      heartInfo.hGroup.position.set(0, 2.95, 0.15);
      mats.push(heartInfo.mat);
      heartInfo.mat.userData.baseHex = 0xef4444;

      const tag = makeNameTagSprite(labelText, "#38bdf8");
      tag.sprite.position.set(0, 2.66, 0);

      root.add(
        legL, legR, waist, chest, vine1, vine2, vine3,
        head, nose, brow, eyeL, eyeR,
        armLPivot, armRPivot, heartInfo.hGroup, tag.sprite
      );

      return {
        root,
        mats,
        legL,
        legR,
        armLPivot,
        armRPivot,
        flowerGroup,
        heartGroup: heartInfo.hGroup,
        tagTex: tag.tex
      };
    }

    function buildZombieMesh() {
      const root = new THREE.Group();
      const mats = [];
      const mkMat = (hex) => {
        const m = new THREE.MeshLambertMaterial({ color: hex });
        m.userData.baseHex = hex;
        mats.push(m);
        return m;
      };

      const skinMat = mkMat(0x3a8742);
      const shirtMat = mkMat(0x0e7490);
      const pantsMat = mkMat(0x312e81);
      const eyeMat = mkMat(0x111827);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), skinMat);
      head.position.set(0, 1.5, 0);
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.05), eyeMat);
      eyeL.position.set(-0.11, 1.52, 0.22);
      const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.05), eyeMat);
      eyeR.position.set(0.11, 1.52, 0.22);

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.66, 0.24), shirtMat);
      body.position.set(0, 0.94, 0);

      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), skinMat);
      armL.position.set(-0.33, 1.16, 0.24);
      armL.rotation.x = -Math.PI * 0.46;

      const armR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), skinMat);
      armR.position.set(0.33, 1.16, 0.24);
      armR.rotation.x = -Math.PI * 0.46;

      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.62, 0.19), pantsMat);
      legL.position.set(-0.12, 0.31, 0);
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.62, 0.19), pantsMat);
      legR.position.set(0.12, 0.31, 0);

      const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.82 });
      mats.push(flameMat);
      flameMat.userData.baseHex = 0xf97316;
      const flame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.9, 0.54), flameMat);
      flame.position.set(0, 1.15, 0);
      flame.visible = false;

      root.add(head, eyeL, eyeR, body, armL, armR, legL, legR, flame);
      return { root, mats, legL, legR, flame };
    }

    function buildAnimalMesh(kind, isBaby = false) {
      const root = new THREE.Group();
      const mats = [];
      const mkMat = (hex) => {
        const m = new THREE.MeshLambertMaterial({ color: hex });
        m.userData.baseHex = hex;
        mats.push(m);
        return m;
      };

      const isCow = kind === "cow";
      const bodyMat = mkMat(isCow ? 0x4e321f : 0xf8fafc);
      const patchMat = mkMat(isCow ? 0xe5e7eb : 0xe2c6a6);

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.54, 0.88), bodyMat);
      body.position.set(0, 0.7, 0);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.42), isCow ? bodyMat : patchMat);
      head.position.set(0, 0.9, 0.5);

      if (isCow) {
        const spot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, 0.34), patchMat);
        spot.position.set(0, 0.76, 0.08);
        const hornL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 0.07), patchMat);
        hornL.position.set(-0.2, 1.12, 0.52);
        const hornR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 0.07), patchMat);
        hornR.position.set(0.2, 1.12, 0.52);
        root.add(spot, hornL, hornR);
      }

      const legs = [];
      [[-0.19, 0.28], [0.19, 0.28], [-0.19, -0.28], [0.19, -0.28]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.44, 0.15), isCow ? bodyMat : patchMat);
        leg.position.set(lx, 0.22, lz);
        root.add(leg);
        legs.push(leg);
      });

      const heartInfo = buildHeartIndicator();
      heartInfo.hGroup.position.set(0, 1.38, 0.2);
      mats.push(heartInfo.mat);
      heartInfo.mat.userData.baseHex = 0xef4444;

      root.add(body, head, heartInfo.hGroup);
      if (isBaby) root.scale.setScalar(0.58);

      return { root, mats, legs, heartGroup: heartInfo.hGroup };
    }

    // ==================== SPAWN YARDIMCILARI ====================
    function spawnVillager({ x, y, z, profession, title }) {
      const model = buildVillagerMesh(profession, title);
      model.root.position.set(x, y, z);
      group.add(model.root);

      mobs.push({
        type: "villager",
        profession,
        title,
        x, y, z,
        homeX: x,
        homeZ: z,
        homeRadius: 7.5,
        vx: 0, vy: 0, vz: 0,
        knockVx: 0, knockVz: 0,
        yaw: 0,
        onGround: true,
        hp: 30,
        maxHp: 30,
        speed: 1.3,
        wanderTimer: 2 + Math.random() * 3,
        moving: false,
        hitFlash: 0,
        walkPhase: 0,
        radius: 0.28,
        height: 1.8,
        model
      });
    }

    function spawnIronGolem({
      x,
      y,
      z,
      homeX = x,
      homeZ = z,
      homeRadius = 15.0,
      title = "🛡️ Demir Golem (Koruyucu)"
    }) {
      const model = buildIronGolemMesh(title);
      model.root.position.set(x, y, z);
      group.add(model.root);

      mobs.push({
        type: "golem",
        title,
        x, y, z,
        homeX,
        homeZ,
        homeRadius,
        vx: 0, vy: 0, vz: 0,
        knockVx: 0, knockVz: 0,
        yaw: 0,
        onGround: true,
        hp: 100,
        maxHp: 100,
        speed: 1.45,
        wanderTimer: 2.0 + Math.random() * 2.5,
        moving: false,
        attackCd: 0,
        attackAnim: 0,
        offeringFlower: false,
        kills: 0,
        loveTimer: 0,
        hitFlash: 0,
        walkPhase: 0,
        radius: 0.36,
        height: 2.45,
        model
      });
    }

    function spawnAnimal({ kind = "sheep", x, y, z, isBaby = false, penBounds = null }) {
      const model = buildAnimalMesh(kind, isBaby);
      model.root.position.set(x, y, z);
      group.add(model.root);

      mobs.push({
        type: kind, // "sheep" | "cow"
        isBaby,
        penBounds,
        x, y, z,
        vx: 0, vy: 0, vz: 0,
        knockVx: 0, knockVz: 0,
        yaw: Math.random() * Math.PI * 2,
        onGround: true,
        hp: isBaby ? 6 : 10,
        maxHp: isBaby ? 6 : 10,
        speed: isBaby ? 1.9 : 1.45,
        wanderTimer: 1.5 + Math.random() * 3,
        moving: true,
        fleeTimer: 0,
        loveTimer: 0,
        feedCount: 0,
        hitFlash: 0,
        walkPhase: 0,
        radius: isBaby ? 0.22 : 0.31,
        height: isBaby ? 0.75 : 1.15,
        model
      });
    }

    function spawnZombieNear(player, diffCfg) {
      for (let tries = 0; tries < 14; tries++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 10.5 + Math.random() * 9.5;
        const sx = player.x + Math.cos(ang) * dist;
        const sz = player.z + Math.sin(ang) * dist;
        const sy = findSurfaceY(sx, sz);
        if (sy < 0) continue;
        if (nearTorch(sx, sy, sz, 6.4)) continue;

        const model = buildZombieMesh();
        model.root.position.set(sx, sy, sz);
        group.add(model.root);

        mobs.push({
          type: "zombie",
          x: sx, y: sy, z: sz,
          vx: 0, vy: 0, vz: 0,
          knockVx: 0, knockVz: 0,
          yaw: 0,
          onGround: true,
          hp: diffCfg.zombieHp || 14,
          maxHp: diffCfg.zombieHp || 14,
          speed: diffCfg.zombieSpeed || 2.85,
          damage: diffCfg.zombieDmg || 2.5,
          attackCd: 0.6,
          burnTickCd: 0.7,
          hitFlash: 0,
          walkPhase: Math.random() * 5,
          radius: 0.28,
          height: 1.78,
          model
        });
        return true;
      }
      return false;
    }

    function spawnWildAnimalNear(player) {
      for (let tries = 0; tries < 8; tries++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 10 + Math.random() * 14;
        const sx = player.x + Math.cos(ang) * dist;
        const sz = player.z + Math.sin(ang) * dist;
        const sy = findSurfaceY(sx, sz);
        if (sy < 0) continue;
        const groundId = getBlock(Math.floor(sx), Math.floor(sy - 0.3), Math.floor(sz));
        if (groundId !== ITEM.GRASS) continue;
        spawnAnimal({ kind: Math.random() < 0.6 ? "sheep" : "cow", x: sx, y: sy, z: sz });
        return true;
      }
      return false;
    }

    function removeMobAt(idx) {
      const m = mobs[idx];
      if (!m) return;
      group.remove(m.model.root);
      if (m.model.tagTex) m.model.tagTex.dispose();
      m.model.mats.forEach((mat) => mat.dispose());
      mobs.splice(idx, 1);
    }

    // ==================== 3. SAĞ TIK ETKİLEŞİMİ: KÖYLÜ TİCARETİ, GOLEM ONARIMI VE HAYVAN BESLEME ====================
    function raycastEntity(camPos, lookDir, maxDist = 4.5) {
      let bestIdx = -1;
      let bestDist = maxDist;

      for (let i = 0; i < mobs.length; i++) {
        const m = mobs[i];
        if (m.dead) continue;
        const centerY = m.y + m.height * 0.55;
        const vx = m.x - camPos.x;
        const vy = centerY - camPos.y;
        const vz = m.z - camPos.z;
        const dist = Math.hypot(vx, vy, vz);
        if (dist > bestDist) continue;

        const proj = vx * lookDir.x + vy * lookDir.y + vz * lookDir.z;
        if (proj <= 0) continue;
        const perpSq = dist * dist - proj * proj;
        const hitR = m.type === "golem" ? 0.88 : m.type === "villager" ? 0.62 : 0.65;
        if (perpSq <= hitR * hitR) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      return bestIdx;
    }

    function tryPlayerInteractEntity(camPos, lookDir, heldItemId) {
      const idx = raycastEntity(camPos, lookDir, 4.6);
      if (idx === -1) return null;
      const m = mobs[idx];

      // 1. Köylü NPC ile Ticaret!
      if (m.type === "villager") {
        playMcSound("villager");
        return { action: "trade", profession: m.profession, title: m.title };
      }

      // 2. Demir Golem ile Etkileşim (Demir Külçesi ile +25 Can Onarma veya Nöbet Durumu)
      if (m.type === "golem") {
        if (heldItemId === ITEM.IRON_INGOT && m.hp < m.maxHp) {
          m.hp = Math.min(m.maxHp, m.hp + 25);
          m.loveTimer = 2.6;
          if (m.model.heartGroup) m.model.heartGroup.visible = true;
          playMcSound("golem_repair");
          return {
            action: "golem_repaired",
            hp: Math.round(m.hp),
            maxHp: m.maxHp,
            kills: m.kills || 0
          };
        }
        playMcSound("golem_repair");
        return {
          action: "golem_status",
          hp: Math.round(m.hp),
          maxHp: m.maxHp,
          kills: m.kills || 0
        };
      }

      // 3. Koyun veya İneği Buğday (veya Yaprak) ile Besleme!
      if ((m.type === "sheep" || m.type === "cow") && (heldItemId === ITEM.WHEAT || heldItemId === ITEM.LEAVES)) {
        playMcSound("feed");
        m.hp = m.maxHp;
        m.loveTimer = 14.0;
        m.feedCount = (m.feedCount || 0) + 1;
        if (m.model.heartGroup) m.model.heartGroup.visible = true;

        // Yetişkin koyun beslenince teşekkür olarak 1 Yün düşürsün!
        if (m.type === "sheep" && !m.isBaby) {
          spawnDroppedItem({
            x: m.x, y: m.y + 0.6, z: m.z,
            itemId: ITEM.WOOL, count: 1,
            vx: (Math.random() - 0.5) * 1.6, vy: 2.8, vz: (Math.random() - 0.5) * 1.6,
            pickupDelay: 0.25
          });
        }

        // Yakında başka aşık (loveTimer > 0) aynı tür hayvan varsa (veya 2 kez beslendiyse) YAVRU doğur!
        let partner = null;
        if (!m.isBaby) {
          partner = mobs.find(
            (other, oIdx) =>
              oIdx !== idx &&
              other.type === m.type &&
              !other.isBaby &&
              other.loveTimer > 0 &&
              Math.hypot(other.x - m.x, other.z - m.z) < 7.5
          );
        }

        let spawnedBaby = false;
        if (!m.isBaby && (partner || m.feedCount >= 2)) {
          const bx = partner ? (m.x + partner.x) * 0.5 : m.x + 0.35;
          const bz = partner ? (m.z + partner.z) * 0.5 : m.z + 0.35;
          spawnAnimal({
            kind: m.type,
            x: bx,
            y: m.y + 0.1,
            z: bz,
            isBaby: true,
            penBounds: m.penBounds
          });
          m.loveTimer = 0;
          m.feedCount = 0;
          if (m.model.heartGroup) m.model.heartGroup.visible = false;
          if (partner) {
            partner.loveTimer = 0;
            partner.feedCount = 0;
            if (partner.model.heartGroup) partner.model.heartGroup.visible = false;
          }
          spawnedBaby = true;
        }

        return { action: "fed", mobType: m.type, spawnedBaby };
      }

      return null;
    }

    function damageMobAt(idx, amount, pushDirX, pushDirZ) {
      const m = mobs[idx];
      if (!m || m.dead) return;

      // Köylüye veya Köy Koruyucusu Demir Golem'e yanlışlıkla zarar vermeyi engelle
      if (m.type === "villager") {
        playMcSound("villager");
        m.hitFlash = 0.18;
        return;
      }
      if (m.type === "golem") {
        playMcSound("golem_repair");
        m.hitFlash = 0.14;
        return;
      }

      m.hp -= amount;
      m.hitFlash = 0.24;
      m.knockVx = pushDirX * 6.2;
      m.knockVz = pushDirZ * 6.2;
      if (m.onGround) {
        m.vy = 4.5;
        m.onGround = false;
      }
      if (m.type === "sheep" || m.type === "cow") {
        m.fleeTimer = 3.2;
        m.yaw = Math.atan2(pushDirX, pushDirZ);
      }
      playMcSound("mobhit");

      if (m.hp <= 0) {
        spawnBurstParticles(m.x - 0.5, m.y + 0.5, m.z - 0.5, m.type === "zombie" ? ITEM.LEAVES : ITEM.WOOL);
        if (m.type === "zombie") {
          spawnDroppedItem({
            x: m.x, y: m.y + 0.6, z: m.z,
            itemId: ITEM.ROTTEN_FLESH,
            count: 1 + (Math.random() < 0.45 ? 1 : 0),
            vx: (Math.random() - 0.5) * 2, vy: 3.2, vz: (Math.random() - 0.5) * 2,
            pickupDelay: 0.2
          });
          onMobKilled("zombie", 35, 25);
        } else if (m.type === "sheep") {
          spawnDroppedItem({
            x: m.x - 0.15, y: m.y + 0.5, z: m.z,
            itemId: ITEM.WOOL, count: 2,
            vx: -1.1, vy: 3.0, vz: 0.6, pickupDelay: 0.2
          });
          spawnDroppedItem({
            x: m.x + 0.15, y: m.y + 0.5, z: m.z,
            itemId: ITEM.RAW_MEAT, count: 1,
            vx: 1.1, vy: 3.0, vz: -0.6, pickupDelay: 0.2
          });
          onMobKilled("sheep", 15, 12);
        } else if (m.type === "cow") {
          spawnDroppedItem({
            x: m.x, y: m.y + 0.5, z: m.z,
            itemId: ITEM.RAW_MEAT, count: 2,
            vx: 0.8, vy: 3.0, vz: 0.5, pickupDelay: 0.2
          });
          onMobKilled("cow", 18, 15);
        }
        removeMobAt(idx);
      }
    }

    function tryPlayerMeleeAttack(camPos, lookDir, damageAmount) {
      const idx = raycastEntity(camPos, lookDir, 3.9);
      if (idx === -1) return false;
      const horizLen = Math.hypot(lookDir.x, lookDir.z) || 1;
      damageMobAt(idx, damageAmount, lookDir.x / horizLen, lookDir.z / horizLen);
      return true;
    }

    // ==================== 4. ANA MOB GÜNCELLEME DÖNGÜSÜ ====================
    function updateMobs(dt, player, isNight, diffCfg) {
      if (diffCfg.creative) {
        for (let i = mobs.length - 1; i >= 0; i--) {
          if (mobs[i].type === "zombie") removeMobAt(i);
        }
      }

      const zombieCount = mobs.filter((m) => m.type === "zombie" && !m.dead).length;
      const wildAnimals = mobs.filter((m) => (m.type === "sheep" || m.type === "cow") && !m.penBounds).length;

      if (isNight && !diffCfg.creative && zombieCount < (diffCfg.maxZombies || 5)) {
        if (zombieCount === 0 && zombieSpawnCd > 1.2) zombieSpawnCd = 1.2;
        zombieSpawnCd -= dt;
        if (zombieSpawnCd <= 0) {
          spawnZombieNear(player, diffCfg);
          zombieSpawnCd = 3.2 + Math.random() * 2.8;
        }
      }

      if (wildAnimals < 3) {
        sheepSpawnCd -= dt;
        if (sheepSpawnCd <= 0) {
          spawnWildAnimalNear(player);
          sheepSpawnCd = 6.0 + Math.random() * 4.0;
        }
      }

      for (let i = mobs.length - 1; i >= 0; i--) {
        const m = mobs[i];
        if (!m || m.dead) continue;
        const isPersistentVillageEntity = m.type === "villager" || m.type === "golem" || Boolean(m.penBounds);

        if (m.y < -5 || (!isPersistentVillageEntity && Math.hypot(m.x - player.x, m.z - player.z) > 52)) {
          removeMobAt(i);
          continue;
        }

        // Blok içine sıkışma koruması
        if (boxCollidesWorld(m.x, m.y, m.z, m.radius * 0.85, m.height * 0.9)) {
          if (!boxCollidesWorld(m.x, m.y + 1.05, m.z, m.radius, m.height)) {
            m.y += 1.05;
          }
        }

        if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
        const flashRed = m.hitFlash > 0;
        m.model.mats.forEach((mat) => {
          mat.color.setHex(flashRed ? 0xef4444 : mat.userData.baseHex);
        });

        // Hayvan Besleme / Golem Onarım Kalp Gösterimi
        if (m.loveTimer > 0) {
          m.loveTimer -= dt;
          if (m.model.heartGroup) {
            m.model.heartGroup.visible = m.loveTimer > 0;
            m.model.heartGroup.rotation.y += dt * 3.5;
          }
        }

        let moveDirX = 0;
        let moveDirZ = 0;
        let activeSpeed = m.speed;

        if (m.type === "zombie") {
          const inWater = getBlock(Math.floor(m.x), Math.floor(m.y + 0.3), Math.floor(m.z)) === ITEM.WATER;
          const burning = !isNight && !inWater && hasSkyExposure(m.x, m.y, m.z);
          m.model.flame.visible = burning;
          if (burning) {
            m.model.flame.rotation.y += dt * 7;
            m.burnTickCd -= dt;
            if (m.burnTickCd <= 0) {
              m.burnTickCd = 0.85;
              m.hp -= 2.5;
              m.hitFlash = 0.18;
              if (m.hp <= 0) {
                spawnBurstParticles(m.x - 0.5, m.y + 0.5, m.z - 0.5, ITEM.COAL_ORE);
                spawnDroppedItem({
                  x: m.x, y: m.y + 0.5, z: m.z,
                  itemId: ITEM.ROTTEN_FLESH, count: 1, pickupDelay: 0.2
                });
                m.dead = true;
                m.model.root.visible = false;
                continue;
              }
            }
          }

          // Zombi hem oyuncuyu hem de yakındaki Köylüleri hedef alır!
          let targetX = player.x;
          let targetY = player.y;
          let targetZ = player.z;
          let targetDist = Math.hypot(player.x - m.x, player.z - m.z);
          let targetVillager = null;

          for (let k = 0; k < mobs.length; k++) {
            const other = mobs[k];
            if (!other || other.dead || other.type !== "villager") continue;
            const vd = Math.hypot(other.x - m.x, other.z - m.z);
            if (vd < 16.0 && vd < targetDist) {
              targetDist = vd;
              targetX = other.x;
              targetY = other.y;
              targetZ = other.z;
              targetVillager = other;
            }
          }

          const dx = targetX - m.x;
          const dz = targetZ - m.z;
          const distH = Math.hypot(dx, dz);
          m.yaw = Math.atan2(dx, dz);

          if (distH > 0.75) {
            moveDirX = dx / distH;
            moveDirZ = dz / distH;
          }

          if (m.attackCd > 0) m.attackCd -= dt;
          if (distH < 1.25 && Math.abs(targetY - m.y) < 1.7 && m.attackCd <= 0) {
            m.attackCd = 1.05;
            const kx = distH > 0.01 ? dx / distH : 0;
            const kz = distH > 0.01 ? dz / distH : 1;
            if (targetVillager) {
              targetVillager.hp = Math.max(8, targetVillager.hp - 2.0);
              targetVillager.hitFlash = 0.26;
              targetVillager.knockVx = kx * 4.8;
              targetVillager.knockVz = kz * 4.8;
              playMcSound("villager");
              // Yakında Golem varsa zombi de Golem'in menziline çekilmiş olur; Golem hemen yetişir!
            } else {
              onDamagePlayer(m.damage, kx, kz);
            }
          }

        } else if (m.type === "golem") {
          // DEMİR GOLEM: Köylüleri ve Köyü Zombilere Karşı Korur!
          if (m.attackCd > 0) m.attackCd -= dt;
          if (m.attackAnim > 0) m.attackAnim = Math.max(0, m.attackAnim - dt * 2.8);

          // Köy ve köylülerin etrafındaki en yakın / en tehlikeli zombiyi bul (32 blok menzil!)
          let bestZombie = null;
          let bestScore = Infinity;
          for (let k = 0; k < mobs.length; k++) {
            const zMob = mobs[k];
            if (!zMob || zMob.dead || zMob.type !== "zombie") continue;
            const distToGolem = Math.hypot(zMob.x - m.x, zMob.z - m.z);
            const distToHome = Math.hypot(zMob.x - m.homeX, zMob.z - m.homeZ);
            if (distToGolem > 32 && distToHome > 28) continue;

            // Köylüye yakın olan zombilere ekstra öncelik ver!
            let minVillagerDist = 99;
            for (let v = 0; v < mobs.length; v++) {
              const vil = mobs[v];
              if (vil && !vil.dead && vil.type === "villager") {
                const vd = Math.hypot(vil.x - zMob.x, vil.z - zMob.z);
                if (vd < minVillagerDist) minVillagerDist = vd;
              }
            }
            const threatScore = distToGolem * 0.7 + Math.min(18, minVillagerDist) * 0.5;
            if (threatScore < bestScore) {
              bestScore = threatScore;
              bestZombie = zMob;
            }
          }

          if (bestZombie) {
            m.offeringFlower = false;
            if (m.model.flowerGroup) m.model.flowerGroup.visible = false;

            const zdx = bestZombie.x - m.x;
            const zdz = bestZombie.z - m.z;
            const zDist = Math.hypot(zdx, zdz);
            m.yaw = Math.atan2(zdx, zdz);
            activeSpeed = 3.55;

            if (zDist > 1.35) {
              moveDirX = zdx / Math.max(0.05, zDist);
              moveDirZ = zdz / Math.max(0.05, zDist);
            }

            // İkonik Demir Golem İki Kolla Zombiyi Havaya Fırlatma Saldırısı!
            if (zDist < 2.4 && Math.abs(bestZombie.y - m.y) < 2.5 && m.attackCd <= 0) {
              m.attackCd = 0.88;
              m.attackAnim = 1.0;
              const pushX = zDist > 0.02 ? zdx / zDist : Math.sin(m.yaw);
              const pushZ = zDist > 0.02 ? zdz / zDist : Math.cos(m.yaw);

              bestZombie.hp -= 10;
              bestZombie.hitFlash = 0.34;
              bestZombie.knockVx = pushX * 9.6;
              bestZombie.knockVz = pushZ * 9.6;
              bestZombie.vy = 10.2; // Zombiyi gökyüzüne fırlat!
              bestZombie.onGround = false;

              // Hafif karşılık aşınması (Demir Külçesi ile onarılabilmesi için)
              m.hp = Math.max(25, m.hp - 2);
              playMcSound("golem_attack");
              spawnBurstParticles(bestZombie.x - 0.5, bestZombie.y + 0.8, bestZombie.z - 0.5, ITEM.IRON_BLOCK);

              if (bestZombie.hp <= 0) {
                m.kills = (m.kills || 0) + 1;
                spawnDroppedItem({
                  x: bestZombie.x, y: bestZombie.y + 0.7, z: bestZombie.z,
                  itemId: ITEM.ROTTEN_FLESH,
                  count: 1 + (Math.random() < 0.5 ? 1 : 0),
                  vx: (Math.random() - 0.5) * 2.2, vy: 3.4, vz: (Math.random() - 0.5) * 2.2,
                  pickupDelay: 0.2
                });
                if (Math.random() < 0.35) {
                  spawnDroppedItem({
                    x: bestZombie.x + 0.2, y: bestZombie.y + 0.7, z: bestZombie.z,
                    itemId: ITEM.IRON_INGOT, count: 1,
                    vx: 1.2, vy: 3.6, vz: -0.8, pickupDelay: 0.2
                  });
                }
                bestZombie.dead = true;
                bestZombie.model.root.visible = false;
                onMobKilled("golem_kill", 25, 15);
              }
            }
          } else {
            // Barışçıl Köy Devriyesi + Köylülere Kırmızı Gelincik Uzatma Jestleri
            let nearVillager = null;
            let nearVDist = 3.2;
            for (let k = 0; k < mobs.length; k++) {
              const vil = mobs[k];
              if (!vil || vil.dead || vil.type !== "villager") continue;
              const vd = Math.hypot(vil.x - m.x, vil.z - m.z);
              if (vd < nearVDist) {
                nearVDist = vd;
                nearVillager = vil;
              }
            }

            const hdx = m.homeX - m.x;
            const hdz = m.homeZ - m.z;
            const homeDist = Math.hypot(hdx, hdz);

            m.wanderTimer -= dt;
            if (homeDist > m.homeRadius) {
              m.offeringFlower = false;
              m.yaw = Math.atan2(hdx, hdz);
              m.moving = true;
            } else if (nearVillager && !m.moving) {
              m.yaw = Math.atan2(nearVillager.x - m.x, nearVillager.z - m.z);
              m.offeringFlower = true;
            } else if (m.wanderTimer <= 0) {
              m.wanderTimer = 2.2 + Math.random() * 3.2;
              m.moving = Math.random() < 0.62;
              m.offeringFlower = !m.moving && Boolean(nearVillager);
              if (m.moving) m.yaw = Math.random() * Math.PI * 2;
            }

            if (m.model.flowerGroup) {
              m.model.flowerGroup.visible = Boolean(m.offeringFlower && !m.moving);
            }

            if (m.moving) {
              moveDirX = Math.sin(m.yaw);
              moveDirZ = Math.cos(m.yaw);
            }
          }

        } else if (m.type === "villager") {
          // Köylü: Yakında Zombi varsa Demir Golem'e / güvenli yöne doğru kaçar!
          let nearestZombie = null;
          let zMin = 8.5;
          for (let k = 0; k < mobs.length; k++) {
            const zMob = mobs[k];
            if (!zMob || zMob.dead || zMob.type !== "zombie") continue;
            const zd = Math.hypot(zMob.x - m.x, zMob.z - m.z);
            if (zd < zMin) {
              zMin = zd;
              nearestZombie = zMob;
            }
          }

          if (nearestZombie) {
            const awayX = m.x - nearestZombie.x;
            const awayZ = m.z - nearestZombie.z;
            const awayLen = Math.hypot(awayX, awayZ) || 1;
            m.yaw = Math.atan2(awayX, awayZ);
            moveDirX = awayX / awayLen;
            moveDirZ = awayZ / awayLen;
            activeSpeed = 2.25;
            m.moving = true;
          } else {
            // Oyuncu yakınsa oyuncuya dönüp selamlar, uzaksa köy meydanında gezinir
            const pdx = player.x - m.x;
            const pdz = player.z - m.z;
            const pDist = Math.hypot(pdx, pdz);

            if (pDist < 3.6) {
              m.yaw = Math.atan2(pdx, pdz);
              m.moving = false;
            } else {
              const hdx = m.homeX - m.x;
              const hdz = m.homeZ - m.z;
              const homeDist = Math.hypot(hdx, hdz);

              m.wanderTimer -= dt;
              if (homeDist > m.homeRadius) {
                m.yaw = Math.atan2(hdx, hdz);
                m.moving = true;
              } else if (m.wanderTimer <= 0) {
                m.wanderTimer = 2.0 + Math.random() * 3.5;
                m.moving = Math.random() < 0.55;
                if (m.moving) m.yaw = Math.random() * Math.PI * 2;
              }
              if (m.moving) {
                moveDirX = Math.sin(m.yaw);
                moveDirZ = Math.cos(m.yaw);
              }
            }
          }

        } else {
          // Koyun / İnek: Oyuncu elinde Buğday tutuyorsa oyuncuya yaklaşır!
          const pdx = player.x - m.x;
          const pdz = player.z - m.z;
          const pDist = Math.hypot(pdx, pdz);

          if (player.holdingFeed && pDist < 7.5 && pDist > 1.35) {
            m.yaw = Math.atan2(pdx, pdz);
            moveDirX = pdx / pDist;
            moveDirZ = pdz / pDist;
            activeSpeed = 1.85;
          } else if (m.fleeTimer > 0) {
            m.fleeTimer -= dt;
            activeSpeed = 2.9;
            moveDirX = Math.sin(m.yaw);
            moveDirZ = Math.cos(m.yaw);
          } else {
            m.wanderTimer -= dt;
            if (m.wanderTimer <= 0) {
              m.wanderTimer = 1.8 + Math.random() * 3.5;
              m.moving = Math.random() < 0.6;
              if (m.moving) m.yaw = Math.random() * Math.PI * 2;
            }
            if (m.moving) {
              moveDirX = Math.sin(m.yaw);
              moveDirZ = Math.cos(m.yaw);
            }
          }

          // Çitli ağıl içindeyse ağıl sınırlarında tut
          if (m.penBounds) {
            const nextTestX = m.x + moveDirX * 0.4;
            const nextTestZ = m.z + moveDirZ * 0.4;
            if (
              nextTestX < m.penBounds.minX || nextTestX > m.penBounds.maxX ||
              nextTestZ < m.penBounds.minZ || nextTestZ > m.penBounds.maxZ
            ) {
              const cx = (m.penBounds.minX + m.penBounds.maxX) * 0.5;
              const cz = (m.penBounds.minZ + m.penBounds.maxZ) * 0.5;
              m.yaw = Math.atan2(cx - m.x, cz - m.z);
              moveDirX = Math.sin(m.yaw);
              moveDirZ = Math.cos(m.yaw);
            }
          }
        }

        m.knockVx *= Math.pow(0.02, dt);
        m.knockVz *= Math.pow(0.02, dt);

        const totalVx = moveDirX * activeSpeed + m.knockVx;
        const totalVz = moveDirZ * activeSpeed + m.knockVz;

        let blockedHoriz = false;
        const nx = m.x + totalVx * dt;
        if (!boxCollidesWorld(nx, m.y, m.z, m.radius, m.height)) m.x = nx;
        else if (Math.abs(moveDirX) > 0.05) blockedHoriz = true;

        const nz = m.z + totalVz * dt;
        if (!boxCollidesWorld(m.x, m.y, nz, m.radius, m.height)) m.z = nz;
        else if (Math.abs(moveDirZ) > 0.05) blockedHoriz = true;

        // 1 blokluk engelde otomatik zıpla (Ancak ÇİT 1.5 blok olduğu için çiti aşamaz!)
        if (blockedHoriz && m.onGround && !m.penBounds) {
          const stepX = m.x + moveDirX * 0.45;
          const stepZ = m.z + moveDirZ * 0.45;
          if (!boxCollidesWorld(stepX, m.y + 1.05, stepZ, m.radius, m.height)) {
            m.vy = 7.9;
            m.onGround = false;
          } else if (m.type !== "zombie") {
            m.yaw += Math.PI * 0.65;
          }
        }

        m.vy -= 23.0 * dt;
        const ny = m.y + m.vy * dt;
        if (!boxCollidesWorld(m.x, ny, m.z, m.radius, m.height)) {
          m.y = ny;
          m.onGround = false;
        } else {
          if (m.vy < 0) m.onGround = true;
          m.vy = 0;
        }

        const movingNow = Math.hypot(totalVx, totalVz) > 0.22;
        if (movingNow) m.walkPhase += dt * (m.type === "golem" ? 6.4 : 8.2);
        else m.walkPhase *= 0.85;

        const swing = Math.sin(m.walkPhase) * 0.52;
        if (m.type === "golem") {
          m.model.legL.rotation.x = swing * 0.78;
          m.model.legR.rotation.x = -swing * 0.78;
          if (m.attackAnim > 0) {
            const lift = Math.sin(m.attackAnim * Math.PI) * 2.15;
            m.model.armLPivot.rotation.x = -lift;
            m.model.armRPivot.rotation.x = -lift;
          } else if (m.offeringFlower && !movingNow) {
            m.model.armLPivot.rotation.x = 0;
            m.model.armRPivot.rotation.x = -0.82;
          } else {
            m.model.armLPivot.rotation.x = -swing * 0.85;
            m.model.armRPivot.rotation.x = swing * 0.85;
          }
        } else if (m.type === "zombie" || m.type === "villager") {
          m.model.legL.rotation.x = swing;
          m.model.legR.rotation.x = -swing;
        } else {
          m.model.legs[0].rotation.x = swing;
          m.model.legs[1].rotation.x = -swing;
          m.model.legs[2].rotation.x = -swing;
          m.model.legs[3].rotation.x = swing;
        }

        m.model.root.position.set(m.x, m.y, m.z);
        m.model.root.rotation.y = m.yaw;
      }

      // Ölen zombileri güvenle temizle
      for (let k = mobs.length - 1; k >= 0; k--) {
        if (mobs[k].dead) removeMobAt(k);
      }
    }

    function populateVillageEntities(villageInfo) {
      if (!villageInfo) return;
      const { baseY, centerX, centerZ, penBounds } = villageInfo;

      spawnVillager({
        x: centerX - 2.5, y: baseY + 1.02, z: centerZ + 1.5,
        profession: "farmer", title: "🌾 Çiftçi Hasan (Sağ Tık)"
      });
      spawnVillager({
        x: centerX + 2.5, y: baseY + 1.02, z: centerZ - 1.5,
        profession: "blacksmith", title: "⚒️ Demirci Usta (Sağ Tık)"
      });
      spawnVillager({
        x: centerX + 0.5, y: baseY + 1.02, z: centerZ + 3.2,
        profession: "merchant", title: "💎 Tüccar Bilge (Sağ Tık)"
      });

      // Köylüleri Koruyan 2 Dev 3D Demir Golem!
      spawnIronGolem({
        x: centerX - 1.4,
        y: baseY + 1.02,
        z: centerZ + 5.0,
        homeX: centerX,
        homeZ: centerZ + 2.0,
        homeRadius: 15.0,
        title: "🛡️ Demir Golem (Koruyucu)"
      });
      spawnIronGolem({
        x: centerX + 1.6,
        y: baseY + 1.02,
        z: centerZ - 4.5,
        homeX: centerX,
        homeZ: centerZ - 2.0,
        homeRadius: 15.0,
        title: "🛡️ Demir Golem (Koruyucu)"
      });

      if (penBounds) {
        const px = (penBounds.minX + penBounds.maxX) * 0.5;
        const pz = (penBounds.minZ + penBounds.maxZ) * 0.5;
        spawnAnimal({ kind: "sheep", x: px - 1.1, y: baseY + 1.05, z: pz - 0.8, penBounds });
        spawnAnimal({ kind: "sheep", x: px + 1.0, y: baseY + 1.05, z: pz - 0.7, penBounds });
        spawnAnimal({ kind: "sheep", x: px - 0.2, y: baseY + 1.05, z: pz + 0.9, penBounds });
        spawnAnimal({ kind: "cow", x: px - 1.0, y: baseY + 1.05, z: pz + 0.8, penBounds });
        spawnAnimal({ kind: "cow", x: px + 1.1, y: baseY + 1.05, z: pz + 0.7, penBounds });
      }
    }

    function clearAll() {
      while (droppedItems.length) removeDroppedAt(0);
      while (mobs.length) removeMobAt(0);
    }

    function destroy() {
      clearAll();
      scene.remove(group);
    }

    return {
      spawnDroppedItem,
      spawnIronGolem,
      tryPlayerInteractEntity,
      tryPlayerMeleeAttack,
      populateVillageEntities,
      update(dt, player, isNight, diffCfg) {
        updateDroppedItems(dt, player);
        updateMobs(dt, player, isNight, diffCfg);
      },
      spawnInitialSheep(player) {
        spawnWildAnimalNear(player);
      },
      clearAll,
      destroy
    };
  }

  window.BoyzxinVoxelEntities = {
    createEntityManager
  };
})();
