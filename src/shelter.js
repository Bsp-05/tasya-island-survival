// Pulau Tasya — GUBUK TASYA (game/src/shelter.js).
// Dua gubuk A-frame bushcraft buatan Tasya di dalam cerita game.
// SUMBER: file user ~/workspace/makefun/pulau-tasya/dev-harness/gubuk-user.html
// (44.339 byte, preview 3D "Gubuk Survival Bushcraft - Pulau Tasya").
// File user VERBATIM — TIDAK diubah. Yang diambil ke sini HANYA geometri
// gubuk (createBushcraftShelter + createCrookedLog + createVineLashing +
// tekstur prosedural bark/bamboo/palm). Yang DIBUANG: UI preview (tombol
// waktu, preset kamera, HUD, OrbitControls), environment preview (ground/
// ocean/campfire/palem/rumput — game sudah punya sendiri), dan SEMUA URL
// eksternal (Tailwind CDN, Google Fonts, three r169 CDN import map).
// Game pakai Three.js r152 UMD vendor lokal (window.THREE) — semua API
// yang dipakai di sini ada di r152 (TubeGeometry, CatmullRomCurve3,
// CanvasTexture, TorusGeometry, SRGBColorSpace).
//
// ADAPTASI vs file user:
// 1. Math.random() -> rng seeded (createRandom) supaya layout deterministik
//    (seed game 1337, screenshot bisa direproduksi).
// 2. Skala lebih kecil (user: "bikin 2 dan kecilin"): XZ 0.78, Y 0.85.
//    Kenapa bukan 0.7 seragam: apex asli 2.15 m; skala 0.7 -> apex 1.50 m,
//    LEBIH PENDEK dari Tasya (1.71 m) — Tasya tidak muat masuk. Skala
//    0.85 Y -> apex 1.83 m (Tasya muat, margin ~12 cm); XZ 0.78 ->
//    tapak 2.42 x 2.65 m (asli 3.10 x 3.40 m). Jelas lebih kecil, Tasya
//    tetap muat.
// 3. Hemat draw call: satu gubuk mentah ~250 mesh (140 frond atap dll).
//    Dua gubuk mentah = ~500 draw call — TIDAK BOLEH (game sudah 755-805
//    vs guideline <=300). Di sini semua mesh digabung per material
//    (pola mergeGeoms world.js) MENJADI 8 MESH TOTAL untuk 2 gubuk:
//    bark, bamboo, vine, dryPalm, freshPalm, moss, coconut, spearTip.
//    Jadi tambahan cuma +8 draw call.
// 4. Posisi: DI BELAKANG KAYU, DEKAT API (user 2026-12-01 13:45 WIB,
//    coretan hijau di screenshot rame-day: "gubuk taro ini, belakang kayu,
//    buat duduk") — di pasir clearing, kanan api (+X), sisi utara ring
//    batang duduk (log r=2.3), pintu (+Z) menghadap api, dipan di dalam
//    jadi tempat duduk (tombol C). MENGGANTIKAN penempatan sela-pohon.
//    (Posisi ini di dalam radius orbit kamera — perintah user; kamera
//    bisa terhalang atap dari sisi utara.)
//    Collider DINDING (bukan lingkaran penuh): 4 lingkaran per gubuk
//    (2 belakang + 2 samping), PINTU TERBUKA supaya Tasya bisa masuk +
//    duduk di dipan (spot duduk digabung ke world.sitSpots via main.js).
//    Collider digabung ke world.collide() via main.js.

import { createRandom } from './random.js';

const TAU = Math.PI * 2;

