// Pulau Tasya — Penjaga Api Unggun 3D: modul api unggun realistis.
// Ditulis ulang dari nol sebagai modul ES game (ide/teknik dari demo
// "Api Unggun 3D Realistis" user via Gemini — campfire-gemini.html di root
// repo, BUKAN di game/, tidak ikut submit). Seeded RNG (deterministik),
// skala dunia game, mekanik bahan bakar + cuaca, hemat draw call
// (InstancedMesh bara & batu, THREE.Points partikel). Mandiri — gampang
// di-import ulang saat rebuild di sesi baru setelah kompetisi buka.
//
// SANITY CHECK (aturan user 07:33 WIB):
// 1. +Y UP, -Z FORWARD, +X RIGHT. Api simetris radial — tanpa "muka".
// 2. Ground Contact: abu (base -0.03), bara (base ~0), batu (base ~-0.05,
//    sedikit terbenam biar duduk), kayu teepee (ujung bawah ~0.01).
// 3. Kamera dipegang render.js: orbit-follow, belakang + atas player.
// 4. Anti-Stuck: tabrakan = circle push-out radial (world.js).
// 5. UI di index.html/harness: tengah kosong, kontrol bawah kiri+kanan.
//
// Standar (dikunci user 07:26–07:34 WIB): visual 100% prosedural
// (CanvasTexture, FogExp2, cahaya dinamis); audio 100% Web Audio API —
// modul ini TIDAK bikin audio sendiri, game (audio.js) membunyikan api
// lewat getIntensity(). Three.js r152 vendor lokal; tanpa OrbitControls
// (bukan bagian UMD core); PBR MeshStandardMaterial (map/bump/roughness);
// dt di-clamp max 0.05s di update().

const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// Tekstur prosedural (offscreen canvas). `rng` disuntik supaya deterministik.
// ---------------------------------------------------------------------------

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function srgb(tex) {
  // r152: tekstur warna harus ditandai sRGB supaya tidak gelap; kalau API
  // tidak ada (Three lama), biarkan default.
  if (tex && 'colorSpace' in tex && typeof THREE_SRGB !== 'undefined') tex.colorSpace = THREE_SRGB;
  return tex;
}
// Nilai diisi saat modul dipakai (THREE diteruskan sebagai argumen).
let THREE_SRGB = undefined;

function radialSprite(rng, size, stops, blobs) {
  const [c, ctx] = makeCanvas(size, size);
  ctx.clearRect(0, 0, size, size);
  const base = ctx.createRadialGradient(
    size * 0.5, size * 0.56, size * 0.04,
    size * 0.5, size * 0.5, size * 0.48,
  );
  for (const [at, col] of stops) base.addColorStop(at, col);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (const [ox, oy, r, a] of blobs) {
    const g = ctx.createRadialGradient(ox, oy, 1, ox, oy, r);
    g.addColorStop(0, `rgba(255,250,230,${a})`);
    g.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  return c;
}

function flameTexture(THREE, rng) {
  const blobs = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU;
    blobs.push([64 + Math.cos(a) * 10, 61 + Math.sin(a) * 12, 44, 0.25]);
  }
  const tex = new THREE.CanvasTexture(radialSprite(rng, 128, [
    [0.0, 'rgba(255,255,255,1.0)'],
    [0.22, 'rgba(255,240,200,0.85)'],
    [0.52, 'rgba(255,180,90,0.42)'],
    [0.78, 'rgba(255,90,20,0.14)'],
    [1.0, 'rgba(0,0,0,0)'],
  ], blobs));
  return srgb(tex);
}

