// Pulau Tasya — Penjaga Api Unggun 3D: 3 karakter stylized 3D prosedural.
// Tasya (playable), Caca, Nara — semua geometri prosedural Three.js
// r152 UMD vendor lokal. TANPA model .glb, TANPA gambar eksternal.
// Modular (ES module) seperti campfire.js — gampang di-import ulang saat
// rebuild di sesi baru setelah kompetisi buka (transcript gate).
//
// SANITY CHECK (aturan user 07:33 WIB, ditulis SEBELUM kode):
// 1. +Y UP, -Z FORWARD, +X RIGHT. Muka karakter (mata/hidung/mulut) di sisi -Z.
// 2. Ground Contact: origin group di groundY (telapak kaki y=0); semua part
//    diposisikan alas = center y - halfHeight >= 0.
// 3. Kamera dipegang render.js/harness: orbit-follow, belakang + atas player.
// 4. Anti-Stuck: tiap karakter expose `radius` buat circle push-out (world.js).
// 5. UI di index.html/harness: tengah kosong, kontrol bawah kiri+kanan,
//    padding tepi 24px, tombol min 60px.
//
// Standar (dikunci user 07:26–07:34 WIB): visual 100% prosedural
// (CanvasTexture kain, FogExp2 di harness); audio 100% Web Audio API —
// modul ini tidak bikin audio sendiri. dt di-clamp max 0.05s di update().
// Animasi: jalan (ayun kaki/tangan + bobbing) + idle (napas + kedip mata).

const TAU = Math.PI * 2;

// Adapter Kira BARU (ES module — file user kira-baru/ juga ES module).
import { buildKiraBaru } from './characters-kira-baru.js';

// ---------------------------------------------------------------------------
// Util kecil (pola sama seperti campfire.js).
// ---------------------------------------------------------------------------

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function srgb(tex) {
  if (tex && 'colorSpace' in tex && typeof THREE_SRGB !== 'undefined') tex.colorSpace = THREE_SRGB;
  return tex;
}
let THREE_SRGB = undefined;

// Tekstur kain: warna dasar + bintik noise halus (albedo + bump).
function clothTextures(THREE, rng, baseHex) {
  const S = 128;
  const [c, ctx] = makeCanvas(S, S);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  const [bC, b] = makeCanvas(S, S);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i += 1) {
    const x = rng() * S;
    const y = rng() * S;
    const r = 0.5 + rng() * 2.2;
    const light = rng() > 0.5;
    ctx.fillStyle = light ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    const bv = Math.floor(90 + rng() * 90);
    b.fillStyle = `rgba(${bv},${bv},${bv},0.6)`;
    b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill();
  }
  const map = srgb(new THREE.CanvasTexture(c));
  const bumpMap = new THREE.CanvasTexture(bC);
  for (const t of [map, bumpMap]) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
  return { map, bumpMap };
}

function stdMat(THREE, color, roughness = 0.75, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
}

