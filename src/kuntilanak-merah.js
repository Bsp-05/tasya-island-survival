// Pulau Tasya — Kuntilanak Merah + Pohon Jambu (game/src/kuntilanak-merah.js).
// Adaptasi fungsi createKuntilanakPohonJambu(THREE) dari kode user
// (dev-harness/kuntilanak-merah-user.html, VERBATIM — file itu jangan diubah).
// Fungsi di bawah diekstrak programatik dari file user (section 1-8),
// diadaptasi ke Three.js r152 (game pakai r152 UMD vendor lokal; preview
// user pakai r169 via CDN — API yang dipakai fungsi ini sama di r152:
// colorSpace, CanvasTexture, CatmullRomCurve3, TubeGeometry — 0 URL
// eksternal, semua tekstur prosedural Canvas). Tambahan game ditandai (GAME).
//
// Perintah user 2026-12-01 13:46 WIB: pohon di PASIR, KANAN api unggun,
// dekat pantai (8, 6). Pohon PERMANEN (siang+malam). Kuntilanak Merah
// MALAM SAJA (muncul malam, hilang fajar — sama kayak hantu lain).
// 7 buah jambu bisa dipetik (tahan E): lepas dari pohon, JATUH ke tanah,
// baru kehitung (+1 Jambu). Makan jambu +20 Energy (kelapa +30).
// Kuntilanak duduk di dahan (kuntiPivot 0.05, 2.28, 0.04 relatif pohon),
// menghadap api unggun.

import { createFruitFall } from './fruit-fall.js';

