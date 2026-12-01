// Pulau Tasya — Penjaga Api Unggun 3D: DUNIA / MAP (game/src/world.js).
// Pulau tropis prosedural: terrain fBm + radial falloff, pantai pasir,
// laut animasi, palem, batu, semak, rumput, kayu apung + kelapa
// (collectible), 4 batang duduk di sekitar api unggun, spawn point,
// collision circle push-out. Api unggun (campfire.js) ditanam di tengah.
//
// ACUAN (aturan user "klo g paham cri kodenya" 09:08 WIB — cari referensi):
// - Terrain: fBm heightmap + radial falloff + PlaneGeometry displacement +
//   warna vertex per tinggi/kemiringan (pola tutorial procedural island,
//   mysimulator.uk — fbm 6 oktaf diringkas ke 2 oktaf hemat + falloff
//   smoothstep; erosi hidrolik DILEWAT, terlalu mahal buat map hemat).
// - Palem: SEMUA ala kode user (gubuk-user.html, spawnPalmTree) — batang
//   tersegmen + pelepah bidang bertekstur kanvas (segar hijau + kering
//   coklat). Builder sama persis dengan pohon-kelapa.js (environment) —
//   tidak ada lagi dua bentuk pohon kelapa di game (koreksi user 13:44 WIB).
// - TIDAK ADA .glb (dilarang gate make.fun) — semua dari kode.
//
// PERINTAH USER YANG DIKUNCI BUAT MAP:
// - "km urus map aja" (09:06 WIB): karakter urusan user; Caca kerjakan map.
// - "yg map brarti g boleh boros" (09:09 WIB): MAP NGGAK BOLEH BOROS —
//   InstancedMesh buat objek berulang (palem/batu/kelapa/kayu), segitiga
//   secukupnya, tanpa geometri mubazir, draw calls dijaga. Kualitas tetap
//   bagus tapi hemat. (Karakter boleh berat dikit; map hemat prioritas.)
// - "km bikin g kaku jaa nnti, bisa duduk" (09:07 WIB): karakter nanti
//   harus BISA DUDUK + gerakan NGGAK KAKU (fluid, transisi lerp). Map
//   sediakan 4 batang duduk di sekitar api (duduk = istirahat, pulihkan
//   Energy — DESIGN §4 aturan 5). Implementasi animasi duduk = urusan
//   user (karakter), tapi world.js expose `sitSpots` (posisi + yaw
//   menghadap api) supaya game loop tinggal pakai.
// - FEEDBACK USER 09:26 WIB "tp kurg rame, ramein dikit": map kurang
//   rame — tambah kehidupan: burung terbang, kupu-kupu, kepiting, bunga,
//   bintang laut, semak lebih banyak. Tetap hemat (InstancedMesh).
// - FEEDBACK USER 09:26 WIB "phon klapanya kurg tebel": batang palem
//   ditebelin (radius 0.13/0.22 -> 0.19/0.30), tetap proporsional.
// - FEEDBACK USER 09:27 WIB "model rumputnya": rumput diperbaiki —
//   3 bidang bersilang (bukan 2), tekstur bilah lebih rapat, tilt acak
//   + variasi warna per rumpun, 60 -> 80 rumpun.
// - KOREKSI USER 09:27 WIB "tanahnya mah dh bagus kok": TANAH JANGAN
//   DIUBAH — terrain sudah bagus. (Feedback "kek tanahnya, modelnya
//   doang kurang" 09:27 WIB DIBATALKAN koreksi ini.)
// - Pelajaran tes campfire (PROGRESS): pohon/bangunan WAJIB jauh dari
//   jalur orbit kamera — jangan taruh obstacle tinggi di radius orbit
//   (di sini: TIDAK ADA palem/batu/semak dalam r < 8 dari api; batang
//   duduk rendah 0.45, tidak menutup api dari kamera).
//
// SANITY CHECK (aturan user 07:33 WIB):
// 1. +Y UP, -Z FORWARD, +X RIGHT. Muka player (spawn) menghadap -Z ke api.
// 2. Ground Contact: semua objek alas di getGroundHeight(x,z) — palem,
//    batu, kayu, kelapa, batang duduk menapak tanah; kaki player y = ground.
// 3. Kamera dipegang render.js/harness: orbit-follow, belakang + atas.
// 4. Anti-Stuck: collide(pos, radius) = circle push-out radial + clamp
//    radius jalan (pantai) + guard d≈0.
// 5. UI di index.html/harness: tengah kosong, kontrol bawah kiri+kanan.
//
// Standar terkunci: Three.js r152 UMD vendor lokal, 0 URL eksternal,
// InstancedMesh, seeded RNG (mulberry32, seed 1337 dari random.js),
// dt clamp 0.05 di update(). Modul ES module seperti campfire.js.

import { createRandom, makeNoise } from './random.js';
import { createCampfire } from './campfire.js';
import { createTropicalBush, updateBushes, getMossyRockAssets, SEMAK_VARIANTS } from './environment/semak-tropis.js';
import { ISLAND_RADIUS, WORLD_SIZE, FIRE } from './config.js';
import { createPalmLeafTexture, buildUserFrondGeometry, buildUserTrunkGeometry } from './environment/pohon-kelapa.js';

const TAU = Math.PI * 2;
const WATER_LEVEL = 0;
const WALK_RADIUS = 46; // batas jalan kaki (pantai); selebihnya laut
const CLEAR_RADIUS = 8; // radius bebas obstacle tinggi di sekitar api

function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

// ---------------------------------------------------------------------------
// Tekstur prosedural (CanvasTexture, 0 URL eksternal).
// ---------------------------------------------------------------------------

