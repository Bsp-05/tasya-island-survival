// ============================================================================
// TASYA 3D — STANDALONE CHARACTER & 4-LAYER HAIR MODULE (ZERO EXTERNAL URLs)
// Cara pakai:
//   const tasya = buildTasyaCharacter({ hairVolume: 1.05, shoulderLength: 1.0 });
//   scene.add(tasya);
//   // Di dalam loop animasi:
//   updateTasyaAnimation(tasya, dt, { activeAnim: "idle", expression: "senyum", windStrength: 0.85 });
// ============================================================================

function createTasyaEyeTexture() {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');

      // Sklera putih dengan bayangan lembut kelopak atas
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 256, 256);
      const topShade = ctx.createLinearGradient(0, 0, 0, 118);
      topShade.addColorStop(0.0, '#cbd5e1');
      topShade.addColorStop(0.6, '#eef2f7');
      topShade.addColorStop(1.0, '#ffffff');
      ctx.fillStyle = topShade;
      ctx.fillRect(0, 0, 256, 118);

      const cx = 128;
      const cy = 136;
      const rx = 72;
      const ry = 85;

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.clip();

      // Gradasi iris violet-amethyst (#4b2e83 -> #8f68c9 -> #d6c2fa)
      const irisGrad = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
      irisGrad.addColorStop(0.00, '#2a1852');
      irisGrad.addColorStop(0.24, '#4b2e83');
      irisGrad.addColorStop(0.60, '#8f68c9');
      irisGrad.addColorStop(0.84, '#b89be8');
      irisGrad.addColorStop(1.00, '#d6c2fa');
      ctx.fillStyle = irisGrad;
      ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);

      // Serat iris radial halus
      ctx.strokeStyle = 'rgba(243, 232, 255, 0.22)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 42; i++) {
        const a = (i / 42) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 24);
        ctx.lineTo(cx + Math.cos(a) * 68, cy + Math.sin(a) * 80);
        ctx.stroke();
      }

      // Cahaya sabit lavender di bawah iris
      const bottomGlow = ctx.createRadialGradient(cx, cy + 36, 4, cx, cy + 36, 52);
      bottomGlow.addColorStop(0.0, 'rgba(237, 224, 255, 0.92)');
      bottomGlow.addColorStop(1.0, 'rgba(237, 224, 255, 0.0)');
      ctx.fillStyle = bottomGlow;
      ctx.beginPath();
      ctx.arc(cx, cy + 36, 52, 0, Math.PI * 2);
      ctx.fill();

      // Pupil ungu gelap
      ctx.fillStyle = '#1b0f36';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 3, 23, 30, 0, 0, Math.PI * 2);
      ctx.fill();

      // Catchlight putih tajam
      ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
      ctx.beginPath();
      ctx.ellipse(cx - 24, cy - 26, 15, 19, -0.22, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx + 24, cy + 22, 7.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Garis tepi iris
      ctx.strokeStyle = '#2d1a54';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

function createTasyaHairTexture() {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');

      // Warna dasar cokelat tua (#382927) dengan bayangan (#221817) & highlight (#5a423e)
      const baseGrad = ctx.createLinearGradient(0, 0, 0, 256);
      baseGrad.addColorStop(0.00, '#221817');
      baseGrad.addColorStop(0.20, '#382927');
      baseGrad.addColorStop(0.80, '#382927');
      baseGrad.addColorStop(1.00, '#221817');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, 256, 256);

      // Serat rambut longitudinal halus
      for (let i = 0; i < 720; i++) {
        const x = Math.random() * 256;
        const isSheen = Math.random() < 0.48;
        ctx.fillStyle = isSheen ? 'rgba(90, 66, 62, 0.28)' : 'rgba(34, 24, 23, 0.26)';
        ctx.fillRect(x, 0, 1.2 + Math.random() * 0.8, 256);
      }

      // Anime halo highlight lembut
      const haloGrad = ctx.createLinearGradient(0, 52, 0, 118);
      haloGrad.addColorStop(0.0, 'rgba(90, 66, 62, 0.0)');
      haloGrad.addColorStop(0.5, 'rgba(116, 86, 80, 0.36)');
      haloGrad.addColorStop(1.0, 'rgba(90, 66, 62, 0.0)');
      ctx.fillStyle = haloGrad;
      ctx.fillRect(0, 52, 256, 66);

      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

function createSoftBlushTexture() {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 64;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(64, 32, 4, 64, 32, 54);
      g.addColorStop(0.0, 'rgba(238, 128, 146, 0.46)');
      g.addColorStop(0.6, 'rgba(238, 128, 146, 0.16)');
      g.addColorStop(1.0, 'rgba(238, 128, 146, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 64);
      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

function createQuadSphereHeadGeometry() {
      const geo = new THREE.BoxGeometry(1, 1, 1, 26, 26, 26);
      const pos = geo.attributes.position;
      const v = new THREE.Vector3();

      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).normalize();

        let x = v.x * 0.405;
        let y = v.y * 0.452;
        let z = v.z * 0.410;

        // Dagu V-tapered halus & pipi anime lembut
        if (v.y < 0) {
          const down = Math.abs(v.y);
          x *= (1.0 - 0.24 * Math.pow(down, 1.44));
          z *= (1.0 - 0.18 * Math.pow(down, 1.56));

          if (v.z > 0.12 && down > 0.08 && down < 0.66) {
            const cheek = Math.sin(((down - 0.08) / 0.58) * Math.PI) * Math.pow(v.z, 1.38);
            x += Math.sign(v.x) * cheek * 0.032;
            z += cheek * 0.022;
          }
        }

        // Batang hidung mungil halus
        if (v.z > 0.74 && Math.abs(v.x) < 0.18 && v.y > -0.30 && v.y < 0.02) {
          const nx = 1.0 - Math.abs(v.x) / 0.18;
          const ny = 1.0 - Math.abs(v.y + 0.14) / 0.16;
          if (nx > 0 && ny > 0) {
            z += Math.pow(nx * ny, 1.6) * 0.036;
          }
        }

        pos.setXYZ(i, x, y, z);
      }

      geo.computeVertexNormals();
      return geo;
    }

function createLenticularHairRibbon(points, baseWidth, baseThickness, material, segs, shadeFactor) {
      const totalSegs = segs || 24;
      const aoFactor = shadeFactor !== undefined ? shadeFactor : 1.0;

      const curve = new THREE.CatmullRomCurve3(
        points.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); })
      );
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
      const vertPos = new THREE.Vector3();
      const vCol = new THREE.Color();

      for (let i = 0; i <= totalSegs; i++) {
        const t = i / totalSegs;
        curve.getPointAt(t, pt);
        curve.getTangentAt(t, tangent).normalize();

        outward.set(pt.x, 0.14, pt.z);
        if (outward.lengthSq() < 0.0001) outward.set(0, 0, 1);
        outward.normalize();

        sideVec.crossVectors(tangent, outward);
        if (sideVec.lengthSq() < 0.0001) sideVec.set(1, 0, 0);
        sideVec.normalize();

        normVec.crossVectors(sideVec, tangent).normalize();

        const widthEnv = Math.sin(Math.min(1.0, t * 1.15) * Math.PI * 0.52);
        const taper = Math.pow(Math.max(0.0, 1.0 - t), 0.72);
        const halfW = baseWidth * 0.5 * (0.35 + 0.85 * widthEnv) * (0.05 + 0.95 * taper);
        const thick = baseThickness * (0.10 + 0.90 * (1.0 - t));

        const ao = (0.74 + 0.26 * Math.sin(t * Math.PI * 0.82)) * aoFactor;
        vCol.setRGB(ao, ao * 0.98, ao * 0.98);

        for (let j = 0; j < radialPts; j++) {
          const u = (j / (radialPts - 1)) * 2.0 - 1.0;
          const arch = 1.0 - u * u;
          const cup = -u * u * halfW * 0.24;

          vertPos.copy(pt)
            .addScaledVector(sideVec, u * halfW)
            .addScaledVector(normVec, arch * thick + cup);

          positions.push(vertPos.x, vertPos.y, vertPos.z);
          uvs.push(j / (radialPts - 1), 1.0 - t);
          colors.push(vCol.r, vCol.g, vCol.b);
        }
      }

      for (let i = 0; i < totalSegs; i++) {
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
      mesh.receiveShadow = true;
      return mesh;
    }

