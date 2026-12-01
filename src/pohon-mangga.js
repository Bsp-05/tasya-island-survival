// Pulau Tasya — Pohon Mangga (game/src/pohon-mangga.js).
// Adaptasi kode user dev-harness/botani-user-bagian-1.txt (md5
// 2e19c6f439749d3c1817a535a03d9cfe) + botani-user-bagian-2.txt (md5
// 7c37e647ecbf68f695692dd77538362e) — file user TIDAK diubah.
// Perintah user: AMBIL MANGGA SAJA, PISANG NGGAK USAH (2026-12-01
// 22:20 WIB); koreksi: 4-5 pohon saja (bukan banyak).
// Yang diambil VERBATIM dari kode user: tekstur prosedural mangga
// (kulit batang, daun outer/inner/flush, mangga matang/muda),
// createThickMangoLeafGeo(), dan createMangoTree() (batang, akar
// banir, 5 dahan utama, cabang, ~45 roset daun, buah bergelantungan).
// Yang TIDAK diambil: semua kode pisang; gundukan rumput + 2.500 helai
// rumput 3D + 24 mangga gugur di gundukan (pulau sudah punya sistem
// rumput sendiri; mangga gugur bukan bagian pohon).
// Adaptasi: r128 -> r152 (colorSpace SRGB buat albedo, bump tetap
// linear — pola sama seperti kuntilanak-merah.js); tekstur +
// geometri daun dibuat SEKALI dan dipakai ulang 5 pohon.
// Buah bisa dipetik (tahan E): lepas, JATUH dulu (fruit-fall.js,
// pola sama seperti jambu), baru kehitung. Makan mangga +25 Energy
// (kelapa +30, jambu +20). Respawn tiap fajar. Buah JUMLAH PENUH
// kode user (~66/pohon — perintah user: sedetail mungkin).

import { createFruitFall } from './fruit-fall.js';

// --- Tekstur prosedural mangga (VERBATIM kode user, + colorSpace r152) ---
function createMangoBarkMaps(THREE) {
  const w = 256, h = 256;
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cCol.width = cBmp.width = w;
  cCol.height = cBmp.height = h;
  const ctx = cCol.getContext('2d');
  const bctx = cBmp.getContext('2d');

  ctx.fillStyle = '#5c5044';
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 360; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const len = 20 + Math.random() * 90;
    const lw = 1.5 + Math.random() * 3.8;
    const isCrevice = Math.random() > 0.45;

    ctx.strokeStyle = isCrevice ? 'rgba(38, 30, 24, 0.65)' : 'rgba(130, 116, 100, 0.42)';
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (Math.random() - 0.5) * 10, y + len * 0.5, x + (Math.random() - 0.5) * 6, y + len);
    ctx.stroke();

    bctx.strokeStyle = isCrevice ? 'rgba(14,14,14,0.82)' : 'rgba(240,240,240,0.68)';
    bctx.lineWidth = lw;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.quadraticCurveTo(x + (Math.random() - 0.5) * 10, y + len * 0.5, x + (Math.random() - 0.5) * 6, y + len);
    bctx.stroke();
  }

  const map = new THREE.CanvasTexture(cCol);
  const bumpMap = new THREE.CanvasTexture(cBmp);
  map.colorSpace = THREE.SRGBColorSpace; // r152: albedo SRGB, bump linear
  map.wrapS = map.wrapT = bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 4);
  bumpMap.repeat.set(2, 4);
  return { map, bumpMap };
}

