// Pulau Tasya — Penjaga Api Unggun 3D: SEMAK TROPIS + BATU LUMUT (game/src/environment/semak-tropis.js).
// Diadaptasi dari kode user (dev-harness/semak-user.html, VERBATIM —
// file user TIDAK diubah; yang diambil hanya builder semak + update angin
// + desain batu lumut, dipindah ke namespace SEMAK_* supaya tidak bentrok
// dengan game). Dihapus dari kode user: Tailwind CDN, Google Fonts,
// import map r169, HUD/tombol preview, toast, kamera orbit, senter,
// terrain + rumput preview (game sudah punya semuanya).
// Game pakai Three.js r152 UMD vendor lokal (window.THREE), 0 URL eksternal.
//
// Perintah user 2026-12-01 13:13-13:14 WIB:
// - "semaknya ganti ini semua, ada 3 kamu randomin aja" — SEMUA semak
//   game diganti pakai createTropicalBush ini, varian dirandom per semak
//   (rimbun / beri / pakis / bunga, sebaran merata).
// - "batunya juga ganti semua sama yang ku kasih, gedein aja ukurannya
//   kalau kekecilan. Semua batu bawaan diganti sama batu code ku." —
//   SEMUA batu bawaan (world.js + batu-karang.js) diganti batu lumut dari
//   kode user ini (DodecahedronGeometry + tutup lumut); ukuran dibesarin
//   sampai proporsional (dibangun di radius 1, skala per posisi).
//
// API (dipakai world.js + batu-karang.js):
//   createTropicalBush(THREE, variant, seed) -> Group (daftarkan sway-nya)
//   updateBushes(time)                       -> goyang angin semua semak
//   getMossyRockAssets(THREE)                -> { stoneGeo, capGeo, stoneMat, capMat } (cache per THREE)
//   createMossyRock(THREE, s, rng)           -> Group batu lumut skala s
//   SEMAK_VARIANTS                           -> ['rimbun','beri','pakis','bunga']

export const SEMAK_VARIANTS = ['rimbun', 'beri', 'pakis', 'bunga'];

const _semakWindRegistry = [];
const _semakAssetCache = new WeakMap();