export function createKuntilanakPohonJambu(THREE) {
  const root = new THREE.Group();
  root.name = 'KuntilanakPohonJambu';

  // --- 1. PROCEDURAL TEXTURE GENERATORS ---
  function makeGuavaBarkMaps() {
    // Characteristic smooth mottled light-brown, olive-tan & pale beige peeling guava bark
    const size = 512;
    const diffCanvas = document.createElement('canvas');
    diffCanvas.width = size;
    diffCanvas.height = size;
    const dCtx = diffCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');

    // Smooth warm light-brown / cinnamon-tan wood base
    dCtx.fillStyle = '#8b6f56';
    dCtx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Large smooth mottled peeling bark patches (pale beige, olive-grey, reddish-tan)
    const patchColors = [
      'rgba(182, 162, 134, 0.65)', // Pale peeled inner bark
      'rgba(116, 102, 78, 0.58)',  // Olive-grey mature bark
      'rgba(148, 108, 76, 0.55)',  // Warm cinnamon guava bark
      'rgba(92, 76, 62, 0.48)',    // Darker damp bark blotch
    ];

    for (let i = 0; i < 95; i++) {
      const px = Math.random() * size;
      const py = Math.random() * size;
      const rx = 18 + Math.random() * 52;
      const ry = 35 + Math.random() * 95;
      const rot = (Math.random() - 0.5) * 0.6;

      dCtx.save();
      dCtx.translate(px, py);
      dCtx.rotate(rot);
      dCtx.fillStyle = patchColors[i % patchColors.length];
      dCtx.beginPath();
      dCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      dCtx.fill();

      // Subtle peeling bark edge rim
      dCtx.strokeStyle = 'rgba(64, 52, 42, 0.38)';
      dCtx.lineWidth = 1.5;
      dCtx.stroke();
      dCtx.restore();

      // Very subtle low-relief bump edge (guava bark is famously smooth!)
      bCtx.save();
      bCtx.translate(px, py);
      bCtx.rotate(rot);
      bCtx.strokeStyle = 'rgba(105, 105, 105, 0.45)';
      bCtx.lineWidth = 2;
      bCtx.beginPath();
      bCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      bCtx.stroke();
      bCtx.restore();
    }

    const map = new THREE.CanvasTexture(diffCanvas);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(2, 4);
    map.colorSpace = THREE.SRGBColorSpace;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(2, 4);

    return { map, bumpMap };
  }

  function makeGuavaLeafTexture() {
    // Oval tropical guava leaf (daun jambu biji) with prominent central midrib & parallel lateral veins
    const w = 256;
    const h = 512;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, w, h);

    // Leaf blade silhouette
    const leafGrad = ctx.createLinearGradient(0, 0, w, h);
    leafGrad.addColorStop(0, '#2e5725');
    leafGrad.addColorStop(0.5, '#3d6e31');
    leafGrad.addColorStop(1, '#23451c');

    ctx.fillStyle = leafGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 22);
    ctx.bezierCurveTo(w * 0.94, h * 0.25, w * 0.94, h * 0.78, w * 0.5, h - 28);
    ctx.bezierCurveTo(w * 0.06, h * 0.78, w * 0.06, h * 0.25, w * 0.5, 22);
    ctx.closePath();
    ctx.fill();

    // Petiole stem at base
    ctx.strokeStyle = '#5a6e38';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h - 30);
    ctx.lineTo(w * 0.5, h);
    ctx.stroke();

    // Prominent pale green central midrib
    ctx.strokeStyle = '#7ba85c';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 32);
    ctx.lineTo(w * 0.5, h - 26);
    ctx.stroke();

    // Characteristic curved parallel lateral guava leaf veins
    ctx.strokeStyle = 'rgba(134, 179, 102, 0.58)';
    ctx.lineWidth = 2.2;
    for (let i = 1; i <= 11; i++) {
      const t = i / 12;
      const yStart = 55 + t * (h - 115);
      const spanX = Math.sin(t * Math.PI) * (w * 0.38);

      [-1, 1].forEach(dir => {
        ctx.beginPath();
        ctx.moveTo(w * 0.5, yStart);
        ctx.quadraticCurveTo(
          w * 0.5 + dir * spanX * 0.55,
          yStart - 10,
          w * 0.5 + dir * spanX * 0.92,
          yStart - 28
        );
        ctx.stroke();
      });
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeGuavaFruitTexture() {
    // Ripe/unripe tropical guava skin with subtle pink blush & speckled pores
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#7cb342');
    grad.addColorStop(0.55, '#a3c959');
    grad.addColorStop(1.0, '#c5d86d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle rosy blush on one side
    const blush = ctx.createRadialGradient(135, 145, 10, 135, 145, 95);
    blush.addColorStop(0, 'rgba(224, 112, 118, 0.45)');
    blush.addColorStop(1, 'rgba(224, 112, 118, 0)');
    ctx.fillStyle = blush;
    ctx.fillRect(0, 0, 256, 256);

    // Natural guava skin lenticels (tiny speckles)
    for (let i = 0; i < 450; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(65, 95, 32, 0.25)' : 'rgba(245, 250, 210, 0.25)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeRedGownMaps() {
    // Rich dark crimson / maroon tattered long dress with vertical weave, mud/blood grime & frayed hem
    const w = 512;
    const h = 1024;
    const diffCanvas = document.createElement('canvas');
    diffCanvas.width = w;
    diffCanvas.height = h;
    const dCtx = diffCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = w;
    bumpCanvas.height = h;
    const bCtx = bumpCanvas.getContext('2d');

    // Deep crimson-maroon base gradient (rich red bodice fading to weathered dark maroon hem)
    const baseGrad = dCtx.createLinearGradient(0, 0, 0, h);
    baseGrad.addColorStop(0.0, '#991b1b');
    baseGrad.addColorStop(0.45, '#7f1d1d');
    baseGrad.addColorStop(0.80, '#581216');
    baseGrad.addColorStop(1.0, '#2e0a0d');
    dCtx.fillStyle = baseGrad;
    dCtx.fillRect(0, 0, w, h);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, w, h);

    // Woven fabric cross-hatch texture
    for (let y = 0; y < h; y += 3) {
      dCtx.fillStyle = y % 6 === 0 ? 'rgba(255, 160, 160, 0.06)' : 'rgba(20, 4, 6, 0.14)';
      dCtx.fillRect(0, y, w, 1.5);
      bCtx.fillStyle = y % 6 === 0 ? 'rgba(155, 155, 155, 0.24)' : 'rgba(102, 102, 102, 0.24)';
      bCtx.fillRect(0, y, w, 1.5);
    }
    for (let x = 0; x < w; x += 3) {
      dCtx.fillStyle = x % 6 === 0 ? 'rgba(248, 113, 113, 0.05)' : 'rgba(18, 4, 6, 0.12)';
      dCtx.fillRect(x, 0, 1.5, h);
      bCtx.fillStyle = x % 6 === 0 ? 'rgba(150, 150, 150, 0.22)' : 'rgba(105, 105, 105, 0.22)';
      bCtx.fillRect(x, 0, 1.5, h);
    }

    // Vertical fabric drape shading & worn creases
    for (let c = 0; c < 130; c++) {
      const cx = Math.random() * w;
      const cy = Math.random() * (h * 0.92);
      const cw = 2 + Math.random() * 5;
      const ch = 80 + Math.random() * 280;
      dCtx.fillStyle = c % 2 === 0 ? 'rgba(24, 4, 6, 0.24)' : 'rgba(220, 38, 38, 0.14)';
      dCtx.fillRect(cx, cy, cw, ch);
      bCtx.fillStyle = c % 2 === 0 ? 'rgba(90, 90, 90, 0.28)' : 'rgba(168, 168, 168, 0.28)';
      bCtx.fillRect(cx, cy, cw, ch);
    }

    // Dark weathered mud & damp bark stains near lower skirt
    for (let s = 0; s < 55; s++) {
      const sx = Math.random() * w;
      const sy = h * 0.55 + Math.random() * (h * 0.42);
      const sr = 12 + Math.random() * 45;
      const stain = dCtx.createRadialGradient(sx, sy, 2, sx, sy, sr);
      stain.addColorStop(0, 'rgba(22, 10, 10, 0.58)');
      stain.addColorStop(1, 'rgba(22, 10, 10, 0)');
      dCtx.fillStyle = stain;
      dCtx.beginPath();
      dCtx.arc(sx, sy, sr, 0, Math.PI * 2);
      dCtx.fill();
    }

    // Jagged tattered bottom hem edge
    dCtx.globalCompositeOperation = 'destination-out';
    for (let x = 0; x < w; x += 2) {
      const frayDepth =
        20 +
        Math.sin(x * 0.08) * 20 +
        Math.cos(x * 0.25) * 16 +
        Math.random() * 32;
      dCtx.fillStyle = 'rgba(0,0,0,1)';
      dCtx.fillRect(x, h - frayDepth, 2, frayDepth + 4);
    }
    dCtx.globalCompositeOperation = 'source-over';

    const map = new THREE.CanvasTexture(diffCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    return { map, bumpMap };
  }

  function makePaleSkinMaps() {
    const size = 512;
    const diffCanvas = document.createElement('canvas');
    diffCanvas.width = size;
    diffCanvas.height = size;
    const dCtx = diffCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');

    dCtx.fillStyle = '#cfd4da';
    dCtx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 80; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 16 + Math.random() * 48;
      const grad = dCtx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, i % 2 === 0 ? 'rgba(136, 144, 156, 0.16)' : 'rgba(232, 236, 240, 0.18)');
      grad.addColorStop(1, 'rgba(207, 212, 218, 0)');
      dCtx.fillStyle = grad;
      dCtx.beginPath();
      dCtx.arc(x, y, r, 0, Math.PI * 2);
      dCtx.fill();
    }

    for (let p = 0; p < 4800; p++) {
      const px = Math.random() * size;
      const py = Math.random() * size;
      dCtx.fillStyle = p % 2 === 0 ? 'rgba(90, 96, 106, 0.08)' : 'rgba(242, 246, 250, 0.08)';
      dCtx.fillRect(px, py, 1.2, 1.2);
      bCtx.fillStyle = p % 2 === 0 ? 'rgba(116, 116, 116, 0.22)' : 'rgba(140, 140, 140, 0.22)';
      bCtx.fillRect(px, py, 1.2, 1.2);
    }

    const map = new THREE.CanvasTexture(diffCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    return { map, bumpMap };
  }

  function makeDetailedEyeballTexture() {
    const w = 512;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#eceef0';
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.5;

    const scleraShade = ctx.createRadialGradient(cx, cy, 18, cx, cy, 115);
    scleraShade.addColorStop(0, 'rgba(255, 255, 255, 0.0)');
    scleraShade.addColorStop(0.65, 'rgba(185, 175, 180, 0.25)');
    scleraShade.addColorStop(1, 'rgba(95, 80, 88, 0.65)');
    ctx.fillStyle = scleraShade;
    ctx.fillRect(0, 0, w, h);

    // Bloodshot red capillaries
    for (let b = 0; b < 38; b++) {
      const ang = (b / 38) * Math.PI * 2 + (Math.random() - 0.5) * 0.15;
      let rCurr = 78;
      let vx = cx + Math.cos(ang) * rCurr;
      let vy = cy + Math.sin(ang) * rCurr;

      ctx.strokeStyle = b % 2 === 0 ? 'rgba(175, 24, 34, 0.46)' : 'rgba(140, 32, 42, 0.30)';
      ctx.lineWidth = 0.8 + Math.random() * 0.8;
      ctx.beginPath();
      ctx.moveTo(vx, vy);
      for (let step = 0; step < 5; step++) {
        rCurr -= 8 + Math.random() * 4;
        const jitterAng = ang + (Math.random() - 0.5) * 0.22;
        vx = cx + Math.cos(jitterAng) * rCurr;
        vy = cy + Math.sin(jitterAng) * rCurr;
        ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    }

    // Sharp eerie pale silver-amber iris
    const irisRadius = 33;
    const irisGrad = ctx.createRadialGradient(cx, cy, 7, cx, cy, irisRadius);
    irisGrad.addColorStop(0.0, '#111827');
    irisGrad.addColorStop(0.28, '#a8b0ba');
    irisGrad.addColorStop(0.68, '#717985');
    irisGrad.addColorStop(0.88, '#1f2937');
    irisGrad.addColorStop(1.0, '#090d16');

    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, irisRadius, 0, Math.PI * 2);
    ctx.fill();

    for (let f = 0; f < 72; f++) {
      const fa = (f / 72) * Math.PI * 2;
      ctx.strokeStyle = f % 2 === 0 ? 'rgba(235, 238, 242, 0.36)' : 'rgba(17, 24, 39, 0.45)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(fa) * 11, cy + Math.sin(fa) * 11);
      ctx.lineTo(cx + Math.cos(fa) * (irisRadius - 2), cy + Math.sin(fa) * (irisRadius - 2));
      ctx.stroke();
    }

    // Jet-black pupil
    ctx.fillStyle = '#030407';
    ctx.beginPath();
    ctx.arc(cx, cy, 11.5, 0, Math.PI * 2);
    ctx.fill();

    // Crisp glossy catchlight highlights
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.beginPath();
    ctx.arc(cx - 8, cy - 8, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(cx + 6, cy + 7, 1.8, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeNaturalHairMaps() {
    const w = 512;
    const h = 512;
    const diffCanvas = document.createElement('canvas');
    diffCanvas.width = w;
    diffCanvas.height = h;
    const dCtx = diffCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = w;
    bumpCanvas.height = h;
    const bCtx = bumpCanvas.getContext('2d');

    dCtx.clearRect(0, 0, w, h);
    const hairBodyGrad = dCtx.createLinearGradient(0, 0, 0, h);
    hairBodyGrad.addColorStop(0.0, '#080a0f');
    hairBodyGrad.addColorStop(0.86, '#0c0f16');
    hairBodyGrad.addColorStop(1.0, 'rgba(12, 15, 22, 0)');
    dCtx.fillStyle = hairBodyGrad;
    dCtx.fillRect(0, 0, w, h);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, w, h);

    for (let i = 0; i < 2200; i++) {
      const x = Math.random() * w;
      const strandLen = h * (0.86 + Math.random() * 0.14);
      const sw = 0.7 + Math.random() * 1.5;
      const tone = i % 6;

      dCtx.strokeStyle =
        tone === 0 ? 'rgba(58, 66, 80, 0.55)' :
        tone === 1 ? 'rgba(34, 39, 48, 0.65)' :
                     'rgba(4, 5, 8, 0.82)';
      dCtx.lineWidth = sw;
      dCtx.beginPath();
      dCtx.moveTo(x, 0);
      dCtx.quadraticCurveTo(x + (Math.random() - 0.5) * 3, strandLen * 0.5, x, strandLen);
      dCtx.stroke();

      bCtx.strokeStyle = tone === 0 ? 'rgba(195, 195, 195, 0.45)' : 'rgba(65, 65, 65, 0.45)';
      bCtx.lineWidth = sw;
      bCtx.beginPath();
      bCtx.moveTo(x, 0);
      bCtx.lineTo(x, h);
      bCtx.stroke();
    }

    const map = new THREE.CanvasTexture(diffCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    return { map, bumpMap };
  }

  // --- 2. MATERIALS ---
  const barkMaps = makeGuavaBarkMaps();
  const guavaBarkMat = new THREE.MeshStandardMaterial({
    map: barkMaps.map,
    bumpMap: barkMaps.bumpMap,
    bumpScale: 0.008,
    roughness: 0.68, // Smooth guava bark sheen
    metalness: 0.03,
  });

  const guavaLeafTex = makeGuavaLeafTexture();
  const guavaLeafMat = new THREE.MeshStandardMaterial({
    map: guavaLeafTex,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.52, // Slightly waxy tropical guava leaf sheen
    metalness: 0.02,
  });

  const guavaFruitTex = makeGuavaFruitTexture();
  const guavaFruitMat = new THREE.MeshStandardMaterial({
    map: guavaFruitTex,
    roughness: 0.45,
    metalness: 0.02,
  });

  const redGownMaps = makeRedGownMaps();
  const redGownMat = new THREE.MeshStandardMaterial({
    map: redGownMaps.map,
    bumpMap: redGownMaps.bumpMap,
    bumpScale: 0.013,
    roughness: 0.88,
    metalness: 0.02,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
  });

  const skinMaps = makePaleSkinMaps();
  const skinMat = new THREE.MeshStandardMaterial({
    map: skinMaps.map,
    bumpMap: skinMaps.bumpMap,
    bumpScale: 0.004,
    roughness: 0.64,
    metalness: 0.02,
  });

  const eyeTex = makeDetailedEyeballTexture();
  const eyeballMat = new THREE.MeshStandardMaterial({
    map: eyeTex,
    roughness: 0.08,
    metalness: 0.05,
    emissive: new THREE.Color(0xe2e8f0),
    emissiveMap: eyeTex,
    emissiveIntensity: 0.26,
  });

  const hairMaps = makeNaturalHairMaps();
  const hairMat = new THREE.MeshStandardMaterial({
    map: hairMaps.map,
    bumpMap: hairMaps.bumpMap,
    bumpScale: 0.014,
    roughness: 0.44,
    metalness: 0.06,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
  });

  // --- 3. BUILD TROPICAL GUAVA TREE (POHON JAMBU) ---
  const treeGroup = new THREE.Group();
  treeGroup.name = 'PohonJambu';
  root.add(treeGroup);

  // Helper: Tapered smooth guava tree branch along CatmullRomCurve3
  function buildGuavaBranch(points, rStart, rEnd, tubularSegs = 24, radialSegs = 12) {
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(curve, tubularSegs, 1, radialSegs, false);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    const ringVerts = radialSegs + 1;

    for (let i = 0; i < pos.count; i++) {
      const segIdx = Math.floor(i / ringVerts);
      const t = Math.min(1, segIdx / tubularSegs);
      const center = curve.getPointAt(t);
      v.fromBufferAttribute(pos, i).sub(center);

      // Flared root buttress at very bottom (t < 0.12)
      let r = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.85));
      if (t < 0.12 && rStart > 0.22) {
        r *= 1 + (1 - t / 0.12) * 0.28;
      }

      v.multiplyScalar(Math.max(0.012, r)).add(center);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, guavaBarkMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { mesh, curve };
  }

  // Main Guava Trunk (Positioned slightly left at x = -1.35 so the thick main branch stretches across center)
  const mainTrunk = buildGuavaBranch(
    [
      new THREE.Vector3(-1.45, 0.0, -0.35),
      new THREE.Vector3(-1.32, 1.05, -0.25),
      new THREE.Vector3(-1.12, 2.05, -0.12),
      new THREE.Vector3(-1.28, 3.15, -0.22),
      new THREE.Vector3(-1.42, 4.15, -0.35),
    ],
    0.30,
    0.13,
    28,
    14
  );
  treeGroup.add(mainTrunk.mesh);

  // PRIMARY STURDY PERCH BRANCH (Dahan Utama Tempat Kuntilanak Duduk)
  // At x = 0.0, top surface of this branch sits right around y = 2.28m!
  const perchCurvePoints = [
    new THREE.Vector3(-1.14, 1.98, -0.14),
    new THREE.Vector3(-0.55, 2.10, -0.05),
    new THREE.Vector3(0.05, 2.14, 0.02),   // Seat point at x = 0.05, center y = 2.14, radius ~ 0.15 => top y = 2.29
    new THREE.Vector3(0.85, 2.26, 0.08),
    new THREE.Vector3(1.65, 2.52, 0.14),
    new THREE.Vector3(2.35, 2.86, 0.18),
  ];
  const perchBranch = buildGuavaBranch(perchCurvePoints, 0.185, 0.055, 28, 12);
  treeGroup.add(perchBranch.mesh);

  // Secondary Spreading Guava Branches
  const branchDefs = [
    // Left upper canopy branch
    {
      pts: [
        new THREE.Vector3(-1.25, 2.75, -0.18),
        new THREE.Vector3(-1.85, 3.25, 0.15),
        new THREE.Vector3(-2.45, 3.72, 0.42),
      ],
      r1: 0.13,
      r2: 0.04,
    },
    // Rear canopy branch framing behind Kuntilanak
    {
      pts: [
        new THREE.Vector3(-1.22, 2.55, -0.20),
        new THREE.Vector3(-0.45, 3.05, -0.75),
        new THREE.Vector3(0.45, 3.48, -1.05),
        new THREE.Vector3(1.15, 3.82, -1.25),
      ],
      r1: 0.14,
      r2: 0.042,
    },
    // High crown branch arching overhead
    {
      pts: [
        new THREE.Vector3(-1.35, 3.55, -0.28),
        new THREE.Vector3(-0.55, 4.15, -0.15),
        new THREE.Vector3(0.35, 4.45, 0.05),
        new THREE.Vector3(1.15, 4.58, 0.22),
      ],
      r1: 0.12,
      r2: 0.035,
    },
    // Sub-twig off the main perch branch (right side)
    {
      pts: [
        new THREE.Vector3(1.05, 2.32, 0.09),
        new THREE.Vector3(1.42, 2.75, -0.28),
        new THREE.Vector3(1.82, 3.12, -0.52),
      ],
      r1: 0.075,
      r2: 0.025,
    },
    // Sub-twig extending forward-right with hanging guava fruits
    {
      pts: [
        new THREE.Vector3(1.38, 2.42, 0.12),
        new THREE.Vector3(1.88, 2.34, 0.56),
        new THREE.Vector3(2.28, 2.26, 0.85),
      ],
      r1: 0.065,
      r2: 0.022,
    },
  ];

  branchDefs.forEach(b => {
    treeGroup.add(buildGuavaBranch(b.pts, b.r1, b.r2, 18, 9).mesh);
  });

  // --- 4. GUAVA FOLIAGE CLUSTERS & HANGING GUAVA FRUITS ---
  const foliageSprigs = [];
  // (GAME) Buah jambu yang bisa dipetik — dikumpulkan saat dibuat.
  // Tambahan buat collectible game, bukan dari kode user.
  const guavaFruits = [];

  function createGuavaLeafSprig(pos, scale = 1, rotY = 0) {
    const sprig = new THREE.Group();
    sprig.position.copy(pos);
    sprig.rotation.y = rotY;

    // 5 paired oval guava leaves radiating naturally around twig tip
    const leafConfigs = [
      { rx: 0.45, ry: 0.0, rz: 0.35, px: 0.14, py: 0.04, pz: 0.08 },
      { rx: 0.45, ry: Math.PI, rz: -0.35, px: -0.14, py: 0.04, pz: -0.08 },
      { rx: 0.52, ry: Math.PI * 0.5, rz: 0.25, px: -0.08, py: 0.06, pz: 0.14 },
      { rx: 0.52, ry: -Math.PI * 0.5, rz: -0.25, px: 0.08, py: 0.06, pz: -0.14 },
      { rx: 0.22, ry: 0.3, rz: 0.12, px: 0.02, py: 0.12, pz: 0.02 },
    ];

    leafConfigs.forEach(lc => {
      const leafGeo = new THREE.PlaneGeometry(0.24 * scale, 0.44 * scale, 2, 3);
      leafGeo.translate(0, 0.21 * scale, 0);
      // Slight natural downward arch along leaf blade
      const lPos = leafGeo.attributes.position;
      for (let v = 0; v < lPos.count; v++) {
        const ly = lPos.getY(v) / (0.44 * scale);
        // (GAME FIX) ly bisa negatif kecil di baris bawah daun (y=-0.01
        // setelah translate) dan Math.pow(negatif, 1.8) = NaN -> 80 daun
        // kena NaN di position/normal -> computeBoundingSphere NaN.
        // Clamp ke 0: ujung pangkal daun jadi datar (beda visual ~0).
        // File user (dev-harness/kuntilanak-merah-user.html) TIDAK diubah.
        lPos.setZ(v, -Math.pow(Math.max(ly, 0), 1.8) * 0.06 * scale);
      }
      leafGeo.computeVertexNormals();

      const leafMesh = new THREE.Mesh(leafGeo, guavaLeafMat);
      leafMesh.position.set(lc.px * scale, lc.py * scale, lc.pz * scale);
      leafMesh.rotation.set(lc.rx, lc.ry, lc.rz);
      leafMesh.castShadow = true;
      sprig.add(leafMesh);
    });

    treeGroup.add(sprig);
    foliageSprigs.push({
      mesh: sprig,
      baseRotZ: sprig.rotation.z,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // Helper: Hanging Tropical Guava Fruit (Buah Jambu Biji)
  function createHangingGuavaFruit(pos, scale = 1) {
    const fruitGroup = new THREE.Group();
    fruitGroup.position.copy(pos);

    // Thin stem hanging down from twig
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.008, 0.09 * scale, 6),
      guavaBarkMat
    );
    stem.position.y = -0.045 * scale;
    fruitGroup.add(stem);

    // Pear/oval guava fruit body
    const fruitGeo = new THREE.SphereGeometry(0.068 * scale, 14, 14);
    const fPos = fruitGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      let vx = fPos.getX(i);
      let vy = fPos.getY(i);
      let vz = fPos.getZ(i);
      // Slightly narrower near top stem, fuller rounded bottom
      const tTop = (vy + 0.068 * scale) / (0.136 * scale);
      const taper = THREE.MathUtils.lerp(1.06, 0.84, tTop);
      fPos.setXYZ(i, vx * taper, vy * 1.15, vz * taper);
    }
    fruitGeo.computeVertexNormals();

    const fruitMesh = new THREE.Mesh(fruitGeo, guavaFruitMat);
    fruitMesh.position.y = -0.14 * scale;
    fruitMesh.castShadow = true;
    fruitGroup.add(fruitMesh);

    // Dried flower calyx crown at bottom tip of guava fruit
    const calyx = new THREE.Mesh(
      new THREE.ConeGeometry(0.018 * scale, 0.022 * scale, 5),
      new THREE.MeshStandardMaterial({ color: 0x3f2e1d, roughness: 0.9 })
    );
    calyx.position.y = -0.22 * scale;
    fruitGroup.add(calyx);

    treeGroup.add(fruitGroup);
    foliageSprigs.push({
      mesh: fruitGroup,
      baseRotZ: 0,
      phase: Math.random() * Math.PI * 2,
    });
    // (GAME) Catat buah buat collectible (posisi lokal di pohon).
    guavaFruits.push({ group: fruitGroup, localPos: pos.clone() });
  }

  // Populate Lush Guava Leaf Clusters around canopy (keeping center seat at x=0.05 clear so Kuntilanak is fully visible!)
  const leafPositions = [
    [-2.35, 3.68, 0.38, 1.15],
    [-1.95, 3.35, 0.22, 1.1],
    [-1.65, 3.95, -0.25, 1.2],
    [-1.15, 4.25, -0.32, 1.25],
    [-0.55, 4.22, -0.15, 1.2],
    [0.25, 4.45, 0.05, 1.25],
    [0.95, 4.55, 0.20, 1.15],
    [1.12, 3.82, -1.20, 1.15],
    [0.45, 3.48, -1.02, 1.1],
    [-0.45, 3.12, -0.78, 1.05],
    [1.55, 2.55, 0.14, 1.1],
    [2.15, 2.82, 0.18, 1.15],
    [1.78, 3.08, -0.48, 1.05],
    [1.92, 2.34, 0.56, 1.05],
    [2.26, 2.26, 0.84, 1.0],
    [-1.55, 2.35, 0.35, 0.95],
  ];

  leafPositions.forEach(([lx, ly, lz, sc], idx) => {
    createGuavaLeafSprig(new THREE.Vector3(lx, ly, lz), sc, idx * 0.9);
  });

  // Hang Guava Fruits (Buah Jambu) visibly on outer branches
  [
    [1.52, 2.48, 0.16, 1.05],
    [1.98, 2.28, 0.62, 1.0],
    [2.18, 2.24, 0.80, 0.92],
    [-1.92, 3.22, 0.18, 1.05],
    [-2.28, 3.58, 0.36, 0.95],
    [0.52, 3.42, -0.98, 1.0],
    [0.28, 4.38, 0.08, 1.05],
  ].forEach(([fx, fy, fz, sc]) => {
    createHangingGuavaFruit(new THREE.Vector3(fx, fy, fz), sc);
  });

  // --- 5. SITTING ARMLESS KUNTILANAK IN TATTERED RED DRESS ON MAIN BRANCH ---
  // Seated squarely on the sturdy branch at (0.05, 2.28, 0.04), facing +Z toward the viewer
  const kuntiPivot = new THREE.Group();
  kuntiPivot.name = 'KuntilanakGaunMerah';
  kuntiPivot.position.set(0.05, 2.28, 0.04);
  root.add(kuntiPivot);

  // A. Upper Torso & Seated Pelvis (Bodice of the Red Dress, strictly NO arms/hands)
  const torsoHeight = 0.66;
  const torsoGeo = new THREE.CylinderGeometry(0.082, 0.165, torsoHeight, 36, 16, true);
  const tPos = torsoGeo.attributes.position;

  for (let i = 0; i < tPos.count; i++) {
    let vx = tPos.getX(i);
    let vy = tPos.getY(i);
    let vz = tPos.getZ(i);

    // t = 0 at high collar, t = 1 at seated hips resting on branch
    const t = (torsoHeight * 0.5 - vy) / torsoHeight;
    const angle = Math.atan2(vz, vx);

    let rProf;
    if (t < 0.12) {
      rProf = THREE.MathUtils.lerp(0.074, 0.162, t / 0.12);
    } else if (t < 0.45) {
      rProf = THREE.MathUtils.lerp(0.162, 0.132, (t - 0.12) / 0.33);
    } else {
      // Slight natural widening where seated hips rest on the guava branch
      rProf = THREE.MathUtils.lerp(0.132, 0.178, (t - 0.45) / 0.55);
    }

    const xScale = t < 0.45 ? 1.16 : 1.12;
    const zScale = t < 0.45 ? 0.80 : 0.96;

    const fold = Math.sin(angle * 8 + 0.3) * (0.012 * t);
    vx = Math.cos(angle) * (rProf + fold) * xScale;
    vz = Math.sin(angle) * (rProf + fold) * zScale;

    tPos.setXYZ(i, vx, vy, vz);
  }
  torsoGeo.computeVertexNormals();

  const upperDressMesh = new THREE.Mesh(torsoGeo, redGownMat);
  upperDressMesh.position.set(0, torsoHeight * 0.5 - 0.03, -0.02);
  upperDressMesh.castShadow = true;
  upperDressMesh.receiveShadow = true;
  kuntiPivot.add(upperDressMesh);

  // B. Lower Long Tattered Red Skirt Draping Over Front of Branch & Hanging Down Beneath It
  // Curves smoothly forward from seated hips (z = -0.02, y = 0.04) over the front edge of the branch
  // (z = +0.18, y = -0.05) and hangs vertically straight down beneath the branch (y = -1.22)!
  const skirtHeight = 1.28;
  const skirtSegsR = 44;
  const skirtSegsH = 28;
  const skirtGeo = new THREE.CylinderGeometry(0.175, 0.42, skirtHeight, skirtSegsR, skirtSegsH, true);
  const sPos = skirtGeo.attributes.position;
  const baseSkirtPositions = new Float32Array(sPos.array.length);

  for (let i = 0; i < sPos.count; i++) {
    let vx = sPos.getX(i);
    let vy = sPos.getY(i);
    let vz = sPos.getZ(i);

    // t = 0 at waist/hips on top of branch, t = 1 at tattered ankle-length hem hanging below branch
    const t = (skirtHeight * 0.5 - vy) / skirtHeight;
    const angle = Math.atan2(vz, vx);

    // Smooth A-line flare as red dress hangs freely beneath the branch
    const rBase = THREE.MathUtils.lerp(0.172, 0.41, Math.pow(t, 0.88));
    const pleatPrimary = Math.sin(angle * 9 + 0.5) * (0.034 * Math.pow(t, 0.8));
    const pleatSecondary = Math.cos(angle * 16 - t * 2.0) * (0.015 * t);
    const rFinal = rBase + pleatPrimary + pleatSecondary;

    // Forward knee/lap bend over the front of the branch so the dress clears the branch cleanly!
    let lapOffsetZ;
    if (t < 0.22) {
      // Curves forward from seated hip center (-0.02) over front edge of branch (+0.19)
      const kT = t / 0.22;
      lapOffsetZ = THREE.MathUtils.lerp(-0.02, 0.19, Math.sin(kT * (Math.PI / 2)));
    } else {
      // Hangs straight down in front of & beneath the guava branch
      const hangT = (t - 0.22) / 0.78;
      lapOffsetZ = 0.19 + hangT * 0.03;
    }

    vx = Math.cos(angle) * rFinal * 1.05;
    vz = Math.sin(angle) * rFinal * 0.82 + lapOffsetZ;

    sPos.setXYZ(i, vx, vy, vz);
    baseSkirtPositions[i * 3] = vx;
    baseSkirtPositions[i * 3 + 1] = vy;
    baseSkirtPositions[i * 3 + 2] = vz;
  }
  skirtGeo.computeVertexNormals();

  const lowerSkirtMesh = new THREE.Mesh(skirtGeo, redGownMat);
  lowerSkirtMesh.position.set(0, -skirtHeight * 0.5 + 0.05, 0);
  lowerSkirtMesh.castShadow = true;
  lowerSkirtMesh.receiveShadow = true;
  kuntiPivot.add(lowerSkirtMesh);

  // Dark inner shadow lining inside hanging red dress
  const innerSkirtMesh = new THREE.Mesh(
    skirtGeo,
    new THREE.MeshStandardMaterial({ color: 0x120406, roughness: 1.0, side: THREE.BackSide })
  );
  innerSkirtMesh.position.copy(lowerSkirtMesh.position);
  innerSkirtMesh.scale.set(0.985, 0.995, 0.985);
  kuntiPivot.add(innerSkirtMesh);

  // High-Neck Red Collar & Pale Slender Neck
  const collarRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.072, 0.011, 10, 24),
    redGownMat
  );
  collarRing.rotation.x = Math.PI / 2;
  collarRing.scale.set(1.12, 0.86, 1);
  collarRing.position.set(0, torsoHeight - 0.035, -0.015);
  kuntiPivot.add(collarRing);

  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.058, 0.15, 20),
    skinMat
  );
  neckMesh.position.set(0, torsoHeight + 0.045, -0.01);
  neckMesh.castShadow = true;
  kuntiPivot.add(neckMesh);

  // --- 6. REALISTIC PALE HEAD, PROMINENT STARING EYES & CENTER-PARTED ROUNDED HAIR ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, torsoHeight + 0.185, 0.0);
  kuntiPivot.add(headPivot);

  // Sculpted oval human skull
  const headGeo = new THREE.SphereGeometry(0.135, 40, 40);
  const hPos = headGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    let vx = hPos.getX(i);
    let vy = hPos.getY(i);
    let vz = hPos.getZ(i);

    vx *= 0.85;
    vy *= 1.14;
    vz *= 0.98;

    if (vz > 0.05 && vy > 0.032 && vy < 0.058 && Math.abs(vx) < 0.075) {
      vz += 0.007;
    }

    if (vz > 0.065 && vy > -0.004 && vy < 0.034) {
      const dLeft = Math.hypot(vx + 0.036, vy - 0.015);
      const dRight = Math.hypot(vx - 0.036, vy - 0.015);
      if (dLeft < 0.025) vz -= (0.025 - dLeft) * 0.42;
      if (dRight < 0.025) vz -= (0.025 - dRight) * 0.42;
    }

    if (vy < 0.0 && vz > -0.02) {
      const jawT = Math.min(1, -vy / 0.15);
      if (vy > -0.032 && Math.abs(vx) > 0.044) {
        vx *= 1.03;
      } else {
        vx *= 1 - Math.pow(jawT, 1.35) * 0.34;
      }
      if (vy < -0.095 && Math.abs(vx) < 0.035 && vz > 0.05) {
        vz += 0.008;
      }
    }

    hPos.setXYZ(i, vx, vy, vz);
  }
  headGeo.computeVertexNormals();

  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headPivot.add(headMesh);

  // Nose Bridge & Tip
  const noseGeo = new THREE.ConeGeometry(0.0145, 0.052, 12);
  noseGeo.scale(0.84, 1.0, 1.18);
  const noseMesh = new THREE.Mesh(noseGeo, skinMat);
  noseMesh.position.set(0, -0.008, 0.13);
  noseMesh.rotation.x = -0.22;
  headPivot.add(noseMesh);

  // Prominent Realistic Eyeballs + Eyelids + Dark Lashes
  const underEyeMat = new THREE.MeshStandardMaterial({
    color: 0x3b3342,
    roughness: 0.85,
    transparent: true,
    opacity: 0.58,
  });
  const eyelidSkinMat = new THREE.MeshStandardMaterial({
    color: 0x8b8e99,
    roughness: 0.72,
  });
  const lashMat = new THREE.MeshStandardMaterial({
    color: 0x090b10,
    roughness: 0.5,
  });

  const eyeMeshes = [];
  [-0.036, 0.036].forEach(ex => {
    const eyeSocketGroup = new THREE.Group();
    eyeSocketGroup.position.set(ex, 0.015, 0.119);
    eyeSocketGroup.rotation.y = ex * 0.95;
    headPivot.add(eyeSocketGroup);

    const underShadow = new THREE.Mesh(
      new THREE.SphereGeometry(0.021, 14, 12),
      underEyeMat
    );
    underShadow.scale.set(1.18, 0.9, 0.5);
    underShadow.position.set(0, -0.004, -0.004);
    eyeSocketGroup.add(underShadow);

    const eyeball = new THREE.Mesh(
      new THREE.SphereGeometry(0.0165, 24, 24),
      eyeballMat
    );
    eyeball.rotation.y = -Math.PI / 2;
    eyeSocketGroup.add(eyeball);
    eyeMeshes.push(eyeball);

    const upperLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0176, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.34),
      eyelidSkinMat
    );
    upperLid.rotation.x = -0.38;
    eyeSocketGroup.add(upperLid);

    const lowerLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0174, 18, 10, 0, Math.PI * 2, Math.PI * 0.72, Math.PI * 0.28),
      eyelidSkinMat
    );
    lowerLid.rotation.x = 0.28;
    eyeSocketGroup.add(lowerLid);

    const lashCurve = new THREE.TorusGeometry(0.0175, 0.0014, 6, 18, Math.PI * 0.78);
    const lashMesh = new THREE.Mesh(lashCurve, lashMat);
    lashMesh.rotation.z = 0.35;
    lashMesh.rotation.x = 0.28;
    lashMesh.position.set(0, 0.0045, 0.004);
    eyeSocketGroup.add(lashMesh);
  });

  // Subtle Dark Eyebrows
  [-1, 1].forEach(side => {
    const brow = new THREE.Mesh(
      new THREE.TorusGeometry(0.026, 0.0022, 6, 14, Math.PI * 0.65),
      lashMat
    );
    brow.position.set(side * 0.036, 0.024, 0.123);
    brow.rotation.z = side === -1 ? 0.42 : 0.68;
    brow.rotation.y = side * 0.25;
    headPivot.add(brow);
  });

  // Parted Dark Lips
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.063, 0.116);
  headPivot.add(mouthGroup);

  const darkMouthCavity = new THREE.Mesh(
    new THREE.SphereGeometry(0.02, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0x0b0608 })
  );
  darkMouthCavity.scale.set(1.16, 0.4, 0.45);
  mouthGroup.add(darkMouthCavity);

  const lipMat = new THREE.MeshStandardMaterial({ color: 0x4b343d, roughness: 0.52 });
  const upperLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.02, 0.0035, 8, 16, Math.PI * 0.88),
    lipMat
  );
  upperLip.rotation.z = Math.PI + 0.18;
  upperLip.position.set(0, 0.0055, 0.007);
  mouthGroup.add(upperLip);

  const lowerLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.019, 0.004, 8, 16, Math.PI * 0.85),
    lipMat
  );
  lowerLip.rotation.z = Math.PI + 0.22;
  lowerLip.position.set(0, -0.003, 0.0065);
  mouthGroup.add(lowerLip);

  // --- 7. NATURAL ROUNDED-TOP CENTER-PARTED LONG BLACK HAIR ---
  const hairGroup = new THREE.Group();
  headPivot.add(hairGroup);

  const crownGeo = new THREE.SphereGeometry(0.144, 32, 24);
  const cPos = crownGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    let vx = cPos.getX(i);
    let vy = cPos.getY(i);
    let vz = cPos.getZ(i);

    vx *= 0.89;
    vy *= 1.15;
    vz *= 1.02;

    if (vy > 0.07 && vz > -0.02 && Math.abs(vx) < 0.025) {
      vy -= (0.025 - Math.abs(vx)) * 0.35;
    }
    if (vy < -0.05) {
      const tLow = Math.min(1, (-0.05 - vy) / 0.12);
      vx *= 1 - tLow * 0.12;
    }

    cPos.setXYZ(i, vx, vy, vz);
  }
  crownGeo.computeVertexNormals();

  const crownMesh = new THREE.Mesh(crownGeo, hairMat);
  crownMesh.position.set(0, 0.012, -0.016);
  crownMesh.castShadow = true;
  hairGroup.add(crownMesh);

  function createCurvedHairRibbon(pts, widthTop, widthBot, archDepth = 0.016) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const segsY = 24;
    const segsX = 6;
    const geo = new THREE.BufferGeometry();
    const vertices = [];
    const uvs = [];
    const indices = [];

    const up = new THREE.Vector3(0, 1, 0);
    const tangent = new THREE.Vector3();
    const normal = new THREE.Vector3();
    const binormal = new THREE.Vector3();

    for (let iy = 0; iy <= segsY; iy++) {
      const t = iy / segsY;
      const pt = curve.getPointAt(t);
      curve.getTangentAt(t, tangent).normalize();

      normal.set(pt.x, 0, pt.z + 0.01);
      if (normal.lengthSq() < 0.0001) normal.set(0, 0, -1);
      normal.normalize();

      binormal.crossVectors(up, normal).normalize();
      const halfW = THREE.MathUtils.lerp(widthTop, widthBot, Math.pow(t, 1.15)) * 0.5;

      for (let ix = 0; ix <= segsX; ix++) {
        const u = ix / segsX;
        const s = (u - 0.5) * 2;
        const archOut = (1 - s * s) * archDepth * (1 - t * 0.45);

        const vx = pt.x + binormal.x * (s * halfW) + normal.x * archOut;
        const vy = pt.y;
        const vz = pt.z + binormal.z * (s * halfW) + normal.z * archOut;

        vertices.push(vx, vy, vz);
        uvs.push(u, 1 - t);
      }
    }

    const rowVerts = segsX + 1;
    for (let iy = 0; iy < segsY; iy++) {
      for (let ix = 0; ix < segsX; ix++) {
        const a = iy * rowVerts + ix;
        const b = a + 1;
        const c = (iy + 1) * rowVerts + ix;
        const d = c + 1;
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }

    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, hairMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  const swayHairLocks = [];
  [-1, 1].forEach(side => {
    const faceFrameLock = createCurvedHairRibbon(
      [
        new THREE.Vector3(side * 0.008, 0.165, 0.055),
        new THREE.Vector3(side * 0.095, 0.132, 0.072),
        new THREE.Vector3(side * 0.124, 0.015, 0.068),
        new THREE.Vector3(side * 0.118, -0.14, 0.062),
        new THREE.Vector3(side * 0.138, -0.34, 0.058),
        new THREE.Vector3(side * 0.148, -0.64, 0.048),
      ],
      0.088,
      0.048,
      0.015
    );
    hairGroup.add(faceFrameLock);
    swayHairLocks.push({ mesh: faceFrameLock, phase: side * 0.6, amp: 0.012 });

    const sideLayerLock = createCurvedHairRibbon(
      [
        new THREE.Vector3(side * 0.015, 0.17, 0.01),
        new THREE.Vector3(side * 0.128, 0.125, 0.018),
        new THREE.Vector3(side * 0.146, -0.02, 0.012),
        new THREE.Vector3(side * 0.148, -0.22, 0.005),
        new THREE.Vector3(side * 0.168, -0.46, -0.01),
        new THREE.Vector3(side * 0.175, -0.74, -0.02),
      ],
      0.115,
      0.068,
      0.018
    );
    hairGroup.add(sideLayerLock);
    swayHairLocks.push({ mesh: sideLayerLock, phase: side * 1.1 + 0.4, amp: 0.014 });
  });

  const backAngles = [-0.62, -0.31, 0.0, 0.31, 0.62];
  backAngles.forEach((ang, idx) => {
    const sinA = Math.sin(ang);
    const cosA = Math.cos(ang);
    const backLock = createCurvedHairRibbon(
      [
        new THREE.Vector3(sinA * 0.03, 0.168, -0.03 - cosA * 0.02),
        new THREE.Vector3(sinA * 0.135, 0.115, -0.015 - cosA * 0.125),
        new THREE.Vector3(sinA * 0.142, -0.04, -0.015 - cosA * 0.138),
        new THREE.Vector3(sinA * 0.145, -0.24, -0.02 - cosA * 0.148),
        new THREE.Vector3(sinA * 0.168, -0.50, -0.035 - cosA * 0.175),
        new THREE.Vector3(sinA * 0.176, -0.78, -0.045 - cosA * 0.185),
      ],
      0.125,
      0.085,
      0.018
    );
    hairGroup.add(backLock);
    swayHairLocks.push({ mesh: backLock, phase: idx * 0.75, amp: 0.012 });
  });

  // Subtle eerie crimson-white aura around the seated Kuntilanak
  const perchAura = new THREE.PointLight(0xfca5a5, 0.65, 3.8);
  perchAura.position.set(0, 0.45, 0.45);
  kuntiPivot.add(perchAura);

  // --- 8. REAL-TIME BREEZE & CREEPY DOWNWARD GAZE UPDATE ---
  function update(elapsed) {
    // Gentle night breeze swaying the hanging lower red skirt beneath the guava branch
    const pos = skirtGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const bx = baseSkirtPositions[i * 3];
      const by = baseSkirtPositions[i * 3 + 1];
      const bz = baseSkirtPositions[i * 3 + 2];

      const t = (skirtHeight * 0.5 - by) / skirtHeight;
      if (t > 0.25) {
        const hemWeight = Math.pow((t - 0.25) / 0.75, 1.65);
        const swayX = Math.sin(elapsed * 1.65 + by * 2.8) * 0.026 * hemWeight;
        const swayZ = Math.cos(elapsed * 1.35 + bx * 3.5) * 0.022 * hemWeight;
        pos.setXYZ(i, bx + swayX, by, bz + swayZ);
      }
    }
    pos.needsUpdate = true;

    // Subtle wind sway on lower hair ends & guava leaves
    swayHairLocks.forEach(lock => {
      lock.mesh.rotation.z = Math.sin(elapsed * 1.55 + lock.phase) * lock.amp;
    });

    foliageSprigs.forEach(sp => {
      sp.mesh.rotation.z = sp.baseRotZ + Math.sin(elapsed * 1.8 + sp.phase) * 0.045;
    });

    // Subtle eerie breathing & downward stare from the high guava branch
    const headPitch = 0.14 + Math.cos(elapsed * 1.1) * 0.02;
    const headRoll = Math.sin(elapsed * 0.85) * 0.055;
    headPivot.rotation.x = headPitch;
    headPivot.rotation.z = headRoll;

    // Keep eyeballs locked straight onto viewer despite slight downward head tilt
    eyeMeshes.forEach(eye => {
      eye.rotation.z = -headPitch * 0.85;
    });
  }

  return {
    group: root,
    update,
    // (GAME) Tambahan buat integrasi game — bukan dari kode user:
    kuntiPivot, // buat sembunyiin Kuntilanak Merah pas siang hari
    guavaFruits, // 7 buah jambu yang bisa dipetik
  };
}

