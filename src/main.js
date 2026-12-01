// Pulau Tasya — Penjaga Api Unggun 3D: MAIN (game/src/main.js).
// Boot + game loop + GameStateMachine (MENU / PLAYING / PAUSED /
// WIN / LOSE) + HUD + cuaca + serigala malam + duduk + menang/kalah +
// high-score localStorage + debug API buat shots.js.
//
// Alur game (DESIGN-PULAU-TASYA.md): Tasya terdampar di pulau, jaga api
// unggun tetap menyala 3 hari sampai diselamatkan. Kumpul kayu apung +
// kelapa (E tahan), tambah kayu ke api (F), kipas api (Q), makan
// kelapa (R), duduk istirahat di batang (C), bangun pagar (G, 2 kayu).
// Malam: 3 serigala datang — mereka takut api menyala + pagar, serang
// kalau pemain jauh dari api. Kalah kalau Health habis (dingin /
// lapar / gigitan serigala). Menang kalau selamat 3 hari.
//
// SANITY CHECK (aturan user 07:33 WIB):
// 1. +Y UP, -Z FORWARD, +X RIGHT. Muka player menghadap -Z (spawn yaw 0).
// 2. Ground Contact: kaki player y = world.getGroundHeight; NPC +
//    serigala juga menapak tanah.
// 3. Kamera: render.js orbit-follow, belakang + atas player.
// 4. Anti-Stuck: world.collide() buat player + serigala (push-out).
// 5. UI: tengah layar KOSONG; kontrol bawah kiri (joystick) + bawah
//    kanan (tombol aksi min 60px, padding tepi 24px).
//
// Standar terkunci: Three.js r152 UMD vendor lokal, 0 URL eksternal,
// dt clamp 0.05, audio Web Audio prosedural, karakter v1 (characters.js)
// — karakter final dari user menyusul, JANGAN bikin karakter v2 lagi.

import { createWorld } from './world.js';
import { createRender } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRandom } from './random.js';
import { createTasya, createCaca, createNara, createKira } from './characters.js';
import { createCoconutPalmSystem } from './environment/pohon-kelapa.js';
import { createCoastalRockSystem } from './environment/batu-karang.js';
import { createTropicalGrassSystem } from './environment/rumput-tropis.js';
import { createIslandAnimals } from './environment/hewan-pulau.js';
import { createGhostSystem } from './ghosts.js';
import { createKuntilanakMerah } from './kuntilanak-merah.js';
import { createMangoGrove } from './pohon-mangga.js';
import { createRealisticPalmGrove } from './environment/pohon-kelapa-realistis.js';
import { createTasyaShelters } from './shelter.js';
import { applyShot } from './shots.js';
import { t, tCause, setLanguage, getLanguage } from './i18n.js';
import {
  STEP, DAY_SECONDS, DAY_FRACTION, DAYS_TO_WIN, PLAYER, COSTS,
  SAFE_RADIUS_FIRE, SAFE_RADIUS_FENCE, WOLF, FIRE, WEATHER, BEST_KEY,
} from './config.js';

const TAU = Math.PI * 2;

function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function $(id) { return document.getElementById(id); }

// ---------------------------------------------------------------------------
// Serigala — model prosedural + AI sederhana (kejar pemain, takut api).
// ---------------------------------------------------------------------------
function createWolf(THREE, rng) {
  const fur = new THREE.MeshStandardMaterial({ color: 0x4a4a52, roughness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x33333a, roughness: 0.9 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x220000, emissive: 0xff2200, emissiveIntensity: 1.6, roughness: 0.4,
  });
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  // Badan horizontal (muka -Z): silinder + dada + pinggul.
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.95, 10), fur);
  torso.rotation.x = Math.PI / 2;
  torso.position.y = 0.58;
  torso.castShadow = true;
  body.add(torso);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), fur);
  chest.position.set(0, 0.6, -0.42);
  chest.castShadow = true;
  body.add(chest);

  // Kepala + moncong + telinga + mata merah.
  const headG = new THREE.Group();
  headG.position.set(0, 0.78, -0.62);
  body.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), fur);
  head.castShadow = true;
  headG.add(head);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.26), dark);
  snout.position.set(0, -0.06, -0.26);
  headG.add(snout);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 6), dark);
    ear.position.set(s * 0.13, 0.22, 0.02);
    headG.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), eyeMat);
    eye.position.set(s * 0.09, 0.05, -0.19);
    headG.add(eye);
  }

  // Ekor (miring ke atas-belakang) + 4 kaki (pivot di atas buat trot).
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.5, 6), dark);
  tail.position.set(0, 0.68, 0.55);
  tail.rotation.x = 0.9;
  tail.castShadow = true;
  body.add(tail);
  const legs = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.16, 0.5, sz * 0.32);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.5, 6), dark);
    leg.position.y = -0.25;
    leg.castShadow = true;
    pivot.add(leg);
    body.add(pivot);
    legs.push(pivot);
  }

  let phase = rng() * TAU;
  const api = {
    group,
    radius: 0.7,
    biteCooldown: 0,
    fleeT: 0,
    update(rawDt, time, moving) {
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      if (moving) {
        phase += dt * 9;
        const s = Math.sin(phase);
        legs[0].rotation.x = s * 0.5;
        legs[3].rotation.x = s * 0.5;
        legs[1].rotation.x = -s * 0.5;
        legs[2].rotation.x = -s * 0.5;
        body.position.y = Math.abs(Math.cos(phase)) * 0.04;
      } else {
        const k = Math.min(1, dt * 6);
        for (const l of legs) l.rotation.x += (0 - l.rotation.x) * k;
        body.position.y = 0;
      }
      tail.rotation.z = Math.sin(time * 2.2 + phase) * 0.25;
      headG.rotation.y = Math.sin(time * 0.9 + phase) * 0.15;
      if (api.biteCooldown > 0) api.biteCooldown -= dt;
      if (api.fleeT > 0) api.fleeT -= dt;
    },
    dispose() {
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    },
  };
  return api;
}