export function createTropicalBush(THREE, variant = 'rimbun', seed = 1) {
  // Deterministic PRNG so every seed produces consistent foliage placement
  let _s = (Math.floor(Math.abs(seed) * 9973) + 1337) % 2147483647;
  if (_s <= 0) _s += 2147483646;
  const rand = () => {
    _s = (_s * 16807) % 2147483647;
    return (_s - 1) / 2147483646;
  };

  // Cache procedural textures & materials per THREE instance for high mobile FPS
  let cache = _semakAssetCache.get(THREE);
  if (!cache) {
    // 1. Procedural Woody Stem Bark Texture + Bump
    const barkCanvas = document.createElement('canvas');
    barkCanvas.width = 128;
    barkCanvas.height = 256;
    const bCtx = barkCanvas.getContext('2d');
    bCtx.fillStyle = '#4a3522';
    bCtx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 90; i++) {
      bCtx.fillStyle = i % 3 === 0 ? '#2e1f12' : i % 2 === 0 ? '#61462e' : '#3d4f27';
      bCtx.fillRect(Math.random() * 128, Math.random() * 256, 1.5 + Math.random() * 3, 24 + Math.random() * 64);
    }
    const barkTex = new THREE.CanvasTexture(barkCanvas);
    barkTex.wrapS = THREE.RepeatWrapping;
    barkTex.wrapT = THREE.RepeatWrapping;
    barkTex.colorSpace = THREE.SRGBColorSpace;

    const barkMat = new THREE.MeshStandardMaterial({
      map: barkTex,
      bumpMap: barkTex,
      bumpScale: 0.012,
      roughness: 0.92,
      metalness: 0.02,
    });

    // 2. Procedural Tropical Broadleaf Cluster Card Texture + Bump Map
    function makeBroadleafCardMaps(palette) {
      const size = 256;
      const diff = document.createElement('canvas');
      diff.width = size;
      diff.height = size;
      const ctx = diff.getContext('2d');

      const bump = document.createElement('canvas');
      bump.width = size;
      bump.height = size;
      const btx = bump.getContext('2d');

      ctx.clearRect(0, 0, size, size);
      btx.fillStyle = '#808080';
      btx.fillRect(0, 0, size, size);

      // Draw a natural spray of 5 overlapping tropical leaves radiating from twig base
      const leaves = [
        { cx: 128, cy: 238, angle: 0.0, len: 198, wid: 54, tone: 0 },
        { cx: 128, cy: 232, angle: -0.44, len: 175, wid: 48, tone: 1 },
        { cx: 128, cy: 232, angle: 0.44, len: 175, wid: 48, tone: 2 },
        { cx: 128, cy: 224, angle: -0.86, len: 138, wid: 40, tone: 1 },
        { cx: 128, cy: 224, angle: 0.86, len: 138, wid: 40, tone: 0 },
      ];

      leaves.forEach(lf => {
        ctx.save();
        ctx.translate(lf.cx, lf.cy);
        ctx.rotate(lf.angle);

        btx.save();
        btx.translate(lf.cx, lf.cy);
        btx.rotate(lf.angle);

        // Woody green petiole stem
        ctx.strokeStyle = '#3f5724';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 12);
        ctx.lineTo(0, -14);
        ctx.stroke();

        const grad = ctx.createLinearGradient(0, 0, 0, -lf.len);
        grad.addColorStop(0.0, palette.base);
        grad.addColorStop(0.55, palette.mid[lf.tone % palette.mid.length]);
        grad.addColorStop(1.0, palette.tip);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.bezierCurveTo(-lf.wid, -lf.len * 0.28, -lf.wid * 0.85, -lf.len * 0.78, 0, -lf.len);
        ctx.bezierCurveTo(lf.wid * 0.85, -lf.len * 0.78, lf.wid, -lf.len * 0.28, 0, -6);
        ctx.closePath();
        ctx.fill();

        // Subtle leaf edge rim
        ctx.strokeStyle = 'rgba(20, 42, 16, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Central midrib vein (diffuse + bump ridge)
        ctx.strokeStyle = palette.vein;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(0, -lf.len * 0.92);
        ctx.stroke();

        btx.strokeStyle = '#d4d4d4';
        btx.lineWidth = 3.0;
        btx.beginPath();
        btx.moveTo(0, -8);
        btx.lineTo(0, -lf.len * 0.92);
        btx.stroke();

        // Lateral curved leaf veins
        ctx.strokeStyle = palette.vein;
        ctx.lineWidth = 1.2;
        btx.strokeStyle = '#ababab';
        btx.lineWidth = 1.5;

        for (let v = 1; v <= 7; v++) {
          const vt = v / 8;
          const vy = -12 - vt * (lf.len - 24);
          const vSpan = Math.sin(vt * Math.PI) * (lf.wid * 0.68);
          [-1, 1].forEach(dir => {
            ctx.beginPath();
            ctx.moveTo(0, vy);
            ctx.quadraticCurveTo(dir * vSpan * 0.5, vy - 5, dir * vSpan, vy - 14);
            ctx.stroke();

            btx.beginPath();
            btx.moveTo(0, vy);
            btx.quadraticCurveTo(dir * vSpan * 0.5, vy - 5, dir * vSpan, vy - 14);
            btx.stroke();
          });
        }

        ctx.restore();
        btx.restore();
      });

      const map = new THREE.CanvasTexture(diff);
      map.colorSpace = THREE.SRGBColorSpace;
      const bumpMap = new THREE.CanvasTexture(bump);
      return { map, bumpMap };
    }

    // 3. Procedural Serrated Fern Frond Texture + Bump Map (Pakis Tropis)
    function makeFernFrondMaps() {
      const w = 256;
      const h = 512;
      const diff = document.createElement('canvas');
      diff.width = w;
      diff.height = h;
      const ctx = diff.getContext('2d');

      const bump = document.createElement('canvas');
      bump.width = w;
      bump.height = h;
      const btx = bump.getContext('2d');

      ctx.clearRect(0, 0, w, h);
      btx.fillStyle = '#808080';
      btx.fillRect(0, 0, w, h);

      // Central fern rachis stem
      ctx.strokeStyle = '#3b6120';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h);
      ctx.quadraticCurveTo(w * 0.48, h * 0.5, w * 0.5, 16);
      ctx.stroke();

      btx.strokeStyle = '#dcdcdc';
      btx.lineWidth = 5;
      btx.beginPath();
      btx.moveTo(w * 0.5, h);
      btx.lineTo(w * 0.5, 16);
      btx.stroke();

      // 28 pairs of serrated pinnae leaflets tapering smoothly to the frond tip
      const pairs = 28;
      for (let i = 0; i < pairs; i++) {
        const t = i / (pairs - 1);
        const y = h - 28 - t * (h - 52);
        const envelope = Math.sin(Math.pow(t, 0.78) * Math.PI * 0.92 + 0.14);
        const pinnaLen = 18 + envelope * 94;
        const pinnaWid = 6 + envelope * 7;

        [-1, 1].forEach(dir => {
          const grad = ctx.createLinearGradient(w * 0.5, y, w * 0.5 + dir * pinnaLen, y - 14);
          grad.addColorStop(0.0, '#274d1b');
          grad.addColorStop(0.55, i % 2 === 0 ? '#3e7828' : '#4a8730');
          grad.addColorStop(1.0, '#72b043');

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(w * 0.5, y);
          ctx.quadraticCurveTo(
            w * 0.5 + dir * pinnaLen * 0.52,
            y - pinnaWid - 6,
            w * 0.5 + dir * pinnaLen,
            y - 14
          );
          ctx.quadraticCurveTo(
            w * 0.5 + dir * pinnaLen * 0.52,
            y + pinnaWid * 0.45 - 4,
            w * 0.5,
            y + 3
          );
          ctx.closePath();
          ctx.fill();

          // Pinna mid-vein
          ctx.strokeStyle = 'rgba(154, 205, 102, 0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(w * 0.5, y + 1);
          ctx.lineTo(w * 0.5 + dir * pinnaLen * 0.88, y - 12);
          ctx.stroke();

          btx.strokeStyle = '#bdbdbd';
          btx.lineWidth = 2;
          btx.beginPath();
          btx.moveTo(w * 0.5, y);
          btx.lineTo(w * 0.5 + dir * pinnaLen, y - 14);
          btx.stroke();
        });
      }

      const map = new THREE.CanvasTexture(diff);
      map.colorSpace = THREE.SRGBColorSpace;
      const bumpMap = new THREE.CanvasTexture(bump);
      return { map, bumpMap };
    }

    const deepJungleMaps = makeBroadleafCardMaps({
      base: '#193818',
      mid: ['#245222', '#2d6629', '#1f471d'],
      tip: '#4a8c38',
      vein: 'rgba(128, 184, 96, 0.52)',
    });

    const lushEmeraldMaps = makeBroadleafCardMaps({
      base: '#21471d',
      mid: ['#326b2a', '#3d7d32', '#295923'],
      tip: '#65ab46',
      vein: 'rgba(162, 214, 114, 0.58)',
    });

    const coastalGlossMaps = makeBroadleafCardMaps({
      base: '#1d421c',
      mid: ['#2b6127', '#387831', '#245220'],
      tip: '#5ca342',
      vein: 'rgba(152, 204, 108, 0.55)',
    });

    const fernMaps = makeFernFrondMaps();

    cache = {
      barkMat,
      deepLeafMat: new THREE.MeshStandardMaterial({
        map: deepJungleMaps.map,
        bumpMap: deepJungleMaps.bumpMap,
        bumpScale: 0.015,
        roughness: 0.62,
        metalness: 0.02,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
      }),
      emeraldLeafMat: new THREE.MeshStandardMaterial({
        map: lushEmeraldMaps.map,
        bumpMap: lushEmeraldMaps.bumpMap,
        bumpScale: 0.015,
        roughness: 0.56,
        metalness: 0.02,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
      }),
      coastalLeafMat: new THREE.MeshStandardMaterial({
        map: coastalGlossMaps.map,
        bumpMap: coastalGlossMaps.bumpMap,
        bumpScale: 0.016,
        roughness: 0.44, // Glossy tropical hibiscus foliage
        metalness: 0.03,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
      }),
      fernMat: new THREE.MeshStandardMaterial({
        map: fernMaps.map,
        bumpMap: fernMaps.bumpMap,
        bumpScale: 0.014,
        roughness: 0.54,
        metalness: 0.02,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
      }),
      redBerryMat: new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        emissive: 0x450a0a,
        emissiveIntensity: 0.25,
        roughness: 0.24,
        metalness: 0.05,
      }),
      purpleBerryMat: new THREE.MeshStandardMaterial({
        color: 0x6d28d9,
        emissive: 0x2e1065,
        emissiveIntensity: 0.22,
        roughness: 0.28,
        metalness: 0.05,
      }),
      hibiscusPetalMat: new THREE.MeshStandardMaterial({
        color: 0xe11d48,
        emissive: 0x4c0519,
        emissiveIntensity: 0.2,
        roughness: 0.42,
        side: THREE.DoubleSide,
      }),
      amberPetalMat: new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0x451a03,
        emissiveIntensity: 0.18,
        roughness: 0.42,
        side: THREE.DoubleSide,
      }),
      stamenMat: new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xca8a04,
        emissiveIntensity: 0.35,
        roughness: 0.4,
      }),
    };
    _semakAssetCache.set(THREE, cache);
  }

  // Helper: Create an arched leaf card geometry (pivot at bottom stem base)
  function makeArchedLeafGeo(width, length, archBend = 0.22, cupTwist = 0.06) {
    const geo = new THREE.PlaneGeometry(width, length, 3, 5);
    geo.translate(0, length * 0.5, 0);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      // Clamp t >= 0: galat float bikin vy baris bawah sedikit negatif
      // (~-1e-9) -> Math.pow(t, 1.75) = NaN (bug presisi di kode user;
      // visual tidak berubah, t cuma dikoreksi dari -1e-9 ke 0).
      const t = Math.max(0, vy / length);
      const xNorm = vx / (width * 0.5);
      // Natural parabolic droop toward tip + subtle V-cupping across width
      const droopZ = -Math.pow(t, 1.75) * length * archBend;
      const cupZ = Math.abs(xNorm) * width * cupTwist * t;
      pos.setZ(i, droopZ + cupZ);
    }
    geo.computeVertexNormals();
    return geo;
  }

  // Helper: Build twisted woody branch stem using TubeGeometry
  function makeWoodyBranch(points, rBase, rTip) {
    const curve = new THREE.CatmullRomCurve3(points);
    const tubSegs = 10;
    const radSegs = 6;
    const geo = new THREE.TubeGeometry(curve, tubSegs, 1, radSegs, false);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    const ringVerts = radSegs + 1;

    for (let i = 0; i < pos.count; i++) {
      const segIdx = Math.floor(i / ringVerts);
      const t = Math.min(1, segIdx / tubSegs);
      const center = curve.getPointAt(t);
      v.fromBufferAttribute(pos, i).sub(center);
      const r = THREE.MathUtils.lerp(rBase, rTip, t);
      v.multiplyScalar(Math.max(0.004, r)).add(center);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, cache.barkMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { mesh, curve };
  }

  const bushGroup = new THREE.Group();
  bushGroup.name = `SemakTropis_${variant}`;

  const swayNodes = [];

  // =====================================================================
  // VARIANT 1: 'rimbun' (Semak Hutan Rimbun - Dense Multi-Layered Shrub)
  // =====================================================================
  if (variant === 'rimbun') {
    const stemCount = 8;
    const leafCardGeo = makeArchedLeafGeo(0.56, 0.64, 0.24, 0.08);

    for (let s = 0; s < stemCount; s++) {
      const azim = (s / stemCount) * Math.PI * 2 + (rand() - 0.5) * 0.35;
      const spread = 0.28 + rand() * 0.42;
      const height = 0.65 + rand() * 0.45;

      const p0 = new THREE.Vector3(Math.cos(azim) * 0.05, -0.02, Math.sin(azim) * 0.05);
      const p1 = new THREE.Vector3(
        Math.cos(azim) * spread * 0.55 + (rand() - 0.5) * 0.08,
        height * 0.52,
        Math.sin(azim) * spread * 0.55 + (rand() - 0.5) * 0.08
      );
      const p2 = new THREE.Vector3(
        Math.cos(azim) * spread,
        height,
        Math.sin(azim) * spread
      );

      const { mesh: stemMesh, curve } = makeWoodyBranch([p0, p1, p2], 0.032, 0.011);
      bushGroup.add(stemMesh);

      // Sub-twigs radiating off main stem
      const twigCount = 3;
      for (let tw = 0; tw < twigCount; tw++) {
        const tPos = 0.45 + (tw / twigCount) * 0.5;
        const origin = curve.getPointAt(tPos);
        const subAzim = azim + (tw - 1) * 0.72 + (rand() - 0.5) * 0.25;
        const subLen = 0.25 + rand() * 0.18;
        const tip = new THREE.Vector3(
          origin.x + Math.cos(subAzim) * subLen,
          origin.y + 0.12 + rand() * 0.16,
          origin.z + Math.sin(subAzim) * subLen
        );
        const mid = new THREE.Vector3().lerpVectors(origin, tip, 0.5);
        mid.y += 0.04;
        bushGroup.add(makeWoodyBranch([origin, mid, tip], 0.014, 0.005).mesh);

        // Attach radiating whorl of 6-7 layered tropical broadleaf cards at twig tip
        const whorlPivot = new THREE.Group();
        whorlPivot.position.copy(tip);
        bushGroup.add(whorlPivot);

        const cardsInWhorl = 7;
        for (let c = 0; c < cardsInWhorl; c++) {
          const cardAngle = (c / cardsInWhorl) * Math.PI * 2 + rand() * 0.4;
          const isInner = c % 2 === 0;
          const mat = isInner ? cache.deepLeafMat : cache.emeraldLeafMat;
          const card = new THREE.Mesh(leafCardGeo, mat);

          const scale = (0.78 + rand() * 0.42) * (isInner ? 0.92 : 1.05);
          card.scale.set(scale, scale, scale);
          card.rotation.order = 'YXZ';
          card.rotation.y = cardAngle;
          card.rotation.x = isInner ? 0.42 + rand() * 0.35 : 0.85 + rand() * 0.38;
          card.rotation.z = (rand() - 0.5) * 0.25;
          card.castShadow = true;
          card.receiveShadow = true;
          whorlPivot.add(card);
        }

        swayNodes.push({
          pivot: whorlPivot,
          baseRotX: whorlPivot.rotation.x,
          baseRotZ: whorlPivot.rotation.z,
          phase: rand() * Math.PI * 2,
          amp: 0.045 + rand() * 0.025,
        });
      }
    }

    // Dense upper crown leaf whorls so top & interior look naturally layered
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2 + 0.3;
      const rad = k === 0 ? 0.04 : 0.24 + rand() * 0.14;
      const crownPivot = new THREE.Group();
      crownPivot.position.set(Math.cos(ang) * rad, 0.72 + rand() * 0.22, Math.sin(ang) * rad);
      bushGroup.add(crownPivot);

      for (let c = 0; c < 6; c++) {
        const card = new THREE.Mesh(
          leafCardGeo,
          c % 2 === 0 ? cache.emeraldLeafMat : cache.deepLeafMat
        );
        const sc = 0.82 + rand() * 0.32;
        card.scale.set(sc, sc, sc);
        card.rotation.order = 'YXZ';
        card.rotation.y = (c / 6) * Math.PI * 2 + rand() * 0.3;
        card.rotation.x = 0.35 + rand() * 0.55;
        card.castShadow = true;
        card.receiveShadow = true;
        crownPivot.add(card);
      }

      swayNodes.push({
        pivot: crownPivot,
        baseRotX: 0,
        baseRotZ: 0,
        phase: rand() * Math.PI * 2,
        amp: 0.055,
      });
    }
  }

  // =====================================================================
  // VARIANT 2: 'beri' (Semak Beri Survival - Forageable Red & Purple Berries)
  // =====================================================================
  else if (variant === 'beri') {
    const stemCount = 7;
    const leafCardGeo = makeArchedLeafGeo(0.48, 0.56, 0.22, 0.07);
    const berryGeo = new THREE.SphereGeometry(0.024, 8, 8);
    const isPurpleBush = seed % 2 === 0;
    const berryMat = isPurpleBush ? cache.purpleBerryMat : cache.redBerryMat;

    for (let s = 0; s < stemCount; s++) {
      const azim = (s / stemCount) * Math.PI * 2 + (rand() - 0.5) * 0.3;
      const spread = 0.24 + rand() * 0.34;
      const height = 0.58 + rand() * 0.38;

      const p0 = new THREE.Vector3(Math.cos(azim) * 0.04, -0.02, Math.sin(azim) * 0.04);
      const p1 = new THREE.Vector3(Math.cos(azim) * spread * 0.5, height * 0.54, Math.sin(azim) * spread * 0.5);
      const p2 = new THREE.Vector3(Math.cos(azim) * spread, height, Math.sin(azim) * spread);

      const { mesh: stemMesh, curve } = makeWoodyBranch([p0, p1, p2], 0.028, 0.009);
      bushGroup.add(stemMesh);

      for (let tw = 0; tw < 3; tw++) {
        const origin = curve.getPointAt(0.42 + (tw / 3) * 0.52);
        const subAzim = azim + (tw - 1) * 0.68;
        const tip = new THREE.Vector3(
          origin.x + Math.cos(subAzim) * 0.24,
          origin.y + 0.12 + rand() * 0.14,
          origin.z + Math.sin(subAzim) * 0.24
        );
        bushGroup.add(makeWoodyBranch([origin, tip], 0.012, 0.004).mesh);

        const clusterPivot = new THREE.Group();
        clusterPivot.position.copy(tip);
        bushGroup.add(clusterPivot);

        // Radiating emerald-green leaf cards
        for (let c = 0; c < 6; c++) {
          const card = new THREE.Mesh(
            leafCardGeo,
            c % 2 === 0 ? cache.emeraldLeafMat : cache.deepLeafMat
          );
          const sc = 0.75 + rand() * 0.32;
          card.scale.set(sc, sc, sc);
          card.rotation.order = 'YXZ';
          card.rotation.y = (c / 6) * Math.PI * 2 + rand() * 0.3;
          card.rotation.x = 0.45 + rand() * 0.55;
          card.castShadow = true;
          card.receiveShadow = true;
          clusterPivot.add(card);
        }

        // Hanging clusters of plump wild survival berries (5-7 berries per cluster)
        if (tw >= 1) {
          const berryCluster = new THREE.Group();
          const bAng = subAzim;
          berryCluster.position.set(Math.cos(bAng) * 0.09, 0.03, Math.sin(bAng) * 0.09);

          // Thin green berry stalk
          const stalk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.003, 0.004, 0.08, 4),
            cache.barkMat
          );
          stalk.position.y = -0.02;
          berryCluster.add(stalk);

          const berryCount = 5 + Math.floor(rand() * 3);
          for (let b = 0; b < berryCount; b++) {
            const ba = (b / berryCount) * Math.PI * 2;
            const br = 0.018 + (b % 2) * 0.014;
            const by = -0.035 - (b % 3) * 0.018;
            const berry = new THREE.Mesh(
              berryGeo,
              b === 0 && !isPurpleBush ? cache.purpleBerryMat : berryMat
            );
            berry.position.set(Math.cos(ba) * br, by, Math.sin(ba) * br);
            berry.castShadow = true;
            berryCluster.add(berry);
          }
          clusterPivot.add(berryCluster);
        }

        swayNodes.push({
          pivot: clusterPivot,
          baseRotX: 0,
          baseRotZ: 0,
          phase: rand() * Math.PI * 2,
          amp: 0.05 + rand() * 0.02,
        });
      }
    }
  }

  // =====================================================================
  // VARIANT 3: 'pakis' (Semak Pakis Tropis - Arching Segmented Fern Fronds)
  // =====================================================================
  else if (variant === 'pakis') {
    // Fibrous dark fern root crown mound at center base
    const crownBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.16, 0.14, 10),
      cache.barkMat
    );
    crownBase.position.y = 0.05;
    crownBase.castShadow = true;
    bushGroup.add(crownBase);

    // 3 concentric tiers of arching serrated fern fronds radiating outward
    const tiers = [
      { count: 7, length: 0.62, width: 0.26, tilt: 0.32, bend: 0.34, yOff: 0.11 }, // Inner upright young fronds
      { count: 9, length: 0.84, width: 0.34, tilt: 0.68, bend: 0.44, yOff: 0.09 }, // Middle arching fronds
      { count: 10, length: 0.96, width: 0.38, tilt: 1.02, bend: 0.52, yOff: 0.06 }, // Outer sweeping fronds
    ];

    tiers.forEach((tier, tIdx) => {
      const frondGeo = makeArchedLeafGeo(tier.width, tier.length, tier.bend, 0.06);

      for (let f = 0; f < tier.count; f++) {
        const frondPivot = new THREE.Group();
        const yaw = (f / tier.count) * Math.PI * 2 + tIdx * 0.36 + (rand() - 0.5) * 0.18;
        frondPivot.position.set(Math.cos(yaw) * 0.04, tier.yOff, Math.sin(yaw) * 0.04);
        frondPivot.rotation.y = yaw;
        bushGroup.add(frondPivot);

        const frondMesh = new THREE.Mesh(frondGeo, cache.fernMat);
        const scale = 0.88 + rand() * 0.24;
        frondMesh.scale.set(scale, scale, scale);
        frondMesh.rotation.x = tier.tilt + (rand() - 0.5) * 0.14;
        frondMesh.rotation.z = (rand() - 0.5) * 0.18;
        frondMesh.castShadow = true;
        frondMesh.receiveShadow = true;
        frondPivot.add(frondMesh);

        swayNodes.push({
          pivot: frondPivot,
          baseRotX: 0,
          baseRotZ: 0,
          phase: rand() * Math.PI * 2,
          amp: 0.042 + tIdx * 0.015,
        });
      }
    });
  }

  // =====================================================================
  // VARIANT 4: 'bunga' (Semak Kembang Tropis - Coastal Hibiscus Shrub)
  // =====================================================================
  else if (variant === 'bunga') {
    const stemCount = 7;
    const leafCardGeo = makeArchedLeafGeo(0.52, 0.60, 0.22, 0.08);

    // Helper: Build 5-petaled tropical hibiscus flower with protruding golden stamen
    function createTropicalBlossom(isAmber = false) {
      const flower = new THREE.Group();
      const petalMat = isAmber ? cache.amberPetalMat : cache.hibiscusPetalMat;
      const petalGeo = new THREE.PlaneGeometry(0.075, 0.105, 2, 3);
      petalGeo.translate(0, 0.052, 0);

      // Cup each petal slightly upward
      const pPos = petalGeo.attributes.position;
      for (let i = 0; i < pPos.count; i++) {
        const py = pPos.getY(i) / 0.105;
        pPos.setZ(i, Math.sin(py * Math.PI) * 0.016);
      }
      petalGeo.computeVertexNormals();

      for (let p = 0; p < 5; p++) {
        const petal = new THREE.Mesh(petalGeo, petalMat);
        petal.rotation.order = 'YXZ';
        petal.rotation.y = (p / 5) * Math.PI * 2;
        petal.rotation.x = 1.08;
        flower.add(petal);
      }

      // Protruding central hibiscus stamen column
      const styleColumn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.004, 0.006, 0.085, 5),
        petalMat
      );
      styleColumn.position.y = 0.042;
      flower.add(styleColumn);

      const pollenTip = new THREE.Mesh(
        new THREE.SphereGeometry(0.012, 6, 6),
        cache.stamenMat
      );
      pollenTip.position.y = 0.084;
      flower.add(pollenTip);

      return flower;
    }

    for (let s = 0; s < stemCount; s++) {
      const azim = (s / stemCount) * Math.PI * 2 + (rand() - 0.5) * 0.3;
      const spread = 0.26 + rand() * 0.36;
      const height = 0.62 + rand() * 0.42;

      const p0 = new THREE.Vector3(Math.cos(azim) * 0.04, -0.02, Math.sin(azim) * 0.04);
      const p1 = new THREE.Vector3(Math.cos(azim) * spread * 0.55, height * 0.52, Math.sin(azim) * spread * 0.55);
      const p2 = new THREE.Vector3(Math.cos(azim) * spread, height, Math.sin(azim) * spread);

      const { mesh: stemMesh, curve } = makeWoodyBranch([p0, p1, p2], 0.03, 0.01);
      bushGroup.add(stemMesh);

      for (let tw = 0; tw < 3; tw++) {
        const origin = curve.getPointAt(0.45 + (tw / 3) * 0.5);
        const subAzim = azim + (tw - 1) * 0.65;
        const tip = new THREE.Vector3(
          origin.x + Math.cos(subAzim) * 0.25,
          origin.y + 0.14 + rand() * 0.14,
          origin.z + Math.sin(subAzim) * 0.25
        );
        bushGroup.add(makeWoodyBranch([origin, tip], 0.012, 0.004).mesh);

        const whorlPivot = new THREE.Group();
        whorlPivot.position.copy(tip);
        bushGroup.add(whorlPivot);

        for (let c = 0; c < 6; c++) {
          const card = new THREE.Mesh(
            leafCardGeo,
            c % 2 === 0 ? cache.coastalLeafMat : cache.emeraldLeafMat
          );
          const sc = 0.78 + rand() * 0.34;
          card.scale.set(sc, sc, sc);
          card.rotation.order = 'YXZ';
          card.rotation.y = (c / 6) * Math.PI * 2 + rand() * 0.3;
          card.rotation.x = 0.42 + rand() * 0.55;
          card.castShadow = true;
          card.receiveShadow = true;
          whorlPivot.add(card);
        }

        // Vibrant hibiscus blossoms perched among the outer glossy leaves
        if (tw >= 1) {
          const blossom = createTropicalBlossom((s + tw) % 4 === 0);
          blossom.position.set(
            Math.cos(subAzim) * 0.11,
            0.08 + rand() * 0.05,
            Math.sin(subAzim) * 0.11
          );
          blossom.rotation.x = 0.38;
          blossom.rotation.y = subAzim;
          whorlPivot.add(blossom);
        }

        swayNodes.push({
          pivot: whorlPivot,
          baseRotX: 0,
          baseRotZ: 0,
          phase: rand() * Math.PI * 2,
          amp: 0.048 + rand() * 0.022,
        });
      }
    }
  }

  // Register this bush's foliage pivots for gentle tropical wind sway
  _semakWindRegistry.push(swayNodes);
  return bushGroup;
}