// Skala gubuk (lihat header soal kenapa bukan 0.7 seragam).
const SCALE_XZ = 0.78;
const SCALE_Y = 0.85;
// Dua gubuk Tasya DI BELAKANG KAYU, DEKAT API (user 2026-12-01 13:45 WIB,
// screenshot + coretan hijau: "gubuk taro ini, belakang kayu, buat duduk").
// MENGGANTIKAN penempatan lama di sela batang pohon (-8.40,3.83) &
// (-9.08,-0.46) — perintah lama DIBATALKAN user. Posisi baru: di pasir
// (clearing, tanah rata Δ~0.2 m), di KANAN api (+X, timur), DI BELAKANG
// batang duduk (log r=2.3) — sisi utara (-Z) ring log, dekat api.
//   A (5.2, -2.2): r api 5.65; log terdekat 3.61 m; NPC terdekat Kira 3.32 m.
//   B (2.2, -4.8): r api 5.28; log terdekat 3.22 m; NPC terdekat Kira 3.23 m.
//   Jarak A-B 3.97 m (dinding tidak nempel, celah ~0.85 m).
//   Pintu (+Z lokal) tetap menghadap api; jalur pintu bebas log terdekat.
// CATATAN JUJUR: posisi ini DI DALAM radius orbit kamera (6.4 m) dan
// melanggar aturan lama world.js CLEAR_RADIUS=8 — perintah user yang
// menentukan; kamera orbit bisa terhalang atap gubuk dari sisi utara.
// Terrain dihitung dari replikasi heightAt (seed 1337); clearance log/NPC
// diukur dari data kode (log r=2.3 sudut 45°/135°/225°/315°, NPC r=2.5).
const SHELTER_SPOTS = [
  { x: 5.2, z: -2.2 }, // A — kanan api, belakang log timur-laut
  { x: 2.2, z: -4.8 }, // B — utara-timur api, belakang ring log
];
// Collider gubuk: PINTU TERBUKA (user: "pintu gubuk tetap bisa dimasuki
// Tasya") — BUKAN lingkaran penuh. 4 lingkaran per gubuk: 2 dinding
// belakang + 2 dinding samping; depan (+Z lokal, pintu) TERBUKA supaya
// Tasya bisa masuk & duduk di dipan. Offset lokal (sebelum rotY):
// belakang (±0.65,-1.35), samping (±1.25,0.2), r=0.6.
const WALL_COLLIDERS = [
  { lx: -0.65, lz: -1.35, r: 0.6 },
  { lx: 0.65, lz: -1.35, r: 0.6 },
  { lx: -1.25, lz: 0.2, r: 0.6 },
  { lx: 1.25, lz: 0.2, r: 0.6 },
];
// Dipan tidur (tempat duduk) di dalam gubuk, posisi lokal (-0.42,-0.15).
const BED_LOCAL = { x: -0.42, z: -0.15 };

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