function mesh(THREE, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

// ---------------------------------------------------------------------------
// Spesifikasi 4 karakter (warna + gaya rambut + proporsi).
// ---------------------------------------------------------------------------

const SPECS = {
  tasya: {
    name: 'Tasya',
    height: 1.70,
    headScale: 1.0,
    skin: 0xe8b98a,
    hair: 0x3a2a1e, // coklat gelap
    hairStyle: 'shoulder', // sebahu
    eye: 0x7b5cff, // ungu
    top: 0xf5f5f2, // kemeja putih
    topTex: '#f5f5f2',
    bottom: 0x5a4632, // sepatu coklat gelap
    hoodie: false,
  },
  caca: {
    name: 'Caca',
    height: 1.15, // cewek kecil mungil
    headScale: 1.28, // kepala lebih besar (chibi)
    skin: 0xf0c49a,
    hair: 0xb98a5a, // coklat muda
    hairStyle: 'twin', // twin-tail pendek
    eye: 0x6b4226, // coklat besar
    top: 0xf5c542, // hoodie kuning
    topTex: '#f5c542',
    bottom: 0x8a6d3b,
    hoodie: true,
  },
  nara: {
    name: 'Nara',
    height: 1.68,
    headScale: 1.0,
    skin: 0xe8b98a,
    hair: 0x1e2a5e, // biru gelap
    hairStyle: 'long', // panjang sampai punggung
    eye: 0x3b82f6, // biru
    top: 0x7fb3e8, // hoodie biru muda
    topTex: '#7fb3e8',
    bottom: 0x3b4a6b,
    hoodie: true,
  },
};

// ---------------------------------------------------------------------------
// Pembangun karakter.
// ---------------------------------------------------------------------------

function buildHair(THREE, spec, headR, headY, rng, mats) {
  const hair = new THREE.Group();
  const hairMat = mats.hair;
  const capR = headR * 1.12;
  // Topi rambut: kubah atas kepala (thetaLength 1.35 -> tepi di atas garis
  // mata, jadi muka tidak ketutup). Posisi sedikit ke belakang (+z).
  const cap = mesh(THREE,
    new THREE.SphereGeometry(capR, 20, 14, 0, TAU, 0, 1.35),
    hairMat, 0, headY + headR * 0.12, headR * 0.08);
  hair.add(cap);

  if (spec.hairStyle === 'shoulder' || spec.hairStyle === 'long') {
    // Panel belakang: silinder pipih dari leher ke bahu / punggung.
    const len = spec.hairStyle === 'long' ? headR * 5.6 : headR * 2.6;
    const panel = mesh(THREE,
      new THREE.CylinderGeometry(headR * 0.82, headR * 1.0, len, 12),
      hairMat, 0, headY - headR * 0.7 - len / 2 + headR * 0.6, headR * 0.62);
    panel.scale.z = 0.55;
    hair.add(panel);
    // Jambul samping (locks) kiri-kanan muka.
    for (const s of [-1, 1]) {
      const lock = mesh(THREE,
        new THREE.BoxGeometry(headR * 0.28, headR * 1.9, headR * 0.22),
        hairMat, s * headR * 0.95, headY - headR * 0.85, -headR * 0.15);
      lock.rotation.z = -s * 0.08;
      hair.add(lock);
    }
  } else if (spec.hairStyle === 'twin') {
    // Twin-tail: bola pangkal + kerucut gantung di kiri-kanan kepala.
    for (const s of [-1, 1]) {
      const knot = mesh(THREE, new THREE.SphereGeometry(headR * 0.5, 12, 10),
        hairMat, s * headR * 1.05, headY + headR * 0.1, headR * 0.1);
      hair.add(knot);
      const tailLen = headR * 2.1;
      const tail = mesh(THREE,
        new THREE.CylinderGeometry(headR * 0.14, headR * 0.42, tailLen, 10),
        hairMat, s * headR * 1.28, headY - headR * 0.85, headR * 0.15);
      tail.rotation.z = -s * 0.32; // miring keluar
      hair.add(tail);
      // Pita pengikat (kuning — warna Caca).
      const band = mesh(THREE, new THREE.TorusGeometry(headR * 0.3, headR * 0.09, 8, 16),
        stdMat(THREE, 0xf5c542, 0.6),
        s * headR * 1.18, headY - headR * 0.05, headR * 0.12);
      band.rotation.x = Math.PI / 2 - 0.3;
      hair.add(band);
    }
  } else if (spec.hairStyle === 'short') {
    // Spike kecil di atas kepala (5 kerucut, sudut seeded).
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * TAU + rng() * 0.5;
      const spike = mesh(THREE,
        new THREE.ConeGeometry(headR * 0.22, headR * 0.55, 8),
        hairMat,
        Math.cos(a) * headR * 0.55, headY + headR * 0.95, Math.sin(a) * headR * 0.55);
      spike.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
      hair.add(spike);
    }
    // Jambul kecil di pelipis.
    for (const s of [-1, 1]) {
      const tuft = mesh(THREE, new THREE.SphereGeometry(headR * 0.32, 10, 8),
        hairMat, s * headR * 1.0, headY + headR * 0.25, -headR * 0.1);
      tuft.scale.set(0.7, 1, 0.7);
      hair.add(tuft);
    }
  }
  return hair;
}

function buildEye(THREE, spec, headR, side, mats) {
  // Mata anime: putih + iris warna + pupil. Berlapis, masing-masing sedikit
  // lebih menonjol ke -Z supaya tidak tenggelam di dalam bola kepala.
  const g = new THREE.Group();
  const ex = side * headR * 0.38;
  const ey = headR * 0.12;
  const white = mesh(THREE, new THREE.SphereGeometry(headR * 0.21, 12, 10),
    stdMat(THREE, 0xffffff, 0.35), ex, ey, -headR * 0.95);
  white.scale.set(1, 1.25, 0.5);
  const iris = mesh(THREE, new THREE.SphereGeometry(headR * 0.13, 12, 10),
    stdMat(THREE, spec.eye, 0.3), ex, ey, -headR * 1.03);
  iris.scale.set(1, 1.25, 0.5);
  const pupil = mesh(THREE, new THREE.SphereGeometry(headR * 0.06, 8, 8),
    stdMat(THREE, 0x1a1a1a, 0.3), ex, ey, -headR * 1.09);
  pupil.scale.set(1, 1.25, 0.5);
  // Kilau kecil di iris (catchlight).
  const shine = mesh(THREE, new THREE.SphereGeometry(headR * 0.035, 8, 8),
    stdMat(THREE, 0xffffff, 0.2),
    ex + headR * 0.04, ey + headR * 0.05, -headR * 1.11);
  g.add(white, iris, pupil, shine);
  g.userData.baseY = ey;
  return g;
}

