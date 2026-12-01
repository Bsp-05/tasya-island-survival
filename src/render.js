// Pulau Tasya — Penjaga Api Unggun 3D: RENDER (game/src/render.js).
// Scene Three.js + kamera orbit-follow + cahaya siang/malam + hujan
// visual + floating text + screen shake. Pondasi dari harness
// _test-world.html / _test-campfire.html (sudah terverifikasi), dipindah
// ke modul supaya game/index.html tinggal pakai.
//
// SANITY CHECK (aturan user 07:33 WIB):
// 1. +Y UP, -Z FORWARD, +X RIGHT. Kamera orbit-follow: belakang + atas
//    player, lookAt target.
// 2. Ground Contact: bukan urusan render — world.js yang pegang tanah.
// 3. Kamera: orbit theta/phi/dist + target lerp ke player; view preset
//    buat shots.js (front/side/top/campfire).
// 4. Anti-Stuck: bukan urusan render — world.collide() di main.js.
// 5. UI: tengah layar KOSONG; floating text muncul di posisi dunia
//    (proyeksi layar), bukan di tengah.
//
// Standar terkunci: Three.js r152 UMD vendor lokal, 0 URL eksternal,
// ACES 1.1 + PCFSoft + FogExp2 + PMREM prosedural (RoomEnvironment tidak
// ada di r152 UMD), pixelRatio max 1.5, dt clamp 0.05, InstancedMesh
// tetap di world.js/campfire.js.

const TAU = Math.PI * 2;

function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }

// Warna langit siang -> senja -> malam (lerp 3 titik).
const SKY_DAY = [0x87b5d6, 0x9fc3dd]; // [background, fog]
const SKY_DUSK = [0xe8a06a, 0xd8a080];
const SKY_NIGHT = [0x0a1024, 0x0d1428];

function skyColors(sunElev, outBg, outFog) {
  // sunElev -1..1: -1 tengah malam, 0 terbit/terbenam, 1 tengah hari.
  const cBg = new THREE.Color();
  const cFog = new THREE.Color();
  if (sunElev >= 0) {
    const t = clamp(sunElev / 0.35, 0, 1); // 0 senja -> 1 siang penuh
    cBg.setHex(SKY_DUSK[0]).lerp(new THREE.Color(SKY_DAY[0]), t);
    cFog.setHex(SKY_DUSK[1]).lerp(new THREE.Color(SKY_DAY[1]), t);
  } else {
    const t = clamp(-sunElev / 0.4, 0, 1); // 0 senja -> 1 malam penuh
    cBg.setHex(SKY_DUSK[0]).lerp(new THREE.Color(SKY_NIGHT[0]), t);
    cFog.setHex(SKY_DUSK[1]).lerp(new THREE.Color(SKY_NIGHT[1]), t);
  }
  outBg.copy(cBg);
  outFog.copy(cFog);
}

