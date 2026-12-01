// ============================================================================
// RAMBUT KIRA (PINK BOB) — DIEKSTRAK DARI KODE USER 2026-11-30 20:53 WIB
// Hanya rambut: tekstur + ribbon + bob shell + 4 lapis rambut.
// Sumber verbatim dari paste user (buildPinkHoodieCharacter), bagian rambut saja.
// ============================================================================

function createHairStrandTextures(mainHex, shadowHex, highlightHex) {
      const w = 512;
      const h = 512;

      const colorCanvas = document.createElement('canvas');
      colorCanvas.width = w;
      colorCanvas.height = h;
      const ctx = colorCanvas.getContext('2d');

      const bumpCanvas = document.createElement('canvas');
      bumpCanvas.width = w;
      bumpCanvas.height = h;
      const bCtx = bumpCanvas.getContext('2d');

      // Gradasi vertikal dari pangkal agak gelap ke batang rambut pastel lembut
      const vGrad = ctx.createLinearGradient(0, 0, 0, h);
      vGrad.addColorStop(0.0, shadowHex);
      vGrad.addColorStop(0.22, mainHex);
      vGrad.addColorStop(0.85, mainHex);
      vGrad.addColorStop(1.0, shadowHex);
      ctx.fillStyle = vGrad;
      ctx.fillRect(0, 0, w, h);

      bCtx.fillStyle = '#808080';
      bCtx.fillRect(0, 0, w, h);

      // Serat rambut longitudinal halus seperti ilustrasi VRoid/anime
      for (let i = 0; i < 1600; i++) {
        const x = Math.random() * w;
        const isLight = Math.random() < 0.45;
        ctx.strokeStyle = isLight ? highlightHex : shadowHex;
        ctx.globalAlpha = isLight ? 0.16 : 0.14;
        ctx.lineWidth = 0.8 + Math.random() * 1.6;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + (Math.random() - 0.5) * 4, h);
        ctx.stroke();

        bCtx.strokeStyle = isLight ? 'rgba(215,215,215,0.22)' : 'rgba(55,55,55,0.22)';
        bCtx.lineWidth = 1.1;
        bCtx.beginPath();
        bCtx.moveTo(x, 0);
        bCtx.lineTo(x, h);
        bCtx.stroke();
      }
      ctx.globalAlpha = 1.0;

      // Cincin kilau anime lembut di bagian atas mahkota rambut
      const haloGrad = ctx.createLinearGradient(0, h * 0.24, 0, h * 0.44);
      haloGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
      haloGrad.addColorStop(0.5, 'rgba(255, 245, 250, 0.34)');
      haloGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = haloGrad;
      ctx.fillRect(0, h * 0.24, w, h * 0.20);

      const map = new THREE.CanvasTexture(colorCanvas);
      map.wrapS = THREE.RepeatWrapping;
      map.wrapT = THREE.ClampToEdgeWrapping;
      map.needsUpdate = true;

      const bumpMap = new THREE.CanvasTexture(bumpCanvas);
      bumpMap.wrapS = THREE.RepeatWrapping;
      bumpMap.wrapT = THREE.ClampToEdgeWrapping;
      bumpMap.needsUpdate = true;

      return { map, bumpMap };
    }