function buildCharacter(THREE, kind, options = {}) {
  const spec = SPECS[kind];
  if (!spec) throw new Error(`karakter tidak dikenal: ${kind}`);
  const rng = options.random || Math.random;
  const H = spec.height;
  const headR = 0.0765 * H * spec.headScale;
  const headY = H - headR * 1.08;
  const neckY = headY - headR * 0.95;
  const torsoH = 0.365 * H;
  const torsoTop = neckY - 0.03;
  const torsoC = torsoTop - torsoH / 2;
  const hipY = torsoTop - torsoH;
  const shoulderY = torsoTop - 0.05 * H;
  const shoulderX = 0.115 * H;
  const legLen = hipY - 0.02;
  const radius = 0.21 * H; // radius tabrakan (circle push-out world.js)

  const cloth = clothTextures(THREE, rng, spec.topTex);
  const mats = {
    skin: stdMat(THREE, spec.skin, 0.6),
    hair: stdMat(THREE, spec.hair, 0.8),
    top: new THREE.MeshStandardMaterial({
      map: cloth.map, bumpMap: cloth.bumpMap, bumpScale: 0.015,
      color: 0xffffff, roughness: 0.85, metalness: 0,
    }),
    shoe: stdMat(THREE, spec.bottom, 0.7),
    dark: stdMat(THREE, 0x2a2a2a, 0.5),
    blush: new THREE.MeshStandardMaterial({
      color: 0xf5a8a8, roughness: 0.6, transparent: true, opacity: 0.75,
    }),
    mouth: stdMat(THREE, 0x8a4a3a, 0.6),
  };

  const group = new THREE.Group(); // origin di tanah (y=0 = telapak kaki)
  const bodyGroup = new THREE.Group(); // bobbing jalan/idle (kaki tetap di tanah)
  group.add(bodyGroup);

  // -- Badan (kemeja/hoodie): silinder meruncing, alas di hipY.
  const torso = mesh(THREE,
    new THREE.CylinderGeometry(headR * 1.25, headR * 1.5, torsoH, 16),
    mats.top, 0, torsoC, 0);
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  if (spec.hoodie) {
    // Tudung di belakang leher + kantong depan + tali.
    const hood = mesh(THREE, new THREE.SphereGeometry(headR * 0.95, 14, 10),
      mats.top, 0, torsoTop + headR * 0.1, headR * 0.62);
    hood.scale.set(1.15, 0.75, 0.9);
    bodyGroup.add(hood);
    const pocket = mesh(THREE,
      new THREE.BoxGeometry(headR * 1.5, headR * 0.9, headR * 0.18),
      mats.top, 0, hipY + headR * 0.7, -headR * 1.42);
    bodyGroup.add(pocket);
    for (const s of [-1, 1]) {
      const cord = mesh(THREE,
        new THREE.CylinderGeometry(headR * 0.045, headR * 0.045, headR * 0.7, 6),
        mats.dark, s * headR * 0.3, torsoTop - headR * 0.5, -headR * 1.3);
      bodyGroup.add(cord);
    }
  } else {
    // Kemeja putih Tasya: kerah + 2 kancing.
    const collar = mesh(THREE,
      new THREE.TorusGeometry(headR * 0.55, headR * 0.12, 8, 16),
      mats.top, 0, torsoTop - headR * 0.05, 0);
    collar.rotation.x = Math.PI / 2 - 0.25;
    bodyGroup.add(collar);
    for (const dy of [0.25, -0.25]) {
      const btn = mesh(THREE, new THREE.SphereGeometry(headR * 0.07, 8, 8),
        mats.dark, 0, torsoC + dy * torsoH, -headR * 1.42);
      bodyGroup.add(btn);
    }
  }

  // -- Leher + kepala.
  const neck = mesh(THREE,
    new THREE.CylinderGeometry(headR * 0.38, headR * 0.42, headR * 0.9, 10),
    mats.skin, 0, neckY, 0);
  bodyGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, headY, 0);
  bodyGroup.add(headGroup);
  const head = mesh(THREE, new THREE.SphereGeometry(headR, 20, 16), mats.skin, 0, 0, 0);
  headGroup.add(head);

  // Muka (sisi -Z): mata, alis, blush, mulut.
  const eyeL = buildEye(THREE, spec, headR, -1, mats);
  const eyeR = buildEye(THREE, spec, headR, 1, mats);
  headGroup.add(eyeL, eyeR);
  for (const s of [-1, 1]) {
    const brow = mesh(THREE,
      new THREE.BoxGeometry(headR * 0.36, headR * 0.06, headR * 0.06),
      mats.hair, s * headR * 0.38, headR * 0.42, -headR * 0.98);
    brow.rotation.z = -s * 0.12;
    headGroup.add(brow);
    const blush = mesh(THREE, new THREE.SphereGeometry(headR * 0.14, 8, 8),
      mats.blush, s * headR * 0.58, -headR * 0.22, -headR * 0.96);
    blush.scale.set(1, 0.7, 0.4);
    headGroup.add(blush);
  }
  const mouth = mesh(THREE, new THREE.SphereGeometry(headR * 0.11, 10, 8),
    mats.mouth, 0, -headR * 0.38, -headR * 0.98);
  mouth.scale.set(1.5, 0.45, 0.5);
  headGroup.add(mouth);

  // Rambut (di headGroup supaya ikut bobbing + bisa geleng nanti).
  const hairGroup = buildHair(THREE, spec, headR, 0, rng, mats);
  headGroup.add(hairGroup);

  // -- Lengan: group di bahu (pivot ayun), lengan + tangan.
  function buildArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * shoulderX, shoulderY, 0);
    bodyGroup.add(pivot);
    const sleeveLen = 0.16 * H;
    const sleeve = mesh(THREE,
      new THREE.CylinderGeometry(headR * 0.38, headR * 0.34, sleeveLen, 10),
      mats.top, 0, -sleeveLen / 2, 0);
    pivot.add(sleeve);
    const foreLen = 0.12 * H;
    const fore = mesh(THREE,
      new THREE.CylinderGeometry(headR * 0.3, headR * 0.27, foreLen, 10),
      mats.skin, 0, -sleeveLen - foreLen / 2, 0);
    pivot.add(fore);
    const hand = mesh(THREE, new THREE.SphereGeometry(headR * 0.36, 10, 8),
      mats.skin, 0, -sleeveLen - foreLen - headR * 0.2, 0);
    pivot.add(hand);
    pivot.rotation.z = side * 0.08; // lengan sedikit membuka
    return pivot;
  }
  const armL = buildArm(-1);
  const armR = buildArm(1);

  // -- Kaki: group di pinggul (pivot ayun), kaki kulit + sepatu.
  function buildLeg(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * headR * 0.62, hipY, 0);
    group.add(pivot); // kaki di luar bodyGroup: bobbing tidak angkat kaki
    const leg = mesh(THREE,
      new THREE.CylinderGeometry(headR * 0.42, headR * 0.36, legLen, 10),
      mats.skin, 0, -legLen / 2, 0);
    pivot.add(leg);
    const shoe = mesh(THREE,
      new THREE.BoxGeometry(headR * 0.68, headR * 0.45, headR * 1.3),
      mats.shoe, 0, -legLen + headR * 0.2, -headR * 0.15);
    pivot.add(shoe);
    return pivot;
  }
  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // -- State animasi.
  let phase = 0;
  let speed = 0; // 0..1, di-smooth menuju target
  let moving = false;
  let blinkTimer = 1.5 + rng() * 2;
  let blinking = false;
  let blinkT = 0;
  const phaseOffset = rng() * TAU;

  function setEyeScale(s) {
    eyeL.scale.y = s;
    eyeR.scale.y = s;
  }

  const api = {
    group,
    kind,
    name: spec.name,
    height: H,
    radius,
    headY,
    head: headGroup,
    hair: hairGroup,

    setMoving(m, s = 1) { moving = !!m; api._targetSpeed = moving ? Math.min(1, Math.max(0, s)) : 0; },
    blink() { if (!blinking) { blinking = true; blinkT = 0.12; } },

    getState() {
      return {
        kind, name: spec.name, height: H, radius: Math.round(radius * 1000) / 1000,
        moving, speed: Math.round(speed * 100) / 100,
        phase: Math.round(phase * 100) / 100,
        legSwing: Math.round(legL.rotation.x * 100) / 100,
        bodyBob: Math.round(bodyGroup.position.y * 1000) / 1000,
        blinking,
      };
    },

    // Signature deterministik (bagian seeded) — buat tes determinisme.
    getSignature() {
      const vals = [];
      hairGroup.traverse((o) => {
        if (o.isMesh) {
          vals.push(
            Math.round(o.position.x * 1e4),
            Math.round(o.position.y * 1e4),
            Math.round(o.rotation.z * 1e4),
          );
        }
      });
      return vals;
    },

    // state: { moving, speed }. dt di-clamp max 0.05 (standar).
    update(rawDt, time, state = {}) {
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      if (typeof state.moving === 'boolean') moving = state.moving;
      const target = moving ? Math.min(1, Math.max(0, state.speed ?? 1)) : 0;
      speed += (target - speed) * Math.min(1, dt * 6);

      if (speed > 0.02) {
        phase += dt * (5 + speed * 7);
        const swing = Math.sin(phase);
        legL.rotation.x = swing * 0.55 * speed;
        legR.rotation.x = -swing * 0.55 * speed;
        armL.rotation.x = -swing * 0.4 * speed;
        armR.rotation.x = swing * 0.4 * speed;
        bodyGroup.position.y = Math.abs(Math.cos(phase)) * 0.045 * speed;
        bodyGroup.rotation.x = 0.05 * speed;
      } else {
        // Kembali ke pose idle (lerp).
        const k = Math.min(1, dt * 8);
        legL.rotation.x += (0 - legL.rotation.x) * k;
        legR.rotation.x += (0 - legR.rotation.x) * k;
        armL.rotation.x += (Math.sin(time * 1.8) * 0.03 - armL.rotation.x) * k;
        armR.rotation.x += (Math.sin(time * 1.8 + 1) * 0.03 - armR.rotation.x) * k;
        bodyGroup.rotation.x += (0 - bodyGroup.rotation.x) * k;
        bodyGroup.position.y = Math.sin(time * 2.2) * 0.012; // napas idle
      }
      // Goyang rambut halus.
      hairGroup.rotation.z = Math.sin(time * 1.4 + phaseOffset) * 0.02;

      // Kedip mata (acak seeded, ~tiap 2-4 detik, tutup 0.12 detik).
      blinkTimer -= dt;
      if (blinkTimer <= 0 && !blinking) {
        blinking = true;
        blinkT = 0.12;
        blinkTimer = 2.2 + rng() * 2.5;
      }
      if (blinking) {
        blinkT -= dt;
        setEyeScale(0.12);
        if (blinkT <= 0) { blinking = false; setEyeScale(1); }
      }
    },

    dispose() {
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const matsArr = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of matsArr) {
            for (const key of ['map', 'bumpMap']) if (m[key]) m[key].dispose();
            m.dispose();
          }
        }
      });
    },
  };
  api._targetSpeed = 0;
  return api;
}