// ---------------------------------------------------------------------------
// Boot game.
// ---------------------------------------------------------------------------
export function bootGame() {
  const THREE = window.THREE;
  const rng = createRandom(1337);
  const audio = createAudio();
  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');
  const shotMode = !!shotName;

  // ---------- Deteksi layar sentuh (dipakai juga buat optimasi HP) --------
  // Sama kayak deteksi di bawah (dipindah ke atas supaya jumlah objek
  // lingkungan bisa dikurangi di HP SEBELUM dibuat). Desktop: false.
  const IS_TOUCH = window.matchMedia('(pointer: coarse)').matches
    || 'ontouchstart' in window || navigator.maxTouchPoints > 0;

  // ---------- Dunia + render ----------
  const world = createWorld(THREE, { seed: 1337 });
  const render = createRender(THREE, {
    container: $('app'),
    floatLayer: $('float-layer'),
  });
  render.scene.add(world.group);

  // ---------- Lingkungan user (4 sistem, verbatim di src/environment/) ----
  // Snippet integrate-environment.js: init + gabung collider ke
  // world.collide(). Karakter TIDAK disentuh sama sekali.
  // getTerrainHeight = world.getGroundHeight, waterLevel 0 (sama kayak
  // world.js WATER_LEVEL), islandRadius ikut snippet (pulau r=52).
  // OPTIMASI HP: kurangi jumlah objek (draw call + segitiga) HANYA di HP —
  // palem 28->14, batu 36->18, kerikil 160->60, rumput 16000->4000 rumpun.
  // Desktop tetap RAME seperti semula. (Dipotong lagi 2026-12-02 karena
  // jalan masih patah-patah di HP user — FPS saat main masih rendah.)
  const envPalm = createCoconutPalmSystem(THREE, render.scene, {
    count: IS_TOUCH ? 14 : 28,
    getTerrainHeight: world.getGroundHeight,
    waterLevel: 0,
    islandRadius: 42,
  });
  const envRock = createCoastalRockSystem(THREE, render.scene, {
    boulderCount: IS_TOUCH ? 18 : 36,
    pebbleCount: IS_TOUCH ? 60 : 160,
    getTerrainHeight: world.getGroundHeight,
    waterLevel: 0,
    islandRadius: 44,
  });
  const envGrass = createTropicalGrassSystem(THREE, render.scene, {
    // RAME (user 2026-12-01 11:15-11:17 WIB): rumput PADAT LEBAT, jangan
    // jarang-jarang — 4200 -> 16000 rumpun (InstancedMesh = tetap 1 draw
    // call; mask densitas di sistem user meloloskan ~50-60%, jadi yang
    // tumbuh ~8-10 ribu rumpun menutupi tanah pulau).
    // OPTIMASI HP: 16000 -> 4000 rumpun (hemat ~180 ribu segitiga).
    clumpCount: IS_TOUCH ? 4000 : 16000,
    getTerrainHeight: world.getGroundHeight,
    waterLevel: 0,
    islandRadius: 38,
  });
  // Prune rumput di lingkaran api (r<3.2) supaya tidak tumbuh menembus
  // api unggun / menutupi NPC di sekitar api. Runtime di main.js —
  // file sistem user TIDAK diubah (cuma matriks instance di-nol-kan).
  {
    const gm = envGrass.mesh;
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q0 = new THREE.Quaternion();
    const s0 = new THREE.Vector3();
    let pruned = 0;
    let prunedPile = 0;
    const pile = world.woodPile; // Tumpukan Kayu Apung (world.js)
    for (let i = 0; i < gm.count; i += 1) {
      gm.getMatrixAt(i, m);
      p.setFromMatrixPosition(m);
      if (Math.hypot(p.x, p.z) < 3.2) {
        m.compose(p, q0.identity(), s0.set(0, 0, 0));
        gm.setMatrixAt(i, m);
        pruned += 1;
      } else if (pile && Math.hypot(p.x - pile.x, p.z - pile.z) < 3.4) {
        // Jangan tumbuh menembus tumpukan kayu / papan tanda.
        m.compose(p, q0.identity(), s0.set(0, 0, 0));
        gm.setMatrixAt(i, m);
        prunedPile += 1;
      }
    }
    gm.instanceMatrix.needsUpdate = true;
    console.log('[env] grass placed=' + gm.count + ' pruned-near-fire=' + pruned + ' pruned-near-pile=' + prunedPile);
  }
  const envAnimals = createIslandAnimals(THREE, render.scene, {
    // RAME (user 2026-12-01 11:15 WIB): hewan dibanyakin — kepiting
    // 8->12, kura-kura 4->6, camar 6->10, kupu-kupu 12->24. Hewan tidak
    // menyerang / tidak menghalangi jalan / tidak ubah aturan menang.
    crabCount: 12,
    tortoiseCount: 6,
    seagullCount: 10,
    butterflyCount: 24,
    getTerrainHeight: world.getGroundHeight,
    waterLevel: 0,
    islandRadius: 40,
  });
  // Gabung collider batang kelapa + batu karang ke world.collide().
  // Format world: {x, z, r}; format sistem user: {x, z, radius} — dinormalisasi.
  const worldColliders = [...envPalm.colliders, ...envRock.colliders];
  for (const c of worldColliders) {
    world.colliders.push({ x: c.x, z: c.z, r: c.radius });
  }

  // ---------- Gubuk Tasya: 2 gubuk A-frame buatan Tasya (shelter.js) ------
  // Sumber: kode user dev-harness/gubuk-user.html (verbatim, tidak diubah);
  // shelter.js = adaptasi (r152 lokal, 0 URL eksternal, 2 gubuk di-merge
  // jadi 8 mesh). Posisi di luar r=8 dari api (aturan world.js: tidak ada
  // obstacle tinggi di radius orbit kamera), pintu menghadap api.
  // Collider gabung ke world.collide() supaya pemain/serigala tidak
  // menembus gubuk.
  const tasyaShelters = createTasyaShelters(THREE, {
    scene: render.scene,
    getGroundHeight: world.getGroundHeight,
  });
  for (const c of tasyaShelters.colliders) world.colliders.push(c);
  // Dipan di dalam gubuk = tempat duduk (tombol C, mekanisme duduk sama
  // kayak batang di sekitar api — nearestSitSpot/doSit baca world.sitSpots).
  for (const s of tasyaShelters.sitSpots) world.sitSpots.push(s);

  // ---------- Karakter: Tasya playable + 3 NPC di sekitar api ------------
  const tasya = createTasya(THREE, { random: rng });
  const npcs = [
    { ch: createCaca(THREE, { random: rng }), angle: 0.0 },
    { ch: createNara(THREE, { random: rng }), angle: 2.8 },
    { ch: createKira(THREE, { random: rng }), angle: 5.6 },
  ];
  for (const n of npcs) {
    const x = Math.cos(n.angle) * 2.5;
    const z = Math.sin(n.angle) * 2.5;
    n.ch.group.position.set(x, world.getGroundHeight(x, z), z);
    n.ch.group.rotation.y = Math.atan2(x, z); // menghadap api
    render.scene.add(n.ch.group);
  }
  const player = {
    pos: new THREE.Vector3(world.spawnPoint.x, 0, world.spawnPoint.z),
    yaw: world.spawnPoint.yaw,
    moving: false,
    speed01: 0,
  };
  // Akumulator jarak tempuh buat SFX langkah kaki (audio.step tiap 2.4 unit).
  let stepAcc = 0;
  // Counter langkah buat verifikasi debug (getSteps) — bukan gameplay.
  let stepCount = 0;
  let lastStepSurface = 'grass';
  player.pos.y = world.getGroundHeight(player.pos.x, player.pos.z);
  tasya.group.position.copy(player.pos);
  tasya.group.rotation.y = player.yaw;
  render.scene.add(tasya.group);

  // ---------- State game ---------------------------------------------------
  const state = {
    mode: 'menu', // menu | playing | paused | won | lost
    day: 1,
    dayTime: DAY_SECONDS * 0.08, // pagi hari 1
    health: 100,
    warmth: 92,
    energy: 84,
    wood: 0,
    coconut: 0,
    jambu: 0,
    mangga: 0,
    fences: 0,
    gathered: 0,
    wolvesScared: 0,
    ghostsScared: 0,
    wolvesBitten: 0,
    sitting: false,
    sitSpot: null,
    sitPose: 0, // 0 berdiri .. 1 duduk (lerp)
    sitSeatY: 0, // permukaan kursi/log saat duduk (dipakai lerp turun-naik)
    hipDrop: 0, // tinggi pivot pinggul di atas origin grup (diukur runtime)
    gatherTarget: null,
    gatherProgress: 0,
    rainLevel: 0,
    rainTarget: 0,
    rainTimer: 0,
    rainActive: false,
    wind: WEATHER.windBase,
    nightSpawned: false,
    loseCause: '',
    muted: false,
    time: 0,
  };
  const wolves = [];
  const fenceMeshes = [];
  // Setan malam (Pocong, Kuntilanak, Tuyul — game/src/ghosts.js, adaptasi
  // kode user dev-harness/setan-user.html): keluar malam saja, mencar,
  // nyamperin kalau api mati (logika cermin serigala).
  const ghosts = createGhostSystem(THREE, rng, {
    scene: render.scene,
    getGroundHeight: (x, z) => world.getGroundHeight(x, z),
    collide: (p, r) => world.collide(p, r),
    isNight: () => isNight(),
    audio,
  });

  // Kuntilanak Merah + Pohon Jambu (game/src/kuntilanak-merah.js, adaptasi
  // kode user dev-harness/kuntilanak-merah-user.html): pohon PERMANEN di
  // pasir kanan api (8, 6); Kuntilanak Merah MALAM SAJA, duduk di dahan.
  // 7 buah jambu bisa dipetik (tahan E) — jatuh dulu baru kehitung.
  const kuntiRed = createKuntilanakMerah(THREE, {
    scene: render.scene,
    position: { x: 8, z: 6 },
    getGroundHeight: (x, z) => world.getGroundHeight(x, z),
    isNight: () => isNight(),
    addCollider: (x, z, r) => world.colliders.push({ x, z, r }),
  });

  // POHON KELAPA REALISTIS (kode user, 12 pohon — user 2026-12-01 14:48 WIB
  // "ambil pohon kelapanya sama jatuhnya" + "tambhin biar g sepi").
  // Tersebar r 9-20 dari api, hindari: tumpukan kayu, 2 gubuk, pohon jambu,
  // palem gubuk (world) + palem lingkungan (env). Kelapa jatuh jadi
  // collectible; pohon bisa ditebang (T, 3x) jadi 3 log kayu.
  const groveAvoid = [
    { x: 10, z: 0, r: 4 }, // tumpukan kayu apung
    { x: 5.2, z: -2.2, r: 3 }, // gubuk A
    { x: 2.2, z: -4.8, r: 3 }, // gubuk B
    { x: 8, z: 6, r: 3 }, // pohon jambu (Kuntilanak Merah)
    ...envPalm.colliders.map((c) => ({ x: c.x, z: c.z, r: c.radius + 2.5 })),
    ...(world.group.userData._palmData || []).map((p) => ({ x: p.x, z: p.z, r: 3 })),
  ];
  const grove = createRealisticPalmGrove(THREE, {
    scene: render.scene,
    count: 12,
    seed: 20261201,
    getGroundHeight: world.getGroundHeight,
    collectibles: world.collectibles,
    addCollider: (x, z, r) => world.colliders.push({ x, z, r }),
    onToast: toast,
    onFloatText: floatText,
    onShake: () => render.addShake(0.18),
    avoid: groveAvoid,
  });

  // POHON MANGGA (kode user, 5 pohon — user 2026-12-01 22:20 WIB "ambil
  // pohon mangga aja", koreksi: 4-5 pohon saja). Tersebar r 10-22 dari
  // api, hindari: tumpukan kayu, 2 gubuk, pohon jambu, palem gubuk
  // (world) + palem lingkungan (env) + palem realistis. Mangga bisa
  // dipetik (tahan E, jatuh dulu baru kehitung, pola jambu) +25 Energy.
  const mangoAvoid = [
    ...groveAvoid,
    ...grove.treePositions().map((p) => ({ x: p.x, z: p.z, r: 3.5 })),
  ];
  const mangoGrove = createMangoGrove(THREE, {
    scene: render.scene,
    count: 5,
    seed: 20261201,
    getGroundHeight: world.getGroundHeight,
    addCollider: (x, z, r) => world.colliders.push({ x, z, r }),
    avoid: mangoAvoid,
  });

  // ---------- Input ----------
  const input = createInput({
    dom: render.renderer.domElement,
    joyBase: $('joy-base'),
    joyKnob: $('joy-knob'),
    buttons: {
      // ID tombol UI user (btn-gather/btn-add-wood/btn-fan-fire/btn-build-fence/btn-sound).
      // Aksi utama punya DUA tombol: action bar + klaster sentuh kanan bawah
      // (btn-touch-*, cuma tampil di layar sentuh) — input.js menerima array.
      interact: [$('btn-gather'), $('btn-touch-gather')],
      stoke: [$('btn-add-wood'), $('btn-touch-stoke')],
      fan: $('btn-fan-fire'),
      sit: $('btn-sit'),
      eat: [$('btn-eat'), $('btn-touch-eat')],
      build: $('btn-build-fence'),
      pause: $('btn-pause'),
      mute: $('btn-sound'),
    },
  });

  // ---------- HUD helpers ---------------------------------------------------
  const hudCache = {};
  function setText(id, value) {
    if (hudCache[id] !== value) {
      hudCache[id] = value;
      const el = $(id);
      if (el) el.textContent = value;
    }
  }
  function setBar(id, pct) {
    const v = `${Math.max(0, Math.min(100, Math.round(pct)))}%`;
    if (hudCache[id] !== v) {
      hudCache[id] = v;
      const el = $(id);
      if (el) el.style.width = v;
    }
  }
  let toastTimer = null;
  function toast(msg, ms = 3500) {
    const el = $('toast');
    if (!el) return;
    const msgEl = $('toast-msg');
    if (msgEl) msgEl.textContent = msg;
    else el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms);
  }
  // Toast pickup ala UI user: 4 toast statis (disembunyikan), di-flash saat dapat item.
  let pickupToastTimer = null;
  function flashPickupToast(kind) {
    const el = $(`toast-${kind}`);
    if (!el) return;
    el.classList.add('show');
    clearTimeout(pickupToastTimer);
    pickupToastTimer = setTimeout(() => {
      for (const k of ['wood', 'coconut', 'guava', 'mango']) {
        const t = $(`toast-${k}`);
        if (t) t.classList.remove('show');
      }
    }, 2200);
  }
  function floatText(text, worldPos, cls = '') {
    render.spawnFloatText(text, worldPos, cls);
  }

  function dayT() { return state.dayTime / DAY_SECONDS; }
  function isNight() { return dayT() >= DAY_FRACTION; }
  function sunElev() {
    // 0..1 siang (sinus naik-turun), malam negatif.
    const t = dayT();
    if (t < DAY_FRACTION) return Math.sin(Math.PI * (t / DAY_FRACTION));
    return -Math.sin(Math.PI * ((t - DAY_FRACTION) / (1 - DAY_FRACTION)));
  }
  function clockLabel() {
    // Jam 06:00 (fajar) .. 06:00 besok: dayT 0 = 06:00, 1 = 06:00+24j.
    const mins = Math.floor(dayT() * 24 * 60);
    const h = (6 + Math.floor(mins / 60)) % 24;
    const m = mins % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  // ---------- Cuaca ----------------------------------------------------------
  function rollWeatherForDay() {
    if (shotMode) return; // shot: cuaca diatur manual, jangan acak
    if (rng() < WEATHER.rainChancePerDay) {
      state.rainTimer = 10 + rng() * 60; // mulai hujan di tengah hari
      state.rainDuration = WEATHER.rainDurationMin
        + rng() * (WEATHER.rainDurationMax - WEATHER.rainDurationMin);
    } else {
      state.rainTimer = -1;
    }
  }
  rollWeatherForDay();

  // ---------- Serigala -------------------------------------------------------
  function spawnWolves(n) {
    const fireLit = world.campfire.isLit();
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU + rng() * 0.8;
      const w = createWolf(THREE, rng);
      const x = Math.cos(a) * WOLF.spawnDistance;
      const z = Math.sin(a) * WOLF.spawnDistance;
      w.group.position.set(x, world.getGroundHeight(x, z), z);
      render.scene.add(w.group);
      wolves.push(w);
    }
    if (n > 0) {
      audio.howl();
      toast(t('toast.wolves'));
    }
  }
  function removeWolves() {
    for (const w of wolves) {
      render.scene.remove(w.group);
      w.dispose();
    }
    wolves.length = 0;
  }

  // ---------- Pagar (build) ---------------------------------------------------
  function buildFence() {
    if (state.mode !== 'playing') return;
    if (state.fences >= 4) { toast(t('toast.fenceDone')); return; }
    if (state.wood < COSTS.fence.wood) { toast(t('toast.fenceNeedWood')); return; }
    const dFire = Math.hypot(player.pos.x, player.pos.z);
    if (dFire > 6) { toast(t('toast.fenceNearFire')); return; }
    state.wood -= COSTS.fence.wood;
    const idx = state.fences;
    const ang = (idx * Math.PI) / 2 + Math.PI / 8;
    const fx = Math.cos(ang) * 4.5;
    const fz = Math.sin(ang) * 4.5;
    const fy = world.getGroundHeight(fx, fz);
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x8a6b44, roughness: 0.9 });
    for (const tilt of [-0.5, 0.5]) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.6, 8), mat);
      log.rotation.z = tilt;
      log.position.y = 0.55;
      log.castShadow = true;
      g.add(log);
    }
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 6), mat);
    post.position.y = 0.55;
    post.castShadow = true;
    g.add(post);
    g.position.set(fx, fy, fz);
    g.rotation.y = -ang + Math.PI / 2;
    render.scene.add(g);
    fenceMeshes.push(g);
    state.fences += 1;
    audio.build();
    render.addShake(0.15);
    floatText(t('float.fenceBuilt'), new THREE.Vector3(fx, fy + 1.2, fz), 'good');
    toast(t('toast.fenceBuilt', { n: state.fences }));
  }

  // ---------- Aksi -------------------------------------------------------------
  function nearestCollectible() {
    let best = null;
    let bestD = PLAYER.gatherRange;
    for (const c of world.collectibles) {
      if (c.taken) continue;
      const d = Math.hypot(c.x - player.pos.x, c.z - player.pos.z);
      if (d < bestD) { bestD = d; best = c; }
    }
    // Jambu di pohon jambu (jatuh dulu baru kehitung) — jarak 2D juga.
    // Buah di pohon (jambu/mangga/kelapa): radius kumpul lebih longgar
    // (3.6) daripada collectible tanah (2.6) — buah menggantung di tajuk,
    // dari sisi jauh batang jaraknya bisa > 2.6 (user 2026-12-02 "ambil
    // buah g bisa"). Tetap kalah sama target yang lebih dekat (bestD).
    const g = kuntiRed.nearestGuava(player.pos, best ? bestD : 3.6);
    if (g) { best = g; bestD = Math.hypot(g.x - player.pos.x, g.z - player.pos.z); }
    // Mangga di pohon mangga (jatuh dulu baru kehitung, pola jambu).
    const m = mangoGrove.nearestMango(player.pos, best ? bestD : 3.6);
    if (m) { best = m; bestD = Math.hypot(m.x - player.pos.x, m.z - player.pos.z); }
    // Pohon kelapa realistis: tahan E dekat pohon berdiri = petik 1 kelapa
    // (jatuh dulu ke pasir, baru diambil tahan E).
    const s = grove.nearestShakableTree(player.pos, best ? bestD : 3.6);
    if (s) { best = s; bestD = Math.hypot(s.x - player.pos.x, s.z - player.pos.z); }
    return best;
  }
  function nearestSitSpot() {
    let best = null;
    let bestD = 1.4;
    for (const s of world.sitSpots) {
      const d = Math.hypot(s.x - player.pos.x, s.z - player.pos.z);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best;
  }

  function doStoke() {
    if (state.mode !== 'playing' || state.sitting) return;
    const dFire = Math.hypot(player.pos.x, player.pos.z);
    if (dFire > 4) { toast(t('toast.nearFire')); return; }
    if (state.wood <= 0) { toast(t('toast.noWood')); return; }
    if (!world.campfire.stoke(1)) { toast(t('toast.fuelFull')); return; }
    state.wood -= 1;
    audio.build();
    floatText(t('float.fuel'), new THREE.Vector3(0, 1.6, 0), 'good');
  }
  function doFan() {
    if (state.mode !== 'playing' || state.sitting) return;
    const dFire = Math.hypot(player.pos.x, player.pos.z);
    if (dFire > 5) { toast(t('toast.nearFire')); return; }
    if (!world.campfire.fan()) { toast(t('toast.fireOut')); return; }
    audio.click();
    render.addShake(0.12);
    // Kipas api mengusir serigala dalam 10m.
    let scared = 0;
    for (const w of wolves) {
      const d = Math.hypot(w.group.position.x, w.group.position.z);
      if (d < 10) { w.fleeT = 3; scared += 1; }
    }
    if (scared > 0) {
      state.wolvesScared += scared;
      floatText(t('float.wolvesFlee'), new THREE.Vector3(0, 2, 0), 'good');
    }
    // Kipas api juga mengusir setan dalam 10m (logika sama).
    const scaredG = ghosts.scareNearFire(10);
    if (scaredG > 0) {
      state.ghostsScared += scaredG;
      floatText(t('float.ghostsFlee'), new THREE.Vector3(0, 2.6, 0), 'good');
    }
  }
  function doEat() {
    if (state.mode !== 'playing') return;
    if (state.coconut <= 0 && state.jambu <= 0 && state.mangga <= 0) { toast(t('toast.noFruit')); return; }
    if (state.energy >= 100) { toast(t('toast.energyFull')); return; }
    // Kelapa dulu (+30); kalau habis, jambu (+20); kalau habis, mangga (+25).
    if (state.coconut > 0) {
      state.coconut -= 1;
      state.energy = Math.min(100, state.energy + 30);
      audio.eat();
      floatText(t('float.energy', { n: 30 }), tasya.group.position.clone().add(new THREE.Vector3(0, 2, 0)), 'good');
    } else if (state.jambu > 0) {
      state.jambu -= 1;
      state.energy = Math.min(100, state.energy + 20);
      audio.eat();
      floatText(t('float.energy', { n: 20 }), tasya.group.position.clone().add(new THREE.Vector3(0, 2, 0)), 'good');
    } else {
      state.mangga -= 1;
      state.energy = Math.min(100, state.energy + 25);
      audio.eat();
      floatText(t('float.energy', { n: 25 }), tasya.group.position.clone().add(new THREE.Vector3(0, 2, 0)), 'good');
    }
  }
  // Tinggi pivot pinggul di atas origin grup (kaki) — diukur RUNTIME saat
  // pertama duduk (bukan tebakan): probe 2026-12-02 mengukur 0,903.
  // Dipakai buat nurunin badan pas duduk supaya pantat nempel di log.
  function measureHipDrop() {
    const legs = tasya.legs || [tasya.group.children[1], tasya.group.children[2]];
    const leg = legs && legs[0];
    if (leg && leg.isGroup) {
      tasya.group.updateMatrixWorld(true);
      const v = new THREE.Vector3();
      leg.getWorldPosition(v);
      const d = v.y - tasya.group.position.y;
      if (d > 0.3 && d < 1.2) return Math.round(d * 1000) / 1000;
    }
    return 0.9; // fallback = hasil ukur probe
  }
  function doSit() {
    if (state.mode !== 'playing') return;
    if (state.sitting) {
      state.sitting = false;
      state.sitSpot = null;
      // Berdiri: kembalikan Y pemain ke tanah — sebelumnya Y ketahan di
      // tinggi kursi (0,45 di atas tanah) sampai pemain jalan (bug).
      player.pos.y = world.getGroundHeight(player.pos.x, player.pos.z);
      toast(t('toast.standUp'));
      return;
    }
    const spot = nearestSitSpot();
    if (!spot) { toast(t('toast.sitLog')); return; }
    if (!state.hipDrop) state.hipDrop = measureHipDrop();
    state.sitting = true;
    state.sitSpot = spot;
    state.sitSeatY = spot.y;
    player.pos.set(spot.x, spot.y, spot.z);
    player.yaw = spot.yaw;
    tasya.group.position.copy(player.pos);
    tasya.group.rotation.y = player.yaw;
    audio.click();
    toast(t('toast.sitting'));
  }

  input.onAction = (name) => {
    if (name === 'pause') {
      if (state.mode === 'playing') pauseGame();
      else if (state.mode === 'paused') resumeGame();
      return;
    }
    if (name === 'mute') {
      state.muted = audio.toggleMute();
      grove.setMuted(state.muted);
      setText('btn-mute-label', state.muted ? t('act.muted') : t('act.sound'));
      setText('pause-sound-status', state.muted ? 'OFF' : 'ON');
      const ps = $('pause-sound-status');
      if (ps) ps.classList.toggle('sound-status-on', !state.muted);
      return;
    }
    if (state.mode !== 'playing') return;
    if (name === 'stoke') doStoke();
    else if (name === 'fan') doFan();
    else if (name === 'eat') doEat();
    else if (name === 'sit') doSit();
    else if (name === 'build') buildFence();
    else if (name === 'chop') doChop();
  };

  // Tebang pohon kelapa realistis terdekat (T, 3x sampai tumbang).
  function doChop() {
    if (state.mode !== 'playing' || state.sitting) return;
    const result = grove.chopNearest(player.pos);
    if (result === 'none') {
      toast(t('toast.chopNear'));
    } else if (result === 'already_fallen') {
      toast(t('toast.treeFallen'));
    }
  }

  // ---------- Mode / overlay ---------------------------------------------------
  // UI user: layar dikontrol radio CSS (#state-*) — JS cukup mencentang radio
  // yang sesuai; CSS yang menampilkan/menyembunyikan layar + meredupkan HUD.
  const SCREEN_RADIO = {
    'menu-overlay': 'state-start',
    'pause-overlay': 'state-pause',
    'win-overlay': 'state-win',
    'lose-overlay': 'state-lose',
  };
  function showOnly(id) {
    const radio = $(id ? SCREEN_RADIO[id] : 'state-hud');
    if (radio) radio.checked = true;
  }
  function startGame() {
    audio.unlock();
    state.mode = 'playing';
    // Kamera kembali follow pemain (mode menu mematikan follow).
    render.orbit.follow = true;
    render.orbit.target.set(player.pos.x, player.pos.y + 0.8, player.pos.z);
    render.orbit.dist = 6.4;
    showOnly(null);
    toast(t('toast.day1'));
    audio.dayChime();
  }
  function pauseGame() {
    if (state.mode !== 'playing') return;
    state.mode = 'paused';
    showOnly('pause-overlay');
  }
  function resumeGame() {
    if (state.mode !== 'paused') return;
    state.mode = 'playing';
    showOnly(null);
  }
  function score() {
    return (state.day - 1) * 150 + state.gathered * 10 + state.wolvesScared * 25 + state.ghostsScared * 25 + state.fences * 15;
  }
  function endGame(won, cause) {
    state.mode = won ? 'won' : 'lost';
    state.loseCause = cause || '';
    removeWolves();
    ghosts.remove();
    const best = Number(window.localStorage.getItem(BEST_KEY) || 0);
    const sc = score();
    if (sc > best) window.localStorage.setItem(BEST_KEY, String(sc));
    if (won) {
      audio.win();
      setText('win-days', `${DAYS_TO_WIN}`);
      setText('win-score', `${sc}`);
      showOnly('win-overlay');
    } else {
      audio.lose();
      setText('lose-cause', tCause(cause));
      setText('lose-days', `${state.day}`);
      setText('lose-score', `${sc}`);
      showOnly('lose-overlay');
    }
  }
  function restartGame() {
    // Reset penuh tanpa reload: state + dunia + api + inventory.
    state.day = 1;
    state.dayTime = DAY_SECONDS * 0.08;
    state.health = 100; state.warmth = 92; state.energy = 84;
    state.wood = 0; state.coconut = 0; state.jambu = 0; state.mangga = 0; state.fences = 0;
    state.gathered = 0; state.wolvesScared = 0; state.ghostsScared = 0; state.wolvesBitten = 0;
    state.sitting = false; state.sitSpot = null; state.sitPose = 0; state.sitSeatY = 0;
    state.gatherTarget = null; state.gatherProgress = 0;
    state.rainLevel = 0; state.rainTarget = 0; state.rainActive = false;
    state.nightSpawned = false; state.loseCause = '';
    removeWolves();
    ghosts.remove();
    for (const f of fenceMeshes) render.scene.remove(f);
    fenceMeshes.length = 0;
    world.respawnCollectibles();
    world.campfire.setFuel(FIRE.startFuel);
    player.pos.set(world.spawnPoint.x, 0, world.spawnPoint.z);
    player.pos.y = world.getGroundHeight(player.pos.x, player.pos.z);
    player.yaw = world.spawnPoint.yaw;
    tasya.group.position.copy(player.pos);
    tasya.group.rotation.y = player.yaw;
    render.orbit.follow = true;
    rollWeatherForDay();
    startGame();
  }

  const btnStart = $('btn-start');
  if (btnStart) btnStart.addEventListener('click', startGame);
  const btnResume = $('btn-resume');
  if (btnResume) btnResume.addEventListener('click', resumeGame);
  for (const id of ['btn-restart-pause', 'btn-again-win', 'btn-again-lose']) {
    const b = $(id);
    if (b) b.addEventListener('click', restartGame);
  }
  const btnMenuPause = $('btn-menu-pause');
  if (btnMenuPause) {
    btnMenuPause.addEventListener('click', () => {
      state.mode = 'menu';
      restartGameSilent();
      showOnly('menu-overlay');
    });
  }
  function restartGameSilent() {
    state.day = 1;
    state.dayTime = DAY_SECONDS * 0.08;
    state.health = 100; state.warmth = 92; state.energy = 84;
    state.wood = 0; state.coconut = 0; state.jambu = 0; state.mangga = 0; state.fences = 0;
    state.gathered = 0; state.wolvesScared = 0; state.ghostsScared = 0; state.wolvesBitten = 0;
    state.sitting = false; state.sitSpot = null; state.sitPose = 0; state.sitSeatY = 0;
    state.gatherTarget = null; state.gatherProgress = 0;
    state.rainLevel = 0; state.rainTarget = 0; state.rainActive = false;
    state.nightSpawned = false;
    removeWolves();
    ghosts.remove();
    for (const f of fenceMeshes) render.scene.remove(f);
    fenceMeshes.length = 0;
    world.respawnCollectibles();
    world.campfire.setFuel(FIRE.startFuel);
    player.pos.set(world.spawnPoint.x, 0, world.spawnPoint.z);
    player.pos.y = world.getGroundHeight(player.pos.x, player.pos.z);
    player.yaw = world.spawnPoint.yaw;
    tasya.group.position.copy(player.pos);
    tasya.group.rotation.y = player.yaw;
    render.orbit.follow = true;
  }
  // Skor terbaik di layar Start — helper supaya bisa diterjemahkan ulang saat
  // bahasa diganti (dipanggil juga dari toggle #btn-lang).
  function refreshMenuBest() {
    const b = Number(window.localStorage.getItem(BEST_KEY) || 0);
    setText('menu-best', b > 0 ? t('menu.best', { n: b }) : t('menu.noBest'));
  }
  refreshMenuBest();

  // ---------- Update utama -------------------------------------------------------
  const clock = new THREE.Clock();
  let fpsFrames = 0;
  let fpsTime = 0;
  let fps = 0;

  function updatePlaying(dt) {
    // --- Waktu: hari berjalan (beku di shot mode) ---
    if (!shotMode) {
      state.dayTime += dt;
      if (state.dayTime >= DAY_SECONDS) {
        state.dayTime -= DAY_SECONDS;
        state.day += 1;
        state.nightSpawned = false;
        removeWolves();
        ghosts.remove(); // fajar: setan hilang (keluar malam saja)
        world.respawnCollectibles();
        kuntiRed.respawnGuavas(); // fajar: jambu tumbuh lagi
        mangoGrove.respawnMangoes(); // fajar: mangga tumbuh lagi
        grove.regrowFallen(); // fajar: pohon kelapa tumbang tumbuh lagi
        rollWeatherForDay();
        if (state.day > DAYS_TO_WIN) {
          endGame(true);
          return;
        }
        audio.dayChime();
        toast(t('toast.dayN', { d: state.day, total: DAYS_TO_WIN }));
      }
    }

    // --- Malam: serigala + setan datang sekali tiap malam ---
    if (isNight() && !state.nightSpawned) {
      state.nightSpawned = true;
      spawnWolves(WOLF.nightCount);
      ghosts.spawn(3); // Pocong, Kuntilanak, Tuyul — mencar dari serigala
      audio.nightFall();
      audio.startNightDrone();
    }
    if (!isNight()) audio.stopNightDrone();

    // --- Cuaca: hujan terjadwal + angin ---
    if (!shotMode) {
      if (state.rainTimer > 0) {
        state.rainTimer -= dt;
        if (state.rainTimer <= 0) {
          state.rainActive = true;
          state.rainTimer = -(state.rainDuration || 30);
          toast(t('toast.rainStart'));
        }
      } else if (state.rainTimer < 0) {
        state.rainTimer += dt;
        if (state.rainTimer >= 0) {
          state.rainActive = false;
          state.rainTimer = -1;
          toast(t('toast.rainStop'));
        }
      }
      state.wind = WEATHER.windBase
        + WEATHER.windGust * Math.sin(state.time * 0.23)
        + (state.rainActive ? 0.25 : 0);
    }
    const rainTarget = state.rainActive ? 0.85 : 0;
    state.rainLevel += (rainTarget - state.rainLevel) * Math.min(1, dt * 0.5);
    render.setRain(state.rainLevel);
    audio.setRainLevel(state.rainLevel);
    audio.setWindLevel(Math.abs(state.wind));

    // --- Gerak pemain (duduk = diam) ---
    const mv = input.moveVec();
    let moving = false;
    if (!state.sitting && mv.active) {
      const sp = PLAYER.speed * dt;
      const sin = Math.sin(render.orbit.theta);
      const cos = Math.cos(render.orbit.theta);
      const vx = mv.x * cos + mv.y * sin;
      const vz = -mv.x * sin + mv.y * cos;
      player.pos.x += vx * sp;
      player.pos.z += vz * sp;
      player.yaw = Math.atan2(-vx, -vz);
      world.collide(player.pos, PLAYER.radius);
      player.pos.y = world.getGroundHeight(player.pos.x, player.pos.z);
      moving = true;
      player.speed01 = Math.min(1, Math.hypot(mv.x, mv.y));
      // SFX langkah kaki: tiap 2.4 unit jalan (~0.32 dtk di speed penuh),
      // timbre ikut permukaan (pasir vs rumput). Diam = tidak ada langkah.
      stepAcc += sp;
      if (stepAcc >= 2.4) {
        stepAcc -= 2.4;
        const surf = world.getSurface(player.pos.x, player.pos.z);
        audio.step(surf);
        stepCount += 1;
        lastStepSurface = surf;
      }
    } else {
      player.speed01 = 0;
    }
    tasya.group.position.copy(player.pos);
    tasya.group.rotation.y = player.yaw;
    tasya.update(dt, state.time, { moving, speed: player.speed01 });

    // --- Pose duduk (lerp halus, tidak kaku) ---
    const targetPose = state.sitting ? 1 : 0;
    state.sitPose += (targetPose - state.sitPose) * Math.min(1, dt * 6);
    if (state.sitPose > 0.01) {
      // Pivot kaki: kode user Tasya diekspos adapter sebagai tasya.legs
      // (pivot kaki kiri+kanan di hips); fallback v1 characters.js:
      // children[0] = bodyGroup, lalu pivot kaki kiri + kanan.
      const legs = tasya.legs || [tasya.group.children[1], tasya.group.children[2]];
      const legL = legs[0];
      const legR = legs[1];
      // TANDA BEND (dikunci, user 2026-12-02 01:12 "duduknya kebalik"):
      // karakter menghadap -Z, kaki menggantung -Y dari pivot hips tanpa
      // rotasi dasar — rotation.x POSITIF mengayun paha ke DEPAN (-Z, ke
      // arah api). Dulu -1.35: paha mengayun ke BELAKANG (+Z), jadi duduk
      // kebalik. +1.35: paha horizontal ke depan, lutut ke arah api.
      const bend = 1.35 * state.sitPose;
      if (legL && legL.isGroup) legL.rotation.x = bend;
      if (legR && legR.isGroup) legR.rotation.x = bend;
    }
    // --- Duduk NEMPEL di kayu (user 2026-12-02 02:24 "duduknya seperti
    // terbang"): spot.y = permukaan log/dipan, tapi origin grup = level
    // kaki saat berdiri; pivot pinggul ~0,90 di atas origin (diukur
    // runtime di doSit) — tanpa drop ini pantat melayang ~0,89 di atas
    // log (ukur probe 2026-12-02). Turunkan origin sebesar hipDrop *
    // sitPose (lerp halus ikut animasi duduk): pinggul mendarat tepat di
    // permukaan kursi; saat berdiri (sitPose -> 0) origin kembali ke
    // tanah tanpa lompatan. sitSeatY sengaja TIDAK dihapus pas berdiri —
    // lerp balik butuh nilai kursi lama sampai sitPose habis.
    if (state.sitPose > 0.001) {
      const drop = state.hipDrop || 0.9;
      const groundY = world.getGroundHeight(player.pos.x, player.pos.z);
      const seatY = state.sitSeatY || groundY;
      tasya.group.position.y = groundY + (seatY - drop - groundY) * state.sitPose;
    }

    // --- Kamera: drag + wheel + follow ---
    const look = input.consumeLook();
    if (look.dx !== 0 || look.dy !== 0) {
      render.orbit.theta -= look.dx * 0.006;
      render.orbit.phi = clamp(render.orbit.phi - look.dy * 0.005, 0.25, 1.45);
    }
    const wheel = input.consumeWheel();
    if (wheel !== 0) {
      render.orbit.dist = clamp(render.orbit.dist + wheel * 0.02, 2.2, 60);
    }
    if (render.orbit.follow) render.followTarget(player.pos, dt);

    // --- Kumpul (tahan E / Space di dekat collectible) ---
    const gatherHeld = input.isDown('e') || input.isDown(' ');
    const near = nearestCollectible();
    if (!state.sitting && gatherHeld && near) {
      if (state.gatherTarget !== near) {
        state.gatherTarget = near;
        state.gatherProgress = 0;
      }
      state.gatherProgress += dt / PLAYER.gatherSeconds;
      if (state.gatherProgress >= 1) {
        if (near.kind === 'palm-shake') {
          // Petik kelapa: 1 kelapa lepas dari mahkota + JATUH ke pasir
          // (fisika kode user), lalu diambil tahan E seperti kelapa biasa.
          if (grove.shakeTree(near.id)) {
            audio.pickup();
            floatText(t('float.coconutFell'), new THREE.Vector3(near.x, 2, near.z), 'good');
            toast(t('toast.coconutFell'));
          }
        } else if (near.kind === 'guava') {
          // Jambu: lepas dari pohon, JATUH ke tanah, baru kehitung.
          kuntiRed.pickGuava(near.id, (landPos) => {
            state.jambu += 1;
            state.gathered += 1;
            audio.pickup();
            flashPickupToast('guava');
            floatText(t('float.guava'), new THREE.Vector3(landPos.x, landPos.y + 0.8, landPos.z), 'good');
          });
        } else if (near.kind === 'mango') {
          // Mangga: lepas dari pohon, JATUH ke tanah, baru kehitung.
          mangoGrove.pickMango(near.id, (landPos) => {
            state.mangga += 1;
            state.gathered += 1;
            audio.pickup();
            flashPickupToast('mango');
            floatText(t('float.mango'), new THREE.Vector3(landPos.x, landPos.y + 0.8, landPos.z), 'good');
          });
        } else {
          world.takeCollectible(near.id);
          if (near.kind === 'wood') state.wood += 1;
          else state.coconut += 1;
          state.gathered += 1;
          audio.pickup();
          flashPickupToast(near.kind === 'wood' ? 'wood' : 'coconut');
          floatText(
            near.kind === 'wood' ? t('float.wood') : t('float.coconut'),
            new THREE.Vector3(near.x, near.y + 0.8, near.z),
            'good',
          );
        }
        state.gatherTarget = null;
        state.gatherProgress = 0;
      }
    } else {
      state.gatherProgress = Math.max(0, state.gatherProgress - dt * 2);
      if (!gatherHeld) state.gatherTarget = null;
    }

    // --- Warmth / Energy / Health ---
    const fire = world.campfire;
    const fireLit = fire.isLit();
    const dFire = Math.hypot(player.pos.x, player.pos.z);
    const nearFire = dFire < 4.5;
    if (nearFire && fireLit) {
      state.warmth = Math.min(100, state.warmth + 8 * dt);
    } else {
      const drain = (isNight() ? 1.5 : 0.4) * (1 + state.rainLevel);
      state.warmth = Math.max(0, state.warmth - drain * dt);
    }
    state.energy = Math.max(0, state.energy - PLAYER.hungerDrainPerSecond * dt);
    if (state.sitting && fireLit) {
      state.energy = Math.min(100, state.energy + 3 * dt); // istirahat di dekat api
    }
    if (state.warmth <= 0 && isNight()) {
      state.health -= FIRE.coldDamagePerSecond * dt;
      if (Math.floor(state.time * 2) !== Math.floor((state.time - dt) * 2)) {
        floatText(t('float.freezing'), tasya.group.position.clone().add(new THREE.Vector3(0, 2.2, 0)), 'bad');
      }
    }
    if (state.energy <= 0) {
      state.health -= PLAYER.starveDamagePerSecond * dt;
    }
    if (nearFire && fireLit && state.health < 100 && state.warmth > 20) {
      state.health = Math.min(100, state.health + PLAYER.campfireHealPerSecond * dt);
    }
    if (state.health <= 0) {
      state.health = 0;
      endGame(false, state.warmth <= 0
        ? 'The fire died and the cold night defeated you.'
        : state.energy <= 0
          ? 'You starved.'
          : 'The wolves defeated you.');
      return;
    }

    // --- Serigala AI ---
    const safeR = Math.max(
      fireLit ? SAFE_RADIUS_FIRE : 0,
      state.fences >= 2 ? SAFE_RADIUS_FENCE : 0,
    );
    for (const w of wolves) {
      const wp = w.group.position;
      const dP = Math.hypot(wp.x - player.pos.x, wp.z - player.pos.z);
      const dF = Math.hypot(wp.x, wp.z);
      let tx = player.pos.x - wp.x;
      let tz = player.pos.z - wp.z;
      let speed = WOLF.speed;
      let movingW = true;
      if (w.fleeT > 0) {
        // Kabur dari api (habis dikipas).
        tx = wp.x; tz = wp.z;
        speed = 6;
      } else if (fireLit && dF < safeR) {
        // Takut api/pagar: mundur ke tepi zona aman.
        tx = wp.x; tz = wp.z;
        speed = WOLF.speed * 0.8;
      } else if (dP < 1.2) {
        movingW = false; // sudah dekat, bersiap gigit
      }
      const len = Math.hypot(tx, tz);
      if (movingW && len > 0.01) {
        const step = speed * dt;
        wp.x += (tx / len) * step;
        wp.z += (tz / len) * step;
        w.group.rotation.y = Math.atan2(-(tx / len), -(tz / len));
        world.collide(wp, 0.5);
        wp.y = world.getGroundHeight(wp.x, wp.z);
      }
      // Gigit kalau dekat + cooldown habis.
      if (dP < WOLF.attackRange && w.biteCooldown <= 0 && w.fleeT <= 0) {
        w.biteCooldown = WOLF.biteCooldown;
        state.health -= WOLF.biteDamage;
        state.wolvesBitten += 1;
        audio.hurt();
        render.addShake(0.5);
        floatText(`-${WOLF.biteDamage}`, tasya.group.position.clone().add(new THREE.Vector3(0, 2, 0)), 'bad');
        // Knockback: dorong pemain menjauh dari serigala.
        const kx = player.pos.x - wp.x;
        const kz = player.pos.z - wp.z;
        const kl = Math.hypot(kx, kz) || 1;
        player.pos.x += (kx / kl) * 1.5;
        player.pos.z += (kz / kl) * 1.5;
        world.collide(player.pos, PLAYER.radius);
        player.pos.y = world.getGroundHeight(player.pos.x, player.pos.z);
        if (state.health <= 0) {
          state.health = 0;
          endGame(false, 'The wolves defeated you.');
          return;
        }
      }
      w.update(dt, state.time, movingW);
    }

    // --- Setan malam (Pocong, Kuntilanak, Tuyul): AI cermin serigala ---
    // Api mati -> nyamperin pemain; api menyala/pagar -> menjaga jarak;
    // kipas -> kabur. Sentuhan = hawa dingin (-6 Warmth, cooldown 2 dtk).
    ghosts.update(dt, state.time, {
      playerPos: player.pos,
      fireLit,
      safeR,
      onChill: (kind, pos) => {
        state.warmth = Math.max(0, state.warmth - 6);
        audio.hurt();
        floatText(t('float.bitingCold'), pos.clone().add(new THREE.Vector3(0, 2, 0)), 'bad');
      },
    });

    // --- Dunia + api + audio ambience ---
    world.update(dt, state.time, { wind: state.wind, rain: state.rainLevel });
    kuntiRed.update(dt, state.time); // goyang dahan + jatuh jambu + siang/malam
    mangoGrove.update(dt, state.time); // goyang tajuk + jatuh mangga
    grove.update(dt, state.time); // palem realistis: goyang + kelapa jatuh + tebang
    audio.setFireLevel(fire.getIntensity());
    render.setDaylight(sunElev());

    // --- NPC idle ---
    for (const n of npcs) n.ch.update(dt, state.time, { moving: false });

    updateHUD(dt);
  }

  function updateHUD(dt) {
    const fire = world.campfire;
    // ID UI user: #hud-day isinya "1/3" (label "Day" terpisah), #hud-clock isinya
    // jam saja (label Day/Night terpisah di #hud-clock-label).
    setText('hud-day', `${state.day}/${DAYS_TO_WIN}`);
    setText('hud-clock-label', isNight() ? t('hud.night') : t('hud.day'));
    setText('hud-clock', clockLabel());
    setText('hud-weather', state.rainLevel > 0.3 ? t('hud.rain') : state.wind > 0.5 ? t('hud.windy') : t('hud.clear'));
    setBar('health-fill', state.health);
    setBar('warmth-fill', state.warmth);
    setBar('energy-fill', state.energy);
    setBar('fuel-fill', fire.getFuel());
    setText('res-wood', `${state.wood}`);
    setText('res-coconut', `${state.coconut}`);
    setText('res-guava', `${state.jambu}`);
    setText('res-mango', `${state.mangga}`);
    setText('res-fence', `${state.fences}/4`);
    setText('res-score', `${score()}`);
    setText('fire-state', fire.isLit() ? t('hud.fireLit') : t('hud.fireOut'));

    // Prompt interaksi UI user: struktur tetap (ikon + keycap + label),
    // JS hanya mengisi keycap, label, dan ikon yang tampil.
    const promptEl = $('interaction-prompt');
    const gatherEl = $('gather-bar');
    const fillEl = $('gather-fill');
    const near = state.gatherTarget || nearestCollectible();
    const sit = nearestSitSpot();
    const promptKinds = ['wood', 'coconut', 'guava', 'mango'];
    function setPrompt(key, label, kind) {
      if (!promptEl) return;
      promptEl.style.display = 'flex';
      setText('prompt-keycap', key);
      setText('prompt-action-label', label);
      for (const k of promptKinds) {
        const ic = $(`prompt-icon-${k}`);
        if (ic) ic.style.display = k === kind ? '' : 'none';
      }
    }
    if (state.mode === 'playing' && !state.sitting && near) {
      const kind = near.kind === 'wood' ? 'wood'
        : near.kind === 'guava' ? 'guava'
        : near.kind === 'mango' ? 'mango'
        : 'coconut';
      setPrompt('E', kind === 'wood' ? t('prompt.gatherWood')
        : kind === 'guava' ? t('prompt.pickGuava')
        : kind === 'mango' ? t('prompt.pickMango')
        : t('prompt.pickCoconut'), kind);
    } else if (state.mode === 'playing' && !state.sitting && sit) {
      setPrompt('C', t('prompt.sit'), null);
    } else if (promptEl) {
      promptEl.style.display = 'none';
    }
    if (gatherEl && fillEl) {
      if (state.gatherProgress > 0.01) {
        gatherEl.style.display = 'block';
        fillEl.style.width = `${Math.round(state.gatherProgress * 100)}%`;
      } else {
        gatherEl.style.display = 'none';
      }
    }

    // Tombol aksi: sorot yang sedang bisa dipakai.
    const dFire = Math.hypot(player.pos.x, player.pos.z);
    const canStoke = dFire < 4 && state.wood > 0;
    const canFan = dFire < 5 && world.campfire.isLit();
    const canEat = (state.coconut > 0 || state.jambu > 0 || state.mangga > 0) && state.energy < 100;
    const canBuild = dFire < 6 && state.wood >= COSTS.fence.wood && state.fences < 4;
    const canSit = !!nearestSitSpot() || state.sitting;
    for (const [id, on] of [
      ['btn-add-wood', canStoke], ['btn-fan-fire', canFan], ['btn-eat', canEat],
      ['btn-build-fence', canBuild], ['btn-sit', canSit],
    ]) {
      const el = $(id);
      if (el) el.classList.toggle('ready', !!on);
    }

    // FPS (1x/detik).
    fpsFrames += 1;
    fpsTime += dt;
    if (fpsTime >= 1) {
      fps = Math.round(fpsFrames / fpsTime);
      fpsFrames = 0;
      fpsTime = 0;
      const st = render.getStats();
      setText('hud-debug', `${fps} FPS • ${st.triangles.toLocaleString('en-US')} tris • ${st.drawCalls} draw`);
    }
  }

  // ---------- Loop utama ---------------------------------------------------------
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    state.time = clock.elapsedTime;

    if (state.mode === 'menu') {
      // Attract mode: kamera pelan mengorbit api, dunia hidup.
      render.orbit.follow = false;
      render.orbit.target.set(0, 0.8, 0);
      render.orbit.theta += dt * 0.05;
      render.orbit.phi = 1.05;
      render.orbit.dist = 7.5;
      world.update(dt, state.time, { wind: 0.2, rain: 0 });
      render.setDaylight(sunElev());
      audio.setFireLevel(world.campfire.getIntensity() * 0.5);
      for (const n of npcs) n.ch.update(dt, state.time, { moving: false });
      tasya.update(dt, state.time, { moving: false });
    } else if (state.mode === 'playing') {
      updatePlaying(dt);
    } else if (state.mode === 'paused') {
      // Beku: tidak update logika, tapi tetap render.
    } else {
      // won / lost: dunia tetap hidup pelan di latar.
      world.update(dt, state.time, { wind: 0.2, rain: 0 });
      render.setDaylight(sunElev());
      for (const n of npcs) n.ch.update(dt, state.time, { moving: false });
    }
    // ---------- Lingkungan user: angin + rumput rebah + hewan ----------
    // Dijalankan di semua mode kecuali paused (beku, sama kayak dunia).
    // Angin ikut state.wind saat main, 0.2 saat menu/menang/kalah.
    if (state.mode !== 'paused') {
      const envWind = state.mode === 'playing' ? state.wind : 0.2;
      envPalm.update(state.time, envWind);
      envGrass.update(state.time, player.pos, envWind);
      envAnimals.update(dt, state.time, player.pos);
    }
    render.update(dt, state.time);
    render.render();
  }

  // ---------- Debug API (buat shots.js + tes Playwright) -------------------------
  const debug = {
    setDay(day, dayTValue) {
      state.day = clamp(day, 1, DAYS_TO_WIN);
      // Batas atas 0.999 (bukan 0.99) supaya tes menang cuma butuh ~3 frame
      // untuk melewati batas hari; dayTime tetap < DAY_SECONDS.
      state.dayTime = clamp(dayTValue, 0, 0.999) * DAY_SECONDS;
      state.nightSpawned = isNight();
      if (!isNight()) ghosts.remove(); // loncat ke siang: setan hilang
    },
    setWeather(w) {
      state.rainActive = (w.rain || 0) > 0.3;
      state.rainLevel = w.rain || 0;
      state.rainTarget = w.rain || 0;
      state.wind = w.wind ?? 0.2;
      render.setRain(state.rainLevel);
    },
    setPlayer(x, z, yaw) {
      player.pos.set(x, 0, z);
      player.pos.y = world.getGroundHeight(x, z);
      player.yaw = yaw || 0;
      tasya.group.position.copy(player.pos);
      tasya.group.rotation.y = player.yaw;
      render.orbit.target.set(x, player.pos.y + 0.8, z);
    },
    setInventory(inv) {
      if (typeof inv.wood === 'number') state.wood = inv.wood;
      if (typeof inv.coconut === 'number') state.coconut = inv.coconut;
      if (typeof inv.jambu === 'number') state.jambu = inv.jambu;
    },
    setFire(fuel) { world.campfire.setFuel(fuel); },
    setStats(s) {
      if (typeof s.health === 'number') state.health = s.health;
      if (typeof s.warmth === 'number') state.warmth = s.warmth;
      if (typeof s.energy === 'number') state.energy = s.energy;
    },
    spawnWolves(n) { spawnWolves(n); },
    spawnGhosts(n) { return ghosts.spawn(n); },
    teleportGhosts(dist, angles) { ghosts.teleport(dist, angles); },
    teleportWolves(dist, angles) {
      // Tes/shot: pindahkan semua serigala ke lingkaran radius dist dari api.
      // angles (opsional): array sudut radian per serigala; kalau tidak
      // diisi, disebar merata. Sudut 3π/2 = tepat di seberang api (z negatif).
      wolves.forEach((w, i) => {
        const a = angles && angles[i] != null ? angles[i] : (i / Math.max(1, wolves.length)) * TAU;
        const x = Math.cos(a) * dist;
        const z = Math.sin(a) * dist;
        w.group.position.set(x, world.getGroundHeight(x, z), z);
      });
    },
    setView(name) {
      if (name === 'player') {
        // View 'player' harus membingkai PEMAIN (bukan api): arahkan target
        // ke posisi pemain + nyalakan follow supaya updatePlaying menjaga
        // kamera tetap di pemain. (Sebelumnya preset render.js menarget
        // (0,1.2,0) dengan follow mati — pemain malah di tepi frame.)
        render.orbit.target.set(player.pos.x, player.pos.y + 0.8, player.pos.z);
        render.orbit.theta = 0.4;
        render.orbit.phi = 1.15;
        render.orbit.dist = 5;
        render.orbit.follow = true;
        render.applyCamera();
        return;
      }
      render.setView(name);
    },
    setState(mode) {
      state.mode = mode;
      if (mode === 'playing') showOnly(null);
    },
    getState() {
      return {
        mode: state.mode, day: state.day, dayTime: Math.round(state.dayTime),
        health: Math.round(state.health), warmth: Math.round(state.warmth),
        energy: Math.round(state.energy), wood: state.wood, coconut: state.coconut, jambu: state.jambu, mangga: state.mangga,
        fences: state.fences, wolves: wolves.length, ghosts: ghosts.list.length,
        ghostsScared: state.ghostsScared,
        fire: world.campfire.getState(),
        night: isNight(), rain: Math.round(state.rainLevel * 100) / 100,
        score: score(),
      };
    },
    getPlayer() {
      return {
        x: +player.pos.x.toFixed(2), y: +player.pos.y.toFixed(2), z: +player.pos.z.toFixed(2),
        yaw: +player.yaw.toFixed(2), sitting: state.sitting,
      };
    },
    // Counter SFX langkah kaki (verifikasi debug): jumlah langkah sejak
    // boot + permukaan langkah terakhir ('sand' | 'grass').
    getSteps() {
      return { count: stepCount, lastSurface: lastStepSurface };
    },
    getWolves() {
      return wolves.map((w) => ({
        x: +w.group.position.x.toFixed(2),
        z: +w.group.position.z.toFixed(2),
        fleeT: +w.fleeT.toFixed(2),
      }));
    },
    getGhosts() {
      return ghosts.getGhosts();
    },
    getGhostMeshes() {
      return ghosts.countMeshes();
    },
    getKuntiRed() {
      return {
        tree: kuntiRed.treePos,
        guavasHanging: kuntiRed.guavaCount(),
        kuntiVisible: kuntiRed.isKuntiVisible(),
        kuntiMeshes: kuntiRed.countMeshes(),
      };
    },
    getRealPalms() {
      return {
        trees: grove.treeCount(),
        standing: grove.standingCount(),
        coconutsAttached: grove.coconutsAttached(),
        falling: grove.fallingCount(),
        grounded: grove.groundedCount(),
        meshes: grove.countMeshes(),
        positions: grove.treePositions(),
      };
    },
    getMango() {
      return {
        trees: mangoGrove.treeCount(),
        mangoesHanging: mangoGrove.mangoCount(),
        meshes: mangoGrove.countMeshes(),
        positions: mangoGrove.treePositions(),
      };
    },
    getEnvironment() {
      // Verifikasi integrasi lingkungan user (pohon/batu/rumput/hewan).
      const palmR = envPalm.colliders.map((c) => Math.hypot(c.x, c.z));
      const rockR = envRock.colliders.map((c) => Math.hypot(c.x, c.z));
      const stats = render.getStats();
      return {
        palms: envPalm.colliders.length,
        boulders: envRock.colliders.length,
        envColliders: worldColliders.length,
        worldColliders: world.colliders.length,
        palmMinR: palmR.length ? +Math.min(...palmR).toFixed(2) : null,
        rockMinR: rockR.length ? +Math.min(...rockR).toFixed(2) : null,
        palmClosestToSpawn: palmR.length
          ? +Math.min(...envPalm.colliders.map((c) => Math.hypot(c.x - 0, c.z - 4.5))).toFixed(2)
          : null,
        palmSample: envPalm.colliders.slice(0, 3).map((c) => [+c.x.toFixed(1), +c.z.toFixed(1)]),
        rockSample: envRock.colliders.slice(0, 3).map((c) => [+c.x.toFixed(1), +c.z.toFixed(1)]),
        drawCalls: stats.drawCalls,
        triangles: stats.triangles,
      };
    },
  };

  // ---------- Shot mode: terapkan scene lalu tandai siap ---------------------------
  if (shotMode) {
    state.mode = 'playing';
    showOnly(null);
    const ok = applyShot({ debug }, shotName);
    if (!ok) {
      // Nama shot tidak dikenal — tetap main normal.
      state.mode = 'menu';
      showOnly('menu-overlay');
    }
  }
  showOnly(state.mode === 'menu' ? 'menu-overlay' : null);

  // ---------- Bahasa EN/ID + deteksi sentuh --------------------------------
  // Deteksi layar sentuh: kontrol sentuh (joystick tetap kiri bawah + klaster
  // aksi kanan bawah) cuma tampil kalau body.is-touch; desktop tetap
  // keyboard+mouse. Toggle bahasa: tombol KECIL #btn-lang pojok kanan atas.
  // (IS_TOUCH sudah didefinisikan di awal bootGame — dipakai juga buat
  // optimasi jumlah objek di HP.)
  if (IS_TOUCH) document.body.classList.add('is-touch');
  function applyGameLanguage(l) {
    setLanguage(l);
    refreshMenuBest();
    setText('btn-mute-label', state.muted ? t('act.muted') : t('act.sound'));
    if (state.mode === 'lost') setText('lose-cause', tCause(state.loseCause));
  }
  const langBtn = $('btn-lang');
  if (langBtn) {
    langBtn.addEventListener('click', () => {
      applyGameLanguage(getLanguage() === 'en' ? 'id' : 'en');
    });
  }
  applyGameLanguage(getLanguage());

  animate();
  // Shot siap setelah scene stabil (~1.8 detik: partikel api + kamera).
  setTimeout(() => { window.__shotReady = true; }, shotMode ? 1800 : 1200);

  return {
    state, world, render, input, audio, debug,
    shelters: tasyaShelters,
    startGame, restartGame, endGame,
    isTouch: IS_TOUCH,
    getLanguage, setLanguage: applyGameLanguage,
  };
}
