// batu-karang.js — Sistem Batu Karang, Boulder Pesisir & Kerikil.
// BATU LUMUT (perintah user 2026-12-01 13:14 WIB): semua batu bawaan
// diganti batu lumut dari kode user (semak-tropis.js: DodecahedronGeometry
// + tutup lumut). Tekstur granit + pahat FBM lama DIHAPUS. Penempatan,
// jumlah (36 boulder + 160 kerikil) + collider TETAP seperti sebelumnya.
// Game pakai Three.js r152 UMD vendor lokal, 0 URL eksternal.
import { getMossyRockAssets } from './semak-tropis.js';

export function createCoastalRockSystem(THREE, scene, options = {}) {
  const {
    boulderCount = 36,
    pebbleCount = 160,
    getTerrainHeight = () => 0,
    waterLevel = 0,
    islandRadius = 44,
    seed = 4099
  } = options;

  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };

  // --- 2. Batu lumut (kode user semak-tropis.js) -------------------------
  // Perintah user 2026-12-01 13:14 WIB: SEMUA batu bawaan diganti batu
  // lumut dari kode user (DodecahedronGeometry + tutup lumut). Tekstur
  // granit + pahat FBM dihapus — diganti desain batu lumut yang simpel.
  // 3 varian stretch (sama seperti sebelumnya) + 1 cap lumut per boulder.
  const mossAssets = getMossyRockAssets(THREE);
  const rockMat = mossAssets.stoneMat;
  const capMat = mossAssets.capMat;

  function stretchGeo(geo, sx, sy, sz) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i += 1) {
      p.setXYZ(i, p.getX(i) * sx, p.getY(i) * sy, p.getZ(i) * sz);
    }
    geo.computeVertexNormals();
    return geo;
  }

  const boulderGeos = [
    stretchGeo(new THREE.DodecahedronGeometry(1, 0), 1.25, 0.82, 1.05),
    stretchGeo(new THREE.DodecahedronGeometry(1, 0), 0.95, 1.18, 0.90),
    stretchGeo(new THREE.DodecahedronGeometry(1, 0), 1.38, 0.65, 1.18),
  ];
  const BOULDER_STRETCH_Y = [0.82, 1.18, 0.65];
  const pebbleGeo = new THREE.DodecahedronGeometry(1, 0);

  const group = new THREE.Group();
  group.name = 'CoastalRockSystem';
  const colliders = [];
  const dummy = new THREE.Object3D();

  // --- 4. Penempatan Boulder Besar & Gugusan Karang ---
  const boulderLists = [[], [], []];
  const capList = []; // tutup lumut per boulder {x, y, z, sx, sy, sz}
  for (let i = 0; i < boulderCount; i++) {
    const angle = rand() * Math.PI * 2;
    // Lebih padat di garis pantai & beberapa di pedalaman pulau
    const nearShore = rand() > 0.32;
    const radius = nearShore
      ? islandRadius * (0.76 + rand() * 0.24)
      : 5.5 + rand() * (islandRadius * 0.65);

    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = getTerrainHeight(x, z);
    if (y < waterLevel - 0.55) continue;

    const scale = nearShore ? (0.65 + rand() * 1.45) : (0.45 + rand() * 0.95);
    const vIdx = i % boulderGeos.length;
    const bsx = scale * (0.85 + rand() * 0.35);
    const bsy = scale * (0.80 + rand() * 0.40);
    const bsz = scale * (0.85 + rand() * 0.35);
    boulderLists[vIdx].push({
      x,
      y: y - 0.14 * scale,
      z,
      rx: (rand() - 0.5) * 0.35,
      ry: rand() * Math.PI * 2,
      rz: (rand() - 0.5) * 0.35,
      sx: bsx, sy: bsy, sz: bsz,
    });
    // Tutup lumut di atas stone (proporsi kode user: cap di ~0.86*stretchY*sy).
    capList.push({
      x,
      y: y - 0.14 * scale + 0.86 * BOULDER_STRETCH_Y[vIdx] * bsy,
      z,
      sx: bsx * 0.92, sy: bsy * 0.54, sz: bsz * 0.91,
    });
    colliders.push({ x, z, radius: 0.95 * scale });
  }

  boulderGeos.forEach((geo, idx) => {
    const list = boulderLists[idx];
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, rockMat, list.length);
    im.castShadow = true;
    im.receiveShadow = true;
    list.forEach((b, i) => {
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(b.rx, b.ry, b.rz);
      dummy.scale.set(b.sx, b.sy, b.sz);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    group.add(im);
  });

  // Tutup lumut semua boulder (1 InstancedMesh).
  if (capList.length) {
    const capIM = new THREE.InstancedMesh(mossAssets.capGeo, capMat, capList.length);
    capIM.castShadow = true;
    capIM.receiveShadow = true;
    capList.forEach((c, i) => {
      dummy.position.set(c.x, c.y, c.z);
      // Rotasi Y acak per boulder (gugusan lumut organik tidak simetris).
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.set(c.sx, c.sy, c.sz);
      dummy.updateMatrix();
      capIM.setMatrixAt(i, dummy.matrix);
    });
    group.add(capIM);
  }

  // --- 5. Penempatan Kerikil & Batu Kecil Pesisir ---
  const pebbleIM = new THREE.InstancedMesh(pebbleGeo, rockMat, pebbleCount);
  pebbleIM.receiveShadow = true;
  let placedPebbles = 0;
  for (let i = 0; i < pebbleCount; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 4.0 + rand() * (islandRadius - 3.5);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = getTerrainHeight(x, z);
    if (y < waterLevel - 0.25) continue;

    const sc = 0.08 + rand() * 0.18;
    dummy.position.set(x, y - 0.02, z);
    dummy.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4);
    dummy.scale.set(sc * (0.9 + rand() * 0.4), sc * 0.7, sc * (0.9 + rand() * 0.4));
    dummy.updateMatrix();
    pebbleIM.setMatrixAt(placedPebbles++, dummy.matrix);
  }
  pebbleIM.count = placedPebbles;
  group.add(pebbleIM);

  scene.add(group);

  return {
    group,
    colliders,
    dispose() {
      scene.remove(group);
      boulderGeos.forEach((g) => g.dispose());
      pebbleGeo.dispose();
      // stoneMat/capMat + stoneGeo/capGeo shared (cache semak-tropis.js) — jangan di-dispose.
    }
  };
}
