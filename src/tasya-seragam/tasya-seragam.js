// ============================================================================
// Karakter Tasya Seragam 3D — Pulau Tasya (Three.js r169 Standalone Model)
// BAGIAN 1 dari 3: Tekstur prosedural (A), Hair Ribbon Builder (B), Material PBR (C)
// Standar Koordinat: +Y = Atas (groundY = 0), -Z = Depan Karakter
// Cara pakai di Pulau Tasya:
//   const karakter = createTasyaSeragamCharacter(THREE);
//   scene.add(karakter);
//   // Di dalam animation loop (dt dalam detik, otomatis di-clamp <= 0.05):
//   karakter.userData.update(dt, { mode: 'walk', speed: 1.0 });
//
// CATATAN: Gabungkan Bagian 1 + 2 + 3 (urut) menjadi satu file.
// Fungsi createTasyaSeragamCharacter dibuka di sini dan ditutup di Bagian 3.
// ============================================================================
function createTasyaSeragamCharacter(THREE) {
      function makeDrawingSurface(w, h) {
        if (typeof OffscreenCanvas !== 'undefined') {
          try {
            const oc = new OffscreenCanvas(w, h);
            const ctx = oc.getContext('2d');
            if (ctx) return { surface: oc, ctx };
          } catch (e) {
            // Fallback to DOM canvas
          }
        }
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return { surface: c, ctx: c.getContext('2d') };
      }

      // --------------------------------------------------------------------------
      // A. High-Resolution 1024x1024 Procedural Skin, Dark Brown Hair, Violet Iris,
      //    Crisp White Shirt & Pleated Navy Skirt Textures
      // --------------------------------------------------------------------------
      function createSculptedSkinTexture() {
        const size = 1024;
        const { surface, ctx } = makeDrawingSurface(size, size);

        // Warm porcelain-peach base (#FDECE4) matching the reference illustration
        ctx.fillStyle = '#FDECE4';
        ctx.fillRect(0, 0, size, size);

        const cx = size * 0.5;

        // 1. Subtle hairline / side-bang ambient occlusion
        const hairlineAO = ctx.createLinearGradient(0, size * 0.12, 0, size * 0.40);
        hairlineAO.addColorStop(0.0, 'rgba(208, 148, 134, 0.28)');
        hairlineAO.addColorStop(0.55, 'rgba(222, 166, 152, 0.10)');
        hairlineAO.addColorStop(1.0, 'rgba(253, 236, 228, 0)');
        ctx.fillStyle = hairlineAO;
        ctx.fillRect(0, size * 0.12, size, size * 0.28);

        // 2. Soft under-chin & jawline ambient occlusion
        const chinAO = ctx.createLinearGradient(0, size * 0.72, 0, size * 0.96);
        chinAO.addColorStop(0.0, 'rgba(253, 236, 228, 0)');
        chinAO.addColorStop(0.55, 'rgba(210, 148, 136, 0.24)');
        chinAO.addColorStop(1.0, 'rgba(190, 128, 116, 0.38)');
        ctx.fillStyle = chinAO;
        ctx.fillRect(0, size * 0.72, size, size * 0.24);

        // 3. Soft orbital socket upper shadow
        [-1, 1].forEach(side => {
          const ex = cx + side * size * 0.062;
          const ey = size * 0.485;
          const orbGrad = ctx.createRadialGradient(ex, ey - 10, 6, ex, ey, 52);
          orbGrad.addColorStop(0.0, 'rgba(214, 154, 142, 0.22)');
          orbGrad.addColorStop(1.0, 'rgba(253, 236, 228, 0)');
          ctx.fillStyle = orbGrad;
          ctx.beginPath();
          ctx.arc(ex, ey, 52, 0, Math.PI * 2);
          ctx.fill();
        });

        // 4. Gentle natural rosy-peach cheek blush (subtle & clean like reference)
        [-1, 1].forEach(side => {
          const bx = cx + side * size * 0.086;
          const by = size * 0.562;

          ctx.save();
          ctx.translate(bx, by);
          ctx.scale(1.45, 0.76);
          const blushGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 44);
          blushGrad.addColorStop(0.0, 'rgba(246, 168, 168, 0.30)');
          blushGrad.addColorStop(0.65, 'rgba(250, 190, 188, 0.14)');
          blushGrad.addColorStop(1.0, 'rgba(253, 236, 228, 0)');
          ctx.fillStyle = blushGrad;
          ctx.beginPath();
          ctx.arc(0, 0, 44, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });

        // 5. Delicate nose tip warm specular highlight & subtle sub-nasal shadow
        const noseShadow = ctx.createRadialGradient(cx, size * 0.585, 2, cx, size * 0.585, 18);
        noseShadow.addColorStop(0.0, 'rgba(212, 148, 134, 0.24)');
        noseShadow.addColorStop(1.0, 'rgba(253, 236, 228, 0)');
        ctx.fillStyle = noseShadow;
        ctx.beginPath();
        ctx.arc(cx, size * 0.585, 18, 0, Math.PI * 2);
        ctx.fill();

        const noseSpec = ctx.createRadialGradient(cx, size * 0.558, 1, cx, size * 0.558, 13);
        noseSpec.addColorStop(0.0, 'rgba(255, 252, 248, 0.62)');
        noseSpec.addColorStop(1.0, 'rgba(253, 236, 228, 0)');
        ctx.fillStyle = noseSpec;
        ctx.beginPath();
        ctx.arc(cx, size * 0.558, 13, 0, Math.PI * 2);
        ctx.fill();

        const tex = new THREE.CanvasTexture(surface);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        return tex;
      }

      function createDarkBrownHairTextures() {
        const size = 1024;
        const { surface: colorSurf, ctx } = makeDrawingSurface(size, size);
        const { surface: bumpSurf, ctx: bCtx } = makeDrawingSurface(size, size);
        const { surface: roughSurf, ctx: rCtx } = makeDrawingSurface(size, size);

        // Rich espresso-chestnut dark brown gradient (#2B201E -> #3E2F2C -> #523F3B)
        const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
        baseGrad.addColorStop(0.0, '#281E1C');
        baseGrad.addColorStop(0.28, '#382A27');
        baseGrad.addColorStop(0.66, '#41322E');
        baseGrad.addColorStop(0.90, '#4C3B36');
        baseGrad.addColorStop(1.0, '#594540');
        ctx.fillStyle = baseGrad;
        ctx.fillRect(0, 0, size, size);

        bCtx.fillStyle = '#808080';
        bCtx.fillRect(0, 0, size, size);

        rCtx.fillStyle = '#747474';
        rCtx.fillRect(0, 0, size, size);

        // 1000+ fine silky vertical hair fibers
        for (let i = 0; i < 1020; i++) {
          const x = Math.random() * size;
          const y = Math.random() * size * 0.85;
          const len = 130 + Math.random() * 460;
          const lw = 0.8 + Math.random() * 1.8;
          const wave = (Math.random() - 0.5) * 3.8;
          const mode = i % 3;

          if (mode === 0) {
            ctx.strokeStyle = 'rgba(116, 94, 88, 0.28)';
            bCtx.strokeStyle = 'rgba(212, 212, 212, 0.44)';
            rCtx.strokeStyle = 'rgba(64, 64, 64, 0.42)';
          } else if (mode === 1) {
            ctx.strokeStyle = 'rgba(24, 17, 15, 0.34)';
            bCtx.strokeStyle = 'rgba(68, 68, 68, 0.44)';
            rCtx.strokeStyle = 'rgba(148, 148, 148, 0.36)';
          } else {
            ctx.strokeStyle = 'rgba(84, 66, 61, 0.24)';
            bCtx.strokeStyle = 'rgba(155, 155, 155, 0.34)';
            rCtx.strokeStyle = 'rgba(98, 98, 98, 0.32)';
          }

          [ctx, bCtx, rCtx].forEach(c => {
            c.lineWidth = lw;
            c.beginPath();
            c.moveTo(x, y);
            c.quadraticCurveTo(x + wave, y + len * 0.5, x - wave * 0.5, y + len);
            c.stroke();
          });
        }

        // Subtle silky anime crown sheen halo
        const halo = ctx.createLinearGradient(0, size * 0.24, 0, size * 0.44);
        halo.addColorStop(0.0, 'rgba(148, 124, 116, 0)');
        halo.addColorStop(0.5, 'rgba(148, 124, 116, 0.28)');
        halo.addColorStop(1.0, 'rgba(148, 124, 116, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, size * 0.24, size, size * 0.20);

        const roughHalo = rCtx.createLinearGradient(0, size * 0.22, 0, size * 0.46);
        roughHalo.addColorStop(0.0, 'rgba(55, 55, 55, 0)');
        roughHalo.addColorStop(0.5, 'rgba(38, 38, 38, 0.55)');
        roughHalo.addColorStop(1.0, 'rgba(55, 55, 55, 0)');
        rCtx.fillStyle = roughHalo;
        rCtx.fillRect(0, size * 0.22, size, size * 0.24);

        const map = new THREE.CanvasTexture(colorSurf);
        map.colorSpace = THREE.SRGBColorSpace;
        map.wrapS = map.wrapT = THREE.RepeatWrapping;

        const bumpMap = new THREE.CanvasTexture(bumpSurf);
        bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

        const roughnessMap = new THREE.CanvasTexture(roughSurf);
        roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

        return { map, bumpMap, roughnessMap };
      }

      function createVioletAnimeIrisTexture() {
        const size = 512;
        const { surface, ctx } = makeDrawingSurface(size, size);
        const cx = size * 0.5;
        const cy = size * 0.5;
        const r = size * 0.48;

        // Rich Amethyst / Violet Iris Gradient (#3B2763 -> #6F52A3 -> #9F83D6)
        const baseGrad = ctx.createRadialGradient(cx, cy, r * 0.14, cx, cy, r);
        baseGrad.addColorStop(0.0, '#2C1C4D');
        baseGrad.addColorStop(0.38, '#533B82');
        baseGrad.addColorStop(0.76, '#7659AB');
        baseGrad.addColorStop(0.92, '#483273');
        baseGrad.addColorStop(1.0, '#2B1B4A');
        ctx.fillStyle = baseGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        // Luminous lavender-violet lower crescent glow
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.89, 0, Math.PI * 2);
        ctx.clip();

        const lowerGlow = ctx.createRadialGradient(cx, cy + r * 0.42, 8, cx, cy + r * 0.36, r * 0.68);
        lowerGlow.addColorStop(0.0, 'rgba(220, 202, 255, 0.94)');
        lowerGlow.addColorStop(0.52, 'rgba(167, 140, 224, 0.78)');
        lowerGlow.addColorStop(1.0, 'rgba(114, 85, 166, 0)');
        ctx.fillStyle = lowerGlow;
        ctx.fillRect(0, 0, size, size);

        // Radial iris fiber striations
        for (let i = 0; i < 84; i++) {
          const ang = (i / 84) * Math.PI * 2;
          ctx.strokeStyle = i % 2 === 0
            ? 'rgba(38, 24, 68, 0.25)'
            : 'rgba(232, 218, 255, 0.28)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * (r * 0.26), cy + Math.sin(ang) * (r * 0.26));
          ctx.lineTo(cx + Math.cos(ang) * (r * 0.89), cy + Math.sin(ang) * (r * 0.89));
          ctx.stroke();
        }
        ctx.restore();

        // Deep violet-indigo pupil
        const pupilGrad = ctx.createRadialGradient(cx, cy - 4, 4, cx, cy - 4, r * 0.33);
        pupilGrad.addColorStop(0.0, '#1D1236');
        pupilGrad.addColorStop(0.76, '#36235E');
        pupilGrad.addColorStop(1.0, 'rgba(54, 35, 94, 0)');
        ctx.fillStyle = pupilGrad;
        ctx.beginPath();
        ctx.arc(cx, cy - 4, r * 0.33, 0, Math.PI * 2);
        ctx.fill();

        const tex = new THREE.CanvasTexture(surface);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        return tex;
      }

      function createScleraTexture() {
        const size = 256;
        const { surface, ctx } = makeDrawingSurface(size, size);

        const grad = ctx.createLinearGradient(0, 0, 0, size);
        grad.addColorStop(0.0, '#cfc8d9');
        grad.addColorStop(0.28, '#f1eff5');
        grad.addColorStop(0.56, '#ffffff');
        grad.addColorStop(1.0, '#fcfbfd');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);

        const tex = new THREE.CanvasTexture(surface);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        return tex;
      }

      function createWhiteShirtPoplinTexture() {
        const size = 512;
        const { surface, ctx } = makeDrawingSurface(size, size);

        // Crisp soft off-white poplin shirt (#F4F5F8)
        ctx.fillStyle = '#F4F5F8';
        ctx.fillRect(0, 0, size, size);

        // Fine cotton poplin weave lines
        ctx.strokeStyle = 'rgba(203, 210, 224, 0.18)';
        ctx.lineWidth = 1;
        for (let i = 0; i < size; i += 4) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, size);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, i);
          ctx.lineTo(size, i);
          ctx.stroke();
        }

        const tex = new THREE.CanvasTexture(surface);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(3, 3);
        return tex;
      }

      function createNavyPleatedSkirtTexture() {
        const size = 1024;
        const { surface, ctx } = makeDrawingSurface(size, size);

        // Deep navy wool-serge skirt base (#242D47)
        ctx.fillStyle = '#242D47';
        ctx.fillRect(0, 0, size, size);

        // 18 Crisp vertical pleat shadow & ridge bands matching the 18 radial pleats
        const pleats = 18;
        const bandW = size / pleats;
        for (let p = 0; p < pleats; p++) {
          const x0 = p * bandW;
          const grad = ctx.createLinearGradient(x0, 0, x0 + bandW, 0);
          grad.addColorStop(0.00, '#161D30');
          grad.addColorStop(0.22, '#2B3654');
          grad.addColorStop(0.55, '#242D47');
          grad.addColorStop(0.86, '#1B2338');
          grad.addColorStop(1.00, '#13192B');
          ctx.fillStyle = grad;
          ctx.fillRect(x0, 0, bandW + 0.5, size);
        }

        // Subtle horizontal hem stitch line near bottom
        ctx.strokeStyle = 'rgba(16, 22, 38, 0.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, size * 0.965);
        ctx.lineTo(size, size * 0.965);
        ctx.stroke();

        const tex = new THREE.CanvasTexture(surface);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        return tex;
      }

      // --------------------------------------------------------------------------
      // B. Custom Silky Tapered Hair Ribbon Builder (Twist-Free Flat-Oval Sweep)
      // --------------------------------------------------------------------------
      function createTaperedHairRibbon(
        curvePoints,
        widthProfile,
        thicknessProfile,
        material,
        tubularSegs = 24,
        radialSegs = 12
      ) {
        const curve = new THREE.CatmullRomCurve3(curvePoints);
        const positions = [];
        const normals = [];
        const uvs = [];
        const indices = [];

        const evalWidth = typeof widthProfile === 'function'
          ? widthProfile
          : (t) => {
              const rootEase = Math.sin(Math.min(1, t * 5.0) * (Math.PI * 0.5));
              const tipTaper = Math.pow(Math.max(0, 1 - t), 0.72);
              return THREE.MathUtils.lerp(widthProfile[1], widthProfile[0], tipTaper) * (0.78 + 0.22 * rootEase);
            };

        const evalThickness = typeof thicknessProfile === 'function'
          ? thicknessProfile
          : (t) => {
              const rootEase = Math.sin(Math.min(1, t * 5.0) * (Math.PI * 0.5));
              const tipTaper = Math.pow(Math.max(0, 1 - t), 0.76);
              return THREE.MathUtils.lerp(thicknessProfile[1], thicknessProfile[0], tipTaper) * (0.78 + 0.22 * rootEase);
            };

        let prevNormal = null;
        const tangent = new THREE.Vector3();
        const outward = new THREE.Vector3();
        const binormal = new THREE.Vector3();
        const normal = new THREE.Vector3();
        const vertex = new THREE.Vector3();
        const vNorm = new THREE.Vector3();

        for (let i = 0; i <= tubularSegs; i++) {
          const t = i / tubularSegs;
          const pt = curve.getPointAt(t);
          curve.getTangentAt(t, tangent).normalize();

          outward.set(pt.x, (pt.y - 0.02) * 0.35, pt.z - 0.01);
          if (outward.lengthSq() < 1e-6) outward.set(0, 0, -1);
          outward.normalize();

          normal.copy(outward).addScaledVector(tangent, -outward.dot(tangent));
          if (normal.lengthSq() < 1e-5) {
            normal.set(0, 0, 1).addScaledVector(tangent, -tangent.z);
          }
          normal.normalize();

          if (prevNormal && normal.dot(prevNormal) < 0) {
            normal.negate();
          }
          prevNormal = normal.clone();

          binormal.crossVectors(tangent, normal).normalize();

          const halfW = Math.max(0.0005, evalWidth(t) * 0.5);
          const halfT = Math.max(0.0004, evalThickness(t) * 0.5);

          for (let j = 0; j <= radialSegs; j++) {
            const theta = (j / radialSegs) * Math.PI * 2;
            const cos = Math.cos(theta);
            const sin = Math.sin(theta);

            const camber = sin > 0 ? 1.18 : 0.85;
            const localW = halfW * cos;
            const localT = halfT * sin * camber;

            vertex.copy(pt)
              .addScaledVector(binormal, localW)
              .addScaledVector(normal, localT);

            vNorm.set(0, 0, 0)
              .addScaledVector(binormal, cos / halfW)
              .addScaledVector(normal, (sin * camber) / halfT);
            if (vNorm.lengthSq() < 1e-8) vNorm.copy(normal);
            vNorm.normalize();

            positions.push(vertex.x, vertex.y, vertex.z);
            normals.push(vNorm.x, vNorm.y, vNorm.z);
            uvs.push(j / radialSegs, t);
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
        geo.computeVertexNormals();

        const mesh = new THREE.Mesh(geo, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        return mesh;
      }

      // --------------------------------------------------------------------------
      // C. PBR Materials (Porcelain Skin, Silky Dark Brown Hair, Violet Eyes,
      //    Crisp White Shirt, Pleated Navy Skirt, Black Socks & Penny Loafers)
      // --------------------------------------------------------------------------
      const skinTex = createSculptedSkinTexture();
      const hairTex = createDarkBrownHairTextures();
      const irisTex = createVioletAnimeIrisTexture();
      const scleraTex = createScleraTexture();
      const shirtTex = createWhiteShirtPoplinTexture();
      const skirtTex = createNavyPleatedSkirtTexture();

      const skinMat = new THREE.MeshPhysicalMaterial({
        map: skinTex,
        color: 0xffffff,
        roughness: 0.48,
        metalness: 0.0,
        sheen: 0.34,
        sheenRoughness: 0.60,
        sheenColor: new THREE.Color(0xffcbb8)
      });

      const bodySkinMat = new THREE.MeshPhysicalMaterial({
        color: 0xfdece4,
        roughness: 0.50,
        metalness: 0.0,
        sheen: 0.32,
        sheenRoughness: 0.62,
        sheenColor: new THREE.Color(0xffcbb8)
      });

      const scleraMat = new THREE.MeshPhysicalMaterial({
        map: scleraTex,
        roughness: 0.14,
        clearcoat: 0.78,
        clearcoatRoughness: 0.08
      });

      const irisMat = new THREE.MeshPhysicalMaterial({
        map: irisTex,
        roughness: 0.07,
        metalness: 0.02,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04
      });

      const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const lashMat = new THREE.MeshStandardMaterial({ color: 0x2d1f1c, roughness: 0.38 });
      const browMat = new THREE.MeshStandardMaterial({ color: 0x483630, roughness: 0.46 });
      const mouthLineMat = new THREE.MeshStandardMaterial({ color: 0xb86e6c, roughness: 0.44 });
      const mouthInnerMat = new THREE.MeshStandardMaterial({ color: 0xc95a6b, roughness: 0.54 });
      const teethMat = new THREE.MeshStandardMaterial({ color: 0xfff9fa, roughness: 0.34 });
      const tongueMat = new THREE.MeshStandardMaterial({ color: 0xff94a8, roughness: 0.46 });

      // Silky Espresso-Chestnut Dark Brown Hair Materials
      const hairSilkyMat = new THREE.MeshPhysicalMaterial({
        map: hairTex.map,
        bumpMap: hairTex.bumpMap,
        bumpScale: 0.005,
        roughnessMap: hairTex.roughnessMap,
        color: 0xffffff,
        roughness: 0.40,
        metalness: 0.02,
        sheen: 0.72,
        sheenColor: new THREE.Color(0x9e827a),
        sheenRoughness: 0.36,
        clearcoat: 0.24,
        clearcoatRoughness: 0.26
      });

      const hairHighlightMat = new THREE.MeshPhysicalMaterial({
        map: hairTex.map,
        bumpMap: hairTex.bumpMap,
        bumpScale: 0.004,
        roughnessMap: hairTex.roughnessMap,
        color: 0xd4beb8,
        roughness: 0.38,
        metalness: 0.02,
        sheen: 0.76,
        sheenColor: new THREE.Color(0xb89c94),
        sheenRoughness: 0.34,
        clearcoat: 0.26,
        clearcoatRoughness: 0.24
      });

      const hairShadowUnderMat = new THREE.MeshPhysicalMaterial({
        map: hairTex.map,
        color: 0x261c1a,
        roughness: 0.54,
        metalness: 0.01,
        sheen: 0.35,
        sheenColor: new THREE.Color(0x523f3b)
      });

      // White Collared Button-Up Shirt Materials
      const shirtWhiteMat = new THREE.MeshStandardMaterial({
        map: shirtTex,
        color: 0xffffff,
        roughness: 0.70,
        metalness: 0.02
      });

      const shirtSeamMat = new THREE.MeshStandardMaterial({
        map: shirtTex,
        color: 0xe3e7ef,
        roughness: 0.76,
        metalness: 0.02
      });

      const pearlButtonMat = new THREE.MeshPhysicalMaterial({
        color: 0xe2e7f0,
        roughness: 0.26,
        metalness: 0.08,
        clearcoat: 0.65
      });

      // Navy Blue Pleated Skirt Material (#242D47)
      const navySkirtMat = new THREE.MeshStandardMaterial({
        map: skirtTex,
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.03,
        side: THREE.DoubleSide
      });

      const navySkirtInnerMat = new THREE.MeshStandardMaterial({
        color: 0x161d30,
        roughness: 0.85
      });

      // Short Black Socks & Black Penny Loafers Materials
      const blackSockMat = new THREE.MeshStandardMaterial({
        color: 0x26272d,
        roughness: 0.82,
        metalness: 0.02
      });

      const loaferLeatherMat = new THREE.MeshPhysicalMaterial({
        color: 0x222126,
        roughness: 0.34,
        metalness: 0.06,
        clearcoat: 0.32,
        clearcoatRoughness: 0.24
      });

      const loaferStitchMat = new THREE.MeshStandardMaterial({
        color: 0x3b3a42,
        roughness: 0.55
      });

      const loaferSoleMat = new THREE.MeshStandardMaterial({
        color: 0x17161a,
        roughness: 0.72
      });

      const loaferBuckleMat = new THREE.MeshStandardMaterial({
        color: 0xb8964a,
        roughness: 0.32,
        metalness: 0.78
      });

// ===== AKHIR BAGIAN 1 — lanjut ke tasya_part2_body_clothes.js =====
// ===== BAGIAN 2 dari 3 — lanjutan dari tasya_part1_textures_materials.js =====
// Isi: Root hierarchy, rok plisket, kaki + kaos kaki + loafer (D),
//      kemeja putih (E), tangan 5 jari + lengan kemeja (F).
// Variabel dari Bagian 1 (material, texture, createTaperedHairRibbon) harus sudah ada.

      // --------------------------------------------------------------------------
      // D. Root Hierarchy, Knee-Length Navy Pleated Skirt, Slender Legs & Loafers
      // --------------------------------------------------------------------------
      const root = new THREE.Group();
      const rig = new THREE.Group();
      root.add(rig);

      const hips = new THREE.Group();
      hips.position.y = 0.84;
      rig.add(hips);

      // High-waisted Navy Blue Knee-Length Pleated Skirt (#242D47) with 18 Crisp Pleats
      const skirtPivot = new THREE.Group();
      skirtPivot.position.y = 0.036;
      hips.add(skirtPivot);

      const skirtHeight = 0.385; // reaches gracefully to knee level (~y = 0.45)
      const skirtGeo = new THREE.CylinderGeometry(0.145, 0.236, skirtHeight, 90, 10, true);
      const sPos = skirtGeo.attributes.position;
      const sv = new THREE.Vector3();
      const pleatCount = 18;

      for (let i = 0; i < sPos.count; i++) {
        sv.fromBufferAttribute(sPos, i);
        const ang = Math.atan2(sv.z, sv.x);
        const tDrop = (skirtHeight * 0.5 - sv.y) / skirtHeight; // 0 at waist, 1 at knee hem

        // Crisp knife-pleat sawtooth profile
        const phase = ((ang / (Math.PI * 2)) * pleatCount + 10) % 1;
        const knifePleat = phase < 0.72
          ? (phase / 0.72) * 2 - 1
          : 1 - ((phase - 0.72) / 0.28) * 2;

        const pleatDepth = 0.0095 * (0.35 + tDrop * 0.85);
        const radialMultiplier = 1.0 + knifePleat * pleatDepth * 3.8;

        sv.x *= radialMultiplier * 1.05;
        sv.z *= radialMultiplier * 0.88;
        sPos.setXYZ(i, sv.x, sv.y, sv.z);
      }
      skirtGeo.computeVertexNormals();

      const skirtMesh = new THREE.Mesh(skirtGeo, navySkirtMat);
      skirtMesh.position.y = -skirtHeight * 0.5;
      skirtMesh.castShadow = true;
      skirtMesh.receiveShadow = true;
      skirtPivot.add(skirtMesh);

      // Inner dark navy under-skirt shell
      const innerSkirt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.140, 0.190, skirtHeight * 0.90, 28),
        navySkirtInnerMat
      );
      innerSkirt.position.y = -skirtHeight * 0.45;
      innerSkirt.scale.set(1.02, 1.0, 0.84);
      skirtPivot.add(innerSkirt);

      // Slender Teenage Legs, Short Black Ankle Socks & Glossy Black Penny Loafers
      function buildTeenageLeg(sideSign) {
        const legPivot = new THREE.Group();
        legPivot.position.set(sideSign * 0.076, -0.03, 0);

        // Upper thigh
        const thighGeo = new THREE.CylinderGeometry(0.062, 0.049, 0.255, 20);
        const thighMesh = new THREE.Mesh(thighGeo, bodySkinMat);
        thighMesh.position.y = -0.250;
        thighMesh.castShadow = true;
        thighMesh.receiveShadow = true;
        legPivot.add(thighMesh);

        // Smooth knee joint
        const kneeGeo = new THREE.SphereGeometry(0.049, 16, 14);
        kneeGeo.scale(0.96, 1.05, 1.02);
        const kneeMesh = new THREE.Mesh(kneeGeo, bodySkinMat);
        kneeMesh.position.y = -0.378;
        legPivot.add(kneeMesh);

        // Slender lower calf & ankle
        const calfGeo = new THREE.CylinderGeometry(0.049, 0.035, 0.270, 20);
        const calfMesh = new THREE.Mesh(calfGeo, bodySkinMat);
        calfMesh.position.y = -0.512;
        calfMesh.castShadow = true;
        calfMesh.receiveShadow = true;
        legPivot.add(calfMesh);

        // Short Black Ankle Sock (#26272D) rising cleanly above loafer collar
        const sockHeight = 0.095;
        const sockGeo = new THREE.CylinderGeometry(0.039, 0.036, sockHeight, 20);
        const sockMesh = new THREE.Mesh(sockGeo, blackSockMat);
        sockMesh.position.y = -0.688;
        sockMesh.castShadow = true;
        legPivot.add(sockMesh);

        const sockRibGeo = new THREE.TorusGeometry(0.039, 0.0055, 8, 20);
        sockRibGeo.rotateX(Math.PI / 2);
        const sockRib = new THREE.Mesh(sockRibGeo, blackSockMat);
        sockRib.position.y = -0.642;
        legPivot.add(sockRib);

        // Glossy Black Leather Penny Loafer (#222126) resting cleanly at groundY = 0
        const shoeGroup = new THREE.Group();
        shoeGroup.position.set(0, -0.735, -0.026);

        // Low-profile dark outsole & slight heel block
        const soleGeo = new THREE.BoxGeometry(0.090, 0.016, 0.212);
        const soleMesh = new THREE.Mesh(soleGeo, loaferSoleMat);
        soleMesh.position.set(0, -0.067, -0.012);
        soleMesh.castShadow = true;
        soleMesh.receiveShadow = true;
        shoeGroup.add(soleMesh);

        const heelGeo = new THREE.BoxGeometry(0.086, 0.012, 0.064);
        const heelMesh = new THREE.Mesh(heelGeo, loaferSoleMat);
        heelMesh.position.set(0, -0.056, 0.058);
        shoeGroup.add(heelMesh);

        // Rounded toe cap outsole
        const soleTipGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.016, 18);
        const soleTip = new THREE.Mesh(soleTipGeo, loaferSoleMat);
        soleTip.position.set(0, -0.067, -0.106);
        shoeGroup.add(soleTip);

        // Main black leather loafer body
        const upperGeo = new THREE.CapsuleGeometry(0.043, 0.092, 8, 18);
        upperGeo.rotateX(Math.PI / 2);
        upperGeo.scale(1.02, 0.74, 1.0);
        const upperMesh = new THREE.Mesh(upperGeo, loaferLeatherMat);
        upperMesh.position.set(0, -0.038, -0.020);
        upperMesh.castShadow = true;
        shoeGroup.add(upperMesh);

        // Almond-rounded loafer toe box
        const toeGeo = new THREE.SphereGeometry(0.044, 18, 14);
        toeGeo.scale(1.02, 0.68, 1.16);
        const toeMesh = new THREE.Mesh(toeGeo, loaferLeatherMat);
        toeMesh.position.set(0, -0.040, -0.086);
        toeMesh.castShadow = true;
        shoeGroup.add(toeMesh);

        // Raised stitched moccasin vamp apron ridge on top of forefoot
        const vampApronCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.028, -0.024, -0.048),
          new THREE.Vector3(-0.026, -0.028, -0.092),
          new THREE.Vector3( 0.000, -0.030, -0.108),
          new THREE.Vector3( 0.026, -0.028, -0.092),
          new THREE.Vector3( 0.028, -0.024, -0.048)
        ]);
        const vampApronGeo = new THREE.TubeGeometry(vampApronCurve, 18, 0.0024, 6, false);
        shoeGroup.add(new THREE.Mesh(vampApronGeo, loaferStitchMat));

        // Leather loafer collar trim
        const collarGeo = new THREE.TorusGeometry(0.040, 0.0085, 10, 20);
        collarGeo.rotateX(Math.PI / 2 - 0.16);
        const collarMesh = new THREE.Mesh(collarGeo, loaferLeatherMat);
        collarMesh.position.set(0, -0.014, 0.016);
        shoeGroup.add(collarMesh);

        // Classic penny-loafer instep saddle strap + small metallic side buckle
        const strapGeo = new THREE.BoxGeometry(0.092, 0.015, 0.032);
        const strapMesh = new THREE.Mesh(strapGeo, loaferLeatherMat);
        strapMesh.position.set(0, -0.020, -0.042);
        strapMesh.rotation.x = 0.16;
        shoeGroup.add(strapMesh);

        const buckleGeo = new THREE.TorusGeometry(0.0075, 0.0020, 6, 12);
        const buckleMesh = new THREE.Mesh(buckleGeo, loaferBuckleMat);
        buckleMesh.position.set(sideSign * 0.046, -0.022, -0.042);
        buckleMesh.rotation.y = Math.PI / 2;
        shoeGroup.add(buckleMesh);

        legPivot.add(shoeGroup);
        return legPivot;
      }

      const leftLeg = buildTeenageLeg(-1);
      const rightLeg = buildTeenageLeg(1);
      hips.add(leftLeg, rightLeg);

      // --------------------------------------------------------------------------
      // E. Crisp White Long-Sleeve Collared Button-Up Shirt (#F4F5F8)
      //    With Folded Pointed Collar, 6 Pearl Buttons & Bottom Front Hem Split
      // --------------------------------------------------------------------------
      const torso = new THREE.Group();
      torso.position.y = 0.01;
      hips.add(torso);

      // Tailored shirt torso with subtle waist taper & untucked hip flare
      const torsoGeo = new THREE.CylinderGeometry(0.140, 0.162, 0.415, 36, 16);
      const tPos = torsoGeo.attributes.position;
      const tv = new THREE.Vector3();
      for (let i = 0; i < tPos.count; i++) {
        tv.fromBufferAttribute(tPos, i);
        const ny = (tv.y + 0.2075) / 0.415; // 0 at bottom shirt hem, 1 at collar
        const waistCurve = -Math.exp(-Math.pow((ny - 0.40) / 0.22, 2)) * 0.068;
        const chestCurve = Math.exp(-Math.pow((ny - 0.70) / 0.20, 2)) * 0.072;
        const hemFlare = Math.exp(-Math.pow(ny / 0.18, 2)) * 0.042;

        tv.x *= 1.06 + waistCurve + hemFlare;
        tv.z *= 0.78 + waistCurve * 0.5 + hemFlare * 0.7;

        if (tv.z < 0) {
          tv.z -= chestCurve * 0.26 * Math.cos((tv.x / 0.16) * Math.PI * 0.5);

          // Subtle inverted-V open split at bottom front center hem over the navy skirt
          if (ny < 0.18 && Math.abs(tv.x) < 0.045) {
            const splitT = (0.18 - ny) / 0.18;
            const centerProximity = 1.0 - Math.abs(tv.x) / 0.045;
            tv.y += splitT * centerProximity * 0.034;
          }
        }
        tPos.setXYZ(i, tv.x, tv.y, tv.z);
      }
      torsoGeo.computeVertexNormals();

      const torsoMesh = new THREE.Mesh(torsoGeo, shirtWhiteMat);
      torsoMesh.position.y = 0.198;
      torsoMesh.castShadow = true;
      torsoMesh.receiveShadow = true;
      torso.add(torsoMesh);

      // Vertical center front button placket (#E3E7EF seam strip)
      const placketCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.395, -0.104),
        new THREE.Vector3(0, 0.285, -0.130),
        new THREE.Vector3(0, 0.165, -0.120),
        new THREE.Vector3(0, 0.032, -0.132)
      ]);
      const placketGeo = new THREE.TubeGeometry(placketCurve, 20, 0.0085, 8, false);
      placketGeo.scale(1.25, 1.0, 0.35);
      torso.add(new THREE.Mesh(placketGeo, shirtSeamMat));

      // 6 Small Pearl-White Buttons evenly spaced down the front placket
      const buttonCoords = [
        { y: 0.372, z: -0.112 },
        { y: 0.312, z: -0.128 },
        { y: 0.252, z: -0.129 },
        { y: 0.192, z: -0.123 },
        { y: 0.132, z: -0.122 },
        { y: 0.072, z: -0.129 }
      ];
      buttonCoords.forEach(b => {
        const btnGeo = new THREE.CylinderGeometry(0.0042, 0.0042, 0.0030, 12);
        btnGeo.rotateX(Math.PI / 2);
        const btn = new THREE.Mesh(btnGeo, pearlButtonMat);
        btn.position.set(0, b.y, b.z);
        torso.add(btn);
      });

      // Stand-up Shirt Collar Band + Two Folded Pointed Collar Flaps (Kerah Kemeja)
      const collarBandGeo = new THREE.TorusGeometry(0.074, 0.015, 12, 28);
      collarBandGeo.rotateX(Math.PI / 2 - 0.18);
      const collarBand = new THREE.Mesh(collarBandGeo, shirtSeamMat);
      collarBand.position.set(0, 0.402, -0.006);
      collarBand.castShadow = true;
      torso.add(collarBand);

      [-1, 1].forEach(side => {
        const flapShape = new THREE.Shape();
        flapShape.moveTo(0, 0.022);
        flapShape.lineTo(side * 0.056, 0.012);
        flapShape.lineTo(side * 0.044, -0.032);
        flapShape.lineTo(side * 0.006, -0.016);
        flapShape.closePath();

        const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
          depth: 0.005,
          bevelEnabled: true,
          bevelSegments: 2,
          steps: 1,
          bevelSize: 0.0015,
          bevelThickness: 0.0015
        });
        const flapMesh = new THREE.Mesh(flapGeo, shirtWhiteMat);
        flapMesh.position.set(side * 0.012, 0.394, -0.088);
        flapMesh.rotation.set(-0.28, -side * 0.42, side * 0.14);
        flapMesh.castShadow = true;
        torso.add(flapMesh);
      });

      // --------------------------------------------------------------------------
      // F. Articulated 5-Finger Hands & Tailored White Shirt Sleeves with Cuffs
      // --------------------------------------------------------------------------
      function buildArticulatedHand(sideSign) {
        const handPivot = new THREE.Group();

        const palmGeo = new THREE.BoxGeometry(0.042, 0.052, 0.019, 4, 4, 3);
        const pPos = palmGeo.attributes.position;
        const pv = new THREE.Vector3();
        for (let i = 0; i < pPos.count; i++) {
          pv.fromBufferAttribute(pPos, i);
          const tKnuckle = 0.5 - pv.y / 0.052;
          const widthScale = 0.76 + tKnuckle * 0.34;
          const thickScale = 1.0 - Math.abs(pv.x / 0.021) * 0.24;
          pv.x *= widthScale;
          pv.z *= thickScale;
          pv.x -= sideSign * Math.pow(pv.z / 0.010, 2) * 0.0024;
          pPos.setXYZ(i, pv.x, pv.y, pv.z);
        }
        palmGeo.computeVertexNormals();

        const palmMesh = new THREE.Mesh(palmGeo, bodySkinMat);
        palmMesh.position.y = -0.025;
        palmMesh.castShadow = true;
        handPivot.add(palmMesh);

        const thenarGeo = new THREE.SphereGeometry(0.0125, 12, 10);
        thenarGeo.scale(0.95, 1.35, 0.85);
        const thenarMesh = new THREE.Mesh(thenarGeo, bodySkinMat);
        thenarMesh.position.set(-sideSign * 0.012, -0.028, -0.006);
        handPivot.add(thenarMesh);

        function createTwoSegmentFinger(radius, len1, len2) {
          const baseJoint = new THREE.Group();

          const seg1Geo = new THREE.CapsuleGeometry(radius, len1, 6, 10);
          const seg1 = new THREE.Mesh(seg1Geo, bodySkinMat);
          seg1.position.y = -len1 * 0.5;
          seg1.castShadow = true;
          baseJoint.add(seg1);

          const midJoint = new THREE.Group();
          midJoint.position.y = -len1;
          baseJoint.add(midJoint);

          const seg2Geo = new THREE.CapsuleGeometry(radius * 0.86, len2, 6, 10);
          const seg2 = new THREE.Mesh(seg2Geo, bodySkinMat);
          seg2.position.y = -len2 * 0.5;
          seg2.castShadow = true;
          midJoint.add(seg2);

          return { baseJoint, midJoint };
        }

        const thumb = createTwoSegmentFinger(0.0065, 0.017, 0.014);
        thumb.baseJoint.position.set(-sideSign * 0.021, -0.027, -0.007);
        thumb.baseJoint.rotation.z = -sideSign * 0.58;
        thumb.baseJoint.rotation.x = 0.32;
        thumb.midJoint.rotation.z = sideSign * 0.28;
        handPivot.add(thumb.baseJoint);

        const fingerSpecs = [
          { xOff: -sideSign * 0.0170, r: 0.0058, l1: 0.019, l2: 0.015, splay: -sideSign * 0.05 },
          { xOff: -sideSign * 0.0055, r: 0.0062, l1: 0.022, l2: 0.017, splay: -sideSign * 0.01 },
          { xOff:  sideSign * 0.0060, r: 0.0056, l1: 0.019, l2: 0.015, splay:  sideSign * 0.03 },
          { xOff:  sideSign * 0.0170, r: 0.0048, l1: 0.014, l2: 0.012, splay:  sideSign * 0.07 }
        ];

        const fingers = fingerSpecs.map(spec => {
          const f = createTwoSegmentFinger(spec.r, spec.l1, spec.l2);
          f.baseJoint.position.set(spec.xOff, -0.049, 0);
          f.baseJoint.rotation.z = spec.splay;
          f.baseSplay = spec.splay;
          handPivot.add(f.baseJoint);
          return f;
        });

        function setHandPose(curlAmount, spreadAmount) {
          const baseCurl = -sideSign * curlAmount * 0.64;
          const midCurl = -sideSign * curlAmount * 0.78;

          fingers.forEach((f, idx) => {
            const stagger = 1 + idx * 0.08;
            f.baseJoint.rotation.z = f.baseSplay * (1 + spreadAmount * 2.2) + baseCurl * stagger;
            f.midJoint.rotation.z = midCurl * stagger;
          });

          thumb.baseJoint.rotation.z = -sideSign * (0.58 + spreadAmount * 0.24 - curlAmount * 0.18);
          thumb.midJoint.rotation.z = sideSign * (0.28 + curlAmount * 0.34);
        }

        setHandPose(0.28, 0.0);
        return { handPivot, setHandPose };
      }

      function buildShirtArm(sideSign) {
        const armPivot = new THREE.Group();
        armPivot.position.set(sideSign * 0.168, 0.354, 0);

        const shoulderGeo = new THREE.SphereGeometry(0.050, 18, 16);
        const shoulderMesh = new THREE.Mesh(shoulderGeo, shirtWhiteMat);
        shoulderMesh.castShadow = true;
        armPivot.add(shoulderMesh);

        const sleeveGeo = new THREE.CylinderGeometry(0.044, 0.048, 0.365, 18);
        const sleeveMesh = new THREE.Mesh(sleeveGeo, shirtWhiteMat);
        sleeveMesh.position.y = -0.182;
        sleeveMesh.castShadow = true;
        armPivot.add(sleeveMesh);

        // Buttoned Shirt Wrist Cuff (Manset Kemeja)
        const cuffGeo = new THREE.CylinderGeometry(0.042, 0.039, 0.042, 18);
        const cuffMesh = new THREE.Mesh(cuffGeo, shirtSeamMat);
        cuffMesh.position.y = -0.380;
        cuffMesh.castShadow = true;
        armPivot.add(cuffMesh);

        const cuffBtnGeo = new THREE.CylinderGeometry(0.0036, 0.0036, 0.003, 10);
        cuffBtnGeo.rotateZ(Math.PI / 2);
        const cuffBtn = new THREE.Mesh(cuffBtnGeo, pearlButtonMat);
        cuffBtn.position.set(sideSign * 0.041, -0.380, 0.012);
        armPivot.add(cuffBtn);

        const hand = buildArticulatedHand(sideSign);
        hand.handPivot.position.y = -0.400;
        armPivot.add(hand.handPivot);

        return { armPivot, hand };
      }

      const rightArm = buildShirtArm(1);
      const leftArm = buildShirtArm(-1);
      torso.add(rightArm.armPivot, leftArm.armPivot);

