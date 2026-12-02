// boyzxin Three.js Minecraft — Yere Atılan 3D Eşyalar (Q + Mıknatıs) & Hatasız Zombi/Koyun AABB Yapay Zekası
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
    let sheepSpawnCd = 2.0;

    // ==================== ORTAK AABB ÇARPIŞMA MOTORU ====================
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
        if (b === ITEM.WATER) return -1; // Suyun üstüne mob doğmasın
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
        if (b !== 0 && b !== ITEM.TORCH) return false;
      }
      return true;
    }

    // ==================== 1. YERE ATILAN 3D DÖNEN EŞYALAR (Q TUŞU & DÜŞEN GANİMETLER) ====================
    function spawnDroppedItem({ x, y, z, itemId, count = 1, vx = 0, vy = 2.4, vz = 0, pickupDelay = 0.45 }) {
      if (!itemId || count <= 0) return;
      const mesh = buildViewmodelMesh(THREE, itemId, tileTextures, 0.55);
      mesh.position.set(x, y, z);
      group.add(mesh);

      droppedItems.push({
        mesh,
        itemId,
        count,
        x,
        y,
        z,
        vx,
        vy,
        vz,
        pickupDelay,
        age: Math.random() * 6,
        ttl: 180 // 3 dakika yerde kalır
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

        if (it.ttl <= 0) {
          removeDroppedAt(i);
          continue;
        }

        // Mıknatıs Çekimi (Oyuncu yaklaşınca kendine doğru çeker ve toplar)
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

        // Fizik ve Yerçekimi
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
        if (!boxCollidesWorld(it.x, ny, it.z, 0.16, 0.3)) {
          it.y = ny;
        } else {
          if (it.vy < 0) it.vy = 0;
        }

        // 3D Dönme ve Süzülme Animasyonu
        it.mesh.rotation.y += dt * 2.4;
        it.mesh.position.set(it.x, it.y + 0.16 + Math.sin(it.age * 3.5) * 0.06, it.z);
      }
    }

    // ==================== 2. ZOMBİ VE KOYUN 3D MODELLERİ ====================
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

      // Öne uzanmış zombi kolları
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

      // Sabah güneşinde yanma alevi
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.82 });
      const flame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.9, 0.54), flameMat);
      flame.position.set(0, 1.15, 0);
      flame.visible = false;

      root.add(head, eyeL, eyeR, body, armL, armR, legL, legR, flame);
      return { root, mats, legL, legR, flame };
    }

    function buildSheepMesh() {
      const root = new THREE.Group();
      const mats = [];
      const mkMat = (hex) => {
        const m = new THREE.MeshLambertMaterial({ color: hex });
        m.userData.baseHex = hex;
        mats.push(m);
        return m;
      };

      const woolMat = mkMat(0xf8fafc);
      const faceMat = mkMat(0xe2c6a6);

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.84), woolMat);
      body.position.set(0, 0.68, 0);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.4), faceMat);
      head.position.set(0, 0.88, 0.48);

      const legs = [];
      [[-0.18, 0.26], [0.18, 0.26], [-0.18, -0.26], [0.18, -0.26]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.42, 0.15), faceMat);
        leg.position.set(lx, 0.21, lz);
        root.add(leg);
        legs.push(leg);
      });

      root.add(body, head);
      return { root, mats, legs };
    }

    function spawnZombieNear(player, diffCfg) {
      for (let tries = 0; tries < 10; tries++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 12 + Math.random() * 11;
        const sx = player.x + Math.cos(ang) * dist;
        const sz = player.z + Math.sin(ang) * dist;
        const sy = findSurfaceY(sx, sz);
        if (sy < 0) continue;
        if (nearTorch(sx, sy, sz, 7.5)) continue; // Meşale aydınlığında doğmasın!

        const model = buildZombieMesh();
        model.root.position.set(sx, sy, sz);
        group.add(model.root);

        mobs.push({
          type: "zombie",
          x: sx,
          y: sy,
          z: sz,
          vx: 0,
          vy: 0,
          vz: 0,
          knockVx: 0,
          knockVz: 0,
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

    function spawnSheepNear(player) {
      for (let tries = 0; tries < 10; tries++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 8 + Math.random() * 14;
        const sx = player.x + Math.cos(ang) * dist;
        const sz = player.z + Math.sin(ang) * dist;
        const sy = findSurfaceY(sx, sz);
        if (sy < 0) continue;
        const groundId = getBlock(Math.floor(sx), Math.floor(sy - 0.3), Math.floor(sz));
        if (groundId !== ITEM.GRASS) continue;

        const model = buildSheepMesh();
        model.root.position.set(sx, sy, sz);
        group.add(model.root);

        mobs.push({
          type: "sheep",
          x: sx,
          y: sy,
          z: sz,
          vx: 0,
          vy: 0,
          vz: 0,
          knockVx: 0,
          knockVz: 0,
          yaw: Math.random() * Math.PI * 2,
          onGround: true,
          hp: 8,
          maxHp: 8,
          speed: 1.55,
          wanderTimer: 1 + Math.random() * 3,
          moving: true,
          fleeTimer: 0,
          hitFlash: 0,
          walkPhase: 0,
          radius: 0.32,
          height: 1.15,
          model
        });
        return true;
      }
      return false;
    }

    function removeMobAt(idx) {
      const m = mobs[idx];
      if (!m) return;
      group.remove(m.model.root);
      m.model.mats.forEach((mat) => mat.dispose());
      mobs.splice(idx, 1);
    }

    function damageMobAt(idx, amount, pushDirX, pushDirZ) {
      const m = mobs[idx];
      if (!m) return;
      m.hp -= amount;
      m.hitFlash = 0.24;
      m.knockVx = pushDirX * 6.4;
      m.knockVz = pushDirZ * 6.4;
      if (m.onGround) {
        m.vy = 4.6;
        m.onGround = false;
      }
      if (m.type === "sheep") {
        m.fleeTimer = 3.5;
        m.yaw = Math.atan2(pushDirX, pushDirZ);
      }
      playMcSound("mobhit");

      if (m.hp <= 0) {
        spawnBurstParticles(m.x - 0.5, m.y + 0.5, m.z - 0.5, m.type === "sheep" ? ITEM.WOOL : ITEM.LEAVES);
        if (m.type === "zombie") {
          spawnDroppedItem({
            x: m.x, y: m.y + 0.6, z: m.z,
            itemId: ITEM.ROTTEN_FLESH,
            count: 1 + (Math.random() < 0.45 ? 1 : 0),
            vx: (Math.random() - 0.5) * 2, vy: 3.2, vz: (Math.random() - 0.5) * 2,
            pickupDelay: 0.2
          });
          onMobKilled("zombie", 35, 25);
        } else {
          spawnDroppedItem({
            x: m.x - 0.15, y: m.y + 0.5, z: m.z,
            itemId: ITEM.WOOL,
            count: 2,
            vx: -1.1, vy: 3.0, vz: 0.6,
            pickupDelay: 0.2
          });
          spawnDroppedItem({
            x: m.x + 0.15, y: m.y + 0.5, z: m.z,
            itemId: ITEM.RAW_MEAT,
            count: 1,
            vx: 1.1, vy: 3.0, vz: -0.6,
            pickupDelay: 0.2
          });
          onMobKilled("sheep", 15, 12);
        }
        removeMobAt(idx);
      }
    }

    // Oyuncunun Sol Tıkla Zombiye/Koyuna Vurması
    function tryPlayerMeleeAttack(camPos, lookDir, damageAmount) {
      let bestIdx = -1;
      let bestDist = 3.9;

      for (let i = 0; i < mobs.length; i++) {
        const m = mobs[i];
        const centerY = m.y + m.height * 0.55;
        const vx = m.x - camPos.x;
        const vy = centerY - camPos.y;
        const vz = m.z - camPos.z;
        const dist = Math.hypot(vx, vy, vz);
        if (dist > bestDist) continue;

        const proj = vx * lookDir.x + vy * lookDir.y + vz * lookDir.z;
        if (proj <= 0) continue;
        const perpSq = dist * dist - proj * proj;
        const hitRadius = m.type === "sheep" ? 0.62 : 0.56;
        if (perpSq <= hitRadius * hitRadius) {
          bestDist = dist;
          bestIdx = i;
        }
      }

      if (bestIdx !== -1) {
        const horizLen = Math.hypot(lookDir.x, lookDir.z) || 1;
        damageMobAt(bestIdx, damageAmount, lookDir.x / horizLen, lookDir.z / horizLen);
        return true;
      }
      return false;
    }

    function updateMobs(dt, player, isNight, diffCfg) {
      // Yaratıcı modda saldırgan zombileri temizle
      if (diffCfg.creative) {
        for (let i = mobs.length - 1; i >= 0; i--) {
          if (mobs[i].type === "zombie") removeMobAt(i);
        }
      }

      const zombieCount = mobs.filter((m) => m.type === "zombie").length;
      const sheepCount = mobs.filter((m) => m.type === "sheep").length;

      // Sadece GECE Zombi Spawn (maksimum limit dahilinde)
      if (isNight && !diffCfg.creative && zombieCount < (diffCfg.maxZombies || 5)) {
        zombieSpawnCd -= dt;
        if (zombieSpawnCd <= 0) {
          spawnZombieNear(player, diffCfg);
          zombieSpawnCd = 4.5 + Math.random() * 3.5;
        }
      }

      // Çimenlerde Koyun Spawn (Yün ve Et kaynağı)
      if (sheepCount < 4) {
        sheepSpawnCd -= dt;
        if (sheepSpawnCd <= 0) {
          spawnSheepNear(player);
          sheepSpawnCd = 5.0 + Math.random() * 4.0;
        }
      }

      for (let i = mobs.length - 1; i >= 0; i--) {
        const m = mobs[i];

        // Çok uzağa düşmüş veya harita dışı mobları temizle
        if (m.y < -5 || Math.hypot(m.x - player.x, m.z - player.z) > 48) {
          removeMobAt(i);
          continue;
        }

        // Blok içine sıkışma koruması (örneğin üstüne blok koyulduysa yukarı/yana kurtar)
        if (boxCollidesWorld(m.x, m.y, m.z, m.radius * 0.85, m.height * 0.9)) {
          if (!boxCollidesWorld(m.x, m.y + 1.05, m.z, m.radius, m.height)) {
            m.y += 1.05;
          }
        }

        // Kırmızı Hasar Yanıp Sönme Efekti
        if (m.hitFlash > 0) {
          m.hitFlash = Math.max(0, m.hitFlash - dt);
        }
        const flashRed = m.hitFlash > 0;
        m.model.mats.forEach((mat) => {
          mat.color.setHex(flashRed ? 0xef4444 : mat.userData.baseHex);
        });

        let moveDirX = 0;
        let moveDirZ = 0;
        let activeSpeed = m.speed;

        if (m.type === "zombie") {
          // SABAH GÜNEŞ DOĞUNCA YANMA SİSTEMİ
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
                removeMobAt(i);
                continue;
              }
            }
          }

          // Oyuncuyu Takip ve Düzenli Saldırı (Saniyede 1 kez + Knockback)
          const dx = player.x - m.x;
          const dz = player.z - m.z;
          const distH = Math.hypot(dx, dz);
          m.yaw = Math.atan2(dx, dz);

          if (distH > 0.75) {
            moveDirX = dx / distH;
            moveDirZ = dz / distH;
          }

          if (m.attackCd > 0) m.attackCd -= dt;
          if (distH < 1.25 && Math.abs(player.y - m.y) < 1.65 && m.attackCd <= 0) {
            m.attackCd = 1.0; // Saniyede 1 düzenli vuruş
            const kx = distH > 0.01 ? dx / distH : 0;
            const kz = distH > 0.01 ? dz / distH : 1;
            onDamagePlayer(m.damage, kx, kz);
          }
        } else {
          // Koyun gezinme / kaçma
          if (m.fleeTimer > 0) {
            m.fleeTimer -= dt;
            activeSpeed = 3.1;
            moveDirX = Math.sin(m.yaw);
            moveDirZ = Math.cos(m.yaw);
          } else {
            m.wanderTimer -= dt;
            if (m.wanderTimer <= 0) {
              m.wanderTimer = 1.8 + Math.random() * 3.5;
              m.moving = Math.random() < 0.65;
              if (m.moving) m.yaw = Math.random() * Math.PI * 2;
            }
            if (m.moving) {
              moveDirX = Math.sin(m.yaw);
              moveDirZ = Math.cos(m.yaw);
            }
          }
        }

        // Knockback sönümleme
        m.knockVx *= Math.pow(0.02, dt);
        m.knockVz *= Math.pow(0.02, dt);

        const totalVx = moveDirX * activeSpeed + m.knockVx;
        const totalVz = moveDirZ * activeSpeed + m.knockVz;

        // X ve Z AABB Çarpışma + 1 Blokluk Engelde Otomatik Zıplama!
        let blockedHoriz = false;
        const nx = m.x + totalVx * dt;
        if (!boxCollidesWorld(nx, m.y, m.z, m.radius, m.height)) {
          m.x = nx;
        } else if (Math.abs(moveDirX) > 0.05) {
          blockedHoriz = true;
        }

        const nz = m.z + totalVz * dt;
        if (!boxCollidesWorld(m.x, m.y, nz, m.radius, m.height)) {
          m.z = nz;
        } else if (Math.abs(moveDirZ) > 0.05) {
          blockedHoriz = true;
        }

        // Önünde 1 blokluk engel varsa ve üstü açıksa zıplayıp aşsın!
        if (blockedHoriz && m.onGround) {
          const stepCheckX = m.x + moveDirX * 0.45;
          const stepCheckZ = m.z + moveDirZ * 0.45;
          if (!boxCollidesWorld(stepCheckX, m.y + 1.05, stepCheckZ, m.radius, m.height)) {
            m.vy = 7.9;
            m.onGround = false;
          } else if (m.type === "sheep") {
            m.yaw += Math.PI * 0.65;
          }
        }

        // Düzgün Yerçekimi (Havada asılı kalmayı tamamen önler)
        m.vy -= 23.0 * dt;
        const ny = m.y + m.vy * dt;
        if (!boxCollidesWorld(m.x, ny, m.z, m.radius, m.height)) {
          m.y = ny;
          m.onGround = false;
        } else {
          if (m.vy < 0) m.onGround = true;
          m.vy = 0;
        }

        // Yürüme Bacak Animasyonu
        const movingNow = Math.hypot(totalVx, totalVz) > 0.25;
        if (movingNow) m.walkPhase += dt * 8.5;
        else m.walkPhase *= 0.85;

        const swing = Math.sin(m.walkPhase) * 0.55;
        if (m.type === "zombie") {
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
      tryPlayerMeleeAttack,
      update(dt, player, isNight, diffCfg) {
        updateDroppedItems(dt, player);
        updateMobs(dt, player, isNight, diffCfg);
      },
      spawnInitialSheep(player) {
        for (let i = 0; i < 3; i++) spawnSheepNear(player);
      },
      clearAll,
      destroy
    };
  }

  window.BoyzxinVoxelEntities = {
    createEntityManager
  };
})();