function createLenticularHairRibbon(points, widths, thicknesses, material, tubularSegs = 22, radialSegs = 12) {
      const curve = new THREE.CatmullRomCurve3(
        points.map(p => new THREE.Vector3(p[0], p[1], p[2]))
      );

      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];

      const pt = new THREE.Vector3();
      const tangent = new THREE.Vector3();
      const radialOut = new THREE.Vector3();
      const widthAxis = new THREE.Vector3();
      const thickAxis = new THREE.Vector3();
      const normal = new THREE.Vector3();
      const vert = new THREE.Vector3();

      for (let i = 0; i <= tubularSegs; i++) {
        const u = i / tubularSegs;
        curve.getPointAt(u, pt);
        curve.getTangentAt(u, tangent).normalize();

        radialOut.set(pt.x, pt.y * 0.22, pt.z);
        if (radialOut.lengthSq() < 0.0001) radialOut.set(0, 0, 1);
        radialOut.normalize();

        widthAxis.crossVectors(tangent, radialOut);
        if (widthAxis.lengthSq() < 0.0001) widthAxis.set(1, 0, 0);
        widthAxis.normalize();

        thickAxis.crossVectors(widthAxis, tangent).normalize();

        let halfW, halfT;
        if (u < 0.45) {
          const k = u / 0.45;
          halfW = THREE.MathUtils.lerp(widths[0], widths[1], Math.sin(k * Math.PI * 0.5));
          halfT = THREE.MathUtils.lerp(thicknesses[0], thicknesses[1], Math.sin(k * Math.PI * 0.5));
        } else {
          const k = (u - 0.45) / 0.55;
          const taper = Math.pow(Math.max(0.015, 1.0 - k), 1.35);
          halfW = widths[1] * taper;
          halfT = thicknesses[1] * taper;
        }

        for (let j = 0; j <= radialSegs; j++) {
          const v = j / radialSegs;
          const phi = v * Math.PI * 2;
          const cosP = Math.cos(phi);
          const sinP = Math.sin(phi);

          const edgePinch = Math.pow(Math.abs(sinP), 0.78) * Math.sign(sinP);
          const localW = cosP * halfW;
          const localT = edgePinch * halfT;

          vert.copy(pt)
            .addScaledVector(widthAxis, localW)
            .addScaledVector(thickAxis, localT);

          normal.set(0, 0, 0)
            .addScaledVector(widthAxis, cosP * halfT)
            .addScaledVector(thickAxis, sinP * halfW)
            .normalize();

          positions.push(vert.x, vert.y, vert.z);
          normals.push(normal.x, normal.y, normal.z);
          uvs.push(v, u);
        }
      }

      for (let i = 0; i < tubularSegs; i++) {
        for (let j = 0; j < radialSegs; j++) {
          const a = i * (radialSegs + 1) + j;
          const b = (i + 1) * (radialSegs + 1) + j;
          const c = (i + 1) * (radialSegs + 1) + (j + 1);
          const d = i * (radialSegs + 1) + (j + 1);
          indices.push(a, b, d);
          indices.push(b, c, d);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setIndex(indices);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));

      const mesh = new THREE.Mesh(geo, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    }

function createInnerBobShell(material, bobVolume = 1.04) {
      const geo = new THREE.SphereGeometry(0.455, 36, 28, 0, Math.PI * 2, 0, Math.PI * 0.80);
      const pos = geo.attributes.position;
      const v = new THREE.Vector3();

      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const rXZ = Math.hypot(v.x, v.z);
        const azimuth = Math.atan2(v.x, v.z);
        const absAz = Math.abs(azimuth);

        let x = v.x * bobVolume;
        let y = v.y * 1.03;
        let z = v.z * bobVolume;

        // Buka jendela wajah di bagian depan agar muka bersih & jelas
        if (absAz < 0.88 && y < 0.24) {
          const frontMask = (1.0 - absAz / 0.88) * Math.min(1.0, (0.24 - y) / 0.22);
          y += frontMask * 0.28;
          z -= frontMask * 0.04;
        }

        // Perpanjang bagian samping & belakang menjadi potongan bob tebal sebatas dagu
        if (absAz >= 0.62 && y < 0.05) {
          const backSideWeight = Math.min(1.0, (absAz - 0.62) / 0.55);
          const downFrac = Math.min(1.0, (0.05 - y) / 0.42);
          y -= backSideWeight * downFrac * 0.14;

          const bobCurve = Math.sin(downFrac * Math.PI * 0.82) * 0.045 - Math.pow(downFrac, 2.4) * 0.025;
          if (rXZ > 0.001) {
            const radialBoost = 1.0 + (bobCurve * backSideWeight) / rXZ;
            x *= radialBoost;
            z *= radialBoost;
          }
        }

        // Lekukan gelombang rambut vertikal halus pada cangkang bob
        const flute = Math.sin(azimuth * 14.0) * 0.009 * Math.min(1.0, rXZ * 2.2);
        if (rXZ > 0.001) {
          x += (x / rXZ) * flute;
          z += (z / rXZ) * flute;
        }

        pos.setXYZ(i, x, y, z);
      }

      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, material);
      mesh.position.set(0, 0.025, -0.015);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    }