// Bintik halus netral (putih + abu) — dikali warna vertex terrain.
function speckleTexture(THREE, rng) {
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i += 1) {
    const g = 200 + Math.floor(rng() * 55);
    ctx.fillStyle = `rgba(${g},${g},${g},0.5)`;
    ctx.beginPath();
    ctx.arc(rng() * S, rng() * S, 0.6 + rng() * 2.4, 0, TAU);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Rumput: bilah hijau tegak (alpha). Feedback user 09:27 WIB "model
// rumputnya": bilah lebih rapat (9 -> 13) + variasi tinggi/lengkung
// supaya tidak kaku dan tidak terlihat seperti sisir.
function grassTexture(THREE) {
  const [c, ctx] = makeCanvas(64, 64);
  ctx.clearRect(0, 0, 64, 64);
  const greens = ['#4e8f3a', '#69a84f', '#3d7a2e', '#7fb85a', '#5da244'];
  for (let i = 0; i < 13; i += 1) {
    const x = 3 + i * 4.8;
    ctx.strokeStyle = greens[i % greens.length];
    ctx.lineWidth = 3 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(x, 64);
    // Lengkung acak kiri/kanan + tinggi bervariasi (bukan garis lurus).
    ctx.quadraticCurveTo(x + (i % 5 - 2) * 3, 34, x + (i % 7 - 3) * 5, 4 + (i % 5) * 6);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------------------------------------------------------------------
// Tinggi terrain — SATU fungsi dipakai mesh + runtime (getGroundHeight),
// jadi kaki player & objek selalu pas di tanah (tanpa sampling grid).
// fBm 2 oktaf (hemat) + radial falloff + clearing rata di tengah.
// ---------------------------------------------------------------------------
function makeHeightAt(noise) {
  const fbm = (x, z) =>
    noise(x * 0.045, z * 0.045) + 0.5 * noise(x * 0.095 + 13.7, z * 0.095 - 7.3);
  return function heightAt(x, z) {
    const r = Math.hypot(x, z);
    const d = r / ISLAND_RADIUS;
    const mask = 1 - smoothstep(0.8, 1.06, d); // 1 di darat, 0 di laut
    let h = 0.55 + fbm(x, z) * 1.7; // bukit lembut, rata-rata 0.55
    h = h * mask + (-1.4) * (1 - mask); // tenggelam di luar pulau
    if (d < 0.85) h = Math.max(h, 0.15); // daratan dalam tidak ada kolam
    const t = 1 - smoothstep(3, 8, r); // clearing rata di sekitar api
    return h * (1 - t) + 0.35 * t;
  };
}

// Gabung geometri statis (dipakai batang duduk — 4 log jadi 1 mesh).
function mergeGeoms(THREE, items) {
  const pos = [], nor = [], uv = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  for (const it of items) {
    const g = it.geo.index ? it.geo.toNonIndexed() : it.geo;
    const p = g.attributes.position, nn = g.attributes.normal, uu = g.attributes.uv;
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
    }
    if (g !== it.geo) g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (nor.length) out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (uv.length) out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out;
}

// ---------------------------------------------------------------------------
// createWorld(THREE, options) — bangun seluruh pulau.
// options: seed (1337), counts (palms/rocks/bushes/grass/driftwood/coconuts).
// ---------------------------------------------------------------------------
export function createWorld(THREE, options = {}) {
  const seed = options.seed ?? 1337;
  const rng = createRandom(seed);
  const noise = makeNoise(rng);
  const heightAt = makeHeightAt(noise);
  // Permukaan di (x,z) buat SFX langkah kaki — cermin pewarnaan terrain:
  // h < 0.5 = pasir (pantai + pasir basah), sisanya rumput/tanah.
  function getSurface(x, z) {
    return heightAt(x, z) < 0.5 ? 'sand' : 'grass';
  }
  // RAME (user 2026-12-01 11:15-11:17 WIB): pulau harus hidup + ramai.
  // Semua InstancedMesh (hemat draw call): rumput 80->220, bunga 20->60,
  // burung 6->12, kupu-kupu 8->20, kepiting 4->10, bintang laut 3->10,
  // semak 20->36, batu 18->28.
  const counts = {
    palms: 12, rocks: 28, bushes: 36, grass: 220, driftwood: 29, coconuts: 12,
    // driftwood 29 = 3 di Tumpukan Kayu Apung (area khusus, user 11:37 +
    // 11:40 WIB) + 16 ranting jatuh di bawah pohon kelapa (kayu bakar
    // berasal dari pohon, user 11:52 WIB: BANYAK + TERSEBAR) + 10 kayu
    // apung acak di pantai seperti sebelumnya. Total 29 titik/hari,
    // respawn tiap hari baru -> 87 kayu selama 3 hari (butuh ~6 buat api
    // + maks 8 buat pagar = 14). Tetap 1 InstancedMesh = 0 draw call baru.
    flowers: 60, birds: 12, butterflies: 20, crabs: 10, starfish: 10,
    ...(options.counts || {}),
  };

  const group = new THREE.Group();
  const colliders = []; // {x, z, r} — circle push-out (anti-stuck)
  const disposables = []; // geometri/tekstur buat dispose()

  const SAND = new THREE.Color(0xd9c08a);
  const WET_SAND = new THREE.Color(0xb3945e);
  const GRASS = new THREE.Color(0x69a84f);
  const GRASS_DRY = new THREE.Color(0xa8a05e);
  const ROCK_C = new THREE.Color(0x8d8178);

  // ---------- Terrain (96x96 segmen = 18.432 segitiga) ----------
  let terrainMesh;
  {
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, 96, 96);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = heightAt(x, z);
      pos.setY(i, h);
      // Kemiringan (beda hingga) buat pewarnaan batu di lereng curam.
      const slope = Math.abs(heightAt(x + 0.7, z) - h) + Math.abs(heightAt(x, z + 0.7) - h);
      if (h < 0.18) c.copy(WET_SAND);
      else if (h < 0.5) c.copy(SAND);
      else if (h > 2.1 || slope > 0.55) c.copy(ROCK_C);
      else c.copy(GRASS).lerp(GRASS_DRY, clamp((h - 1.2) / 1.2, 0, 1) * 0.6);
      // Variasi halus per vertex (noise) supaya tidak flat.
      const v = 0.92 + noise(x * 0.35, z * 0.35) * 0.08;
      colors[i * 3] = c.r * v; colors[i * 3 + 1] = c.g * v; colors[i * 3 + 2] = c.b * v;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      map: speckleTexture(THREE, rng), vertexColors: true, roughness: 1, metalness: 0,
    });
    terrainMesh = new THREE.Mesh(geo, mat);
    terrainMesh.receiveShadow = true;
    group.add(terrainMesh);
    disposables.push(geo, mat);
  }

  // ---------- Laut animasi (40x40 segmen = 3.200 segitiga) ----------
  let oceanGeo, oceanBase;
  {
    oceanGeo = new THREE.PlaneGeometry(220, 220, 40, 40);
    oceanGeo.rotateX(-Math.PI / 2);
    oceanBase = oceanGeo.attributes.position.array.slice();
    const mat = new THREE.MeshStandardMaterial({
      color: 0x2e7d9e, transparent: true, opacity: 0.9,
      roughness: 0.18, metalness: 0.05,
    });
    const ocean = new THREE.Mesh(oceanGeo, mat);
    ocean.position.y = WATER_LEVEL;
    ocean.receiveShadow = true;
    group.add(ocean);
    disposables.push(oceanGeo, mat);
  }
  // Cincin buih di garis pantai (denyut halus).
  let foamMat;
  {
    const geo = new THREE.RingGeometry(47, 52.5, 48);
    geo.rotateX(-Math.PI / 2);
    foamMat = new THREE.MeshBasicMaterial({
      color: 0xeaf6ff, transparent: true, opacity: 0.22, side: THREE.DoubleSide,
    });
    const foam = new THREE.Mesh(geo, foamMat);
    foam.position.y = 0.06;
    group.add(foam);
    disposables.push(geo, foamMat);
  }

  // ---------- Palem (12) — PERSIS KODE USER (gubuk-user.html) -------------
  // KOREKSI user 2026-12-01 13:44 WIB: palem bawaan (strip tipis menjuntai)
  // DIGANTI TOTAL jadi pohon dari kode user — batang tersegmen + pelepah
  // bidang bertekstur kanvas hijau segar. Builder SAMA PERSIS dengan
  // pohon-kelapa.js (28 palem) — di game tidak ada lagi dua bentuk pohon
  // kelapa. Posisi + collider sama seperti palem lama.
  // v5 (2026-12-01 14:24 WIB): 12 palem x 8 pelepah hijau segar SAJA —
  // pelepah kering + pelepah muda dalam + kelapa mahkota DIHAPUS (kode user
  // spawnPalmTree tidak punya ketiganya). Kelapa makanan tetap dari tanah.
  const palmData = []; // {x, z, topY, scale, yaw, lean}
  const freshFrondData = []; // {palm, yaw, phase, scale}
  {
    const trunkBuilt = buildUserTrunkGeometry(THREE, 0.14);
    const trunkGeo = trunkBuilt.geo;
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x5c3a21, roughness: 0.92, metalness: 0,
    });
    // Tekstur daun kanvas ala user (stream rand turunan, deterministik).
    // HANYA segar — kode user tidak punya pelepah kering / kelapa mahkota.
    const leafRng = createRandom((seed ^ 0x51ab) >>> 0);
    const leafTexFresh = createPalmLeafTexture(THREE, false, leafRng);
    const freshMat = new THREE.MeshStandardMaterial({
      map: leafTexFresh, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.78, metalness: 0,
    });
    const frondGeo = buildUserFrondGeometry(THREE);

    const trunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, counts.palms);
    const freshMesh = new THREE.InstancedMesh(frondGeo, freshMat, counts.palms * 8);
    trunkMesh.castShadow = true; freshMesh.castShadow = true;
    trunkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    freshMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const sv = new THREE.Vector3();
    const pv = new THREE.Vector3();
    let freshIdx = 0;
    for (let i = 0; i < counts.palms; i += 1) {
      // Posisi: r 10-46, jaga jarak antar palem + JAUH dari clearing (r<8).
      let x = 0, z = 0, ok = false, tries = 0;
      while (!ok && tries < 60) {
        tries += 1;
        const a = rng() * TAU;
        const r = 10 + rng() * 36;
        x = Math.cos(a) * r; z = Math.sin(a) * r;
        ok = r >= 10 && palmData.every((p) => Math.hypot(p.x - x, p.z - z) > 5.5);
      }
      const gy = heightAt(x, z);
      const s = 0.85 + rng() * 0.4;
      const yaw = rng() * TAU;
      const seedOff = rng() * TAU;
      const lean = trunkBuilt.topX * s;
      const topY = gy + trunkBuilt.topY * s;
      palmData.push({ x, z, topY, scale: s, yaw, lean });
      // Batang tersegmen (alas di tanah, miring sesuai lean).
      e.set(0, yaw, 0); q.setFromEuler(e);
      sv.set(s, s, s); pv.set(x, gy, z);
      m4.compose(pv, q, sv);
      trunkMesh.setMatrixAt(i, m4);
      // Mahkota: ujung batang tersegmen (lean +X lokal -> arah yaw).
      const topX = x + Math.cos(yaw) * lean;
      const topZ = z - Math.sin(yaw) * lean;
      // Pelepah PERSIS user: yaw saja, skala = skala pohon, tanpa pitch/roll.
      const placeFrond = (mesh, arr, idx, fyaw, scale) => {
        arr.push({ palm: i, yaw: fyaw, phase: rng() * TAU, scale });
        e.set(0, fyaw, 0); q.setFromEuler(e);
        sv.setScalar(scale);
        pv.set(topX, topY, topZ);
        m4.compose(pv, q, sv);
        mesh.setMatrixAt(idx, m4);
        return idx + 1;
      };
      // 8 pelepah luar, SEMUA hijau segar (persis spawnPalmTree user).
      for (let f = 0; f < 8; f += 1) {
        const fyaw = (f / 8) * TAU + seedOff;
        freshIdx = placeFrond(freshMesh, freshFrondData, freshIdx, fyaw, s);
      }
      // v5: jaga stream rng() tetap sama seperti v4 (buang 6 angka yang dulu
      // dipakai 4 pelepah muda + 2 kelapa mahkota) supaya posisi palem
      // berikutnya + semua objek sesudah palem TIDAK bergeser.
      for (let k = 0; k < 6; k += 1) rng();
      colliders.push({ x, z, r: 0.45 * s });
    }
    trunkMesh.count = counts.palms;
    freshMesh.count = freshIdx;
    group.add(trunkMesh, freshMesh);
    disposables.push(trunkGeo, trunkMat, frondGeo, freshMat, leafTexFresh);
    // Simpan buat update() (goyang pelepah).
    group.userData._frondMeshFresh = freshMesh;
    group.userData._frondDataFresh = freshFrondData;
    group.userData._palmData = palmData;
  }

  // ---------- Batu lumut (28) — kode user semak-tropis.js ----------------
  // Perintah user 2026-12-01 13:14 WIB: SEMUA batu bawaan diganti batu
  // lumut dari kode user (DodecahedronGeometry + tutup lumut), gedein
  // kalau kekecilan (dibangun di radius 1, skala 0.5-1.6 per posisi).
  // 2 InstancedMesh (stone + cap) = tetap 2 draw call. Posisi +
  // collider sama seperti batu lama (r 9-46, hindari palem 2.5).
  // Aset batu di-cache per THREE (shared) — jangan di-dispose di sini.
  {
    const rockAssets = getMossyRockAssets(THREE);
    const stoneIM = new THREE.InstancedMesh(rockAssets.stoneGeo, rockAssets.stoneMat, counts.rocks);
    const capIM = new THREE.InstancedMesh(rockAssets.capGeo, rockAssets.capMat, counts.rocks);
    stoneIM.castShadow = true; stoneIM.receiveShadow = true;
    capIM.castShadow = true; capIM.receiveShadow = true;
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const sv = new THREE.Vector3();
    const pv = new THREE.Vector3();
    for (let i = 0; i < counts.rocks; i += 1) {
      let x = 0, z = 0, ok = false, tries = 0;
      while (!ok && tries < 60) {
        tries += 1;
        const a = rng() * TAU;
        const r = 9 + rng() * 37;
        x = Math.cos(a) * r; z = Math.sin(a) * r;
        ok = r >= 9 && palmData.every((p) => Math.hypot(p.x - x, p.z - z) > 2.5);
      }
      const s = 0.5 + rng() * 1.1;
      const gy = heightAt(x, z);
      // Stone: proporsi kode user (scale 1.3/0.65/1.1, pusat y 0.32*s).
      e.set(rng() * 0.4, rng() * TAU, rng() * 0.4); q.setFromEuler(e);
      pv.set(x, gy + s * 0.32, z); sv.set(1.3 * s, 0.65 * s, 1.1 * s);
      m4.compose(pv, q, sv);
      stoneIM.setMatrixAt(i, m4);
      // Cap lumut: rotasi Y acak per batu (gugusan lumut organik tidak
      // simetris — tanpa rotasi semua 28 batu kelihatan identik).
      // Di atas stone (y 0.56*s), scale 1.2/0.35/1.0.
      e.set(0, rng() * TAU, 0); q.setFromEuler(e);
      pv.set(x, gy + s * 0.56, z); sv.set(1.2 * s, 0.35 * s, 1.0 * s);
      m4.compose(pv, q, sv);
      capIM.setMatrixAt(i, m4);
      colliders.push({ x, z, r: s * 0.9 });
    }
    group.add(stoneIM, capIM);
  }

  // ---------- Semak tropis (36) + rumput (60) — tanpa collision ---------
  // Perintah user 2026-12-01 13:13 WIB: SEMUA semak diganti pakai
  // createTropicalBush dari kode user, varian dirandom per semak.
  // Sebaran merata: deck dikocok — tepat 9 per varian (rimbun/beri/
  // pakis/bunga). Posisi + sebaran sama seperti semak lama (r 9-45).
  // updateBushes(time) dipanggil di update() buat goyang angin.
  const bushVariants = { rimbun: 0, beri: 0, pakis: 0, bunga: 0 };
  {
    const deck = [];
    for (const v of SEMAK_VARIANTS) for (let k = 0; k < 9; k += 1) deck.push(v);
    for (let i = deck.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    for (let i = 0; i < counts.bushes; i += 1) {
      const variant = deck[i % deck.length];
      const seed = 1 + Math.floor(rng() * 100000);
      const bush = createTropicalBush(THREE, variant, seed);
      const a = rng() * TAU;
      const r = 9 + rng() * 36;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const s = 0.8 + rng() * 0.7;
      bush.position.set(x, heightAt(x, z), z);
      bush.rotation.y = rng() * TAU;
      bush.scale.setScalar(s);
      group.add(bush);
      bushVariants[variant] += 1;
    }
  }
  {
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();

    // Rumput: rumpun kerucut ala KODE USER (perintah user 2026-12-01
    // 14:33 WIB: "rumput yg jarang-jarang ganti pake kode ku"). Dulu 3
    // bidang bersilang bertekstur kanvas (kelihatan jarang + kaku dari
    // samping). Sekarang 4 helai kerucut ConeGeometry(0.06, 0.35-0.6, 3)
    // per rumpun, persis gaya "Tropical Grass Tufts" di
    // dev-harness/gubuk-user.html, material 0x4d7c2b DoubleSide.
    // File user TIDAK diubah. Goyang angin ada di sistem utama
    // (rumput-tropis.js); 220 rumpun di sini statis (pinggir pantai).
    const grassBladeItems = [];
    for (let b = 0; b < 4; b += 1) {
      const bh = 0.35 + rng() * 0.25;
      const cone = new THREE.ConeGeometry(0.06, bh, 3, 1, true);
      const bm = new THREE.Matrix4();
      const bq = new THREE.Quaternion();
      const be = new THREE.Euler((rng() - 0.5) * 0.45, rng() * Math.PI, (rng() - 0.5) * 0.45);
      bq.setFromEuler(be);
      bm.compose(
        new THREE.Vector3((rng() - 0.5) * 0.14, 0.16, (rng() - 0.5) * 0.14),
        bq, new THREE.Vector3(1, 1, 1));
      grassBladeItems.push({ geo: cone, matrix: bm });
    }
    const grassGeo = mergeGeoms(THREE, grassBladeItems);
    grassBladeItems.forEach((it) => it.geo.dispose());
    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x4d7c2b, side: THREE.DoubleSide, roughness: 0.85,
    });
    const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, counts.grass);
    const grassCol = new THREE.Color();
    for (let i = 0; i < counts.grass; i += 1) {
      const a = rng() * TAU;
      const r = 6 + rng() * 40;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const s = 0.7 + rng() * 0.9;
      // Tilt acak kecil (±0.12 rad) supaya rumpun tidak tegak kaku.
      e.set((rng() - 0.5) * 0.24, rng() * TAU, (rng() - 0.5) * 0.24);
      q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x, heightAt(x, z), z), q, new THREE.Vector3(s, s, s));
      grassMesh.setMatrixAt(i, m4);
      // Variasi warna tipis per rumpun (tint dekat-putih supaya hasil
      // tetap hijau user 0x4d7c2b, instanceColor mengalikan material).
      grassCol.setHSL(0.25 + rng() * 0.03, 0.35 + rng() * 0.15, 0.82 + rng() * 0.18);
      grassMesh.setColorAt(i, grassCol);
    }
    if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
    group.add(grassMesh);
    disposables.push(grassGeo, grassMat);
  }

  // ---------- Kehidupan — "ramein dikit" (feedback user 09:26 WIB) -----
  // RAME (user 2026-12-01 11:15-11:17 WIB): bunga 60, burung 12,
  // kupu-kupu 20, kepiting 10, bintang laut 10 + BARU: ikan 14, kerang 18,
  // daun jatuh 28, awan 16. Semua InstancedMesh (hemat) + update per frame
  // murah (~152 compose matriks/frame). Tanpa collider — makhluk kecil
  // tidak menghalangi jalan, dan tidak mengganggu jalur kamera.
  const lifeData = { birds: [], butterflies: [], crabs: [], fish: [], leaves: [], clouds: [] };
  {
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const col = new THREE.Color();

    // Bunga: batang tipis + kepala warna-warni (instanceColor).
    const stemGeo = new THREE.CylinderGeometry(0.02, 0.03, 0.35, 5);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x3d7a2e, roughness: 0.9 });
    const stemMesh = new THREE.InstancedMesh(stemGeo, stemMat, counts.flowers);
    const headGeo = new THREE.IcosahedronGeometry(0.09, 0);
    const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    const headMesh = new THREE.InstancedMesh(headGeo, headMat, counts.flowers);
    const petalColors = [0xf5a8c8, 0xf5d76e, 0xffffff, 0xf5a05a, 0xc8a8f5];
    for (let i = 0; i < counts.flowers; i += 1) {
      const a = rng() * TAU;
      const r = 6 + rng() * 38;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const gy = heightAt(x, z);
      const s = 0.8 + rng() * 0.6;
      e.set((rng() - 0.5) * 0.2, rng() * TAU, (rng() - 0.5) * 0.2); q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x, gy + 0.17 * s, z), q, new THREE.Vector3(s, s, s));
      stemMesh.setMatrixAt(i, m4);
      m4.compose(new THREE.Vector3(x, gy + 0.36 * s, z), q, new THREE.Vector3(s, s, s));
      headMesh.setMatrixAt(i, m4);
      col.setHex(petalColors[i % petalColors.length]);
      headMesh.setColorAt(i, col);
    }
    if (headMesh.instanceColor) headMesh.instanceColor.needsUpdate = true;
    group.add(stemMesh, headMesh);
    disposables.push(stemGeo, stemMat, headGeo, headMat);

    // Burung: 2 sayap (InstancedMesh kiri + kanan), terbang melingkar
    // di atas pulau. Sayap = bidang yang ujung dalamnya di origin,
    // jadi flap = rotasi Z di origin. Per frame: posisi di lingkaran
    // + yaw ikut arah terbang + flap sin.
    const wingGeoL = new THREE.PlaneGeometry(0.55, 0.2);
    wingGeoL.translate(-0.275, 0, 0); // ujung dalam di origin
    const wingGeoR = new THREE.PlaneGeometry(0.55, 0.2);
    wingGeoR.translate(0.275, 0, 0);
    const wingMat = new THREE.MeshBasicMaterial({ color: 0x2a2a33, side: THREE.DoubleSide });
    const wingL = new THREE.InstancedMesh(wingGeoL, wingMat, counts.birds);
    const wingR = new THREE.InstancedMesh(wingGeoR, wingMat, counts.birds);
    wingL.frustumCulled = false; wingR.frustumCulled = false;
    for (let i = 0; i < counts.birds; i += 1) {
      lifeData.birds.push({
        cx: (rng() - 0.5) * 30, cz: (rng() - 0.5) * 30,
        r: 12 + rng() * 18, h: 11 + rng() * 9,
        omega: (0.08 + rng() * 0.08) * (rng() > 0.5 ? 1 : -1),
        phase: rng() * TAU, flapSpeed: 8 + rng() * 4,
      });
    }
    group.add(wingL, wingR);
    disposables.push(wingGeoL, wingGeoR, wingMat);
    group.userData._wingL = wingL;
    group.userData._wingR = wingR;

    // Kupu-kupu: sayap kecil warna-warni, beterbangan di sekitar bunga.
    const bWingGeoL = new THREE.PlaneGeometry(0.16, 0.13);
    bWingGeoL.translate(-0.08, 0, 0);
    const bWingGeoR = new THREE.PlaneGeometry(0.16, 0.13);
    bWingGeoR.translate(0.08, 0, 0);
    const bWingMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const bWingL = new THREE.InstancedMesh(bWingGeoL, bWingMat, counts.butterflies);
    const bWingR = new THREE.InstancedMesh(bWingGeoR, bWingMat, counts.butterflies);
    bWingL.frustumCulled = false; bWingR.frustumCulled = false;
    const bColors = [0xf5a05a, 0xffffff, 0xf5d76e, 0xc8a8f5];
    for (let i = 0; i < counts.butterflies; i += 1) {
      const a = rng() * TAU;
      const r = 7 + rng() * 30;
      const hx = Math.cos(a) * r, hz = Math.sin(a) * r;
      lifeData.butterflies.push({
        hx, hz, hy: heightAt(hx, hz) + 0.9 + rng() * 0.6,
        phase: rng() * TAU, speed: 0.5 + rng() * 0.5,
      });
      col.setHex(bColors[i % bColors.length]);
      bWingL.setColorAt(i, col);
      bWingR.setColorAt(i, col);
    }
    if (bWingL.instanceColor) bWingL.instanceColor.needsUpdate = true;
    if (bWingR.instanceColor) bWingR.instanceColor.needsUpdate = true;
    group.add(bWingL, bWingR);
    disposables.push(bWingGeoL, bWingGeoR, bWingMat);
    group.userData._bWingL = bWingL;
    group.userData._bWingR = bWingR;

    // Kepiting: badan pipih + 2 capit, merayap pelan di pantai (r 38-44).
    const crabBodyGeo = new THREE.SphereGeometry(0.16, 6, 4);
    crabBodyGeo.scale(1, 0.5, 0.8);
    const crabMat = new THREE.MeshStandardMaterial({ color: 0xd95f3b, roughness: 0.8 });
    const crabBody = new THREE.InstancedMesh(crabBodyGeo, crabMat, counts.crabs);
    crabBody.castShadow = true;
    const clawGeo = new THREE.SphereGeometry(0.06, 5, 4);
    const clawMesh = new THREE.InstancedMesh(clawGeo, crabMat, counts.crabs * 2);
    for (let i = 0; i < counts.crabs; i += 1) {
      const a = rng() * TAU;
      const r = 38 + rng() * 6;
      lifeData.crabs.push({
        a0: a, r, phase: rng() * TAU, speed: 0.1 + rng() * 0.08,
      });
    }
    group.add(crabBody, clawMesh);
    disposables.push(crabBodyGeo, clawGeo, crabMat);
    group.userData._crabBody = crabBody;
    group.userData._clawMesh = clawMesh;

    // Bintang laut: bentuk bintang 5 pipih di pantai (statis).
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i += 1) {
      const ang = (i / 10) * TAU - Math.PI / 2;
      const rr = i % 2 === 0 ? 0.22 : 0.09;
      const px = Math.cos(ang) * rr, py = Math.sin(ang) * rr;
      if (i === 0) starShape.moveTo(px, py); else starShape.lineTo(px, py);
    }
    starShape.closePath();
    const starGeo = new THREE.ShapeGeometry(starShape);
    starGeo.rotateX(-Math.PI / 2);
    const starMat = new THREE.MeshStandardMaterial({ color: 0xe8833a, roughness: 0.85, side: THREE.DoubleSide });
    const starMesh = new THREE.InstancedMesh(starGeo, starMat, counts.starfish);
    for (let i = 0; i < counts.starfish; i += 1) {
      const a = rng() * TAU;
      const r = 39 + rng() * 5;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      e.set(0, rng() * TAU, 0); q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x, heightAt(x, z) + 0.03, z), q, new THREE.Vector3(1, 1, 1));
      starMesh.setMatrixAt(i, m4);
    }
    group.add(starMesh);
    disposables.push(starGeo, starMat);

    // Ikan di air dangkal pantai (14): badan + ekor digabung 1 geometri,
    // berenang melingkar di cincin r 40-48, badan setengah timbul di
    // permukaan (laut opacity 0.9 — ikan di bawah air tidak kelihatan,
    // jadi ikan berenang DI permukaan). Tanpa collider.
    const FISH_COUNT = 14;
    const fishColors = [0xf5a623, 0xff7f50, 0x4fc3f7, 0xffd54f];
    {
      const bodyGeo = new THREE.SphereGeometry(0.22, 8, 6);
      bodyGeo.scale(0.55, 0.32, 1.6);
      const tailGeo = new THREE.ConeGeometry(0.16, 0.32, 4);
      tailGeo.rotateX(-Math.PI / 2); // ujung kerucut ke -Z (ekor di belakang)
      tailGeo.scale(0.35, 1, 1); // pipih horizontal -> sirip tegak
      const tailM = new THREE.Matrix4().makeTranslation(0, 0, -0.42);
      const fishGeo = mergeGeoms(THREE, [{ geo: bodyGeo }, { geo: tailGeo, matrix: tailM }]);
      const fishMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.1 });
      const fishMesh = new THREE.InstancedMesh(fishGeo, fishMat, FISH_COUNT);
      fishMesh.frustumCulled = false;
      for (let i = 0; i < FISH_COUNT; i += 1) {
        lifeData.fish.push({
          cx: (rng() - 0.5) * 20, cz: (rng() - 0.5) * 20,
          r: 40 + rng() * 8,
          omega: (0.25 + rng() * 0.25) * (rng() > 0.5 ? 1 : -1),
          phase: rng() * TAU, size: 0.8 + rng() * 0.6,
        });
        col.setHex(fishColors[i % fishColors.length]);
        fishMesh.setColorAt(i, col);
        // Matriks awal (update() menimpa tiap frame).
        e.set(0, 0, 0); q.setFromEuler(e);
        m4.compose(new THREE.Vector3(0, 0.04, 0), q, new THREE.Vector3(1, 1, 1));
        fishMesh.setMatrixAt(i, m4);
      }
      if (fishMesh.instanceColor) fishMesh.instanceColor.needsUpdate = true;
      group.add(fishMesh);
      disposables.push(fishGeo, fishMat);
      group.userData._fishMesh = fishMesh;
    }

    // Kerang di pantai (18): cangkang setengah bola warna-warni, statis
    // di cincin pasir r 38-46. Tanpa collider.
    const SHELL_COUNT = 18;
    const shellColors = [0xf5a8c8, 0xfff3e0, 0xc8a8f5, 0xffd9a0];
    {
      const shGeo = new THREE.SphereGeometry(0.13, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5);
      shGeo.scale(1, 0.65, 1);
      const shMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
      const shMesh = new THREE.InstancedMesh(shGeo, shMat, SHELL_COUNT);
      for (let i = 0; i < SHELL_COUNT; i += 1) {
        const a = rng() * TAU;
        const r = 38 + rng() * 8;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        e.set(0, rng() * TAU, 0); q.setFromEuler(e);
        const s = 0.8 + rng() * 0.7;
        m4.compose(new THREE.Vector3(x, heightAt(x, z) + 0.03, z), q, new THREE.Vector3(s, s, s));
        shMesh.setMatrixAt(i, m4);
        col.setHex(shellColors[i % shellColors.length]);
        shMesh.setColorAt(i, col);
      }
      if (shMesh.instanceColor) shMesh.instanceColor.needsUpdate = true;
      group.add(shMesh);
      disposables.push(shGeo, shMat);
    }

    // Daun jatuh (28): helai kecil melayang turun + bergoyang di atas
    // pulau, reset ke atas kalau sudah menyentuh tanah. Tanpa collider.
    const LEAF_COUNT = 28;
    const leafColors = [0x8bc34a, 0xffa726, 0x7cb342, 0xffcc80];
    {
      const leafGeo = new THREE.PlaneGeometry(0.16, 0.11);
      const leafMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
      const leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, LEAF_COUNT);
      leafMesh.frustumCulled = false;
      for (let i = 0; i < LEAF_COUNT; i += 1) {
        const a = rng() * TAU;
        const r = 5 + rng() * 35;
        lifeData.leaves.push({
          x: Math.cos(a) * r, z: Math.sin(a) * r,
          y: 2 + rng() * 7,
          fall: 0.25 + rng() * 0.35,
          sway: 0.6 + rng() * 0.9,
          phase: rng() * TAU,
          spin: (rng() - 0.5) * 4,
          s: 0.8 + rng() * 0.6,
        });
        col.setHex(leafColors[i % leafColors.length]);
        leafMesh.setColorAt(i, col);
        m4.compose(new THREE.Vector3(0, -50, 0), q.identity(), new THREE.Vector3(1, 1, 1));
        leafMesh.setMatrixAt(i, m4);
      }
      if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true;
      group.add(leafMesh);
      disposables.push(leafGeo, leafMat);
      group.userData._leafMesh = leafMesh;
    }

    // Awan bergerak (16): gumpalan pipih putih melayang pelan di langit,
    // wrap di tepi peta. Tanpa collider, tanpa bayangan.
    const CLOUD_COUNT = 16;
    {
      const cloudGeo = new THREE.SphereGeometry(1, 10, 8);
      const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
      const cloudMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, CLOUD_COUNT);
      cloudMesh.frustumCulled = false;
      for (let i = 0; i < CLOUD_COUNT; i += 1) {
        const c = {
          x: (rng() - 0.5) * 130, z: (rng() - 0.5) * 130,
          y: 18 + rng() * 9,
          speed: 0.5 + rng() * 0.7,
          sx: 3 + rng() * 3.5, sy: 0.9 + rng() * 0.7, sz: 2 + rng() * 2.5,
        };
        lifeData.clouds.push(c);
        e.set(0, 0, 0); q.setFromEuler(e);
        m4.compose(new THREE.Vector3(c.x, c.y, c.z), q, new THREE.Vector3(c.sx, c.sy, c.sz));
        cloudMesh.setMatrixAt(i, m4);
      }
      group.add(cloudMesh);
      disposables.push(cloudGeo, cloudMat);
      group.userData._cloudMesh = cloudMesh;
    }
  }

  // ---------- Kayu apung (10) + kelapa (12) — collectible, InstancedMesh --
  // Tumpukan Kayu Apung: area khusus ngumpulin kayu (user 2026-12-01
  // 11:37 WIB) — satu titik jelas di pantai timur api (10, 0), r=10 dari
  // api. Dicatat di sini supaya agen gubuk/setan tidak menaruh objek di
  // titik ini. PILE di scope fungsi supaya bisa diekspos di return.
  const PILE = { x: 10, z: 0 };
  const collectibles = []; // {id, kind, x, y, z, taken}
  const instByKind = {};
  {
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    // Kayu apung: silinder melengkung, tergeletak di tanah.
    const woodGeo = new THREE.CylinderGeometry(0.05, 0.09, 1.7, 6, 3);
    {
      const p = woodGeo.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < p.count; i += 1) {
        v.fromBufferAttribute(p, i);
        v.z += 0.16 * Math.sin((v.y / 1.7 + 0.5) * Math.PI); // lengkung
        p.setXYZ(i, v.x, v.y, v.z);
      }
      woodGeo.computeVertexNormals();
    }
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x9a7b52, roughness: 0.9 });
    // --- Tumpukan Kayu Apung: area khusus ngumpulin kayu (user 11:37 WIB) --
    // 3 batang kayu apung SELALU muncul di sekitar tumpukan ini (user
    // 11:40 WIB: tumpukan berisi 3 kayu apung yang bisa diambil).
    // --- Ranting jatuh di bawah pohon kelapa (user 11:52 WIB) ---
    // Kayu bakar berasal dari pohon: 16 ranting tersebar di bawah 12 palem
    // (round-robin + sudut/jarak acak), skala 0.85 (ranting, lebih kecil
    // dari batang apung). 10 sisanya tetap acak di pantai.
    const pileSlots = [
      { a: 0.50, r: 2.4 }, { a: 2.60, r: 2.1 }, { a: 4.60, r: 2.7 },
    ];
    const PALM_BRANCHES = 16;
    const woodMesh = new THREE.InstancedMesh(woodGeo, woodMat, counts.driftwood);
    woodMesh.castShadow = true;
    for (let i = 0; i < counts.driftwood; i += 1) {
      let x, z, yaw, scale = 1, id;
      if (i < pileSlots.length) {
        // Batang tumpukan: posisi tetap mengelilingi tumpukan, arah tangensial.
        const s = pileSlots[i];
        x = PILE.x + Math.cos(s.a) * s.r;
        z = PILE.z + Math.sin(s.a) * s.r;
        yaw = s.a + Math.PI / 2 + (rng() - 0.5) * 0.5;
        id = `wood-pile-${i}`;
      } else if (i < pileSlots.length + PALM_BRANCHES) {
        // Ranting di bawah pohon kelapa (tersebar, satu-dua per pohon).
        const p = palmData[(i - pileSlots.length) % palmData.length];
        const a = rng() * TAU;
        const r = 1.3 + rng() * 1.3;
        x = p.x + Math.cos(a) * r;
        z = p.z + Math.sin(a) * r;
        yaw = rng() * TAU;
        scale = 0.85;
        id = `wood-palm-${i - pileSlots.length}`;
      } else {
        const a = rng() * TAU;
        const r = 6 + rng() * 38;
        x = Math.cos(a) * r; z = Math.sin(a) * r;
        yaw = rng() * TAU;
        id = `wood-${i}`;
      }
      const gy = heightAt(x, z);
      e.set(Math.PI / 2 - 0.06, yaw, 0); q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x, gy + 0.09, z), q, new THREE.Vector3(scale, scale, scale));
      woodMesh.setMatrixAt(i, m4);
      collectibles.push({ id, kind: 'wood', x, y: gy + 0.09, z, s: scale, taken: false, mesh: woodMesh, index: i });
    }
    group.add(woodMesh);
    disposables.push(woodGeo, woodMat);
    instByKind.wood = woodMesh;

    // Visual tumpukan: 8 batang bertumpuk (piramida) + 2 bersandar +
    // petak pasir terang — digabung jadi 1 mesh kayu (1 draw call) +
    // 1 petak tanah. (Tanpa papan tanda, atas perintah user 2026-12-01:
    // tumpukan sudah kelihatan jelas.)
    {
      const gy = heightAt(PILE.x, PILE.z);
      const parts = [];
      const addLog = (lx, ly, lz, yaw, tilt = 0) => {
        const ee = new THREE.Euler(Math.PI / 2 - 0.06 - tilt, yaw, 0);
        const mm = new THREE.Matrix4().compose(
          new THREE.Vector3(PILE.x + lx, gy + ly, PILE.z + lz),
          new THREE.Quaternion().setFromEuler(ee),
          new THREE.Vector3(1, 1, 1),
        );
        parts.push({ geo: woodGeo, matrix: mm });
      };
      // Lapis bawah (3, sejajar X), lapis tengah (2, menyilang), puncak (1).
      addLog(0.10, 0.11, -0.55, 0.10); addLog(-0.05, 0.11, 0.05, -0.06); addLog(0.05, 0.11, 0.60, 0.04);
      addLog(-0.25, 0.29, 0.05, Math.PI / 2 + 0.12); addLog(0.30, 0.29, 0.0, Math.PI / 2 - 0.10);
      addLog(0.0, 0.46, 0.02, 0.08);
      // 2 batang bersandar: dari tanah ke puncak tumpukan (sumbu Y silinder
      // diarahkan sepanjang A->B, panjang disesuaikan |AB|/1.7).
      const addLeanLog = (ax, az, bx, by, bz) => {
        const A = new THREE.Vector3(PILE.x + ax, gy + 0.05, PILE.z + az);
        const B = new THREE.Vector3(PILE.x + bx, gy + by, PILE.z + bz);
        const dir = new THREE.Vector3().subVectors(B, A);
        const len = dir.length();
        dir.normalize();
        const qq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        const mid = new THREE.Vector3().addVectors(A, B).multiplyScalar(0.5);
        parts.push({ geo: woodGeo, matrix: new THREE.Matrix4().compose(mid, qq, new THREE.Vector3(1, len / 1.7, 1)) });
      };
      addLeanLog(-1.55, 0.55, -0.30, 0.55, 0.10);
      addLeanLog(1.55, -0.50, 0.30, 0.55, -0.05);
      const pileMesh = new THREE.Mesh(mergeGeoms(THREE, parts), woodMat);
      pileMesh.castShadow = true; pileMesh.receiveShadow = true;
      group.add(pileMesh);

      // Petak pasir terang BUNDAR mengikuti kontur tanah (r ~3.6) — penanda
      // area. (Bentuk bundar, bukan kotak, supaya tidak terlihat seperti
      // karpet diletakkan.)
      const patchGeo = new THREE.CircleGeometry(3.6, 40);
      patchGeo.rotateX(-Math.PI / 2);
      {
        const pp = patchGeo.attributes.position;
        for (let vi = 0; vi < pp.count; vi += 1) {
          const vx = PILE.x + pp.getX(vi), vz = PILE.z + pp.getZ(vi);
          pp.setY(vi, heightAt(vx, vz) + 0.03 - gy);
        }
        patchGeo.computeVertexNormals();
      }
      const patch = new THREE.Mesh(
        patchGeo,
        new THREE.MeshStandardMaterial({ color: 0xdfc288, roughness: 1 }),
      );
      patch.position.set(PILE.x, gy, PILE.z);
      patch.receiveShadow = true;
      group.add(patch);
      disposables.push(patchGeo);

      // Collider: tumpukan tidak bisa ditembus.
      colliders.push({ x: PILE.x, z: PILE.z, r: 1.4 });
    }
    // Kelapa busuk DIHAPUS (user 2026-12-01 14:44 WIB "apus aja kelapa
    // busuk mu") — kelapa sekarang dari pohon realistis: jatuh dari
    // mahkota (pohon-kelapa-realistis.js) lalu diambil tahan E.
    // Loop ini dipertahankan HANYA supaya stream rng() tetap sama persis
    // (3-4 call/iterasi, kondisi sama) — semua objek sesudahnya TIDAK
    // bergeser. counts.coconuts tetap 12 biar loop jalan 12x.
    for (let i = 0; i < counts.coconuts; i += 1) {
      if (i < palmData.length && rng() > 0.3) {
        rng(); rng(); rng();
      } else {
        rng(); rng();
      }
    }
  }

  // ---------- Batang duduk (4) di sekitar api — fitur DUDUK (user 09:07) --
  // Duduk = istirahat dekat api, pulihkan Energy (DESIGN §4 aturan 5).
  // Animasi duduk (pose + transisi lerp halus, tidak kaku) = urusan user
  // (karakter); world.js sediakan sitSpots: posisi + yaw menghadap api.
  // Batang rendah (0.45) + di r 2.3 — TIDAK menutup api dari kamera orbit.
  const sitSpots = [];
  {
    const logGeo = new THREE.CylinderGeometry(0.22, 0.22, 1.5, 10, 1);
    const logMat = new THREE.MeshStandardMaterial({ color: 0x8a6b44, roughness: 0.9 });
    const logGeos = [];
    const firePos = new THREE.Vector3(0, 0, 0);
    for (let i = 0; i < 4; i += 1) {
      const ang = (Math.PI / 4) + (i * Math.PI) / 2; // 45°, 135°, 225°, 315°
      const cx = Math.cos(ang) * 2.3, cz = Math.sin(ang) * 2.3;
      const gy = heightAt(cx, cz);
      // Sumbu log = tangen lingkaran (duduk menghadap api).
      const e = new THREE.Euler(0, -ang + Math.PI / 2, Math.PI / 2, 'YXZ');
      const m4 = new THREE.Matrix4().compose(
        new THREE.Vector3(cx, gy + 0.22, cz),
        new THREE.Quaternion().setFromEuler(e),
        new THREE.Vector3(1, 1, 1),
      );
      logGeos.push({ geo: logGeo, matrix: m4 });
      // Spot duduk: di atas log, geser 0.35 ke arah api, menghadap api.
      const dx = firePos.x - cx, dz = firePos.z - cz;
      const dl = Math.hypot(dx, dz);
      const sx = cx + (dx / dl) * 0.35, sz = cz + (dz / dl) * 0.35;
      const yaw = Math.atan2(-dx, -dz); // muka -Z ke arah api
      sitSpots.push({ x: sx, y: gy + 0.45, z: sz, yaw, logIndex: i });
      colliders.push({ x: cx, z: cz, r: 0.85 });
    }
    const logsMesh = new THREE.Mesh(mergeGeoms(THREE, logGeos), logMat);
    logsMesh.castShadow = true; logsMesh.receiveShadow = true;
    group.add(logsMesh);
    disposables.push(logGeo, logMat);
  }

  // ---------- Api unggun (campfire.js) — pusat pulau, di clearing rata -----
  const campfirePos = new THREE.Vector3(0, heightAt(0, 0), 0);
  const campfire = createCampfire(THREE, {
    random: rng,
    scale: 0.6,
    position: [campfirePos.x, campfirePos.y, campfirePos.z],
    fuelMax: FIRE.fuelMax,
    startFuel: FIRE.startFuel,
    burnSeconds: FIRE.burnSeconds,
    fuelPerWood: FIRE.fuelPerWood,
    stokeBoost: FIRE.stokeBoost,
    rainBurn: FIRE.rainBurn,
    windBurn: FIRE.windBurn,
    rainSuppress: FIRE.rainSuppress,
  });
  campfire.group.position.set(campfirePos.x, campfirePos.y, campfirePos.z);
  group.add(campfire.group);
  colliders.push({ x: 0, z: 0, r: 1.15 }); // cincin batu api

  // ---------- Spawn point: (0, 4.5) menghadap -Z ke api -------------------
  const spawnPoint = { x: 0, z: 4.5, yaw: 0 };

  // ---------- Collision: circle push-out + clamp pantai + guard d≈0 -------
  function collide(pos, radius) {
    let pushed = false;
    for (const o of colliders) {
      const dx = pos.x - o.x;
      const dz = pos.z - o.z;
      const d = Math.hypot(dx, dz);
      const minD = o.r + radius;
      if (d < minD) {
        if (d < 0.01) {
          pos.x = o.x + minD;
          pos.z = o.z;
        } else {
          pos.x = o.x + (dx / d) * minD;
          pos.z = o.z + (dz / d) * minD;
        }
        pushed = true;
      }
    }
    const dOut = Math.hypot(pos.x, pos.z);
    if (dOut > WALK_RADIUS) {
      pos.x *= WALK_RADIUS / dOut;
      pos.z *= WALK_RADIUS / dOut;
      pushed = true;
    }
    return pushed;
  }

  // ---------- Collectible: ambil / respawn (hari baru) --------------------
  const _zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
  function takeCollectible(id) {
    const c = collectibles.find((k) => k.id === id);
    if (!c || c.taken) return false;
    c.taken = true;
    if (c.mesh && c.index != null && c.index >= 0 && c.mesh.isInstancedMesh) {
      // Kolektibel instanced (kayu apung): sembunyikan instance-nya.
      c.mesh.setMatrixAt(c.index, _zeroM);
      c.mesh.instanceMatrix.needsUpdate = true;
    } else if (c.mesh) {
      // Mesh individu (kelapa jatuh / log pohon tumbang): sembunyikan mesh.
      c.mesh.visible = false;
    }
    if (c.oneShot) {
      // Sekali pakai (kelapa jatuh / log): hapus dari daftar supaya
      // respawn harian tidak menghidupkannya lagi (pohon yang menumbuhkan
      // kelapa baru, bukan respawn).
      const idx = collectibles.indexOf(c);
      if (idx >= 0) collectibles.splice(idx, 1);
    }
    return true;
  }
  function respawnCollectibles() {
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    for (const c of collectibles) {
      if (!c.taken) continue;
      c.taken = false;
      if (c.kind === 'wood') {
        e.set(Math.PI / 2 - 0.06, 0, 0); q.setFromEuler(e);
        const s = c.s || 1; // ranting palem 0.85, batang apung 1
        m4.compose(new THREE.Vector3(c.x, c.y, c.z), q, new THREE.Vector3(s, s, s));
      } else {
        q.identity();
        m4.compose(new THREE.Vector3(c.x, c.y, c.z), q, new THREE.Vector3(1, 1, 1));
      }
      c.mesh.setMatrixAt(c.index, m4);
      c.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  // ---------- Statistik (buat tes + laporan): segitiga & draw calls -------
  // InstancedMesh dihitung geometri x count (bukan 1x).
  function stats() {
    let triangles = 0, meshes = 0;
    group.traverse((o) => {
      if (!o.geometry) return;
      meshes += 1;
      const g = o.geometry;
      const per = g.index ? g.index.count / 3 : g.attributes.position.count / 3;
      triangles += per * (o.isInstancedMesh ? o.count : 1);
    });
    return { triangles: Math.round(triangles), drawCalls: meshes, colliders: colliders.length };
  }

  // ---------- update(dt, time, env): laut + pelepah + buih + api ---------
  const _m4 = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const _e = new THREE.Euler();
  const _sv = new THREE.Vector3();
  const _pv = new THREE.Vector3();
  function update(rawDt, time, env = {}) {
    const dt = Math.min(Math.max(rawDt, 0), 0.05);
    // Laut: 2 gelombang sinus (41x41 = 1681 vertex — murah).
    // Normal dihitung ulang per frame supaya specular ikut gelombang
    // (saran review Gemini — diverifikasi: 1681 vertex, murah).
    {
      const pos = oceanGeo.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        const bx = oceanBase[i * 3], bz = oceanBase[i * 3 + 2];
        pos.setY(i,
          0.08 * Math.sin(bx * 0.16 + time * 1.1)
          + 0.05 * Math.sin(bz * 0.21 - time * 0.9)
          + 0.03 * Math.sin((bx + bz) * 0.09 + time * 0.5));
      }
      pos.needsUpdate = true;
      oceanGeo.computeVertexNormals();
    }
    // Buih pantai berdenyut.
    foamMat.opacity = 0.18 + 0.08 * Math.sin(time * 0.7);
    // Pelepah bergoyang pelan (96 instance = 12 palem x 8 — compose per frame).
    {
      const pd = group.userData._palmData;
      const frondMesh = group.userData._frondMeshFresh;
      const fd = group.userData._frondDataFresh;
      for (let i = 0; i < fd.length; i += 1) {
        const f = fd[i];
        const p = pd[f.palm];
        const sway = Math.sin(time * 1.1 + f.phase) * 0.03
          + Math.sin(time * 2.3 + f.phase * 1.7) * 0.015;
        _e.set(0, f.yaw, 0); _q.setFromEuler(_e);
        const q2 = new THREE.Quaternion().setFromEuler(new THREE.Euler(sway, 0, 0));
        _q.multiply(q2);
        _sv.setScalar(f.scale);
        _pv.set(p.x + Math.cos(p.yaw) * p.lean, p.topY, p.z - Math.sin(p.yaw) * p.lean);
        _m4.compose(_pv, _q, _sv);
        frondMesh.setMatrixAt(i, _m4);
      }
      frondMesh.instanceMatrix.needsUpdate = true;
    }
    // Kehidupan: burung terbang melingkar + flap, kupu-kupu beterbangan
    // di sekitar bunga + flap cepat, kepiting merayap pelan di pantai,
    // ikan berenang di air dangkal, daun jatuh, awan melayang.
    // Murah: ~152 compose matriks/frame (12 burung x2 sayap + 20 kupu x2
    // sayap + 10 kepiting x3 bagian + 14 ikan + 28 daun + 16 awan).
    {
      const wingL = group.userData._wingL;
      const wingR = group.userData._wingR;
      for (let i = 0; i < lifeData.birds.length; i += 1) {
        const b = lifeData.birds[i];
        const a = b.phase + time * b.omega;
        const px = b.cx + Math.cos(a) * b.r;
        const pz = b.cz + Math.sin(a) * b.r;
        const py = b.h + Math.sin(time * 1.7 + b.phase) * 0.6;
        // Arah terbang = tangen lingkaran: v = (-sin a, cos a) * omega.
        const vx = -Math.sin(a) * Math.sign(b.omega);
        const vz = Math.cos(a) * Math.sign(b.omega);
        const yaw = Math.atan2(-vx, -vz);
        const flap = Math.sin(time * b.flapSpeed + b.phase) * 0.65;
        _e.set(0, yaw, 0); _q.setFromEuler(_e);
        const qFlapR = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, flap));
        const qFlapL = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -flap));
        _sv.setScalar(1);
        _pv.set(px, py, pz);
        const qR = _q.clone().multiply(qFlapR);
        _m4.compose(_pv, qR, _sv);
        wingR.setMatrixAt(i, _m4);
        const qL = _q.clone().multiply(qFlapL);
        _m4.compose(_pv, qL, _sv);
        wingL.setMatrixAt(i, _m4);
      }
      wingL.instanceMatrix.needsUpdate = true;
      wingR.instanceMatrix.needsUpdate = true;

      const bWingL = group.userData._bWingL;
      const bWingR = group.userData._bWingR;
      for (let i = 0; i < lifeData.butterflies.length; i += 1) {
        const b = lifeData.butterflies[i];
        const t = time * b.speed + b.phase;
        const px = b.hx + Math.sin(t * 0.7) * 1.5;
        const pz = b.hz + Math.cos(t * 0.5 + b.phase) * 1.5;
        const py = b.hy + Math.sin(t * 1.3) * 0.3;
        const yaw = Math.atan2(Math.cos(t * 0.7) * 0.7, Math.sin(t * 0.5 + b.phase) * 0.5);
        const flap = Math.sin(time * 18 + b.phase) * 0.9;
        _e.set(0, yaw, 0); _q.setFromEuler(_e);
        const qFlapR = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, flap));
        const qFlapL = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -flap));
        _sv.setScalar(1);
        _pv.set(px, py, pz);
        _m4.compose(_pv, _q.clone().multiply(qFlapR), _sv);
        bWingR.setMatrixAt(i, _m4);
        _m4.compose(_pv, _q.clone().multiply(qFlapL), _sv);
        bWingL.setMatrixAt(i, _m4);
      }
      bWingL.instanceMatrix.needsUpdate = true;
      bWingR.instanceMatrix.needsUpdate = true;

      const crabBody = group.userData._crabBody;
      const clawMesh = group.userData._clawMesh;
      for (let i = 0; i < lifeData.crabs.length; i += 1) {
        const c = lifeData.crabs[i];
        const a = c.a0 + Math.sin(time * c.speed + c.phase) * 0.12;
        const px = Math.cos(a) * c.r;
        const pz = Math.sin(a) * c.r;
        const py = heightAt(px, pz) + 0.08;
        // Kepiting jalan menyamping: hadap tangen pantai.
        const yaw = Math.atan2(-(-Math.sin(a)), -(Math.cos(a)));
        _e.set(0, yaw, 0); _q.setFromEuler(_e);
        _sv.setScalar(1);
        _pv.set(px, py, pz);
        _m4.compose(_pv, _q, _sv);
        crabBody.setMatrixAt(i, _m4);
        // 2 capit di depan kiri-kanan (offset lokal ±X, maju -Z).
        for (let s = 0; s < 2; s += 1) {
          const side = s === 0 ? -1 : 1;
          const ox = side * 0.18, oz = -0.14;
          const wx = px + Math.cos(yaw) * ox + Math.sin(yaw) * oz;
          const wz = pz - Math.sin(yaw) * ox + Math.cos(yaw) * oz;
          _pv.set(wx, py + 0.02, wz);
          _m4.compose(_pv, _q, _sv);
          clawMesh.setMatrixAt(i * 2 + s, _m4);
        }
      }
      crabBody.instanceMatrix.needsUpdate = true;
      clawMesh.instanceMatrix.needsUpdate = true;

      // Ikan: berenang melingkar di air dangkal, badan setengah timbul
      // + goyang ekor (rotasi yaw kecil).
      const fishMesh = group.userData._fishMesh;
      for (let i = 0; i < lifeData.fish.length; i += 1) {
        const f = lifeData.fish[i];
        const a = f.phase + time * f.omega;
        const px = f.cx + Math.cos(a) * f.r;
        const pz = f.cz + Math.sin(a) * f.r;
        const vx = -Math.sin(a) * Math.sign(f.omega);
        const vz = Math.cos(a) * Math.sign(f.omega);
        const yaw = Math.atan2(vx, vz);
        const wiggle = Math.sin(time * 6 + f.phase * 3) * 0.12;
        _e.set(0, yaw + wiggle, 0); _q.setFromEuler(_e);
        _sv.setScalar(f.size);
        _pv.set(px, 0.04, pz);
        _m4.compose(_pv, _q, _sv);
        fishMesh.setMatrixAt(i, _m4);
      }
      fishMesh.instanceMatrix.needsUpdate = true;

      // Daun jatuh: turun pelan + bergoyang + berputar; kalau menyentuh
      // tanah, reset ke atas di posisi baru (deterministik dari index
      // + waktu — tanpa Math.random supaya replay tetap deterministik).
      const leafMesh = group.userData._leafMesh;
      for (let i = 0; i < lifeData.leaves.length; i += 1) {
        const L = lifeData.leaves[i];
        L.y -= L.fall * dt;
        const gx = L.x + Math.sin(time * L.sway + L.phase) * 0.8;
        const gz = L.z + Math.cos(time * L.sway * 0.8 + L.phase) * 0.8;
        if (L.y < heightAt(gx, gz) + 0.15) {
          const a = L.phase + time * 0.13;
          const rr = 8 + (i % 5) * 6;
          L.x = Math.cos(a) * rr;
          L.z = Math.sin(a) * rr;
          L.y = 6 + (i % 4);
        }
        _e.set(Math.sin(time * 2 + L.phase) * 0.6, L.phase + time * L.spin, 0.4);
        _q.setFromEuler(_e);
        _sv.setScalar(L.s);
        _pv.set(gx, L.y, gz);
        _m4.compose(_pv, _q, _sv);
        leafMesh.setMatrixAt(i, _m4);
      }
      leafMesh.instanceMatrix.needsUpdate = true;

      // Awan: melayang pelan ke +X, wrap di tepi peta.
      const cloudMesh = group.userData._cloudMesh;
      for (let i = 0; i < lifeData.clouds.length; i += 1) {
        const c = lifeData.clouds[i];
        c.x += c.speed * dt;
        if (c.x > 75) c.x = -75;
        _e.set(0, 0, 0); _q.setFromEuler(_e);
        _sv.set(c.sx, c.sy, c.sz);
        _pv.set(c.x, c.y, c.z);
        _m4.compose(_pv, _q, _sv);
        cloudMesh.setMatrixAt(i, _m4);
      }
      cloudMesh.instanceMatrix.needsUpdate = true;
    }
    // Semak tropis: goyang angin (kode user semak-tropis.js).
    updateBushes(time);
    // Api unggun (delegasi ke campfire.js).
    campfire.update(dt, time, env);
  }

  function dispose() {
    campfire.dispose();
    group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          for (const key of ['map', 'emissiveMap', 'bumpMap', 'roughnessMap']) {
            if (m[key]) m[key].dispose();
          }
          m.dispose();
        }
      }
    });
  }

  return {
    group,
    campfire,
    campfirePos,
    spawnPoint,
    sitSpots,
    collectibles,
    colliders,
    woodPile: PILE, // posisi Tumpukan Kayu Apung (dipakai main.js: prune rumput)
    // Kehidupan (feedback user 09:26 "ramein dikit") + ukuran batang
    // palem (feedback 09:26 "kurg tebel") — buat tes + laporan.
    life: {
      birds: counts.birds, butterflies: counts.butterflies, crabs: counts.crabs,
      flowers: counts.flowers, starfish: counts.starfish,
      bushes: counts.bushes, bushVariants, rocks: counts.rocks, grass: counts.grass,
      fish: 14, shells: 18, leaves: 28, clouds: 16,
      trunkTop: 0.08, trunkBottom: 0.18,
    },
    getGroundHeight: heightAt,
    heightAt,
    getSurface,
    collide,
    takeCollectible,
    respawnCollectibles,
    update,
    dispose,
    stats,
    seed,
  };
}
