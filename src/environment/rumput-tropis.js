// rumput-tropis.js — Sistem Rumput Tropis gaya KODE USER (Three.js r152)
// REVISI (perintah user 2026-12-01 14:33 WIB: "rumput yg jarang-jarang
// ganti pake kode ku"): rumput lama (helai pita tipis melengkung +
// mask densitas yang bikin petak-petak gundul) DIGANTI TOTAL dengan gaya
// tuft kerucut dari kode user (dev-harness/gubuk-user.html, "Tropical
// Grass Tufts"): tiap rumpun 4 helai kerucut ConeGeometry(0.06,
// 0.35-0.6, 3), posisi acak ±0.07, material 0x4d7c2b DoubleSide
// roughness 0.85. File user TIDAK diubah — ini implementasi ulang gaya
// yang sama di file game, LEBAT (InstancedMesh, ribuan rumpun di seluruh
// pulau, tanpa mask petak gundul) + goyang angin GPU searah semak
// (updateBushes: gust + frekuensi 1.85/1.45) + rumput rebah terinjak.
//
// API TETAP SAMA seperti sebelumnya (main.js tidak perlu diubah):
//   createTropicalGrassSystem(THREE, scene, options)
//   options: clumpCount, bladesPerClump (default 4 = kode user),
//            getTerrainHeight, waterLevel, islandRadius, seed
//   return: { mesh, update(elapsed, playerPosition, windStrength), dispose }

