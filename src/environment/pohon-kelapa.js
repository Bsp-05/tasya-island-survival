// pohon-kelapa.js — Sistem Pohon Kelapa v5 (PERSIS kode user) — Three.js r152 UMD vendor lokal
// v5 (koreksi user 2026-12-01 14:24 WIB "pohon klapanya nggak kayak kodeku"):
//   spawnPalmTree user (gubuk-user.html) TIDAK PUNYA pelepah kering, pelepah
//   muda dalam, ATAU kelapa di pohon — jadi ketiganya DIHAPUS total di v5.
//   Mahkota = 8 pelepah luar, SEMUA hijau segar (createPalmLeafTexture(false)),
//   geometri persis user (1.1 x 2.5, bengkok pow 1.7, rotasi PI/2.25, pos 1.15),
//   tanpa variasi pitch/roll/skala per pelepah, tanpa miring mahkota.
//   Batang TETAP v4 (tersegmen ala user, 6 segmen, 0x5c3a21) — jangan diubah.
//   Kelapa sebagai makanan TETAP dari tanah (12 collectible world.js).
//   Helper (createPalmLeafTexture, buildUserFrondGeometry, buildUserTrunkGeometry)
//   di-export di module scope supaya world.js (12 palem) memakai builder
//   yang SAMA PERSIS — di game tidak ada lagi dua bentuk pohon kelapa.
//   Penempatan, collider, dan API TETAP — main.js TIDAK diubah.
// Arsitektur instanced: 3 varian batang + 1 pelepah segar = 4 draw call
//   buat 28 pohon. Angin GPU via shader (aWind).
// API: createCoconutPalmSystem(THREE, scene, options)
//   -> { group, colliders, update(elapsed, windStrength), dispose() }