// ---------------------------------------------------------------------------
// buildKiraHair — sistem rambut bob 4 lapis (diadaptasi dari bagian F
// buildPinkHoodieCharacter, verbatim kecuali dibungkus jadi fungsi sendiri).
// Param: hairMat (material rambut), headGroup (grup kepala tempat rambut
// ditempel), config { hairThickness, bobVolume, bangsLength, tipFlick }.
// Return: { hairRoot, springLocks }.
// ---------------------------------------------------------------------------
function buildKiraHair(hairMat, headGroup, config = {}) {
      const hairThickness = config.hairThickness !== undefined ? config.hairThickness : 1.05;
      const bobVolume = config.bobVolume !== undefined ? config.bobVolume : 1.04;
      const bangsLength = config.bangsLength !== undefined ? config.bangsLength : 1.00;
      const tipFlick = config.tipFlick !== undefined ? config.tipFlick : 1.05;

      const hairRoot = new THREE.Group();
      headGroup.add(hairRoot);

      // LAPIS 1: Inner Volumetric Bob Dome/Bell Shell
      const innerBobShell = createInnerBobShell(hairMat, bobVolume);
      hairRoot.add(innerBobShell);

      const springLocks = [];

      // LAPIS 2A: 10 Helai Utama Bob Lentikular Berlapis dengan Ujung Mencuat Keluar
      const outerLockCount = 10;
      for (let i = 0; i < outerLockCount; i++) {
        const t = i / (outerLockCount - 1);
        const az = THREE.MathUtils.lerp(0.84, Math.PI * 2 - 0.84, t);
        const sinA = Math.sin(az);
        const cosA = Math.cos(az);

        const pivot = new THREE.Group();
        pivot.position.set(sinA * 0.14 * bobVolume, 0.43, cosA * 0.14 * bobVolume - 0.01);
        hairRoot.add(pivot);

        const midR = 0.465 * bobVolume;
        const jawR = 0.425 * bobVolume;
        const flickR = (0.465 + 0.055 * tipFlick) * bobVolume;
        const bobDropY = -0.74 - Math.sin(t * Math.PI) * 0.04;

        const pts = [
          [0, 0, 0],
          [sinA * (midR - 0.14), -0.18, cosA * (midR - 0.14)],
          [sinA * (midR - 0.12), -0.45, cosA * (midR - 0.12)],
          [sinA * (jawR - 0.14), -0.64, cosA * (jawR - 0.14)],
          [sinA * (flickR - 0.14), bobDropY, cosA * (flickR - 0.14)]
        ];

        const lockMesh = createLenticularHairRibbon(
          pts,
          [0.095 * hairThickness, 0.118 * hairThickness],
          [0.044 * hairThickness, 0.054 * hairThickness],
          hairMat,
          22,
          12
        );
        pivot.add(lockMesh);

        springLocks.push({
          pivot,
          phase: i * 0.75,
          amp: 0.055,
          isSide: Math.abs(sinA) > 0.72
        });
      }

      // LAPIS 2B: 8 Helai Volume Bob Lapis Dalam (Staggered Under-Layer)
      const innerLockCount = 8;
      for (let i = 0; i < innerLockCount; i++) {
        const t = (i + 0.5) / innerLockCount;
        const az = THREE.MathUtils.lerp(0.95, Math.PI * 2 - 0.95, t);
        const sinA = Math.sin(az);
        const cosA = Math.cos(az);

        const pivot = new THREE.Group();
        pivot.position.set(sinA * 0.12 * bobVolume, 0.39, cosA * 0.12 * bobVolume - 0.01);
        hairRoot.add(pivot);

        const midR = 0.435 * bobVolume;
        const jawR = 0.395 * bobVolume;
        const flickR = (0.425 + 0.032 * tipFlick) * bobVolume;

        const pts = [
          [0, 0, 0],
          [sinA * (midR - 0.12), -0.18, cosA * (midR - 0.12)],
          [sinA * (midR - 0.10), -0.44, cosA * (midR - 0.10)],
          [sinA * (jawR - 0.12), -0.62, cosA * (jawR - 0.12)],
          [sinA * (flickR - 0.12), -0.71, cosA * (flickR - 0.12)]
        ];

        const lockMesh = createLenticularHairRibbon(
          pts,
          [0.092 * hairThickness, 0.112 * hairThickness],
          [0.042 * hairThickness, 0.050 * hairThickness],
          hairMat,
          18,
          10
        );
        pivot.add(lockMesh);

        springLocks.push({
          pivot,
          phase: i * 1.1 + 0.4,
          amp: 0.038,
          isSide: false
        });
      }

      // LAPIS 3: 9 Helai Poni Depan Berlapis Asimetris (Wispy Curtain Bangs)
      const bangSpecs = [
        [-0.25, 0.03, 0.34, -0.19, 0.39, 0.064, 0.026],
        [-0.18, 0.07, 0.39, -0.13, 0.42, 0.068, 0.028],
        [-0.10, 0.10, 0.42, -0.07, 0.44, 0.066, 0.028],
        [-0.03, 0.09, 0.43, -0.02, 0.45, 0.056, 0.025],
        [ 0.04, 0.11, 0.43,  0.03, 0.45, 0.062, 0.027],
        [ 0.11, 0.08, 0.42,  0.08, 0.44, 0.068, 0.029],
        [ 0.19, 0.06, 0.39,  0.14, 0.42, 0.066, 0.028],
        [ 0.26, 0.02, 0.34,  0.20, 0.39, 0.062, 0.025],
        [ 0.00, 0.13, 0.435, 0.01, 0.452, 0.044, 0.022]
      ];

      bangSpecs.forEach((b, idx) => {
        const bPivot = new THREE.Group();
        bPivot.position.set(0.03, 0.445, 0.05);
        hairRoot.add(bPivot);

        const targetY = 0.445 - (0.445 - b[1]) * bangsLength;
        const pts = [
          [0, 0, 0],
          [b[3] * 0.55 - 0.015, -0.10, 0.24],
          [b[3] - 0.03, -0.22 * bangsLength, b[4] - 0.05],
          [b[0] - 0.03, targetY - 0.445, b[2] - 0.05]
        ];

        const bangMesh = createLenticularHairRibbon(
          pts,
          [0.042 * hairThickness, b[5] * hairThickness],
          [0.020 * hairThickness, b[6] * hairThickness],
          hairMat,
          16,
          10
        );
        bPivot.add(bangMesh);

        springLocks.push({
          pivot: bPivot,
          phase: idx * 0.65,
          amp: 0.024,
          isBang: true
        });
      });

      // LAPIS 4A: Dua Helai Samping Pembingkai Pipi (Cheek-Hugging Side Locks)
      [-1, 1].forEach(side => {
        const sidePivot = new THREE.Group();
        sidePivot.position.set(side * 0.22 * bobVolume, 0.36, 0.16);
        hairRoot.add(sidePivot);

        const pts = [
          [0, 0, 0],
          [side * 0.15 * bobVolume, -0.16, 0.11],
          [side * 0.14 * bobVolume, -0.36, 0.10],
          [side * 0.07 * bobVolume, -0.52, 0.07],
          [side * (0.14 + 0.06 * tipFlick) * bobVolume, -0.61, 0.04]
        ];

        const sideLock = createLenticularHairRibbon(
          pts,
          [0.068 * hairThickness, 0.088 * hairThickness],
          [0.030 * hairThickness, 0.038 * hairThickness],
          hairMat,
          20,
          10
        );
        sidePivot.add(sideLock);

        springLocks.push({
          pivot: sidePivot,
          phase: side === -1 ? 0.3 : 1.8,
          amp: 0.065,
          isSide: true
        });
      });

      // LAPIS 4B: Dua Helai Ahoge Melengkung Halus di Puncak Kepala
      const ahogeConfigs = [
        [
          [0.02, 0.45, 0.02],
          [-0.02, 0.54, 0.01],
          [-0.08, 0.57, -0.01],
          [-0.13, 0.53, -0.02]
        ],
        [
          [0.04, 0.45, 0.00],
          [0.08, 0.52, -0.02],
          [0.14, 0.53, -0.04],
          [0.18, 0.49, -0.05]
        ]
      ];
      ahogeConfigs.forEach((pts, idx) => {
        const ahogePivot = new THREE.Group();
        ahogePivot.position.set(pts[0][0], pts[0][1], pts[0][2]);
        hairRoot.add(ahogePivot);

        const relPts = pts.map(p => [p[0] - pts[0][0], p[1] - pts[0][1], p[2] - pts[0][2]]);
        const ahogeMesh = createLenticularHairRibbon(
          relPts,
          [0.016 * hairThickness, 0.014 * hairThickness],
          [0.012 * hairThickness, 0.010 * hairThickness],
          hairMat,
          12,
          8
        );
        ahogePivot.add(ahogeMesh);

        springLocks.push({
          pivot: ahogePivot,
          phase: idx * 2.1,
          amp: 0.09,
          isAhoge: true
        });
      });

      return { hairRoot, springLocks };
    }