export function createTropicalGrassSystem(THREE, scene, options = {}) {
  const {
    clumpCount = 16000,
    bladesPerClump = 4,
    getTerrainHeight = () => 0,
    waterLevel = 0,
    islandRadius = 38,
    seed = 7719
  } = options;

  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };

  // --- 1. Geometri satu rumpun: 4 kerucut ala kode user ---
  // Kode user per helai: ConeGeometry(0.06, 0.35 + rand*0.25, 3),
  // posisi (±0.07, 0.16, ±0.07), rotasi acak (±0.45 tilt, Y acak).
  // Di sini 4 kerucut digabung jadi 1 geometri rumpun (open-ended, tanpa
  // tutup bawah yang tak terlihat) + atribut aTip (0 pangkal, 1 pucuk)
  // untuk goyang angin GPU.
  function buildConeTuftGeometry() {
    const positions = [];
    const normals = [];
    const aTips = [];
    const v = new THREE.Vector3();
    const n = new THREE.Vector3();
    const mtx = new THREE.Matrix4();
    const nmtx = new THREE.Matrix3();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const p = new THREE.Vector3();
    const sc = new THREE.Vector3(1, 1, 1);

    const blades = Math.max(3, Math.min(6, bladesPerClump));
    for (let b = 0; b < blades; b++) {
      const h = 0.35 + rand() * 0.25;
      const cone = new THREE.ConeGeometry(0.06, h, 3, 1, true);
      const g = cone.toNonIndexed();
      const pos = g.attributes.position;
      const nor = g.attributes.normal;

      // Matriks helai persis kode user: offset ±0.07, y 0.16, tilt ±0.45.
      e.set((rand() - 0.5) * 0.45, rand() * Math.PI, (rand() - 0.5) * 0.45);
      q.setFromEuler(e);
      p.set((rand() - 0.5) * 0.14, 0.16, (rand() - 0.5) * 0.14);
      mtx.compose(p, q, sc);
      nmtx.getNormalMatrix(mtx);

      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        // aTip dari Y lokal kerucut SEBELUM transform (0 pangkal, 1 pucuk).
        const aTip = THREE.MathUtils.clamp((v.y + h / 2) / h, 0, 1);
        v.applyMatrix4(mtx);
        positions.push(v.x, v.y, v.z);
        n.fromBufferAttribute(nor, i).applyMatrix3(nmtx).normalize();
        normals.push(n.x, n.y, n.z);
        aTips.push(aTip);
      }
      cone.dispose();
      g.dispose();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('aTip', new THREE.Float32BufferAttribute(aTips, 1));
    return geo;
  }

  // --- 2. Material & shader angin (searah semak) + rebah terinjak ---
  // Material persis kode user: 0x4d7c2b, DoubleSide, roughness 0.85.
  const uniforms = {
    uTime: { value: 0 },
    uWindStrength: { value: 1.0 },
    uPlayerPos: { value: new THREE.Vector3(0, -100, 0) }
  };

  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x4d7c2b,
    roughness: 0.85,
    metalness: 0.0,
    side: THREE.DoubleSide
  });

  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWindStrength = uniforms.uWindStrength;
    shader.uniforms.uPlayerPos = uniforms.uPlayerPos;

    shader.vertexShader = `
      attribute float aTip;
      uniform float uTime;
      uniform float uWindStrength;
      uniform vec3 uPlayerPos;
    ` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vec4 instOrigin = vec4(0.0, 0.0, 0.0, 1.0);
      #ifdef USE_INSTANCING
        instOrigin = instanceMatrix * instOrigin;
      #endif

      float tipWeight = aTip * aTip;

      // Angin SEARAH semak (updateBushes): gust yang sama
      // (sin t*0.65 * 0.35 + 0.85) + frekuensi yang sama (1.85 / 1.45).
      // Dominan condong ke +X (seperti rotasi.z semak), sedikit ke Z.
      float gust = sin(uTime * 0.65) * 0.35 + 0.85;
      float windX = (sin(uTime * 1.85 + instOrigin.x * 0.35 + instOrigin.z * 0.28) * 0.085 + 0.03) * tipWeight * gust * uWindStrength;
      float windZ = cos(uTime * 1.45 + instOrigin.z * 0.42) * 0.055 * tipWeight * gust * uWindStrength;

      // Rumput rebah saat karakter melintas di atasnya.
      vec2 toGrass = instOrigin.xz - uPlayerPos.xz;
      float dist = length(toGrass);
      float trampleRadius = 1.05;
      if (dist < trampleRadius && abs(instOrigin.y - uPlayerPos.y) < 1.5) {
        float push = (1.0 - dist / trampleRadius);
        push = push * push * 0.55 * tipWeight;
        vec2 pushDir = dist > 0.001 ? normalize(toGrass) : vec2(1.0, 0.0);
        windX += pushDir.x * push;
        windZ += pushDir.y * push;
        transformed.y *= (1.0 - push * 0.45);
      }

      transformed.x += windX;
      transformed.z += windZ;
      transformed.y -= (abs(windX) + abs(windZ)) * 0.18;
      `
    );
  };

  // --- 3. Penempatan InstancedMesh di seluruh pulau (LEBAT) ---
  // TIDAK ADA lagi mask densitas petak-petak (penyebab "jarang-jarang"):
  // sebaran merata di semua daratan. Yang tetap dijaga: tidak tumbuh di
  // pasir basah pantai (y < waterLevel + 0.55) + hindari jalur masuk
  // dekat api (aturan kode user: r < 1.15 dari (0.15, 3.05)).
  // Clearing api (r<3.2) + tumpukan kayu (r<3.4) tetap di-prune main.js.
  const clumpGeo = buildConeTuftGeometry();
  const grassIM = new THREE.InstancedMesh(clumpGeo, grassMat, clumpCount);
  grassIM.name = 'TropicalGrassSystem';
  grassIM.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();
  let placed = 0;

  for (let i = 0; i < clumpCount * 1.6 && placed < clumpCount; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = Math.sqrt(rand()) * (islandRadius - 4.5);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = getTerrainHeight(x, z);

    // Rumput hanya tumbuh di atas batas pasir basah pantai.
    if (y < waterLevel + 0.55) continue;

    // Hindari jalur masuk dekat api (aturan kode user).
    if (Math.hypot(x - 0.15, z - 3.05) < 1.15) continue;

    const scaleXZ = 0.85 + rand() * 0.75;
    const scaleY = 0.72 + rand() * 0.85;
    dummy.position.set(x, y - 0.03, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(scaleXZ, scaleY, scaleXZ);
    dummy.updateMatrix();
    grassIM.setMatrixAt(placed, dummy.matrix);

    // Variasi rona tipis per rumpun di sekitar hijau user (0x4d7c2b):
    // instanceColor mengalikan warna material, jadi tint dekat-putih.
    tintColor.setHSL(0.25 + (rand() - 0.5) * 0.03, 0.35 + rand() * 0.15, 0.82 + rand() * 0.18);
    grassIM.setColorAt(placed, tintColor);
    placed++;
  }

  grassIM.count = placed;
  if (grassIM.instanceColor) grassIM.instanceColor.needsUpdate = true;
  scene.add(grassIM);

  return {
    mesh: grassIM,
    update(elapsed, playerPosition = null, windStrength = 1.0) {
      uniforms.uTime.value = elapsed;
      uniforms.uWindStrength.value = windStrength;
      if (playerPosition) {
        uniforms.uPlayerPos.value.copy(playerPosition);
      }
    },
    dispose() {
      scene.remove(grassIM);
      clumpGeo.dispose();
      grassMat.dispose();
    }
  };
}