function smokeTexture(THREE, rng) {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  const blobs = [
    [0.5, 0.5, 0.45, 0.45], [0.38, 0.44, 0.3, 0.3],
    [0.63, 0.48, 0.28, 0.28], [0.48, 0.62, 0.32, 0.25],
  ];
  for (const [x, y, r, a] of blobs) {
    const g = ctx.createRadialGradient(64 * x, 64 * y, 5, 64 * x, 64 * y, 128 * r);
    g.addColorStop(0, `rgba(215,210,205,${a})`);
    g.addColorStop(0.55, `rgba(140,135,130,${a * 0.45})`);
    g.addColorStop(1, 'rgba(80,80,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(c);
}

function sparkTexture(THREE) {
  const tex = new THREE.CanvasTexture(radialSprite(null, 64, [
    [0.0, 'rgba(255,255,255,1.0)'],
    [0.25, 'rgba(255,220,120,0.9)'],
    [0.6, 'rgba(255,100,15,0.35)'],
    [1.0, 'rgba(0,0,0,0)'],
  ], []));
  return srgb(tex);
}

// Kayu hangus: albedo + emissive (retakan bara) + bump + roughness.
function charredWoodTextures(THREE, rng) {
  const W = 256;
  const H = 512;
  const [dC, d] = makeCanvas(W, H);
  const [eC, e] = makeCanvas(W, H);
  const [bC, b] = makeCanvas(W, H);
  const [rC, r] = makeCanvas(W, H);
  d.fillStyle = '#2d1e15'; d.fillRect(0, 0, W, H);
  e.fillStyle = '#000000'; e.fillRect(0, 0, W, H);
  b.fillStyle = '#808080'; b.fillRect(0, 0, W, H);
  r.fillStyle = '#e8e8e8'; r.fillRect(0, 0, W, H); // kayu kasar = roughness tinggi

  for (let i = 0; i < 220; i += 1) {
    const x = rng() * W;
    const y = rng() * H;
    const w = 1.5 + rng() * 5;
    const h = 30 + rng() * 140;
    const shade = Math.floor(22 + rng() * 35);
    d.fillStyle = `rgb(${shade + 14},${shade + 5},${shade - 4})`;
    d.fillRect(x, y, w, h);
    const bv = Math.floor(60 + rng() * 150);
    b.fillStyle = `rgb(${bv},${bv},${bv})`;
    b.fillRect(x, y, w, h);
    r.fillStyle = `rgb(${200 + Math.floor(rng() * 55)},${200 + Math.floor(rng() * 55)},${200 + Math.floor(rng() * 55)})`;
    r.fillRect(x, y, w, h);
  }

  // Ujung terbakar: gradasi arang + retakan bara menyala.
  const char = d.createLinearGradient(0, H * 0.42, 0, H);
  char.addColorStop(0, 'rgba(15,12,10,0)');
  char.addColorStop(0.45, 'rgba(16,13,12,0.85)');
  char.addColorStop(0.85, 'rgba(10,8,8,0.98)');
  char.addColorStop(1, 'rgba(28,12,6,1)');
  d.fillStyle = char;
  d.fillRect(0, 0, W, H);
  for (let i = 0; i < 95; i += 1) {
    const x = rng() * W;
    const y = H * (0.58 + rng() * 0.42);
    const heat = (y - H * 0.58) / (H * 0.42);
    const cw = 1 + rng() * 2.6;
    const ch = 6 + rng() * 26 * heat;
    const g = Math.floor(45 + heat * 140 * rng());
    e.fillStyle = `rgba(255,${g},${Math.floor(heat * 25)},${0.35 + heat * 0.65})`;
    e.fillRect(x, y, cw, ch);
    r.fillStyle = 'rgba(255,255,255,0.9)'; // retakan = sangat kasar
    r.fillRect(x, y, cw, ch);
  }
  const tip = e.createLinearGradient(0, H * 0.84, 0, H);
  tip.addColorStop(0, 'rgba(255,60,0,0)');
  tip.addColorStop(0.7, 'rgba(255,85,10,0.55)');
  tip.addColorStop(1, 'rgba(255,165,40,0.95)');
  e.fillStyle = tip;
  e.fillRect(0, H * 0.84, W, H * 0.16);

  const map = srgb(new THREE.CanvasTexture(dC));
  const emissiveMap = srgb(new THREE.CanvasTexture(eC));
  const bumpMap = new THREE.CanvasTexture(bC);
  const roughnessMap = new THREE.CanvasTexture(rC);
  for (const t of [map, emissiveMap, bumpMap, roughnessMap]) t.wrapS = THREE.RepeatWrapping;
  return { map, emissiveMap, bumpMap, roughnessMap };
}

// Batu alam: albedo + bump + roughness (bintik + jelaga).
function stoneTextures(THREE, rng) {
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);
  const [bC, b] = makeCanvas(S, S);
  const [rC, r] = makeCanvas(S, S);
  ctx.fillStyle = '#3b3c40'; ctx.fillRect(0, 0, S, S);
  b.fillStyle = '#808080'; b.fillRect(0, 0, S, S);
  r.fillStyle = '#d8d8d8'; r.fillRect(0, 0, S, S);
  for (let i = 0; i < 1800; i += 1) {
    const x = rng() * S;
    const y = rng() * S;
    const rad = 1 + rng() * 4;
    const v = Math.floor(35 + rng() * 55);
    ctx.fillStyle = `rgba(${v},${v + 1},${v + 4},0.45)`;
    ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
    const bv = Math.floor(70 + rng() * 120);
    b.fillStyle = `rgba(${bv},${bv},${bv},0.5)`;
    b.beginPath(); b.arc(x, y, rad, 0, TAU); b.fill();
  }
  const soot = ctx.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, S / 2);
  soot.addColorStop(0, 'rgba(15,13,12,0.35)');
  soot.addColorStop(1, 'rgba(30,30,34,0)');
  ctx.fillStyle = soot;
  ctx.fillRect(0, 0, S, S);
  const map = srgb(new THREE.CanvasTexture(c));
  const bumpMap = new THREE.CanvasTexture(bC);
  const roughnessMap = new THREE.CanvasTexture(rC);
  for (const t of [map, bumpMap, roughnessMap]) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
  return { map, bumpMap, roughnessMap };
}