// ---------------------------------------------------------------------------
// Wrapper game: penempatan + siang/malam + jambu collectible (jatuh).
// ---------------------------------------------------------------------------
export function createKuntilanakMerah(THREE, opts) {
  const scene = opts.scene;
  const isNight = opts.isNight || (() => true);
  const getGroundHeight = opts.getGroundHeight || (() => 0);
  const pos = opts.position || { x: 8, z: 6 };

  const api = createKuntilanakPohonJambu(THREE);
  const root = api.group;
  const kuntiPivot = api.kuntiPivot;
  const treeGroup = root.getObjectByName('PohonJambu');
  const fruitFall = createFruitFall(THREE, scene);

  // Penempatan: pasir kanan api, dekat pantai. Kuntilanak menghadap api
  // (dia menghadap +Z lokal; putar supaya +Z menunjuk ke api di (0,0)).
  const groundY = getGroundHeight(pos.x, pos.z);
  root.position.set(pos.x, groundY, pos.z);
  root.rotation.y = Math.atan2(-pos.x, -pos.z);
  scene.add(root);
  root.updateMatrixWorld(true);

  // Collider batang (biar pemain tidak jalan menembus batang).
  if (opts.addCollider) opts.addCollider(pos.x, pos.z, 0.5);

  // --- Buah jambu: collectible (posisi dunia dihitung sekali) ---
  // Objek buah dipakai langsung sebagai collectible (id/kind/x/z stabil
  // buat identitas gatherTarget di main.js).
  const fruits = api.guavaFruits.map((g, i) => {
    const wp = new THREE.Vector3();
    g.group.getWorldPosition(wp);
    return {
      id: `guava-${i}`,
      kind: 'guava',
      x: wp.x,
      z: wp.z,
      group: g.group,
      localPos: g.localPos,
      state: 'hanging', // hanging | falling | taken
    };
  });

  function nearestGuava(p, maxD) {
    let best = null;
    let bestD = maxD;
    for (const fr of fruits) {
      if (fr.state !== 'hanging') continue;
      const d = Math.hypot(fr.x - p.x, fr.z - p.z);
      if (d < bestD) { bestD = d; best = fr; }
    }
    return best;
  }

  function pickGuava(id, onLanded) {
    const fr = fruits.find((f) => f.id === id);
    if (!fr || fr.state !== 'hanging') return false;
    fr.state = 'falling';
    // Lepas dari pohon: pindah ke scene (posisi dunia tetap) lalu jatuh.
    const wp = new THREE.Vector3();
    fr.group.getWorldPosition(wp);
    scene.attach(fr.group);
    // Jatuh sedikit menjauhi batang (biar tidak jatuh menembus batang).
    const dx = wp.x - pos.x, dz = wp.z - pos.z;
    const dl = Math.hypot(dx, dz) || 1;
    const drift = 0.35;
    const gy = getGroundHeight(wp.x, wp.z) + 0.09;
    fruitFall.spawn(fr.group, wp, gy, (landPos) => {
      fr.state = 'taken';
      fr.group.visible = false;
      if (onLanded) onLanded(landPos);
    }, (dx / dl) * drift, (dz / dl) * drift);
    return true;
  }

  function respawnGuavas() {
    for (const fr of fruits) {
      if (fr.state === 'hanging') continue;
      fruitFall.cancel(fr.group);
      treeGroup.add(fr.group);
      fr.group.position.copy(fr.localPos);
      fr.group.rotation.set(0, 0, 0);
      fr.group.visible = true;
      fr.state = 'hanging';
    }
  }

  function countMeshes() {
    let n = 0;
    root.traverse((o) => { if (o.isMesh) n += 1; });
    return n;
  }

  function update(dt, elapsed) {
    api.update(elapsed); // goyang rok/rambut/daun (user) — siang+malam
    kuntiPivot.visible = isNight(); // Kuntilanak Merah MALAM SAJA
    fruitFall.update(dt); // jambu yang sedang jatuh
  }

  return {
    group: root,
    treePos: { x: pos.x, z: pos.z },
    update,
    nearestGuava,
    pickGuava,
    respawnGuavas,
    countMeshes,
    guavaCount: () => fruits.filter((f) => f.state === 'hanging').length,
    isKuntiVisible: () => kuntiPivot.visible,
  };
}