export function createTasya(THREE, options = {}) {
  return createTasyaUser(THREE); // kode user (dikunci); options.random diabaikan
}

// ---------------------------------------------------------------------------
// Adapter kode karakter USER — DIKUNCI user 2026-11-30 10:50 WIB
// ("iyalah kunci jgn ubah"): Caca chibi + Nara dari file user, tampilannya
// TIDAK DIUBAH (tanpa pangkas segitiga, tanpa ganti warna/material/rambut/
// proporsi). File user disalin VERBATIM ke game/src/ (sha256 sama dengan
// aslinya) dan dimuat sebagai classic script di index.html ->
// window.createChibiCharacter / window.createCharacterModel. Adapter ini
// HANYA membungkus API mereka ke API v1 yang dipakai main.js (group +
// update(dt, time, state)); game tidak menyentuh field lain. Tasya
// (classic script, src/tasya-user/) juga kode user — ketiga karakter
// kini kode user semua, v1 provisional sudah
// tidak dipakai lagi (SPECS + buildCharacter di atas peninggalan v1,
// dipertahankan buat rebuild darurat). Tasya (PLAYER) tambahan: adapter
// mengekspos api.legs (pivot kaki) buat pose duduk main.js.
//
// PENGECUALIAN SKALA (perintah user 2026-11-30 11:14 WIB "caca kan
// kecil"): Caca di-scale adapter ke tinggi 1.15 supaya jelas lebih pendek
// dari Nara (1.60). Hanya ukuran absolut yang berubah — desain, warna,
// rambut, dan proporsi relatif tetap. Nara tidak di-scale.
//
// PENGECUALIAN BADAN (perintah user 2026-11-30 11:45 WIB "cukup skrg
// badan dan baju celana kcilin ushin pasin kepalanya"): kepala sudah
// CUKUP (0.39, jangan diubah lagi), sekarang BADAN yang dikecilin supaya
// pas sama kepala. Diukur di halaman game (probe _probe-caca-body):
// kepala 0.233, torso hoodie 0.42, rok 0.45 — badan hampir 2x lebar
// kepala, itu yang bikin gembung. Adapter men-scale hips (kaki + rok +
// torso + lengan, semua kecuali headGroup) sekitar titik leher (origin
// headGroup): X/Z 0.72 (torso jadi ~0.30, rok ~0.32, kira-kira 1.3x
// kepala) dan Y 0.88 (sedikit lebih pendek, tinggi akhir ~1.05, tetap
// paling kecil). Kepala di-counter-scale (0.39/0.72, 0.39/0.88,
// 0.39/0.72) supaya ukuran absolutnya TETAP 0.39 — shear saat geleng
// (rotasi X kecil, ~0.08 rad) dihitung <1,5%, tidak kelihatan.
// groupScale DIKUNCI dari tinggi sebelum badan di-scale (langkah 2),
// supaya kepala tidak ikut membesar lagi. Drop kaki dilipat ke
// hips.position.y (TIDAK disentuh animasi kode user — yang dianimasikan
// rig.position.y + rig.scale.y tiap frame, jadi drop di rig akan
// tertimpa). Nara tidak di-scale badan. Kunci desain 10:50 WIB tetap
// berlaku — yang diubah hanya skala atas perintah user, bukan desainnya.
//
// Catatan jujur: tekstur kode user dibuat dengan Math.random() (bukan
// seeded) — piksel tekstur bisa beda tiap reload. GEOMETRI deterministik
// (posisi mesh tetap), jadi getSignature() stabil antar reload. Tinggi
// terukur (sebelum skala adapter): Caca ~1.87, Nara ~1.60. Caca di-scale
// adapter ke 1.15 (perintah user 11:14 WIB "caca kan kecil") supaya jelas
// lebih pendek dari Nara — desain user tetap, cuma ukuran absolut.
// ---------------------------------------------------------------------------