// ---------------------------------------------------------------------------
// Partikel (kelas ParticleSystem mini): satu THREE.Points per sistem.
// Warna per partikel di-update tiap frame — api mendingin saat naik
// (putih-kuning -> oranye -> merah gelap), asap menggelap saat membumbung.
// ---------------------------------------------------------------------------

class ParticleCloud {
  constructor(THREE, { count, texture, blending, opacity = 0.9, size = 1.0, random = Math.random }) {
    this.THREE = THREE;
    this.count = count;
    const geo = new THREE.BufferGeometry();
    this.positions = new Float32Array(count * 3);
    this.colors = new Float32Array(count * 3);
    this.parts = [];
    for (let i = 0; i < count; i += 1) {
      this.parts.push({
        life: random(),
        speed: 0.5 + random() * 0.9,
        sway: (random() - 0.5) * 0.6,
        size: 0.5 + random() * 1.1,
        seed: random() * TAU,
      });
    }
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    const mat = new THREE.PointsMaterial({
      size, map: texture, transparent: true, depthWrite: false,
      blending, opacity, sizeAttenuation: true, vertexColors: true,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.random = random;
  }

  // kind: 'flame' | 'smoke' | 'spark'. `intensity` 0..~1.5 dari bahan bakar.
  update(dt, time, kind, wind, intensity) {
    const { positions, colors, parts } = this;
    for (let i = 0; i < this.count; i += 1) {
      const p = parts[i];
      p.life += dt * p.speed * (kind === 'flame' ? 0.85 : 0.55) * (0.7 + intensity * 0.4);
      if (p.life >= 1) {
        p.life = 0;
        p.seed = this.random() * TAU;
        p.sway = (this.random() - 0.5) * 0.6;
      }
      const l = p.life;
      let x; let y; let z; let cr; let cg; let cb;
      if (kind === 'flame') {
        const spread = 0.16 + l * 0.55;
        x = Math.sin(p.seed + time * 2.2 + l * 5) * spread * 0.5 + wind * l * 1.1;
        y = 0.15 + l * 1.5 * intensity;
        z = Math.cos(p.seed * 1.3 + time * 1.8 + l * 4) * spread * 0.5;
        // Mendingin saat naik: putih -> kuning -> oranye -> merah gelap.
        const t = l;
        cr = 1.0;
        cg = 0.95 - t * 0.75;
        cb = 0.85 - t * 0.8;
      } else if (kind === 'smoke') {
        x = Math.sin(p.seed + time * 0.7) * (0.3 + l * 0.9) + wind * l * 2.2;
        y = 0.5 + l * 4.2;
        z = Math.cos(p.seed + time * 0.6) * (0.3 + l * 0.9);
        const g = 0.55 - l * 0.35; // menggelap saat membumbung
        cr = g; cg = g; cb = g;
      } else {
        x = Math.sin(p.seed * 2 + time * 3) * 0.3 + wind * l * 1.6;
        y = 0.2 + l * 3.4 * (0.8 + intensity * 0.3);
        z = Math.cos(p.seed + time * 2.4) * 0.3;
        cr = 1.0;
        cg = 0.55 - l * 0.4;
        cb = 0.1;
      }
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      colors[i * 3] = Math.max(0, cr);
      colors[i * 3 + 1] = Math.max(0, cg);
      colors[i * 3 + 2] = Math.max(0, cb);
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------
// Bangun tungku: gundukan abu, bara (InstancedMesh), cincin batu
// (InstancedMesh), kayu teepee (lean ke tengah — diperbaiki dari demo:
// demo lama pakai rotation.set + rotation.y acak sehingga condongnya acak).
// ---------------------------------------------------------------------------

function sculptLogGeometry(THREE, rng, length, rBottom, rTop, bend, seed) {
  const geo = new THREE.CylinderGeometry(rTop, rBottom, length, 14, 16, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const t = (v.y + length * 0.5) / length;
    const angle = Math.atan2(v.z, v.x);
    const wave = Math.sin(angle * 6 + t * 4 + seed) * 0.008
      + Math.cos(angle * 11 - t * 7 + seed * 2) * 0.004;
    const shrink = t < 0.25 ? (0.25 - t) * 0.18 : 0; // ujung terbakar mengecil
    const s = Math.max(0.55, 1 + wave - shrink);
    v.x *= s;
    v.z *= s;
    v.x += Math.sin(t * Math.PI) * bend;
    v.z += Math.cos(t * Math.PI * 0.8 + seed) * (bend * 0.5);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildPit(THREE, rng) {
  const group = new THREE.Group();
  const disposables = [];

  // 1. Gundukan abu & arang.
  const ash = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 1.18, 0.14, 28),
    new THREE.MeshStandardMaterial({ color: 0x161414, roughness: 0.98, metalness: 0.02 }),
  );
  ash.position.y = 0.04;
  ash.receiveShadow = true;
  group.add(ash);

  // 2. Bara — InstancedMesh (1 draw call), warna per instance bervariasi.
  const coalGeo = new THREE.DodecahedronGeometry(1, 1);
  {
    const pos = coalGeo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += 1) {
      v.fromBufferAttribute(pos, i);
      v.multiplyScalar(0.8 + rng() * 0.4);
      v.y *= 0.65;
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    coalGeo.computeVertexNormals();
  }
  const coalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.9, metalness: 0,
    emissive: new THREE.Color(0xff4400), emissiveIntensity: 1.2,
  });
  const COAL_COUNT = 46;
  const coals = new THREE.InstancedMesh(coalGeo, coalMat, COAL_COUNT);
  const dummy = new THREE.Object3D();
  const coalColor = new THREE.Color();
  const coalHeat = [];
  for (let i = 0; i < COAL_COUNT; i += 1) {
    const r = Math.pow(rng(), 0.65) * 0.72;
    const theta = rng() * TAU;
    const size = 0.055 + rng() * 0.075;
    dummy.position.set(
      Math.cos(theta) * r,
      0.07 + (1 - r) * 0.08 + rng() * 0.03,
      Math.sin(theta) * r,
    );
    dummy.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
    dummy.scale.setScalar(size);
    dummy.updateMatrix();
    coals.setMatrixAt(i, dummy.matrix);
    const heat = 1 - r / 0.78; // bara tengah lebih panas
    coalHeat.push(heat);
    coalColor.setHSL(0.03 + heat * 0.045, 0.9, 0.22 + heat * 0.3);
    coals.setColorAt(i, coalColor);
  }
  coals.instanceMatrix.needsUpdate = true;
  if (coals.instanceColor) coals.instanceColor.needsUpdate = true;
  group.add(coals);

  // 3. Cincin batu — InstancedMesh, satu geometri organik dipakai ulang.
  const stoneTex = stoneTextures(THREE, rng);
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex.map, bumpMap: stoneTex.bumpMap, bumpScale: 0.03,
    roughnessMap: stoneTex.roughnessMap, color: 0x9a9ca2,
    roughness: 0.88, metalness: 0.06,
  });
  const stoneGeo = new THREE.IcosahedronGeometry(1, 2);
  {
    const pos = stoneGeo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += 1) {
      v.fromBufferAttribute(pos, i);
      const n = Math.sin(v.x * 4.3 + 1.7) * 0.14
        + Math.cos(v.y * 5.1 + 2.9) * 0.12
        + Math.sin(v.z * 4.7 - 1.7) * 0.14;
      v.multiplyScalar(1 + n);
      v.y *= 0.68;
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    stoneGeo.computeVertexNormals();
  }
  const STONE_COUNT = 17;
  const stones = new THREE.InstancedMesh(stoneGeo, stoneMat, STONE_COUNT);
  for (let i = 0; i < STONE_COUNT; i += 1) {
    const angle = (i / STONE_COUNT) * TAU + (rng() * 0.35 - 0.175);
    const stoneR = 0.22 + rng() * 0.1;
    const rr = 1.28 + (rng() * 0.12 - 0.06);
    // y = 0.6 * stoneR: alas batu sedikit terbenam (~-0.05) supaya duduk
    // di tanah, tidak melayang (sanity: ground contact).
    dummy.position.set(Math.cos(angle) * rr, stoneR * 0.6, Math.sin(angle) * rr);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.setScalar(stoneR);
    dummy.updateMatrix();
    stones.setMatrixAt(i, dummy.matrix);
    coalColor.setHSL(0.6, 0.04, 0.42 + rng() * 0.12);
    stones.setColorAt(i, coalColor);
  }
  stones.instanceMatrix.needsUpdate = true;
  if (stones.instanceColor) stones.instanceColor.needsUpdate = true;
  stones.castShadow = true;
  stones.receiveShadow = true;
  group.add(stones);

  // 4. Kayu teepee — lean ke tengah dengan quaternion (BUKAN rotation.set
  //    + rotation.y acak seperti demo lama: itu membuat arah condong acak).
  const woodTex = charredWoodTextures(THREE, rng);
  const logMat = new THREE.MeshStandardMaterial({
    map: woodTex.map, emissiveMap: woodTex.emissiveMap,
    emissive: new THREE.Color(0xff5a00), emissiveIntensity: 0.55,
    bumpMap: woodTex.bumpMap, bumpScale: 0.02,
    roughnessMap: woodTex.roughnessMap, roughness: 0.92, metalness: 0,
  });
  const LOG_COUNT = 6;
  const logs = [];
  for (let i = 0; i < LOG_COUNT; i += 1) {
    const angle = (i / LOG_COUNT) * TAU + (rng() * 0.3 - 0.15);
    const len = 1.5 + rng() * 0.35;
    const geo = sculptLogGeometry(THREE, rng, len, 0.085, 0.06, 0.05, i * 2.4);
    disposables.push(geo);
    const log = new THREE.Mesh(geo, logMat);
    const tilt = 0.62 + rng() * 0.12;
    const dir = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    log.position.set(dir.x * 0.34, 0.62, dir.z * 0.34);
    // Putar mengelilingi sumbu tangensial supaya ujung atas condong ke tengah.
    const axis = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle));
    log.quaternion.setFromAxisAngle(axis, tilt);
    log.castShadow = true;
    log.receiveShadow = true;
    logs.push(log);
    group.add(log);
  }

  return { group, coals, coalMat, coalHeat, logs, logMat, woodTex };
}

