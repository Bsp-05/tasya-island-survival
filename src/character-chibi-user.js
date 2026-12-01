// ============================================================================
// Karakter Chibi 3D — Pulau Tasya (3D Sculpted Face, Eyes, Mouth, 5-Finger Hands)
// Standar Koordinat: +Y = Atas (groundY = 0), -Z = Depan Karakter
// Cara pakai:
//   const playerChar = createChibiCharacter(THREE);
//   scene.add(playerChar.group);
//   // Di dalam game loop:
//   playerChar.update(dt, elapsedTime, { mode: 'walk', speed: 1.0 });
// ============================================================================
// CATATAN: Kode ini ditempel user (dari Gemini) 2026-11-30 08:38 WIB.
// Desain: Caca chibi — twin-tail coklat muda, hoodie kuning, rok, sneakers.
// Dipakai Caca sebagai BASE untuk 4 karakter Pulau Tasya (diadaptasi per karakter).
// ============================================================================
function createChibiCharacter(THREE) {
      // --------------------------------------------------------------------------
      // A. Procedural Textures (Silk Hair Strands & Layered Glossy Brown Iris)
      // --------------------------------------------------------------------------
      function createHairStrandTexture() {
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

        // Warm milk-tea brown base (#886750)
        ctx.fillStyle = '#886750';
        ctx.fillRect(0, 0, w, h);

        bCtx.fillStyle = '#808080';
        bCtx.fillRect(0, 0, w, h);

        // Fine vertical hair fibers & soft halo highlights
        for (let i = 0; i < 420; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          const len = 60 + Math.random() * 220;
          const lw = 0.8 + Math.random() * 1.8;
          const isHighlight = Math.random() > 0.48;

          ctx.strokeStyle = isHighlight
            ? 'rgba(176, 141, 114, 0.24)'
            : 'rgba(94, 68, 50, 0.24)';
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + (Math.random() - 0.5) * 3, y + len);
          ctx.stroke();

          const bv = isHighlight ? 175 : 85;
          bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
          bCtx.lineWidth = lw;
          bCtx.beginPath();
          bCtx.moveTo(x, y);
          bCtx.lineTo(x, y + len);
          bCtx.stroke();
        }

        // Anime hair halo band across mid-crown
        const halo = ctx.createLinearGradient(0, h * 0.28, 0, h * 0.56);
        halo.addColorStop(0.0, 'rgba(224, 194, 168, 0)');
        halo.addColorStop(0.5, 'rgba(224, 194, 168, 0.22)');
        halo.addColorStop(1.0, 'rgba(224, 194, 168, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, h * 0.28, w, h * 0.28);

        const map = new THREE.CanvasTexture(colorCanvas);
        map.colorSpace = THREE.SRGBColorSpace;
        map.wrapS = map.wrapT = THREE.RepeatWrapping;

        const bumpMap = new THREE.CanvasTexture(bumpCanvas);
        bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

        return { map, bumpMap };
      }

      function createIrisTexture() {
        const size = 512;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const cx = size * 0.5;
        const cy = size * 0.5;
        const r = size * 0.48;

        // Outer dark chocolate limbal ring (#3b2112)
        const baseGrad = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r);
        baseGrad.addColorStop(0.0, '#2a150b');
        baseGrad.addColorStop(0.45, '#5b361f');
        baseGrad.addColorStop(0.82, '#6e4228');
        baseGrad.addColorStop(0.94, '#3d2213');
        baseGrad.addColorStop(1.0, '#29150b');
        ctx.fillStyle = baseGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        // Warm golden-amber lower crescent reflection (#c7894c -> #f2be79)
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
        ctx.clip();

        const amberGlow = ctx.createRadialGradient(cx, cy + r * 0.45, 8, cx, cy + r * 0.38, r * 0.68);
        amberGlow.addColorStop(0.0, 'rgba(246, 194, 118, 0.92)');
        amberGlow.addColorStop(0.55, 'rgba(196, 130, 68, 0.55)');
        amberGlow.addColorStop(1.0, 'rgba(110, 66, 40, 0)');
        ctx.fillStyle = amberGlow;
        ctx.fillRect(0, 0, size, size);

        // Delicate radial iris lines
        for (let i = 0; i < 72; i++) {
          const ang = (i / 72) * Math.PI * 2;
          ctx.strokeStyle = i % 2 === 0
            ? 'rgba(38, 19, 9, 0.25)'
            : 'rgba(235, 178, 110, 0.16)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * (r * 0.28), cy + Math.sin(ang) * (r * 0.28));
          ctx.lineTo(cx + Math.cos(ang) * (r * 0.88), cy + Math.sin(ang) * (r * 0.88));
          ctx.stroke();
        }
        ctx.restore();

        // Deep rich pupil center
        const pupilGrad = ctx.createRadialGradient(cx, cy - 6, 4, cx, cy - 6, r * 0.36);
        pupilGrad.addColorStop(0.0, '#180b05');
        pupilGrad.addColorStop(0.75, '#261309');
        pupilGrad.addColorStop(1.0, 'rgba(42, 21, 11, 0)');
        ctx.fillStyle = pupilGrad;
        ctx.beginPath();
        ctx.arc(cx, cy - 6, r * 0.36, 0, Math.PI * 2);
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

        // Soft upper eyelid shadow transitioning to bright pearl white
        const grad = ctx.createLinearGradient(0, 0, 0, size);
        grad.addColorStop(0.0, '#cfc7d4');
        grad.addColorStop(0.28, '#f2eef5');
        grad.addColorStop(0.55, '#ffffff');
        grad.addColorStop(1.0, '#faf7f5');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        return tex;
      }

      // --------------------------------------------------------------------------
      // B. Helper: Tapered 3D Hair Lock Lofting Along CatmullRomCurve3
      // --------------------------------------------------------------------------
      function createTaperedHairLock(points, startRx, startRz, tipRx, tipRz, material, tubularSegs = 22, radialSegs = 12) {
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

          // Smooth organic taper from root to pointed tip
          const rootBulge = Math.sin(Math.min(1, t * 4) * (Math.PI * 0.5));
          const taper = Math.pow(1 - t, 0.72);
          const rx = THREE.MathUtils.lerp(tipRx, startRx, taper) * (0.75 + 0.25 * rootBulge);
          const rz = THREE.MathUtils.lerp(tipRz, startRz, taper) * (0.75 + 0.25 * rootBulge);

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
      // C. PBR Materials (Subsurface-feel Skin, Glossy Eyes, Silky Hair, Hoodie)
      // --------------------------------------------------------------------------
      const hairTex = createHairStrandTexture();
      const irisTex = createIrisTexture();
      const scleraTex = createScleraTexture();

      const skinMat = new THREE.MeshPhysicalMaterial({
        color: 0xffe6d5,
        roughness: 0.58,
        metalness: 0.0,
        sheen: 0.28,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color(0xffbfa8)
      });

      const noseTipMat = new THREE.MeshPhysicalMaterial({
        color: 0xfad2be,
        roughness: 0.55,
        sheen: 0.3,
        sheenColor: new THREE.Color(0xffb5a0)
      });

      const scleraMat = new THREE.MeshPhysicalMaterial({
        map: scleraTex,
        roughness: 0.18,
        clearcoat: 0.65,
        clearcoatRoughness: 0.12
      });

      const irisMat = new THREE.MeshPhysicalMaterial({
        map: irisTex,
        roughness: 0.10,
        metalness: 0.02,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06
      });

      const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const lashMat = new THREE.MeshStandardMaterial({ color: 0x2c170c, roughness: 0.45 });
      const browMat = new THREE.MeshStandardMaterial({ color: 0x6b4933, roughness: 0.55 });
      const blushLineMat = new THREE.MeshBasicMaterial({
        color: 0xf08694,
        transparent: true,
        opacity: 0.72
      });
      const cheekGlowMat = new THREE.MeshBasicMaterial({
        color: 0xff9aa6,
        transparent: true,
        opacity: 0.26,
        depthWrite: false
      });
      const mouthLineMat = new THREE.MeshStandardMaterial({ color: 0x8f483e, roughness: 0.45 });
      const mouthInnerMat = new THREE.MeshStandardMaterial({ color: 0x9e3b46, roughness: 0.6 });
      const tongueMat = new THREE.MeshStandardMaterial({ color: 0xff8fa3, roughness: 0.5 });

      const hairMainMat = new THREE.MeshStandardMaterial({
        map: hairTex.map,
        bumpMap: hairTex.bumpMap,
        bumpScale: 0.008,
        color: 0x9c785e,
        roughness: 0.52,
        metalness: 0.04
      });

      const hairHighlightMat = new THREE.MeshStandardMaterial({
        map: hairTex.map,
        bumpMap: hairTex.bumpMap,
        bumpScale: 0.006,
        color: 0xb38d71,
        roughness: 0.48,
        metalness: 0.05
      });

      const ribbonMat = new THREE.MeshPhysicalMaterial({
        color: 0xf7d060,
        roughness: 0.36,
        metalness: 0.04,
        sheen: 0.45,
        sheenColor: new THREE.Color(0xfff3b0)
      });

      const hoodieMat = new THREE.MeshStandardMaterial({
        color: 0xf5cf60,
        roughness: 0.76,
        metalness: 0.02
      });

      const hoodieRibMat = new THREE.MeshStandardMaterial({
        color: 0xe3b846,
        roughness: 0.82,
        metalness: 0.02
      });

      const starEmblemMat = new THREE.MeshStandardMaterial({
        color: 0xfff0b3,
        roughness: 0.62,
        metalness: 0.04
      });

      const stringMat = new THREE.MeshStandardMaterial({
        color: 0x7a808a,
        roughness: 0.62,
        metalness: 0.08
      });

      const skirtMat = new THREE.MeshStandardMaterial({
        color: 0x3b4252,
        roughness: 0.82,
        metalness: 0.03
      });

      const sockMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.85
      });

      const shoeYellowMat = new THREE.MeshStandardMaterial({
        color: 0xf5cf60,
        roughness: 0.52
      });

      const shoeWhiteMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.45
      });

      // --------------------------------------------------------------------------
      // D. Root Hierarchy & Lower Body (Feet resting cleanly on groundY = 0)
      // --------------------------------------------------------------------------
      const root = new THREE.Group();
      const rig = new THREE.Group();
      root.add(rig);

      const hips = new THREE.Group();
      hips.position.y = 0.62;
      rig.add(hips);

      // Pleated Chibi Skirt
      const skirtGeo = new THREE.CylinderGeometry(0.185, 0.265, 0.21, 28, 1);
      const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
      skirtMesh.position.y = -0.02;
      skirtMesh.scale.set(1.04, 1.0, 0.92);
      skirtMesh.castShadow = true;
      skirtMesh.receiveShadow = true;
      hips.add(skirtMesh);

      // Pleat ridges around skirt
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const pleatGeo = new THREE.BoxGeometry(0.026, 0.19, 0.022);
        const pleat = new THREE.Mesh(pleatGeo, skirtMat);
        pleat.position.set(Math.cos(a) * 0.23, -0.02, Math.sin(a) * 0.205);
        pleat.rotation.y = -a;
        pleat.rotation.x = 0.22;
        hips.add(pleat);
      }

      // Legs & Cute Sneakers (-Z is Forward)
      function buildLeg(sideSign) {
        const legPivot = new THREE.Group();
        legPivot.position.set(sideSign * 0.115, -0.05, 0);

        const thighGeo = new THREE.CylinderGeometry(0.066, 0.056, 0.34, 18);
        const thighMesh = new THREE.Mesh(thighGeo, skinMat);
        thighMesh.position.y = -0.17;
        thighMesh.castShadow = true;
        legPivot.add(thighMesh);

        // Soft white crew sock
        const sockGeo = new THREE.CylinderGeometry(0.059, 0.056, 0.13, 18);
        const sockMesh = new THREE.Mesh(sockGeo, sockMat);
        sockMesh.position.y = -0.37;
        sockMesh.castShadow = true;
        legPivot.add(sockMesh);

        const sockCuffGeo = new THREE.TorusGeometry(0.058, 0.014, 10, 20);
        sockCuffGeo.rotateX(Math.PI / 2);
        const sockCuff = new THREE.Mesh(sockCuffGeo, sockMat);
        sockCuff.position.y = -0.31;
        legPivot.add(sockCuff);

        // Sneaker pointing toward -Z (bottom sole touches y = 0 in world space)
        const shoeGroup = new THREE.Group();
        shoeGroup.position.set(0, -0.47, -0.035);

        const soleGeo = new THREE.BoxGeometry(0.145, 0.046, 0.235);
        const soleMesh = new THREE.Mesh(soleGeo, shoeWhiteMat);
        soleMesh.position.y = -0.077;
        soleMesh.castShadow = true;
        shoeGroup.add(soleMesh);

        const bodyShoeGeo = new THREE.CapsuleGeometry(0.068, 0.095, 8, 16);
        bodyShoeGeo.rotateX(Math.PI / 2);
        const bodyShoe = new THREE.Mesh(bodyShoeGeo, shoeYellowMat);
        bodyShoe.position.y = -0.025;
        bodyShoe.castShadow = true;
        shoeGroup.add(bodyShoe);

        // White toe cap at -Z front
        const toeGeo = new THREE.SphereGeometry(0.066, 16, 12);
        toeGeo.scale(1.0, 0.76, 1.05);
        const toeMesh = new THREE.Mesh(toeGeo, shoeWhiteMat);
        toeMesh.position.set(0, -0.032, -0.058);
        shoeGroup.add(toeMesh);

        legPivot.add(shoeGroup);
        return legPivot;
      }

      const leftLeg = buildLeg(-1);
      const rightLeg = buildLeg(1);
      hips.add(leftLeg, rightLeg);

      // --------------------------------------------------------------------------
      // E. Pastel Yellow Hoodie Torso, Drawstrings & 3D Star Pocket (-Z Front)
      // --------------------------------------------------------------------------
      const torso = new THREE.Group();
      torso.position.y = 0.02;
      hips.add(torso);

      const torsoGeo = new THREE.CylinderGeometry(0.185, 0.245, 0.42, 32, 10);
      const torsoMesh = new THREE.Mesh(torsoGeo, hoodieMat);
      torsoMesh.position.y = 0.21;
      torsoMesh.scale.set(1.06, 1.0, 0.88);
      torsoMesh.castShadow = true;
      torsoMesh.receiveShadow = true;
      torso.add(torsoMesh);

      // Ribbed bottom hem
      const hemGeo = new THREE.TorusGeometry(0.228, 0.032, 12, 32);
      hemGeo.rotateX(Math.PI / 2);
      hemGeo.scale(1.06, 0.88, 1.0);
      const hemMesh = new THREE.Mesh(hemGeo, hoodieRibMat);
      hemMesh.position.y = 0.02;
      torso.add(hemMesh);

      // Thick folded 3D hood collar around neck
      const collarGeo = new THREE.TorusGeometry(0.165, 0.052, 16, 32);
      collarGeo.rotateX(Math.PI / 2 - 0.22);
      const collarMesh = new THREE.Mesh(collarGeo, hoodieMat);
      collarMesh.position.set(0, 0.41, -0.01);
      collarMesh.castShadow = true;
      torso.add(collarMesh);

      // Inner hood fold accent
      const innerCollarGeo = new THREE.TorusGeometry(0.135, 0.034, 12, 28);
      innerCollarGeo.rotateX(Math.PI / 2 - 0.18);
      const innerCollar = new THREE.Mesh(innerCollarGeo, hoodieRibMat);
      innerCollar.position.set(0, 0.425, -0.015);
      torso.add(innerCollar);

      // Draped hood resting behind shoulders (+Z back)
      const backHoodGeo = new THREE.SphereGeometry(0.215, 24, 18);
      backHoodGeo.scale(1.24, 0.64, 0.82);
      const backHood = new THREE.Mesh(backHoodGeo, hoodieRibMat);
      backHood.position.set(0, 0.37, 0.135);
      backHood.rotation.x = -0.35;
      backHood.castShadow = true;
      torso.add(backHood);

      // Two Hanging Grey Drawstrings (#7a808a) on Front Chest (-Z)
      function buildDrawstring(xOffset, length) {
        const pivot = new THREE.Group();
        pivot.position.set(xOffset, 0.385, -0.168);

        const cordGeo = new THREE.CylinderGeometry(0.011, 0.011, length, 10);
        const cord = new THREE.Mesh(cordGeo, stringMat);
        cord.position.y = -length * 0.5;
        cord.castShadow = true;
        pivot.add(cord);

        const tipGeo = new THREE.CapsuleGeometry(0.014, 0.02, 6, 10);
        const tip = new THREE.Mesh(tipGeo, stringMat);
        tip.position.y = -length - 0.01;
        pivot.add(tip);

        return pivot;
      }
      const rightChestString = buildDrawstring(0.056, 0.21);
      const leftChestString = buildDrawstring(-0.056, 0.225);
      torso.add(rightChestString, leftChestString);

      // Extruded 3D 5-Pointed Star Pocket on Left Chest (-X, -Z Front)
      function buildStarPocket() {
        const pocketGroup = new THREE.Group();
        // -X is character's left chest (appears on right side when viewed from front)
        pocketGroup.position.set(-0.108, 0.215, -0.186);
        pocketGroup.rotation.y = -0.34;
        pocketGroup.rotation.x = 0.11;

        // Rounded pocket shape
        const w = 0.098;
        const h = 0.106;
        const r = 0.016;
        const pShape = new THREE.Shape();
        pShape.moveTo(-w * 0.5, h * 0.5);
        pShape.lineTo(w * 0.5, h * 0.5);
        pShape.lineTo(w * 0.5, -h * 0.5 + r);
        pShape.quadraticCurveTo(w * 0.5, -h * 0.5, w * 0.5 - r, -h * 0.5);
        pShape.lineTo(-w * 0.5 + r, -h * 0.5);
        pShape.quadraticCurveTo(-w * 0.5, -h * 0.5, -w * 0.5, -h * 0.5 + r);
        pShape.closePath();

        const pGeo = new THREE.ExtrudeGeometry(pShape, {
          depth: 0.014,
          bevelEnabled: true,
          bevelSegments: 2,
          steps: 1,
          bevelSize: 0.003,
          bevelThickness: 0.003
        });
        pGeo.rotateY(Math.PI); // Extrude outward toward -Z
        const pMesh = new THREE.Mesh(pGeo, hoodieRibMat);
        pMesh.castShadow = true;
        pocketGroup.add(pMesh);

        // Raised 3D 5-Pointed Star Emblem
        const starShape = new THREE.Shape();
        const outerR = 0.027;
        const innerR = 0.012;
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 === 0 ? outerR : innerR;
          const ang = Math.PI / 2 + (i * Math.PI) / 5;
          const sx = Math.cos(ang) * rad;
          const sy = Math.sin(ang) * rad;
          if (i === 0) starShape.moveTo(sx, sy);
          else starShape.lineTo(sx, sy);
        }
        starShape.closePath();

        const starGeo = new THREE.ExtrudeGeometry(starShape, {
          depth: 0.007,
          bevelEnabled: true,
          bevelSegments: 2,
          steps: 1,
          bevelSize: 0.002,
          bevelThickness: 0.002
        });
        starGeo.rotateY(Math.PI);
        const starMesh = new THREE.Mesh(starGeo, starEmblemMat);
        starMesh.position.set(0, -0.006, -0.016);
        pocketGroup.add(starMesh);

        return pocketGroup;
      }
      torso.add(buildStarPocket());

      // --------------------------------------------------------------------------
      // F. Realistic Articulated 5-Finger Hands & Hoodie Sleeves
      // --------------------------------------------------------------------------
      function buildArticulatedHand(sideSign) {
        // sideSign = +1 (Character's Right Hand, +X), -1 (Character's Left Hand, -X)
        const handPivot = new THREE.Group();

        // Sculpted anatomical palm (wider across knuckles, tapered at wrist)
        const palmGeo = new THREE.BoxGeometry(0.056, 0.066, 0.025, 4, 4, 3);
        const pPos = palmGeo.attributes.position;
        const pv = new THREE.Vector3();
        for (let i = 0; i < pPos.count; i++) {
          pv.fromBufferAttribute(pPos, i);
          // tY: +0.5 at wrist, -0.5 at knuckles
          const tKnuckle = 0.5 - pv.y / 0.066;
          const widthScale = 0.78 + tKnuckle * 0.34;
          const thickScale = 1.0 - Math.abs(pv.x / 0.028) * 0.22;
          pv.x *= widthScale;
          pv.z *= thickScale;
          // Slight natural palmar cup toward inner side (-sideSign)
          pv.x -= sideSign * Math.pow(pv.z / 0.013, 2) * 0.003;
          pPos.setXYZ(i, pv.x, pv.y, pv.z);
        }
        palmGeo.computeVertexNormals();

        const palmMesh = new THREE.Mesh(palmGeo, skinMat);
        palmMesh.position.y = -0.032;
        palmMesh.castShadow = true;
        handPivot.add(palmMesh);

        // Soft thenar muscle mound at base of thumb
        const thenarGeo = new THREE.SphereGeometry(0.017, 12, 10);
        thenarGeo.scale(0.95, 1.35, 0.85);
        const thenarMesh = new THREE.Mesh(thenarGeo, skinMat);
        thenarMesh.position.set(-sideSign * 0.016, -0.036, -0.007);
        handPivot.add(thenarMesh);

        // Helper to build a 2-segment finger with rounded joints & fingertip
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

          const seg2Geo = new THREE.CapsuleGeometry(radius * 0.88, len2, 6, 10);
          const seg2 = new THREE.Mesh(seg2Geo, skinMat);
          seg2.position.y = -len2 * 0.5;
          seg2.castShadow = true;
          midJoint.add(seg2);

          return { baseJoint, midJoint };
        }

        // 1. Opposable 2-Segment Thumb (Inner/Front side of palm: -sideSign, -Z)
        const thumb = createTwoSegmentFinger(0.0086, 0.022, 0.018);
        thumb.baseJoint.position.set(-sideSign * 0.028, -0.034, -0.009);
        thumb.baseJoint.rotation.z = -sideSign * 0.62;
        thumb.baseJoint.rotation.x = 0.35;
        thumb.midJoint.rotation.z = sideSign * 0.28;
        handPivot.add(thumb.baseJoint);

        // 2. Four Individual Graduated Fingers (Index, Middle, Ring, Pinky)
        const fingerSpecs = [
          { name: 'index',  xOff: -sideSign * 0.022, r: 0.0076, l1: 0.024, l2: 0.019, splay: -sideSign * 0.06 },
          { name: 'middle', xOff: -sideSign * 0.007, r: 0.0080, l1: 0.027, l2: 0.021, splay: -sideSign * 0.01 },
          { name: 'ring',   xOff:  sideSign * 0.008, r: 0.0074, l1: 0.024, l2: 0.019, splay:  sideSign * 0.03 },
          { name: 'pinky',  xOff:  sideSign * 0.022, r: 0.0063, l1: 0.018, l2: 0.015, splay:  sideSign * 0.08 }
        ];

        const fingers = fingerSpecs.map(spec => {
          const f = createTwoSegmentFinger(spec.r, spec.l1, spec.l2);
          f.baseJoint.position.set(spec.xOff, -0.063, 0);
          f.baseJoint.rotation.z = spec.splay;
          f.baseSplay = spec.splay;
          handPivot.add(f.baseJoint);
          return f;
        });

        // Update finger curl & spread dynamically per animation mode
        function setHandPose(curlAmount, spreadAmount) {
          // Curl inward toward palm (-sideSign direction around Z)
          const baseCurl = -sideSign * curlAmount * 0.65;
          const midCurl = -sideSign * curlAmount * 0.78;

          fingers.forEach((f, idx) => {
            const stagger = 1 + idx * 0.08;
            f.baseJoint.rotation.z = f.baseSplay * (1 + spreadAmount * 2.2) + baseCurl * stagger;
            f.midJoint.rotation.z = midCurl * stagger;
          });

          thumb.baseJoint.rotation.z = -sideSign * (0.62 + spreadAmount * 0.25 - curlAmount * 0.22);
          thumb.midJoint.rotation.z = sideSign * (0.28 + curlAmount * 0.35);
        }

        setHandPose(0.28, 0.0);
        return { handPivot, setHandPose };
      }

      function buildArm(sideSign) {
        const armPivot = new THREE.Group();
        armPivot.position.set(sideSign * 0.215, 0.365, 0);

        // Rounded hoodie shoulder
        const shoulderGeo = new THREE.SphereGeometry(0.084, 18, 16);
        const shoulderMesh = new THREE.Mesh(shoulderGeo, hoodieMat);
        shoulderMesh.castShadow = true;
        armPivot.add(shoulderMesh);

        // Long pastel yellow sleeve
        const sleeveGeo = new THREE.CylinderGeometry(0.064, 0.078, 0.27, 18);
        const sleeveMesh = new THREE.Mesh(sleeveGeo, hoodieMat);
        sleeveMesh.position.y = -0.135;
        sleeveMesh.castShadow = true;
        armPivot.add(sleeveMesh);

        // Ribbed sleeve cuff
        const cuffGeo = new THREE.TorusGeometry(0.066, 0.020, 12, 20);
        cuffGeo.rotateX(Math.PI / 2);
        const cuffMesh = new THREE.Mesh(cuffGeo, hoodieRibMat);
        cuffMesh.position.y = -0.265;
        armPivot.add(cuffMesh);

        // Articulated 5-Finger Hand emerging from cuff
        const hand = buildArticulatedHand(sideSign);
        hand.handPivot.position.y = -0.275;
        armPivot.add(hand.handPivot);

        return { armPivot, hand };
      }

      const rightArm = buildArm(1);   // +X Character's Right Arm
      const leftArm = buildArm(-1);   // -X Character's Left Arm
      torso.add(rightArm.armPivot, leftArm.armPivot);

      // --------------------------------------------------------------------------
      // G. Sculpted 3D Anime Head, Layered Eyes, Nose, Blush & Articulated Mouth
      // --------------------------------------------------------------------------
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.44, -0.005);
      torso.add(headGroup);

      // Soft neck cylinder
      const neckGeo = new THREE.CylinderGeometry(0.082, 0.096, 0.11, 18);
      const neckMesh = new THREE.Mesh(neckGeo, skinMat);
      neckMesh.position.y = 0.02;
      headGroup.add(neckMesh);

      // Sculpted Chibi Head Mesh (wider soft cheeks, tapered chin, contoured eye plane)
      const headRadius = 0.365;
      const headGeo = new THREE.SphereGeometry(headRadius, 64, 48);
      const hPos = headGeo.attributes.position;
      const hv = new THREE.Vector3();

      for (let i = 0; i < hPos.count; i++) {
        hv.fromBufferAttribute(hPos, i);
        const ny = hv.y / headRadius; // -1 (chin) to +1 (crown)

        // Subtle anime chibi cheek fullness around lower-mid face
        const cheekBell = Math.exp(-Math.pow((ny + 0.24) / 0.34, 2));
        hv.x *= 1.04 + cheekBell * 0.065;

        // Soft chin taper at the bottom
        if (ny < -0.45) {
          const chinT = Math.min(1, (-0.45 - ny) / 0.55);
          hv.x *= 1.0 - chinT * 0.14;
          hv.z *= 1.0 - chinT * 0.08;
        }

        // Gently flatten front face (-Z) so 3D eyes & mouth sit naturally
        if (hv.z < 0) {
          hv.z *= 0.93;
        }

        hPos.setXYZ(i, hv.x, hv.y, hv.z);
      }
      headGeo.computeVertexNormals();

      const headCenterY = 0.38;
      const headMesh = new THREE.Mesh(headGeo, skinMat);
      headMesh.position.y = headCenterY;
      headMesh.castShadow = true;
      headMesh.receiveShadow = true;
      headGroup.add(headMesh);

      // Cute Ears
      [-1, 1].forEach(side => {
        const earGeo = new THREE.SphereGeometry(0.062, 16, 14);
        earGeo.scale(0.52, 1.05, 0.78);
        const ear = new THREE.Mesh(earGeo, skinMat);
        ear.position.set(side * 0.375, headCenterY - 0.03, 0.01);
        ear.rotation.z = -side * 0.14;
        headGroup.add(ear);
      });

      // --- True 3D Layered Anime Eyes (Mounted cleanly on -Z front face) ---
      function buildAnimeEye(sideSign) {
        // sideSign = +1 (Character's Right Eye, +X), -1 (Character's Left Eye, -X)
        const eyePivot = new THREE.Group();
        eyePivot.position.set(sideSign * 0.128, headCenterY - 0.028, -0.304);
        // Rotate around Y so the eye's -Z front faces outward along cheek normal
        eyePivot.rotation.y = sideSign * 0.26;
        eyePivot.rotation.x = 0.03;

        // 1. Curved White Sclera Base
        const scleraGeo = new THREE.SphereGeometry(0.068, 28, 22);
        scleraGeo.scale(1.04, 1.18, 0.32);
        const scleraMesh = new THREE.Mesh(scleraGeo, scleraMat);
        eyePivot.add(scleraMesh);

        // 2. Multi-Layered Glossy Warm Brown Iris
        const irisGeo = new THREE.SphereGeometry(0.052, 28, 22);
        irisGeo.scale(0.92, 1.14, 0.35);
        const irisMesh = new THREE.Mesh(irisGeo, irisMat);
        irisMesh.position.set(-sideSign * 0.003, -0.002, -0.014);
        eyePivot.add(irisMesh);

        // 3. Two Crisp White 3D Specular Catchlights (Unlit pure white)
        const bigCatchGeo = new THREE.SphereGeometry(0.0135, 14, 12);
        bigCatchGeo.scale(0.88, 1.16, 0.42);
        const bigCatch = new THREE.Mesh(bigCatchGeo, catchlightMat);
        bigCatch.position.set(0.018, 0.022, -0.031);
        eyePivot.add(bigCatch);

        const smallCatchGeo = new THREE.SphereGeometry(0.0062, 12, 10);
        smallCatchGeo.scale(1.0, 1.0, 0.45);
        const smallCatch = new THREE.Mesh(smallCatchGeo, catchlightMat);
        smallCatch.position.set(-0.020, -0.022, -0.030);
        eyePivot.add(smallCatch);

        // 4. Thick Curved 3D Upper Eyelash Arch
        const upperLashCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-sideSign * 0.064, 0.016, -0.014),
          new THREE.Vector3(-sideSign * 0.032, 0.064, -0.023),
          new THREE.Vector3( sideSign * 0.026, 0.068, -0.024),
          new THREE.Vector3( sideSign * 0.068, 0.024, -0.015),
          new THREE.Vector3( sideSign * 0.080, 0.034, -0.012) // cute outer lash flick
        ]);
        const upperLashGeo = new THREE.TubeGeometry(upperLashCurve, 24, 0.0072, 8, false);
        const upperLashMesh = new THREE.Mesh(upperLashGeo, lashMat);
        eyePivot.add(upperLashMesh);

        // Subtle lower lash accent
        const lowerLashCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-sideSign * 0.034, -0.068, -0.016),
          new THREE.Vector3(0, -0.075, -0.019),
          new THREE.Vector3( sideSign * 0.036, -0.066, -0.016)
        ]);
        const lowerLashGeo = new THREE.TubeGeometry(lowerLashCurve, 16, 0.0026, 6, false);
        eyePivot.add(new THREE.Mesh(lowerLashGeo, browMat));

        // 5. Articulated 3D Upper Eyelid Shell (Closes smoothly during blinks)
        const lidGroup = new THREE.Group();
        const lidShellGeo = new THREE.SphereGeometry(0.072, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
        lidShellGeo.scale(1.10, 1.24, 0.40);
        const lidShell = new THREE.Mesh(lidShellGeo, skinMat);
        lidGroup.add(lidShell);

        // Closed-eye curved lash rim attached to bottom of eyelid
        const closedRimCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-sideSign * 0.068, 0.002, -0.020),
          new THREE.Vector3(0, 0.016, -0.031),
          new THREE.Vector3( sideSign * 0.068, 0.002, -0.020)
        ]);
        const closedRimGeo = new THREE.TubeGeometry(closedRimCurve, 18, 0.0058, 8, false);
        const closedRimMesh = new THREE.Mesh(closedRimGeo, lashMat);
        lidGroup.add(closedRimMesh);

        // Initial open state: eyelid tilted up behind upper lash
        lidGroup.rotation.x = -1.15;
        lidGroup.visible = false;
        eyePivot.add(lidGroup);

        // 6. Floating Thin Warm-Brown 3D Eyebrow cleanly above the eye
        const browCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-sideSign * 0.044, 0.094, -0.018),
          new THREE.Vector3(0, 0.106, -0.022),
          new THREE.Vector3( sideSign * 0.046, 0.096, -0.017)
        ]);
        const browGeo = new THREE.TubeGeometry(browCurve, 16, 0.0036, 8, false);
        const browMesh = new THREE.Mesh(browGeo, browMat);
        eyePivot.add(browMesh);

        headGroup.add(eyePivot);
        return { eyePivot, lidGroup, browMesh, upperLashMesh };
      }

      const rightEye = buildAnimeEye(1);
      const leftEye = buildAnimeEye(-1);

      // --- Cute Subtle 3D Anime Nose ---
      const noseGeo = new THREE.SphereGeometry(0.0125, 16, 12);
      noseGeo.scale(0.82, 1.18, 0.92);
      const noseMesh = new THREE.Mesh(noseGeo, noseTipMat);
      noseMesh.position.set(0, headCenterY - 0.072, -0.340);
      headGroup.add(noseMesh);

      // --- Diagonal Pink Cheek Blush & Soft Cheek Tint ---
      [-1, 1].forEach(side => {
        const blushGroup = new THREE.Group();
        blushGroup.position.set(side * 0.168, headCenterY - 0.088, -0.285);
        blushGroup.rotation.y = side * 0.44;
        blushGroup.rotation.x = 0.16;

        // Soft pink oval cheek glow
        const glowGeo = new THREE.CircleGeometry(0.042, 20);
        glowGeo.scale(1.35, 0.72, 1);
        glowGeo.rotateY(Math.PI); // Face -Z
        const glowMesh = new THREE.Mesh(glowGeo, cheekGlowMat);
        blushGroup.add(glowMesh);

        // Three cute diagonal anime blush hatch lines
        for (let l = -1; l <= 1; l++) {
          const lineGeo = new THREE.CylinderGeometry(0.0018, 0.0018, 0.022, 6);
          const lineMesh = new THREE.Mesh(lineGeo, blushLineMat);
          lineMesh.position.set(l * 0.013, 0, -0.003);
          lineMesh.rotation.z = -0.42;
          blushGroup.add(lineMesh);
        }

        headGroup.add(blushGroup);
      });

      // --- True 3D Sculpted Mouth with Articulated Happy Open Smile ---
      const mouthGroup = new THREE.Group();
      mouthGroup.position.set(0, headCenterY - 0.136, -0.324);
      headGroup.add(mouthGroup);

      // Closed gentle curved smile (TubeGeometry)
      const closedSmileCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.032, 0.006, 0.004),
        new THREE.Vector3(-0.015, -0.003, -0.002),
        new THREE.Vector3(0.0, -0.005, -0.003),
        new THREE.Vector3(0.015, -0.003, -0.002),
        new THREE.Vector3(0.032, 0.006, 0.004)
      ]);
      const closedSmileGeo = new THREE.TubeGeometry(closedSmileCurve, 20, 0.0034, 8, false);
      const closedSmileMesh = new THREE.Mesh(closedSmileGeo, mouthLineMat);
      mouthGroup.add(closedSmileMesh);

      // Subtle lower lip shadow accent
      const lipShadowCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.014, -0.015, 0.001),
        new THREE.Vector3(0, -0.017, 0.0),
        new THREE.Vector3(0.014, -0.015, 0.001)
      ]);
      const lipShadowGeo = new THREE.TubeGeometry(lipShadowCurve, 12, 0.0020, 6, false);
      mouthGroup.add(new THREE.Mesh(lipShadowGeo, noseTipMat));

      // Articulated Open Happy Smile ('D' / 'O' mouth for Wave & Jump)
      const openMouthGroup = new THREE.Group();
      openMouthGroup.visible = false;
      openMouthGroup.scale.set(0.01, 0.01, 1);

      const openCavityGeo = new THREE.SphereGeometry(0.025, 18, 14);
      openCavityGeo.scale(1.18, 0.95, 0.35);
      const openCavity = new THREE.Mesh(openCavityGeo, mouthInnerMat);
      openCavity.position.set(0, -0.006, 0.002);
      openMouthGroup.add(openCavity);

      const tongueGeo = new THREE.SphereGeometry(0.016, 14, 12);
      tongueGeo.scale(1.15, 0.72, 0.35);
      const tongueMesh = new THREE.Mesh(tongueGeo, tongueMat);
      tongueMesh.position.set(0, -0.014, -0.003);
      openMouthGroup.add(tongueMesh);

      const openLipRimGeo = new THREE.TorusGeometry(0.024, 0.0030, 8, 22);
      openLipRimGeo.scale(1.18, 0.95, 0.6);
      const openLipRim = new THREE.Mesh(openLipRimGeo, mouthLineMat);
      openLipRim.position.set(0, -0.006, -0.004);
      openMouthGroup.add(openLipRim);

      mouthGroup.add(openMouthGroup);

      // --------------------------------------------------------------------------
      // H. Volumetric 3D Hair: Base Cap, 15 Tapered Front Bangs, Side Locks & Twin-Tails
      // --------------------------------------------------------------------------
      const hairGroup = new THREE.Group();
      hairGroup.position.y = headCenterY;
      headGroup.add(hairGroup);

      // 1. Fitted Crown & Back Hair Cap (Open at front face so face is never covered)
      const topCapGeo = new THREE.SphereGeometry(0.388, 44, 32, 0, Math.PI * 2, 0, Math.PI * 0.56);
      const topCap = new THREE.Mesh(topCapGeo, hairMainMat);
      topCap.position.set(0, 0.018, 0.018);
      topCap.rotation.x = 0.24; // Tilted slightly back so front hairline sits high above eyes
      topCap.castShadow = true;
      hairGroup.add(topCap);

      // Back occipital hair shell (+Z back of head)
      const backShellGeo = new THREE.SphereGeometry(0.384, 36, 28, -Math.PI * 0.12, Math.PI * 1.24, Math.PI * 0.22, Math.PI * 0.72);
      const backShell = new THREE.Mesh(backShellGeo, hairMainMat);
      backShell.position.set(0, 0.0, 0.015);
      backShell.castShadow = true;
      hairGroup.add(backShell);

      // 2. 15 Individual Curved & Tapered 3D Front Bangs (Ending cleanly ABOVE eyebrows y = +0.075)
      const bangSpecs = [
        // Left-to-right sweep across forehead (-X to +X)
        { x0: -0.25, x1: -0.28, y1: 0.078, zMid: -0.348, zEnd: -0.312, rx: 0.026, mat: hairMainMat },
        { x0: -0.20, x1: -0.22, y1: 0.092, zMid: -0.362, zEnd: -0.328, rx: 0.030, mat: hairHighlightMat },
        { x0: -0.15, x1: -0.16, y1: 0.086, zMid: -0.372, zEnd: -0.338, rx: 0.032, mat: hairMainMat },
        { x0: -0.10, x1: -0.105, y1: 0.098, zMid: -0.378, zEnd: -0.344, rx: 0.028, mat: hairHighlightMat },
        { x0: -0.055, x1: -0.06, y1: 0.112, zMid: -0.382, zEnd: -0.348, rx: 0.024, mat: hairMainMat }, // subtle natural parting
        { x0: -0.01, x1: -0.015, y1: 0.094, zMid: -0.384, zEnd: -0.350, rx: 0.031, mat: hairHighlightMat },
        { x0:  0.035, x1:  0.03, y1: 0.088, zMid: -0.384, zEnd: -0.350, rx: 0.032, mat: hairMainMat },
        { x0:  0.085, x1:  0.08, y1: 0.102, zMid: -0.380, zEnd: -0.346, rx: 0.029, mat: hairHighlightMat },
        { x0:  0.135, x1:  0.13, y1: 0.086, zMid: -0.374, zEnd: -0.340, rx: 0.033, mat: hairMainMat },
        { x0:  0.185, x1:  0.19, y1: 0.095, zMid: -0.364, zEnd: -0.330, rx: 0.030, mat: hairHighlightMat },
        { x0:  0.235, x1:  0.25, y1: 0.080, zMid: -0.350, zEnd: -0.315, rx: 0.027, mat: hairMainMat },
        // Layered upper volume strands for lush depth
        { x0: -0.12, x1: -0.13, y1: 0.115, zMid: -0.386, zEnd: -0.354, rx: 0.024, mat: hairHighlightMat },
        { x0:  0.01, x1:  0.005, y1: 0.108, zMid: -0.390, zEnd: -0.358, rx: 0.026, mat: hairMainMat },
        { x0:  0.11, x1:  0.115, y1: 0.112, zMid: -0.386, zEnd: -0.354, rx: 0.025, mat: hairHighlightMat },
        { x0:  0.27, x1:  0.30, y1: 0.065, zMid: -0.332, zEnd: -0.295, rx: 0.024, mat: hairMainMat }
      ];

      bangSpecs.forEach(b => {
        const pts = [
          new THREE.Vector3(b.x0 * 0.65, 0.34, -0.16),
          new THREE.Vector3(b.x0 * 0.92, 0.23, b.zMid),
          new THREE.Vector3(b.x1, b.y1, b.zEnd)
        ];
        const lockMesh = createTaperedHairLock(pts, b.rx, 0.014, 0.003, 0.003, b.mat, 18, 10);
        hairGroup.add(lockMesh);
      });

      // 3. Cheek-Framing Side Locks (Hime Locks) & Cute Neck Wisps
      [-1, 1].forEach(side => {
        // Outer cheek-framing lock
        const sidePts1 = [
          new THREE.Vector3(side * 0.28, 0.25, -0.12),
          new THREE.Vector3(side * 0.36, 0.02, -0.16),
          new THREE.Vector3(side * 0.32, -0.18, -0.17),
          new THREE.Vector3(side * 0.25, -0.27, -0.15)
        ];
        hairGroup.add(createTaperedHairLock(sidePts1, 0.036, 0.022, 0.004, 0.004, hairMainMat, 22, 10));

        // Inner delicate temple wisp
        const sidePts2 = [
          new THREE.Vector3(side * 0.26, 0.22, -0.18),
          new THREE.Vector3(side * 0.31, -0.02, -0.21),
          new THREE.Vector3(side * 0.27, -0.20, -0.19)
        ];
        hairGroup.add(createTaperedHairLock(sidePts2, 0.022, 0.014, 0.002, 0.002, hairHighlightMat, 18, 8));

        // Cute stray hair wisps peeking out at the nape of the neck
        const napePts = [
          new THREE.Vector3(side * 0.16, -0.18, 0.22),
          new THREE.Vector3(side * 0.21, -0.29, 0.16),
          new THREE.Vector3(side * 0.25, -0.35, 0.09)
        ];
        hairGroup.add(createTaperedHairLock(napePts, 0.018, 0.012, 0.002, 0.002, hairHighlightMat, 14, 8));
      });

      // 4. Sculpted 3D Twin-Tails (8 Layered Locks Each) + Pastel Yellow Satin Ribbon Bows
      function buildTwinTailAssembly(sideSign) {
        // sideSign = +1 (Character's Right, +X), -1 (Character's Left, -X)
        const anchor = new THREE.Group();
        anchor.position.set(sideSign * 0.345, 0.155, 0.035);

        // Detailed 3D Pastel Yellow Satin Ribbon Bow facing forward-outward
        const bowGroup = new THREE.Group();
        bowGroup.position.set(sideSign * 0.025, 0.015, -0.045);
        bowGroup.rotation.y = sideSign * 0.38;
        bowGroup.rotation.z = -sideSign * 0.28;

        // Center ribbon knot
        const knotGeo = new THREE.SphereGeometry(0.028, 14, 12);
        knotGeo.scale(1.05, 0.92, 0.85);
        bowGroup.add(new THREE.Mesh(knotGeo, ribbonMat));

        // Two puffed 3D satin bow loops
        [-1, 1].forEach(wing => {
          const loopCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(wing * 0.055, 0.032, -0.012),
            new THREE.Vector3(wing * 0.072, 0.0, -0.006),
            new THREE.Vector3(wing * 0.048, -0.028, 0.004),
            new THREE.Vector3(0, 0, 0)
          ]);
          const loopGeo = new THREE.TubeGeometry(loopCurve, 22, 0.016, 10, true);
          loopGeo.scale(1.0, 1.15, 0.65);
          const loopMesh = new THREE.Mesh(loopGeo, ribbonMat);
          loopMesh.castShadow = true;
          bowGroup.add(loopMesh);

          // Flowing ribbon tails hanging below bow
          const tailCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(wing * 0.012, -0.012, -0.004),
            new THREE.Vector3(wing * 0.036, -0.068, -0.014),
            new THREE.Vector3(wing * 0.052, -0.125, -0.006)
          ]);
          const tailGeo = new THREE.TubeGeometry(tailCurve, 14, 0.010, 8, false);
          tailGeo.scale(1.35, 1.0, 0.35);
          const tailMesh = new THREE.Mesh(tailGeo, ribbonMat);
          tailMesh.castShadow = true;
          bowGroup.add(tailMesh);
        });
        anchor.add(bowGroup);

        // Dynamic Spring-Physics Twin-Tail Hair Cluster (8 Layered Curved Locks)
        const tailPivot = new THREE.Group();
        anchor.add(tailPivot);

        const tailLockConfigs = [
          // Core central volume locks
          { dx1: 0.14, dy1: -0.04, dz1: 0.02, dx2: 0.22, dy2: -0.26, dz2: 0.05, r: 0.068, mat: hairMainMat },
          { dx1: 0.16, dy1:  0.02, dz1: -0.03, dx2: 0.26, dy2: -0.20, dz2: -0.04, r: 0.056, mat: hairHighlightMat },
          { dx1: 0.15, dy1: -0.02, dz1: 0.06, dx2: 0.24, dy2: -0.24, dz2: 0.10, r: 0.058, mat: hairMainMat },
          // Fluffy outer fanning locks
          { dx1: 0.19, dy1:  0.04, dz1: 0.01, dx2: 0.31, dy2: -0.14, dz2: 0.03, r: 0.044, mat: hairHighlightMat },
          { dx1: 0.17, dy1: -0.08, dz1: -0.04, dx2: 0.25, dy2: -0.31, dz2: -0.06, r: 0.048, mat: hairMainMat },
          { dx1: 0.13, dy1: -0.10, dz1: 0.04, dx2: 0.19, dy2: -0.34, dz2: 0.07, r: 0.050, mat: hairHighlightMat },
          // Fine wispy outer tips
          { dx1: 0.20, dy1: -0.01, dz1: -0.05, dx2: 0.33, dy2: -0.18, dz2: -0.08, r: 0.032, mat: hairHighlightMat },
          { dx1: 0.14, dy1: -0.12, dz1: -0.01, dx2: 0.21, dy2: -0.37, dz2: 0.01, r: 0.034, mat: hairMainMat }
        ];

        tailLockConfigs.forEach(c => {
          const pts = [
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(sideSign * c.dx1, c.dy1, c.dz1),
            new THREE.Vector3(sideSign * c.dx2, c.dy2, c.dz2)
          ];
          const strand = createTaperedHairLock(pts, c.r, c.r * 0.78, 0.004, 0.004, c.mat, 20, 10);
          tailPivot.add(strand);
        });

        hairGroup.add(anchor);
        return {
          pivot: tailPivot,
          angX: 0,
          angZ: 0,
          velX: 0,
          velZ: 0
        };
      }

      const rightTwinTail = buildTwinTailAssembly(1);
      const leftTwinTail = buildTwinTailAssembly(-1);

      // --------------------------------------------------------------------------
      // I. Real-Time Animation Controller (Blinking, Mouth Morph, Physics, Poses)
      // --------------------------------------------------------------------------
      let blinkTimer = 2.4;
      let blinkProgress = 0; // 0 = open, 1 = closed
      let isBlinking = false;
      let mouthOpenCurrent = 0;

      function applyBlinkAmount(amt) {
        const clamped = THREE.MathUtils.clamp(amt, 0, 1);
        [rightEye, leftEye].forEach(eye => {
          eye.lidGroup.visible = clamped > 0.03;
          // Sweep eyelid smoothly from -1.15 rad (tucked up) to 0.06 rad (closed over eye)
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

      function update(dt, elapsed, state = {}) {
        const mode = state.mode || 'idle';
        const speed = state.speed || 0;

        // 1. Natural Periodic 3D Eyelid Blinking
        blinkTimer -= dt;
        if (blinkTimer <= 0 && !isBlinking) {
          isBlinking = true;
          blinkTimer = 2.6 + Math.random() * 2.5;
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

        // 2. Pose Targets (-Z is forward: negative X rotation swings limbs forward!)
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
        let targetLeftArmZ = -0.18; // Relaxed slightly outward (-X)
        let targetRightArmZ = 0.18; // Relaxed slightly outward (+X)
        let targetLeftArmY = 0;
        let targetRightArmY = 0;
        let targetMouthOpen = 0;
        let targetHandCurl = 0.30;
        let targetHandSpread = 0.0;

        if (mode === 'idle') {
          const breath = Math.sin(elapsed * 2.3);
          targetRigY = breath * 0.014;
          targetTorsoX = -0.02 + breath * 0.012;
          targetHeadX = 0.02 + Math.sin(elapsed * 1.5) * 0.022;
          targetHeadY = Math.sin(elapsed * 0.85) * 0.065;
          targetLeftArmZ = -0.18 - breath * 0.022;
          targetRightArmZ = 0.18 + breath * 0.022;
          targetHandCurl = 0.32 + breath * 0.04;
        } else if (mode === 'walk') {
          const freq = 7.4;
          const stride = Math.sin(elapsed * freq);
          targetRigY = Math.abs(Math.cos(elapsed * freq)) * 0.038;
          targetTorsoX = -0.06; // Lean slightly forward toward -Z
          targetTorsoZ = stride * 0.035;
          targetHeadX = 0.03;
          targetLeftLegX = -stride * 0.55;
          targetRightLegX = stride * 0.55;
          targetLeftArmX = stride * 0.44;
          targetRightArmX = -stride * 0.44;
          targetLeftArmZ = -0.16;
          targetRightArmZ = 0.16;
          targetHandCurl = 0.36;
        } else if (mode === 'run') {
          const freq = 12.0;
          const stride = Math.sin(elapsed * freq);
          targetRigY = Math.abs(Math.cos(elapsed * freq)) * 0.075;
          targetTorsoX = -0.15; // Energetic forward lean (-Z)
          targetTorsoZ = stride * 0.055;
          targetHeadX = 0.08;
          targetLeftLegX = -stride * 0.92;
          targetRightLegX = stride * 0.92;
          targetLeftArmX = stride * 0.82;
          targetRightArmX = -stride * 0.82;
          targetLeftArmZ = -0.22;
          targetRightArmZ = 0.22;
          targetHandCurl = 0.58; // Soft energetic fist curl
        } else if (mode === 'jump') {
          const phase = (elapsed * 2.05) % 1;
          const arc = Math.sin(phase * Math.PI);
          targetRigY = arc * 0.48;
          targetRigScaleY = phase < 0.12 ? 0.94 : (arc > 0.3 ? 1.03 : 1.0);
          targetTorsoX = arc > 0.25 ? 0.05 : -0.10;
          targetLeftLegX = -arc * 0.35;
          targetRightLegX = arc * 0.24;
          targetLeftArmZ = -0.26 - arc * 1.15;
          targetRightArmZ = 0.26 + arc * 1.15;
          targetLeftArmX = arc * 0.22;
          targetRightArmX = arc * 0.22;
          targetMouthOpen = arc > 0.2 ? 0.85 : 0.0;
          targetHandCurl = 0.12;
          targetHandSpread = arc * 0.85;
        } else if (mode === 'wave') {
          const breath = Math.sin(elapsed * 2.5);
          targetRigY = breath * 0.016;
          targetTorsoZ = 0.04;
          targetHeadY = -0.07;
          targetHeadX = 0.02 + Math.sin(elapsed * 4.2) * 0.025;
          // Raise Character's Right Arm (+X) cheerfully and wave hand!
          targetRightArmZ = 2.48 + Math.sin(elapsed * 8.2) * 0.26;
          targetRightArmX = 0.18;
          targetRightArmY = -0.25;
          targetLeftArmZ = -0.18;
          targetMouthOpen = 0.92;
          targetHandCurl = 0.06; // Open friendly fingers!
          targetHandSpread = 0.90;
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
        leftArm.hand.setHandPose(mode === 'wave' ? 0.28 : targetHandCurl, mode === 'wave' ? 0.05 : targetHandSpread);

        // Smooth mouth morph
        mouthOpenCurrent = THREE.MathUtils.lerp(mouthOpenCurrent, targetMouthOpen, lerpRate);
        applyMouthOpen(mouthOpenCurrent);

        // Drawstring gentle sway
        rightChestString.rotation.x = -torso.rotation.x * 0.8 + Math.sin(elapsed * 4.8) * 0.03;
        leftChestString.rotation.x = -torso.rotation.x * 0.8 + Math.cos(elapsed * 4.4) * 0.03;

        // 3. Secondary Spring-Damped Physics for Twin-Tails
        const verticalImpulse = (targetRigY - rig.position.y) * 26.0;
        const backwardDrag = -(mode === 'run' ? 0.32 : mode === 'walk' ? 0.15 : 0.02) - speed * 0.08;

        [rightTwinTail, leftTwinTail].forEach((tail, idx) => {
          const sign = idx === 0 ? 1 : -1;
          const targetX = backwardDrag + Math.sin(elapsed * 3.0 + idx) * 0.035;
          const targetZ = -sign * (verticalImpulse * 0.24 + Math.sin(elapsed * 2.4 + idx) * 0.04);

          const stiffness = 66.0;
          const damping = 7.4;

          const forceX = (targetX - tail.angX) * stiffness;
          const forceZ = (targetZ - tail.angZ) * stiffness;

          tail.velX = (tail.velX + forceX * dt) * Math.exp(-damping * dt);
          tail.velZ = (tail.velZ + forceZ * dt) * Math.exp(-damping * dt);

          tail.angX += tail.velX * dt;
          tail.angZ += tail.velZ * dt;

          tail.pivot.rotation.x = THREE.MathUtils.clamp(tail.angX, -0.55, 0.45);
          tail.pivot.rotation.z = THREE.MathUtils.clamp(tail.angZ, -0.50, 0.50);
        });
      }

      return {
        group: root,
        update
      };
    }
