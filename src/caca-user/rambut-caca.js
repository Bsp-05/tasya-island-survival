// ============================================================================
// RAMBUT CACA (KUNCIR DUA) — DIEKSTRAK DARI KODE USER 2026-11-30 21:29 WIB
// Hanya rambut: tekstur + ribbon + pita kuning + sistem kuncir dua 4 lapis.
// Sumber verbatim dari character-caca-studio.html (buildYellowHoodieCharacter).
// ============================================================================

function createChestnutHairTexture() {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');

      ctx.fillStyle = '#9b7456';
      ctx.fillRect(0, 0, 256, 256);

      for (let x = 0; x < 256; x += 2) {
        const n = Math.sin(x * 0.46) * 0.5 + Math.random() * 0.5;
        ctx.fillStyle = n > 0.55 ? 'rgba(196, 155, 118, 0.34)' : 'rgba(92, 63, 42, 0.25)';
        ctx.fillRect(x, 0, 1.5, 256);
      }

      const halo = ctx.createLinearGradient(0, 35, 0, 125);
      halo.addColorStop(0.0, 'rgba(232, 196, 158, 0.0)');
      halo.addColorStop(0.48, 'rgba(232, 196, 158, 0.38)');
      halo.addColorStop(1.0, 'rgba(232, 196, 158, 0.0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 35, 256, 90);

      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

function createLenticularHairRibbon(points, baseWidth, baseThickness, material, segs = 22, shade = 1.0) {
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

        outward.set(pt.x, 0.14, pt.z);
        if (outward.lengthSq() < 0.0001) outward.set(0, 0, 1);
        outward.normalize();

        sideVec.crossVectors(tangent, outward);
        if (sideVec.lengthSq() < 0.0001) sideVec.set(1, 0, 0);
        sideVec.normalize();
        normVec.crossVectors(sideVec, tangent).normalize();

        const widthEnv = Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.52);
        const taper = Math.pow(1 - t, 0.72);
        const halfW = baseWidth * 0.5 * (0.36 + 0.84 * widthEnv) * (0.06 + 0.94 * taper);
        const thick = baseThickness * (0.14 + 0.86 * (1 - t));

        const ao = (0.76 + 0.24 * Math.sin(t * Math.PI * 0.85)) * shade;
        col.setRGB(ao, ao * 0.98, ao * 0.95);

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

function createYellowRibbonBow(mat) {
      const bow = new THREE.Group();
      // Simpul tengah bulat
      const centerKnot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), mat);
      centerKnot.scale.set(1.15, 0.95, 0.85);
      bow.add(centerKnot);

      // Sayap pita kiri & kanan
      [-1, 1].forEach(side => {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.085, 8), mat);
        wing.rotation.z = side * (Math.PI / 2 - 0.18);
        wing.position.set(side * 0.046, 0.006, 0);
        wing.scale.set(1, 1, 0.42);
        bow.add(wing);

        // Ekor pita menggantung kecil
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.048, 0.008), mat);
        tail.position.set(side * 0.024, -0.028, -0.004);
        tail.rotation.z = side * -0.25;
        bow.add(tail);
      });
      return bow;
    }