function buildThickTasyaHair(headGroup, opts) {
      const cfg = opts || {};
      const volume = cfg.hairVolume !== undefined ? cfg.hairVolume : 1.05;
      const shoulderLen = cfg.shoulderLength !== undefined ? cfg.shoulderLength : 1.00;
      const bangsLen = cfg.bangsLength !== undefined ? cfg.bangsLength : 1.00;

      const hairTex = createTasyaHairTexture();
      const outerHairMat = new THREE.MeshStandardMaterial({
        map: hairTex,
        vertexColors: true,
        roughness: 0.45,
        metalness: 0.05,
        side: THREE.DoubleSide
      });
      const innerSkullMat = new THREE.MeshStandardMaterial({
        color: '#221817',
        roughness: 0.68,
        side: THREE.DoubleSide
      });

      const hairRoot = new THREE.Group();
      const animatedStrands = [];

      // LAYER 1: Inner Back/Side Skull Volume Shell (phiStart = 0.84*PI, phiLength = 1.32*PI)
      // Dahi depan (+Z) terbuka 100% & castShadow = false sehingga tidak ada band gelap di dahi!
      const backShellGeo = new THREE.SphereGeometry(
        0.442, 32, 24,
        Math.PI * 0.84, Math.PI * 1.32,
        0, Math.PI * 0.76
      );
      backShellGeo.scale(0.96, 1.04, 0.98);
      const backShell = new THREE.Mesh(backShellGeo, innerSkullMat);
      backShell.position.set(0, 0.03, -0.025);
      backShell.castShadow = false;
      backShell.receiveShadow = false;
      hairRoot.add(backShell);

      // LAYER 1B: Crown Center Cover — tutup botak tengah atas (user 2026-11-30).
      // Cangkang mahkota warna rambut (di LUAR backShell biar tidak z-fight) +
      // 12 helai mahkota menyebar dari titik tengah atas ke segala arah.
      // Helai depan berhenti di dahi atas, muka TIDAK ketutup.
      const crownCapMat = new THREE.MeshStandardMaterial({
        color: '#382927',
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
        const crownStrand = createLenticularHairRibbon([
          [0, 0.51, 0],
          [sinA * 0.16, 0.48, cosA * 0.16],
          [sinA * 0.28, 0.405, cosA * 0.28],
          [sinA * endR, endY, cosA * endR]
        ], 0.21 * volume, 0.044 * volume, outerHairMat, 16, 0.85);
        hairRoot.add(crownStrand);
      }

      // Mahkota belah tengah (kiri & kanan atas, di belakang garis dahi)
      [-1, 1].forEach(function (side) {
        const crownArch = createLenticularHairRibbon([
          [side * 0.012, 0.466, 0.06],
          [side * 0.165, 0.422, 0.02],
          [side * 0.345, 0.250, -0.04],
          [side * 0.432, -0.050, -0.06],
          [side * 0.450, -0.365 * shoulderLen, -0.05]
        ], 0.34 * volume, 0.064 * volume, outerHairMat, 20, 0.96);
        hairRoot.add(crownArch);
      });

      // LAYER 2: 14 Inner Shadow Lenticular Strands (Dense Under-Volume)
      const innerCount = 14;
      for (let i = 0; i < innerCount; i++) {
        const t = i / (innerCount - 1);
        const angle = THREE.MathUtils.lerp(-Math.PI * 0.76, Math.PI * 0.76, t);
        const sinA = Math.sin(angle);
        const cosA = -Math.cos(angle);
        const tipY = -0.555 * shoulderLen;

        const innerStrand = createLenticularHairRibbon([
          [sinA * 0.16, 0.432, cosA * 0.16 - 0.02],
          [sinA * 0.42, 0.180, cosA * 0.41 - 0.02],
          [sinA * 0.44, -0.140, cosA * 0.42 - 0.02],
          [sinA * 0.415, -0.385 * shoulderLen, cosA * 0.395 - 0.02],
          [sinA * 0.495, tipY, cosA * 0.450 - 0.02]
        ], 0.21 * volume, 0.044 * volume, outerHairMat, 20, 0.72);
        hairRoot.add(innerStrand);
      }

      // LAYER 3: 18 Outer Lenticular Ribbon Strands (Inward Neck Curve + Feathery Flipped-Out Shoulder Tips)
      const outerCount = 18;
      for (let i = 0; i < outerCount; i++) {
        const t = i / (outerCount - 1);
        const angle = THREE.MathUtils.lerp(-Math.PI * 0.80, Math.PI * 0.80, t);
        const sinA = Math.sin(angle);
        const cosA = -Math.cos(angle);
        const sideWeight = Math.abs(sinA);

        const wave = Math.sin(i * 2.1) * 0.024;
        const flipR = 0.50 + 0.082 * sideWeight + (i % 2 === 0 ? 0.042 : 0.016);
        const bottomY = (-0.575 + wave) * shoulderLen;

        const pivot = new THREE.Group();
        pivot.position.set(sinA * 0.13, 0.466, cosA * 0.13 - 0.015);
        hairRoot.add(pivot);

        const relPts = [
          [0, 0, 0],
          [sinA * (0.448 - 0.13), 0.22 - 0.466, cosA * (0.438 - 0.13)],
          [sinA * (0.500 - 0.13), -0.12 - 0.466, cosA * (0.468 - 0.13)],
          [sinA * (0.445 - 0.13), -0.39 * shoulderLen - 0.466, cosA * (0.428 - 0.13)],
          [sinA * (flipR - 0.13), bottomY - 0.466, cosA * (flipR * 0.88 - 0.13)]
        ];

        const outerStrand = createLenticularHairRibbon(
          relPts,
          0.225 * volume,
          0.052 * volume,
          outerHairMat,
          24,
          1.0
        );
        pivot.add(outerStrand);

        animatedStrands.push({
          pivot: pivot,
          phase: i * 0.52,
          amp: 0.032,
          kind: 'outer'
        });
      }

      // LAYER 4: Center-Parted Curtain Bangs + Cheek Locks + 4 Outer Flyaway Wisps
      [-1, 1].forEach(function (side) {
        // 4A. Curtain Bangs utama belah tengah (membingkai pelipis & pipi tanpa menutupi mata)
        const mainBangPivot = new THREE.Group();
        mainBangPivot.position.set(side * 0.010, 0.465, 0.17);
        hairRoot.add(mainBangPivot);

        const mainBangDrop = THREE.MathUtils.lerp(-0.22, -0.46, bangsLen);
        const mainBang = createLenticularHairRibbon([
          [0, 0, 0],
          [side * 0.105, 0.33 - 0.465, 0.385 - 0.17],
          [side * 0.228, 0.11 - 0.465, 0.395 - 0.17],
          [side * 0.320, -0.14 - 0.465, 0.295 - 0.17],
          [side * 0.305, mainBangDrop - 0.465, 0.195 - 0.17]
        ], 0.155 * volume, 0.036 * volume, outerHairMat, 22, 1.03);
        mainBangPivot.add(mainBang);
        animatedStrands.push({ pivot: mainBangPivot, phase: side * 0.8, amp: 0.020, kind: 'bang' });

        // 4B. Poni lapis dalam lebih tipis membingkai dahi samping
        const innerBangPivot = new THREE.Group();
        innerBangPivot.position.set(side * 0.022, 0.455, 0.21);
        hairRoot.add(innerBangPivot);

        const innerBangTipY = 0.04 - (bangsLen - 0.75) * 0.32;
        const innerBang = createLenticularHairRibbon([
          [0, 0, 0],
          [side * 0.075, 0.27 - 0.455, 0.415 - 0.21],
          [side * 0.158, 0.07 - 0.455, 0.405 - 0.21],
          [side * 0.212, innerBangTipY - 0.455, 0.345 - 0.21]
        ], 0.095 * volume, 0.024 * volume, outerHairMat, 18, 1.05);
        innerBangPivot.add(innerBang);
        animatedStrands.push({ pivot: innerBangPivot, phase: side * 1.4, amp: 0.018, kind: 'bang' });

        // 4C. Helai pembingkai pipi sampai bahu dengan ujung mencuat
        const cheekLockPivot = new THREE.Group();
        cheekLockPivot.position.set(side * 0.24, 0.36, 0.08);
        hairRoot.add(cheekLockPivot);

        const cheekLock = createLenticularHairRibbon([
          [0, 0, 0],
          [side * 0.16, -0.18, 0.05],
          [side * 0.14, -0.44 * shoulderLen, 0.01],
          [side * 0.35, -0.60 * shoulderLen, -0.02]
        ], 0.115 * volume, 0.028 * volume, outerHairMat, 18, 0.98);
        cheekLockPivot.add(cheekLock);
        animatedStrands.push({ pivot: cheekLockPivot, phase: side * 2.4, amp: 0.042, kind: 'cheek' });

        // 4D. Flyaway Wisp Atas (helai halus melayang di luar pipi/telinga)
        const wispTopPivot = new THREE.Group();
        wispTopPivot.position.set(side * 0.27, 0.33, 0.15);
        hairRoot.add(wispTopPivot);

        const wispTop = createLenticularHairRibbon([
          [0, 0, 0],
          [side * 0.21, -0.26, -0.03],
          [side * 0.25, -0.57 * shoulderLen, -0.08],
          [side * 0.19, -0.82 * shoulderLen, -0.11]
        ], 0.046 * volume, 0.015 * volume, outerHairMat, 20, 0.98);
        wispTopPivot.add(wispTop);
        animatedStrands.push({ pivot: wispTopPivot, phase: side * 1.9, amp: 0.055, kind: 'flyaway' });

        // 4E. Flyaway Wisp Bawah (ujung mencuat ekstra di atas bahu)
        const wispBottomPivot = new THREE.Group();
        wispBottomPivot.position.set(side * 0.38, -0.18, 0.01);
        hairRoot.add(wispBottomPivot);

        const wispBottom = createLenticularHairRibbon([
          [0, 0, 0],
          [side * 0.07, -0.22 * shoulderLen, -0.02],
          [side * 0.25, -0.39 * shoulderLen, -0.04]
        ], 0.055 * volume, 0.016 * volume, outerHairMat, 14, 0.95);
        wispBottomPivot.add(wispBottom);
        animatedStrands.push({ pivot: wispBottomPivot, phase: side * 2.9, amp: 0.068, kind: 'flyaway' });
      });

      headGroup.add(hairRoot);
      return animatedStrands;
    }

function buildTasyaCharacter(options) {
      const root = new THREE.Group();
      root.name = 'TasyaCharacter3D';

      const skinMat = new THREE.MeshStandardMaterial({ color: '#ffe6d8', roughness: 0.62, metalness: 0.01 });
      const kneeShadeMat = new THREE.MeshStandardMaterial({ color: '#f7d1c0', roughness: 0.65 });
      const shirtMat = new THREE.MeshStandardMaterial({ color: '#f5f7fc', roughness: 0.72, metalness: 0.02 });
      const shirtCreaseMat = new THREE.MeshStandardMaterial({ color: '#e4e8f2', roughness: 0.78 });
      const pearlMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.30, metalness: 0.15 });
      const skirtMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.03, side: THREE.DoubleSide });
      const sockMat = new THREE.MeshStandardMaterial({ color: '#20232e', roughness: 0.85 });
      const shoeMat = new THREE.MeshStandardMaterial({ color: '#1b191d', roughness: 0.40, metalness: 0.08 });
      const soleMat = new THREE.MeshStandardMaterial({ color: '#121014', roughness: 0.75 });
      const brassMat = new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.25, metalness: 0.85 });

      // --- A. LEGS, CHARCOAL SOCKS & BLACK PENNY LOAFERS WITH BRASS BUCKLES ---
      const leftLeg = new THREE.Group();
      const rightLeg = new THREE.Group();
      leftLeg.position.set(-0.104, 0.82, 0);
      rightLeg.position.set(0.104, 0.82, 0);

      [-1, 1].forEach(function (side) {
        const legPivot = side === -1 ? leftLeg : rightLeg;

        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.064, 0.41, 18), skinMat);
        thigh.position.set(side * -0.006, -0.205, 0);
        thigh.rotation.z = side * 0.030;
        thigh.castShadow = true;
        legPivot.add(thigh);

        const knee = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), kneeShadeMat);
        knee.scale.set(0.95, 1.05, 0.90);
        knee.position.set(side * -0.008, -0.405, 0.010);
        legPivot.add(knee);

        const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.044, 0.35, 18), skinMat);
        calf.position.set(side * -0.004, -0.575, -0.004);
        calf.rotation.z = side * -0.020;
        calf.castShadow = true;
        legPivot.add(calf);

        const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.044, 0.095, 18), sockMat);
        sock.position.y = -0.725;
        sock.castShadow = true;
        legPivot.add(sock);

        const loafer = new THREE.Group();
        loafer.position.set(0, -0.79, 0.032);

        const frontSole = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.020, 0.208), soleMat);
        frontSole.position.set(0, -0.022, 0.004);
        frontSole.castShadow = true;
        loafer.add(frontSole);

        const heelBlock = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.016, 0.070), soleMat);
        heelBlock.position.set(0, -0.034, -0.060);
        loafer.add(heelBlock);

        const heelQuarter = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.049, 0.056, 18), shoeMat);
        heelQuarter.position.set(0, 0.008, -0.036);
        heelQuarter.castShadow = true;
        loafer.add(heelQuarter);

        const toeVamp = new THREE.Mesh(new THREE.SphereGeometry(0.050, 18, 14), shoeMat);
        toeVamp.scale.set(0.96, 0.68, 1.72);
        toeVamp.position.set(0, 0.002, 0.028);
        toeVamp.castShadow = true;
        loafer.add(toeVamp);

        const pennyStrap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.051, 0.052, 0.022, 18, 1, false, -Math.PI * 0.55, Math.PI * 1.10),
          shoeMat
        );
        pennyStrap.position.set(0, 0.020, 0.006);
        pennyStrap.rotation.x = 0.20;
        loafer.add(pennyStrap);

        const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0024, 6, 12), brassMat);
        buckle.position.set(side * 0.049, 0.020, 0.006);
        buckle.rotation.y = side * (Math.PI / 2);
        buckle.scale.set(0.85, 1.25, 1.0);
        loafer.add(buckle);

        legPivot.add(loafer);
        root.add(legPivot);
      });

      // --- B. TORSO: WHITE COLLARED BUTTON-DOWN SHIRT & 20-PLEAT NAVY SKIRT ---
      const torsoGroup = new THREE.Group();
      torsoGroup.position.y = 0.82;
      root.add(torsoGroup);

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.14, 16), skinMat);
      neck.position.y = 0.555;
      torsoGroup.add(neck);

      // Kemeja putih dengan bahu landai mulus & tepi bawah melapisi bagian atas rok secara bersih
      const shirtPts = [
        new THREE.Vector2(0.000, 0.010),
        new THREE.Vector2(0.206, 0.010),
        new THREE.Vector2(0.166, 0.220),
        new THREE.Vector2(0.188, 0.440),
        new THREE.Vector2(0.078, 0.502),
        new THREE.Vector2(0.000, 0.502)
      ];
      const shirtGeo = new THREE.LatheGeometry(shirtPts, 32);
      shirtGeo.scale(1.05, 1.0, 0.74);
      const shirtMesh = new THREE.Mesh(shirtGeo, shirtMat);
      shirtMesh.position.y = 0.01;
      shirtMesh.castShadow = true;
      shirtMesh.receiveShadow = true;
      torsoGroup.add(shirtMesh);

      // Placket kancing tengah & 5 kancing mutiara
      const placket = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.46, 0.014), shirtCreaseMat);
      placket.position.set(0, 0.25, 0.143);
      torsoGroup.add(placket);

      for (let b = 0; b < 5; b++) {
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 10, 10), pearlMat);
        btn.position.set(0, 0.08 + b * 0.076, 0.151);
        torsoGroup.add(btn);
      }

      // Kerah kemeja V-neck berlipat kiri & kanan
      [-1, 1].forEach(function (side) {
        const collar = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.044, 0.016), shirtMat);
        collar.position.set(side * 0.046, 0.496, 0.080);
        collar.rotation.set(0.38, side * -0.45, side * -0.35);
        collar.castShadow = true;
        torsoGroup.add(collar);
      });

      // Rok lipit navy 20-pleat (#232c47) tanpa z-fighting
      function createNavyPleatedSkirtGeometry(pleatCount, topR, botR, len) {
        const segsPerPleat = 3;
        const totalCols = pleatCount * segsPerPleat;
        const rows = 4;

        const positions = [];
        const colors = [];
        const indices = [];

        const outerCol = new THREE.Color('#293454');
        const midCol = new THREE.Color('#232c47');
        const innerCol = new THREE.Color('#161c30');
        const cTmp = new THREE.Color();

        for (let r = 0; r <= rows; r++) {
          const v = r / rows;
          const y = 0.215 - v * len;
          const baseR = THREE.MathUtils.lerp(topR, botR, Math.pow(v, 0.94));
          const pleatDepth = THREE.MathUtils.lerp(0.006, 0.018, v);

          for (let c = 0; c <= totalCols; c++) {
            const pIdx = c % segsPerPleat;
            const angle = (c / totalCols) * Math.PI * 2;
            let rOff = 0;
            let aShift = 0;

            if (pIdx === 0) {
              rOff = pleatDepth;
              cTmp.copy(outerCol);
            } else if (pIdx === 1) {
              rOff = pleatDepth * 0.15;
              aShift = 0.022 * v;
              cTmp.copy(midCol);
            } else {
              rOff = -pleatDepth * 0.85;
              cTmp.copy(innerCol);
            }

            const rad = baseR + rOff;
            positions.push(
              Math.sin(angle + aShift) * rad * 1.04,
              y,
              Math.cos(angle + aShift) * rad * 0.82
            );
            colors.push(cTmp.r, cTmp.g, cTmp.b);
          }
        }

        const stride = totalCols + 1;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < totalCols; c++) {
            const a = r * stride + c;
            const b = (r + 1) * stride + c;
            const d = r * stride + (c + 1);
            const e = (r + 1) * stride + (c + 1);
            indices.push(a, b, d, b, e, d);
          }
        }

        const geo = new THREE.BufferGeometry();
        geo.setIndex(indices);
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geo.computeVertexNormals();
        return geo;
      }

      const skirtMesh = new THREE.Mesh(createNavyPleatedSkirtGeometry(20, 0.158, 0.262, 0.43), skirtMat);
      skirtMesh.position.y = -0.15;
      skirtMesh.castShadow = true;
      skirtMesh.receiveShadow = true;
      torsoGroup.add(skirtMesh);

      // --- C. TAILORED LONG SLEEVES WITH CUFFS & HANDS (NO SHOULDER BALLS) ---
      const leftArm = new THREE.Group();
      const rightArm = new THREE.Group();
      leftArm.position.set(-0.204, 0.455, 0);
      rightArm.position.set(0.204, 0.455, 0);

      [-1, 1].forEach(function (side) {
        const armPivot = side === -1 ? leftArm : rightArm;

        const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), shirtMat);
        shoulderCap.scale.set(0.92, 0.88, 0.92);
        shoulderCap.castShadow = true;

        const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.23, 16), shirtMat);
        upperArm.position.y = -0.115;
        upperArm.castShadow = true;

        const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.21, 16), shirtMat);
        foreArm.position.y = -0.325;
        foreArm.castShadow = true;

        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.040, 0.044, 16), shirtCreaseMat);
        cuff.position.y = -0.440;
        cuff.castShadow = true;

        const handGroup = new THREE.Group();
        handGroup.position.y = -0.486;
        const palm = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), skinMat);
        palm.scale.set(0.76, 1.26, 0.58);
        const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.030, 8), skinMat);
        thumb.position.set(side * -0.020, -0.005, 0.015);
        thumb.rotation.z = side * 0.42;
        thumb.rotation.x = 0.32;
        handGroup.add(palm, thumb);

        armPivot.add(shoulderCap, upperArm, foreArm, cuff, handGroup);
        armPivot.rotation.z = side * -0.08;
        torsoGroup.add(armPivot);
      });

      // --- D. QUAD-SPHERE ANIME FACE, VIOLET-AMETHYST EYES, EXPRESSIONS & 4-LAYER HAIR ---
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.805, 0.01);
      torsoGroup.add(headGroup);

      const headMesh = new THREE.Mesh(createQuadSphereHeadGeometry(), skinMat);
      headMesh.castShadow = true;
      headMesh.receiveShadow = true;
      headGroup.add(headMesh);

      // Perona pipi lembut
      const blushTex = createSoftBlushTexture();
      const blushMat = new THREE.MeshBasicMaterial({ map: blushTex, transparent: true, opacity: 0.72, depthWrite: false });
      [-1, 1].forEach(function (side) {
        const blush = new THREE.Mesh(new THREE.PlaneGeometry(0.10, 0.05), blushMat);
        blush.position.set(side * 0.205, -0.085, 0.352);
        blush.rotation.y = side * 0.44;
        blush.rotation.x = 0.08;
        headGroup.add(blush);
      });

      // Mata Violet-Amethyst dengan bulu mata & alis
      const eyeTex = createTasyaEyeTexture();
      const eyeMat = new THREE.MeshBasicMaterial({ map: eyeTex });
      const lashMat = new THREE.MeshBasicMaterial({ color: '#1e1629' });
      const browMat = new THREE.MeshBasicMaterial({ color: '#382927' });
      const eyes = [];
      const brows = [];

      [-1, 1].forEach(function (side) {
        const eyeHolder = new THREE.Group();
        eyeHolder.position.set(side * 0.148, 0.008, 0.365);
        eyeHolder.rotation.y = side * 0.22;

        const irisGeo = new THREE.SphereGeometry(0.068, 18, 18, 0, Math.PI, 0, Math.PI);
        irisGeo.scale(0.92, 1.08, 0.24);
        eyeHolder.add(new THREE.Mesh(irisGeo, eyeMat));

        const upperLash = new THREE.Mesh(
          new THREE.TorusGeometry(0.066, 0.0055, 6, 18, Math.PI * 0.72),
          lashMat
        );
        upperLash.rotation.z = Math.PI * 0.14;
        upperLash.position.set(0, -0.004, 0.015);
        eyeHolder.add(upperLash);

        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.0065, 0.007), browMat);
        brow.position.set(0, 0.088, 0.016);
        brow.rotation.z = side * -0.05;
        eyeHolder.add(brow);

        headGroup.add(eyeHolder);
        eyes.push(eyeHolder);
        brows.push({ mesh: brow, side: side });
      });

      // Mulut multi-ekspresi (senyum lembut, ceria terbuka, kaget kecil, dingin datar)
      const mouthGroup = new THREE.Group();
      mouthGroup.position.set(0, -0.148, 0.352);
      headGroup.add(mouthGroup);

      const smileLine = new THREE.Mesh(
        new THREE.TorusGeometry(0.032, 0.0038, 6, 14, Math.PI * 0.75),
        new THREE.MeshBasicMaterial({ color: '#b85d6f' })
      );
      smileLine.rotation.z = Math.PI * 1.125;
      mouthGroup.add(smileLine);

      const openMouth = new THREE.Mesh(
        new THREE.SphereGeometry(0.022, 12, 10),
        new THREE.MeshBasicMaterial({ color: '#c45b72' })
      );
      openMouth.scale.set(1.15, 0.90, 0.30);
      openMouth.position.set(0, -0.006, 0.002);
      openMouth.visible = false;
      mouthGroup.add(openMouth);

      // Pasang 4-Layer Thick Volumetric Dark Brown Shoulder-Length Hair
      const hairStrands = buildThickTasyaHair(headGroup, options);

      root.userData = {
        leftLeg: leftLeg,
        rightLeg: rightLeg,
        leftArm: leftArm,
        rightArm: rightArm,
        torsoGroup: torsoGroup,
        skirtMesh: skirtMesh,
        headGroup: headGroup,
        eyes: eyes,
        brows: brows,
        blushMat: blushMat,
        smileLine: smileLine,
        openMouth: openMouth,
        hairStrands: hairStrands,
        animPhase: 0,
        elapsed: 0,
        blinkTimer: 2.2
      };

      return root;
    }