// ---------------------------------------------------------------------------
// Pabrik api unggun utama.
// ---------------------------------------------------------------------------

export function createCampfire(THREE, options = {}) {
  if (typeof THREE !== 'undefined' && THREE.SRGBColorSpace) THREE_SRGB = THREE.SRGBColorSpace;
  const rng = options.random || Math.random;
  const {
    scale = 0.6, // skala demo standalone -> dunia game (karakter r=0.6)
    position = [0, 0, 0],
    fuelMax = 100,
    startFuel = 60,
    burnSeconds = 240, // 1 tangki penuh = 4 menit saat tenang
    fuelPerWood = 25,
    stokeBoost = 0.55,
    rainBurn = 2.4, // hujan mempercepat padam
    windBurn = 0.3, // angin mengipasi -> lebih cepat habis
    rainSuppress = 0.45, // hujan menekan tinggi api
    onStoke = null,
    onOut = null,
    onRelight = null,
    onFan = null,
  } = options;

  const group = new THREE.Group();
  group.position.set(position[0], position[1], position[2]);
  group.scale.setScalar(scale);

  const pit = buildPit(THREE, rng);
  group.add(pit.group);

  // Cahaya api (berkedip) + cahaya bara + cahaya bara hangat ke-3
  // (blueprint: 3 PointLights hangat dari api unggun).
  const fireLight = new THREE.PointLight(0xff7a1a, 2.6, 12, 2);
  fireLight.position.set(0, 1.15, 0);
  fireLight.castShadow = true;
  fireLight.shadow.mapSize.set(1024, 1024);
  group.add(fireLight);
  const coalLight = new THREE.PointLight(0xff4400, 0.9, 4, 2);
  coalLight.position.set(0, 0.35, 0);
  group.add(coalLight);
  const emberLight = new THREE.PointLight(0xff8c2a, 0.5, 6, 2);
  emberLight.position.set(0.4, 0.8, 0.3);
  group.add(emberLight);

  // Partikel: api / asap / percikan.
  const flame = new ParticleCloud(THREE, {
    count: 90, texture: flameTexture(THREE, rng),
    blending: THREE.AdditiveBlending, opacity: 0.9, size: 1.0, random: rng,
  });
  const smoke = new ParticleCloud(THREE, {
    count: 40, texture: smokeTexture(THREE, rng),
    blending: THREE.NormalBlending, opacity: 0.38, size: 1.35, random: rng,
  });
  const sparks = new ParticleCloud(THREE, {
    count: 36, texture: sparkTexture(THREE),
    blending: THREE.AdditiveBlending, opacity: 0.9, size: 0.55, random: rng,
  });
  group.add(flame.points);
  group.add(smoke.points);
  group.add(sparks.points);

  // Kunang-kunang malam di sekitar tungku.
  const FF_COUNT = 26;
  const ffGeo = new THREE.BufferGeometry();
  const ffPos = new Float32Array(FF_COUNT * 3);
  const fireflies = [];
  for (let i = 0; i < FF_COUNT; i += 1) {
    const a = rng() * TAU;
    const r = 3 + rng() * 7;
    const base = new THREE.Vector3(Math.cos(a) * r, 0.6 + rng() * 2.4, Math.sin(a) * r);
    ffPos[i * 3] = base.x;
    ffPos[i * 3 + 1] = base.y;
    ffPos[i * 3 + 2] = base.z;
    fireflies.push({ base, phase: rng() * TAU, speed: 0.4 + rng() * 0.8 });
  }
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({
    size: 0.09, map: sparkTexture(THREE), color: 0xaaff66,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85,
  });
  const ffPoints = new THREE.Points(ffGeo, ffMat);
  ffPoints.frustumCulled = false;
  group.add(ffPoints);

  // Log "Tambah Kayu" yang jatuh ke tungku (visual sesaat).
  let stokeLog = null;
  let stokeLogTimer = 0;

  // -- State bahan bakar -----------------------------------------------------
  let fuel = Math.min(fuelMax, Math.max(0, startFuel));
  let lit = fuel > 0;
  let heat = lit ? 1 : 0; // panas sisa: api mengecil bertahap, bukan hilang instan
  let ember = lit ? 0.5 : 0; // bara sisa setelah padam
  let boost = 0; // lonjakan sementara habis "Tambah Kayu" / "Kipas Api"
  let wasLit = lit;
  let lastIntensity = lit ? 1 : 0; // intensitas terakhir (sudah termasuk hujan)

  function dropLog() {
    if (stokeLog) return;
    const g = new THREE.Group();
    const geo = sculptLogGeometry(THREE, rng, 1.4, 0.08, 0.055, 0.04, rng() * 6);
    const log = new THREE.Mesh(geo, pit.logMat);
    log.rotation.z = Math.PI / 2.4;
    g.add(log);
    g.position.set(0, 1.6, 0);
    group.add(g);
    stokeLog = g;
    stokeLogTimer = 0;
  }

  const api = {
    group,
    get fuelMax() { return fuelMax; },
    getFuel() { return fuel; },
    isLit() { return lit; },
    getHeat() { return heat; },
    getIntensity() { return lastIntensity; },

    // Kipas Api (blueprint): kobarkan api tanpa kayu — boost visual +
    // bakar lebih cepat sesaat. Butuh api menyala; biaya 1 bahan bakar.
    fan() {
      if (!lit) return false;
      boost = Math.min(1.2, boost + 0.45);
      fuel = Math.max(0, fuel - 1);
      if (onFan) onFan({ fuel });
      return true;
    },

    setFuel(v) {
      fuel = Math.min(fuelMax, Math.max(0, v));
      if (fuel > 0 && !lit) { lit = true; if (onRelight) onRelight(fuel); }
      if (fuel <= 0 && lit) { lit = false; if (onOut) onOut(); }
      wasLit = lit;
    },

    addFuel(amount) {
      const before = fuel;
      this.setFuel(fuel + amount);
      return fuel - before;
    },

    // Tambah 1 kayu dari inventory pemain. Return false kalau tangki penuh.
    stoke(wood = 1) {
      if (fuel >= fuelMax) return false;
      const wasOut = !lit;
      this.addFuel(fuelPerWood * wood);
      boost = Math.min(1.2, boost + stokeBoost);
      dropLog();
      if (onStoke) onStoke({ fuel, wasOut });
      return true;
    },

    getState() {
      return {
        fuel: Math.round(fuel * 10) / 10,
        fuelMax,
        intensity: Math.round(this.getIntensity() * 100) / 100,
        heat: Math.round(heat * 100) / 100,
        lit,
      };
    },

    // env: { wind: -1..1, rain: 0..1 }. dt di-clamp max 0.05 (standar).
    update(rawDt, time, env = {}) {
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      const wind = env.wind || 0;
      const rain = Math.min(1, Math.max(0, env.rain || 0));

      // Bahan bakar terbakar; hujan + angin mempercepat habis.
      if (lit) {
        const rate = (fuelMax / burnSeconds) * (1 + rain * rainBurn + Math.abs(wind) * windBurn);
        fuel -= rate * dt;
        if (fuel <= 0) {
          fuel = 0;
          lit = false;
          if (onOut) onOut();
        }
      }
      // Panas mengikuti bahan bakar (naik cepat, turun pelan — bara sisa).
      const fuelFactor = lit ? Math.min(1, fuel / (fuelMax * 0.35)) : 0;
      const target = lit ? 0.35 + 0.65 * fuelFactor : 0;
      heat += (target - heat) * Math.min(1, dt * (lit ? 2 : 0.4));
      if (lit) ember = Math.max(ember, 0.5);
      else ember = Math.max(0, ember - dt * 0.02);
      boost = Math.max(0, boost - dt * 0.22);

      const intensity = Math.max(0, heat * (1 - rain * rainSuppress) + boost);
      lastIntensity = intensity;
      const visible = intensity > 0.02;
      flame.points.visible = visible;
      smoke.points.visible = visible;
      sparks.points.visible = visible;

      // Cahaya berkedip (flicker) + bara berdenyut.
      const flick = Math.sin(time * 11.3) * 0.14
        + Math.sin(time * 23.7 + 1.3) * 0.09
        + Math.sin(time * 5.1 + 4.0) * 0.07;
      fireLight.intensity = (2.1 + flick) * intensity;
      fireLight.position.x = Math.sin(time * 7.7) * 0.06 + wind * 0.12;
      fireLight.position.z = Math.cos(time * 6.3) * 0.06;
      const glow = Math.max(intensity, ember * 0.8);
      coalLight.intensity = (0.75 + Math.sin(time * 3.1) * 0.12) * glow;
      emberLight.intensity = (0.4 + Math.sin(time * 8.9 + 2.1) * 0.1) * glow;
      emberLight.position.x = 0.4 + Math.sin(time * 5.7) * 0.08;
      emberLight.position.z = 0.3 + Math.cos(time * 6.9) * 0.08;
      pit.coalMat.emissiveIntensity = (0.8 + 0.2 * Math.sin(time * 2.2)) * Math.max(0.15, glow);

      // Partikel.
      flame.update(dt, time, 'flame', wind, intensity);
      smoke.update(dt, time, 'smoke', wind, intensity);
      sparks.update(dt, time, 'spark', wind, intensity);

      // Kunang-kunang.
      const fp = ffPoints.geometry.attributes.position;
      for (let i = 0; i < fireflies.length; i += 1) {
        const f = fireflies[i];
        fp.setXYZ(i,
          f.base.x + Math.sin(time * f.speed + f.phase) * 0.7,
          f.base.y + Math.sin(time * f.speed * 1.3 + f.phase * 2) * 0.35,
          f.base.z + Math.cos(time * f.speed * 0.8 + f.phase) * 0.7);
      }
      fp.needsUpdate = true;
      ffMat.opacity = 0.55 + 0.3 * Math.sin(time * 1.4);

      // Log yang dijatuhkan jatuh & menghilang.
      if (stokeLog) {
        stokeLogTimer += dt;
        stokeLog.position.y = Math.max(0.55, 1.6 - stokeLogTimer * 1.4);
        stokeLog.rotation.x += dt * 0.4;
        if (stokeLogTimer > 1.6) {
          group.remove(stokeLog);
          stokeLog = null;
        }
      }
      wasLit = lit;
    },

    dispose() {
      // Dipanggil saat world di-reset: buang geometri/tekstur buatan modul.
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
    },
  };
  return api;
}