// Cari headGroup kode chibi user dari adapter (file user TIDAK mengekspos
// headGroup-nya, jadi dicari lewat mesh kepala: satu-satunya bola
// SphereGeometry(0.365, 64, 48) di seluruh model — topi rambut 0.388,
// cangkang belakang 0.384, jadi tidak ketukar). Parent mesh kepala =
// headGroup (berisi kepala + muka + rambut/twin-tail yang nempel di kepala).
function findHeadGroup(group) {
  let headGroup = null;
  group.traverse((o) => {
    if (headGroup || !o.isMesh || !o.geometry || !o.geometry.parameters) return;
    const p = o.geometry.parameters;
    if (p.radius === 0.365 && p.widthSegments === 64 && p.heightSegments === 48) {
      headGroup = o.parent;
    }
  });
  return headGroup;
}

function adaptUserCharacter(THREE, kind, name, radius, headY, build, scaleToHeight = null, headScale = 1, bodyScaleXZ = 1, bodyScaleY = 1) {
  const { group, updateFn } = build();
  // PENGECUALIAN KEPALA (perintah user 2026-11-30 11:25 WIB "kepala nya
  // kegedean", 11:37 WIB "kcil 2x" -> 0.39): kalau headScale != 1,
  // muka + rambut yang nempel di kepala ikut mengecil supaya tetap
  // proporsional dalam satu kesatuan kepala) — badan tidak disentuh.
  // Dilakukan SEBELUM ukur Box3 supaya scaleToHeight tetap menormalkan
  // tinggi total ke target.
  let headGroup = null;
  if (headScale !== 1) {
    headGroup = findHeadGroup(group);
    if (headGroup) headGroup.scale.setScalar(headScale);
    else console.warn(`[adapter] headGroup ${name} tidak ketemu — kepala tidak di-scale`);
  }
  // Ukur dulu (Box3 memperhitungkan transform): groupScale DIKUNCI dari
  // tinggi ini (kepala sudah kecil, badan belum di-scale) supaya kepala
  // tidak ikut membesar lagi setelah badan dikecilin (perintah 11:45 WIB).
  // group.scale BARU diterapkan setelah badan di-scale (langkah 3).
  let box = new THREE.Box3().setFromObject(group);
  let height = box.max.y - box.min.y;
  let scale = 1;
  if (scaleToHeight && height > 0) scale = scaleToHeight / height;

  // PENGECUALIAN BADAN (perintah user 2026-11-30 11:45 WIB): kecilin
  // badan (hips + semua isinya kecuali headGroup) sekitar titik leher
  // (origin headGroup di ruang rig). X/Z 0.72 biar langsing, Y 0.88 biar
  // sedikit lebih pendek. Kepala di-counter-scale supaya ukuran absolut
  // tetap headScale. Drop kaki dilipat ke hips.position.y (animasi kode
  // user tidak menyentuh hips.position — yang dianimasikan rig.position.y
  // + rig.scale.y).
  if ((bodyScaleXZ !== 1 || bodyScaleY !== 1) && headGroup) {
    const torso = headGroup.parent;
    const hips = torso ? torso.parent : null;
    if (!hips || Math.abs(hips.position.y - 0.62) > 0.05) {
      console.warn(`[adapter] hips ${name} tidak ketemu — badan tidak di-scale`);
    } else {
      // Titik leher di ruang rig = hips + torso + headGroup (semua skala
      // 1 + rotasi 0 saat build, jadi dijumlah langsung). Terukur 1.08.
      const pivot = new THREE.Vector3()
        .copy(hips.position).add(torso.position).add(headGroup.position);
      const S = new THREE.Vector3(bodyScaleXZ, bodyScaleY, bodyScaleXZ);
      hips.position.set(
        pivot.x + S.x * (hips.position.x - pivot.x),
        pivot.y + S.y * (hips.position.y - pivot.y),
        pivot.z + S.z * (hips.position.z - pivot.z),
      );
      hips.scale.set(S.x, S.y, S.z);
      // Counter-scale kepala: dunia tetap headScale seragam.
      headGroup.scale.set(headScale / bodyScaleXZ, headScale / bodyScaleY, headScale / bodyScaleXZ);
      // Kaki naik karena badan mengecil ke arah leher -> turunkan hips
      // sampai Box3 min.y kembali 0.
      box = new THREE.Box3().setFromObject(group);
      if (box.min.y > 0) hips.position.y -= box.min.y;
    }
  }
  // Skala grup DIKALIKAN (bukan ditimpa): builder hybrid sudah men-scale
  // grupnya sendiri (Tasya k=1,1049 ke 1,71; Nara k=1,0856 ke 1,645) —
  // setScalar di sini akan menghapus skala itu dan karakter kembali ke
  // tinggi natural (Tasya 1,548, Nara 1,515). Untuk karakter lama (Caca)
  // skala awal grup = 1, jadi hasilnya sama seperti sebelumnya.
  group.scale.multiplyScalar(scale);
  box = new THREE.Box3().setFromObject(group);
  height = box.max.y - box.min.y;
  height = Math.round(height * 1000) / 1000;
  const effRadius = radius * scale * bodyScaleXZ;
  // headY diukur dari pusat kepala setelah semua transform (paling akurat;
  // badan mengecil + drop menggeser kepala ke bawah).
  let effHeadY = headY * scale;
  if (headGroup) {
    const hb = new THREE.Box3().setFromObject(headGroup);
    effHeadY = Math.round(((hb.max.y + hb.min.y) / 2) * 1000) / 1000;
  }
  const restCenterY = (box.max.y + box.min.y) / 2;
  let moving = false;
  let speed = 0;

  function bodyBob() {
    const b = new THREE.Box3().setFromObject(group);
    return Math.round(((b.max.y + b.min.y) / 2 - restCenterY) * 1000) / 1000;
  }

  const api = {
    group,
    kind,
    name,
    height,
    radius: effRadius,
    headY: effHeadY,
    head: null, // tidak diekspos kode user; game tidak memakai field ini
    hair: null, // tidak diekspos kode user; game tidak memakai field ini

    setMoving(m, s = 1) { moving = !!m; speed = moving ? Math.min(1, Math.max(0, s)) : 0; },
    blink() { /* kedip otomatis di dalam kode user */ },

    getState() {
      return {
        kind, name, height, radius: Math.round(effRadius * 1000) / 1000,
        moving, speed: Math.round(speed * 100) / 100,
        phase: 0, legSwing: 0, bodyBob: bodyBob(), blinking: false,
      };
    },

    // Signature deterministik: posisi lokal mesh (geometri kode user tetap).
    getSignature() {
      const vals = [];
      group.traverse((o) => {
        if (o.isMesh) {
          vals.push(
            Math.round(o.position.x * 1e4),
            Math.round(o.position.y * 1e4),
            Math.round(o.position.z * 1e4),
          );
        }
      });
      return vals;
    },

    update(rawDt, time, state = {}) {
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      if (typeof state.moving === 'boolean') moving = state.moving;
      speed = moving ? Math.min(1, Math.max(0, state.speed ?? 1)) : 0;
      const mode = moving ? (speed >= 0.6 ? 'run' : 'walk') : 'idle';
      updateFn(dt, time, mode, speed);
    },

    dispose() {
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const matsArr = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of matsArr) {
            for (const key of ['map', 'bumpMap']) if (m[key]) m[key].dispose();
            m.dispose();
          }
        }
      });
    },
  };
  return api;
}