// ================= BUILDER ALA KODE USER (module scope, di-export) =================
// Dipakai createCoconutPalmSystem (28 palem) DAN world.js (12 palem) —
// satu-satunya bentuk pohon kelapa di game. Diadaptasi dari
// dev-harness/gubuk-user.html (kode user): createPalmLeafTexture(isDry) +
// bentuk pelepah spawnPalmTree() + batang tersegmen spawnPalmTree().
// createPalmLeafTexture: Math.random() user diganti rand stream seeded
// (deterministik). buildUserFrondGeometry: rotasi+posisi di-bake ke geometri
// supaya bisa di-instance (PlaneGeometry 1.1 x 2.5, melengkung
// z = -pow(norm,1.7)*0.95, rotation.x = PI/2.25, posisi (0, 0.1, 1.15)).
export function createPalmLeafTexture(THREE, isDry = false, texRandFn) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 256, 256);

  // Central frond stem
  ctx.strokeStyle = isDry ? '#6b5327' : '#3d5e24';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 256);
  ctx.quadraticCurveTo(124, 128, 128, 8);
  ctx.stroke();

  // Individual jagged palm leaflets radiating from stem
  const leafletPairs = 26;
  for (let i = 0; i < leafletPairs; i++) {
    const t = i / leafletPairs;
    const y = 245 - t * 225;
    const span = Math.sin(t * Math.PI * 0.88 + 0.2) * 112;

    [-1, 1].forEach(dir => {
      const jitter = (texRandFn() - 0.5) * 14;
      const endX = 128 + dir * (span + jitter);
      const endY = y - 16 + (texRandFn() - 0.5) * 12;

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

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildUserFrondGeometry(THREE) {
  const geo = new THREE.PlaneGeometry(1.1, 2.5, 2, 4);
  const pos = geo.attributes.position;
  const winds = new Float32Array(pos.count);
  for (let v = 0; v < pos.count; v++) {
    const py = pos.getY(v);
    const norm = (py + 1.25) / 2.5; // 0 pangkal -> 1 ujung
    pos.setZ(v, -Math.pow(norm, 1.7) * 0.95);
    winds[v] = 0.4 + 0.6 * norm; // aWind: 0.4 pangkal -> 1.0 ujung
  }
  geo.setAttribute('aWind', new THREE.BufferAttribute(winds, 1));
  geo.rotateX(Math.PI / 2.25); // ala user: pelepah menjulur keluar + melengkung ke atas
  geo.translate(0, 0.1, 1.15); // ala user: pangkal di tengah mahkota
  geo.computeVertexNormals();
  return geo;
}


// Gabung beberapa geometri terindeks jadi satu (posisi+normal+uv, tanpa index).
function mergeGeomsSimple(geos) {
  const pos = [], nor = [], uv = [];
  for (const g of geos) {
    const ng = g.index ? g.toNonIndexed() : g;
    const p = ng.attributes.position, n = ng.attributes.normal, u = ng.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      if (n) nor.push(n.getX(i), n.getY(i), n.getZ(i));
      if (u) uv.push(u.getX(i), u.getY(i));
    }
    if (ng !== g) ng.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (nor.length) out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (uv.length) out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out;
}

// Batang tersegmen ala spawnPalmTree user (gubuk-user.html): 6 segmen silinder,
// tiap segmen makin miring (rotation.z = -lean*(s*0.42)), radius mengecil
// (atas 0.15-s*0.014, bawah 0.18-s*0.014). Di-bake jadi 1 geometri
// (alas y=0, miring ke +X). Kembalikan { geo, topX, topY }.
export function buildUserTrunkGeometry(THREE, lean = 0.14) {
  const segH = 0.9;
  const parts = [];
  let curX = 0, curY = 0;
  const m = new THREE.Matrix4();
  const rot = new THREE.Matrix4();
  const tra = new THREE.Matrix4();
  for (let s = 0; s < 6; s++) {
    const geo = new THREE.CylinderGeometry((0.15 - s * 0.014), (0.18 - s * 0.014), segH, 7);
    rot.makeRotationZ(-lean * (s * 0.42));
    tra.makeTranslation(curX, curY + segH / 2, 0);
    m.multiplyMatrices(tra, rot);
    geo.applyMatrix4(m);
    parts.push(geo);
    curX += Math.sin(lean * (s * 0.42)) * segH * 0.85;
    curY += Math.cos(lean * (s * 0.42)) * segH * 0.92;
  }
  const geo = mergeGeomsSimple(parts);
  parts.forEach((g) => g.dispose());
  // aWind buat shader angin GPU (0 alas -> 0.4 pucuk).
  const pos = geo.attributes.position;
  const winds = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    winds[i] = 0.4 * Math.min(1, Math.max(0, pos.getY(i) / curY));
  }
  geo.setAttribute('aWind', new THREE.BufferAttribute(winds, 1));
  return { geo, topX: curX, topY: curY };
}

export function createCoconutPalmSystem(THREE, scene, options = {}) {
  const {
    count = 28,
    getTerrainHeight = () => 0,
    waterLevel = 0,
    islandRadius = 42,
    seed = 1337
  } = options;

  // --- RNG stream utama IDENTIK v1 (posisi pohon sama persis) ---
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  // --- RNG buat tekstur (tidak mengganggu stream penempatan) ---
  // (v5: rand2 dihapus — palmSeed sudah tidak dipakai lagi.)

  // ================= 2. MATERIAL + SHADER ANGIN GPU (pola v1) =================
  const windUniforms = { uTime: { value: 0 }, uWindStrength: { value: 1.0 } };

  function attachWindShader(material) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = windUniforms.uTime;
      shader.uniforms.uWindStrength = windUniforms.uWindStrength;
      shader.vertexShader = `
        attribute float aWind;
        uniform float uTime;
        uniform float uWindStrength;
      ` + shader.vertexShader;

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 worldBase = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          worldBase = instanceMatrix * worldBase;
        #endif
        float phase = worldBase.x * 0.27 + worldBase.z * 0.31;
        float gust = sin(uTime * 1.65 + phase) * 0.65 + sin(uTime * 3.1 + phase * 1.7) * 0.35;
        float flutter = sin(uTime * 6.5 + position.x * 4.0 + position.z * 4.0) * 0.04 * max(0.0, aWind - 0.35);
        transformed.x += (gust * 0.26 * aWind + flutter) * uWindStrength;
        transformed.z += (cos(uTime * 1.35 + phase) * 0.14 * aWind) * uWindStrength;
        transformed.y -= abs(gust) * 0.05 * aWind * uWindStrength;
        `
      );
    };
  }

  // Batang polos ala kode user (trunkMat gubuk-user.html: 0x5c3a21).
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a21,
    roughness: 0.92,
    metalness: 0.0
  });
  attachWindShader(trunkMat);

  // --- Tekstur pelepah kanvas ala kode user gubuk-user.html (createPalmLeafTexture) ---
  // Stream rand khusus daun (seed turunan) — tidak menggeser stream penempatan/tekstur lain.
  let sLeaf = (seed ^ 0x51ab) >>> 0;
  const randLeaf = () => {
    sLeaf = (sLeaf * 1664525 + 1013904223) % 4294967296;
    return sLeaf / 4294967296;
  };
  // HANYA tekstur segar (createPalmLeafTexture(false)) — kode user TIDAK
  // punya pelepah kering (isDry=true tidak pernah dipakai spawnPalmTree).
  const leafTexFresh = createPalmLeafTexture(THREE, false, randLeaf);

  const freshPalmMat = new THREE.MeshStandardMaterial({
    map: leafTexFresh,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.0
  });
  attachWindShader(freshPalmMat);

  // ================= 3. VARIAN BATANG (3, tersegmen ala kode user) =================
  // Lean 0.11/0.14/0.17 (rentang lean spawnPalmTree user). Tinggi ~4.9 semua.
  // Mahkota user TIDAK miring: crown di (curX, curY) TANPA rotasi (sumbu Y
  // tetap vertikal) — jadi crownQuat v4 DIHAPUS, mahkota cuma translasi.
  const variants = [0.11, 0.14, 0.17].map((lean) => {
    const built = buildUserTrunkGeometry(THREE, lean);
    return {
      lean, trunkGeo: built.geo,
      apexPoint: new THREE.Vector3(built.topX, built.topY, 0)
    };
  });

  // ================= 4. PENEMPATAN — IDENTIK v1 (seed + loop sama) =================
  // Samakan stream rand dengan v1 supaya posisi IDENTIK v1: v1 memanggil
  // rand() di tekstur SEBELUM loop penempatan sebanyak 27.000 call
  // (kulit kayu + pelepah). v2/v3/v4/v5 pakai stream terpisah (randLeaf)
  // buat tekstur, jadi majukan stream rand sebanyak itu; loop penempatan
  // di bawah ini lalu mendapat angka yang sama persis.
  for (let ff = 0; ff < 27000; ff++) rand();

  const placements = [[], [], []];
  const colliders = [];
  let attempts = 0;
  while (colliders.length < count && attempts < count * 20) {
    attempts++;
    const angle = rand() * Math.PI * 2;
    const radius = 6.5 + rand() * (islandRadius - 9.5);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = getTerrainHeight(x, z);

    if (y < waterLevel + 0.35) continue;
    let tooClose = false;
    for (const c of colliders) {
      if (Math.hypot(x - c.x, z - c.z) < 3.4) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const vIdx = colliders.length % variants.length;
    const scale = 0.85 + rand() * 0.42;
    const rotY = rand() * Math.PI * 2;
    placements[vIdx].push({ x, y: y - 0.12, z, scale, rotY });
    colliders.push({ x, z, radius: 0.36 * scale });
  }

  // ================= 5. RAKIT INSTANCEDMESH =================
  const group = new THREE.Group();
  group.name = 'CoconutPalmSystem';

  // Daftar pohon (logika studio buildRealisticCoconutPalm).
  const palms = [];
  placements.forEach((list, vIdx) => {
    for (const p of list) {
      palms.push({ ...p, vIdx });
    }
  });

  // Pelepah PERSIS kode user gubuk-user.html (spawnPalmTree): 8 pelepah luar,
  // SEMUA hijau segar, yaw (i/8)*2PI, tanpa variasi pitch/roll/skala per
  // pelepah. Satu-satunya variasi antar pohon: rotY + skala + lean (level
  // pohon, bukan per pelepah). TIDAK ADA pelepah kering / muda dalam.
  const freshJobs = [];
  for (const palm of palms) {
    for (let i = 0; i < 8; i++) {
      freshJobs.push({ palm, yaw: (i / 8) * Math.PI * 2 });
    }
  }

  const dPalm = new THREE.Object3D();
  const dCrown = new THREE.Object3D();
  const dHolder = new THREE.Object3D();
  const mPalm = new THREE.Matrix4();
  const mCrown = new THREE.Matrix4();
  const mTmp = new THREE.Matrix4();
  const mInst = new THREE.Matrix4();

  function palmMatrix(palm) {
    dPalm.position.set(palm.x, palm.y, palm.z);
    dPalm.rotation.set(0, palm.rotY, 0);
    dPalm.scale.setScalar(palm.scale);
    dPalm.updateMatrix();
    return dPalm.matrix;
  }
  // Mahkota user TIDAK miring — cuma translasi ke ujung batang (apexPoint).
  function crownMatrix(vIdx) {
    const v = variants[vIdx];
    dCrown.position.copy(v.apexPoint);
    dCrown.quaternion.identity();
    dCrown.updateMatrix();
    return dCrown.matrix;
  }

  // --- Batang: 1 InstancedMesh per varian ---
  const trunkGeos = [];
  variants.forEach((v, idx) => {
    const list = placements[idx];
    if (!list.length) return;
    trunkGeos.push(v.trunkGeo);
    const im = new THREE.InstancedMesh(v.trunkGeo, trunkMat, list.length);
    im.castShadow = true;
    im.receiveShadow = true;
    list.forEach((p, i) => {
      dPalm.position.set(p.x, p.y, p.z);
      dPalm.rotation.set(0, p.rotY, 0);
      dPalm.scale.setScalar(p.scale);
      dPalm.updateMatrix();
      im.setMatrixAt(i, dPalm.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    group.add(im);
  });

  // --- Pelepah: 1 InstancedMesh (8 hijau segar/pohon, tekstur kanvas user) ---
  const frondGeo = buildUserFrondGeometry(THREE);
  const frondIM = new THREE.InstancedMesh(frondGeo, freshPalmMat, freshJobs.length);
  frondIM.castShadow = true;
  frondIM.receiveShadow = true;
  freshJobs.forEach((job, i) => {
    mPalm.copy(palmMatrix(job.palm));
    mCrown.copy(crownMatrix(job.palm.vIdx));
    dHolder.rotation.set(0, job.yaw, 0);
    dHolder.updateMatrix();
    mTmp.multiplyMatrices(mPalm, mCrown);
    mInst.multiplyMatrices(mTmp, dHolder.matrix);
    frondIM.setMatrixAt(i, mInst);
  });
  frondIM.instanceMatrix.needsUpdate = true;
  group.add(frondIM);

  // TIDAK ADA kelapa / seludang di mahkota — kode user spawnPalmTree tidak
  // punya keduanya. Kelapa makanan tetap dari tanah (world.js collectible).

  scene.add(group);

  return {
    group,
    colliders,
    update(elapsed, windStrength = 1.0) {
      windUniforms.uTime.value = elapsed;
      windUniforms.uWindStrength.value = windStrength;
    },
    dispose() {
      scene.remove(group);
      for (const g of trunkGeos) g.dispose();
      frondGeo.dispose();
      trunkMat.dispose();
      freshPalmMat.dispose();
      leafTexFresh.dispose();
    }
  };
}