export function createRender(THREE, options = {}) {
  const container = options.container || document.getElementById('app');
  const floatLayer = options.floatLayer || null;

  // ---------- Mode HP: deteksi layar sentuh (sama kayak main.js) ----------
  // HP Android/iOS GPU-nya jauh lebih lemah dari desktop: 1,38 JUTA
  // segitiga + 822 draw call + shadow map 2048 PCFSoft + MSAA di DPR 1.5
  // bikin frame pertama tidak selesai-selesai di HP (canvas transparan,
  // latar hijau gelap, "ngelag"). Di HP: matikan AA, pixelRatio 1.0,
  // matikan shadowMap (hemat ~setengah draw call + render shadow pass).
  // Desktop TIDAK berubah (game dinilai di desktop Chrome).
  const isMobile = (typeof window !== 'undefined')
    && (window.matchMedia('(pointer: coarse)').matches
      || 'ontouchstart' in window
      || navigator.maxTouchPoints > 0);

  // ---------- Renderer ----------
  const renderer = new THREE.WebGLRenderer({ antialias: !isMobile, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(isMobile ? 1 : Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = !isMobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY_DAY[0]);
  scene.fog = new THREE.FogExp2(SKY_DAY[1], 0.012);

  // ---------- PMREM environment prosedural (pengganti RoomEnvironment) ---
  {
    const envScene = new THREE.Scene();
    const skyGeo = new THREE.SphereGeometry(50, 16, 12);
    const skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true });
    const pos = skyGeo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const top = new THREE.Color(0x2e5a80);
    const horizon = new THREE.Color(0x9db8cc);
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += 1) {
      v.fromBufferAttribute(pos, i);
      const t = Math.max(0, Math.min(1, (v.y / 50 + 1) / 2));
      const c = horizon.clone().lerp(top, t);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    skyGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    envScene.add(new THREE.Mesh(skyGeo, skyMat));
    const groundEnv = new THREE.Mesh(
      new THREE.CircleGeometry(40, 24),
      new THREE.MeshBasicMaterial({ color: 0x33482c }),
    );
    groundEnv.rotation.x = -Math.PI / 2;
    envScene.add(groundEnv);
    const sunEnv = new THREE.DirectionalLight(0xfff2d0, 4);
    sunEnv.position.set(10, 20, 5);
    envScene.add(sunEnv);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();
    skyGeo.dispose(); skyMat.dispose();
  }

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 300);

  // ---------- Cahaya: matahari/bulan (1 directional) + hemisphere --------
  const sun = new THREE.DirectionalLight(0xfff2d0, 1.6);
  sun.position.set(18, 26, 10);
  sun.castShadow = !isMobile; // HP: shadow mati total (hemat shadow pass)
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
  sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
  sun.shadow.camera.far = 90;
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  const hemi = new THREE.HemisphereLight(0xbfd9ff, 0x3d5a34, 0.7);
  scene.add(hemi);

  // ---------- Hujan visual: 400 titik jatuh di sekitar kamera ------------
  const RAIN_COUNT = 400;
  let rainPoints = null;
  let rainPos = null;
  let rainLevel = 0;
  {
    const geo = new THREE.BufferGeometry();
    rainPos = new Float32Array(RAIN_COUNT * 3);
    for (let i = 0; i < RAIN_COUNT; i += 1) {
      rainPos[i * 3] = (Math.random() - 0.5) * 36;
      rainPos[i * 3 + 1] = Math.random() * 16;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 36;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.14, color: 0x9fc3dd, transparent: true, opacity: 0,
      depthWrite: false,
    });
    rainPoints = new THREE.Points(geo, mat);
    rainPoints.frustumCulled = false;
    rainPoints.visible = false;
    scene.add(rainPoints);
  }

  // ---------- Kamera orbit-follow -----------------------------------------
  const orbit = {
    theta: 1.1, phi: 1.05, dist: 6.4,
    target: new THREE.Vector3(0, 0.8, 0),
    follow: true,
  };
  let trauma = 0; // screen shake 0..1

  function applyCamera() {
    const sp = Math.sin(orbit.phi);
    camera.position.set(
      orbit.target.x + orbit.dist * sp * Math.sin(orbit.theta),
      orbit.target.y + orbit.dist * Math.cos(orbit.phi),
      orbit.target.z + orbit.dist * sp * Math.cos(orbit.theta),
    );
    // Screen shake: offset acak diskala trauma^2 (game feel, standar).
    if (trauma > 0.001) {
      const s = trauma * trauma * 0.35;
      const t = performance.now() * 0.03;
      camera.position.x += Math.sin(t * 1.7) * s;
      camera.position.y += Math.sin(t * 2.3 + 1.3) * s;
      camera.position.z += Math.cos(t * 1.9 + 4.0) * s;
    }
    camera.lookAt(orbit.target);
  }

  function followTarget(pos, dt, rate = 4) {
    const k = Math.min(1, dt * rate);
    orbit.target.x += (pos.x - orbit.target.x) * k;
    orbit.target.y += ((pos.y + 0.8) - orbit.target.y) * k;
    orbit.target.z += (pos.z - orbit.target.z) * k;
  }

  function setView(name) {
    orbit.follow = false;
    if (name === 'front') { orbit.target.set(0, 1, 0); orbit.theta = 0.15; orbit.phi = 1.25; orbit.dist = 26; }
    else if (name === 'side') { orbit.target.set(0, 1, 0); orbit.theta = Math.PI / 2; orbit.phi = 1.25; orbit.dist = 26; }
    else if (name === 'top') { orbit.target.set(0, 0, 0); orbit.theta = 0.6; orbit.phi = 0.28; orbit.dist = 55; }
    else if (name === 'campfire') { orbit.target.set(0, 0.8, 0); orbit.theta = 1.1; orbit.phi = 1.05; orbit.dist = 6.4; }
    else if (name === 'player') { orbit.target.set(0, 1.2, 0); orbit.theta = 0.4; orbit.phi = 1.15; orbit.dist = 5; }
    applyCamera();
  }

  // ---------- Siang/malam --------------------------------------------------
  // sunElev -1..1 (0 = terbit/terbenam, 1 = tengah hari, -1 = tengah malam).
  const _bg = new THREE.Color();
  const _fg = new THREE.Color();
  const _sunCol = new THREE.Color();
  const _moonCol = new THREE.Color(0x8fa8d8);
  const _noonCol = new THREE.Color(0xfff2d0);
  const _duskCol = new THREE.Color(0xffb36b);
  function setDaylight(sunElev) {
    const e = clamp(sunElev, -1, 1);
    skyColors(e, _bg, _fg);
    scene.background.copy(_bg);
    scene.fog.color.copy(_fg);
    scene.fog.density = e >= 0 ? 0.012 : 0.016;
    if (e >= 0) {
      // Siang: matahari kuning-putih, tinggi mengikuti elevasi.
      const h = 0.15 + e * 0.85; // 0.15 (terbit) .. 1.0 (tengah hari)
      sun.position.set(18 * (1 - h * 0.4), 4 + h * 26, 10);
      sun.intensity = 0.5 + e * 1.3;
      _sunCol.copy(_duskCol).lerp(_noonCol, clamp(e / 0.5, 0, 1));
      sun.color.copy(_sunCol);
      hemi.intensity = 0.45 + e * 0.35;
    } else {
      // Malam: "bulan" biru redup dari arah berlawanan.
      // Sengaja redup (0.14/0.09) + env PMREM dibuat kalem supaya malam
      // benar-benar gelap dan api jadi pusat perhatian — sebelumnya
      // 0.32/0.22 + env siang terang bikin malam kelihatan seperti siang mendung.
      sun.position.set(-12, 20, -8);
      sun.intensity = 0.14;
      sun.color.copy(_moonCol);
      hemi.intensity = 0.09;
    }
  }

  // ---------- Floating text (DOM, di posisi dunia) ------------------------
  const floats = [];
  const _v = new THREE.Vector3();
  function worldToScreen(worldPos) {
    _v.copy(worldPos).project(camera);
    return {
      x: (_v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-_v.y * 0.5 + 0.5) * window.innerHeight,
      behind: _v.z > 1,
    };
  }
  function spawnFloatText(text, worldPos, cls = '') {
    if (!floatLayer) return;
    const p = worldToScreen(worldPos);
    if (p.behind) return;
    const el = document.createElement('div');
    el.className = `float-text ${cls}`.trim();
    el.textContent = text;
    el.style.left = `${p.x}px`;
    el.style.top = `${p.y}px`;
    floatLayer.appendChild(el);
    floats.push(el);
    if (floats.length > 12) {
      const old = floats.shift();
      if (old && old.parentNode) old.parentNode.removeChild(old);
    }
    // Paksa reflow supaya transisi jalan, lalu naik + fade.
    void el.offsetWidth;
    el.classList.add('rise');
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
      const i = floats.indexOf(el);
      if (i >= 0) floats.splice(i, 1);
    }, 1300);
  }

  function addShake(amount) {
    trauma = Math.min(1, trauma + amount);
  }

  function setRain(level) {
    rainLevel = clamp(level, 0, 1);
    rainPoints.visible = rainLevel > 0.02;
    rainPoints.material.opacity = rainLevel * 0.55;
  }

  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', resize);

  // ---------- update + render (dt clamp 0.05) -----------------------------
  function update(rawDt, time) {
    const dt = Math.min(Math.max(rawDt, 0), 0.05);
    trauma = Math.max(0, trauma - dt * 1.4);
    if (rainPoints.visible) {
      // Hujan jatuh; titik yang sampai tanah naik lagi ke atas.
      // Kotak hujan mengikuti target kamera (target.x/z).
      const cx = orbit.target.x, cz = orbit.target.z;
      for (let i = 0; i < RAIN_COUNT; i += 1) {
        let y = rainPos[i * 3 + 1] - dt * (9 + (i % 5));
        if (y < 0) {
          y = 14 + Math.random() * 2;
          rainPos[i * 3] = cx + (Math.random() - 0.5) * 36;
          rainPos[i * 3 + 2] = cz + (Math.random() - 0.5) * 36;
        }
        rainPos[i * 3 + 1] = y;
      }
      rainPoints.geometry.attributes.position.needsUpdate = true;
    }
  }

  function render() {
    applyCamera();
    renderer.render(scene, camera);
  }

  function getStats() {
    const info = renderer.info.render;
    return { triangles: info.triangles, drawCalls: info.calls };
  }

  function dispose() {
    window.removeEventListener('resize', resize);
    if (rainPoints) {
      rainPoints.geometry.dispose();
      rainPoints.material.dispose();
    }
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  }

  return {
    renderer, scene, camera, sun, hemi, orbit,
    mobile: isMobile,
    setDaylight, setRain, setView, followTarget, applyCamera,
    worldToScreen, spawnFloatText, addShake, resize,
    update, render, getStats, dispose,
  };
}