function createCacaUser(THREE) {
  if (typeof window === 'undefined' || typeof window.buildCacaBaru !== 'function') {
    throw new Error('characters-caca-baru.js belum dimuat (tambah <script src="src/characters-caca-baru.js"> di index.html)');
  }
  const c = window.buildCacaBaru(THREE);
  // CACA BARU (kode baru user 2026-12-01 04:35 WIB + fix runtime FIX 10,
  // DISETUJUI + DIKUNCI user 06:02 WIB "lock caca"): muka bulat chibi,
  // rambut lebat berhelai (342 helai dari tengah, sudah di-merge adapter),
  // kuncir utuh, hoodie kuning + kantong bintang, rok plisket, sepatu
  // kuning. SKALA (user 2026-12-01 05:33 WIB "caca kecilin nnti", dan
  // perintah integrasi 06:03 WIB): harness 1,770 -> adapter men-scale
  // group ke tinggi 1,1 (PALING KECIL, di bawah Tasya 1,71 dan Nara
  // 1,645). Desain/warna/rambut/proporsi TIDAK diubah, cuma ukuran
  // absolut; file user tetap verbatim. TIDAK ada headScale/bodyScale
  // (penyesuaian kepala/badan sudah dikerjakan FIX 10 di adapter).
  // headY diukur builder (pusat kepala setelah semua fix).
  return adaptUserCharacter(THREE, 'caca', 'Caca', 0.30, c.headY, () => ({
    group: c.group,
    updateFn: (dt, time, mode, spd) => c.updateFn(dt, time, mode, spd),
  }), 1.1);
}