function createMangoLeafTexture(THREE, variant = 'outer') {
  const w = 128, h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (variant === 'outer') {
    grad.addColorStop(0.0, '#4f912a');
    grad.addColorStop(0.55, '#62ab33');
    grad.addColorStop(1.0, '#78bf3d');
  } else if (variant === 'flush') {
    grad.addColorStop(0.0, '#5e8c2d');
    grad.addColorStop(0.55, '#967b32');
    grad.addColorStop(1.0, '#bd6438');
  } else {
    grad.addColorStop(0.0, '#1e4a18');
    grad.addColorStop(0.55, '#26591d');
    grad.addColorStop(1.0, '#326b24');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const midX = w * 0.5;
  ctx.strokeStyle = variant === 'inner' ? 'rgba(116, 165, 76, 0.50)' : 'rgba(200, 236, 130, 0.72)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(midX, 0);
  ctx.lineTo(midX, h);
  ctx.stroke();

  ctx.lineWidth = 1.0;
  for (let y = 18; y < h - 14; y += 14) {
    ctx.beginPath();
    ctx.moveTo(midX, y);
    ctx.quadraticCurveTo(midX + 26, y - 5, w, y - 14);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(midX, y + 4);
    ctx.quadraticCurveTo(midX - 26, y - 1, 0, y - 10);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; // r152
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createRipeMangoTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  const vGrad = ctx.createLinearGradient(0, 0, 0, 128);
  vGrad.addColorStop(0.0, '#6a962c');
  vGrad.addColorStop(0.28, '#e8962e');
  vGrad.addColorStop(0.68, '#f2ab3c');
  vGrad.addColorStop(1.0, '#e87822');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, 128, 128);

  const blush = ctx.createRadialGradient(68, 42, 6, 68, 46, 62);
  blush.addColorStop(0.0, 'rgba(214, 73, 36, 0.92)');
  blush.addColorStop(0.55, 'rgba(232, 120, 34, 0.62)');
  blush.addColorStop(1.0, 'rgba(242, 171, 60, 0.0)');
  ctx.fillStyle = blush;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; // r152
  return tex;
}

function createLowerMangoTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  const vGrad = ctx.createLinearGradient(0, 0, 0, 128);
  vGrad.addColorStop(0.0, '#688f29');
  vGrad.addColorStop(0.45, '#82a834');
  vGrad.addColorStop(0.82, '#aec444');
  vGrad.addColorStop(1.0, '#d8c24c');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; // r152
  return tex;
}

// Aset dipakai ulang semua pohon (dibuat sekali).
let _mangoMaps = null;
function getMangoMaps(THREE) {
  if (_mangoMaps) return _mangoMaps;
  _mangoMaps = {
    mangoBark: createMangoBarkMaps(THREE),
    mangoLeafOuter: createMangoLeafTexture(THREE, 'outer'),
    mangoLeafInner: createMangoLeafTexture(THREE, 'inner'),
    mangoLeafFlush: createMangoLeafTexture(THREE, 'flush'),
    mangoRipe: createRipeMangoTexture(THREE),
    mangoLower: createLowerMangoTexture(THREE),
  };
  return _mangoMaps;
}

// Geometri daun mangga tebal (VERBATIM kode user, bagian 1).
let _mangoLeafGeo = null;
function createThickMangoLeafGeo(THREE) {
  if (_mangoLeafGeo) return _mangoLeafGeo;
  const length = 0.48;
  const maxHalfW = 0.064;
  const shape = new THREE.Shape();

  shape.moveTo(0, 0);
  shape.bezierCurveTo(maxHalfW * 0.85, length * 0.16, maxHalfW * 1.05, length * 0.56, 0, length);
  shape.bezierCurveTo(-maxHalfW * 1.05, length * 0.56, -maxHalfW * 0.85, length * 0.16, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.011,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    curveSegments: 10
  });

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const v = Math.max(0, Math.min(1, y / length));

    // Lengkungan air mancur ke bawah + lipatan V khas daun mangga
    const droopZ = -Math.pow(v, 1.72) * 0.15;
    const vFold = Math.abs(x) * 0.24;
    const taperThick = 1.0 - v * 0.45;
    pos.setXYZ(i, x, y, z * taperThick + droopZ + vFold);

    if (uv) {
      uv.setXY(i, (x + maxHalfW) / (maxHalfW * 2), v);
    }
  }
  geo.computeVertexNormals();
  _mangoLeafGeo = geo;
  return geo;
}

// ---------------------------------------------------------------------------
// POHON MANGGA — adaptasi createMangoTree() kode user (bagian 2).
// Dihapus: gundukan rumput + 2.500 helai rumput + 24 mangga gugur
// (bukan bagian pohon; pulau sudah punya rumput sendiri).
// Buah: jumlah penuh kode user (~66/pohon). Buah dikembalikan sebagai
// fruitPivots supaya bisa dipetik (pola jambu).
// ---------------------------------------------------------------------------
const MAX_FRUITS_PER_TREE = 66; // jumlah penuh kode user (sedetail mungkin)

