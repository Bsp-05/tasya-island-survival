    // =========================================================================
    // 1. PROCEDURAL TEXTURES (MATA BIRU SAFIR & SERAT RAMBUT BIRU NAVY)
    // =========================================================================
    function createBlueAnimeEyeTexture() {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 256, 256);
      const lidShade = ctx.createLinearGradient(0, 0, 0, 122);
      lidShade.addColorStop(0, '#cbd5e1');
      lidShade.addColorStop(1, '#ffffff');
      ctx.fillStyle = lidShade;
      ctx.fillRect(0, 0, 256, 122);

      const cx = 128, cy = 136, rx = 74, ry = 88;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.clip();

      // Gradasi biru safir persis ilustrasi referensi
      const iris = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
      iris.addColorStop(0.0, '#0f1f42');
      iris.addColorStop(0.32, '#1f498f');
      iris.addColorStop(0.75, '#5994e6');
      iris.addColorStop(1.0, '#cce4ff');
      ctx.fillStyle = iris;
      ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);

      // Pupil gelap tengah
      ctx.fillStyle = '#0c1730';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 3, 27, 35, 0, 0, Math.PI * 2);
      ctx.fill();

      // Catchlights putih cerah
      ctx.fillStyle = 'rgba(255,255,255,0.96)';
      ctx.beginPath();
      ctx.ellipse(cx - 25, cy - 28, 18, 22, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 26, cy + 25, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = '#132347';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

    function createNavyHairTexture() {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');

      ctx.fillStyle = '#203252';
      ctx.fillRect(0, 0, 256, 256);

      for (let x = 0; x < 256; x += 2) {
        const n = Math.sin(x * 0.42) * 0.5 + Math.random() * 0.5;
        ctx.fillStyle = n > 0.55 ? 'rgba(67, 101, 156, 0.32)' : 'rgba(15, 24, 43, 0.28)';
        ctx.fillRect(x, 0, 1.5, 256);
      }

      // Kilau halo anime lembut di bagian atas rambut
      const halo = ctx.createLinearGradient(0, 38, 0, 128);
      halo.addColorStop(0.0, 'rgba(115, 158, 224, 0.0)');
      halo.addColorStop(0.48, 'rgba(115, 158, 224, 0.36)');
      halo.addColorStop(1.0, 'rgba(115, 158, 224, 0.0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 38, 256, 90);

      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

    // =========================================================================
    // 2. PITA RAMBUT LENTIKULAR TEBAL (MENGEMBANG DI BAHU, LENGKUNG KE DALAM)
    // =========================================================================
    function createLenticularHairRibbon(points, baseWidth, baseThickness, material, segs = 26, shade = 1.0) {
      const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2])));
      const radialPts = 7;
      const positions = [];
      const uvs = [];
      const colors = [];
      const indices = [];

      const pt = new THREE.Vector3();
      const tangent = new THREE.Vector3();
      const outward = new THREE.Vector3();
      const sideVec = new THREE.Vector3();
      const normVec = new THREE.Vector3();
      const vPos = new THREE.Vector3();
      const col = new THREE.Color();

      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        curve.getPointAt(t, pt);
        curve.getTangentAt(t, tangent).normalize();

        outward.set(pt.x, 0.16, pt.z);
        if (outward.lengthSq() < 0.0001) outward.set(0, 0, 1);
        outward.normalize();

        sideVec.crossVectors(tangent, outward);
        if (sideVec.lengthSq() < 0.0001) sideVec.set(1, 0, 0);
        sideVec.normalize();
        normVec.crossVectors(sideVec, tangent).normalize();

        const widthEnv = Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.52);
        const taper = Math.pow(1 - t, 0.68);
        const halfW = baseWidth * 0.5 * (0.38 + 0.82 * widthEnv) * (0.05 + 0.95 * taper);
        const thick = baseThickness * (0.14 + 0.86 * (1 - t));

        const ao = (0.74 + 0.26 * Math.sin(t * Math.PI * 0.85)) * shade;
        col.setRGB(ao * 0.96, ao * 0.98, ao);

        for (let j = 0; j < radialPts; j++) {
          const u = (j / (radialPts - 1)) * 2 - 1;
          const arch = 1 - u * u;
          const cup = -u * u * halfW * 0.22;

          vPos.copy(pt)
            .addScaledVector(sideVec, u * halfW)
            .addScaledVector(normVec, arch * thick + cup);

          positions.push(vPos.x, vPos.y, vPos.z);
          uvs.push(j / (radialPts - 1), 1 - t);
          colors.push(col.r, col.g, col.b);
        }
      }

      for (let i = 0; i < segs; i++) {
        for (let j = 0; j < radialPts - 1; j++) {
          const a = i * radialPts + j;
          const b = a + 1;
          const c = (i + 1) * radialPts + j;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();

      const mesh = new THREE.Mesh(geo, material);
      mesh.castShadow = true;
      return mesh;
    }

    // =========================================================================
    // 3. RAMBUT PANJANG BIRU NAVY TEBAL 4 LAPIS + HELAI DADA IKONIK
    // =========================================================================
    function buildThickBlueHair(headGroup) {
      const hairTex = createNavyHairTexture();
      const outerMat = new THREE.MeshStandardMaterial({
        map: hairTex,
        vertexColors: true,
        roughness: 0.44,
        metalness: 0.06,
        side: THREE.DoubleSide
      });
      const innerMat = new THREE.MeshStandardMaterial({
        color: '#131f36',
        roughness: 0.65,
        side: THREE.DoubleSide
      });

      const hairRoot = new THREE.Group();
      const animatedStrands = [];

      // LAPIS 1: Inner Skull Shell (khusus belakang & samping kepala — dahi bersih!)
      const shellGeo = new THREE.SphereGeometry(
        0.442, 28, 22,
        Math.PI * 0.30, Math.PI * 1.40,
        0, Math.PI * 0.72
      );
      shellGeo.scale(0.96, 1.04, 0.98);
      const shell = new THREE.Mesh(shellGeo, innerMat);
      shell.position.set(0, 0.035, -0.022);
      hairRoot.add(shell);

      // LAPIS 1B: Crown Center Cover — tutup botak tengah atas (user 2026-11-30).
      // Cangkang mahkota warna rambut navy (di LUAR shell biar tidak z-fight) +
      // 12 helai mahkota menyebar dari titik tengah atas ke segala arah.
      // Helai depan berhenti di dahi atas, muka TIDAK ketutup.
      const crownCapMat = new THREE.MeshStandardMaterial({
        color: '#203252',
        roughness: 0.55,
        metalness: 0.02,
        side: THREE.DoubleSide
      });
      const crownCapGeo = new THREE.SphereGeometry(0.475, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.30);
      crownCapGeo.scale(0.92, 1.02, 0.94);
      const crownCap = new THREE.Mesh(crownCapGeo, crownCapMat);
      crownCap.position.set(0, 0.015, -0.01);
      crownCap.castShadow = false;
      crownCap.receiveShadow = false;
      hairRoot.add(crownCap);

      // 12 helai mahkota menyebar (panjang selang-seling biar natural)
      const crownCount = 12;
      for (let k = 0; k < crownCount; k++) {
        const a = (k / crownCount) * Math.PI * 2;
        const sinA = Math.sin(a);
        const cosA = Math.cos(a);
        const endR = (k % 2 === 0) ? 0.36 : 0.32;
        const endY = (k % 2 === 0) ? 0.30 : 0.34;
        hairRoot.add(createLenticularHairRibbon([
          [0, 0.51, 0],
          [sinA * 0.16, 0.48, cosA * 0.16],
          [sinA * 0.28, 0.405, cosA * 0.28],
          [sinA * endR, endY, cosA * endR]
        ], 0.21, 0.044, outerMat, 16, 0.85));
      }

      // Mahkota atas lembut
      [-1, 1].forEach(side => {
        hairRoot.add(createLenticularHairRibbon([
          [side * 0.008, 0.468, 0.05],
          [side * 0.16, 0.425, 0.01],
          [side * 0.34, 0.24, -0.05],
          [side * 0.44, -0.10, -0.07],
          [side * 0.46, -0.52, -0.06]
        ], 0.34, 0.062, outerMat, 18, 0.97));
      });

      // LAPIS 2: Inner Shadow Volume (14 helai panjang hingga siku)
      const innerCount = 14;
      for (let i = 0; i < innerCount; i++) {
        const t = i / (innerCount - 1);
        const angle = THREE.MathUtils.lerp(-Math.PI * 0.72, Math.PI * 0.72, t);
        const sinA = Math.sin(angle);
        const cosA = -Math.cos(angle);

        hairRoot.add(createLenticularHairRibbon([
          [sinA * 0.16, 0.43, cosA * 0.16 - 0.02],
          [sinA * 0.42, 0.15, cosA * 0.41 - 0.03],
          [sinA * 0.49, -0.22, cosA * 0.45 - 0.05],
          [sinA * 0.51, -0.52, cosA * 0.46 - 0.06],
          [sinA * 0.43, -0.74, cosA * 0.40 - 0.05] // Ujung melengkung lembut ke dalam
        ], 0.21, 0.044, outerMat, 22, 0.74));
      }

      // LAPIS 3: Main Outer Voluminous Layer (18 helai lebar mengembang di bahu & melengkung di ujung)
      const outerCount = 18;
      for (let i = 0; i < outerCount; i++) {
        const t = i / (outerCount - 1);
        const angle = THREE.MathUtils.lerp(-Math.PI * 0.76, Math.PI * 0.76, t);
        const sinA = Math.sin(angle);
        const cosA = -Math.cos(angle);
        const lenOffset = Math.sin(i * 1.9) * 0.025;

        const strand = createLenticularHairRibbon([
          [sinA * 0.12, 0.468, cosA * 0.12 - 0.015],
          [sinA * 0.44, 0.20, cosA * 0.43 - 0.02],
          [sinA * 0.54, -0.18, cosA * 0.49 - 0.05], // Mengembang lembut di samping bahu
          [sinA * 0.56, -0.48, cosA * 0.50 - 0.06], // Bagian paling lebar sejajar lengan atas
          [sinA * 0.45, -0.76 + lenOffset, cosA * 0.42 - 0.04] // Ujung meruncing melengkung ke dalam!
        ], 0.22, 0.050, outerMat, 26, 1.0);

        hairRoot.add(strand);
        animatedStrands.push({ mesh: strand, phase: i * 0.5, amp: 0.020 });
      }

      // LAPIS 4A: Poni Berlapis Lembut (9 helaian alami di atas/menyentuh alis, bukan mangkok kaku!)
      const bangConfigs = [
        [-0.22, 0.11, 0.085],
        [-0.16, 0.13, 0.078],
        [-0.10, 0.12, 0.072],
        [-0.04, 0.135, 0.068],
        [0.015, 0.125, 0.068],
        [0.07, 0.14, 0.072],
        [0.13, 0.12, 0.078],
        [0.19, 0.11, 0.085]
      ];
      bangConfigs.forEach(([bx, dropY, w], idx) => {
        const bang = createLenticularHairRibbon([
          [bx * 0.35, 0.455, 0.21],
          [bx * 0.85, 0.31, 0.395],
          [bx * 1.02, dropY + 0.06, 0.408],
          [bx * 1.06, dropY, 0.392]
        ], w, 0.022, outerMat, 16, 1.04);
        hairRoot.add(bang);
        animatedStrands.push({ mesh: bang, phase: idx * 0.7, amp: 0.010 });
      });

      // LAPIS 4B: Helai Samping Pelipis & Signature Long Chest Lock di Dada Kiri (+X)
      // Sisi kanan karakter (-X): helai pelipis pendek membingkai pipi
      const rightTemple = createLenticularHairRibbon([
        [-0.18, 0.38, 0.22],
        [-0.29, 0.16, 0.33],
        [-0.32, -0.08, 0.28],
        [-0.28, -0.26, 0.21]
      ], 0.105, 0.026, outerMat, 18, 1.02);
      hairRoot.add(rightTemple);
      animatedStrands.push({ mesh: rightTemple, phase: 1.1, amp: 0.016 });

      // Sisi kiri karakter (+X, kanan gambar): SIGNATURE LONG CHEST LOCK jatuh lembut di atas dada hoodie!
      const chestLock = createLenticularHairRibbon([
        [0.17, 0.39, 0.21],
        [0.26, 0.12, 0.33],
        [0.24, -0.18, 0.28], // Melewati depan tulang selangka / kerah hoodie
        [0.19, -0.44, 0.24], // Jatuh lembut di depan dada kiri
        [0.16, -0.57, 0.22]  // Ujung runcing melengkung halus ke dalam
      ], 0.115, 0.028, outerMat, 24, 1.04);
      hairRoot.add(chestLock);
      animatedStrands.push({ mesh: chestLock, phase: 1.8, amp: 0.024 });

      // LAPIS 4C: Outer Flyaway Wisps (helai melayang tipis di sisi luar untuk siluet anime)
      [-1, 1].forEach(side => {
        const wisp = createLenticularHairRibbon([
          [side * 0.30, 0.32, 0.05],
          [side * 0.56, -0.05, -0.02],
          [side * 0.61, -0.42, -0.05],
          [side * 0.51, -0.70, -0.04]
        ], 0.048, 0.015, outerMat, 20, 0.96);
        hairRoot.add(wisp);
        animatedStrands.push({ mesh: wisp, phase: side * 2.4, amp: 0.032 });
      });

      headGroup.add(hairRoot);
      return animatedStrands;
    }

    // =========================================================================
    // 4. KEPALA QUAD-SPHERE + HOODIE BIRU LANGIT LANDAI + JEANS DENIM
    // =========================================================================
    function createQuadSphereHead() {
      const geo = new THREE.BoxGeometry(1, 1, 1, 24, 24, 24);
      const pos = geo.attributes.position;
      const v = new THREE.Vector3();

      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).normalize();
        let x = v.x * 0.40;
        let y = v.y * 0.445;
        let z = v.z * 0.41;

        if (v.y < 0) {
          const down = Math.abs(v.y);
          x *= (1 - 0.24 * Math.pow(down, 1.45));
          z *= (1 - 0.18 * Math.pow(down, 1.6));
          if (v.z > 0.15 && down > 0.08 && down < 0.68) {
            const cheek = Math.sin(((down - 0.08) / 0.60) * Math.PI) * Math.pow(v.z, 1.4);
            x += Math.sign(v.x) * cheek * 0.030;
            z += cheek * 0.020;
          }
        }
        if (v.z > 0.72 && Math.abs(v.x) < 0.20 && v.y > -0.32 && v.y < 0.02) {
          const nx = 1 - Math.abs(v.x) / 0.20;
          const ny = 1 - Math.abs(v.y + 0.15) / 0.17;
          if (nx > 0 && ny > 0) z += Math.pow(nx * ny, 1.5) * 0.040;
        }
        pos.setXYZ(i, x, y, z);
      }
      geo.computeVertexNormals();
      return geo;
    }

    function buildBlueHoodieCharacter() {
      const root = new THREE.Group();
      root.name = 'Char_Biru';

      const skinMat = new THREE.MeshStandardMaterial({ color: '#ffe4d4', roughness: 0.62 });
      const hoodieMat = new THREE.MeshStandardMaterial({ color: '#8fbce3', roughness: 0.76 });
      const hoodieShadeMat = new THREE.MeshStandardMaterial({ color: '#79a8d4', roughness: 0.80 });
      const jeansMat = new THREE.MeshStandardMaterial({ color: '#2f4c73', roughness: 0.82 });
      const shoeMat = new THREE.MeshStandardMaterial({ color: '#f4f6fa', roughness: 0.45 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: '#4c7cc2', roughness: 0.5 });

      // --- CELANA JEANS DENIM & SNEAKERS PUTIH-BIRU ---
      const leftLeg = new THREE.Group();
      const rightLeg = new THREE.Group();
      leftLeg.position.set(-0.105, 0.82, 0);
      rightLeg.position.set(0.105, 0.82, 0);

      [-1, 1].forEach(side => {
        const piv = side === -1 ? leftLeg : rightLeg;

        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.42, 16), jeansMat);
        thigh.position.y = -0.21; thigh.castShadow = true;

        const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.070, 0.056, 0.35, 16), jeansMat);
        calf.position.y = -0.56; calf.castShadow = true;

        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.032, 16), jeansMat);
        cuff.position.y = -0.73;

        // Sneakers putih dengan garis biru samping
        const shoe = new THREE.Group();
        shoe.position.set(0, -0.78, 0.034);
        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.032, 0.215), shoeMat);
        sole.position.y = -0.015;
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), shoeMat);
        body.scale.set(0.96, 0.74, 1.68);
        body.position.set(0, 0.010, 0.018);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.016, 0.075), stripeMat);
        stripe.position.set(0, 0.012, 0.015);
        shoe.add(sole, body, stripe);

        piv.add(thigh, calf, cuff, shoe);
        root.add(piv);
      });

      // --- TORSO HOODIE BIRU LANGIT (TANPA BAHU BALON) ---
      const torsoGroup = new THREE.Group();
      torsoGroup.position.y = 0.82;

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.064, 0.14, 14), skinMat);
      neck.position.y = 0.55;
      torsoGroup.add(neck);

      // Badan hoodie santai & lembut
      const hoodiePts = [
        new THREE.Vector2(0.00, 0.00),
        new THREE.Vector2(0.212, 0.00),
        new THREE.Vector2(0.205, 0.25),
        new THREE.Vector2(0.212, 0.45),
        new THREE.Vector2(0.095, 0.51),
        new THREE.Vector2(0.00, 0.51)
      ];
      const hoodieGeo = new THREE.LatheGeometry(hoodiePts, 28);
      hoodieGeo.scale(1.05, 1, 0.78);
      const hoodieMesh = new THREE.Mesh(hoodieGeo, hoodieMat);
      hoodieMesh.castShadow = true;
      torsoGroup.add(hoodieMesh);

      // Ribbed waistband bawah hoodie (menutup pinggang celana dengan rapi)
      const waistBand = new THREE.Mesh(new THREE.CylinderGeometry(0.214, 0.210, 0.055, 24), hoodieShadeMat);
      waistBand.scale.set(1.05, 1, 0.78);
      waistBand.position.y = 0.015;
      torsoGroup.add(waistBand);

      // Pinggul celana jeans di bawah hoodie
      const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.192, 0.196, 0.12, 20), jeansMat);
      pelvis.scale.set(1.03, 1, 0.78);
      pelvis.position.y = -0.05;
      torsoGroup.add(pelvis);

      // Tudung hood lembut di kerah leher (tidak menggelembung berlebihan)
      const hoodCollar = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.036, 12, 24), hoodieMat);
      hoodCollar.scale.set(1.12, 1.0, 0.95);
      hoodCollar.position.set(0, 0.495, -0.015);
      hoodCollar.rotation.x = 1.25;
      torsoGroup.add(hoodCollar);

      // Tudung belakang turun natural di punggung atas
      const backHood = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hoodieShadeMat);
      backHood.scale.set(1.1, 0.85, 0.65);
      backHood.position.set(0, 0.44, -0.145);
      backHood.rotation.x = -0.4;
      torsoGroup.add(backHood);

      // Tali hoodie ganda di dada
      [-1, 1].forEach(side => {
        const string = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.145, 8), hoodieShadeMat);
        string.position.set(side * 0.042, 0.395, 0.168);
        torsoGroup.add(string);
      });

      // Kantong kanguru trapesium tipis menempel rata di perut
      const pocketShape = new THREE.Shape();
      pocketShape.moveTo(-0.115, 0);
      pocketShape.lineTo(0.115, 0);
      pocketShape.lineTo(0.082, 0.135);
      pocketShape.lineTo(-0.082, 0.135);
      pocketShape.closePath();
      const pocketGeo = new THREE.ExtrudeGeometry(pocketShape, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004 });
      const pocket = new THREE.Mesh(pocketGeo, hoodieShadeMat);
      pocket.position.set(0, 0.055, 0.158);
      pocket.rotation.x = -0.04;
      torsoGroup.add(pocket);

      // --- LENGAN HOODIE LANDAI (ZERO BALLOON SHOULDERS!) ---
      const leftArm = new THREE.Group();
      const rightArm = new THREE.Group();
      leftArm.position.set(-0.215, 0.445, 0);
      rightArm.position.set(0.215, 0.445, 0);

      [-1, 1].forEach(side => {
        const piv = side === -1 ? leftArm : rightArm;
        // Sambungan bahu halus seukuran lengan (radius 0.062)
        const shoulderJoint = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 12), hoodieMat);
        const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.058, 0.23, 14), hoodieMat);
        upperArm.position.y = -0.115; upperArm.castShadow = true;
        const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.052, 0.22, 14), hoodieMat);
        foreArm.position.y = -0.33; foreArm.castShadow = true;
        const wristCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.048, 0.045, 14), hoodieShadeMat);
        wristCuff.position.y = -0.44;
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), skinMat);
        hand.scale.set(0.80, 1.25, 0.60);
        hand.position.y = -0.485;

        piv.add(shoulderJoint, upperArm, foreArm, wristCuff, hand);
        piv.rotation.z = side * -0.08;
        torsoGroup.add(piv);
      });

      // --- KEPALA, MATA BIRU SAFIR & RAMBUT PANJANG TEBAL ---
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.80, 0.01);

      const headMesh = new THREE.Mesh(createQuadSphereHead(), skinMat);
      headMesh.castShadow = true;
      headGroup.add(headMesh);

      const eyeTex = createBlueAnimeEyeTexture();
      const eyeMat = new THREE.MeshBasicMaterial({ map: eyeTex });
      const lashMat = new THREE.MeshBasicMaterial({ color: '#13203b' });
      const browMat = new THREE.MeshBasicMaterial({ color: '#203252' });
      const eyes = [];

      [-1, 1].forEach(side => {
        const eyeHolder = new THREE.Group();
        eyeHolder.position.set(side * 0.148, 0.008, 0.365);
        eyeHolder.rotation.y = side * 0.22;

        const irisGeo = new THREE.SphereGeometry(0.068, 16, 16, 0, Math.PI, 0, Math.PI);
        irisGeo.scale(0.92, 1.08, 0.24);
        eyeHolder.add(new THREE.Mesh(irisGeo, eyeMat));

        const lash = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.0055, 6, 16, Math.PI * 0.72), lashMat);
        lash.rotation.z = Math.PI * 0.14;
        lash.position.set(0, -0.004, 0.014);
        eyeHolder.add(lash);

        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.007, 0.008), browMat);
        brow.position.set(0, 0.088, 0.016);
        brow.rotation.z = side * -0.04;
        eyeHolder.add(brow);

        headGroup.add(eyeHolder);
        eyes.push(eyeHolder);
      });

      // Senyum lembut
      const smile = new THREE.Mesh(
        new THREE.TorusGeometry(0.031, 0.0038, 6, 14, Math.PI * 0.75),
        new THREE.MeshBasicMaterial({ color: '#b85d6f' })
      );
      smile.rotation.z = Math.PI * 1.125;
      smile.position.set(0, -0.148, 0.352);
      headGroup.add(smile);

      const hairStrands = buildThickBlueHair(headGroup);

      torsoGroup.add(headGroup);
      root.add(torsoGroup);

      root.userData = { leftLeg, rightLeg, leftArm, rightArm, torsoGroup, headGroup, eyes, hairStrands, walkPhase: 0, blinkTimer: 2.3 };
      return root;
    }


// DEV ONLY — diekstrak dari character-nara-studio.html (file user TIDAK diubah).
window.buildBlueHoodieCharacter = buildBlueHoodieCharacter;
window.buildThickBlueHair = buildThickBlueHair;