function createNaraUser(THREE) {
  if (typeof window === 'undefined' || typeof window.buildNaraHybrid !== 'function') {
    throw new Error('characters-hybrid.js belum dimuat (tambah <script src="src/characters-hybrid.js"> di index.html)');
  }
  const hybrid = window.buildNaraHybrid(THREE);
  // Hybrid Nara (badan baru nara-baru + kepala v3d studio, fix 2b-2k +
  // leher 2l): tinggi 1,645, kepala 0,242, rasio 1/6,80. headY diukur
  // builder (pusat kepala dunia setelah skala akhir). Tidak di-scale lagi
  // (scaleToHeight null) — desain/warna/rambut/proporsi TIDAK diubah,
  // cuma ukuran absolut; file user tetap verbatim.
  return adaptUserCharacter(THREE, 'nara', 'Nara', 0.25, hybrid.headY, () => hybrid);
}

export function createCaca(THREE, options = {}) {
  return createCacaUser(THREE); // kode user (dikunci); options.random diabaikan
}
export function createNara(THREE, options = {}) {
  return createNaraUser(THREE); // kode user (dikunci); options.random diabaikan
}
function createKiraUser(THREE) {
  const kira = buildKiraBaru(THREE);
  // Kira BARU (SECTION 18+19, muka BULAT kayak Caca + celana jelas,
  // user 06:02 WIB; integrasi ke game 06:25 WIB "masukin ke game jadiikan
  // 1" + "lalu gabungkan semua" — MEMBATALKAN "hapus Kira dari game"
  // 06:23 WIB): tinggi 1,602, kepala 0,235, rasio 1/6,82, rambut 560 helai
  // (sudah di-merge adapter), 96 mesh rambut lama DIHAPUS. headY diukur
  // builder (pusat kepala setelah semua fix). Tidak di-scale lagi
  // (scaleToHeight null) — desain/warna/rambut/proporsi TIDAK diubah,
  // cuma ukuran absolut; file user tetap verbatim.
  return adaptUserCharacter(THREE, 'kira', 'Kira', 0.25, kira.headY, () => kira, null);
}
export function createKira(THREE, options = {}) {
  return createKiraUser(THREE); // kode user (dikunci); options.random diabaikan
}
function createTasyaUser(THREE) {
  if (typeof window === 'undefined' || typeof window.buildTasyaHybrid !== 'function') {
    throw new Error('characters-hybrid.js belum dimuat (tambah <script src="src/characters-hybrid.js"> di index.html)');
  }
  const hybrid = window.buildTasyaHybrid(THREE);
  // Hybrid Tasya (badan seragam + kepala lama standalone, fix SECTION
  // 7-16): tinggi 1,71, kepala 0,251, rasio 1/6,80. headY diukur builder
  // (pusat kepala dunia setelah skala akhir). Skala akhir 1,71 (sudah
  // 1,71 -> faktor ~1). Desain/warna/rambut/proporsi TIDAK diubah, cuma
  // ukuran absolut; file user tetap verbatim.
  // PIVOT KAKI (buat pose duduk main.js): kode user tidak mengekspos
  // leftLeg/rightLeg — dicari di hips (rig.children[0]): dua Group
  // |x| > 0.05 (legPivot ±0.076, -0.03, 0); skirtPivot + torso di hips
  // punya x = 0, jadi tidak ketukar. Diekspos api.legs; main.js pakai
  // ini kalau ada, fallback children[1]/[2] (v1).
  const api = adaptUserCharacter(THREE, 'tasya', 'Tasya', 0.25, hybrid.headY, () => hybrid, 1.71);
  const rig = api.group.children[0];
  const hips = rig && rig.children[0];
  api.legs = hips ? hips.children.filter((c) => c.isGroup && Math.abs(c.position.x) > 0.05) : [];
  if (api.legs.length !== 2) console.warn(`[adapter] pivot kaki Tasya ketemu ${api.legs.length}, pose duduk mungkin tidak jalan`);
  return api;
}

export function createCharacter(THREE, kind, options = {}) {
  if (kind === 'tasya') return createTasyaUser(THREE);
  if (kind === 'caca') return createCacaUser(THREE);
  if (kind === 'nara') return createNaraUser(THREE);
  if (kind === 'kira') return createKiraUser(THREE);
  return buildCharacter(THREE, kind, options);
}
export const CHARACTER_KINDS = ['tasya', 'caca', 'nara', 'kira'];