export function updateBushes(time) {
  const gust = Math.sin(time * 0.65) * 0.35 + 0.85;
  for (let i = 0; i < _semakWindRegistry.length; i++) {
    const nodes = _semakWindRegistry[i];
    for (let j = 0; j < nodes.length; j++) {
      const n = nodes[j];
      n.pivot.rotation.z = n.baseRotZ + Math.sin(time * 1.85 + n.phase) * n.amp * gust;
      n.pivot.rotation.x = n.baseRotX + Math.cos(time * 1.45 + n.phase * 1.2) * (n.amp * 0.7) * gust;
    }
  }
}

// ---------------------------------------------------------------------------
// Batu lumut (dari createIslandTerrain kode user: stone Dodecahedron +
// tutup lumut di atasnya). Dibangun di radius 1 supaya skala per posisi
// tinggal dikali s (di kode user sr 0.18-0.25; di game s 0.5-1.6).
//
// REVISI lumut (perintah user 2026-12-01 13:51 WIB: "lumutnya bikin
// realistis, jangan kotak-kotak"): tutup lumut ASLI kode user itu 1
// Dodecahedron pipih — di render kebaca sebagai LEMPENG hijau bertepi
// lurus (kotak-kotak). Di sini tutupnya DIBANGUN ULANG jadi gugusan
// organik: 21 rumpun kecil icosahedron yang vertex-nya diacak halus
// (noise), berlekuk tidak beraturan, 3 juntai tipis meleleh ke sisi
// batu, 3 warna hijau (tua/sedang/muda) sebagai vertex color. BATU
// hijau (tua/sedang/muda) sebagai vertex color. BATU (stone) tetap
// persis kode user — cuma lumutnya yang dibikin realistis.
// ---------------------------------------------------------------------------
const _semakRockAssets = new WeakMap();

