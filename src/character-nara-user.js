// ============================================================================
// KODE USER — Karakter Nara (dari Gemini), ditempel user 2026-11-30 09:04 WIB.
// JANGAN DIUBAH. Base untuk integrasi characters.js v2 (Caca).
// Desain: Nara — rambut biru gelap panjang (#1E2D4A), mata biru safir,
// hoodie biru muda (#92BCE3), jeans gelap, sneakers putih, proporsi normal.
// Standar koordinat: +Y atas (groundY = 0), -Z depan karakter.
// API: createCharacterModel(THREE) -> root Group, root.userData.update(dt, state).
// Catatan: tekstur masih pakai Math.random() (belum deterministik) —
// v2 ganti ke seeded RNG. Target ~30rb segitiga/karakter, jangan sampai burik.
// ============================================================================
// ============================================================================
// Karakter Anime 3D — Pulau Tasya (Three.js r160+ Standalone Model)
// Standar Koordinat: +Y = Atas (groundY = 0), -Z = Depan Karakter
// Cara pakai di game 3D:
//   const player = createCharacterModel(THREE);
//   scene.add(player);
//   // Di dalam animation loop (dt dalam detik, max 0.05):
//   player.userData.update(dt, { mode: 'walk', speed: 1.0 });
// ============================================================================
function createCharacterModel(THREE) {
      // --------------------------------------------------------------------------
      // A. Procedural PBR Textures (Navy Hair, Sapphire Iris, Cotton Fleece, Denim)
      // --------------------------------------------------------------------------
      function createNavyHairTexture() {
        const w = 256;
        const h = 512;
        const colorCanvas = document.createElement('canvas');
        colorCanvas.width = w;
        colorCanvas.height = h;
        const ctx = colorCanvas.getContext('2d');

        const bumpCanvas = document.createElement('canvas');
        bumpCanvas.width = w;
        bumpCanvas.height = h;
        const bCtx = bumpCanvas.getContext('2d');

        // Deep dark navy-blue base (#1E2D4A)
        ctx.fillStyle = '#1E2D4A';
        ctx.fillRect(0, 0, w, h);

        bCtx.fillStyle = '#808080';
        bCtx.fillRect(0, 0, w, h);

        // Silky vertical navy strands & steel-blue sheen (#354E7A)
        for (let i = 0; i < 460; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          const len = 70 + Math.random() * 240;
          const lw = 0.8 + Math.random() * 1.7;
          const isHighlight = Math.random() > 0.46;

          ctx.strokeStyle = isHighlight
            ? 'rgba(53, 78, 122, 0.34)'
            : 'rgba(17, 26, 46, 0.34)';
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + (Math.random() - 0.5) * 2.5, y + len);
          ctx.stroke();

          const bv = isHighlight ? 172 : 86;
          bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
          bCtx.lineWidth = lw;
          bCtx.beginPath();
          bCtx.moveTo(x, y);
          bCtx.lineTo(x, y + len);
          bCtx.stroke();
        }

        // Cool specular anime hair halo band
        const halo = ctx.createLinearGradient(0, h * 0.25, 0, h * 0.55);
        halo.addColorStop(0.0, 'rgba(104, 146, 208, 0)');
        halo.addColorStop(0.5, 'rgba(104, 146, 208, 0.24)');
        halo.addColorStop(1.0, 'rgba(104, 146, 208, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, h * 0.25, w, h * 0.30);

        const map = new THREE.CanvasTexture(colorCanvas);
        map.colorSpace = THREE.SRGBColorSpace;
        map.wrapS = map.wrapT = THREE.RepeatWrapping;

        const bumpMap = new THREE.CanvasTexture(bumpCanvas);
        bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

        return { map, bumpMap };
      }

      function createSapphireIrisTexture() {
        const size = 512;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const cx = size * 0.5;
        const cy = size * 0.5;
        const r = size * 0.48;

        // Deep sapphire-to-royal-blue gradient (#254E80)
        const baseGrad = ctx.createRadialGradient(cx, cy, r * 0.14, cx, cy, r);
        baseGrad.addColorStop(0.0, '#132744');
        baseGrad.addColorStop(0.42, '#254E80');
        baseGrad.addColorStop(0.84, '#2f629e');
        baseGrad.addColorStop(0.95, '#162c4d');
        baseGrad.addColorStop(1.0, '#0f1e36');
        ctx.fillStyle = baseGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        // Luminous sky-blue lower crescent reflection (#5B96D8 -> #9ac8fa)
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
        ctx.clip();

        const skyGlow = ctx.createRadialGradient(cx, cy + r * 0.44, 8, cx, cy + r * 0.36, r * 0.68);
        skyGlow.addColorStop(0.0, 'rgba(154, 204, 252, 0.94)');
        skyGlow.addColorStop(0.52, 'rgba(91, 150, 216, 0.65)');
        skyGlow.addColorStop(1.0, 'rgba(37, 78, 128, 0)');
        ctx.fillStyle = skyGlow;
        ctx.fillRect(0, 0, size, size);

        // Fine radial iris striations
        for (let i = 0; i < 76; i++) {
          const ang = (i / 76) * Math.PI * 2;
          ctx.strokeStyle = i % 2 === 0
            ? 'rgba(15, 32, 60, 0.28)'
            : 'rgba(147, 197, 253, 0.20)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * (r * 0.28), cy + Math.sin(ang) * (r * 0.28));
          ctx.lineTo(cx + Math.cos(ang) * (r * 0.88), cy + Math.sin(ang) * (r * 0.88));
          ctx.stroke();
        }
        ctx.restore();

        // Deep dark pupil center
        const pupilGrad = ctx.createRadialGradient(cx, cy - 5, 4, cx, cy - 5, r * 0.35);
        pupilGrad.addColorStop(0.0, '#0b1324');
        pupilGrad.addColorStop(0.76, '#142542');
        pupilGrad.addColorStop(1.0, 'rgba(20, 37, 66, 0)');
        ctx.fillStyle = pupilGrad;
        ctx.beginPath();
        ctx.arc(cx, cy - 5, r * 0.35, 0, Math.PI * 2);
        ctx.fill();

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        return tex;
      }

      function createScleraTexture() {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        // Soft upper eyelid shadow transitioning to crisp white
        const grad = ctx.createLinearGradient(0, 0, 0, size);
        grad.addColorStop(0.0, '#c8d1e0');
        grad.addColorStop(0.28, '#eef2f9');
        grad.addColorStop(0.56, '#ffffff');
        grad.addColorStop(1.0, '#f8fafc');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        return tex;
      }

      function createCottonFleeceTexture() {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        // Powder sky-blue base (#92BCE3)
        ctx.fillStyle = '#92BCE3';
        ctx.fillRect(0, 0, size, size);

        // Micro knit grain
        for (let i = 0; i < 3200; i++) {
          const x = Math.random() * size;
          const y = Math.random() * size;
          ctx.fillStyle = Math.random() > 0.5
            ? 'rgba(255, 255, 255, 0.08)'
            : 'rgba(64, 108, 152, 0.08)';
          ctx.fillRect(x, y, 1.5, 1.5);
        }

        const map = new THREE.CanvasTexture(canvas);
        map.colorSpace = THREE.SRGBColorSpace;
        map.wrapS = map.wrapT = THREE.RepeatWrapping;
        map.repeat.set(4, 4);
        return map;
      }

      function createDenimTexture() {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        // Dark indigo-blue base (#2D496E)
        ctx.fillStyle = '#2D496E';
        ctx.fillRect(0, 0, size, size);

        // Diagonal twill denim weave lines
        ctx.strokeStyle = 'rgba(130, 168, 214, 0.11)';
        ctx.lineWidth = 1;
        for (let i = -size; i < size * 2; i += 4) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i + size, size);
          ctx.stroke();
        }
        for (let i = 0; i < 2400; i++) {
          const x = Math.random() * size;
          const y = Math.random() * size;
          ctx.fillStyle = Math.random() > 0.5
            ? 'rgba(24, 40, 64, 0.16)'
            : 'rgba(95, 134, 184, 0.10)';
          ctx.fillRect(x, y, 2, 1);
        }

        const map = new THREE.CanvasTexture(canvas);
        map.colorSpace = THREE.SRGBColorSpace;
        map.wrapS = map.wrapT = THREE.RepeatWrapping;
        map.repeat.set(3, 5);
        return map;
      }

      // --------------------------------------------------------------------------
      // B. Helper: Tapered 3D Hair Lock Lofted Along CatmullRomCurve3
      // --------------------------------------------------------------------------
      function createTaperedHairLock(points, startRx, startRz, tipRx, tipRz, material, tubularSegs = 22, radialSegs = 10) {
        const curve = new THREE.CatmullRomCurve3(points);
        const frames = curve.computeFrenetFrames(tubularSegs, false);
        const positions = [];
        const normals = [];
        const uvs = [];
        const indices = [];

        const vertex = new THREE.Vector3();
        const normal = new THREE.Vector3();

        for (let i = 0; i <= tubularSegs; i++) {
          const t = i / tubularSegs;
          const pt = curve.getPointAt(t);
          const N = frames.normals[i];
          const B = frames.binormals[i];

          const rootEase = Math.sin(Math.min(1, t * 4.5) * (Math.PI * 0.5));
          const taper = Math.pow(1 - t, 0.68);
          const rx = THREE.MathUtils.lerp(tipRx, startRx, taper) * (0.78 + 0.22 * rootEase);
          const rz = THREE.MathUtils.lerp(tipRz, startRz, taper) * (0.78 + 0.22 * rootEase);

          for (let j = 0; j <= radialSegs; j++) {
            const v = (j / radialSegs) * Math.PI * 2;
            const sin = Math.sin(v);
            const cos = -Math.cos(v);

            normal.x = cos * N.x + sin * B.x;
            normal.y = cos * N.y + sin * B.y;
            normal.z = cos * N.z + sin * B.z;
            normal.normalize();

            vertex.x = pt.x + rx * cos * N.x + rz * sin * B.x;
            vertex.y = pt.y + rx * cos * N.y + rz * sin * B.y;
            vertex.z = pt.z + rx * cos * N.z + rz * sin * B.z;

            positions.push(vertex.x, vertex.y, vertex.z);
            normals.push(normal.x, normal.y, normal.z);
            uvs.push(j / radialSegs, t);
          }
        }

        for (let j = 1; j <= tubularSegs; j++) {
          for (let i = 1; i <= radialSegs; i++) {
            const a = (radialSegs + 1) * (j - 1) + (i - 1);
            const b = (radialSegs + 1) * j + (i - 1);
            const c = (radialSegs + 1) * j + i;
            const d = (radialSegs + 1) * (j - 1) + i;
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
      // C. PBR Materials (Fair Peach Skin, Sapphire Eyes, Navy Hair, Hoodie, Jeans)
      // --------------------------------------------------------------------------
      const hairTex = createNavyHairTexture();
      const irisTex = createSapphireIrisTexture();
      const scleraTex = createScleraTexture();
      const fleeceMap = createCottonFleeceTexture();
      const denimMap = createDenimTexture();

      const skinMat = new THREE.MeshPhysicalMaterial({
        color: 0xfce5d6,
        roughness: 0.56,
        metalness: 0.0,
        sheen: 0.26,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color(0xffbfa8)
      });

      const noseTintMat = new THREE.MeshPhysicalMaterial({
        color: 0xf6cfc0,
        roughness: 0.55,
        sheen: 0.28,
        sheenColor: new THREE.Color(0xffb4a2)
      });

      const scleraMat = new THREE.MeshPhysicalMaterial({
        map: scleraTex,
        roughness: 0.16,
        clearcoat: 0.72,
        clearcoatRoughness: 0.10
      });

      const irisMat = new THREE.MeshPhysicalMaterial({
        map: irisTex,
        roughness: 0.08,
        metalness: 0.02,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05
      });

      const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const lashMat = new THREE.MeshStandardMaterial({ color: 0x152238, roughness: 0.42 });
      const browMat = new THREE.MeshStandardMaterial({ color: 0x1e2d4a, roughness: 0.52 });
      const cheekGlowMat = new THREE.MeshBasicMaterial({
        color: 0xff9aa6,
        transparent: true,
        opacity: 0.22,
        depthWrite: false
      });
      const mouthLineMat = new THREE.MeshStandardMaterial({ color: 0x9c524a, roughness: 0.45 });
      const mouthInnerMat = new THREE.MeshStandardMaterial({ color: 0xa63d4a, roughness: 0.6 });
      const tongueMat = new THREE.MeshStandardMaterial({ color: 0xff8fa3, roughness: 0.5 });

      const hairMainMat = new THREE.MeshStandardMaterial({
        map: hairTex.map,
        bumpMap: hairTex.bumpMap,
        bumpScale: 0.007,
        color: 0xffffff,
        roughness: 0.46,
        metalness: 0.06
      });

      const hairSheenMat = new THREE.MeshStandardMaterial({
        map: hairTex.map,
        bumpMap: hairTex.bumpMap,
        bumpScale: 0.005,
        color: 0xc8daf5,
        roughness: 0.40,
        metalness: 0.08
      });

      const hoodieMat = new THREE.MeshStandardMaterial({
        map: fleeceMap,
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.02
      });

      const hoodieRibMat = new THREE.MeshStandardMaterial({
        map: fleeceMap,
        color: 0xdcebf7,
        roughness: 0.84,
        metalness: 0.02
      });

      const drawstringMat = new THREE.MeshStandardMaterial({
        color: 0x7ea8d1,
        roughness: 0.62,
        metalness: 0.05
      });

      const denimMat = new THREE.MeshStandardMaterial({
        map: denimMap,
        color: 0xffffff,
        roughness: 0.82,
        metalness: 0.03
      });

      const denimSeamMat = new THREE.MeshStandardMaterial({
        color: 0x223857,
        roughness: 0.88
      });

      const shoeWhiteMat = new THREE.MeshStandardMaterial({
        color: 0xf5f7fa,
        roughness: 0.42,
        metalness: 0.02
      });

      const shoeSoleMat = new THREE.MeshStandardMaterial({
        color: 0xdbe2eb,
        roughness: 0.68
      });

      const shoeBlueAccentMat = new THREE.MeshStandardMaterial({
        color: 0x5b96d8,
        roughness: 0.48
      });

      // --------------------------------------------------------------------------
      // D. Root Hierarchy & Lower Body (Slim Jeans & White Sneakers at groundY = 0)
      // --------------------------------------------------------------------------
      const root = new THREE.Group();
      const rig = new THREE.Group();
      root.add(rig);

      // Hips positioned at y = 0.84 so leg length 0.84 touches ground y = 0.00
      const hips = new THREE.Group();
      hips.position.y = 0.84;
      rig.add(hips);

      // Denim pelvis block
      const pelvisGeo = new THREE.CylinderGeometry(0.145, 0.156, 0.13, 28);
      const pelvisMesh = new THREE.Mesh(pelvisGeo, denimMat);
      pelvisMesh.position.y = -0.02;
      pelvisMesh.scale.set(1.06, 1.0, 0.84);
      pelvisMesh.castShadow = true;
      pelvisMesh.receiveShadow = true;
      hips.add(pelvisMesh);

      // Build Slender Teenage Slim-Jeans Leg + Detailed White Low-Top Sneaker
      function buildSlimLeg(sideSign) {
        const legPivot = new THREE.Group();
        // World y = 0.84 - 0.03 = 0.81
        legPivot.position.set(sideSign * 0.082, -0.03, 0);

        // Thigh (0 to -0.37)
        const thighGeo = new THREE.CylinderGeometry(0.068, 0.052, 0.37, 20);
        const thighMesh = new THREE.Mesh(thighGeo, denimMat);
        thighMesh.position.y = -0.185;
        thighMesh.scale.set(0.98, 1.0, 1.04);
        thighMesh.castShadow = true;
        thighMesh.receiveShadow = true;
        legPivot.add(thighMesh);

        // Knee joint sphere for smooth bending
        const kneeGeo = new THREE.SphereGeometry(0.052, 16, 14);
        const kneeMesh = new THREE.Mesh(kneeGeo, denimMat);
        kneeMesh.position.y = -0.37;
        legPivot.add(kneeMesh);

        // Slim Calf/Ankle (-0.37 to -0.735)
        const calfGeo = new THREE.CylinderGeometry(0.051, 0.041, 0.365, 20);
        const calfMesh = new THREE.Mesh(calfGeo, denimMat);
        calfMesh.position.y = -0.552;
        calfMesh.castShadow = true;
        calfMesh.receiveShadow = true;
        legPivot.add(calfMesh);

        // Subtle denim ankle hem cuff right above sneaker collar
        const cuffGeo = new THREE.TorusGeometry(0.042, 0.008, 10, 20);
        cuffGeo.rotateX(Math.PI / 2);
        const cuffMesh = new THREE.Mesh(cuffGeo, denimSeamMat);
        cuffMesh.position.y = -0.73;
        legPivot.add(cuffMesh);

        // White Low-Top Sneaker (Bottom of sole sits at local y = -0.81 -> World y = 0.00!)
        const shoeGroup = new THREE.Group();
        shoeGroup.position.set(0, -0.735, -0.028);

        // Light gray rubber outsole (local y = -0.075 to -0.053 -> World y = 0.000 to 0.022)
        const soleGeo = new THREE.BoxGeometry(0.094, 0.022, 0.215);
        const soleMesh = new THREE.Mesh(soleGeo, shoeSoleMat);
        soleMesh.position.set(0, -0.064, -0.012);
        soleMesh.castShadow = true;
        soleMesh.receiveShadow = true;
        shoeGroup.add(soleMesh);

        // Rounded front sole bumper
        const soleTipGeo = new THREE.CylinderGeometry(0.047, 0.047, 0.022, 18);
        const soleTip = new THREE.Mesh(soleTipGeo, shoeSoleMat);
        soleTip.position.set(0, -0.064, -0.105);
        shoeGroup.add(soleTip);

        // Clean white sneaker upper body
        const upperGeo = new THREE.CapsuleGeometry(0.045, 0.095, 8, 18);
        upperGeo.rotateX(Math.PI / 2);
        upperGeo.scale(1.02, 0.78, 1.0);
        const upperMesh = new THREE.Mesh(upperGeo, shoeWhiteMat);
        upperMesh.position.set(0, -0.034, -0.022);
        upperMesh.castShadow = true;
        shoeGroup.add(upperMesh);

        // Rounded white toe box (-Z)
        const toeGeo = new THREE.SphereGeometry(0.046, 18, 14);
        toeGeo.scale(1.02, 0.72, 1.15);
        const toeMesh = new THREE.Mesh(toeGeo, shoeWhiteMat);
        toeMesh.position.set(0, -0.036, -0.088);
        toeMesh.castShadow = true;
        shoeGroup.add(toeMesh);

        // Sneaker collar & tongue
        const collarGeo = new THREE.TorusGeometry(0.042, 0.011, 10, 20);
        collarGeo.rotateX(Math.PI / 2 - 0.18);
        const collarMesh = new THREE.Mesh(collarGeo, shoeWhiteMat);
        collarMesh.position.set(0, -0.008, 0.014);
        shoeGroup.add(collarMesh);

        // Blue side accent stripes on outer & inner flanks
        [-1, 1].forEach(flank => {
          const stripeGeo = new THREE.BoxGeometry(0.004, 0.013, 0.055);
          const stripe = new THREE.Mesh(stripeGeo, shoeBlueAccentMat);
          stripe.position.set(flank * 0.046, -0.035, -0.025);
          stripe.rotation.x = 0.14;
          shoeGroup.add(stripe);
        });

        // Criss-cross white shoelaces over instep
        for (let l = 0; l < 3; l++) {
          const zPos = -0.022 - l * 0.018;
          const yPos = -0.014 - l * 0.004;
          const lace1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.046, 6), shoeWhiteMat);
          lace1.position.set(0, yPos, zPos);
          lace1.rotation.z = Math.PI / 2;
          lace1.rotation.y = 0.35;
          shoeGroup.add(lace1);

          const lace2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.046, 6), shoeWhiteMat);
          lace2.position.set(0, yPos + 0.001, zPos);
          lace2.rotation.z = Math.PI / 2;
          lace2.rotation.y = -0.35;
          shoeGroup.add(lace2);
        }

        legPivot.add(shoeGroup);
        return legPivot;
      }

      const leftLeg = buildSlimLeg(-1);
      const rightLeg = buildSlimLeg(1);
      hips.add(leftLeg, rightLeg);

      // --------------------------------------------------------------------------
      // E. Light Sky-Blue Pullover Hoodie (#92BCE3), Drawstrings & Kangaroo Pocket
      // --------------------------------------------------------------------------
      const torso = new THREE.Group();
      torso.position.y = 0.01;
      hips.add(torso);

      // Sculpted relaxed pullover hoodie torso (y = 0.00 to 0.40 -> world y = 0.85 to 1.25)
      const torsoGeo = new THREE.CylinderGeometry(0.146, 0.168, 0.40, 32, 14);
      const tPos = torsoGeo.attributes.position;
      const tv = new THREE.Vector3();
      for (let i = 0; i < tPos.count; i++) {
        tv.fromBufferAttribute(tPos, i);
        const ny = (tv.y + 0.20) / 0.40; // 0 (bottom hem) to 1 (shoulders)
        // Subtle natural feminine waist taper at ny = 0.38 and gentle chest volume at ny = 0.68
        const waistCurve = -Math.exp(-Math.pow((ny - 0.36) / 0.22, 2)) * 0.06;
        const chestCurve = Math.exp(-Math.pow((ny - 0.68) / 0.20, 2)) * 0.07;
        tv.x *= 1.08 + waistCurve;
        tv.z *= 0.80 + waistCurve * 0.5;
        if (tv.z < 0) {
          tv.z -= chestCurve * 0.26 * Math.cos((tv.x / 0.16) * Math.PI * 0.5);
        }
        tPos.setXYZ(i, tv.x, tv.y, tv.z);
      }
      torsoGeo.computeVertexNormals();

      const torsoMesh = new THREE.Mesh(torsoGeo, hoodieMat);
      torsoMesh.position.y = 0.20;
      torsoMesh.castShadow = true;
      torsoMesh.receiveShadow = true;
      torso.add(torsoMesh);

      // Ribbed knit waist hem at bottom of hoodie (world y ≈ 0.84)
      const waistHemGeo = new THREE.CylinderGeometry(0.164, 0.162, 0.045, 32);
      const waistHem = new THREE.Mesh(waistHemGeo, hoodieRibMat);
      waistHem.position.y = 0.012;
      waistHem.scale.set(1.06, 1.0, 0.82);
      waistHem.castShadow = true;
      torso.add(waistHem);

      // Front Kangaroo Pouch Pocket (-Z front, world y ≈ 0.87 to 1.01)
      function buildKangarooPocket() {
        const pocketGroup = new THREE.Group();
        pocketGroup.position.set(0, 0.095, -0.130);
        pocketGroup.rotation.x = -0.03;

        // Trapezoidal pouch shape with angled side hand openings
        const wBot = 0.215;
        const wTop = 0.135;
        const h = 0.125;
        const kShape = new THREE.Shape();
        kShape.moveTo(-wTop * 0.5, h * 0.5);
        kShape.lineTo(wTop * 0.5, h * 0.5);
        kShape.lineTo(wBot * 0.5, -h * 0.5);
        kShape.lineTo(-wBot * 0.5, -h * 0.5);
        kShape.closePath();

        const kGeo = new THREE.ExtrudeGeometry(kShape, {
          depth: 0.016,
          bevelEnabled: true,
          bevelSegments: 2,
          steps: 1,
          bevelSize: 0.004,
          bevelThickness: 0.004
        });
        kGeo.rotateY(Math.PI); // Face -Z
        const kMesh = new THREE.Mesh(kGeo, hoodieMat);
        kMesh.castShadow = true;
        pocketGroup.add(kMesh);

        // Stitched border seam trim along angled pocket openings
        [-1, 1].forEach(side => {
          const seamCurve = new THREE.LineCurve3(
            new THREE.Vector3(side * wTop * 0.5, h * 0.5, -0.018),
            new THREE.Vector3(side * wBot * 0.5, -h * 0.5, -0.018)
          );
          const seamGeo = new THREE.TubeGeometry(seamCurve, 4, 0.0032, 6, false);
          pocketGroup.add(new THREE.Mesh(seamGeo, hoodieRibMat));
        });

        return pocketGroup;
      }
      torso.add(buildKangarooPocket());

      // Sculpted Folded Hood Collar Around Neck & Draped Back Hood
      const collarGeo = new THREE.TorusGeometry(0.118, 0.036, 16, 32);
      collarGeo.rotateX(Math.PI / 2 - 0.24);
      const collarMesh = new THREE.Mesh(collarGeo, hoodieMat);
      collarMesh.position.set(0, 0.395, -0.006);
      collarMesh.castShadow = true;
      torso.add(collarMesh);

      const innerCollarGeo = new THREE.TorusGeometry(0.092, 0.024, 12, 28);
      innerCollarGeo.rotateX(Math.PI / 2 - 0.20);
      const innerCollar = new THREE.Mesh(innerCollarGeo, hoodieRibMat);
      innerCollar.position.set(0, 0.405, -0.010);
      torso.add(innerCollar);

      // Draped hood resting on upper back (+Z)
      const backHoodGeo = new THREE.SphereGeometry(0.165, 24, 18);
      backHoodGeo.scale(1.18, 0.62, 0.72);
      const backHood = new THREE.Mesh(backHoodGeo, hoodieRibMat);
      backHood.position.set(0, 0.365, 0.105);
      backHood.rotation.x = -0.32;
      backHood.castShadow = true;
      torso.add(backHood);

      // Two Dangling Powder-Blue Drawstrings with Aglets on Chest (-Z)
      function buildDrawstring(xOffset, length) {
        const pivot = new THREE.Group();
        pivot.position.set(xOffset, 0.375, -0.125);

        const cordGeo = new THREE.CylinderGeometry(0.0075, 0.0075, length, 10);
        const cord = new THREE.Mesh(cordGeo, drawstringMat);
        cord.position.y = -length * 0.5;
        cord.castShadow = true;
        pivot.add(cord);

        const agletGeo = new THREE.CapsuleGeometry(0.0095, 0.016, 6, 10);
        const aglet = new THREE.Mesh(agletGeo, hoodieRibMat);
        aglet.position.y = -length - 0.008;
        pivot.add(aglet);

        return pivot;
      }
      const rightChestString = buildDrawstring(0.044, 0.155);
      const leftChestString = buildDrawstring(-0.044, 0.165);
      torso.add(rightChestString, leftChestString);

      // --------------------------------------------------------------------------
      // F. Realistic Articulated 5-Finger Hands & Long Hoodie Sleeves
      // --------------------------------------------------------------------------
      function buildArticulatedHand(sideSign) {
        // sideSign = +1 (Character's Right Hand, +X), -1 (Character's Left Hand, -X)
        const handPivot = new THREE.Group();

        // Anatomical sculpted palm (wider across knuckles, tapered at wrist)
        const palmGeo = new THREE.BoxGeometry(0.044, 0.054, 0.020, 4, 4, 3);
        const pPos = palmGeo.attributes.position;
        const pv = new THREE.Vector3();
        for (let i = 0; i < pPos.count; i++) {
          pv.fromBufferAttribute(pPos, i);
          const tKnuckle = 0.5 - pv.y / 0.054;
          const widthScale = 0.76 + tKnuckle * 0.34;
          const thickScale = 1.0 - Math.abs(pv.x / 0.022) * 0.24;
          pv.x *= widthScale;
          pv.z *= thickScale;
          pv.x -= sideSign * Math.pow(pv.z / 0.011, 2) * 0.0025;
          pPos.setXYZ(i, pv.x, pv.y, pv.z);
        }
        palmGeo.computeVertexNormals();

        const palmMesh = new THREE.Mesh(palmGeo, skinMat);
        palmMesh.position.y = -0.026;
        palmMesh.castShadow = true;
        handPivot.add(palmMesh);

        // Soft thenar muscle pad at thumb base
        const thenarGeo = new THREE.SphereGeometry(0.013, 12, 10);
        thenarGeo.scale(0.95, 1.35, 0.85);
        const thenarMesh = new THREE.Mesh(thenarGeo, skinMat);
        thenarMesh.position.set(-sideSign * 0.013, -0.029, -0.006);
        handPivot.add(thenarMesh);

        function createTwoSegmentFinger(radius, len1, len2) {
          const baseJoint = new THREE.Group();

          const seg1Geo = new THREE.CapsuleGeometry(radius, len1, 6, 10);
          const seg1 = new THREE.Mesh(seg1Geo, skinMat);
          seg1.position.y = -len1 * 0.5;
          seg1.castShadow = true;
          baseJoint.add(seg1);

          const midJoint = new THREE.Group();
          midJoint.position.y = -len1;
          baseJoint.add(midJoint);

          const seg2Geo = new THREE.CapsuleGeometry(radius * 0.86, len2, 6, 10);
          const seg2 = new THREE.Mesh(seg2Geo, skinMat);
          seg2.position.y = -len2 * 0.5;
          seg2.castShadow = true;
          midJoint.add(seg2);

          return { baseJoint, midJoint };
        }

        // 1. Opposable 2-Segment Thumb (Inner/Front side: -sideSign, -Z)
        const thumb = createTwoSegmentFinger(0.0068, 0.018, 0.015);
        thumb.baseJoint.position.set(-sideSign * 0.022, -0.028, -0.007);
        thumb.baseJoint.rotation.z = -sideSign * 0.60;
        thumb.baseJoint.rotation.x = 0.34;
        thumb.midJoint.rotation.z = sideSign * 0.28;
        handPivot.add(thumb.baseJoint);

        // 2. Four Distinct Graduated Fingers (Index, Middle, Ring, Pinky)
        const fingerSpecs = [
          { xOff: -sideSign * 0.0175, r: 0.0060, l1: 0.020, l2: 0.016, splay: -sideSign * 0.05 },
          { xOff: -sideSign * 0.0058, r: 0.0064, l1: 0.023, l2: 0.018, splay: -sideSign * 0.01 },
          { xOff:  sideSign * 0.0062, r: 0.0058, l1: 0.020, l2: 0.016, splay:  sideSign * 0.03 },
          { xOff:  sideSign * 0.0175, r: 0.0050, l1: 0.015, l2: 0.013, splay:  sideSign * 0.07 }
        ];

        const fingers = fingerSpecs.map(spec => {
          const f = createTwoSegmentFinger(spec.r, spec.l1, spec.l2);
          f.baseJoint.position.set(spec.xOff, -0.051, 0);
          f.baseJoint.rotation.z = spec.splay;
          f.baseSplay = spec.splay;
          handPivot.add(f.baseJoint);
          return f;
        });

        function setHandPose(curlAmount, spreadAmount) {
          const baseCurl = -sideSign * curlAmount * 0.66;
          const midCurl = -sideSign * curlAmount * 0.80;

          fingers.forEach((f, idx) => {
            const stagger = 1 + idx * 0.08;
            f.baseJoint.rotation.z = f.baseSplay * (1 + spreadAmount * 2.2) + baseCurl * stagger;
            f.midJoint.rotation.z = midCurl * stagger;
          });

          thumb.baseJoint.rotation.z = -sideSign * (0.60 + spreadAmount * 0.24 - curlAmount * 0.20);
          thumb.midJoint.rotation.z = sideSign * (0.28 + curlAmount * 0.34);
        }

        setHandPose(0.32, 0.0);
        return { handPivot, setHandPose };
      }

      function buildHoodieArm(sideSign) {
        const armPivot = new THREE.Group();
        armPivot.position.set(sideSign * 0.176, 0.355, 0);

        // Relaxed shoulder cap
        const shoulderGeo = new THREE.SphereGeometry(0.062, 18, 16);
        const shoulderMesh = new THREE.Mesh(shoulderGeo, hoodieMat);
        shoulderMesh.castShadow = true;
        armPivot.add(shoulderMesh);

        // Long sky-blue sweatshirt sleeve reaching mid-hip
        const sleeveGeo = new THREE.CylinderGeometry(0.052, 0.060, 0.37, 18);
        const sleeveMesh = new THREE.Mesh(sleeveGeo, hoodieMat);
        sleeveMesh.position.y = -0.185;
        sleeveMesh.castShadow = true;
        armPivot.add(sleeveMesh);

        // Ribbed knit sleeve cuff
        const cuffGeo = new THREE.CylinderGeometry(0.048, 0.044, 0.044, 18);
        const cuffMesh = new THREE.Mesh(cuffGeo, hoodieRibMat);
        cuffMesh.position.y = -0.382;
        cuffMesh.castShadow = true;
        armPivot.add(cuffMesh);

        // Realistic 5-Finger Hand emerging cleanly from cuff
        const hand = buildArticulatedHand(sideSign);
        hand.handPivot.position.y = -0.402;
        armPivot.add(hand.handPivot);

        return { armPivot, hand };
      }

      const rightArm = buildHoodieArm(1);   // +X Character's Right Arm
      const leftArm = buildHoodieArm(-1);   // -X Character's Left Arm
      torso.add(rightArm.armPivot, leftArm.armPivot);

      // --------------------------------------------------------------------------
      // G. Sculpted Teenage Anime Head, Sapphire-Blue 3D Eyes, Nose & Articulated Smile
      // --------------------------------------------------------------------------
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.40, -0.004);
      torso.add(headGroup);

      // Slender teenage neck
      const neckGeo = new THREE.CylinderGeometry(0.043, 0.052, 0.095, 18);
      const neckMesh = new THREE.Mesh(neckGeo, skinMat);
      neckMesh.position.y = 0.032;
      neckMesh.castShadow = true;
      headGroup.add(neckMesh);

      // Sculpted Teenage Anime Head Mesh (#FCE5D6)
      const headRadius = 0.156;
      const headGeo = new THREE.SphereGeometry(headRadius, 64, 48);
      const hPos = headGeo.attributes.position;
      const hv = new THREE.Vector3();

      for (let i = 0; i < hPos.count; i++) {
        hv.fromBufferAttribute(hPos, i);
        const ny = hv.y / headRadius; // -1 (chin) to +1 (crown)

        // Soft cheek fullness around mid-lower face
        const cheekBell = Math.exp(-Math.pow((ny + 0.22) / 0.34, 2));
        hv.x *= 1.00 + cheekBell * 0.055;

        // Graceful tapered teenage anime chin
        if (ny < -0.38) {
          const chinT = Math.min(1, (-0.38 - ny) / 0.62);
          hv.x *= 1.0 - chinT * 0.22;
          hv.z *= 1.0 - chinT * 0.12;
        }

        // Gently flatten front eye/face plane (-Z) so 3D eyes & smile sit cleanly
        if (hv.z < 0) {
          hv.z *= 0.92;
        }

        hPos.setXYZ(i, hv.x, hv.y, hv.z);
      }
      headGeo.computeVertexNormals();

      const headCenterY = 0.188;
      const headMesh = new THREE.Mesh(headGeo, skinMat);
      headMesh.position.y = headCenterY;
      headMesh.castShadow = true;
      headMesh.receiveShadow = true;
      headGroup.add(headMesh);

      // Delicate Ears
      [-1, 1].forEach(side => {
        const earGeo = new THREE.SphereGeometry(0.026, 14, 12);
        earGeo.scale(0.46, 1.08, 0.78);
        const ear = new THREE.Mesh(earGeo, skinMat);
        ear.position.set(side * 0.156, headCenterY - 0.014, 0.008);
        ear.rotation.z = -side * 0.12;
        headGroup.add(ear);
      });

      // --- Multi-Layered 3D Sapphire-Blue Anime Eyes (#254E80 -> #5B96D8) ---
      function buildSapphireAnimeEye(sideSign) {
        // sideSign = +1 (Character's Right Eye, +X), -1 (Character's Left Eye, -X)
        const eyePivot = new THREE.Group();
        eyePivot.position.set(sideSign * 0.056, headCenterY - 0.012, -0.130);
        eyePivot.rotation.y = sideSign * 0.25;
        eyePivot.rotation.x = 0.02;

        // 1. Curved White Sclera Base
        const scleraGeo = new THREE.SphereGeometry(0.030, 28, 22);
        scleraGeo.scale(1.06, 1.12, 0.30);
        const scleraMesh = new THREE.Mesh(scleraGeo, scleraMat);
        eyePivot.add(scleraMesh);

        // 2. Multi-Layered Glossy Sapphire-Blue Iris (Clearcoat)
        const irisGeo = new THREE.SphereGeometry(0.0225, 28, 22);
        irisGeo.scale(0.92, 1.14, 0.34);
        const irisMesh = new THREE.Mesh(irisGeo, irisMat);
        irisMesh.position.set(-sideSign * 0.001, -0.001, -0.006);
        eyePivot.add(irisMesh);

        // 3. Two Crisp White 3D Specular Catchlights
        const bigCatchGeo = new THREE.SphereGeometry(0.0058, 12, 10);
        bigCatchGeo.scale(0.88, 1.14, 0.42);
        const bigCatch = new THREE.Mesh(bigCatchGeo, catchlightMat);
        bigCatch.position.set(0.0075, 0.0095, -0.0135);
        eyePivot.add(bigCatch);

        const smallCatchGeo = new THREE.SphereGeometry(0.0028, 10, 8);
        smallCatchGeo.scale(1.0, 1.0, 0.45);
        const smallCatch = new THREE.Mesh(smallCatchGeo, catchlightMat);
        smallCatch.position.set(-0.0085, -0.0095, -0.0130);
        eyePivot.add(smallCatch);

        // 4. Thick Curved Dark-Navy Upper Eyelash Arch
        const upperLashCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-sideSign * 0.029, 0.006, -0.006),
          new THREE.Vector3(-sideSign * 0.014, 0.028, -0.010),
          new THREE.Vector3( sideSign * 0.012, 0.030, -0.010),
          new THREE.Vector3( sideSign * 0.030, 0.010, -0.006),
          new THREE.Vector3( sideSign * 0.035, 0.014, -0.005)
        ]);
        const upperLashGeo = new THREE.TubeGeometry(upperLashCurve, 22, 0.0031, 8, false);
        eyePivot.add(new THREE.Mesh(upperLashGeo, lashMat));

        // Subtle lower lash line
        const lowerLashCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-sideSign * 0.015, -0.029, -0.007),
          new THREE.Vector3(0, -0.032, -0.008),
          new THREE.Vector3( sideSign * 0.016, -0.028, -0.007)
        ]);
        const lowerLashGeo = new THREE.TubeGeometry(lowerLashCurve, 14, 0.0012, 6, false);
        eyePivot.add(new THREE.Mesh(lowerLashGeo, browMat));

        // 5. Articulated 3D Upper Eyelid Shell (Closes smoothly during blinks)
        const lidGroup = new THREE.Group();
        const lidShellGeo = new THREE.SphereGeometry(0.0315, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
        lidShellGeo.scale(1.10, 1.18, 0.38);
        lidGroup.add(new THREE.Mesh(lidShellGeo, skinMat));

        const closedRimCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-sideSign * 0.030, 0.001, -0.009),
          new THREE.Vector3(0, 0.006, -0.0135),
          new THREE.Vector3( sideSign * 0.030, 0.001, -0.009)
        ]);
        const closedRimGeo = new THREE.TubeGeometry(closedRimCurve, 16, 0.0026, 8, false);
        lidGroup.add(new THREE.Mesh(closedRimGeo, lashMat));

        lidGroup.rotation.x = -1.15;
        lidGroup.visible = false;
        eyePivot.add(lidGroup);

        // 6. Thin Expressive Dark-Navy Eyebrow cleanly above the eye
        const browCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-sideSign * 0.020, 0.041, -0.008),
          new THREE.Vector3(0, 0.046, -0.009),
          new THREE.Vector3( sideSign * 0.021, 0.041, -0.008)
        ]);
        const browGeo = new THREE.TubeGeometry(browCurve, 14, 0.0016, 8, false);
        eyePivot.add(new THREE.Mesh(browGeo, browMat));

        headGroup.add(eyePivot);
        return { eyePivot, lidGroup };
      }

      const rightEye = buildSapphireAnimeEye(1);
      const leftEye = buildSapphireAnimeEye(-1);

      // --- Tiny Sculpted 3D Nose ---
      const noseGeo = new THREE.SphereGeometry(0.0055, 14, 12);
      noseGeo.scale(0.78, 1.25, 0.95);
      const noseMesh = new THREE.Mesh(noseGeo, noseTintMat);
      noseMesh.position.set(0, headCenterY - 0.033, -0.146);
      headGroup.add(noseMesh);

      // --- Soft Pink Cheek Blush ---
      [-1, 1].forEach(side => {
        const glowGeo = new THREE.CircleGeometry(0.019, 18);
        glowGeo.scale(1.35, 0.68, 1);
        glowGeo.rotateY(Math.PI);
        const blushMesh = new THREE.Mesh(glowGeo, cheekGlowMat);
        blushMesh.position.set(side * 0.074, headCenterY - 0.038, -0.123);
        blushMesh.rotation.y = side * 0.42;
        blushMesh.rotation.x = 0.15;
        headGroup.add(blushMesh);
      });

      // --- Articulated 3D Curved Smile (Opens happily in Wave & Jump) ---
      const mouthGroup = new THREE.Group();
      mouthGroup.position.set(0, headCenterY - 0.062, -0.138);
      headGroup.add(mouthGroup);

      const closedSmileCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.014, 0.003, 0.002),
        new THREE.Vector3(-0.006, -0.0015, -0.001),
        new THREE.Vector3(0.0, -0.0022, -0.0015),
        new THREE.Vector3(0.006, -0.0015, -0.001),
        new THREE.Vector3(0.014, 0.003, 0.002)
      ]);
      const closedSmileGeo = new THREE.TubeGeometry(closedSmileCurve, 18, 0.0015, 8, false);
      const closedSmileMesh = new THREE.Mesh(closedSmileGeo, mouthLineMat);
      mouthGroup.add(closedSmileMesh);

      const openMouthGroup = new THREE.Group();
      openMouthGroup.visible = false;
      openMouthGroup.scale.set(0.01, 0.01, 1);

      const openCavityGeo = new THREE.SphereGeometry(0.011, 16, 12);
      openCavityGeo.scale(1.18, 0.92, 0.35);
      const openCavity = new THREE.Mesh(openCavityGeo, mouthInnerMat);
      openCavity.position.set(0, -0.003, 0.001);
      openMouthGroup.add(openCavity);

      const tongueGeo = new THREE.SphereGeometry(0.0072, 12, 10);
      tongueGeo.scale(1.15, 0.72, 0.35);
      const tongueMesh = new THREE.Mesh(tongueGeo, tongueMat);
      tongueMesh.position.set(0, -0.0065, -0.0015);
      openMouthGroup.add(tongueMesh);

      const openLipRimGeo = new THREE.TorusGeometry(0.0108, 0.0014, 8, 20);
      openLipRimGeo.scale(1.18, 0.92, 0.6);
      const openLipRim = new THREE.Mesh(openLipRimGeo, mouthLineMat);
      openLipRim.position.set(0, -0.003, -0.002);
      openMouthGroup.add(openLipRim);

      mouthGroup.add(openMouthGroup);

      // --------------------------------------------------------------------------
      // H. Long Dark Navy-Blue Hair (#1E2D4A): Bangs, Asymmetric Front Locks & Spring Back Hair
      // --------------------------------------------------------------------------
      const hairGroup = new THREE.Group();
      hairGroup.position.y = headCenterY;
      headGroup.add(hairGroup);

      // 1. Fitted Crown & Upper Back Hair Cap (Open at front face)
      const topCapGeo = new THREE.SphereGeometry(0.166, 42, 30, 0, Math.PI * 2, 0, Math.PI * 0.56);
      const topCap = new THREE.Mesh(topCapGeo, hairMainMat);
      topCap.position.set(0, 0.008, 0.008);
      topCap.rotation.x = 0.24;
      topCap.castShadow = true;
      hairGroup.add(topCap);

      // Back occipital hair shell (+Z)
      const backShellGeo = new THREE.SphereGeometry(0.165, 36, 26, -Math.PI * 0.14, Math.PI * 1.28, Math.PI * 0.20, Math.PI * 0.76);
      const backShell = new THREE.Mesh(backShellGeo, hairMainMat);
      backShell.position.set(0, 0.0, 0.006);
      backShell.castShadow = true;
      hairGroup.add(backShell);

      // 2. Layered Front Bangs (Ending cleanly at y >= +0.032 above eyebrows so eyes are 100% clear)
      const bangSpecs = [
        { x0: -0.108, x1: -0.118, y1: 0.034, zMid: -0.148, zEnd: -0.132, rx: 0.012, mat: hairMainMat },
        { x0: -0.086, x1: -0.092, y1: 0.038, zMid: -0.155, zEnd: -0.140, rx: 0.013, mat: hairSheenMat },
        { x0: -0.064, x1: -0.068, y1: 0.035, zMid: -0.160, zEnd: -0.145, rx: 0.014, mat: hairMainMat },
        { x0: -0.042, x1: -0.044, y1: 0.042, zMid: -0.163, zEnd: -0.148, rx: 0.013, mat: hairSheenMat },
        { x0: -0.020, x1: -0.022, y1: 0.034, zMid: -0.165, zEnd: -0.150, rx: 0.014, mat: hairMainMat },
        { x0:  0.004, x1:  0.002, y1: 0.036, zMid: -0.165, zEnd: -0.150, rx: 0.014, mat: hairSheenMat },
        { x0:  0.028, x1:  0.025, y1: 0.044, zMid: -0.164, zEnd: -0.149, rx: 0.012, mat: hairMainMat },
        { x0:  0.050, x1:  0.048, y1: 0.035, zMid: -0.161, zEnd: -0.146, rx: 0.014, mat: hairSheenMat },
        { x0:  0.074, x1:  0.074, y1: 0.039, zMid: -0.157, zEnd: -0.142, rx: 0.013, mat: hairMainMat },
        { x0:  0.098, x1:  0.104, y1: 0.034, zMid: -0.150, zEnd: -0.135, rx: 0.012, mat: hairSheenMat },
        // Upper volume bangs for layered depth
        { x0: -0.052, x1: -0.055, y1: 0.048, zMid: -0.167, zEnd: -0.152, rx: 0.011, mat: hairSheenMat },
        { x0:  0.012, x1:  0.010, y1: 0.046, zMid: -0.168, zEnd: -0.154, rx: 0.012, mat: hairMainMat },
        { x0:  0.062, x1:  0.064, y1: 0.047, zMid: -0.166, zEnd: -0.151, rx: 0.011, mat: hairSheenMat }
      ];

      bangSpecs.forEach(b => {
        const pts = [
          new THREE.Vector3(b.x0 * 0.65, 0.148, -0.068),
          new THREE.Vector3(b.x0 * 0.92, 0.098, b.zMid),
          new THREE.Vector3(b.x1, b.y1, b.zEnd)
        ];
        hairGroup.add(createTaperedHairLock(pts, b.rx, 0.006, 0.0015, 0.0015, b.mat, 16, 8));
      });

      // 3. Signature Asymmetric Front Side Locks (Matching Reference Image 1000298163.jpg!)
      //    a) Character's LEFT side (-X, viewer's right): Long sleek strand draping forward over left chest/hoodie
      const leftChestLockPivot = new THREE.Group();
      leftChestLockPivot.position.set(-0.125, 0.06, -0.055);
      hairGroup.add(leftChestLockPivot);

      const leftLongPts = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.022, -0.11, -0.038),
        new THREE.Vector3(-0.008, -0.24, -0.072),
        new THREE.Vector3( 0.018, -0.37, -0.088),
        new THREE.Vector3( 0.034, -0.46, -0.082)
      ];
      leftChestLockPivot.add(createTaperedHairLock(leftLongPts, 0.018, 0.011, 0.0018, 0.0018, hairMainMat, 24, 10));

      const leftSubWispPts = [
        new THREE.Vector3(0.004, -0.02, -0.004),
        new THREE.Vector3(-0.014, -0.13, -0.044),
        new THREE.Vector3( 0.004, -0.28, -0.076)
      ];
      leftChestLockPivot.add(createTaperedHairLock(leftSubWispPts, 0.009, 0.006, 0.001, 0.001, hairSheenMat, 16, 8));

      //    b) Character's RIGHT side (+X, viewer's left): Shorter cheek-framing lock curving to chin level
      const rightCheekPts = [
        new THREE.Vector3(0.122, 0.08, -0.052),
        new THREE.Vector3(0.148, -0.02, -0.075),
        new THREE.Vector3(0.132, -0.105, -0.078),
        new THREE.Vector3(0.102, -0.155, -0.068)
      ];
      hairGroup.add(createTaperedHairLock(rightCheekPts, 0.017, 0.010, 0.0016, 0.0016, hairMainMat, 18, 8));

      // Subtle side temple wisp behind right cheek lock
      const rightTemplePts = [
        new THREE.Vector3(0.135, 0.06, -0.02),
        new THREE.Vector3(0.165, -0.06, -0.03),
        new THREE.Vector3(0.152, -0.17, -0.02)
      ];
      hairGroup.add(createTaperedHairLock(rightTemplePts, 0.014, 0.009, 0.0015, 0.0015, hairSheenMat, 16, 8));

      // 4. Full Waist-Length Flowing Back Hair with Spring-Physics Sway (18 Layered Strands)
      const backHairPivot = new THREE.Group();
      backHairPivot.position.set(0, 0.05, 0.068);
      hairGroup.add(backHairPivot);

      const backHairStrands = [];
      const strandCount = 17;
      for (let i = 0; i < strandCount; i++) {
        const u = (i / (strandCount - 1)) * 2 - 1; // -1 (left) to +1 (right)
        const absU = Math.abs(u);
        const isOuter = absU > 0.55;
        const mat = i % 2 === 0 ? hairMainMat : hairSheenMat;

        // Silhouette flares gently outward past shoulders then tapers inward at waist tips
        const rootX = u * 0.135;
        const rootZ = (1 - absU * absU) * 0.085 - 0.02;

        const midX = u * (0.195 + (1 - absU) * 0.035);
        const midY = -0.34 - (1 - absU) * 0.04;
        const midZ = rootZ + 0.075 + (1 - absU) * 0.025;

        const tipX = u * (0.145 + (1 - absU) * 0.025);
        const tipY = -0.66 - (1 - absU * 0.7) * 0.09; // Reaches waist hem (world y ≈ 0.82)
        const tipZ = rootZ + 0.048 + (1 - absU) * 0.02;

        const pts = [
          new THREE.Vector3(rootX, 0.04, rootZ),
          new THREE.Vector3(u * 0.168, -0.14, rootZ + 0.045),
          new THREE.Vector3(midX, midY, midZ),
          new THREE.Vector3(tipX, tipY, tipZ)
        ];

        const startR = isOuter ? 0.026 : 0.032;
        const mesh = createTaperedHairLock(pts, startR, startR * 0.65, 0.0025, 0.0025, mat, 22, 8);
        backHairPivot.add(mesh);
        backHairStrands.push({ mesh, phase: i * 0.55, u });
      }

      // --------------------------------------------------------------------------
      // I. Real-Time Animation Controller (Blinking, Mouth Morph, 5-Finger Poses, Hair Physics)
      // --------------------------------------------------------------------------
      let blinkTimer = 2.8;
      let blinkProgress = 0;
      let isBlinking = false;
      let mouthOpenCurrent = 0;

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
        closedSmileMesh.visible = clamped < 0.35;
        openMouthGroup.visible = clamped >= 0.15;
        const s = Math.max(0.01, clamped);
        openMouthGroup.scale.set(0.55 + s * 0.45, s, 1);
      }

      function update(dt, state = {}) {
        const mode = state.mode || 'idle';
        const speed = state.speed || 0;
        const elapsed = state.elapsed !== undefined ? state.elapsed : performance.now() * 0.001;

        // 1. Periodic 3D Eyelid Blinking (every 3-4 seconds)
        blinkTimer -= dt;
        if (blinkTimer <= 0 && !isBlinking) {
          isBlinking = true;
          blinkTimer = 3.0 + Math.random() * 1.4;
        }
        if (isBlinking) {
          blinkProgress += dt * 11.5;
          if (blinkProgress >= 2.0) {
            blinkProgress = 0;
            isBlinking = false;
          }
          const wave = blinkProgress <= 1.0 ? blinkProgress : 2.0 - blinkProgress;
          applyBlinkAmount(wave);
        } else {
          applyBlinkAmount(0);
        }

        // 2. Pose Targets (-Z is forward: negative X rotation swings limbs forward)
        let targetRigY = 0;
        let targetRigScaleY = 1.0;
        let targetTorsoX = 0;
        let targetTorsoZ = 0;
        let targetHeadX = 0;
        let targetHeadY = 0;
        let targetLeftLegX = 0;
        let targetRightLegX = 0;
        let targetLeftArmX = 0;
        let targetRightArmX = 0;
        let targetLeftArmZ = -0.10; // Relaxed arms near sides matching reference pose
        let targetRightArmZ = 0.10;
        let targetLeftArmY = 0;
        let targetRightArmY = 0;
        let targetMouthOpen = 0;
        let targetHandCurl = 0.34;
        let targetHandSpread = 0.0;

        if (mode === 'idle') {
          const breath = Math.sin(elapsed * 2.2);
          targetRigY = breath * 0.010;
          targetTorsoX = -0.015 + breath * 0.010;
          targetHeadX = 0.015 + Math.sin(elapsed * 1.4) * 0.018;
          targetHeadY = Math.sin(elapsed * 0.8) * 0.055;
          targetLeftArmZ = -0.10 - breath * 0.015;
          targetRightArmZ = 0.10 + breath * 0.015;
          targetHandCurl = 0.34 + breath * 0.04;
        } else if (mode === 'walk') {
          const freq = 7.2;
          const stride = Math.sin(elapsed * freq);
          targetRigY = Math.abs(Math.cos(elapsed * freq)) * 0.028;
          targetTorsoX = -0.05;
          targetTorsoZ = stride * 0.028;
          targetHeadX = 0.025;
          targetLeftLegX = -stride * 0.48;
          targetRightLegX = stride * 0.48;
          targetLeftArmX = stride * 0.38;
          targetRightArmX = -stride * 0.38;
          targetLeftArmZ = -0.11;
          targetRightArmZ = 0.11;
          targetHandCurl = 0.38;
        } else if (mode === 'run') {
          const freq = 11.6;
          const stride = Math.sin(elapsed * freq);
          targetRigY = Math.abs(Math.cos(elapsed * freq)) * 0.062;
          targetTorsoX = -0.14;
          targetTorsoZ = stride * 0.048;
          targetHeadX = 0.07;
          targetLeftLegX = -stride * 0.85;
          targetRightLegX = stride * 0.85;
          targetLeftArmX = stride * 0.78;
          targetRightArmX = -stride * 0.78;
          targetLeftArmZ = -0.16;
          targetRightArmZ = 0.16;
          targetHandCurl = 0.62;
        } else if (mode === 'jump') {
          const phase = (elapsed * 2.0) % 1;
          const arc = Math.sin(phase * Math.PI);
          targetRigY = arc * 0.46;
          targetRigScaleY = phase < 0.12 ? 0.95 : (arc > 0.3 ? 1.02 : 1.0);
          targetTorsoX = arc > 0.25 ? 0.04 : -0.09;
          targetLeftLegX = -arc * 0.32;
          targetRightLegX = arc * 0.22;
          targetLeftArmZ = -0.18 - arc * 1.05;
          targetRightArmZ = 0.18 + arc * 1.05;
          targetLeftArmX = arc * 0.20;
          targetRightArmX = arc * 0.20;
          targetMouthOpen = arc > 0.2 ? 0.85 : 0.0;
          targetHandCurl = 0.10;
          targetHandSpread = arc * 0.82;
        } else if (mode === 'wave') {
          const breath = Math.sin(elapsed * 2.4);
          targetRigY = breath * 0.012;
          targetTorsoZ = 0.03;
          targetHeadY = -0.06;
          targetHeadX = 0.02 + Math.sin(elapsed * 4.0) * 0.022;
          // Raise Character's Right Arm (+X) cheerfully and wave 5-finger hand
          targetRightArmZ = 2.42 + Math.sin(elapsed * 8.0) * 0.24;
          targetRightArmX = 0.16;
          targetRightArmY = -0.22;
          targetLeftArmZ = -0.10;
          targetMouthOpen = 0.90;
          targetHandCurl = 0.05;
          targetHandSpread = 0.92;
        }

        const lerpRate = Math.min(1, dt * 12);
        rig.position.y = THREE.MathUtils.lerp(rig.position.y, targetRigY, lerpRate);
        rig.scale.y = THREE.MathUtils.lerp(rig.scale.y, targetRigScaleY, lerpRate);

        torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, targetTorsoX, lerpRate);
        torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, targetTorsoZ, lerpRate);
        headGroup.rotation.x = THREE.MathUtils.lerp(headGroup.rotation.x, targetHeadX, lerpRate);
        headGroup.rotation.y = THREE.MathUtils.lerp(headGroup.rotation.y, targetHeadY, lerpRate);

        leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, targetLeftLegX, lerpRate);
        rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, targetRightLegX, lerpRate);

        leftArm.armPivot.rotation.x = THREE.MathUtils.lerp(leftArm.armPivot.rotation.x, targetLeftArmX, lerpRate);
        rightArm.armPivot.rotation.x = THREE.MathUtils.lerp(rightArm.armPivot.rotation.x, targetRightArmX, lerpRate);
        leftArm.armPivot.rotation.z = THREE.MathUtils.lerp(leftArm.armPivot.rotation.z, targetLeftArmZ, lerpRate);
        rightArm.armPivot.rotation.z = THREE.MathUtils.lerp(rightArm.armPivot.rotation.z, targetRightArmZ, lerpRate);
        leftArm.armPivot.rotation.y = THREE.MathUtils.lerp(leftArm.armPivot.rotation.y, targetLeftArmY, lerpRate);
        rightArm.armPivot.rotation.y = THREE.MathUtils.lerp(rightArm.armPivot.rotation.y, targetRightArmY, lerpRate);

        // Update 5-finger articulated hands
        rightArm.hand.setHandPose(targetHandCurl, targetHandSpread);
        leftArm.hand.setHandPose(mode === 'wave' ? 0.30 : targetHandCurl, mode === 'wave' ? 0.05 : targetHandSpread);

        // Smooth mouth morph
        mouthOpenCurrent = THREE.MathUtils.lerp(mouthOpenCurrent, targetMouthOpen, lerpRate);
        applyMouthOpen(mouthOpenCurrent);

        // Gentle drawstring motion
        rightChestString.rotation.x = -torso.rotation.x * 0.8 + Math.sin(elapsed * 4.5) * 0.025;
        leftChestString.rotation.x = -torso.rotation.x * 0.8 + Math.cos(elapsed * 4.2) * 0.025;

        // 3. Spring-Damped Physics for Waist-Length Back Hair & Front Chest Lock
        const verticalImpulse = (targetRigY - rig.position.y) * 24.0;
        const backwardLift = (mode === 'run' ? 0.24 : mode === 'walk' ? 0.11 : 0.015) + speed * 0.06;
        const targetHairX = backwardLift + verticalImpulse * 0.16 + Math.sin(elapsed * 2.1) * 0.022;
        const targetHairZ = torso.rotation.z * 1.4 + Math.cos(elapsed * 1.8) * 0.025;

        const stiffness = 58.0;
        const damping = 7.2;

        const forceX = (targetHairX - hairSpring.angX) * stiffness;
        const forceZ = (targetHairZ - hairSpring.angZ) * stiffness;

        hairSpring.velX = (hairSpring.velX + forceX * dt) * Math.exp(-damping * dt);
        hairSpring.velZ = (hairSpring.velZ + forceZ * dt) * Math.exp(-damping * dt);

        hairSpring.angX += hairSpring.velX * dt;
        hairSpring.angZ += hairSpring.velZ * dt;

        backHairPivot.rotation.x = THREE.MathUtils.clamp(hairSpring.angX, -0.25, 0.45);
        backHairPivot.rotation.z = THREE.MathUtils.clamp(hairSpring.angZ, -0.35, 0.35);

        // Subtle individual hair strand breeze ripple
        for (let i = 0; i < backHairStrands.length; i++) {
          const s = backHairStrands[i];
          s.mesh.rotation.z = Math.sin(elapsed * 2.6 + s.phase) * 0.018;
        }

        // Subtle sway on longer front left chest lock
        leftChestLockPivot.rotation.x = -torso.rotation.x * 0.65 + Math.sin(elapsed * 2.4) * 0.02;
        leftChestLockPivot.rotation.z = -torso.rotation.z * 0.65 + Math.cos(elapsed * 2.1) * 0.02;
      }

      root.userData.update = update;
      return root;
    }