function createMangoTree(THREE) {
  const Maps = getMangoMaps(THREE);
  const rootGroup = new THREE.Group();
  rootGroup.name = 'PohonMangga';

  // Geometri buah mangga bulat-oval berparuh (VERBATIM kode user)
  function createMangoFruitGeo() {
    const geo = new THREE.SphereGeometry(0.115, 14, 14);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      // t di-clamp [0,1]: float sphere bisa bikin t = 1.0000000000000002
      // -> (1-t) negatif -> Math.pow(negatif, 2.3) = NaN di vertex kutub.
      const t = Math.min(1, Math.max(0, (v.y + 0.115) / 0.23));
      const shoulder = 0.88 + 0.22 * Math.sin(Math.pow(t, 0.85) * Math.PI);
      const side = 0.78 + 0.12 * Math.sin(t * Math.PI);
      const beak = Math.pow(1 - t, 2.3) * 0.036;
      v.x = v.x * shoulder + beak;
      v.y = v.y * 1.38;
      v.z = v.z * side;
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  const mangoFruitGeo = createMangoFruitGeo();
  const ripeMangoMat = new THREE.MeshStandardMaterial({
    map: Maps.mangoRipe,
    roughness: 0.28,
    metalness: 0.03
  });
  const lowerMangoMat = new THREE.MeshStandardMaterial({
    map: Maps.mangoLower,
    roughness: 0.32,
    metalness: 0.03
  });

  // B. Batang Kayu Beralur Dalam + Akar Banir + 5 Dahan Utama & Cabang Sekunder
  const barkMat = new THREE.MeshStandardMaterial({
    map: Maps.mangoBark.map,
    bumpMap: Maps.mangoBark.bumpMap,
    bumpScale: 0.04,
    roughness: 0.86
  });

  function buildWoodBranch(points, rStart, rEnd, tubSegs = 12, radSegs = 9, isTrunk = false) {
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(curve, tubSegs, 1.0, radSegs, false);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
      const ring = Math.floor(i / (radSegs + 1));
      const t = Math.min(1, ring / tubSegs);
      const center = curve.getPointAt(t);
      let rad = rStart * Math.pow(1 - t, 0.6) + rEnd * t;

      if (isTrunk && t < 0.26) {
        v.fromBufferAttribute(pos, i);
        const ang = Math.atan2(v.z - center.z, v.x - center.x);
        rad *= 1 + 0.36 * Math.pow((0.26 - t) / 0.26, 1.4) * (0.65 + 0.35 * Math.cos(ang * 5));
      }
      v.fromBufferAttribute(pos, i).sub(center).multiplyScalar(rad).add(center);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, barkMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    if (!isTrunk && rStart > 0.03) {
      const joint = new THREE.Mesh(new THREE.SphereGeometry(rStart * 1.02, 7, 7), barkMat);
      joint.position.copy(points[0]);
      rootGroup.add(joint);
    }
    rootGroup.add(mesh);
    return curve;
  }

  // Tanpa gundukan: pangkal batang di tanah (y = 0 lokal).
  const groundCenterY = 0;
  const trunkTopY = groundCenterY + 2.02;
  const trunkCurve = buildWoodBranch(
    [
      new THREE.Vector3(0, groundCenterY - 0.05, 0),
      new THREE.Vector3(0.05, groundCenterY + 0.72, 0.04),
      new THREE.Vector3(0.11, groundCenterY + 1.45, 0.06),
      new THREE.Vector3(0.08, trunkTopY, 0.04)
    ],
    0.31,
    0.21,
    16,
    12,
    true
  );

  for (let r = 0; r < 5; r++) {
    const ang = (r / 5) * Math.PI * 2 + 0.25;
    buildWoodBranch(
      [
        new THREE.Vector3(Math.cos(ang) * 0.14, groundCenterY + 0.42, Math.sin(ang) * 0.14),
        new THREE.Vector3(Math.cos(ang) * 0.45, groundCenterY + 0.12, Math.sin(ang) * 0.45),
        new THREE.Vector3(Math.cos(ang) * 0.85, groundCenterY - 0.04, Math.sin(ang) * 0.85)
      ],
      0.11,
      0.02,
      8,
      7
    );
  }

  const rosetteNodes = [];
  const mainLimbCount = 5;

  for (let m = 0; m < mainLimbCount; m++) {
    const azim = (m / mainLimbCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
    const pStart = trunkCurve.getPointAt(0.84 + (m % 2) * 0.11);
    const spread = 1.48 + Math.random() * 0.34;
    const rise = 0.92 + Math.random() * 0.36;

    const pMid = new THREE.Vector3(
      pStart.x + Math.cos(azim) * spread * 0.55,
      pStart.y + rise * 0.55,
      pStart.z + Math.sin(azim) * spread * 0.55
    );
    const pEnd = new THREE.Vector3(
      pStart.x + Math.cos(azim) * spread,
      pStart.y + rise,
      pStart.z + Math.sin(azim) * spread
    );

    const primCurve = buildWoodBranch([pStart, pMid, pEnd], 0.145, 0.075, 11, 8);

    for (let s = 0; s < 3; s++) {
      const tP = 0.45 + (s / 2) * 0.53;
      const sStart = primCurve.getPointAt(Math.min(1, tP));
      const sAzim = azim + (s - 1) * 0.66 + (Math.random() - 0.5) * 0.2;
      const sLen = 0.96 + Math.random() * 0.32;
      const sRise = 0.36 + Math.random() * 0.44;

      const sEnd = new THREE.Vector3(
        sStart.x + Math.cos(sAzim) * sLen,
        sStart.y + sRise,
        sStart.z + Math.sin(sAzim) * sLen
      );
      const secCurve = buildWoodBranch([sStart, sEnd], 0.075, 0.032, 7, 6);

      for (let tw = 0; tw < 2; tw++) {
        const twStart = secCurve.getPointAt(0.58 + tw * 0.35);
        const twAzim = sAzim + (tw === 0 ? -0.46 : 0.46);
        const twLen = 0.50 + Math.random() * 0.22;
        const twRise = 0.14 + Math.random() * 0.32;
        const twEnd = new THREE.Vector3(
          twStart.x + Math.cos(twAzim) * twLen,
          twStart.y + twRise,
          twStart.z + Math.sin(twAzim) * twLen
        );
        buildWoodBranch([twStart, twEnd], 0.032, 0.014, 5, 5);

        rosetteNodes.push({
          pos: twEnd,
          tier: twEnd.y > trunkTopY + 1.42 ? 'upper' : 'lower'
        });
      }
    }
  }

  // 15 cabang mahkota atas sehingga total ~45 roset
  for (let top = 0; top < 15; top++) {
    const ang = (top / 15) * Math.PI * 2 + 0.2;
    const rad = 0.32 + Math.random() * 0.88;
    const tStart = trunkCurve.getPointAt(0.97);
    const tMid = new THREE.Vector3(
      tStart.x + Math.cos(ang) * rad * 0.5,
      tStart.y + 1.25,
      tStart.z + Math.sin(ang) * rad * 0.5
    );
    const tEnd = new THREE.Vector3(
      tStart.x + Math.cos(ang) * rad,
      tStart.y + 1.78 + Math.random() * 0.42,
      tStart.z + Math.sin(ang) * rad
    );
    buildWoodBranch([tStart, tMid, tEnd], 0.07, 0.015, 7, 6);
    rosetteNodes.push({
      pos: tEnd,
      tier: 'upper'
    });
  }

  // C. ~45 Roset Gugusan Air Mancur (~2.800 Daun Lanset Tebal 3D ExtrudeGeometry)
  const mangoLeafGeo = createThickMangoLeafGeo(THREE);
  const outerLeafMat = new THREE.MeshStandardMaterial({
    map: Maps.mangoLeafOuter,
    roughness: 0.32,
    metalness: 0.04
  });
  const innerLeafMat = new THREE.MeshStandardMaterial({
    map: Maps.mangoLeafInner,
    roughness: 0.40,
    metalness: 0.02
  });
  const flushLeafMat = new THREE.MeshStandardMaterial({
    map: Maps.mangoLeafFlush,
    roughness: 0.30,
    metalness: 0.05
  });

  const outerLeafItems = [];
  const innerLeafItems = [];
  const flushLeafItems = [];
  const lDummy = new THREE.Object3D();
  const lTint = new THREE.Color();

  rosetteNodes.forEach((node, nIdx) => {
    const leavesInRosette = 62; // 45 * 62 ≈ 2.790 daun tebal 3D
    for (let l = 0; l < leavesInRosette; l++) {
      const ring = l < 22 ? 0 : (l < 42 ? 1 : (l < 55 ? 2 : 3));
      const countInRing = ring === 0 ? 22 : (ring === 1 ? 20 : (ring === 2 ? 13 : 7));
      const idxInRing = ring === 0 ? l : (ring === 1 ? l - 22 : (ring === 2 ? l - 42 : l - 55));

      const angle = (idxInRing / countInRing) * Math.PI * 2 + ring * 0.38 + nIdx * 0.41;
      const pitch = ring === 0
        ? (1.22 + Math.random() * 0.28)
        : (ring === 1 ? (0.86 + Math.random() * 0.24) : (ring === 2 ? (0.50 + Math.random() * 0.22) : (0.20 + Math.random() * 0.18)));

      lDummy.position.copy(node.pos);
      lDummy.position.y += ring * 0.024;
      lDummy.rotation.set(0, angle, 0);
      lDummy.rotateX(pitch);
      lDummy.rotateZ((Math.random() - 0.5) * 0.24);

      const scale = 0.90 + Math.random() * 0.32;
      lDummy.scale.set(scale, scale, scale);
      lDummy.updateMatrix();

      const shade = 0.88 + Math.random() * 0.24;
      lTint.setRGB(shade, shade, shade);

      if (ring === 3 && Math.random() < 0.32) {
        flushLeafItems.push({ matrix: lDummy.matrix.clone(), color: lTint.clone() });
      } else if (ring === 0 && (node.tier === 'lower' || Math.random() > 0.38)) {
        innerLeafItems.push({ matrix: lDummy.matrix.clone(), color: lTint.clone() });
      } else {
        outerLeafItems.push({ matrix: lDummy.matrix.clone(), color: lTint.clone() });
      }
    }
  });

  const canopyGroup = new THREE.Group();

  const outerInst = new THREE.InstancedMesh(mangoLeafGeo, outerLeafMat, outerLeafItems.length);
  outerLeafItems.forEach((item, i) => {
    outerInst.setMatrixAt(i, item.matrix);
    outerInst.setColorAt(i, item.color);
  });
  outerInst.instanceMatrix.needsUpdate = true;
  if (outerInst.instanceColor) outerInst.instanceColor.needsUpdate = true;
  outerInst.castShadow = true;
  outerInst.receiveShadow = true;
  canopyGroup.add(outerInst);

  const innerInst = new THREE.InstancedMesh(mangoLeafGeo, innerLeafMat, innerLeafItems.length);
  innerLeafItems.forEach((item, i) => {
    innerInst.setMatrixAt(i, item.matrix);
    innerInst.setColorAt(i, item.color);
  });
  innerInst.instanceMatrix.needsUpdate = true;
  if (innerInst.instanceColor) innerInst.instanceColor.needsUpdate = true;
  innerInst.castShadow = true;
  innerInst.receiveShadow = true;
  canopyGroup.add(innerInst);

  const flushInst = new THREE.InstancedMesh(mangoLeafGeo, flushLeafMat, flushLeafItems.length);
  flushLeafItems.forEach((item, i) => {
    flushInst.setMatrixAt(i, item.matrix);
    flushInst.setColorAt(i, item.color);
  });
  flushInst.instanceMatrix.needsUpdate = true;
  if (flushInst.instanceColor) flushInst.instanceColor.needsUpdate = true;
  flushInst.castShadow = true;
  canopyGroup.add(flushInst);

  rootGroup.add(canopyGroup);

  // D. Buah Mangga Bergelantungan — JUMLAH PENUH kode user (~66/pohon).
  // Perintah user: sedetail mungkin — tanpa pengurangan buah.
  const stalkWoodMat = new THREE.MeshStandardMaterial({ color: 0x54452e, roughness: 0.82 });
  const animatedFruits = [];
  const fruitPivots = [];
  let mangoCounter = 0;

  rosetteNodes.forEach((node, idx) => {
    const isLowerOuter = node.tier === 'lower' && Math.hypot(node.pos.x, node.pos.z) > 1.32;
    const fruitsHere = isLowerOuter ? 2 : (idx % 2 === 0 ? 2 : 1);

    for (let f = 0; f < fruitsHere; f++) {
      if (mangoCounter >= MAX_FRUITS_PER_TREE) break;
      mangoCounter++;

      const fPivot = new THREE.Group();
      const offAng = f * 2.1 + idx * 0.7;
      const offRad = 0.08 + Math.random() * 0.14;
      fPivot.position.set(
        node.pos.x + Math.cos(offAng) * offRad,
        node.pos.y - 0.06,
        node.pos.z + Math.sin(offAng) * offRad
      );

      const stemLen = isLowerOuter
        ? (0.42 + Math.random() * 0.38)
        : (0.18 + Math.random() * 0.22);

      const stemGeo = new THREE.CylinderGeometry(0.004, 0.007, stemLen, 5);
      stemGeo.translate(0, -stemLen * 0.5, 0);
      const stemMesh = new THREE.Mesh(stemGeo, stalkWoodMat);
      fPivot.add(stemMesh);

      const fruitMat = isLowerOuter ? lowerMangoMat : ripeMangoMat;
      const fruitMesh = new THREE.Mesh(mangoFruitGeo, fruitMat);
      const fScale = isLowerOuter ? (0.86 + Math.random() * 0.16) : (0.94 + Math.random() * 0.20);
      fruitMesh.scale.setScalar(fScale);
      fruitMesh.position.y = -stemLen - 0.11 * fScale;
      fruitMesh.rotation.y = Math.random() * Math.PI * 2;
      fruitMesh.rotation.z = (Math.random() - 0.5) * 0.16;
      fruitMesh.castShadow = true;
      fruitMesh.receiveShadow = true;
      fPivot.add(fruitMesh);

      rootGroup.add(fPivot);
      fruitPivots.push({ pivot: fPivot, localPos: fPivot.position.clone() });
      animatedFruits.push({
        pivot: fPivot,
        phase: mangoCounter * 0.65
      });
    }
  });

  return {
    group: rootGroup,
    canopyGroup,
    animatedFruits,
    fruitPivots,
    fruitFocusLocal: new THREE.Vector3(0.35, 3.05, 1.35)
  };
}

// ---------------------------------------------------------------------------
// Wrapper game: penempatan 4-5 pohon (seeded, tersebar, hindari avoid) +
// mangga collectible (jatuh dulu baru kehitung, pola jambu).
// ---------------------------------------------------------------------------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createMangoGrove(THREE, opts) {
  const scene = opts.scene;
  const count = opts.count || 5;
  const seed = opts.seed || 20261201;
  const getGroundHeight = opts.getGroundHeight || (() => 0);
  const avoid = opts.avoid || [];
  const radiusMin = opts.radiusMin || 10;
  const radiusMax = opts.radiusMax || 22;
  const fruitFall = createFruitFall(THREE, scene);

  // --- Penempatan (seeded, tersebar, hindari avoid) — pola palm grove ---
  const rand = mulberry32(seed);
  const placed = [];
  let attempts = 0;
  while (placed.length < count && attempts < count * 150) {
    attempts += 1;
    const a = rand() * Math.PI * 2;
    const r = radiusMin + rand() * (radiusMax - radiusMin);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = getGroundHeight(x, z);
    if (y < 0.35) continue; // tepi pantai / air
    let ok = true;
    for (const av of avoid) {
      if (Math.hypot(x - av.x, z - av.z) < (av.r || 3)) { ok = false; break; }
    }
    if (!ok) continue;
    // Tajuk mangga lebar (~±2.5 m) — jarak antar pohon mangga min 8 m.
    for (const p of placed) {
      if (Math.hypot(x - p.x, z - p.z) < 8) { ok = false; break; }
    }
    if (!ok) continue;
    placed.push({ x, z });
  }
  // Fallback: longgarkan radius sampai 26.
  let guard = 0;
  while (placed.length < count && guard < 400) {
    guard += 1;
    const a = rand() * Math.PI * 2;
    const r = radiusMin + rand() * (26 - radiusMin);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (getGroundHeight(x, z) < 0.35) continue;
    let ok = true;
    for (const p of placed) {
      if (Math.hypot(x - p.x, z - p.z) < 7) { ok = false; break; }
    }
    if (!ok) continue;
    placed.push({ x, z });
  }

  const trees = [];
  const fruits = []; // record buah stabil (pola jambu — jangan buat baru tiap panggil)
  const group = new THREE.Group();
  group.name = 'MangoGrove';
  scene.add(group);

  placed.forEach((p, ti) => {
    const api = createMangoTree(THREE);
    const scale = 0.9 + rand() * 0.2;
    const yaw = rand() * Math.PI * 2;
    const gy = getGroundHeight(p.x, p.z);
    api.group.position.set(p.x, gy - 0.04, p.z);
    api.group.rotation.y = yaw;
    api.group.scale.setScalar(scale);
    group.add(api.group);
    if (opts.addCollider) opts.addCollider(p.x, p.z, 0.6 * scale);
    api.group.updateMatrixWorld(true);

    api.fruitPivots.forEach((fp, fi) => {
      const wp = new THREE.Vector3();
      fp.pivot.getWorldPosition(wp);
      fruits.push({
        id: `mango-${ti}-${fi}`,
        kind: 'mango',
        x: wp.x,
        z: wp.z,
        pivot: fp.pivot,
        treeGroup: api.group,
        localPos: fp.localPos,
        phase: api.animatedFruits[fi] ? api.animatedFruits[fi].phase : 0,
        state: 'hanging', // hanging | falling | taken
      });
    });

    trees.push({
      index: ti, api, x: p.x, z: p.z, scale, yaw,
      fruitCount: api.fruitPivots.length,
    });
  });

  function nearestMango(p, maxD) {
    let best = null;
    let bestD = maxD;
    for (const fr of fruits) {
      if (fr.state !== 'hanging') continue;
      const d = Math.hypot(fr.x - p.x, fr.z - p.z);
      if (d < bestD) { bestD = d; best = fr; }
    }
    return best;
  }

  function pickMango(id, onLanded) {
    const fr = fruits.find((f) => f.id === id);
    if (!fr || fr.state !== 'hanging') return false;
    fr.state = 'falling';
    const wp = new THREE.Vector3();
    fr.pivot.getWorldPosition(wp);
    scene.attach(fr.pivot);
    // Jatuh sedikit menjauhi batang (biar tidak jatuh menembus batang).
    const tree = trees.find((t) => t.api.group === fr.treeGroup);
    const tx = tree ? tree.x : wp.x;
    const tz = tree ? tree.z : wp.z;
    const dx = wp.x - tx, dz = wp.z - tz;
    const dl = Math.hypot(dx, dz) || 1;
    const drift = 0.35;
    const gy = getGroundHeight(wp.x, wp.z) + 0.09;
    fruitFall.spawn(fr.pivot, wp, gy, (landPos) => {
      fr.state = 'taken';
      fr.pivot.visible = false;
      if (onLanded) onLanded(landPos);
    }, (dx / dl) * drift, (dz / dl) * drift);
    return true;
  }

  function respawnMangoes() {
    for (const fr of fruits) {
      if (fr.state === 'hanging') continue;
      fruitFall.cancel(fr.pivot);
      fr.treeGroup.add(fr.pivot);
      fr.pivot.position.copy(fr.localPos);
      fr.pivot.rotation.set(0, 0, 0);
      fr.pivot.visible = true;
      fr.state = 'hanging';
    }
  }

  function countMeshes() {
    let n = 0;
    group.traverse((o) => { if (o.isMesh) n += 1; });
    return n;
  }

  function update(dt, elapsed) {
    // Goyang tajuk pelan (pola demo user: rotasi kecil ikut angin).
    for (const t of trees) {
      t.api.canopyGroup.rotation.z = Math.sin(elapsed * 1.15 + t.index) * 0.01;
      t.api.canopyGroup.rotation.x = Math.cos(elapsed * 0.9 + t.index) * 0.008;
    }
    // Buah bergoyang pelan.
    for (const fr of fruits) {
      if (fr.state !== 'hanging') continue;
      fr.pivot.rotation.x = Math.sin(elapsed * 1.1 + fr.phase) * 0.03;
    }
    fruitFall.update(dt);
  }

  return {
    group,
    update,
    nearestMango,
    pickMango,
    respawnMangoes,
    countMeshes,
    treeCount: () => trees.length,
    treePositions: () => trees.map((t) => ({ x: +t.x.toFixed(2), z: +t.z.toFixed(2), scale: +t.scale.toFixed(2), fruits: t.fruitCount })),
    mangoCount: () => fruits.filter((f) => f.state === 'hanging').length,
  };
}