// ===== AKHIR BAGIAN 2 — lanjut ke tasya_part3_head_hair_animation.js =====
// ===== BAGIAN 3 dari 3 — lanjutan dari tasya_part2_body_clothes.js =====
// Isi: Kepala & wajah 3D (G), rambut berlapis (H), controller animasi (I),
//      dan penutup fungsi createTasyaSeragamCharacter.
// Variabel dari Bagian 1 & 2 (torso, rig, leftLeg, rightLeg, skirtPivot, dst) harus sudah ada.

      // --------------------------------------------------------------------------
      // G. DEEP 3D SCULPTED ANIME HEAD & FACE (40x40x40 Quad-Sphere, Full Z-Depth)
      // --------------------------------------------------------------------------
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.402, -0.004);
      torso.add(headGroup);

      // Graceful slender neck
      const neckGeo = new THREE.CylinderGeometry(0.040, 0.048, 0.105, 22);
      const neckMesh = new THREE.Mesh(neckGeo, bodySkinMat);
      neckMesh.position.set(0, 0.038, 0.010);
      neckMesh.castShadow = true;
      headGroup.add(neckMesh);

      function evaluateSculptedHeadPoint(dir) {
        let x = dir.x * 0.115;
        let y = dir.y * 0.132;
        let z = dir.z * 0.123;

        // Soft rounded 3D cheek volume
        const cheekYBand = Math.exp(-Math.pow((y + 0.022) / 0.038, 2));
        x *= 1.0 + cheekYBand * 0.042;

        // Smooth temple-to-jaw transition & soft-V tapering chin
        if (y < -0.024) {
          const jawT = THREE.MathUtils.clamp((-0.024 - y) / 0.108, 0, 1);
          const smoothJaw = jawT * jawT * (3 - 2 * jawT);
          x *= 1.0 - smoothJaw * 0.29;
          z *= 1.0 - smoothJaw * 0.16;
        }

        // Authentic 3D Facial Contours on the Front (-Z) Hemisphere
        if (dir.z < 0) {
          const frontWeight = Math.pow(-dir.z, 1.2);

          // Rounded forehead curving smoothly into subtle brow ridge
          const browRidge = Math.exp(-Math.pow((y - 0.027) / 0.014, 2)) *
                            Math.exp(-Math.pow(x / 0.072, 2));
          z -= browRidge * 0.0052;

          // Gently recessed orbital eye sockets
          const socketL = Math.exp(-((x + 0.044) * (x + 0.044)) / (2 * 0.020 * 0.020) -
                                    ((y - 0.002) * (y - 0.002)) / (2 * 0.018 * 0.018));
          const socketR = Math.exp(-((x - 0.044) * (x - 0.044)) / (2 * 0.020 * 0.020) -
                                    ((y - 0.002) * (y - 0.002)) / (2 * 0.018 * 0.018));
          z += (socketL + socketR) * 0.0082;

          // Forward 3D cheek puff
          const cheekPuffL = Math.exp(-((x + 0.055) * (x + 0.055)) / (2 * 0.026 * 0.026) -
                                      ((y + 0.026) * (y + 0.026)) / (2 * 0.024 * 0.024));
          const cheekPuffR = Math.exp(-((x - 0.055) * (x - 0.055)) / (2 * 0.026 * 0.026) -
                                      ((y + 0.026) * (y + 0.026)) / (2 * 0.024 * 0.024));
          z -= (cheekPuffL + cheekPuffR) * 0.0068;

          // Delicate 3D nasal bridge & projecting nose tip
          const bridgeBand = y <= 0.012 && y >= -0.028
            ? THREE.MathUtils.smoothstep(0.012 - y, 0, 0.036) * Math.exp(-Math.pow((y + 0.024) / 0.022, 2))
            : 0;
          const bridgeWidth = Math.exp(-Math.pow(x / 0.011, 2));
          const noseTip = Math.exp(-(x * x) / (2 * 0.0084 * 0.0084) -
                                   ((y + 0.026) * (y + 0.026)) / (2 * 0.0078 * 0.0078));
          z -= (bridgeBand * bridgeWidth * 0.0086 + noseTip * 0.0115);

          // Subtle lip & rounded chin contour
          const upperLip = Math.exp(-(x * x) / (2 * 0.018 * 0.018) -
                                    ((y + 0.051) * (y + 0.051)) / (2 * 0.0065 * 0.0065));
          const mouthDip = Math.exp(-(x * x) / (2 * 0.019 * 0.019) -
                                    ((y + 0.060) * (y + 0.060)) / (2 * 0.0065 * 0.0065));
          const lowerLip = Math.exp(-(x * x) / (2 * 0.016 * 0.016) -
                                    ((y + 0.070) * (y + 0.070)) / (2 * 0.0065 * 0.0065));
          const chinProj = Math.exp(-(x * x) / (2 * 0.023 * 0.023) -
                                    ((y + 0.098) * (y + 0.098)) / (2 * 0.015 * 0.015));

          z -= (upperLip * 0.0052 - mouthDip * 0.0038 + lowerLip * 0.0050 + chinProj * 0.0088) * frontWeight;
        }

        // Natural nape tuck into neck socket
        if (dir.z > 0 && y < -0.045) {
          const napeT = THREE.MathUtils.clamp((-0.045 - y) / 0.087, 0, 1);
          const backMask = Math.pow(dir.z, 1.2);
          z *= 1.0 - napeT * napeT * 0.34 * backMask;
        }

        return new THREE.Vector3(x, y, z);
      }

      const headGeo = new THREE.BoxGeometry(1, 1, 1, 40, 40, 40);
      const hPos = headGeo.attributes.position;
      const hUv = headGeo.attributes.uv;
      const hv = new THREE.Vector3();

      for (let i = 0; i < hPos.count; i++) {
        hv.fromBufferAttribute(hPos, i).normalize();
        const sculpted = evaluateSculptedHeadPoint(hv);
        hPos.setXYZ(i, sculpted.x, sculpted.y, sculpted.z);

        const azimuth = Math.atan2(hv.x, -hv.z);
        const u = 0.5 + azimuth / (Math.PI * 2);
        const v = 0.5 - Math.asin(THREE.MathUtils.clamp(hv.y, -1, 1)) / Math.PI;
        hUv.setXY(i, u, v);
      }
      headGeo.computeVertexNormals();

      const headCenterY = 0.174;
      const headMesh = new THREE.Mesh(headGeo, skinMat);
      headMesh.position.y = headCenterY;
      headMesh.castShadow = true;
      headMesh.receiveShadow = true;
      headGroup.add(headMesh);

      [-1, 1].forEach(side => {
        const earGeo = new THREE.SphereGeometry(0.019, 16, 14);
        earGeo.scale(0.44, 1.14, 0.78);
        const ear = new THREE.Mesh(earGeo, bodySkinMat);
        ear.position.set(side * 0.116, headCenterY - 0.018, 0.012);
        ear.rotation.z = -side * 0.12;
        ear.rotation.y = side * 0.18;
        headGroup.add(ear);
      });

      // --- Multi-Layered 3D Violet-Amethyst Anime Eyes ---
      function buildVioletAnimeEye(sideSign) {
        const eyePivot = new THREE.Group();
        eyePivot.position.set(sideSign * 0.044, headCenterY + 0.002, -0.104);
        eyePivot.rotation.y = sideSign * 0.24;
        eyePivot.rotation.x = 0.02;

        // 1. Curved White Sclera Dome
        const scleraGeo = new THREE.SphereGeometry(0.025, 32, 24);
        scleraGeo.scale(1.06, 1.05, 0.34);
        const scleraMesh = new THREE.Mesh(scleraGeo, scleraMat);
        eyePivot.add(scleraMesh);

        // 2. Glossy Violet-Amethyst Iris
        const irisGeo = new THREE.SphereGeometry(0.0188, 32, 24);
        irisGeo.scale(0.94, 1.08, 0.36);
        const irisMesh = new THREE.Mesh(irisGeo, irisMat);
        irisMesh.position.set(-sideSign * 0.001, -0.001, -0.006);
        eyePivot.add(irisMesh);

        // 3. Two Crisp White Specular Catchlights
        const bigCatchGeo = new THREE.SphereGeometry(0.0046, 14, 12);
        bigCatchGeo.scale(0.90, 1.12, 0.42);
        const bigCatch = new THREE.Mesh(bigCatchGeo, catchlightMat);
        bigCatch.position.set(0.0062, 0.0078, -0.0130);
        eyePivot.add(bigCatch);

        const smallCatchGeo = new THREE.SphereGeometry(0.0022, 12, 10);
        const smallCatch = new THREE.Mesh(smallCatchGeo, catchlightMat);
        smallCatch.position.set(-0.0068, -0.0074, -0.0124);
        eyePivot.add(smallCatch);

        // 4. Dark Espresso-Brown Upper & Lower Eyelash Arches
        const upperLashCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-sideSign * 0.0245, 0.004, -0.006),
          new THREE.Vector3(-sideSign * 0.012, 0.0232, -0.0102),
          new THREE.Vector3( sideSign * 0.010, 0.0246, -0.0102),
          new THREE.Vector3( sideSign * 0.0255, 0.0075, -0.006),
          new THREE.Vector3( sideSign * 0.0295, 0.0110, -0.005)
        ]);
        const upperLashGeo = new THREE.TubeGeometry(upperLashCurve, 24, 0.0025, 8, false);
        eyePivot.add(new THREE.Mesh(upperLashGeo, lashMat));

        const lowerLashCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-sideSign * 0.013, -0.023, -0.0075),
          new THREE.Vector3(0, -0.0258, -0.0085),
          new THREE.Vector3( sideSign * 0.014, -0.022, -0.0075)
        ]);
        const lowerLashGeo = new THREE.TubeGeometry(lowerLashCurve, 14, 0.0010, 6, false);
        eyePivot.add(new THREE.Mesh(lowerLashGeo, browMat));

        // 5. Animated 3D Upper Eyelid Shell (Blinks smoothly every ~3.5s)
        const lidGroup = new THREE.Group();
        const lidShellGeo = new THREE.SphereGeometry(0.0264, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
        lidShellGeo.scale(1.10, 1.15, 0.42);
        lidGroup.add(new THREE.Mesh(lidShellGeo, bodySkinMat));

        const closedRimCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-sideSign * 0.0254, 0.001, -0.009),
          new THREE.Vector3(0, 0.005, -0.0135),
          new THREE.Vector3( sideSign * 0.0254, 0.001, -0.009)
        ]);
        const closedRimGeo = new THREE.TubeGeometry(closedRimCurve, 16, 0.0022, 8, false);
        lidGroup.add(new THREE.Mesh(closedRimGeo, lashMat));

        lidGroup.rotation.x = -1.15;
        lidGroup.visible = false;
        eyePivot.add(lidGroup);

        // 6. Thin, Gently Arched Dark-Brown Eyebrow
        const browCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-sideSign * 0.017, 0.0355, -0.009),
          new THREE.Vector3(0, 0.0395, -0.010),
          new THREE.Vector3( sideSign * 0.018, 0.0350, -0.009)
        ]);
        const browGeo = new THREE.TubeGeometry(browCurve, 14, 0.0012, 8, false);
        eyePivot.add(new THREE.Mesh(browGeo, browMat));

        headGroup.add(eyePivot);
        return { eyePivot, lidGroup };
      }

      const rightEye = buildVioletAnimeEye(1);
      const leftEye = buildVioletAnimeEye(-1);

      // --- Petite Closed-Lip Upward Smile + Cheerful Open Smile for Wave/Jump ---
      const mouthGroup = new THREE.Group();
      mouthGroup.position.set(0, headCenterY - 0.060, -0.111);
      headGroup.add(mouthGroup);

      // Sweet gentle closed-lip upward curve smile matching reference image
      const closedSmileCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.0125, 0.0030, 0.0020),
        new THREE.Vector3(-0.0055, -0.0012, -0.0008),
        new THREE.Vector3( 0.0000, -0.0020, -0.0014),
        new THREE.Vector3( 0.0055, -0.0012, -0.0008),
        new THREE.Vector3( 0.0125, 0.0030, 0.0020)
      ]);
      const closedSmileGeo = new THREE.TubeGeometry(closedSmileCurve, 20, 0.00125, 8, false);
      const closedSmileMesh = new THREE.Mesh(closedSmileGeo, mouthLineMat);
      mouthGroup.add(closedSmileMesh);

      // Cheerful open 'D' smile for Melambai & Lompat
      const openMouthGroup = new THREE.Group();
      const mw = 0.0140;
      const mh = 0.0120;
      const dShape = new THREE.Shape();
      dShape.moveTo(-mw, 0.0020);
      dShape.quadraticCurveTo(0, 0.0034, mw, 0.0020);
      dShape.bezierCurveTo(mw * 0.90, -mh, -mw * 0.90, -mh, -mw, 0.0020);
      dShape.closePath();

      const dCavityGeo = new THREE.ShapeGeometry(dShape, 20);
      dCavityGeo.rotateY(Math.PI);
      const dCavityMesh = new THREE.Mesh(dCavityGeo, mouthInnerMat);
      dCavityMesh.position.z = 0.0004;
      openMouthGroup.add(dCavityMesh);

      const teethGeo = new THREE.BoxGeometry(mw * 1.44, 0.0020, 0.0012);
      const teethMesh = new THREE.Mesh(teethGeo, teethMat);
      teethMesh.position.set(0, 0.0008, -0.0002);
      openMouthGroup.add(teethMesh);

      const tongueGeo = new THREE.SphereGeometry(0.0070, 14, 12);
      tongueGeo.scale(1.20, 0.66, 0.42);
      const tongueMesh = new THREE.Mesh(tongueGeo, tongueMat);
      tongueMesh.position.set(0, -0.0062, -0.0006);
      openMouthGroup.add(tongueMesh);

      const dRimCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-mw, 0.0020, -0.0006),
        new THREE.Vector3(0, 0.0032, -0.0012),
        new THREE.Vector3(mw, 0.0020, -0.0006),
        new THREE.Vector3(mw * 0.56, -mh * 0.72, -0.0002),
        new THREE.Vector3(0, -mh * 0.95, 0.0002),
        new THREE.Vector3(-mw * 0.56, -mh * 0.72, -0.0002),
        new THREE.Vector3(-mw, 0.0020, -0.0006)
      ]);
      const dRimGeo = new THREE.TubeGeometry(dRimCurve, 28, 0.0011, 8, true);
      openMouthGroup.add(new THREE.Mesh(dRimGeo, mouthLineMat));
      openMouthGroup.visible = false;
      mouthGroup.add(openMouthGroup);

      // --------------------------------------------------------------------------
      // H. CENTER-PARTED SHOULDER-LENGTH DARK BROWN HAIR WITH FLIPPED-OUT ENDS
      //    (64+ Layered Tapered Silky Hair Ribbons in 3 Tiers)
      // --------------------------------------------------------------------------
      const hairGroup = new THREE.Group();
      hairGroup.position.y = headCenterY;
      headGroup.add(hairGroup);

      // LAYER 1: Inner Dark-Brown Shadow Cap & Nape Under-Shell (#261C1A)
      const innerCrownCapGeo = new THREE.SphereGeometry(0.127, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.58);
      innerCrownCapGeo.scale(1.04, 1.12, 1.07);
      const innerCrownCap = new THREE.Mesh(innerCrownCapGeo, hairShadowUnderMat);
      innerCrownCap.position.set(0, 0.010, 0.008);
      innerCrownCap.rotation.x = 0.24;
      hairGroup.add(innerCrownCap);

      const innerBackShellGeo = new THREE.SphereGeometry(0.125, 36, 26, -Math.PI * 0.16, Math.PI * 1.32, Math.PI * 0.20, Math.PI * 0.74);
      innerBackShellGeo.scale(1.03, 1.06, 1.06);
      const innerBackShell = new THREE.Mesh(innerBackShellGeo, hairShadowUnderMat);
      innerBackShell.position.set(0, -0.002, 0.012);
      hairGroup.add(innerBackShell);

      // 16 Inner Nape & Behind-Ear Dark Shadow Under-Locks (#261C1A)
      const innerUnderCount = 16;
      for (let i = 0; i < innerUnderCount; i++) {
        const u = (i / (innerUnderCount - 1)) * 2 - 1;
        const absU = Math.abs(u);
        const angle = u * Math.PI * 0.56;

        const pts = [
          new THREE.Vector3(Math.sin(angle) * 0.106, 0.045, Math.cos(angle) * 0.106 + 0.005),
          new THREE.Vector3(Math.sin(angle) * 0.132, -0.075, Math.cos(angle) * 0.132 + 0.008),
          new THREE.Vector3(Math.sin(angle) * (0.126 + absU * 0.016), -0.205 - (1 - absU) * 0.018, Math.cos(angle) * 0.126 + 0.004)
        ];
        hairGroup.add(
          createTaperedHairRibbon(pts, [0.044, 0.006], [0.018, 0.003], hairShadowUnderMat, 18, 10)
        );
      }

      // LAYER 2: Center-Part Crown & Shoulder-Length Back/Side Hair with Flipped-Out Ends
      const backHairPivot = new THREE.Group();
      backHairPivot.position.set(0, 0.045, 0.018);
      hairGroup.add(backHairPivot);

      const shoulderHairStrands = [];
      const backStrandCount = 28;
      for (let i = 0; i < backStrandCount; i++) {
        const u = (i / (backStrandCount - 1)) * 2 - 1; // -1 (left temple) to +1 (right temple)
        const absU = Math.abs(u);
        const angle = u * Math.PI * 0.62;
        const mat = i % 3 === 0 ? hairHighlightMat : hairSilkyMat;

        // Radiates from top center part line (x = 0, y = +0.146)
        const partZ = -0.024 + (1 - absU) * 0.045;
        const crownX = Math.sin(angle) * 0.022;
        const crownZ = partZ;

        // Rounded upper parietal curve
        const upperR = 0.132;
        const upperX = Math.sin(angle) * upperR;
        const upperZ = Math.cos(angle) * upperR - 0.006;

        // Mid-cheek / ear drape
        const midR = 0.148 + (1 - absU * 0.5) * 0.008;
        const midX = Math.sin(angle) * midR;
        const midY = -0.085 - (1 - absU) * 0.010;
        const midZ = Math.cos(angle) * midR - 0.004;

        // Inward neck/collarbone curve just above shoulders
        const neckCurveR = 0.136 + (1 - absU) * 0.008;
        const neckX = Math.sin(angle) * neckCurveR;
        const neckY = -0.182 - (1 - absU) * 0.015;
        const neckZ = Math.cos(angle) * neckCurveR - 0.006;

        // Signature outward-curling flipped-out ends at shoulder level!
        const flipR = 0.174 + (1 - absU * 0.45) * 0.012;
        const flipX = Math.sin(angle) * flipR;
        const flipY = -0.232 - (1 - absU) * 0.016;
        const flipZ = Math.cos(angle) * flipR + 0.006;

        const pts = [
          new THREE.Vector3(crownX, 0.102, crownZ),
          new THREE.Vector3(upperX, 0.048, upperZ),
          new THREE.Vector3(midX, midY, midZ),
          new THREE.Vector3(neckX, neckY, neckZ),
          new THREE.Vector3(flipX, flipY, flipZ)
        ];

        const baseW = 0.044 + (1 - absU) * 0.008;
        const mesh = createTaperedHairRibbon(
          pts,
          [baseW, 0.0020],
          [0.015, 0.0018],
          mat,
          24,
          12
        );
        backHairPivot.add(mesh);
        shoulderHairStrands.push({ mesh, phase: i * 0.42 });
      }

      // LAYER 3: Center-Parted Curtain Bangs, Wispy Forehead Tendrils & Cheek-Framing Locks
      const sideCurtainPivots = [];
      [-1, 1].forEach(side => {
        const curtainPivot = new THREE.Group();
        curtainPivot.position.set(0, 0.146, -0.022);
        hairGroup.add(curtainPivot);

        // 1. Primary S-curved center-parted curtain bang sweeping past temple & cheek
        //    with signature outward-flipped tip above the shoulder
        const primaryCurtainPts = [
          new THREE.Vector3(side * 0.002, 0.002, 0.000),
          new THREE.Vector3(side * 0.048, -0.036, -0.098),
          new THREE.Vector3(side * 0.106, -0.125, -0.072),
          new THREE.Vector3(side * 0.118, -0.235, -0.052),
          new THREE.Vector3(side * 0.152, -0.312, -0.042)
        ];
        curtainPivot.add(
          createTaperedHairRibbon(primaryCurtainPts, [0.042, 0.0020], [0.015, 0.0018], hairSilkyMat, 24, 12)
        );

        // 2. Inner temple-framing curtain lock (leaves center forehead & eyebrows clearly visible)
        const innerCurtainPts = [
          new THREE.Vector3(side * 0.003, 0.000, -0.004),
          new THREE.Vector3(side * 0.042, -0.040, -0.104),
          new THREE.Vector3(side * 0.092, -0.130, -0.082),
          new THREE.Vector3(side * 0.104, -0.228, -0.064),
          new THREE.Vector3(side * 0.132, -0.295, -0.054)
        ];
        curtainPivot.add(
          createTaperedHairRibbon(innerCurtainPts, [0.028, 0.0016], [0.011, 0.0014], hairHighlightMat, 22, 10)
        );

        // 3. Delicate wispy inner forehead strand brushing near outer eyebrow
        const wispyBrowStrandPts = [
          new THREE.Vector3(side * 0.004, -0.002, -0.006),
          new THREE.Vector3(side * 0.036, -0.044, -0.108),
          new THREE.Vector3(side * 0.066, -0.102, -0.098)
        ];
        curtainPivot.add(
          createTaperedHairRibbon(wispyBrowStrandPts, [0.011, 0.0007], [0.005, 0.0007], hairHighlightMat, 16, 8)
        );

        // 4. Fine airy outer flyaway strand curving gracefully outside the main bob silhouette
        const outerFlyawayPts = [
          new THREE.Vector3(side * 0.065, -0.025, -0.045),
          new THREE.Vector3(side * 0.146, -0.145, -0.036),
          new THREE.Vector3(side * 0.168, -0.268, -0.026)
        ];
        curtainPivot.add(
          createTaperedHairRibbon(outerFlyawayPts, [0.010, 0.0006], [0.0045, 0.0006], hairSilkyMat, 18, 8)
        );

        sideCurtainPivots.push({ pivot: curtainPivot, side });
      });

      // --------------------------------------------------------------------------
      // I. Fluid, Non-Stiff Animation Controller (Clamped dt <= 0.05s)
      // --------------------------------------------------------------------------
      let blinkTimer = 3.5;
      let blinkProgress = 0;
      let isBlinking = false;
      let mouthOpenCurrent = 0.0;

      const hairSpring = {
        angX: 0,
        angZ: 0,
        velX: 0,
        velZ: 0
      };

      function applyBlinkAmount(amt) {
        const clamped = THREE.MathUtils.clamp(amt, 0, 1);
        [rightEye, leftEye].forEach(eye => {
          eye.lidGroup.visible = clamped > 0.03;
          eye.lidGroup.rotation.x = THREE.MathUtils.lerp(-1.15, 0.06, clamped);
        });
      }

      function applyMouthOpen(amt) {
        const clamped = THREE.MathUtils.clamp(amt, 0, 1);
        closedSmileMesh.visible = clamped < 0.22;
        openMouthGroup.visible = clamped >= 0.16;
        const s = Math.max(0.01, clamped);
        openMouthGroup.scale.set(0.68 + s * 0.32, 0.35 + s * 0.65, 1);
      }

      function update(dt, state = {}) {
        const safeDt = Math.min(dt, 0.05);
        const mode = state.mode || 'idle';
        const speed = state.speed || 0;
        const elapsed = state.elapsed !== undefined ? state.elapsed : performance.now() * 0.001;

        // 1. Natural 3D Upper Eyelid Blinking Every ~3.5 Seconds
        blinkTimer -= safeDt;
        if (blinkTimer <= 0 && !isBlinking) {
          isBlinking = true;
          blinkTimer = 3.3 + Math.random() * 0.45;
        }
        if (isBlinking) {
          blinkProgress += safeDt * 11.5;
          if (blinkProgress >= 2.0) {
            blinkProgress = 0;
            isBlinking = false;
          }
          const wave = blinkProgress <= 1.0 ? blinkProgress : 2.0 - blinkProgress;
          applyBlinkAmount(wave);
        } else {
          applyBlinkAmount(0);
        }

        // 2. Smooth Pose Targets (-Z is Character Forward)
        let targetRigY = 0;
        let targetRigScaleY = 1.0;
        let targetTorsoX = 0;
        let targetTorsoZ = 0;
        let targetHeadX = 0;
        let targetHeadY = 0;
        let targetHeadZ = 0;
        let targetLeftLegX = 0;
        let targetRightLegX = 0;
        let targetLeftArmX = 0;
        let targetRightArmX = 0;
        let targetLeftArmZ = -0.09;
        let targetRightArmZ = 0.09;
        let targetLeftArmY = 0;
        let targetRightArmY = 0;
        let targetMouthOpen = 0.0; // Petite closed-lip smile in Idle/Jalan/Lari
        let targetHandCurl = 0.28;
        let targetHandSpread = 0.0;

        if (mode === 'idle') {
          const breath = Math.sin(elapsed * 2.1);
          const sway = Math.sin(elapsed * 1.05);
          targetRigY = breath * 0.008;
          targetTorsoX = -0.012 + breath * 0.008;
          targetTorsoZ = sway * 0.012;
          targetHeadX = 0.012 + Math.sin(elapsed * 1.35) * 0.014;
          targetHeadY = Math.sin(elapsed * 0.80) * 0.048;
          targetHeadZ = -sway * 0.015;
          targetLeftArmZ = -0.09 - breath * 0.012;
          targetRightArmZ = 0.09 + breath * 0.012;
          targetHandCurl = 0.28 + breath * 0.03;
        } else if (mode === 'walk') {
          const freq = 7.2;
          const stride = Math.sin(elapsed * freq);
          targetRigY = Math.abs(Math.cos(elapsed * freq)) * 0.025;
          targetTorsoX = -0.045;
          targetTorsoZ = stride * 0.028;
          targetHeadX = 0.022;
          targetHeadZ = -stride * 0.018;
          targetLeftLegX = -stride * 0.48;
          targetRightLegX = stride * 0.48;
          targetLeftArmX = stride * 0.36;
          targetRightArmX = -stride * 0.36;
          targetLeftArmZ = -0.10;
          targetRightArmZ = 0.10;
          targetHandCurl = 0.32;
          targetMouthOpen = 0.0;
        } else if (mode === 'run') {
          const freq = 11.6;
          const stride = Math.sin(elapsed * freq);
          targetRigY = Math.abs(Math.cos(elapsed * freq)) * 0.058;
          targetTorsoX = -0.13;
          targetTorsoZ = stride * 0.046;
          targetHeadX = 0.065;
          targetHeadZ = -stride * 0.026;
          targetLeftLegX = -stride * 0.84;
          targetRightLegX = stride * 0.84;
          targetLeftArmX = stride * 0.76;
          targetRightArmX = -stride * 0.76;
          targetLeftArmZ = -0.14;
          targetRightArmZ = 0.14;
          targetHandCurl = 0.58;
          targetMouthOpen = 0.34;
        } else if (mode === 'jump') {
          const phase = (elapsed * 2.0) % 1;
          const arc = Math.sin(phase * Math.PI);
          const isAnticipation = phase < 0.14;
          const isLanding = phase > 0.86;
          if (isAnticipation || isLanding) {
            targetRigY = -0.042;
            targetRigScaleY = 0.94;
            targetTorsoX = -0.10;
            targetLeftLegX = -0.22;
            targetRightLegX = -0.22;
            targetLeftArmX = 0.22;
            targetRightArmX = 0.22;
            targetMouthOpen = 0.0;
          } else {
            targetRigY = arc * 0.44;
            targetRigScaleY = 1.02;
            targetTorsoX = 0.04;
            targetLeftLegX = -arc * 0.32;
            targetRightLegX = arc * 0.22;
            targetLeftArmZ = -0.16 - arc * 1.04;
            targetRightArmZ = 0.16 + arc * 1.04;
            targetLeftArmX = arc * 0.18;
            targetRightArmX = arc * 0.18;
            targetMouthOpen = arc > 0.22 ? 0.90 : 0.0;
            targetHandCurl = 0.08;
            targetHandSpread = arc * 0.85;
          }
        } else if (mode === 'wave') {
          const breath = Math.sin(elapsed * 2.3);
          targetRigY = breath * 0.010;
          targetTorsoZ = 0.032;
          targetHeadY = -0.055;
          targetHeadZ = -0.035;
          targetHeadX = 0.018 + Math.sin(elapsed * 3.8) * 0.020;
          targetRightArmZ = 2.40 + Math.sin(elapsed * 8.0) * 0.22;
          targetRightArmX = 0.15;
          targetRightArmY = -0.20;
          targetLeftArmZ = -0.09;
          targetMouthOpen = 0.92;
          targetHandCurl = 0.04;
          targetHandSpread = 0.92;
        }

        const lerpRate = Math.min(1, safeDt * 12);
        rig.position.y = THREE.MathUtils.lerp(rig.position.y, targetRigY, lerpRate);
        rig.scale.y = THREE.MathUtils.lerp(rig.scale.y, targetRigScaleY, lerpRate);

        torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, targetTorsoX, lerpRate);
        torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, targetTorsoZ, lerpRate);
        headGroup.rotation.x = THREE.MathUtils.lerp(headGroup.rotation.x, targetHeadX, lerpRate);
        headGroup.rotation.y = THREE.MathUtils.lerp(headGroup.rotation.y, targetHeadY, lerpRate);
        headGroup.rotation.z = THREE.MathUtils.lerp(headGroup.rotation.z, targetHeadZ, lerpRate);

        leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, targetLeftLegX, lerpRate);
        rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, targetRightLegX, lerpRate);

        // Dynamic Navy Pleated Skirt Response (Prevents Leg Clipping During Stride/Jump)
        const legSwing = Math.max(Math.abs(leftLeg.rotation.x), Math.abs(rightLeg.rotation.x));
        skirtPivot.rotation.x = -legSwing * 0.24;
        skirtPivot.rotation.z = -torso.rotation.z * 0.65;
        skirtPivot.scale.set(1.0 + legSwing * 0.08, 1.0, 1.0 + legSwing * 0.24);

        leftArm.armPivot.rotation.x = THREE.MathUtils.lerp(leftArm.armPivot.rotation.x, targetLeftArmX, lerpRate);
        rightArm.armPivot.rotation.x = THREE.MathUtils.lerp(rightArm.armPivot.rotation.x, targetRightArmX, lerpRate);
        leftArm.armPivot.rotation.z = THREE.MathUtils.lerp(leftArm.armPivot.rotation.z, targetLeftArmZ, lerpRate);
        rightArm.armPivot.rotation.z = THREE.MathUtils.lerp(rightArm.armPivot.rotation.z, targetRightArmZ, lerpRate);
        leftArm.armPivot.rotation.y = THREE.MathUtils.lerp(leftArm.armPivot.rotation.y, targetLeftArmY, lerpRate);
        rightArm.armPivot.rotation.y = THREE.MathUtils.lerp(rightArm.armPivot.rotation.y, targetRightArmY, lerpRate);

        rightArm.hand.setHandPose(targetHandCurl, targetHandSpread);
        leftArm.hand.setHandPose(mode === 'wave' ? 0.26 : targetHandCurl, mode === 'wave' ? 0.05 : targetHandSpread);

        mouthOpenCurrent = THREE.MathUtils.lerp(mouthOpenCurrent, targetMouthOpen, lerpRate);
        applyMouthOpen(mouthOpenCurrent);

        // 3. Damped Spring Physics for Shoulder-Length Dark Brown Hair & Curtain Bangs
        const verticalImpulse = (targetRigY - rig.position.y) * 24.0;
        const backwardLift = (mode === 'run' ? 0.22 : mode === 'walk' ? 0.09 : 0.012) + speed * 0.05;
        const targetHairX = backwardLift + verticalImpulse * 0.16 + Math.sin(elapsed * 2.1) * 0.016;
        const targetHairZ = torso.rotation.z * 1.35 + Math.cos(elapsed * 1.85) * 0.018;

        const stiffness = 60.0;
        const damping = 7.2;

        hairSpring.velX = (hairSpring.velX + (targetHairX - hairSpring.angX) * stiffness * safeDt) * Math.exp(-damping * safeDt);
        hairSpring.velZ = (hairSpring.velZ + (targetHairZ - hairSpring.angZ) * stiffness * safeDt) * Math.exp(-damping * safeDt);
        hairSpring.angX += hairSpring.velX * safeDt;
        hairSpring.angZ += hairSpring.velZ * safeDt;

        backHairPivot.rotation.x = THREE.MathUtils.clamp(hairSpring.angX, -0.22, 0.38);
        backHairPivot.rotation.z = THREE.MathUtils.clamp(hairSpring.angZ, -0.28, 0.28);

        sideCurtainPivots.forEach(item => {
          item.pivot.rotation.x = THREE.MathUtils.clamp(hairSpring.angX * 0.65, -0.14, 0.24);
          item.pivot.rotation.z = THREE.MathUtils.clamp(hairSpring.angZ * 0.85, -0.18, 0.18);
        });

        for (let i = 0; i < shoulderHairStrands.length; i++) {
          const s = shoulderHairStrands[i];
          s.mesh.rotation.z = Math.sin(elapsed * 2.6 + s.phase) * 0.012;
        }
      }

      root.userData.update = update;
      return root;
    }
// ===== AKHIR BAGIAN 3 — penutup fungsi createTasyaSeragamCharacter =====