// PRNG deterministik (mulberry32) — bentuk lumut sama di semua batu,
// variasinya datang dari rotasi/skala acak per instance di world.js +
// batu-karang.js.
function _mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Noise halus 3D (produk sinus — cukup buat lekuk organik, deterministik).
function _blobNoise(x, y, z, s) {
  return Math.sin(3.1 * x + s) * Math.sin(2.7 * y + s * 1.3) * Math.sin(3.7 * z + s * 0.7);
}

// Satu blob lumut: icosahedron detail 1, vertex diacak radial (lekuk
// organik, bukan segi lurus), normal radial halus, 1 warna hijau solid
// + jitter kecil per vertex. Ditaruh pakai matrix (scale + posisi).
function _mossBlob(THREE, rng, seed, px, py, pz, r, sy, hex, detail = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position;
  const base = new THREE.Color(hex);
  const col = new Float32Array(p.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 1) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    // Lekuk organik: radius bervariasi +-35% mengikuti noise arah.
    const k = 1 + 0.35 * _blobNoise(n.x, n.y, n.z, seed);
    v.copy(n).multiplyScalar(k);
    p.setXYZ(i, v.x, v.y, v.z);
    // Normal radial halus (bukan flat facet) — permukaan bergelombang.
    // (ditulis setelah merge, di bawah — normal per blob disimpan dulu)
    const j = 0.88 + 0.24 * rng();
    col[i * 3] = base.r * j; col[i * 3 + 1] = base.g * j; col[i * 3 + 2] = base.b * j;
  }
  // Normal = arah radial dari pusat blob (permukaan halus organik).
  const nor = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 1) {
    v.fromBufferAttribute(p, i).normalize();
    nor[i * 3] = v.x; nor[i * 3 + 1] = v.y; nor[i * 3 + 2] = v.z;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // Skala + posisi (sy memipihkan blob; juntai pakai sy besar + y rendah).
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(px, py, pz),
    new THREE.Quaternion(),
    new THREE.Vector3(r, r * sy, r),
  );
  g.applyMatrix4(m);
  // Normal ikut matrix (skala non-seragam) — transformDirection + normalize.
  const nn = g.attributes.normal;
  const nm = new THREE.Matrix4().copy(m);
  for (let i = 0; i < nn.count; i += 1) {
    v.fromBufferAttribute(nn, i).transformDirection(nm).normalize();
    nn.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

// Gugusan lumut organik: BANYAK rumpun KECIL yang saling tumpang tindih
// (bukan 5 bantal besar) — hamparan tipis berlekuk yang menempel di atas
// batu, + 4 bercak tepi + 3 juntai tipis yang meleleh ke sisi batu.
// Volume kasar sama seperti tutup lama (jejak +-1.0, tinggi +-0.4)
// supaya matrix instance di world.js + batu-karang.js tetap pas.
function _buildMossClusterGeo(THREE) {
  const rng = _mulberry32(1337);
  const MID = 0x3f6b29;   // hijau lumut (kode user)
  const DARK = 0x24471a;  // hijau tua (lebih gelap — kontras kebaca)
  const LIGHT = 0x6fa04a; // hijau muda (lebih terang — kontras kebaca)
  // [x, y, z, r, sy, warna, detail]
  // PENTING (pengukuran 2026-12-01): tutup lama puncaknya di y lokal
  // +0.30 (dunia 0.86s) — pas di atas permukaan atas batu (0.84s).
  // Hamparan harus setinggi itu supaya TIDAK TERKUBUR di dalam batu.
  // Dan semua rumpun harus di KETINGGIAN YANG SAMA (y 0.48-0.56) dengan
  // tumpang tindih berat — kalau tingginya beda-beda, yang pendek
  // terkubur dan yang tinggi muncul sebagai cakram lepas (v3/v4).
  const blobs = [
    // Hamparan lebar (6 pancake besar, saling tumpang tindih berat —
    // 1 karpet bergelombang, bukan pulau-pulau)
    [0, 0.52, 0, 0.58, 0.65, MID, 1],
    [-0.35, 0.48, 0.12, 0.55, 0.6, LIGHT, 1],
    [0.35, 0.48, -0.10, 0.55, 0.6, DARK, 1],
    [0.05, 0.50, 0.40, 0.52, 0.65, MID, 1],
    [-0.08, 0.50, -0.40, 0.52, 0.65, LIGHT, 1],
    [0.15, 0.48, -0.35, 0.50, 0.6, DARK, 1],
    // 4 tonjolan kecil di atas hamparan (relief, bukan bantal)
    [0.0, 0.66, 0.0, 0.22, 0.9, LIGHT, 0],
    [-0.30, 0.62, 0.25, 0.20, 0.9, DARK, 0],
    [0.32, 0.62, -0.22, 0.20, 0.9, MID, 0],
    [0.05, 0.64, -0.35, 0.18, 0.9, LIGHT, 0],
    // 4 bercak tepi (tepi hamparan tidak rata)
    [0.72, 0.30, 0.45, 0.20, 0.8, LIGHT, 0],
    [-0.70, 0.32, -0.50, 0.20, 0.8, DARK, 0],
    [0.78, 0.28, -0.42, 0.18, 0.8, MID, 0],
    [-0.45, 0.30, 0.72, 0.18, 0.8, LIGHT, 0],
    // 3 juntai TIPIS meleleh ke sisi batu — x di LUAR siluet batu
    // (1.1+ lokal), sy SANGAT besar supaya lidahnya turun (skala
    // instance y 0.35 menghancurkan tinggi — sy 2.2 baru kebaca).
    // y -0.05 (bukan -0.35): ujung atas juntai HARUS menempel tepi
    // hamparan — kalau terlalu rendah juntainya melayang lepas (v5).
    [1.12, -0.05, 0.22, 0.12, 2.2, DARK, 0],
    [-0.60, -0.05, -0.95, 0.12, 2.2, MID, 0],
    [0.30, -0.05, 1.05, 0.12, 2.2, LIGHT, 0],
  ];
  const pos = [], nor = [], col = [];
  for (let i = 0; i < blobs.length; i += 1) {
    const [x, y, z, r, sy, hex, detail] = blobs[i];
    const g = _mossBlob(THREE, rng, 1.7 + i * 2.3, x, y, z, r, sy, hex, detail);
    const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
    for (let j = 0; j < p.count; j += 1) {
      pos.push(p.getX(j), p.getY(j), p.getZ(j));
      nor.push(n.getX(j), n.getY(j), n.getZ(j));
      col.push(c.getX(j), c.getY(j), c.getZ(j));
    }
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

export function getMossyRockAssets(THREE) {
  let a = _semakRockAssets.get(THREE);
  if (!a) {
    a = {
      stoneGeo: new THREE.DodecahedronGeometry(1, 0),
      // Tutup lumut ORGANIK (gugusan blob berlekuk + juntai, vertex
      // color 3 hijau) — ganti Dodecahedron pipih yang kotak-kotak.
      capGeo: _buildMossClusterGeo(THREE),
      stoneMat: new THREE.MeshStandardMaterial({ color: 0x575b54, roughness: 0.92 }),
      capMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
    };
    _semakRockAssets.set(THREE, a);
  }
  return a;
}

// Satu batu lumut lengkap (stone + tutup lumut), origin di tengah stone.
// Proporsi persis kode user: stone scale (1.3, 0.65, 1.1) di y 0.32*s,
// cap scale (1.2, 0.35, 1.0) di y 0.56*s, stone rotation acak.
export function createMossyRock(THREE, s = 1, rng = Math.random) {
  const a = getMossyRockAssets(THREE);
  const g = new THREE.Group();
  g.name = 'BatuLumut';
  const stone = new THREE.Mesh(a.stoneGeo, a.stoneMat);
  stone.scale.set(1.3 * s, 0.65 * s, 1.1 * s);
  stone.position.set(0, 0.32 * s, 0);
  stone.rotation.set(rng(), rng(), 0);
  stone.castShadow = true;
  stone.receiveShadow = true;
  g.add(stone);
  const cap = new THREE.Mesh(a.capGeo, a.capMat);
  cap.scale.set(1.2 * s, 0.35 * s, 1.0 * s);
  cap.position.set(0, 0.56 * s, 0);
  cap.castShadow = true;
  cap.receiveShadow = true;
  g.add(cap);
  return g;
}
