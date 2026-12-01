// hewan-pulau.js — Sistem Satwa Pulau Tropis Berartikulasi & AI Perilaku (Three.js r169)
// Mencakup 4 spesies realistis prosedural:
// 1. Kepiting Pantai (8 kaki bersendi jalan menyamping, capit bergerak, kabur saat didekati)
// 2. Penyu / Kura-Kura Darat (tempurung pola Voronoi, 4 tungkai berayun, kepala masuk saat kaget)
// 3. Burung Camar Tropis (sayap 2 ruas mengepak & melayang miring/banking di atas pulau)
// 4. Kupu-Kupu Tropis (sayap bermotif sayap kupu-kupu mengepak di sekitar padang rumput)

export function createIslandAnimals(THREE, scene, options = {}) {
  const {
    crabCount = 8,
    tortoiseCount = 4,
    seagullCount = 6,
    butterflyCount = 12,
    getTerrainHeight = () => 0,
    waterLevel = 0,
    islandRadius = 40,
    seed = 9001
  } = options;

  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };

  // --- Tekstur Prosedural Tempurung Penyu & Sayap Kupu-Kupu ---
  function createTortoiseShellTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#3b2e1e';
    ctx.fillRect(0, 0, size, size);

    const rows = 5, cols = 6;
    const cw = size / cols, ch = size / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = (c + (r % 2) * 0.5) * cw;
        const cy = (r + 0.5) * ch;
        const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, cw * 0.48);
        grad.addColorStop(0, '#c89b4b');
        grad.addColorStop(0.65, '#6e4e26');
        grad.addColorStop(1, '#261c11');
        ctx.fillStyle = grad;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2;
          const px = cx + Math.cos(ang) * cw * 0.46;
          const py = cy + Math.sin(ang) * ch * 0.46;
          k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createButterflyWingTexture(hueHex = '#2898ff') {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#14161a';
    ctx.beginPath();
    ctx.ellipse(size * 0.52, size * 0.36, size * 0.44, size * 0.3, -0.2, 0, Math.PI * 2);
    ctx.ellipse(size * 0.46, size * 0.72, size * 0.34, size * 0.24, 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hueHex;
    ctx.beginPath();
    ctx.ellipse(size * 0.50, size * 0.36, size * 0.35, size * 0.22, -0.2, 0, Math.PI * 2);
    ctx.ellipse(size * 0.45, size * 0.72, size * 0.26, size * 0.17, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Bintik putih di tepi sayap
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(size * 0.85, size * (0.2 + i * 0.11), 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const rootGroup = new THREE.Group();
  rootGroup.name = 'IslandAnimalsSystem';

  // =========================================================================
  // 1. KEPITING PANTAI (Beach Crab)
  // =========================================================================
  const crabShellMat = new THREE.MeshStandardMaterial({ color: 0xc94a28, roughness: 0.38, metalness: 0.08 });
  const crabLegMat = new THREE.MeshStandardMaterial({ color: 0xde6b35, roughness: 0.48 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.15 });

  function buildCrabMesh() {
    const root = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), crabShellMat);
    body.scale.set(1.25, 0.52, 0.95);
    body.position.y = 0.09;
    body.castShadow = true;
    root.add(body);

    // Tangkai mata
    for (const side of [-1, 1]) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.06, 6), crabLegMat);
      stalk.position.set(side * 0.06, 0.16, 0.13);
      stalk.rotation.x = 0.25;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeMat);
      eye.position.y = 0.035;
      stalk.add(eye);
      root.add(stalk);
    }

    // Sepasang capit depan
    const claws = [];
    for (const side of [-1, 1]) {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.18, 0.08, 0.12);
      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.035, 0.045), crabLegMat);
      forearm.position.set(side * 0.04, 0, 0.04);
      const pincer = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), crabShellMat);
      pincer.scale.set(1.3, 0.65, 0.75);
      pincer.position.set(side * 0.06, 0.01, 0.09);
      armPivot.add(forearm, pincer);
      root.add(armPivot);
      claws.push(armPivot);
    }

    // 8 kaki bersendi (4 kiri, 4 kanan)
    const legs = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const hip = new THREE.Group();
        hip.position.set(side * 0.18, 0.07, 0.04 - i * 0.052);
        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.13, 6), crabLegMat);
        upper.position.set(side * 0.055, 0.02, 0);
        upper.rotation.z = -side * 1.15;

        const knee = new THREE.Group();
        knee.position.set(side * 0.11, 0.04, 0);
        const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.005, 0.14, 6), crabLegMat);
        lower.position.set(side * 0.03, -0.065, 0);
        lower.rotation.z = side * 0.35;
        knee.add(lower);
        hip.add(upper, knee);
        root.add(hip);
        legs.push({ hip, knee, side, idx: i });
      }
    }

    return { root, claws, legs };
  }

  const crabs = [];
  for (let i = 0; i < crabCount; i++) {
    const rig = buildCrabMesh();
    const ang = rand() * Math.PI * 2;
    const rad = islandRadius * (0.82 + rand() * 0.14);
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    rig.root.position.set(x, getTerrainHeight(x, z), z);
    rootGroup.add(rig.root);
    crabs.push({
      rig,
      dir: rand() * Math.PI * 2,
      speed: 0.45 + rand() * 0.35,
      timer: rand() * 4,
      phase: rand() * 10
    });
  }

  // =========================================================================
  // 2. PENYU / KURA-KURA PULAU (Island Tortoise)
  // =========================================================================
  const shellTex = createTortoiseShellTexture();
  const shellMat = new THREE.MeshStandardMaterial({ map: shellTex, roughness: 0.52, metalness: 0.05 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x5d6b47, roughness: 0.78 });

  function buildTortoiseMesh() {
    const root = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), shellMat);
    shell.scale.set(0.95, 0.75, 1.22);
    shell.position.y = 0.11;
    shell.castShadow = true;
    root.add(shell);

    const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.25, 0.05, 14), skinMat);
    belly.scale.set(0.95, 1, 1.2);
    belly.position.y = 0.10;
    root.add(belly);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.14, 0.32);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.14, 10), skinMat);
    neck.rotation.x = Math.PI * 0.42;
    neck.position.z = 0.05;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), skinMat);
    head.scale.set(0.9, 0.85, 1.25);
    head.position.set(0, 0.02, 0.13);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), eyeMat);
      eye.position.set(side * 0.055, 0.04, 0.15);
      headPivot.add(eye);
    }
    headPivot.add(neck, head);
    root.add(headPivot);

    const flippers = [];
    const offsets = [
      { x: -0.22, z: 0.20, side: -1, front: true },
      { x: 0.22, z: 0.20, side: 1, front: true },
      { x: -0.20, z: -0.20, side: -1, front: false },
      { x: 0.20, z: -0.20, side: 1, front: false }
    ];
    offsets.forEach((o) => {
      const fp = new THREE.Group();
      fp.position.set(o.x, 0.10, o.z);
      const limb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.10), skinMat);
      limb.position.x = o.side * 0.07;
      limb.castShadow = true;
      fp.add(limb);
      root.add(fp);
      flippers.push({ pivot: fp, ...o });
    });

    return { root, headPivot, flippers };
  }

  const tortoises = [];
  for (let i = 0; i < tortoiseCount; i++) {
    const rig = buildTortoiseMesh();
    const ang = rand() * Math.PI * 2;
    const rad = 7 + rand() * (islandRadius * 0.55);
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    rig.root.position.set(x, getTerrainHeight(x, z), z);
    rootGroup.add(rig.root);
    tortoises.push({
      rig,
      dir: rand() * Math.PI * 2,
      speed: 0.22 + rand() * 0.12,
      hiding: 0,
      phase: rand() * 8,
      turnCd: 0, // jeda belok pas kejebak (anti muter di tempat, user 2026-12-02)
    });
  }

  // =========================================================================
  // 3. BURUNG CAMAR TROPIS (Tropical Seagull)
  // =========================================================================
  const gullWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f7f9, roughness: 0.55 });
  const gullGreyMat = new THREE.MeshStandardMaterial({ color: 0x6c7a89, roughness: 0.6 });
  const gullBeakMat = new THREE.MeshStandardMaterial({ color: 0xf39c12, roughness: 0.4 });

  function buildSeagullMesh() {
    const root = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), gullWhiteMat);
    body.scale.set(0.85, 0.85, 2.2);
    root.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), gullWhiteMat);
    head.position.set(0, 0.07, 0.27);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.11, 8), gullBeakMat);
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, 0.06, 0.38);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.015, 0.18), gullWhiteMat);
    tail.position.set(0, 0.02, -0.34);
    root.add(head, beak, tail);

    const wings = [];
    for (const side of [-1, 1]) {
      const innerPivot = new THREE.Group();
      innerPivot.position.set(side * 0.09, 0.04, 0.04);
      const innerWing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.018, 0.18), gullGreyMat);
      innerWing.position.x = side * 0.17;

      const outerPivot = new THREE.Group();
      outerPivot.position.set(side * 0.34, 0, 0);
      const outerWing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.014, 0.13), gullWhiteMat);
      outerWing.position.set(side * 0.16, 0, -0.02);
      outerPivot.add(outerWing);

      innerPivot.add(innerWing, outerPivot);
      root.add(innerPivot);
      wings.push({ innerPivot, outerPivot, side });
    }
    return { root, wings };
  }

  const seagulls = [];
  for (let i = 0; i < seagullCount; i++) {
    const rig = buildSeagullMesh();
    rootGroup.add(rig.root);
    seagulls.push({
      rig,
      orbitRadius: 12 + rand() * 24,
      orbitSpeed: (0.18 + rand() * 0.14) * (rand() > 0.5 ? 1 : -1),
      angle: rand() * Math.PI * 2,
      baseHeight: 6.5 + rand() * 5.5,
      phase: rand() * 12
    });
  }

  // =========================================================================
  // 4. KUPU-KUPU TROPIS (Tropical Butterflies)
  // =========================================================================
  const wingPalette = ['#2ea8ff', '#ff9f1c', '#f7d046', '#ff6b9d'];
  const butterflies = [];
  const bWingGeo = new THREE.PlaneGeometry(0.11, 0.12);

  for (let i = 0; i < butterflyCount; i++) {
    const tex = createButterflyWingTexture(wingPalette[i % wingPalette.length]);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      roughness: 0.5
    });

    const root = new THREE.Group();
    const leftWing = new THREE.Mesh(bWingGeo, mat);
    leftWing.position.x = -0.055;
    const rightWing = new THREE.Mesh(bWingGeo, mat);
    rightWing.scale.x = -1;
    rightWing.position.x = 0.055;
    root.add(leftWing, rightWing);

    const ang = rand() * Math.PI * 2;
    const rad = 4 + rand() * (islandRadius * 0.65);
    const hx = Math.cos(ang) * rad;
    const hz = Math.sin(ang) * rad;
    rootGroup.add(root);

    butterflies.push({
      root,
      leftWing,
      rightWing,
      homeX: hx,
      homeZ: hz,
      phase: rand() * 20
    });
  }

  scene.add(rootGroup);

  // =========================================================================
  // 5. LOOP UPDATE AI & ANIMASI PROSEDURAL
  // =========================================================================
  return {
    group: rootGroup,
    update(dt, elapsed, playerPosition = null) {
      const clampedDt = Math.min(dt, 0.05);

      // --- Update Kepiting ---
      for (const c of crabs) {
        c.timer -= clampedDt;
        const pos = c.rig.root.position;
        let flee = false;

        if (playerPosition && pos.distanceTo(playerPosition) < 3.2) {
          flee = true;
          c.dir = Math.atan2(pos.x - playerPosition.x, pos.z - playerPosition.z);
        } else if (c.timer <= 0) {
          c.dir += (rand() - 0.5) * 2.2;
          c.timer = 1.5 + rand() * 3.0;
        }

        const spd = flee ? c.speed * 2.4 : c.speed;
        // Kepiting berjalan menyamping (90 derajat dari arah hadap)
        const moveAng = c.dir + Math.PI * 0.5;
        const nx = pos.x + Math.sin(moveAng) * spd * clampedDt;
        const nz = pos.z + Math.cos(moveAng) * spd * clampedDt;
        const ny = getTerrainHeight(nx, nz);

        if (ny >= waterLevel - 0.05 && Math.hypot(nx, nz) < islandRadius + 1) {
          pos.set(nx, ny, nz);
        } else {
          c.dir += Math.PI * 0.75;
        }
        c.rig.root.rotation.y = c.dir;

        const cycle = elapsed * (flee ? 22 : 11) + c.phase;
        c.rig.legs.forEach((leg) => {
          const offset = leg.idx * 1.1 + (leg.side > 0 ? Math.PI : 0);
          leg.hip.rotation.y = Math.sin(cycle + offset) * 0.32;
          leg.knee.rotation.z = Math.cos(cycle + offset) * 0.25;
        });
        c.rig.claws.forEach((claw, idx) => {
          claw.rotation.y = Math.sin(elapsed * 3.2 + c.phase + idx) * 0.22;
        });
      }

      // --- Update Penyu / Kura-Kura ---
      for (const t of tortoises) {
        const pos = t.rig.root.position;
        const scared = playerPosition && pos.distanceTo(playerPosition) < 2.6;
        t.hiding = THREE.MathUtils.lerp(t.hiding, scared ? 1 : 0, clampedDt * 4.5);

        t.rig.headPivot.position.z = 0.32 - t.hiding * 0.14;
        t.rig.headPivot.position.y = 0.14 - t.hiding * 0.03;

        if (t.hiding < 0.35) {
          t.turnCd -= clampedDt;
          t.dir += Math.sin(elapsed * 0.4 + t.phase) * 0.25 * clampedDt;
          const nx = pos.x + Math.sin(t.dir) * t.speed * clampedDt;
          const nz = pos.z + Math.cos(t.dir) * t.speed * clampedDt;
          const ny = getTerrainHeight(nx, nz);
          if (ny > waterLevel + 0.35 && Math.hypot(nx, nz) < islandRadius - 2) {
            pos.set(nx, ny, nz);
          } else if (t.turnCd <= 0) {
            // Kejebak di batas pulau/air: belok SEKALI ke arah tengah pulau
            // (+ acak kecil), lalu jalan. Dulu belok 144° TIAP FRAME kalau
            // arah baru tetap tidak valid -> muter terus di tempat (user
            // 2026-12-02). Cooldown 0,7 dtk mencegah belok beruntun.
            t.dir = Math.atan2(-pos.x, -pos.z) + (rand() - 0.5) * 0.6;
            t.turnCd = 0.7;
          }
          t.rig.root.rotation.y = t.dir;

          const step = elapsed * 4.2 + t.phase;
          t.rig.flippers.forEach((f) => {
            const phaseShift = (f.front ? 0 : Math.PI) + (f.side > 0 ? Math.PI : 0);
            f.pivot.rotation.y = Math.sin(step + phaseShift) * 0.38;
          });
        }
      }

      // --- Update Burung Camar ---
      for (const g of seagulls) {
        g.angle += g.orbitSpeed * clampedDt;
        const x = Math.cos(g.angle) * g.orbitRadius;
        const z = Math.sin(g.angle) * g.orbitRadius;
        const y = g.baseHeight + Math.sin(elapsed * 1.1 + g.phase) * 1.1;

        const nextAng = g.angle + Math.sign(g.orbitSpeed) * 0.05;
        const tx = Math.cos(nextAng) * g.orbitRadius;
        const tz = Math.sin(nextAng) * g.orbitRadius;

        g.rig.root.position.set(x, y, z);
        g.rig.root.lookAt(tx, y, tz);
        g.rig.root.rotation.z = -Math.sign(g.orbitSpeed) * 0.26; // Banking miring saat berbelok

        // Bergantian antara mengepak (flap) dan melayang (glide)
        const glideMask = Math.sin(elapsed * 0.65 + g.phase) > 0.25 ? 0.15 : 1.0;
        const flap = Math.sin(elapsed * 7.8 + g.phase) * 0.55 * glideMask;
        g.rig.wings.forEach((w) => {
          w.innerPivot.rotation.z = w.side * flap;
          w.outerPivot.rotation.z = w.side * (flap * 0.65 - 0.12);
        });
      }

      // --- Update Kupu-Kupu ---
      for (const b of butterflies) {
        const t = elapsed + b.phase;
        const x = b.homeX + Math.sin(t * 0.85) * 1.6 + Math.cos(t * 1.9) * 0.45;
        const z = b.homeZ + Math.cos(t * 0.72) * 1.6 + Math.sin(t * 1.6) * 0.45;
        const groundY = getTerrainHeight(x, z);
        const y = Math.max(waterLevel + 0.6, groundY) + 0.65 + Math.sin(t * 3.4) * 0.22;

        b.root.position.set(x, y, z);
        b.root.rotation.y = Math.atan2(Math.cos(t * 0.85), -Math.sin(t * 0.72));

        const flutter = Math.sin(elapsed * 18 + b.phase) * 0.95;
        b.leftWing.rotation.y = flutter;
        b.rightWing.rotation.y = -flutter;
      }
    },
    dispose() {
      scene.remove(rootGroup);
      shellTex.dispose();
      shellMat.dispose();
      skinMat.dispose();
      crabShellMat.dispose();
      crabLegMat.dispose();
    }
  };
}