// --- Tekstur prosedural (salinan fungsi user, rng seeded) ------------------
function shBarkTexture(THREE, rng) {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#3d2817';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const w = 1.5 + rng() * 4;
    const h = 25 + rng() * 90;
    ctx.fillStyle = i % 3 === 0 ? '#24160b' : i % 2 === 0 ? '#523722' : '#46311f';
    ctx.fillRect(x, y, w, h);
  }
  for (let m = 0; m < 18; m++) {
    ctx.fillStyle = 'rgba(58, 92, 41, 0.35)';
    ctx.beginPath();
    ctx.arc(rng() * 256, rng() * 256, 6 + rng() * 14, 0, TAU);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function shBambooTexture(THREE, rng) {
  const [c, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = '#7a6f3b';
  ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#8f8349' : '#63592d';
    ctx.fillRect(rng() * 128, 0, 2, 256);
  }
  [64, 192].forEach((ny) => {
    ctx.fillStyle = '#3f381b';
    ctx.fillRect(0, ny - 3, 128, 6);
    ctx.fillStyle = '#a39658';
    ctx.fillRect(0, ny + 3, 128, 2);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function shPalmLeafTexture(THREE, rng, isDry = false) {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = isDry ? '#6b5327' : '#3d5e24';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 256);
  ctx.quadraticCurveTo(124, 128, 128, 8);
  ctx.stroke();
  const leafletPairs = 26;
  for (let i = 0; i < leafletPairs; i++) {
    const t = i / leafletPairs;
    const y = 245 - t * 225;
    const span = Math.sin(t * Math.PI * 0.88 + 0.2) * 112;
    [-1, 1].forEach((dir) => {
      const jitter = (rng() - 0.5) * 14;
      const endX = 128 + dir * (span + jitter);
      const endY = y - 16 + (rng() - 0.5) * 12;
      ctx.strokeStyle = isDry
        ? (i % 3 === 0 ? '#8c6d38' : i % 2 === 0 ? '#a68546' : '#6e5226')
        : (i % 3 === 0 ? '#4a782c' : i % 2 === 0 ? '#5d8f38' : '#396120');
      ctx.lineWidth = 4.5 - t * 1.8;
      ctx.beginPath();
      ctx.moveTo(128, y);
      ctx.quadraticCurveTo(128 + dir * span * 0.5, y - 12, endX, endY);
      ctx.stroke();
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- Helper user: log bengkok + ikatan sulur (rng seeded) ------------------
function shCrookedLog(THREE, rng, startVec, endVec, radiusBottom, radiusTop, material, bendAmount = 0.08) {
  const mid = new THREE.Vector3().addVectors(startVec, endVec).multiplyScalar(0.5);
  mid.x += (rng() - 0.5) * bendAmount;
  mid.y += (rng() - 0.3) * bendAmount;
  mid.z += (rng() - 0.5) * bendAmount;
  const curve = new THREE.CatmullRomCurve3([startVec, mid, endVec]);
  const geo = new THREE.TubeGeometry(curve, 10, (radiusBottom + radiusTop) * 0.5, 7, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const ringIdx = Math.floor(i / 8);
    const t = ringIdx / 10;
    const center = curve.getPointAt(Math.min(1, t));
    v.fromBufferAttribute(pos, i).sub(center);
    const scale = THREE.MathUtils.lerp(radiusBottom, radiusTop, t) / ((radiusBottom + radiusTop) * 0.5);
    v.multiplyScalar(scale).add(center);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function shVineLashing(THREE, rng, position, scale = 1, material) {
  const knotGroup = new THREE.Group();
  knotGroup.position.copy(position);
  for (let i = 0; i < 4; i++) {
    const torus = new THREE.Mesh(
      new THREE.TorusGeometry(0.11 * scale, 0.018 * scale, 6, 12),
      material,
    );
    torus.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
    knotGroup.add(torus);
  }
  return knotGroup;
}

// --- Builder gubuk user (salinan createBushcraftShelter, rng seeded) ------
// Geometri IDENTIK dengan file user (dimensi sama persis); skala diterapkan
// di luar (group.scale) supaya satu builder dipakai dua gubuk.
function shBuildBushcraftShelter(THREE, rng, mats) {
  const { barkMat, bambooMat, vineMat, dryPalmMat, freshPalmMat, mossMat, coconutMat, spearTipMat } = mats;
  const shelter = new THREE.Group();
  shelter.name = 'GubukSurvivalBushcraft';

  const frontZ = 1.65;
  const rearZ = -1.75;
  const halfBaseW = 1.55;
  const apexY = 2.15;

  // 1. Tiang A-frame depan + belakang (kayu apung bersilangan).
  shelter.add(shCrookedLog(THREE, rng,
    new THREE.Vector3(-halfBaseW, -0.05, frontZ),
    new THREE.Vector3(0.18, apexY + 0.32, frontZ - 0.04),
    0.095, 0.065, barkMat, 0.09));
  shelter.add(shCrookedLog(THREE, rng,
    new THREE.Vector3(halfBaseW, -0.05, frontZ + 0.05),
    new THREE.Vector3(-0.18, apexY + 0.30, frontZ + 0.03),
    0.09, 0.065, barkMat, 0.09));
  shelter.add(shCrookedLog(THREE, rng,
    new THREE.Vector3(-halfBaseW + 0.08, -0.05, rearZ),
    new THREE.Vector3(0.16, apexY + 0.25, rearZ + 0.03),
    0.09, 0.06, barkMat, 0.08));
  shelter.add(shCrookedLog(THREE, rng,
    new THREE.Vector3(halfBaseW - 0.08, -0.05, rearZ - 0.04),
    new THREE.Vector3(-0.16, apexY + 0.28, rearZ - 0.02),
    0.09, 0.06, barkMat, 0.08));

  // 2. Bubungan panjang di selangkangan A-frame.
  shelter.add(shCrookedLog(THREE, rng,
    new THREE.Vector3(0, apexY + 0.03, frontZ + 0.45),
    new THREE.Vector3(0, apexY - 0.04, rearZ - 0.42),
    0.085, 0.075, barkMat, 0.07));

  // Ikatan sulur di puncak depan + belakang.
  shelter.add(shVineLashing(THREE, rng, new THREE.Vector3(0, apexY + 0.04, frontZ), 1.25, vineMat));
  shelter.add(shVineLashing(THREE, rng, new THREE.Vector3(0, apexY - 0.02, rearZ), 1.2, vineMat));

  // 3. Kasau diagonal + purlin horizontal.
  const rafterCount = 7;
  for (let i = 0; i < rafterCount; i++) {
    const t = i / (rafterCount - 1);
    const zPos = THREE.MathUtils.lerp(frontZ - 0.12, rearZ + 0.12, t);
    const jitterZ = (rng() - 0.5) * 0.12;
    shelter.add(shCrookedLog(THREE, rng,
      new THREE.Vector3(-halfBaseW - 0.08, -0.04, zPos + jitterZ),
      new THREE.Vector3(0.06, apexY + 0.12, zPos + jitterZ),
      0.05, 0.035, barkMat, 0.06));
    shelter.add(shCrookedLog(THREE, rng,
      new THREE.Vector3(halfBaseW + 0.08, -0.04, zPos - jitterZ),
      new THREE.Vector3(-0.06, apexY + 0.12, zPos - jitterZ),
      0.05, 0.035, barkMat, 0.06));
    if (i % 2 === 1) {
      shelter.add(shVineLashing(THREE, rng, new THREE.Vector3(0, apexY, zPos), 0.75, vineMat));
    }
  }
  [0.32, 0.65].forEach((heightFrac) => {
    const yPurlin = THREE.MathUtils.lerp(0.05, apexY, heightFrac);
    const xPurlin = THREE.MathUtils.lerp(halfBaseW, 0, heightFrac);
    shelter.add(shCrookedLog(THREE, rng,
      new THREE.Vector3(-xPurlin, yPurlin, frontZ + 0.18),
      new THREE.Vector3(-xPurlin, yPurlin, rearZ - 0.18),
      0.035, 0.03, bambooMat, 0.04));
    shelter.add(shCrookedLog(THREE, rng,
      new THREE.Vector3(xPurlin, yPurlin, frontZ + 0.18),
      new THREE.Vector3(xPurlin, yPurlin, rearZ - 0.18),
      0.035, 0.03, bambooMat, 0.04));
  });

  // 4. Atap: lapisan pelepah palem bertumpuk di kedua lereng.
  const slopeAngle = Math.atan2(apexY, halfBaseW);
  const slopeLength = Math.hypot(halfBaseW, apexY);
  function buildRoofThatchSide(sideSign) {
    const rows = 7;
    const cols = 10;
    for (let r = 0; r < rows; r++) {
      const rowT = r / (rows - 1);
      const distUpSlope = THREE.MathUtils.lerp(0.15, slopeLength - 0.05, rowT);
      for (let c = 0; c < cols; c++) {
        const colT = c / (cols - 1);
        const zBase = THREE.MathUtils.lerp(frontZ + 0.12, rearZ - 0.12, colT);
        const zPos = zBase + (rng() - 0.5) * 0.22;
        const localDist = distUpSlope + (rng() - 0.5) * 0.12;
        const xPos = sideSign * (halfBaseW - Math.cos(slopeAngle) * localDist) + sideSign * 0.08;
        const yPos = Math.sin(slopeAngle) * localDist + 0.05;
        const frondW = 0.72 + rng() * 0.28;
        const frondL = 0.95 + rng() * 0.35;
        const frondGeo = new THREE.PlaneGeometry(frondW, frondL, 2, 3);
        const pAttr = frondGeo.attributes.position;
        for (let v = 0; v < pAttr.count; v++) {
          const py = pAttr.getY(v);
          const px = pAttr.getX(v);
          pAttr.setZ(v, -Math.pow(py / frondL, 2) * 0.12 + Math.abs(px) * 0.08);
        }
        frondGeo.computeVertexNormals();
        const mat = (r + c) % 4 === 0 ? freshPalmMat : dryPalmMat;
        const frondMesh = new THREE.Mesh(frondGeo, mat);
        frondMesh.position.set(xPos, yPos, zPos);
        frondMesh.rotation.order = 'YXZ';
        frondMesh.rotation.y = sideSign * (Math.PI / 2) + (rng() - 0.5) * 0.28;
        frondMesh.rotation.x = (Math.PI / 2 - slopeAngle) + 0.14 + (rng() - 0.5) * 0.12;
        frondMesh.rotation.z = (rng() - 0.5) * 0.25;
        frondMesh.castShadow = true;
        frondMesh.receiveShadow = true;
        shelter.add(frondMesh);
      }
    }
    for (let m = 0; m < 7; m++) {
      const tSlope = 0.15 + rng() * 0.55;
      const dSlope = tSlope * slopeLength;
      const mx = sideSign * (halfBaseW - Math.cos(slopeAngle) * dSlope) + sideSign * 0.09;
      const my = Math.sin(slopeAngle) * dSlope + 0.07;
      const mz = THREE.MathUtils.lerp(frontZ - 0.2, rearZ + 0.2, rng());
      const moss = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.14 + rng() * 0.1, 0),
        mossMat,
      );
      moss.scale.set(1.3, 0.35, 1.5);
      moss.position.set(mx, my, mz);
      moss.rotation.z = -sideSign * slopeAngle;
      shelter.add(moss);
    }
  }
  buildRoofThatchSide(-1);
  buildRoofThatchSide(1);

  // Penutup bubungan: pelepah rapat.
  for (let k = 0; k < 12; k++) {
    const kz = THREE.MathUtils.lerp(frontZ + 0.15, rearZ - 0.15, k / 11);
    const capFrond = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 0.9),
      k % 3 === 0 ? freshPalmMat : dryPalmMat,
    );
    capFrond.position.set((rng() - 0.5) * 0.08, apexY + 0.13, kz);
    capFrond.rotation.x = -Math.PI / 2 + (rng() - 0.5) * 0.25;
    capFrond.rotation.z = (rng() - 0.5) * 0.5;
    capFrond.castShadow = true;
    shelter.add(capFrond);
  }

  // 5. Dinding segitiga belakang (tumpukan dahan + pelepah anyam).
  const rearWallLevels = 9;
  for (let i = 0; i < rearWallLevels; i++) {
    const t = (i + 0.3) / rearWallLevels;
    const yBar = t * (apexY - 0.12);
    const halfSpan = (1 - t) * (halfBaseW - 0.08);
    if (halfSpan < 0.15) continue;
    shelter.add(shCrookedLog(THREE, rng,
      new THREE.Vector3(-halfSpan, yBar, rearZ + 0.04),
      new THREE.Vector3(halfSpan, yBar + (rng() - 0.5) * 0.05, rearZ + 0.04),
      0.048, 0.042, barkMat, 0.04));
  }
  for (let p = 0; p < 14; p++) {
    const px = (rng() - 0.5) * 2.1;
    const maxH = (1 - Math.abs(px) / halfBaseW) * apexY;
    if (maxH < 0.35) continue;
    const backLeaf = new THREE.Mesh(
      new THREE.PlaneGeometry(0.65, maxH * 0.95),
      p % 3 === 0 ? freshPalmMat : dryPalmMat,
    );
    backLeaf.position.set(px, maxH * 0.48, rearZ + 0.09 + (rng() - 0.5) * 0.05);
    backLeaf.rotation.z = (rng() - 0.5) * 0.3;
    backLeaf.castShadow = true;
    backLeaf.receiveShadow = true;
    shelter.add(backLeaf);
  }

  // 6. Interior: dipan bambu + alas daun palem.
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-0.42, 0, -0.15);
  shelter.add(bedGroup);
  const bedW = 0.95;
  const bedL = 2.05;
  const bedH = 0.24;
  [
    [-bedW / 2, -bedL / 2],
    [bedW / 2, -bedL / 2],
    [-bedW / 2, bedL / 2],
    [bedW / 2, bedL / 2],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, bedH + 0.08, 6), barkMat);
    leg.position.set(lx, (bedH + 0.08) / 2, lz);
    leg.castShadow = true;
    bedGroup.add(leg);
  });
  bedGroup.add(
    shCrookedLog(THREE, rng, new THREE.Vector3(-bedW / 2, bedH, -bedL / 2 - 0.1), new THREE.Vector3(-bedW / 2, bedH, bedL / 2 + 0.1), 0.045, 0.04, barkMat, 0.02),
    shCrookedLog(THREE, rng, new THREE.Vector3(bedW / 2, bedH, -bedL / 2 - 0.1), new THREE.Vector3(bedW / 2, bedH, bedL / 2 + 0.1), 0.045, 0.04, barkMat, 0.02),
  );
  const slatCount = 13;
  for (let s = 0; s < slatCount; s++) {
    const sz = THREE.MathUtils.lerp(-bedL / 2 + 0.05, bedL / 2 - 0.05, s / (slatCount - 1));
    const slat = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, bedW + 0.12, 6), bambooMat);
    slat.rotation.z = Math.PI / 2;
    slat.position.set(0, bedH + 0.03, sz);
    slat.castShadow = true;
    slat.receiveShadow = true;
    bedGroup.add(slat);
  }
  for (let m = 0; m < 10; m++) {
    const padLeaf = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.95), freshPalmMat);
    padLeaf.position.set(
      (rng() - 0.5) * 0.18,
      bedH + 0.065 + m * 0.004,
      THREE.MathUtils.lerp(-bedL / 2 + 0.35, bedL / 2 - 0.35, m / 9),
    );
    padLeaf.rotation.x = -Math.PI / 2;
    padLeaf.rotation.z = (rng() - 0.5) * 0.45;
    padLeaf.receiveShadow = true;
    bedGroup.add(padLeaf);
  }
  const pillow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 0.62, 8),
    dryPalmMat,
  );
  pillow.rotation.z = Math.PI / 2;
  pillow.position.set(0, bedH + 0.12, -bedL / 2 + 0.25);
  bedGroup.add(pillow);

  // 7. Peti kayu + keranjang anyam di dalam kanan.
  const crateGroup = new THREE.Group();
  crateGroup.position.set(0.58, 0, -0.75);
  crateGroup.rotation.y = -0.25;
  shelter.add(crateGroup);
  const boxBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.38, 0.45), barkMat);
  boxBase.position.y = 0.19;
  boxBase.castShadow = true;
  boxBase.receiveShadow = true;
  crateGroup.add(boxBase);
  [-0.12, 0.12].forEach((sy) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.48), bambooMat);
    strip.position.y = 0.19 + sy;
    crateGroup.add(strip);
  });
  // Keranjang: pakai bambooMat yang sama (tekstur identik dengan file user)
  // supaya ikut merge — di file user ini material baru dengan map yang sama.
  const basket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.16, 0.34, 10, 1, true),
    bambooMat,
  );
  basket.material.side = THREE.DoubleSide; // bambooMat dipakai bersama; sisi ganda aman buat bilah
  basket.position.set(-0.08, 0.17, 0.48);
  basket.castShadow = true;
  crateGroup.add(basket);
  const coconut = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 8),
    coconutMat,
  );
  coconut.position.set(-0.08, 0.26, 0.48);
  crateGroup.add(coconut);

  // 8. Tombak kayu bersandar di tiang A-frame depan.
  const spearGroup = new THREE.Group();
  spearGroup.position.set(halfBaseW - 0.15, 0, frontZ + 0.14);
  spearGroup.rotation.z = 0.34;
  spearGroup.rotation.x = -0.08;
  shelter.add(spearGroup);
  const spearShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.028, 2.25, 7),
    bambooMat,
  );
  spearShaft.position.y = 1.12;
  spearShaft.castShadow = true;
  spearGroup.add(spearShaft);
  const spearTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.042, 0.24, 5),
    spearTipMat,
  );
  spearTip.scale.set(1, 1, 0.45);
  spearTip.position.y = 2.32;
  spearTip.castShadow = true;
  spearGroup.add(spearTip);
  spearGroup.add(shVineLashing(THREE, rng, new THREE.Vector3(0, 2.18, 0), 0.32, vineMat));

  return shelter;
}