function updateTasyaAnimation(rig, dt, state) {
      if (!rig || !rig.userData) return;
      const u = rig.userData;
      const cfg = state || {};
      const mode = cfg.activeAnim || 'idle';
      const expr = cfg.expression || 'senyum';
      const windStrength = cfg.windStrength !== undefined ? cfg.windStrength : 0.85;

      u.elapsed += dt;

      let rate = 2.2;
      if (mode === 'walk') rate = 7.2;
      if (mode === 'run') rate = 12.2;
      if (mode === 'wave') rate = 4.2;
      if (mode === 'spin') rate = 2.4;

      u.animPhase += dt * rate;
      const p = u.animPhase;
      const damp = Math.min(1, dt * 12);

      let targetLeftLegX = 0;
      let targetRightLegX = 0;
      let targetLeftArmX = 0;
      let targetRightArmX = 0;
      let targetLeftArmZ = 0.08;
      let targetRightArmZ = -0.08;
      let targetTorsoY = 0.82;
      let targetHeadTiltZ = 0;
      let targetHeadYaw = 0;
      let targetSkirtSwayZ = 0;

      if (mode === 'idle') {
        targetTorsoY = 0.82 + Math.sin(p) * 0.007;
        targetLeftArmX = Math.sin(p) * 0.025;
        targetRightArmX = -Math.sin(p) * 0.025;
        targetHeadTiltZ = Math.sin(p * 0.5) * 0.022;
      } else if (mode === 'walk') {
        const swing = Math.sin(p) * 0.44;
        targetLeftLegX = swing;
        targetRightLegX = -swing;
        targetLeftArmX = -swing * 0.64;
        targetRightArmX = swing * 0.64;
        targetTorsoY = 0.82 + Math.abs(Math.sin(p)) * 0.022;
        targetSkirtSwayZ = Math.sin(p) * 0.03;
      } else if (mode === 'run') {
        const swing = Math.sin(p) * 0.72;
        targetLeftLegX = swing;
        targetRightLegX = -swing;
        targetLeftArmX = -swing * 0.84;
        targetRightArmX = swing * 0.84;
        targetTorsoY = 0.82 + Math.abs(Math.sin(p)) * 0.040;
        targetSkirtSwayZ = Math.sin(p) * 0.05;
      } else if (mode === 'wave') {
        targetTorsoY = 0.82 + Math.sin(p) * 0.008;
        targetRightArmX = -0.32;
        targetRightArmZ = -2.32 + Math.sin(p * 2.2) * 0.34;
        targetHeadTiltZ = -0.06 + Math.sin(p) * 0.025;
        targetHeadYaw = 0.06;
      } else if (mode === 'spin') {
        rig.rotation.y += dt * 1.45;
        targetTorsoY = 0.82 + Math.sin(p * 2) * 0.008;
        targetLeftArmZ = 0.18;
        targetRightArmZ = -0.18;
      }

      u.torsoGroup.position.y = THREE.MathUtils.lerp(u.torsoGroup.position.y, targetTorsoY, damp);
      u.leftLeg.rotation.x = THREE.MathUtils.lerp(u.leftLeg.rotation.x, targetLeftLegX, damp);
      u.rightLeg.rotation.x = THREE.MathUtils.lerp(u.rightLeg.rotation.x, targetRightLegX, damp);
      u.leftArm.rotation.x = THREE.MathUtils.lerp(u.leftArm.rotation.x, targetLeftArmX, damp);
      u.rightArm.rotation.x = THREE.MathUtils.lerp(u.rightArm.rotation.x, targetRightArmX, damp);
      u.leftArm.rotation.z = THREE.MathUtils.lerp(u.leftArm.rotation.z, targetLeftArmZ, damp);
      u.rightArm.rotation.z = THREE.MathUtils.lerp(u.rightArm.rotation.z, targetRightArmZ, damp);
      u.headGroup.rotation.z = THREE.MathUtils.lerp(u.headGroup.rotation.z, targetHeadTiltZ, damp);
      u.headGroup.rotation.y = THREE.MathUtils.lerp(u.headGroup.rotation.y, targetHeadYaw, damp);
      u.skirtMesh.rotation.z = THREE.MathUtils.lerp(u.skirtMesh.rotation.z, targetSkirtSwayZ, damp);

      // Update Ekspresi Wajah Tasya (Senyum / Ceria / Kaget / Dingin)
      let targetEyeScaleY = 1.0;
      let targetBrowY = 0.088;
      let browTiltSign = -0.05;
      let targetBlush = 0.72;

      if (expr === 'ceria') {
        targetEyeScaleY = 0.94;
        targetBrowY = 0.095;
        browTiltSign = -0.08;
        targetBlush = 1.0;
        u.smileLine.visible = false;
        u.openMouth.visible = true;
        u.openMouth.scale.set(1.25, 0.95, 0.30);
      } else if (expr === 'kaget') {
        targetEyeScaleY = 1.12;
        targetBrowY = 0.104;
        browTiltSign = -0.10;
        targetBlush = 0.55;
        u.smileLine.visible = false;
        u.openMouth.visible = true;
        u.openMouth.scale.set(0.75, 0.85, 0.30);
      } else if (expr === 'dingin') {
        targetEyeScaleY = 0.82;
        targetBrowY = 0.079;
        browTiltSign = 0.08;
        targetBlush = 0.25;
        u.smileLine.visible = true;
        u.openMouth.visible = false;
        u.smileLine.scale.set(0.75, 0.32, 1.0);
      } else {
        targetEyeScaleY = 1.0;
        targetBrowY = 0.088;
        browTiltSign = -0.05;
        targetBlush = 0.72;
        u.smileLine.visible = true;
        u.openMouth.visible = false;
        u.smileLine.scale.set(1.0, 1.0, 1.0);
      }

      u.blushMat.opacity = THREE.MathUtils.lerp(u.blushMat.opacity, targetBlush, damp);
      for (let b = 0; b < u.brows.length; b++) {
        const br = u.brows[b];
        br.mesh.position.y = THREE.MathUtils.lerp(br.mesh.position.y, targetBrowY, damp);
        br.mesh.rotation.z = THREE.MathUtils.lerp(br.mesh.rotation.z, br.side * browTiltSign, damp);
      }

      // Kedipan mata otomatis
      u.blinkTimer -= dt;
      let blinkFactor = 1.0;
      if (u.blinkTimer <= 0) {
        blinkFactor = u.blinkTimer > -0.10 ? 0.08 : 1.0;
        if (u.blinkTimer <= -0.12) {
          u.blinkTimer = 2.4 + Math.random() * 2.3;
        }
      }
      for (let e = 0; e < u.eyes.length; e++) {
        u.eyes[e].scale.y = targetEyeScaleY * blinkFactor;
      }

      // Spring Wind Physics pada helai rambut, poni & 4 flyaway wisps
      const motionImpulse =
        mode === 'run' ? 2.1 :
        mode === 'walk' ? 1.35 :
        mode === 'spin' ? 1.85 : 0.65;
      const swayMult = motionImpulse * (0.35 + windStrength * 0.85);

      for (let i = 0; i < u.hairStrands.length; i++) {
        const s = u.hairStrands[i];
        const waveZ = Math.sin(u.elapsed * 2.5 + s.phase) * s.amp * swayMult;
        const waveX = Math.cos(u.elapsed * 4.2 + s.phase * 1.3) * s.amp * 0.42 * swayMult;

        if (s.kind === 'bang') {
          s.pivot.rotation.x = waveX * 0.55;
          s.pivot.rotation.z = waveZ * 0.35;
        } else if (s.kind === 'flyaway') {
          s.pivot.rotation.z = waveZ * 1.15;
          s.pivot.rotation.x = waveX * 0.85;
        } else {
          s.pivot.rotation.z = waveZ * 0.85;
          s.pivot.rotation.x = (mode === 'run' ? -0.06 : 0) + waveX * 0.72;
        }
      }
    }