function buildThickTwintailHair(headGroup) {
      const hairTex = createChestnutHairTexture();
      const outerMat = new THREE.MeshStandardMaterial({
        map: hairTex,
        vertexColors: true,
        roughness: 0.48,
        metalness: 0.04,
        side: THREE.DoubleSide
      });
      const innerMat = new THREE.MeshStandardMaterial({
        color: '#6e4e36',
        roughness: 0.65,
        side: THREE.DoubleSide
      });
      const ribbonMat = new THREE.MeshStandardMaterial({
        color: '#facc15',
        roughness: 0.42
      });

      const hairRoot = new THREE.Group();
      const animatedStrands = [];
      const twintailPivots = [];

      // LAPIS 1: Inner Skull Cap di bagian belakang & samping kepala (dahi bersih!)
      const capGeo = new THREE.SphereGeometry(
        0.438, 28, 22,
        Math.PI * 0.30, Math.PI * 1.40,
        0, Math.PI * 0.72
      );
      capGeo.scale(0.96, 1.03, 0.98);
      const cap = new THREE.Mesh(capGeo, innerMat);
      cap.position.set(0, 0.03, -0.022);
      hairRoot.add(cap);

      // LAPIS 1B: Crown Center Cover — tutup botak tengah atas (user 2026-11-30).
      // Cangkang mahkota warna rambut chestnut (di LUAR cap biar tidak z-fight) +
      // 12 helai mahkota menyebar dari titik tengah atas ke segala arah.
      // Pangkal helai di ATAS puncak cangkang (0.51 > 0.50) biar cangkang
      // tidak nyembul di tengah (pelajaran dari Nara). Helai depan berhenti
      // di dahi atas, muka TIDAK ketutup.
      const crownCapMat = new THREE.MeshStandardMaterial({
        color: '#9b7456',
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

      // Mahkota atas lembut + pusaran kecil di puncak
      [-1, 1].forEach(side => {
        hairRoot.add(createLenticularHairRibbon([
          [side * 0.008, 0.455, 0.04],
          [side * 0.17, 0.405, 0.01],
          [side * 0.33, 0.24, -0.03],
          [side * 0.41, 0.04, -0.05]
        ], 0.30, 0.055, outerMat, 16, 0.98));
      });

      // LAPIS 2: Poni Berbulu Lembut (10 helai berjarak alami di atas alis)
      const bangsSpec = [
        [-0.22, 0.11, 0.075],
        [-0.17, 0.135, 0.068],
        [-0.12, 0.115, 0.065],
        [-0.07, 0.14, 0.062],
        [-0.02, 0.125, 0.062],
        [0.03, 0.135, 0.062],
        [0.08, 0.115, 0.065],
        [0.13, 0.135, 0.068],
        [0.18, 0.11, 0.075],
        [0.23, 0.08, 0.070]
      ];
      bangsSpec.forEach(([bx, dropY, w], idx) => {
        const bang = createLenticularHairRibbon([
          [bx * 0.35, 0.445, 0.20],
          [bx * 0.85, 0.30, 0.388],
          [bx * 1.02, dropY + 0.055, 0.402],
          [bx * 1.06, dropY, 0.386]
        ], w, 0.022, outerMat, 16, 1.04);
        hairRoot.add(bang);
        animatedStrands.push({ mesh: bang, phase: idx * 0.65, amp: 0.011 });
      });

      // LAPIS 3: Cheek Locks & Nape Wisps (bingkai pipi + 2 helai tengkuk kecil)
      [-1, 1].forEach(side => {
        const cheek = createLenticularHairRibbon([
          [side * 0.22, 0.36, 0.20],
          [side * 0.34, 0.16, 0.29],
          [side * 0.36, -0.05, 0.23],
          [side * 0.32, -0.17, 0.17]
        ], 0.088, 0.022, outerMat, 16, 1.02);
        hairRoot.add(cheek);
        animatedStrands.push({ mesh: cheek, phase: side * 1.1, amp: 0.015 });

        // Nape wisp kecil melengkung di belakang telinga/tengkuk
        const nape = createLenticularHairRibbon([
          [side * 0.19, 0.02, -0.25],
          [side * 0.25, -0.14, -0.28],
          [side * 0.22, -0.27, -0.22]
        ], 0.055, 0.016, outerMat, 14, 0.85);
        hairRoot.add(nape);
        animatedStrands.push({ mesh: nape, phase: side * 1.9, amp: 0.020 });
      });

      // LAPIS 4: KUNCIR DUA TEBAL MENGEMBANG (FLUFFY FLARED TWINTAILS) + PITA KUNING
      [-1, 1].forEach(side => {
        const anchorX = side * 0.37;
        const anchorY = 0.21;
        const anchorZ = -0.04;

        // Tarikan rambut menuju ikatan pita
        hairRoot.add(createLenticularHairRibbon([
          [side * 0.14, 0.41, -0.02],
          [side * 0.28, 0.31, -0.03],
          [anchorX, anchorY, anchorZ]
        ], 0.16, 0.036, outerMat, 12, 0.96));

        const tailPivot = new THREE.Group();
        tailPivot.position.set(anchorX, anchorY, anchorZ);
        // Sedikit mengarah ke samping & sedikit ke belakang
        tailPivot.rotation.z = side * -0.58;
        tailPivot.rotation.x = 0.12;

        // Pita kuning cerah di pangkal kuncir
        const bow = createYellowRibbonBow(ribbonMat);
        bow.position.set(0, 0, 0.045);
        bow.rotation.y = side * 0.35;
        tailPivot.add(bow);

        // Inti bulu kuncir (mengembang seperti puff/bunga tebal)
        const puffCore = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), innerMat);
        puffCore.scale.set(1.15, 1.35, 0.95);
        puffCore.position.set(0, -0.14, -0.01);
        tailPivot.add(puffCore);

        // 13 helai pita lentikular mengembang radial membentuk kuncir dua tebal!
        const petals = 13;
        for (let p = 0; p < petals; p++) {
          const frac = p / (petals - 1); // 0 .. 1
          const theta = (frac - 0.5) * Math.PI * 1.45; // Kipas melebar kiri-kanan-bawah
          const spreadX = Math.sin(theta) * 0.23;
          const spreadZ = Math.cos(theta) * 0.14 - 0.04;
          const lengthY = -0.26 - (1 - Math.abs(frac - 0.5) * 1.6) * 0.08;
          const midOutX = Math.sin(theta) * 0.16;

          const strand = createLenticularHairRibbon([
            [0, 0, 0],
            [midOutX * 0.65, -0.11, spreadZ * 0.65],
            [midOutX, -0.20, spreadZ * 0.9],
            [spreadX, lengthY, spreadZ]
          ], 0.115, 0.032, outerMat, 18, p % 2 === 0 ? 1.0 : 0.86);
          tailPivot.add(strand);
        }

        hairRoot.add(tailPivot);
        twintailPivots.push({ pivot: tailPivot, side, baseRotZ: tailPivot.rotation.z });
      });

      headGroup.add(hairRoot);
      return { animatedStrands, twintailPivots };
    }