// --- Merge geometri per material (pola mergeGeoms world.js) ----------------
// items: [{geo, matrix}]. Non-indexed dulu, lalu gabung position/normal/uv.
function shMergeGeoms(THREE, items) {
  const pos = [], nor = [], uv = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  let hasUV = true;
  for (const it of items) {
    const g = it.geo.index ? it.geo.toNonIndexed() : it.geo;
    const p = g.attributes.position;
    const nn = g.attributes.normal;
    const uu = g.attributes.uv;
    if (!uu) hasUV = false;
    for (let i = 0; i < p.count; i += 1) {
      v.fromBufferAttribute(p, i);
      if (it.matrix) v.applyMatrix4(it.matrix);
      pos.push(v.x, v.y, v.z);
      if (nn) {
        n.fromBufferAttribute(nn, i);
        if (it.matrix) n.transformDirection(it.matrix);
        nor.push(n.x, n.y, n.z);
      }
      if (uu) uv.push(uu.getX(i), uu.getY(i));
      else uv.push(0, 0);
    }
    if (g !== it.geo) g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (nor.length) out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (hasUV && uv.length) out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out;
}

// --- Factory utama ----------------------------------------------------------
// opts: { scene, getGroundHeight } — scene dipakai buat add group hasil.
// Mengembalikan { group, shelters, colliders, sitSpots, rawMeshCount, meshCount, totalTris }.
export function createTasyaShelters(THREE, opts = {}) {
  const rng = createRandom(20261201); // seed sendiri: layout gubuk deterministik, tidak ganggu rng game
  const getGroundHeight = opts.getGroundHeight || (() => 0);

  // Material dipakai bersama kedua gubuk (1 tekstur per jenis, hemat).
  const barkMat = new THREE.MeshStandardMaterial({ map: shBarkTexture(THREE, rng), roughness: 0.95, metalness: 0.02 });
  const bambooMat = new THREE.MeshStandardMaterial({ map: shBambooTexture(THREE, rng), roughness: 0.82, side: THREE.DoubleSide });
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x2b2416, roughness: 0.95 });
  const dryPalmMat = new THREE.MeshStandardMaterial({ map: shPalmLeafTexture(THREE, rng, true), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.92 });
  const freshPalmMat = new THREE.MeshStandardMaterial({ map: shPalmLeafTexture(THREE, rng, false), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.85 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x3b5c26, roughness: 0.98 });
  const coconutMat = new THREE.MeshStandardMaterial({ color: 0x4a3219, roughness: 0.9 });
  const spearTipMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.65 });
  const mats = { barkMat, bambooMat, vineMat, dryPalmMat, freshPalmMat, mossMat, coconutMat, spearTipMat };

  // Bangun 2 gubuk mentah (tiap ~250 mesh), lalu kumpulkan per material.
  const buckets = new Map(); // material -> [{geo, matrix}]
  const pushMesh = (mesh) => {
    const list = buckets.get(mesh.material) || [];
    list.push({ geo: mesh.geometry, matrix: mesh.matrixWorld.clone() });
    buckets.set(mesh.material, list);
  };
  const shelters = [];
  const colliders = []; // dinding gubuk (pintu TERBUKA, lihat WALL_COLLIDERS)
  const sitSpots = []; // dipan di dalam gubuk = tempat duduk (tombol C)
  let rawMeshCount = 0;
  for (const spot of SHELTER_SPOTS) {
    const raw = shBuildBushcraftShelter(THREE, rng, mats);
    raw.scale.set(SCALE_XZ, SCALE_Y, SCALE_XZ);
    // Pintu (+Z lokal) menghadap api (0,0): rotY = atan2(-x, -z).
    const rotY = Math.atan2(-spot.x, -spot.z);
    raw.rotation.y = rotY;
    const gy = getGroundHeight(spot.x, spot.z);
    // Tenggelam 12 cm (tapak di lereng, Δh ~0.4 m): sisi rendah tidak
    // melayang, sisi tinggi sedikit terbenam — kelihatan natural.
    raw.position.set(spot.x, gy - 0.12, spot.z);
    raw.updateMatrixWorld(true);
    let count = 0;
    raw.traverse((o) => {
      if (o.isMesh) { count += 1; pushMesh(o); }
    });
    rawMeshCount += count;
    // Collider dinding: offset lokal -> dunia (rotasi Y).
    const cos = Math.cos(rotY), sin = Math.sin(rotY);
    const toWorld = (lx, lz) => ({
      x: spot.x + lx * cos + lz * sin,
      z: spot.z - lx * sin + lz * cos,
    });
    for (const w of WALL_COLLIDERS) {
      const p = toWorld(w.lx, w.lz);
      colliders.push({ x: +p.x.toFixed(2), z: +p.z.toFixed(2), r: w.r });
    }
    // Spot duduk di dipan: hadap pintu/api (rumus yaw sama kayak sitSpots
    // world.js: yaw = atan2(-dx,-dz), d = api - spot).
    // y = permukaan alas daun palem di atas dipan: shelter tenggelam 0,12
    // + alas di 0,305-0,34 lokal x SCALE_Y 0,85 -> gy + ~0,15. Dipakai
    // 0,16 (dulu 0,22: pantat melayang ~0,07 di atas dipan — cacat yang
    // sama kayak log, diperbaiki bareng fix duduk-nempel 2026-12-02).
    const bed = toWorld(BED_LOCAL.x, BED_LOCAL.z);
    const bdx = 0 - bed.x, bdz = 0 - bed.z;
    sitSpots.push({
      x: +bed.x.toFixed(2), y: +(gy + 0.16).toFixed(2), z: +bed.z.toFixed(2),
      yaw: +Math.atan2(-bdx, -bdz).toFixed(3), logIndex: -1,
    });
    shelters.push({
      x: spot.x, z: spot.z, rotY: +rotY.toFixed(3),
      groundY: +gy.toFixed(2), scaleXZ: SCALE_XZ, scaleY: SCALE_Y,
      apexHeight: +(2.47 * SCALE_Y).toFixed(2), // tiang teratas (asli 2.47 m)
      ridgeHeight: +(2.15 * SCALE_Y).toFixed(2), // bubungan (asli 2.15 m)
      footprintW: +(3.10 * SCALE_XZ).toFixed(2),
      footprintD: +(3.40 * SCALE_XZ).toFixed(2),
      bed: { x: +bed.x.toFixed(2), z: +bed.z.toFixed(2) },
      rawMeshes: count,
    });
    // Geometri mentah sudah disalin ke bucket — buang grup mentah.
    raw.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  }

  // Gabung tiap bucket jadi 1 mesh -> total 8 mesh untuk 2 gubuk.
  const group = new THREE.Group();
  group.name = 'GubukTasya';
  let meshCount = 0;
  let totalTris = 0;
  for (const [mat, items] of buckets) {
    const merged = shMergeGeoms(THREE, items);
    totalTris += Math.round(merged.attributes.position.count / 3);
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false; // geometri gabungan 2 gubuk: bounding sphere luas, jangan di-cull salah
    group.add(mesh);
    meshCount += 1;
  }
  if (opts.scene) opts.scene.add(group);

  console.log(`[shelter] 2 gubuk Tasya: rawMesh=${rawMeshCount} -> mergedMesh=${meshCount} (+${meshCount} draw call), tris=${totalTris}, wallColliders=${colliders.length}, sitSpots=${sitSpots.length}`);
  return { group, shelters, colliders, sitSpots, rawMeshCount, meshCount, totalTris };
}
