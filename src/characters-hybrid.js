// Pulau Tasya — Penjaga Api Unggun 3D: ADAPTER HYBRID (game/src/characters-hybrid.js).
// Dibangun OTOMATIS dari harness dev (build_characters_hybrid.py) — kode
// build+fix diekstrak VERBATIM dari dev-harness/tasya-hybrid.html dan
// dev-harness/nara-hybrid.html (bukan ditulis ulang), supaya tampilan di
// game SAMA PERSIS dengan versi hybrid yang disetujui user.
//   TASYA (player): badan seragam + kepala lama standalone (rotate PI) +
//     leher baru + fix SECTION 7-16 (mulut/blush, hem, pundak 8/10/11/12/
//     13/14, densifikasi rambut 9, langsing 15, rok+ paha 16). 159 mesh,
//     tinggi 1,710, kepala 0,251, rasio 1/6,80.
//   NARA (NPC): badan baru (nara-baru) + kepala v3d (studio) + fix
//     SECTION 2b-2k (langsing, pundak, tudung, fit, tangan, pundak nempel,
//     kempes, potong, kaki) + fix leher 2l (pendekin lagi, user 05:35 WIB).
//     226 mesh, tinggi 1,645, kepala 0,242, rasio 1/6,80.
// File user VERBATIM TIDAK DIUBAH: adapter hanya me-load factory user,
// melepas/memasang kepala, dan men-deformasi geometri hasil build secara
// runtime (sama seperti harness). createLenticularHairRibbon: versi Nara
// ditangkap index.html sebagai window.__naraRibbon SEBELUM
// character-tasya-standalone.js menimpanya dengan versi Tasya; withRibbon()
// (nara-v3d-head.js) menukar global sementara saat membangun kepala v3d.
// Classic script (bukan module) — dimuat setelah semua file user di
// index.html; mengekspos window.buildTasyaHybrid / window.buildNaraHybrid.
// Dipakai characters.js (createTasyaUser / createNaraUser) lewat wrapper
// adaptUserCharacter yang sama seperti karakter user lainnya.

function buildTasyaHybrid(THREE) {
  // ---------- 1. Badan seragam (lengkap dulu), lalu lepas kepala seragam ----------
  const seragam = createTasyaSeragamCharacter(THREE);
  let seragamHead = null;
  seragam.traverse((o) => {
    if (o.isGroup && o.children.length >= 5 &&
        Math.abs(o.position.y - 0.402) < 0.002 &&
        Math.abs(o.position.x) < 0.002 &&
        Math.abs(o.position.z + 0.004) < 0.002) {
      seragamHead = o;
    }
  });
  if (!seragamHead) throw new Error('seragam headGroup tidak ketemu');
  const torso = seragamHead.parent;
  torso.remove(seragamHead);

  // ---------- 2. Kepala lama dari standalone (sudah disetujui, poni dikunci) ----------
  const tasyaLama = buildTasyaCharacter({});
  const oldHead = tasyaLama.userData.headGroup;
  if (!oldHead) throw new Error('old headGroup tidak ketemu');

  // Ukur kepala lama dalam koordinat lokal headGroup (origin = tengah kepala).
  const probeScene = new THREE.Scene();
  oldHead.position.set(0, 0, 0);
  oldHead.rotation.set(0, 0, 0);
  oldHead.scale.set(1, 1, 1);
  probeScene.add(oldHead);
  probeScene.updateMatrixWorld(true);
  const headGroupBox = new THREE.Box3().setFromObject(oldHead);
  // Mesh kepala = mesh dengan material kulit standalone (#ffe6d8, MeshStandardMaterial).
  // JANGAN pakai "mesh tertinggi": pita rambut ada yang lebih panjang (1,107)
  // dari mesh kepala (0,904) dan bikin skala + dagu salah.
  let headMesh = null, headMeshBox = null;
  oldHead.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m && m.isMeshStandardMaterial && m.color && m.color.getHex() === 0xffe6d8) {
      headMesh = o;
      headMeshBox = new THREE.Box3().setFromObject(o);
    }
  });
  if (!headMesh) throw new Error('headMesh kulit (#ffe6d8) tidak ketemu');
  const headMeshH = headMeshBox.max.y - headMeshBox.min.y;
  const chinLocal = headMeshBox.min.y;        // dagu (bawah mesh kepala)
  const hairTopLocal = headGroupBox.max.y;    // ujung rambut paling atas
  const hairBottomLocal = headGroupBox.min.y; // ujung rambut paling bawah

  // ---------- 3. Hitung skala kepala s dari rasio target ----------
  // Dagu diletakkan di torso y=0.444 (sama seperti dagu seragam: 0.402+0.042).
  // Total natural = 0.85 (torso origin) + 0.444 + s*(hairTopLocal - chinLocal).
  // Rasio target: tinggi mesh kepala / total = 1/6.8  ->  s dari persamaan itu.
  const CHIN_TORSO = 0.444;
  const TORSO_WORLD_Y = 0.85;
  const TARGET_RATIO = 6.8;
  const s = (TORSO_WORLD_Y + CHIN_TORSO) /
    (TARGET_RATIO * headMeshH - (hairTopLocal - chinLocal));

  // ---------- 4. Pasang kepala lama ke torso seragam ----------
  oldHead.position.set(0, CHIN_TORSO - chinLocal * s, -0.004);
  oldHead.rotation.y = Math.PI; // standalone +Z -> seragam -Z
  oldHead.scale.setScalar(s);
  torso.add(oldHead);

  // ---------- 5. Leher (dibuat harness, bukan kode user): kerah -> dagu ----------
  const neckMat = new THREE.MeshStandardMaterial({ color: 0xfdece4, roughness: 0.5 });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.048, 0.11, 22), neckMat);
  neck.position.set(0, 0.43, 0.0);
  neck.castShadow = true;
  torso.add(neck);

  seragam.updateMatrixWorld(true);

  // ---------- 6. Ukur hybrid, skala seragam ke tinggi total 1.71 ----------
  const fullBox = new THREE.Box3().setFromObject(seragam);
  const totalNat = fullBox.max.y - fullBox.min.y;
  const k = 1.71 / totalNat;
  seragam.scale.setScalar(k);
  seragam.updateMatrixWorld(true);
  const finalBox = new THREE.Box3().setFromObject(seragam);
  const totalFinal = finalBox.max.y - finalBox.min.y;

  // Kepala setelah skala akhir (ukur ulang mesh kepala di dunia)
  const headMeshWorldBox = new THREE.Box3().setFromObject(headMesh);
  const headFinalH = headMeshWorldBox.max.y - headMeshWorldBox.min.y;
  const headCenter = headMeshWorldBox.getCenter(new THREE.Vector3());
  const headSize = headMeshWorldBox.getSize(new THREE.Vector3());
  const headRadius = Math.max(headSize.x, headSize.y, headSize.z) / 2;
  let meshCount = 0;
  seragam.traverse((o) => { if (o.isMesh) meshCount++; });
  const hairTopWorld = finalBox.max.y;
  const chinWorld = headMeshWorldBox.min.y;
  console.log('[tasya-hybrid] meshes=' + meshCount +
    ' headMeshH_nat=' + headMeshH.toFixed(3) +
    ' hairTopLocal=' + hairTopLocal.toFixed(3) +
    ' hairBottomLocal=' + hairBottomLocal.toFixed(3) +
    ' chinLocal=' + chinLocal.toFixed(3) +
    ' s=' + s.toFixed(4) + ' k=' + k.toFixed(4) +
    ' totalNat=' + totalNat.toFixed(3) +
    ' totalFinal=' + totalFinal.toFixed(3) +
    ' headFinalH=' + headFinalH.toFixed(3) +
    ' headRatio=1/' + (totalFinal / headFinalH).toFixed(2) +
    ' chinWorld=' + chinWorld.toFixed(3) +
    ' hairTopWorld=' + hairTopWorld.toFixed(3) +
    ' bboxY=[' + finalBox.min.y.toFixed(3) + ',' + finalBox.max.y.toFixed(3) + ']');

  // ---------- 7. FIX (runtime-only, eksperimen — file user TIDAK diubah) ----------
  // (a) MULUT + BLUSH tenggelam di dalam muka (probe: permukaan muka ~0.0095
  //     dunia di depan garis senyum) -> dorong ke depan + tebalkan/gelapkan senyum.
  // (b) HEM KEMEJA robek: puncak lipatan rok navy sedikit di depan hem kemeja
  //     (probe: rok -0.1517 vs kemeja -0.1425) + V-split tengah -> selipkan rok
  //     ke dalam + ratakan hem.
  // (c) BADAN tegap lurus -> lekuk pinggang/dada/pinggul + lembutkan kapsul bahu.
  seragam.updateMatrixWorld(true);
  {
    const ray = new THREE.Raycaster();
    const surfZAt = (x, y) => {
      ray.set(new THREE.Vector3(x, y, -1.5), new THREE.Vector3(0, 0, 1));
      const hits = ray.intersectObject(headMesh, false);
      return hits.length ? hits[0].point.z : null;
    };
    // (a) mulut + blush: dorong ke permukaan muka (ukur via raycast, bukan tebak)
    let smileLine = null; const blushes = [];
    oldHead.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry;
      if (g.type === 'TorusGeometry' && g.parameters && Math.abs(g.parameters.arc - Math.PI * 0.75) < 0.01) smileLine = o;
      if (g.type === 'PlaneGeometry' && g.parameters && Math.abs(g.parameters.width - 0.10) < 0.001) blushes.push(o);
    });
    if (smileLine) {
      const sc = new THREE.Box3().setFromObject(smileLine).getCenter(new THREE.Vector3());
      const zSurf = surfZAt(sc.x, sc.y);
      let dzLocal = 0.045;
      if (zSurf !== null) {
        const dzWorld = sc.z - (zSurf - 0.0005); // pusat mulut tepat di permukaan
        if (dzWorld > 0) dzLocal = dzWorld / (s * k);
      }
      const mouthGroup = smileLine.parent;
      mouthGroup.position.z += dzLocal;
      mouthGroup.scale.setScalar(1.1);
      smileLine.geometry.dispose();
      smileLine.geometry = new THREE.TorusGeometry(0.032, 0.0068, 6, 14, Math.PI * 0.75);
      smileLine.material = new THREE.MeshBasicMaterial({ color: 0xa34a5e });
      console.log('[tasya-hybrid-fix] mouth push local=' + dzLocal.toFixed(4) + ' zSurf=' + (zSurf === null ? 'null' : zSurf.toFixed(4)));
    }
    blushes.forEach((b) => {
      const bc = new THREE.Box3().setFromObject(b).getCenter(new THREE.Vector3());
      const zSurf = surfZAt(bc.x, bc.y);
      if (zSurf !== null) {
        const dzWorld = bc.z - (zSurf - 0.0005);
        if (dzWorld > 0) b.position.z += dzWorld / (s * k);
      }
    });
    // cari mesh kemeja / rok / kapsul bahu
    let shirtMesh = null, skirtMesh = null; const shoulderCaps = [];
    seragam.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry, p = g.parameters || {};
      if (g.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.14) < 0.002 && Math.abs(p.height - 0.415) < 0.002) shirtMesh = o;
      if (g.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.145) < 0.002 && p.openEnded === true) skirtMesh = o;
      if (g.type === 'SphereGeometry' && Math.abs(p.radius - 0.05) < 0.001 && p.widthSegments === 18 && p.heightSegments === 16) shoulderCaps.push(o);
    });
    // (b)+(c) kemeja: ratakan V-split hem, lalu bentuk lekuk pinggang/dada/pinggul
    if (shirtMesh) {
      const pos = shirtMesh.geometry.attributes.position;
      const rowH = 0.415 / 16;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const r = Math.round((v.y + 0.2075) / rowH);
        if (r >= 0 && r <= 2 && v.z < 0 && Math.abs(v.x) < 0.055) pos.setY(i, -0.2075 + r * rowH);
      }
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const ny = (v.y + 0.2075) / 0.415; // 0 hem bawah, 1 kerah
        const waist = -0.085 * Math.exp(-Math.pow((ny - 0.38) / 0.17, 2));
        const chest = 0.035 * Math.exp(-Math.pow((ny - 0.72) / 0.16, 2));
        const hip = 0.045 * Math.exp(-Math.pow((ny - 0.06) / 0.14, 2));
        pos.setX(i, v.x * (1 + waist + chest + hip));
        pos.setZ(i, v.z * (1 + (waist * 0.35 + chest * 0.5 + hip * 0.5)));
      }
      pos.needsUpdate = true;
      shirtMesh.geometry.computeVertexNormals();
    }
    // (b) selipkan rok ke dalam kemeja di bagian atas (tak terlihat, di balik kemeja)
    if (skirtMesh) {
      const pos = skirtMesh.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        if (v.y > 0.10) {
          const t = Math.min(1, (v.y - 0.10) / (0.1925 - 0.10));
          const f = 1 - 0.12 * t * t * (3 - 2 * t);
          pos.setX(i, v.x * f);
          pos.setZ(i, v.z * f);
        }
      }
      pos.needsUpdate = true;
      skirtMesh.geometry.computeVertexNormals();
    }
    // (c) lembutkan kapsul bahu: kecilkan + turunkan sedikit
    shoulderCaps.forEach((c) => { c.scale.setScalar(0.85); c.position.y -= 0.01; });
    seragam.updateMatrixWorld(true);
    console.log('[tasya-hybrid-fix] shirt=' + !!shirtMesh + ' skirt=' + !!skirtMesh + ' caps=' + shoulderCaps.length);
  }

  // ---------- 8. FIX PUNDAK (runtime-only, user 2026-12-01 01:46 WIB "pundaknya beb") ----------
  // Diagnosa probe (dunia): kapsul bahu bola r=0.05 (0.85x) pusat y=1.319,
  // ujung atas 1.366 < ujung kemeja 1.387 (tidak mendome ke atas), TAPI ujung
  // luar kapsul x=0.233 + lengan lurus r~0.05 di x=0.186 bikin garis bahu
  // datar-lebar kayak bantalan, sudut atas kemeja kotak. Benerin: pipihkan
  // kapsul (skala y lebih kecil dari x/z) + landai-kan sudut atas kemeja
  // (taper x baris atas + turunkan y di sisi luar) supaya garis bahu mengalir
  // dari leher ke lengan. Muka/rambut/outfit/tinggi/rasio TIDAK diubah;
  // densifikasi rambut atas TIDAK dilakukan (masih menunggu keputusan user).
  {
    let shirt2 = null; const caps2 = [];
    seragam.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry, p = g.parameters || {};
      if (g.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.14) < 0.002 && Math.abs(p.height - 0.415) < 0.002) shirt2 = o;
      if (g.type === 'SphereGeometry' && Math.abs(p.radius - 0.05) < 0.001 && p.widthSegments === 18 && p.heightSegments === 16) caps2.push(o);
    });
    caps2.forEach((c) => { c.scale.set(0.70, 0.55, 0.70); c.position.y -= 0.01; });
    if (shirt2) {
      const pos = shirt2.geometry.attributes.position;
      const rows = 16, rowH = 0.415 / rows;
      const maxX = new Array(rows + 1).fill(0);
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const r = Math.round((v.y + 0.2075) / rowH);
        if (r >= 0 && r <= rows) maxX[r] = Math.max(maxX[r], Math.abs(v.x));
      }
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const ny = (v.y + 0.2075) / 0.415;
        if (ny < 0.80) continue;
        const f = (ny - 0.80) / 0.20;
        const s = f * f * (3 - 2 * f);
        const r = Math.round((v.y + 0.2075) / rowH);
        const nx = maxX[r] > 0 ? Math.abs(v.x) / maxX[r] : 0;
        pos.setX(i, v.x * (1 - 0.08 * s));
        pos.setY(i, v.y - 0.015 * s * nx);
      }
      pos.needsUpdate = true;
      shirt2.geometry.computeVertexNormals();
    }
    seragam.updateMatrixWorld(true);
    console.log('[tasya-hybrid] shoulders sloped: caps=' + caps2.length + ' shirt=' + !!shirt2);
  }

  // ---------- 9. DENSIFIKASI RAMBUT ATAS (runtime-only, user 2026-12-01 01:55 WIB
  // "atur aja yg menurut mu cntik" -> Tasya: rapetin rambut atas) ----------
  // Diagnosa probe (_probe-tasya-hair.mjs): dari depan, di garis belah tengah
  // (x=0) sinar pertama kena KULIT (bukan helai) pada y dunia 1.600-1.638
  // (lokal kepala y 0.16-0.30) — belahan tengah lebar, kulit kepala kelihatan
  // di antara helai di ubun-ubun. Porting densifikasi v3d yang sudah disetujui
  // user ("nah sip", 2026-12-01 00:04 WIB): (c) 3 helai volume sisi atas per
  // sisi (menutupi pelipis), (d) 6 helai mahkota tambahan (offset 30 derajat
  // dari 12 helai asli). TANPA tint (warna rambut JANGAN diubah) dan TANPA
  // kerah (kemeja seragam sudah punya kerah). Poni depan (belah tengah,
  // DIKUNCI) TIDAK disentuh. Helai baru max y lokal 0.51 = ujung rambut lama,
  // jadi tinggi total 1.71 TIDAK berubah.
  {
    const u9 = tasyaLama.userData;
    const hairRoot9 = u9.hairStrands[0].pivot.parent;
    let hairMat9 = null;
    hairRoot9.traverse((o) => {
      if (hairMat9 || !o.isMesh) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m && m.map) hairMat9 = m;
    });
    if (!hairMat9) throw new Error('hairMat (map) tidak ketemu');
    let added9 = 0;
    // (c) volume sisi atas: 3 helai per sisi (port verbatim dari densifyTasyaHairV3c)
    [-1, 1].forEach((side) => {
      const vol = [
        [[0.05, 0.48, 0.12], [0.26, 0.34, 0.30], [0.40, 0.08, 0.30], [0.43, -0.18, 0.24], 0.30],
        [[0.09, 0.46, 0.16], [0.30, 0.30, 0.32], [0.43, 0.02, 0.28], [0.45, -0.26, 0.20], 0.32],
        [[0.13, 0.42, 0.20], [0.34, 0.24, 0.33], [0.44, -0.06, 0.25], [0.44, -0.34, 0.16], 0.28],
      ];
      vol.forEach(([p0, p1, p2, p3, w]) => {
        hairRoot9.add(createLenticularHairRibbon([
          [side * p0[0], p0[1], p0[2]],
          [side * p1[0], p1[1], p1[2]],
          [side * p2[0], p2[1], p2[2]],
          [side * p3[0], p3[1], p3[2]]
        ], w, 0.05, hairMat9, 20, 1.0));
        added9++;
      });
    });
    // (d) 6 helai mahkota tambahan (offset 30 derajat dari 12 helai asli)
    for (let k = 0; k < 6; k++) {
      const a = ((k + 0.5) / 6) * Math.PI * 2;
      const sinA = Math.sin(a), cosA = Math.cos(a);
      hairRoot9.add(createLenticularHairRibbon([
        [0, 0.51, 0],
        [sinA * 0.16, 0.48, cosA * 0.16],
        [sinA * 0.30, 0.40, cosA * 0.30],
        [sinA * 0.40, 0.27, cosA * 0.40]
      ], 0.21, 0.044, hairMat9, 16, 0.85));
      added9++;
    }
    seragam.updateMatrixWorld(true);
    console.log('[tasya-hybrid] densify top hair: +' + added9 + ' strands');
    // (9b) HELAI TEPI BELAHAN (tambahan, karena (c)+(d) saja belum menutup
    // strip kulit di tengah): probe sesudah (c)+(d) masih SKIN di x=0 untuk
    // y dunia 1.593-1.638 (lokal y 0.16-0.30) — strip belahan masih ~0.06-0.09
    // dunia, ~3x lebih lebar dari part di render v3d yang disetujui. 2 helai
    // per sisi yang jatuh MENYUSURI tepi belahan (akar dekat garis tengah di
    // ubun-ubun, ujung melebar ke luar) supaya belahan menyempit jadi garis
    // tipis seperti v3d, TANPA menutup belahan dan TANPA menyentuh poni depan
    // (mesh poni lama tidak diubah sama sekali; helai baru berakhir di
    // garis rambut y lokal ~0.08-0.16, di belakang poni dalam).
    let added9b = 0;
    [-1, 1].forEach((side) => {
      const edge = [
        [[0.02, 0.505, 0.10], [0.05, 0.40, 0.24], [0.075, 0.28, 0.36], [0.10, 0.16, 0.40], 0.15, 0.040],
        [[0.06, 0.49, 0.12], [0.12, 0.36, 0.28], [0.17, 0.22, 0.36], [0.20, 0.08, 0.38], 0.17, 0.045],
      ];
      edge.forEach(([p0, p1, p2, p3, w, th]) => {
        hairRoot9.add(createLenticularHairRibbon([
          [side * p0[0], p0[1], p0[2]],
          [side * p1[0], p1[1], p1[2]],
          [side * p2[0], p2[1], p2[2]],
          [side * p3[0], p3[1], p3[2]]
        ], w, th, hairMat9, 16, 1.0));
        added9b++;
      });
    });
    seragam.updateMatrixWorld(true);
    console.log('[tasya-hybrid] densify part-edge: +' + added9b + ' strands');
  }

  // ---------- 10. FIX SAMBUNGAN PUNDAK (runtime-only, user 2026-12-01 01:55 WIB
  // coretan merah di kedua pundak + 02:11 WIB "trus pundak mu tuh") ----------
  // Diagnosa probe (_probe-tasya-joint.mjs, dunia): siluet atas ada TANGGA —
  // kemeja datar y=1.387 (x=0) -> 1.371 (x=0.15), lalu JATUH ke 1.346 (x=0.16)
  // dan 1.331-1.339 (x=0.17-0.23, puncak kapsul/lengan). Drop 0.03-0.05 di
  // x~0.155 + celah tembus (raycast null) di x=0.16, y=1.34-1.36: kemeja
  // berakhir sebelum lengan mulai. Perbaikan: (a) landai-kan tepi atas kemeja
  // ke sudut luar (turun sampai ~1.355 di x=0.15, bukan 1.371); (b) kapsul
  // bahu dibentuk ulang jadi kubah penghubung (skala 0.95/0.60/0.90, naik
  // sedikit) supaya puncaknya ~1.351 dan menutup celah antara kemeja-lengan;
  // (c) lengan dimiringkan 2 derajat ke dalam supaya tidak tegak kaku.
  // Muka/mata/mulut/rambut (baru dirapetin)/outfit/badan/tinggi/rasio TIDAK diubah.
  {
    let shirt10 = null; const caps10 = [];
    seragam.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry, p = g.parameters || {};
      if (g.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.14) < 0.002 && Math.abs(p.height - 0.415) < 0.002) shirt10 = o;
      if (g.type === 'SphereGeometry' && Math.abs(p.radius - 0.05) < 0.001 && p.widthSegments === 18 && p.heightSegments === 16) caps10.push(o);
    });
    // (a) landai tepi atas kemeja ke sudut luar (hanya baris atas, hanya sisi luar)
    if (shirt10) {
      const pos = shirt10.geometry.attributes.position;
      const rows = 16, rowH = 0.415 / rows;
      const maxX = new Array(rows + 1).fill(0);
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const r = Math.round((v.y + 0.2075) / rowH);
        if (r >= 0 && r <= rows) maxX[r] = Math.max(maxX[r], Math.abs(v.x));
      }
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const ny = (v.y + 0.2075) / 0.415;
        if (ny < 0.80) continue;
        const f = Math.min(1, (ny - 0.80) / 0.20);
        const s = f * f * (3 - 2 * f);
        const r = Math.round((v.y + 0.2075) / rowH);
        const nx = maxX[r] > 0 ? Math.abs(v.x) / maxX[r] : 0;
        pos.setY(i, v.y - 0.016 * s * Math.pow(nx, 1.5));
        pos.setX(i, v.x * (1 - 0.02 * s * nx));
      }
      pos.needsUpdate = true;
      shirt10.geometry.computeVertexNormals();
    }
    // (b) kapsul -> kubah penghubung; (c) miringkan lengan 2 derajat ke dalam
    caps10.forEach((c) => {
      c.scale.set(0.95, 0.60, 0.90);
      c.position.y = -0.012;
      const pivot = c.parent;
      const side = (pivot && pivot.isGroup) ? Math.sign(pivot.position.x) || 1 : 1;
      if (pivot && pivot.isGroup) pivot.rotation.z = -side * 0.035;
    });
    seragam.updateMatrixWorld(true);
    console.log('[tasya-hybrid] shoulder joint smoothed: caps=' + caps10.length + ' shirt=' + !!shirt10);
  }

  // ---------- 11. BLEND KUBAH PUNDAK KE KEMEJA (runtime-only, user 2026-12-01 02:17 WIB
  // "g bisa di satuin ya beb" — maksudnya pundak, bukan rambut Kira) ----------
  // Diagnosa probe (_probe-tasya-joint.mjs, dunia): kubah (pusat ±0.185/1.317,
  // ukuran 0.107x0.07x0.098, puncak 1.352, luar x 0.239) masih kebaca "topi"
  // bulat terpisah — garis lipatan samar di pertemuan kubah-kemeja. Penyebab
  // terukur: permukaan depan kubah menyapu ke belakang tajam di dekat puncak
  // (front map x=0.18: z -0.048 di y=1.30 -> -0.035 di 1.34 -> -0.002 di 1.35),
  // 0.03+ di belakang permukaan depan kemeja -> lipatan + langkah kedalaman.
  // Perbaikan: (a) kubah ditenggelamkan sedikit ke dalam + ke bawah supaya
  // tidak menonjol melewati garis luar lengan; (b) deformasi geometri kubah:
  // depan-atas ditarik ke depan (permukaan depan tetap ke depan sampai puncak,
  // tidak menyapu tajam ke belakang), sisi-dalam atas diangkat supaya bertemu
  // tepi atas kemeja (mengisi lekuk siluet di x~0.16), sisi-luar atas diratakan
  // (lereng bahu), bawah diruncingkan ke radius lengan supaya sambungan
  // kubah-lengan mulus. Muka/mata/mulut/rambut/outfit/badan/tinggi/rasio TIDAK diubah.
  {
    const ss = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
    let caps11 = [];
    seragam.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry, p = g.parameters || {};
      if (g.type === 'SphereGeometry' && Math.abs(p.radius - 0.05) < 0.001 && p.widthSegments === 18 && p.heightSegments === 16) caps11.push(o);
    });
    caps11.forEach((c) => {
      const pivot = c.parent;
      const out = (pivot && pivot.isGroup) ? (Math.sign(pivot.position.x) || 1) : 1;
      // (a) tenggelamkan sedikit ke dalam + ke bawah (lokal pivot)
      c.position.x = -out * 0.006;
      c.position.y = -0.016;
      // (b) deformasi geometri bola (lokal, r=0.05)
      const pos = c.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const ny = v.y / 0.05;            // -1..1
        const nz = v.z / 0.05;            // -1..1, negatif = depan
        const xo = (v.x * out) / 0.05;    // -1..1, positif = ke luar (jauh dari leher)
        // depan-atas ditarik ke depan (permukaan depan tidak menyapu tajam ke belakang)
        const fFront = ss(0.15, 0.85, ny) * ss(0.0, -0.8, nz);
        // bawah-depan sedikit ke depan (menyatu dengan depan lengan)
        const fBot = ss(0.0, -0.7, ny) * ss(0.0, -0.7, nz);
        const dz = -0.020 * fFront - 0.005 * fBot;
        // atas: sisi-dalam naik (bertemu tepi atas kemeja), sisi-luar rata (lereng bahu)
        const dy = 0.010 * ss(0.3, 1.0, ny) * ss(-0.1, -0.9, xo)
                 - 0.009 * ss(0.6, 1.0, ny) * ss(0.1, 0.9, xo);
        // bawah: runcingkan ke radius lengan
        const taper = 1 - 0.10 * ss(0.0, -1.0, ny);
        pos.setXYZ(i, v.x * taper, v.y + dy, (v.z + dz) * taper);
      }
      pos.needsUpdate = true;
      c.geometry.computeVertexNormals();
    });
    seragam.updateMatrixWorld(true);
    console.log('[tasya-hybrid] shoulder dome blended: caps=' + caps11.length);
  }

  // ---------- 12. LANDAI PUNDAK LEBIH JAUH (runtime-only, user 2026-12-01 02:26 WIB
  // screenshot + coretan MERAH di kedua pundak) ----------
  // Diagnosa probe (_probe-tasya-slope.mjs, dunia): garis bahu masih hampir
  // DATAR di x=0.13-0.19 — kemeja 1.360->1.356, kubah PLATEAU 1.346 (x=0.15-0.19),
  // lengan datar 1.333. Coretan merah user: bahu harus melengkung TURUN terus
  // dari leher ke lengan (kurva ~1.387 di x=0 -> ~1.30 di x=0.23), bukan datar.
  // Perbaikan: (a) kemeja: lereng tambahan di pita atas (ny 0.60-1.0) yang
  // membesar ke sisi luar; (b) pivot lengan turun 0.018 (lokal torso) supaya
  // kubah + lengan turun bareng; (c) kubah: lereng tambahan di puncak ke arah
  // luar; (d) sleeve: tepi atas dimiringkan ke bawah ke arah luar supaya tidak
  // menonjol di atas kubah yang sudah melandai. Kubah tetap NYATU dengan kemeja
  // (tepi dalam kubah tetap ketemu tepi atas kemeja, tidak ada celah). Muka/mata/
  // mulut/rambut/outfit/badan/tinggi/rasio TIDAK diubah.
  {
    const ss12 = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
    // (a) kemeja: lereng tambahan di pita atas, membesar ke sisi luar
    let shirt12 = null;
    seragam.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry, p = g.parameters || {};
      if (g.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.14) < 0.002 && Math.abs(p.height - 0.415) < 0.002) shirt12 = o;
    });
    if (shirt12) {
      const pos = shirt12.geometry.attributes.position;
      const rows = 16, rowH = 0.415 / rows;
      const maxX = new Array(rows + 1).fill(0);
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const r = Math.round((v.y + 0.2075) / rowH);
        if (r >= 0 && r <= rows) maxX[r] = Math.max(maxX[r], Math.abs(v.x));
      }
      // maxX per baris bisa degenerat: baris teratas (r=16) tinggal berisi
      // vertex dekat tengah (vertex luar sudah diturunin section 8/10 keluar
      // dari baris itu), jadi |x|/maxX[16] jadi 1 di dekat tengah dan vertex
      // tengah ikut diturunin penuh (bug: dip 1.376->1.354 di x=0.05).
      // Pakai jendela 3 baris supaya nx stabil di tepi luar tiap baris.
      const maxXw = maxX.map((_, r) => Math.max(maxX[Math.max(0, r - 1)], maxX[r], maxX[Math.min(rows, r + 1)]));
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const ny = (v.y + 0.2075) / 0.415;
        if (ny < 0.60) continue;
        const s = ss12(0.60, 1.0, ny);
        const r = Math.round((v.y + 0.2075) / rowH);
        const nx = maxXw[r] > 0 ? Math.abs(v.x) / maxXw[r] : 0;
        const out = Math.max(0, (nx - 0.70) / 0.30);
        pos.setY(i, v.y - 0.020 * s * out * out);
      }
      pos.needsUpdate = true;
      shirt12.geometry.computeVertexNormals();
    }
    // (b) pivot lengan turun 0.018 (kubah + lengan + tangan turun bareng)
    const pivots12 = [];
    seragam.traverse((o) => {
      if (o.isGroup && Math.abs(Math.abs(o.position.x) - 0.168) < 0.002 && Math.abs(o.position.y - 0.354) < 0.002) pivots12.push(o);
    });
    pivots12.forEach((p) => { p.position.y -= 0.018; });
    // (c) kubah: lereng tambahan di puncak ke arah luar
    let caps12 = [];
    seragam.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry, p = g.parameters || {};
      if (g.type === 'SphereGeometry' && Math.abs(p.radius - 0.05) < 0.001 && p.widthSegments === 18 && p.heightSegments === 16) caps12.push(o);
    });
    caps12.forEach((c) => {
      const pivot = c.parent;
      const out = (pivot && pivot.isGroup) ? (Math.sign(pivot.position.x) || 1) : 1;
      const pos = c.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const ny = v.y / 0.05;
        const xo = (v.x * out) / 0.05;
        const dy = -0.018 * ss12(0.2, 1.0, ny) * ss12(0.0, 1.0, xo);
        pos.setY(i, v.y + dy);
      }
      pos.needsUpdate = true;
      c.geometry.computeVertexNormals();
    });
    // (d) sleeve: tepi atas dimiringkan ke bawah ke arah luar
    let sleeves12 = [];
    seragam.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry, p = g.parameters || {};
      if (g.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.044) < 0.002 && Math.abs(p.height - 0.365) < 0.002) sleeves12.push(o);
    });
    sleeves12.forEach((s) => {
      const pivot = s.parent;
      const side = (pivot && pivot.isGroup) ? (Math.sign(pivot.position.x) || 1) : 1;
      const pos = s.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        if (v.y < 0.15) continue;
        const out = Math.max(0, (side * v.x) / 0.044);
        pos.setY(i, v.y - 0.016 * ss12(0.15, 0.1825, v.y) * out);
      }
      pos.needsUpdate = true;
      s.geometry.computeVertexNormals();
    });
    seragam.updateMatrixWorld(true);
    console.log('[tasya-hybrid] shoulders sloped further: shirt=' + !!shirt12 + ' pivots=' + pivots12.length + ' caps=' + caps12.length + ' sleeves=' + sleeves12.length);
  }

  // ---------- 13. GESER PUNDAK KE ATAS + HILANGKAN PLATEAU/LANGKAH KUBAH
  // (runtime-only, user 2026-12-01 02:38-02:40 WIB: coretan merah kedua di
  // kedua pundak + "coba di geser katas" — geser pundak ke atas sampai pas
  // garis merah di atas) ----------
  // Diagnosa probe (_probe-tasya-slope13.mjs, dunia): kubah simetris, pusat
  // (±0.178, 1.293), puncak 1.328, plateau 1.326 di x=0.16-0.18; siluet
  // gabungan jatuh 1.348 (x=0.15, kemeja) -> 1.326 (x=0.16-0.18, kubah):
  // langkah 0.022 + plateau. Garis merah user = busur halus di ATAS siluet
  // sekarang (naik ~0.01-0.02 di area cekungan x=0.15-0.19). Perbaikan:
  // angkat puncak kubah mengikuti busur target, deformasi world-space
  // per-vertex (bobot 1 di puncak, 0 di bawah tengah kubah supaya sambungan
  // ke lengan tidak lepas): x=0.14 +0.010, 0.15 +0.023, 0.16 +0.018,
  // 0.17 +0.012, 0.18 +0.006, 0.19 +0.003, 0.20 +0.003, 0.21 +0.002,
  // 0.22-0.23 0. Target siluet: 1.348 (0.15) -> 1.344 -> 1.338 -> 1.332 ->
  // 1.327 -> 1.321 -> 1.314 -> 1.308 -> 1.302 (0.23), langkah max 0.007,
  // tanpa plateau, tanpa langkah. Muka/mata/mulut/rambut/outfit/badan/
  // tinggi/rasio TIDAK diubah.
  {
    const ss13 = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
    const RAISE = [[0.13, 0], [0.14, 0.010], [0.15, 0.023], [0.16, 0.018], [0.17, 0.012], [0.18, 0.006], [0.19, 0.003], [0.20, 0.003], [0.21, 0.002], [0.22, 0], [0.23, 0]];
    const raiseAt = (ax) => {
      if (ax <= RAISE[0][0] || ax >= RAISE[RAISE.length - 1][0]) return 0;
      for (let i = 0; i < RAISE.length - 1; i++) {
        const [x0, y0] = RAISE[i], [x1, y1] = RAISE[i + 1];
        if (ax >= x0 && ax <= x1) return y0 + (y1 - y0) * (ax - x0) / (x1 - x0);
      }
      return 0;
    };
    let caps13 = [];
    seragam.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry, p = g.parameters || {};
      if (g.type === 'SphereGeometry' && Math.abs(p.radius - 0.05) < 0.001 && p.widthSegments === 18 && p.heightSegments === 16) caps13.push(o);
    });
    seragam.updateMatrixWorld(true);
    const wv = new THREE.Vector3();
    caps13.forEach((c) => {
      const pos = c.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        wv.copy(v);
        c.localToWorld(wv);
        const r = raiseAt(Math.abs(wv.x));
        if (r === 0) continue;
        const w = ss13(1.26, 1.315, wv.y); // 1 di puncak, 0 di bawah tengah kubah
        if (w === 0) continue;
        wv.y += r * w;
        c.worldToLocal(wv);
        pos.setXYZ(i, wv.x, wv.y, wv.z);
      }
      pos.needsUpdate = true;
      c.geometry.computeVertexNormals();
    });
    seragam.updateMatrixWorld(true);
    console.log('[tasya-hybrid] shoulders raised to red arc: caps=' + caps13.length);
  }

  // ---------- 14. NAIKIN PUNDAK DIKIT LAGI (ikuti busur SECTION 13)
  // (runtime-only, user 2026-12-01 02:50 WIB: "nah, naikin, dikit lagi itu"
  // — pundak sudah hampir pas, tinggal dinaikin SEDIKIT lagi) ----------
  // Baseline probe (_probe-tasya-slope13.mjs, dunia, setelah SECTION 13):
  // siluet gabungan 1.387 -> 1.376 -> 1.370 -> 1.363 -> 1.359 -> 1.352 ->
  // 1.348 -> 1.344 -> 1.339 -> 1.333 -> 1.328 -> 1.321 -> 1.315 -> 1.309 ->
  // 1.302, langkah max 0.007, monoton turun, tanpa plateau/langkah. Perbaikan:
  // angkat puncak kubah SEDIKIT lagi mengikuti busur yang sama (kira-kira
  // 1/3 dari kenaikan SECTION 13): x=0.14 +0.003, 0.15 +0.005, 0.16 +0.006,
  // 0.17 +0.004, 0.18 +0.002, 0.19 +0.001, 0.20 +0.001, 0.21 +0.001,
  // 0.13 dan 0.22-0.23 0 — deformasi world-space per-vertex, bobot smoothstep
  // sama seperti SECTION 13 (1 di puncak, 0 di bawah tengah kubah supaya
  // sambungan ke lengan tidak lepas). Koreksi: kenaikan di 0.15 sengaja
  // dibatasi +0.005 (bukan +0.008) supaya puncak kubah (1.353) tidak melewati
  // tepi kemeja di 0.14 (1.352) lebih dari 0.001 — siluet gabungan tetap
  // turun halus tanpa tonjolan lokal. Target siluet: 1.348 (0.15) -> ~1.353,
  // 1.344 -> ~1.350, 1.339 -> ~1.343, 1.333 -> ~1.335, tetap monoton turun,
  // langkah max ~0.007, tanpa plateau/langkah/tonjolan baru. Muka/mata/mulut/
  // rambut/outfit/badan/tinggi/rasio TIDAK diubah.
  {
    const ss14 = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
    const RAISE14 = [[0.13, 0], [0.14, 0.003], [0.15, 0.005], [0.16, 0.006], [0.17, 0.004], [0.18, 0.002], [0.19, 0.001], [0.20, 0.001], [0.21, 0.001], [0.22, 0], [0.23, 0]];
    const raise14At = (ax) => {
      if (ax <= RAISE14[0][0] || ax >= RAISE14[RAISE14.length - 1][0]) return 0;
      for (let i = 0; i < RAISE14.length - 1; i++) {
        const [x0, y0] = RAISE14[i], [x1, y1] = RAISE14[i + 1];
        if (ax >= x0 && ax <= x1) return y0 + (y1 - y0) * (ax - x0) / (x1 - x0);
      }
      return 0;
    };
    let caps14 = [];
    seragam.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry, p = g.parameters || {};
      if (g.type === 'SphereGeometry' && Math.abs(p.radius - 0.05) < 0.001 && p.widthSegments === 18 && p.heightSegments === 16) caps14.push(o);
    });
    seragam.updateMatrixWorld(true);
    const wv14 = new THREE.Vector3();
    caps14.forEach((c) => {
      const pos = c.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        wv14.copy(v);
        c.localToWorld(wv14);
        const r = raise14At(Math.abs(wv14.x));
        if (r === 0) continue;
        const w = ss14(1.26, 1.315, wv14.y); // 1 di puncak, 0 di bawah tengah kubah
        if (w === 0) continue;
        wv14.y += r * w;
        c.worldToLocal(wv14);
        pos.setXYZ(i, wv14.x, wv14.y, wv14.z);
      }
      pos.needsUpdate = true;
      c.geometry.computeVertexNormals();
    });
    seragam.updateMatrixWorld(true);
    console.log('[tasya-hybrid] shoulders raised a little more: caps=' + caps14.length);
  }

  // ---------- 15. LANGSINGIN BADAN (runtime-only, user 2026-12-01 02:54 WIB
  // "tinggal langsingin, badanmu, gemuk itu" + "tinggal tangannya, jangan
  // digemukin" + "dikurusin" — tangan juga dikurusin) ----------
  // Diagnosa probe (_probe-tasya-slim.mjs, dunia): kemeja hem 0.408 (PALING
  // lebar!), pinggang 0.310, dada 0.350 — pinggang/dada 0.89, hampir tidak ada
  // lekuk; lengan Ø ~0.106, betis Ø ~0.108, paha Ø ~0.138. Badan memang gemuk.
  // Perbaikan: (a) kemeja: profil halus di bawah ny=0.80 (hem 0.86, pinggang
  // 0.84, dada 0.90, taper ke 1.0 di ny=0.85) — pita atas ny>=0.85 (kerah +
  // lereng bahu yang disetujui user "pas") TIDAK disentuh; z ikut setengah
  // dari pengurangan x supaya tidak jadi papan datar. (b) placket + kancing
  // depan ikut ditarik ke dalam (z *= fz) supaya tidak melayang. (c) lengan:
  // taper 1.0 di tepi atas sleeve -> 0.88 di bawah (siluet bahu tidak berubah);
  // manset 0.90 + tombol manset ikut ke dalam. (d) kaki: paha 0.88, lutut
  // 0.88, betis 0.86, kaos kaki 0.88 (filter radiusBottom 0.036 — BUKAN leher);
  // boots TIDAK diubah. (e) tangan: telapak + jari + thenar dikurusin 0.85
  // (x/z saja, panjang jari tetap) + posisi x jari/jempol/thenar digeser ke
  // dalam 0.85 supaya tangan benar-benar lebih langsing, bukan cuma jarinya.
  // Kapsul bahu TIDAK disentuh (lereng bahu yang disetujui tetap). Muka/mata/
  // mulut/rambut/outfit/tinggi/rasio TIDAK diubah.
  {
    const ss15 = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
    // profil kemeja [ny, fx], interpolasi linear antar titik kontrol
    const PROF15 = [[0, 0.86], [0.10, 0.865], [0.20, 0.855], [0.38, 0.84], [0.50, 0.865], [0.65, 0.885], [0.72, 0.90], [0.80, 0.96], [0.85, 1.0], [1.0, 1.0]];
    const fx15At = (ny) => {
      if (ny <= PROF15[0][0]) return PROF15[0][1];
      if (ny >= PROF15[PROF15.length - 1][0]) return PROF15[PROF15.length - 1][1];
      for (let i = 0; i < PROF15.length - 1; i++) {
        const [x0, y0] = PROF15[i], [x1, y1] = PROF15[i + 1];
        if (ny >= x0 && ny <= x1) return y0 + (y1 - y0) * (ny - x0) / (x1 - x0);
      }
      return 1;
    };
    const fz15At = (ny) => { const fx = fx15At(ny); return 1 - (1 - fx) * 0.5; };
    // cari mesh: kemeja / placket / kancing / lengan / manset / kaki / telapak
    let shirt15 = null, placket15 = null;
    const buttons15 = [], sleeves15 = [], cuffs15 = [], cuffBtns15 = [];
    const thighs15 = [], knees15 = [], calves15 = [], socks15 = [];
    const palms15 = [];
    seragam.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry, p = g.parameters || {};
      if (g.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.14) < 0.002 && Math.abs(p.height - 0.415) < 0.002) shirt15 = o;
      else if (g.type === 'TubeGeometry') placket15 = o;
      else if (g.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.0042) < 0.0005 && Math.abs(p.height - 0.003) < 0.0005) buttons15.push(o);
      else if (g.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.044) < 0.002 && Math.abs(p.height - 0.365) < 0.002) sleeves15.push(o);
      else if (g.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.042) < 0.002 && Math.abs(p.height - 0.042) < 0.002) cuffs15.push(o);
      else if (g.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.0036) < 0.0005 && Math.abs(p.height - 0.003) < 0.0005) cuffBtns15.push(o);
      else if (g.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.062) < 0.002 && Math.abs(p.height - 0.255) < 0.002) thighs15.push(o);
      else if (g.type === 'SphereGeometry' && Math.abs(p.radius - 0.049) < 0.001 && p.widthSegments === 16) knees15.push(o);
      else if (g.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.049) < 0.002 && Math.abs(p.height - 0.270) < 0.002) calves15.push(o);
      else if (g.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.039) < 0.002 && Math.abs(p.radiusBottom - 0.036) < 0.002) socks15.push(o);
      else if (g.type === 'BoxGeometry' && Math.abs(p.width - 0.042) < 0.001 && Math.abs(p.height - 0.052) < 0.001 && Math.abs(p.depth - 0.019) < 0.001) palms15.push(o);
    });
    const v15 = new THREE.Vector3();
    const slimXZ = (mesh, f) => {
      const pos = mesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        v15.fromBufferAttribute(pos, i);
        pos.setXYZ(i, v15.x * f, v15.y, v15.z * f);
      }
      pos.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    };
    // (a) kemeja
    if (shirt15) {
      const pos = shirt15.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        v15.fromBufferAttribute(pos, i);
        const ny = (v15.y + 0.2075) / 0.415;
        if (ny >= 0.85) continue;
        pos.setXYZ(i, v15.x * fx15At(ny), v15.y, v15.z * fz15At(ny));
      }
      pos.needsUpdate = true;
      shirt15.geometry.computeVertexNormals();
    }
    // (b) placket + kancing (anak torso; kemeja di torso y=0.198)
    if (placket15) {
      const pos = placket15.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        v15.fromBufferAttribute(pos, i);
        const ny = (v15.y - 0.198 + 0.2075) / 0.415;
        if (ny >= 0.85) continue;
        pos.setZ(i, v15.z * fz15At(ny));
      }
      pos.needsUpdate = true;
      placket15.geometry.computeVertexNormals();
    }
    buttons15.forEach((b) => {
      const ny = (b.position.y - 0.198 + 0.2075) / 0.415;
      if (ny >= 0.85) return;
      b.position.z *= fz15At(ny);
    });
    // (c) lengan: taper 1.0 di tepi atas -> 0.88 di bawah; manset 0.90
    sleeves15.forEach((s) => {
      const pos = s.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        v15.fromBufferAttribute(pos, i);
        const f = 0.88 + 0.12 * ss15(0.05, 0.15, v15.y);
        pos.setXYZ(i, v15.x * f, v15.y, v15.z * f);
      }
      pos.needsUpdate = true;
      s.geometry.computeVertexNormals();
    });
    cuffs15.forEach((c) => slimXZ(c, 0.90));
    cuffBtns15.forEach((b) => { b.position.x *= 0.90; b.position.z *= 0.90; });
    // (d) kaki: paha 0.88, lutut 0.88, betis 0.86, kaos kaki 0.88
    thighs15.forEach((t) => slimXZ(t, 0.88));
    knees15.forEach((k) => slimXZ(k, 0.88));
    calves15.forEach((c) => slimXZ(c, 0.86));
    socks15.forEach((s) => slimXZ(s, 0.88));
    // (e) tangan: dikurusin 0.85 (x/z saja) + posisi x jari/jempol/thenar ke dalam
    palms15.forEach((palm) => {
      const handPivot = palm.parent;
      if (!handPivot || !handPivot.isGroup) return;
      handPivot.traverse((o) => {
        if (o.isMesh && o.geometry && o.geometry.attributes.position) slimXZ(o, 0.85);
        if (o !== handPivot) o.position.x *= 0.85;
      });
    });
    seragam.updateMatrixWorld(true);
    console.log('[tasya-hybrid] slim body: shirt=' + !!shirt15 + ' placket=' + !!placket15 + ' buttons=' + buttons15.length + ' sleeves=' + sleeves15.length + ' cuffs=' + cuffs15.length + ' cuffBtns=' + cuffBtns15.length + ' thighs=' + thighs15.length + ' knees=' + knees15.length + ' calves=' + calves15.length + ' socks=' + socks15.length + ' palms=' + palms15.length);
  }

  // ---------- 16. PENDEKIN ROK + GEDEIN PAHA DIKIT (runtime-only, user 2026-12-01 03:03 WIB
  // "roknya pendekin beb, pahanya sedikit gede biar nggak lurus") ----------
  // Diagnosa probe (_probe-tasya-skirt.mjs, dunia): rok plisket cone radiusTop
  // 0.145 / radiusBottom 0.236, tinggi lokal 0.385 (11 ring), hem dunia y 0.543,
  // lebar hem 0.566 (setengah 0.283), pinggang rok y 0.968 (di balik kemeja, hem
  // kemeja 0.929). Paha Ø 0.120 (setelah SECTION 15), lutut Ø ~0.092.
  // Perbaikan: (a) rok: POTONG hem naik mengikuti cone yang sama — t' = t*0.90
  // (t=0 pinggang, 1 hem), radius ikut r_cone(t')/r_cone(t), jadi rok lebih
  // pendek ~0.043 dunia (hem 0.543 -> ~0.586) + hem sedikit lebih sempit,
  // pinggang rok TIDAK bergerak (tetap di balik kemeja), lipatan plisket tetap
  // (faktor radius seragam per ring). (b) paha: REBUILD CylinderGeometry dgn
  // heightSegments 8 (aslinya 1 — cuma 2 ring, tidak bisa dibentuk) + profil
  // lekuk: 1.03 di lutut -> 1.10 di tengah-atas (t~0.65) -> 1.056 di pinggul,
  // dikali 0.88 (SECTION 15 dipertahankan), jadi paha sedikit lebih gede + ada
  // lekuknya, bukan tabung lurus; lutut/betis/kaos kaki/boots TIDAK diubah.
  // Pundak (SECTION 14, disetujui "pas"), kemeja, muka/rambut/tangan TIDAK disentuh.
  {
    // (a) rok
    let skirt16 = null;
    const thighs16 = [];
    seragam.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry, p = g.parameters || {};
      if (g.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.145) < 0.002 && p.openEnded === true) skirt16 = o;
      else if (g.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.062) < 0.002 && Math.abs(p.height - 0.255) < 0.002) thighs16.push(o);
    });
    const v16 = new THREE.Vector3();
    if (skirt16) {
      const pos = skirt16.geometry.attributes.position;
      const RT16 = 0.145, RB16 = 0.236, H16 = 0.385, YT16 = 0.1925, F16 = 0.90;
      const rCone16 = (t) => RT16 + t * (RB16 - RT16);
      for (let i = 0; i < pos.count; i++) {
        v16.fromBufferAttribute(pos, i);
        const t = (YT16 - v16.y) / H16; // 0 pinggang, 1 hem
        const tp = t * F16;
        const f = rCone16(tp) / rCone16(t);
        pos.setXYZ(i, v16.x * f, YT16 - tp * H16, v16.z * f);
      }
      pos.needsUpdate = true;
      skirt16.geometry.computeVertexNormals();
    }
    // (b) paha: rebuild sekali per geometri unik, lalu deformasi profil
    const doneGeo16 = new Set();
    thighs16.forEach((th) => {
      const g = th.geometry, p = g.parameters || {};
      if (doneGeo16.has(g)) return;
      doneGeo16.add(g);
      if ((p.heightSegments || 1) < 8) {
        const ng = new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, p.radialSegments || 24, 8, !!p.openEnded);
        g.dispose();
        th.geometry = ng;
      }
      const pos = th.geometry.attributes.position;
      const H = th.geometry.parameters.height;
      for (let i = 0; i < pos.count; i++) {
        v16.fromBufferAttribute(pos, i);
        const t = (v16.y + H / 2) / H; // 0 lutut, 1 pinggul
        const prof = 1.03 + 0.07 * Math.exp(-Math.pow((t - 0.65) / 0.35, 2));
        const f = 0.88 * prof; // 0.88 = SECTION 15, dipertahankan
        pos.setXYZ(i, v16.x * f, v16.y, v16.z * f);
      }
      pos.needsUpdate = true;
      th.geometry.computeVertexNormals();
    });
    seragam.updateMatrixWorld(true);
    console.log('[tasya-hybrid] skirt+thighs: skirt=' + !!skirt16 + ' thighs=' + thighs16.length);
  }

  return {
    group: seragam,
    headY: headCenter.y,
    headRadius: headRadius,
    totalHeight: totalFinal,
    headHeight: headFinalH,
    meshCount: meshCount,
    updateFn: (dt, time, mode, spd) => seragam.userData.update(dt, { mode, speed: spd, elapsed: time }),
  };
}

function buildNaraHybrid(THREE) {
  // ---------- 1. Kepala Nara v3d dari kode studio ----------
  // Pipeline sama seperti buildNaraV3 di anime-face-v3.html, TANPA
  // scaleToHeight dan TANPA anime style (toon/outline) — kepala dipakai
  // mentah (PBR) supaya nyatu dengan badan baru yang juga PBR.
  const studio = withRibbon(() => buildBlueHoodieCharacter(), window.__naraRibbon);
  // FIX runtime: celah cangkang dalam jatuh di samping -> putar +90 deg.
  fixInnerShellGap(studio, 'nara');
  // FIX runtime: senyum di z 0.352 terbenam di dalam muka -> dorong depan.
  studio.userData.headGroup.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.parameters) return;
    const p = o.geometry.parameters;
    if (p.radius === 0.031 && o.geometry.type === 'TorusGeometry') o.position.z = 0.415;
  });
  // FIX runtime: mata kekecilan vs referensi — besarkan 1.3x + turunkan.
  if (studio.userData.eyes) studio.userData.eyes.forEach((e) => { e.scale.setScalar(1.3); e.position.y -= 0.012; });
  // v3c/v3d: poni rapat berlapis + massa ubun-ubun + rambut dipanjangin
  // sampai dada + tint navy gelap. (Kerah v3c jatuh di torso studio yang
  // dibuang — kerah badan baru yang dipakai.)
  densifyNaraHairV3c(studio);
  checkNaN(studio, 'nara-v3d');
  const oldHead = studio.userData.headGroup;
  if (!oldHead) throw new Error('v3d headGroup tidak ketemu');

  // ---------- 1b. FIX runtime: panjangin rambut belakang PER HELAI (user 2026-12-01 01:35 WIB) ----------
  // 20 helai panjang lapis (g) (minY lokal < -0.80, ujung dunia 1.22-1.26) dipanjangin
  // SATU PER SATU sampai dada tengah/pinggang (ujung lokal -1.32..-1.86, bervariasi
  // per helai: depan/samping lebih pendek, belakang-tengah paling panjang) — BUKAN
  // scale seragam. Tiap helai juga didorong radial ke luar (t^1.5, maks 0.45 lokal)
  // supaya ujungnya jatuh DI LUAR siluet torso, bukan ketelan hoodie. Pivot y -0.30
  // (setinggi dagu): akar + ubun-ubun + poni TIDAK berubah, muka TIDAK disentuh.
  (function lengthenNaraBackHair() {
    const hairRootFix = findHairRoot(oldHead);
    if (!hairRootFix) { console.log('[nara-hybrid-fix] hairRoot tidak ketemu'); return; }
    const Y0 = -0.30;
    let n = 0;
    const tips = [];
    hairRootFix.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
      if (o.geometry.type !== 'BufferGeometry') return;
      const mm = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!mm || !mm.map) return;
      const g = o.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      const bb = g.boundingBox;
      if (bb.min.y > -0.80) return; // hanya 20 helai panjang lapis (g)
      const cX = (bb.max.x + bb.min.x) / 2, cZ = (bb.max.z + bb.min.z) / 2;
      const rLen = Math.hypot(cX, cZ) || 1;
      const rX = cX / rLen, rZ = cZ / rLen;
      const backness = Math.min(1, Math.max(0, (0.20 - cZ) / 0.55));
      const sideness = Math.min(1, Math.abs(cX) / 0.35);
      const T = -1.15 - 0.65 * backness - 0.25 * sideness + ((n % 3) - 1) * 0.05;
      const m = bb.min.y;
      const f = (T - Y0) / (m - Y0);
      const push = 0.45;
      const pos = g.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        if (v.y >= Y0) continue;
        const t = (Y0 - v.y) / (Y0 - m);
        const nY = Y0 + (v.y - Y0) * f;
        const p = push * Math.pow(t, 1.5);
        pos.setXYZ(i, v.x + rX * p, nY, v.z + rZ * p);
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
      g.computeBoundingBox();
      tips.push(+g.boundingBox.min.y.toFixed(2));
      n++;
    });
    console.log('[nara-hybrid-fix] back hair lengthened: ' + n +
      ' strands, new tips local y: [' + tips.join(', ') + ']');
  })();
  checkNaN(studio, 'nara-v3d-fix');

  // Ukur kepala v3d dalam koordinat lokal headGroup (origin = tengah kepala).
  const probeScene = new THREE.Scene();
  oldHead.position.set(0, 0, 0);
  oldHead.rotation.set(0, 0, 0);
  oldHead.scale.set(1, 1, 1);
  probeScene.add(oldHead);
  probeScene.updateMatrixWorld(true);
  const headGroupBox = new THREE.Box3().setFromObject(oldHead);
  // Mesh kepala = mesh kulit studio (#ffe4d4, MeshStandardMaterial, tanpa
  // map) dengan bbox TERBESAR di headGroup (telinga tidak ada di kepala
  // studio; pengaman kalau ada mesh kulit kecil lain).
  let headMesh = null, headMeshBox = null, headMeshH = -1;
  oldHead.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m && m.isMeshStandardMaterial && !m.map && m.color && m.color.getHex() === 0xffe4d4) {
      const b = new THREE.Box3().setFromObject(o);
      const h = b.max.y - b.min.y;
      if (h > headMeshH) { headMeshH = h; headMesh = o; headMeshBox = b; }
    }
  });
  if (!headMesh) throw new Error('headMesh kulit (#ffe4d4) tidak ketemu');
  const chinLocal = headMeshBox.min.y;        // dagu (bawah mesh kepala)
  const hairTopLocal = headGroupBox.max.y;    // ujung rambut paling atas
  const hairBottomLocal = headGroupBox.min.y; // ujung rambut paling bawah

  // ---------- 2. Badan BARU dari kode Nara baru (lengkap dulu), lalu lepas kepalanya ----------
  const baru = createCharacterModel(THREE);
  baru.updateMatrixWorld(true);
  let baruHead = null;
  baru.traverse((o) => {
    if (o.isGroup && o.children.length >= 5 &&
        Math.abs(o.position.y - 0.40) < 0.002 &&
        Math.abs(o.position.x) < 0.002 &&
        Math.abs(o.position.z + 0.004) < 0.002) {
      baruHead = o;
    }
  });
  if (!baruHead) throw new Error('kepala kode baru tidak ketemu');
  const torso = baruHead.parent;
  // Leher kode baru dipertahankan: pindah ke torso supaya tidak ada celah
  // antara dagu dan badan (leher studio ada di torso studio yang dibuang).
  let neckMesh = null;
  baruHead.traverse((o) => {
    if (o.isMesh && o.geometry && o.geometry.type === 'CylinderGeometry' &&
        o.geometry.parameters && Math.abs(o.geometry.parameters.height - 0.095) < 0.002) {
      neckMesh = o;
    }
  });
  if (neckMesh) torso.attach(neckMesh);
  else console.log('[nara-hybrid] WARNING: neckMesh kode baru tidak ketemu');

  // ---------- 2b. FIX runtime: badan langsing + lekukan (user 2026-12-01 01:35 WIB) ----------
  // Hoodie baru terlalu kotak/lurus dari depan: lebar pinggang (0.327) sama dengan
  // dada (0.328), jadi siluet kaku. Rampingkan torsoMesh (silinder hoodie) dengan
  // kurva pinggang: x dikali 0.85 di pinggang (ny 0.38), z dikali 0.93; dada, bahu,
  // hem tidak berubah (lebar pinggang jadi ~0.28 vs dada 0.33, hem 0.36).
  // Lengan + tangan + kaki + outfit TIDAK diubah. Kantong kanguru ikut masuk 0.004
  // supaya tidak mengambang (permukaan depan torso mundur di tinggi kantong).
  (function slimNaraTorso() {
    let torsoMeshFix = null;
    torso.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.parameters) return;
      const p = o.geometry.parameters;
      if (o.geometry.type === 'CylinderGeometry' &&
          Math.abs(p.radiusTop - 0.146) < 0.001 && Math.abs(p.height - 0.40) < 0.001) torsoMeshFix = o;
    });
    if (!torsoMeshFix) { console.log('[nara-hybrid-fix] torsoMesh tidak ketemu'); return; }
    const tp = torsoMeshFix.geometry.attributes.position;
    const tvv = new THREE.Vector3();
    for (let i = 0; i < tp.count; i++) {
      tvv.fromBufferAttribute(tp, i);
      const ny = (tvv.y + 0.20) / 0.40;
      const g = Math.exp(-Math.pow((ny - 0.38) / 0.16, 2));
      tvv.x *= 1 - 0.15 * g;
      tvv.z *= 1 - 0.07 * g;
      tp.setXYZ(i, tvv.x, tvv.y, tvv.z);
    }
    tp.needsUpdate = true;
    torsoMeshFix.geometry.computeVertexNormals();
    torso.children.forEach((c) => {
      if (!c.isGroup) return;
      if (Math.abs(c.position.x) < 0.001 && Math.abs(c.position.y - 0.095) < 0.002 &&
          Math.abs(c.position.z + 0.130) < 0.002) c.position.z += 0.004;
    });
    console.log('[nara-hybrid-fix] torso slimmed: waist x0.85 z0.93, pocket z -0.130 -> -0.126');
  })();

  // ---------- 2c. FIX runtime: pundak landai (user 2026-12-01 01:46 WIB "pundaknya beb") ----------
  // Diagnosa probe (dunia): kapsul bahu bola r=0.062 pusat (±0.189, 1.291),
  // ujung atas 1.358 MENDOME 0.019 di atas ujung hoodie (1.339) + ujung luar
  // x=0.256 menonjol ~0.087 ke luar siluet torso -> pundak kayak bantalan
  // bahu (epolet). Benerin: pipihkan kapsul (tidak mendome) + landai-kan sudut
  // atas hoodie (taper x baris atas + turunkan y di sisi luar) supaya garis
  // bahu mengalir dari leher ke lengan. Muka/rambut/badan/tinggi/rasio TIDAK diubah.
  (function slopeNaraShoulders() {
    const caps = [];
    torso.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'SphereGeometry' && Math.abs(p.radius - 0.062) < 0.001 && p.widthSegments === 18 && p.heightSegments === 16) caps.push(o);
    });
    caps.forEach((c) => { c.scale.set(0.75, 0.60, 0.75); c.position.y -= 0.01; });
    let torsoMesh2 = null;
    torso.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.parameters) return;
      const p = o.geometry.parameters;
      if (o.geometry.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.146) < 0.001 && Math.abs(p.height - 0.40) < 0.001) torsoMesh2 = o;
    });
    if (torsoMesh2) {
      const pos = torsoMesh2.geometry.attributes.position;
      const rows = 14, rowH = 0.40 / rows;
      const maxX = new Array(rows + 1).fill(0);
      const vv = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        vv.fromBufferAttribute(pos, i);
        const r = Math.round((vv.y + 0.20) / rowH);
        if (r >= 0 && r <= rows) maxX[r] = Math.max(maxX[r], Math.abs(vv.x));
      }
      for (let i = 0; i < pos.count; i++) {
        vv.fromBufferAttribute(pos, i);
        const ny = (vv.y + 0.20) / 0.40;
        if (ny < 0.80) continue;
        const f = (ny - 0.80) / 0.20;
        const s = f * f * (3 - 2 * f);
        const r = Math.round((vv.y + 0.20) / rowH);
        const nx = maxX[r] > 0 ? Math.abs(vv.x) / maxX[r] : 0;
        pos.setX(i, vv.x * (1 - 0.10 * s));
        pos.setY(i, vv.y - 0.02 * s * nx);
      }
      pos.needsUpdate = true;
      torsoMesh2.geometry.computeVertexNormals();
    }
    console.log('[nara-hybrid] shoulders sloped: caps=' + caps.length + ' torso=' + !!torsoMesh2);
  })();
  // Dagu kepala baru (diukur, bukan ditebak) -> posisi dagu kepala v3d.
  // Mesh kepala baru = mesh kulit 0xfce5d6 TERBESAR (telinga juga kulit).
  let newHeadMeshBox = null, newHeadH = -1;
  baruHead.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m && m.isMeshStandardMaterial && !m.map && m.color && m.color.getHex() === 0xfce5d6) {
      const b = new THREE.Box3().setFromObject(o);
      const h = b.max.y - b.min.y;
      if (h > newHeadH) { newHeadH = h; newHeadMeshBox = b; }
    }
  });
  if (!newHeadMeshBox) throw new Error('headMesh kode baru (#fce5d6) tidak ketemu');
  const torsoWorldY = torso.getWorldPosition(new THREE.Vector3()).y;
  const CHIN_TORSO = newHeadMeshBox.min.y - torsoWorldY;
  torso.remove(baruHead);

  // ---------- 3. Hitung skala kepala s dari rasio target ----------
  // Dagu diletakkan di CHIN_TORSO (sama seperti dagu kepala baru).
  // Total natural = torsoWorldY + CHIN_TORSO + s*(hairTopLocal - chinLocal).
  // Rasio target: tinggi mesh kepala / total = 1/6,8.
  const TARGET_RATIO = 6.8;
  const s = (torsoWorldY + CHIN_TORSO) /
    (TARGET_RATIO * headMeshH - (hairTopLocal - chinLocal));

  // ---------- 4. Pasang kepala v3d ke torso badan baru ----------
  oldHead.position.set(0, CHIN_TORSO - chinLocal * s, -0.004);
  oldHead.rotation.y = Math.PI; // studio +Z -> kode baru -Z
  oldHead.scale.setScalar(s);
  torso.add(oldHead);

  baru.updateMatrixWorld(true);

  // ---------- 2l. FIX runtime: PENDEKIN LEHER (user 2026-12-01 05:35 WIB
  // "nara lehernya di pendekin lg deh") ----------
  // Leher kode baru = silinder h 0.095 di torso (di-attach dari kepala baru).
  // Pendekin dengan menurunkan kepala (oldHead) sebesar NECK_DROP dan
  // memendekkan silinder leher yang sama besar, supaya leher tetap nyambung
  // (atas leher tetap di dagu, bawah tetap tertanam di torso). Diterapkan
  // SEBELUM skala akhir (section 5) supaya tinggi total tetap dinormalisasi
  // ke 1,645 — leher jadi lebih pendek RELATIF terhadap badan, tinggi total
  // tidak berubah. Diameter leher tidak diubah.
  {
    const NECK_DROP = 0.014;
    if (neckMesh) {
      const neckH = neckMesh.geometry.parameters ? neckMesh.geometry.parameters.height : 0.095;
      oldHead.position.y -= NECK_DROP;
      neckMesh.scale.y = (neckH - NECK_DROP) / neckH;
      neckMesh.position.y -= NECK_DROP / 2;
      baru.updateMatrixWorld(true);
      console.log('[nara-hybrid-fix] neck shortened: ' + neckH.toFixed(3) + ' -> ' + (neckH - NECK_DROP).toFixed(3) + ' (drop ' + NECK_DROP.toFixed(3) + ')');
    } else {
      console.log('[nara-hybrid-fix] neck shortened: SKIPPED (neckMesh tidak ketemu)');
    }
  }

  // ---------- 5. Ukur hybrid, skala ke tinggi total 1,645 ----------
  const fullBox = new THREE.Box3().setFromObject(baru);
  const totalNat = fullBox.max.y - fullBox.min.y;
  const k = 1.645 / totalNat;
  baru.scale.setScalar(k);
  baru.updateMatrixWorld(true);

  // ---------- 2d. FIX runtime: kecilin tudung hoodie (user 2026-12-01 01:57 WIB "iya biar rambutnya g ngebug") ----------
  // Diagnosa probe (dunia): collar luar TorusGeometry(0.118, 0.036) lebar 0.330,
  // tebal vertikal 0.136, puncak y 1.402 DI ATAS dagu (1.374) — cincinnya menelan
  // leher kayak pelampung. Inner collar (0.092, 0.024) tebal 0.090, puncak 1.390,
  // juga di atas dagu. Back hood bola 0.165 lebar 0.418 (lebih lebar dari torso
  // atas 0.388), puncak 1.446 hampir setinggi tengah kepala. Rambut: 61 helai di
  // pita tinggi cincin, 2641/2892 vertex (91%) dalam radius luar cincin — klip.
  // Perbaikan: pipihkan + kecilkan ketiga mesh tudung supaya jadi lipatan lembut
  // kayak referensi 2D (puncak di bawah dagu, lebar tidak melebihi torso), lalu
  // dorong helai rambut yang masih menembus cincin baru sedikit ke luar.
  // Muka/rambut (panjang + rapat tetap)/badan/pundak/tinggi/rasio TIDAK diubah.
  (function shrinkNaraHood() {
    const findMesh = (pred) => {
      let hit = null;
      baru.traverse((o) => { if (!hit && o.isMesh && pred(o)) hit = o; });
      return hit;
    };
    const collar = findMesh((o) => o.geometry && o.geometry.type === 'TorusGeometry' && Math.abs(o.geometry.parameters.radius - 0.118) < 0.001);
    const inner = findMesh((o) => o.geometry && o.geometry.type === 'TorusGeometry' && Math.abs(o.geometry.parameters.radius - 0.092) < 0.001);
    const backHood = findMesh((o) => o.geometry && o.geometry.type === 'SphereGeometry' && Math.abs(o.geometry.parameters.radius - 0.165) < 0.001);
    if (collar) { collar.scale.set(0.68, 0.38, 0.68); collar.position.y -= 0.008; }
    if (inner) { inner.scale.set(0.78, 0.40, 0.78); inner.position.y -= 0.006; }
    if (backHood) { backHood.scale.set(0.75, 0.70, 0.80); backHood.position.y -= 0.03; }
    baru.updateMatrixWorld(true);
    if (!collar) { console.log('[nara-hybrid-fix] hood: collar tidak ketemu'); return; }
    // Ukur cincin baru (dunia) -> radius luar + pita tinggi untuk cek klip rambut.
    const cb = new THREE.Box3().setFromObject(collar);
    const cc = new THREE.Vector3(); collar.getWorldPosition(cc);
    const outerR = Math.max(cb.max.x - cc.x, cc.x - cb.min.x, cb.max.z - cc.z, cc.z - cb.min.z);
    const clearR = outerR + 0.008;
    const y0 = cb.min.y - 0.04, y1 = cb.max.y + 0.04;
    // Dorong helai rambut yang menembus cincin baru ke luar (radial dari sumbu
    // leher), dengan taper halus di atas/bawah pita supaya helai tidak patah.
    let pushed = 0, pushedMeshes = 0;
    const v = new THREE.Vector3();
    const inv = new THREE.Matrix4();
    baru.traverse((o) => {
      if (!o.isMesh || !o.geometry || o.geometry.type !== 'BufferGeometry') return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!m || !m.map) return;
      const pos = o.geometry.attributes.position;
      inv.copy(o.matrixWorld).invert();
      let n = 0;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        if (v.y < y0 || v.y > y1) continue;
        const dx = v.x - cc.x, dz = v.z - cc.z;
        const d = Math.hypot(dx, dz);
        if (d >= clearR || d < 1e-6) continue;
        const wY = v.y < cb.min.y ? (v.y - y0) / 0.04 : v.y > cb.max.y ? (y1 - v.y) / 0.04 : 1;
        const w = Math.max(0, Math.min(1, wY));
        if (w <= 0) continue;
        const push = (clearR - d) * w;
        v.x += (dx / d) * push;
        v.z += (dz / d) * push;
        v.applyMatrix4(inv);
        pos.setXYZ(i, v.x, v.y, v.z);
        n++;
      }
      if (n > 0) {
        pos.needsUpdate = true;
        o.geometry.computeVertexNormals();
        o.geometry.computeBoundingBox();
        pushed += n; pushedMeshes++;
      }
    });
    baru.updateMatrixWorld(true);
    const cb2 = new THREE.Box3().setFromObject(collar);
    console.log('[nara-hybrid-fix] hood shrunk: collar outerR ' + outerR.toFixed(3) +
      ' thickY ' + (cb2.max.y - cb2.min.y).toFixed(3) + ' topY ' + cb2.max.y.toFixed(3) +
      ' | hair pushed: ' + pushed + ' verts in ' + pushedMeshes + ' strands');
  })();
  // ---------- 2n. FIX runtime: HAPUS tudung hoodie TOTAL (user 2026-12-01 11:02 WIB
  // "hapus aja nggak sih kupluknya, Kira sama Nara") ----------
  // MENGGANTIKAN SECTION 2m (pengecilan 0.45/0.44/0.46) — user minta DIHAPUS,
  // bukan dikecilin. Mesh backHood (bola 0.165) dihapus dari parent-nya,
  // punggung jadi rata bersih. Kerah hoodie + saku + lengan + badan +
  // rambut + muka TIDAK diubah (hoodie dari depan tetap kebaca sebagai hoodie).
  (function removeNaraHood() {
    const findMesh = (pred) => {
      let hit = null;
      baru.traverse((o) => { if (!hit && o.isMesh && pred(o)) hit = o; });
      return hit;
    };
    const backHood = findMesh((o) => o.geometry && o.geometry.type === 'SphereGeometry' && Math.abs(o.geometry.parameters.radius - 0.165) < 0.001);
    if (!backHood) { console.log('[nara-hybrid-fix] hood remove: backHood tidak ketemu (sudah dihapus?)'); return; }
    const parent = backHood.parent;
    if (parent) parent.remove(backHood);
    baru.updateMatrixWorld(true);
    console.log('[nara-hybrid-fix] hood remove: backHood REMOVED (mesh dihapus dari parent, punggung rata)');
  })();
  // ---------- 2e. FIX runtime: hoodie FITTED + tidak kaku (user 2026-12-01 02:04 WIB "kcilin g sih beb biar kaya org" + "biar g kaku") ----------
  // Diagnosa probe (dunia): hem hoodie 0.387 PALING LEBAR (lebih lebar dari
  // dada 0.349, bahu 0.348, pinggul jeans 0.312) — hoodie mengembang kayak
  // kotak; pinggang 0.300, dada 0.349. Lengan silinder r 0.052-0.06
  // (diameter 0.104-0.12) hampir setebal paha (0.136) — setelah badan
  // dilangsingin lengan pasti keliatan kegedean (prediksi user 02:04 WIB).
  // Perbaikan: (1) torso di-reshape dengan profil HALUS — smoothstep antar
  // titik kontrol (tanpa patahan, kurva mengalir): hem 0.387->0.335,
  // pinggang 0.300->0.262, dada 0.349->0.312, bahu 0.348->0.305.
  // (2) lengan dikecilin x/z 0.85, kapsul bahu 0.68/0.55/0.68, manset 0.85.
  // (3) lengan dimiringin ~2 deg ke dalam supaya tidak tegak kaku.
  // Tangan (telapak 0.053, panjang ~0.10) proporsional — TIDAK diubah.
  // Muka/rambut/tudung/kantong/jeans/sneakers/tinggi/rasio TIDAK diubah.
  (function fitNaraHoodie() {
    const ctrl = [[0.00, 0.866], [0.12, 0.875], [0.25, 0.910], [0.40, 0.875],
                  [0.55, 0.890], [0.70, 0.885], [0.85, 0.885], [1.00, 0.920]];
    function profX(ny) {
      if (ny <= ctrl[0][0]) return ctrl[0][1];
      for (let i = 0; i < ctrl.length - 1; i++) {
        const a = ctrl[i], b = ctrl[i + 1];
        if (ny <= b[0]) {
          const t = (ny - a[0]) / (b[0] - a[0]);
          const s = t * t * (3 - 2 * t);
          return a[1] + (b[1] - a[1]) * s;
        }
      }
      return ctrl[ctrl.length - 1][1];
    }
    let torsoMesh3 = null;
    torso.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.parameters) return;
      const p = o.geometry.parameters;
      if (o.geometry.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.146) < 0.001 && Math.abs(p.height - 0.40) < 0.001) torsoMesh3 = o;
    });
    if (!torsoMesh3) { console.log('[nara-hybrid-fix] fit: torsoMesh tidak ketemu'); return; }
    const pos = torsoMesh3.geometry.attributes.position;
    const vv = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      vv.fromBufferAttribute(pos, i);
      const ny = (vv.y + 0.20) / 0.40;
      const mx = profX(Math.max(0, Math.min(1, ny)));
      const mz = 1 - 0.35 * (1 - mx);
      pos.setXYZ(i, vv.x * mx, vv.y, vv.z * mz);
    }
    pos.needsUpdate = true;
    torsoMesh3.geometry.computeVertexNormals();
    // Kantong kanguru ikut masuk 0.004 supaya tetap nempel di permukaan depan.
    const pocketMesh = (() => {
      let hit = null;
      baru.traverse((o) => { if (!hit && o.isMesh && o.geometry && o.geometry.type === 'ExtrudeGeometry') hit = o; });
      return hit;
    })();
    if (pocketMesh && pocketMesh.parent && pocketMesh.parent.isGroup) pocketMesh.parent.position.z += 0.004;
    // Lengan: kecilin silinder lengan + manset, pipihkan kapsul bahu.
    const armCyls = [];
    baru.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.parameters) return;
      const p = o.geometry.parameters;
      if (o.geometry.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.052) < 0.001 && Math.abs(p.height - 0.37) < 0.001) armCyls.push(o);
    });
    armCyls.forEach((a) => a.scale.set(0.85, 1, 0.85));
    const cuffs = [];
    baru.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.parameters) return;
      const p = o.geometry.parameters;
      if (o.geometry.type === 'CylinderGeometry' && p.height && Math.abs(p.height - 0.047) < 0.005) {
        const wp = new THREE.Vector3(); o.getWorldPosition(wp);
        if (Math.abs(Math.abs(wp.x) - 0.189) < 0.01 && Math.abs(wp.y - 0.882) < 0.02) cuffs.push(o);
      }
    });
    cuffs.forEach((c) => c.scale.set(0.85, 1, 0.85));
    const caps2 = [];
    torso.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'SphereGeometry' && Math.abs(p.radius - 0.062) < 0.001 && p.widthSegments === 18 && p.heightSegments === 16) caps2.push(o);
    });
    caps2.forEach((c) => c.scale.set(0.68, 0.55, 0.68));
    // Lengan miring ~2 deg ke dalam (rileks, tidak tegak kaku) — hanya kalau
    // pivot lengan memang di bahu (world y 1.20-1.35) dan rantai tidak berotasi.
    // KEDUA lengan (kanan + kiri) dimiringin.
    const palms = [];
    baru.traverse((o) => {
      if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry' &&
          o.geometry.parameters && Math.abs(o.geometry.parameters.width - 0.044) < 0.002 &&
          Math.abs(o.geometry.parameters.height - 0.054) < 0.002) palms.push(o);
    });
    let tilted = 0;
    const tiltedGroups = new Set();
    palms.forEach((palm) => {
      const armGroup = palm.parent && palm.parent.parent;
      if (!armGroup || !armGroup.isGroup || tiltedGroups.has(armGroup)) return;
      const pivot = new THREE.Vector3();
      armGroup.getWorldPosition(pivot);
      let rotClean = Math.abs(armGroup.rotation.x) < 1e-6 && Math.abs(armGroup.rotation.y) < 1e-6 && Math.abs(armGroup.rotation.z) < 1e-6;
      let cur = armGroup.parent;
      while (cur && cur !== baru) {
        if (Math.abs(cur.rotation.x) > 1e-6 || Math.abs(cur.rotation.y) > 1e-6 || Math.abs(cur.rotation.z) > 1e-6) rotClean = false;
        cur = cur.parent;
      }
      const hasArm = armCyls.some((a) => { let p = a; while (p) { if (p === armGroup) return true; p = p.parent; } return false; });
      if (pivot.y >= 1.20 && pivot.y <= 1.35 && rotClean && hasArm) {
        armGroup.rotation.z = -Math.sign(pivot.x || 1) * 0.035;
        tiltedGroups.add(armGroup);
        tilted++;
      } else {
        console.log('[nara-hybrid-fix] fit: tilt dilewati pivotY=' + pivot.y.toFixed(3) + ' rotClean=' + rotClean + ' hasArm=' + hasArm);
      }
    });
    baru.updateMatrixWorld(true);
    console.log('[nara-hybrid-fix] fit: torso fitted, arms=' + armCyls.length + ' cuffs=' + cuffs.length + ' caps=' + caps2.length + ' tilted=' + tilted + ' pocket=' + !!pocketMesh);
  })();
  // ---------- 2f. FIX runtime: langsingin LEBIH JAUH + kerah NYATU sama hoodie ----------
  // (user 2026-12-01 02:11 WIB "langsingin lg beb" + "blom nyatu sama y hoddie
  // itu yg tdi kita kcilin")
  // Diagnosa probe (dunia, baseline setelah 2e): hem 0.335 / pinggang 0.264 /
  // dada 0.310 / bahu 0.308; lengan dia 0.095. Kerah: raycast dari depan
  // membuktikan cincin LUAR (torus r=0.118, lebar 0.224) TERKUBUR di dalam torso
  // depan — yang kelihatan dari depan cuma cincin DALAM (r=0.092) setipis ~0.01,
  // mundur 0.032 ke belakang dari permukaan dada (z -0.092 vs -0.124) — kerah
  // kebaca cincin terpisah yang mengambang, bukan menyatu. Penyebab: puncak
  // torso DATAR dan LEBAR (radius 0.134) sementara cincin luar cuma 0.112 —
  // cincin tenggelam di tengah plateau datar.
  // Perbaikan: (1) torso dilangsingin ~10% lagi dengan profil HALUS (pinggang
  // sedikit lebih dalam supaya kurva tetap kebaca), PLUS ujung atas (ny 0.95-1.0)
  // di-taper ekstra sampai radius puncak ~0.112 — SAMA dengan radius luar cincin
  // — jadi cincin duduk tepat di tepi neckline, bukan tenggelam di plateau.
  // (2) cincin luar dinaikin 0.006 + cincin dalam 0.004 supaya lebih banyak
  // tabung yang muncul di atas puncak torso (puncak tetap di bawah dagu 1.374).
  // (3) lengan dikecilin sedikit lagi (x0.94) + kapsul bahu 0.64 + kantong masuk
  // 0.005 supaya tetap proporsional dengan badan yang lebih langsing.
  // Muka/rambut/tudung (ukuran tetap kecil)/jeans/sneakers/tinggi/rasio TIDAK diubah.
  (function slimNaraMoreAndBlendCollar() {
    const ctrl = [[0.00, 0.90], [0.12, 0.90], [0.25, 0.90], [0.40, 0.88],
                  [0.55, 0.89], [0.70, 0.90], [0.85, 0.90], [0.95, 0.87], [1.00, 0.83]];
    function profX(ny) {
      if (ny <= ctrl[0][0]) return ctrl[0][1];
      for (let i = 0; i < ctrl.length - 1; i++) {
        const a = ctrl[i], b = ctrl[i + 1];
        if (ny <= b[0]) {
          const t = (ny - a[0]) / (b[0] - a[0]);
          const s = t * t * (3 - 2 * t);
          return a[1] + (b[1] - a[1]) * s;
        }
      }
      return ctrl[ctrl.length - 1][1];
    }
    const findMesh = (pred) => {
      let hit = null;
      baru.traverse((o) => { if (!hit && o.isMesh && pred(o)) hit = o; });
      return hit;
    };
    const torsoMesh = findMesh((o) => o.geometry && o.geometry.parameters &&
      o.geometry.type === 'CylinderGeometry' && Math.abs(o.geometry.parameters.radiusTop - 0.146) < 0.001 &&
      Math.abs(o.geometry.parameters.height - 0.40) < 0.001);
    if (!torsoMesh) { console.log('[nara-hybrid-fix] slim2: torsoMesh tidak ketemu'); return; }
    const pos = torsoMesh.geometry.attributes.position;
    const vv = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      vv.fromBufferAttribute(pos, i);
      const ny = (vv.y + 0.20) / 0.40;
      const mx = profX(Math.max(0, Math.min(1, ny)));
      const mz = 1 - 0.35 * (1 - mx);
      pos.setXYZ(i, vv.x * mx, vv.y, vv.z * mz);
    }
    pos.needsUpdate = true;
    torsoMesh.geometry.computeVertexNormals();
    // Kantong kanguru ikut masuk 0.005 (permukaan depan mundur lagi).
    const pocketMesh = (() => {
      let hit = null;
      baru.traverse((o) => { if (!hit && o.isMesh && o.geometry && o.geometry.type === 'ExtrudeGeometry') hit = o; });
      return hit;
    })();
    if (pocketMesh && pocketMesh.parent && pocketMesh.parent.isGroup) pocketMesh.parent.position.z += 0.005;
    // Lengan: kecilin sedikit lagi (x0.94) + manset x0.94 + kapsul bahu 0.64.
    const armCyls = [];
    baru.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.parameters) return;
      const p = o.geometry.parameters;
      if (o.geometry.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.052) < 0.001 && Math.abs(p.height - 0.37) < 0.001) armCyls.push(o);
    });
    armCyls.forEach((a) => a.scale.set(a.scale.x * 0.94, a.scale.y, a.scale.z * 0.94));
    const cuffs = [];
    baru.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.parameters) return;
      const p = o.geometry.parameters;
      if (o.geometry.type === 'CylinderGeometry' && p.height && Math.abs(p.height - 0.047) < 0.005) {
        const wp = new THREE.Vector3(); o.getWorldPosition(wp);
        if (Math.abs(Math.abs(wp.x) - 0.189) < 0.01 && Math.abs(wp.y - 0.882) < 0.02) cuffs.push(o);
      }
    });
    cuffs.forEach((c) => c.scale.set(c.scale.x * 0.94, c.scale.y, c.scale.z * 0.94));
    const caps = [];
    torso.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'SphereGeometry' && Math.abs(p.radius - 0.062) < 0.001 && p.widthSegments === 18 && p.heightSegments === 16) caps.push(o);
    });
    caps.forEach((c) => c.scale.set(0.64, 0.55, 0.64));
    // Kerah NYATU: naikin cincin luar +0.006 dan cincin dalam +0.004 supaya
    // tabungnya muncul di atas puncak torso yang sekarang menyempit ke radius
    // cincin — kerah jadi tepi neckline, bukan cincin terkubur. Ukuran cincin
    // TIDAK diubah (skala tetap dari 2d).
    const collar = findMesh((o) => o.geometry && o.geometry.type === 'TorusGeometry' && Math.abs(o.geometry.parameters.radius - 0.118) < 0.001);
    const inner = findMesh((o) => o.geometry && o.geometry.type === 'TorusGeometry' && Math.abs(o.geometry.parameters.radius - 0.092) < 0.001);
    if (collar) collar.position.y += 0.006;
    if (inner) inner.position.y += 0.004;
    baru.updateMatrixWorld(true);
    console.log('[nara-hybrid-fix] slim2: torso slimmed more, arms=' + armCyls.length + ' cuffs=' + cuffs.length + ' caps=' + caps.length + ' pocket=' + !!pocketMesh + ' collarRaised=' + !!collar + '/' + !!inner);
  })();
  // ---------- 2g. FIX runtime: tangan kayak Tasya (user 2026-12-01 02:21 WIB "ntr dlu sih nara tangannya bener beb kek km") ----------
  // Diagnosa probe (dunia): tangan Nara dan Tasya UKURANNYA SAMA (telapak
  // 0,055 vs 0,054 lebar, tangan total 0,105 vs 0,104 tinggi, jari r 0,005-0,0064
  // sama) — yang beda POSISI + POSE + OKLUSI:
  //  - pivot tangan Nara (±0,174, 0,861) 0,028 LEBIH RENDAH dari Tasya (±0,170, 0,889)
  //    -> tangan Nara jatuh di level pinggul, tempat pelvis jeans PALING LEBAR
  //    (radius x 0,156 x skala 1,06 = 0,165).
  //  - raycast dari depan membuktikan telapak Nara KETUTUP pelvis: di (x 0,16, y 0,81)
  //    yang kena duluan pelvis (z -0,06), telapak baru hit ke-2 (z -0,01); di
  //    (x 0,13, y 0,81-0,84) pelvis (z -0,09) + paha (z -0,057) menutup telapak.
  //    Tangan kebaca cuma selapis tipis di tepi pinggul, jari menekuk ke dalam.
  //  - jari Nara lebih menekuk (curl 0,32 vs Tasya 0,28) -> jari lebih pendek/
  //    stubby, ujung jari 0,758 vs Tasya 0,787.
  // Perbaikan (TANPA mengubah ukuran tangan — samain Tasya):
  //  (1) tangan digeser KE LUAR +0,020 (x) supaya telapak lepas dari siluet pinggul;
  //  (2) tangan digeser KE DEPAN -0,020 (z, arah kamera depan) supaya telapak
  //      duduk di depan permukaan depan pinggul;
  //  (3) tangan dinaikin +0,015 (y) supaya setinggi tangan Tasya (ujung telapak
  //      masuk sedikit ke dalam manset — wajar, tangan keluar dari manset);
  //  (4) jari dilurusin ke pose Tasya (curl 0,32 -> 0,28: komponen curl di
  //      rotation.z dikali 0,875; ibu jari ikut disesuaikan).
  // Muka/rambut/badan/kerah/outfit/tinggi/rasio TIDAK diubah.
  (function fixNaraHandsLikeTasya() {
    const palms = [];
    baru.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.parameters) return;
      const p = o.geometry.parameters;
      if (o.geometry.type === 'BoxGeometry' && Math.abs(p.width - 0.044) < 0.004 &&
          Math.abs(p.height - 0.054) < 0.004) palms.push(o);
    });
    let n = 0;
    palms.forEach((palm) => {
      const handPivot = palm.parent;
      const wp = new THREE.Vector3();
      handPivot.getWorldPosition(wp);
      const sideSign = wp.x > 0 ? 1 : -1;
      // (1)(2)(3) geser tangan: keluar + depan + naik (posisi lokal di armPivot;
      // armPivot cuma rotasi z ~2 deg, jadi lokal x/z ~ dunia x/z).
      handPivot.position.x += sideSign * 0.020;
      handPivot.position.y += 0.015;
      handPivot.position.z -= 0.020;
      // (4) lurusin jari ke curl Tasya 0,28 (dari 0,32): skala komponen curl 0,875.
      handPivot.children.forEach((ch) => {
        if (!ch.isGroup) return;
        const by = ch.position.y;
        if (Math.abs(by + 0.051) < 0.004) {
          // jari (4): baseJoint rotation.z = splay + curl*stagger
          const splay = (typeof ch.baseSplay === 'number') ? ch.baseSplay : 0;
          ch.rotation.z = splay + (ch.rotation.z - splay) * 0.875;
          ch.children.forEach((mj) => {
            if (mj.isGroup) mj.rotation.z *= 0.875;
          });
        } else if (Math.abs(by + 0.028) < 0.004 && Math.abs(ch.position.z + 0.007) < 0.004) {
          // ibu jari: base -sideSign*(0,60 - curl*0,20), mid sideSign*(0,28 + curl*0,34)
          ch.rotation.z -= sideSign * 0.008;
          ch.children.forEach((mj) => {
            if (mj.isGroup) mj.rotation.z -= sideSign * 0.0136;
          });
        }
      });
      n++;
    });
    baru.updateMatrixWorld(true);
    console.log('[nara-hybrid-fix] hands like Tasya: pivots=' + n + ' (out +0.020, fwd -0.020, up +0.015, curl 0.32->0.28)');
  })();
  // ---------- 2h. FIX runtime: pundak NEMPEL ke badan (user 2026-12-01 02:33 WIB "pundak ny g nempel itu" + koreksi 02:35 WIB: KEDUA pundak) ----------
  // Diagnosa probe (dunia): di pita bahu y 1.28-1.30, tepi depan torso cuma
  // x 0.115-0.12, sedangkan kapsul bahu (r 0.062, skala 0.64/0.55/0.64,
  // pusat ±0.188/1.28) tepi dalamnya x 0.144 — ada strip ~0.024-0.029 antara
  // torso dan kapsul yang cuma ketutup helai rambut tipis di depan
  // (z -0.09..-0.12); kapsul kecil + tersembunyi di belakang permukaan depan
  // torso, jadi bahu kebaca tabung terpisah dengan garis pemisah (screenshot
  // user dev-shots/nara-shoulder-gap-target.jpg, coretan merah di pundak kiri;
  // user koreksi: pundak kanan juga sama). Silinder lengan tepi dalam x 0.124
  // cuma bersentuhan tangensial dengan tepi torso 0.12.
  // Perbaikan (SIMETRIS, kedua pundak):
  //  (1) kapsul bahu dibesarkan (0.64/0.55/0.64 -> 0.95/0.70/0.90) + dipasang
  //      SIMETRIS di atas silinder lengan (pusat dunia ±0.170, 1.281): tepi
  //      dalam 0.111 (tumpang tindih dengan tepi torso 0.12), tepi luar 0.229
  //      (tetap di dalam siluet lengan 0.239), puncak 1.324 (tetap di bawah
  //      ujung torso 1.339 — tidak mendome kayak epolet), depan z -0.056
  //      (sedikit di depan permukaan torso di pertemuan, jadi bahu mengalir
  //      mulus). Pasang lewat koordinat dunia (worldToLocal), BUKAN geser
  //      lokal — lihat jebakan di bawah.
  //  (2) grup lengan digeser ke dalam 0.012 (dunia) supaya lengan atas menempel
  //      ke torso (tepi dalam silinder 0.124 -> 0.112, tumpang tindih dengan
  //      torso di y 1.22-1.28). Tangan ikut masuk 0.012: telapak ±0.195 -> ±0.183,
  //      tetap di luar radius pelvis 0.165 + tetap di depan (z -0.021) — fix
  //      tangan 2g (kelihatan kayak Tasya) TIDAK rusak.
  // Muka/rambut/badan/kerah/outfit/tinggi/rasio TIDAK diubah.
  (function attachNaraShoulders() {
    // Geser grup lengan ke dalam (kedua sisi) — cari lewat telapak seperti 2e.
    const palms = [];
    baru.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.parameters) return;
      const p = o.geometry.parameters;
      if (o.geometry.type === 'BoxGeometry' && Math.abs(p.width - 0.044) < 0.004 && Math.abs(p.height - 0.054) < 0.004) palms.push(o);
    });
    const moved = new Set();
    palms.forEach((palm) => {
      const armGroup = palm.parent && palm.parent.parent;
      if (!armGroup || !armGroup.isGroup || moved.has(armGroup)) return;
      const pivot = new THREE.Vector3();
      armGroup.getWorldPosition(pivot);
      if (pivot.y < 1.20 || pivot.y > 1.35) return;
      armGroup.position.x -= Math.sign(pivot.x || 1) * (0.012 / k);
      moved.add(armGroup);
    });
    baru.updateMatrixWorld(true);
    // Kapsul bahu: besarkan + pasang SIMETRIS lewat koordinat dunia.
    // JEBAKAN (ditemukan probe): kapsul adalah ANAK grup lengan (pivot bahu,
    // rotasi tilt ∓0.035) — posisi lokal kapsul (-0.0149, -0.01) ikut terputar,
    // jadi geser lokal yang sama menghasilkan posisi dunia ASIMETRIS (kanan
    // 0.160, kiri -0.192). Karena itu kapsul dipasang lewat koordinat DUNIA
    // (worldToLocal) SETELAH grup lengan digeser, bukan dengan geser lokal.
    // Target: pusat kapsul tepat di atas silinder lengan (±0.170, 1.281).
    const caps = [];
    torso.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'SphereGeometry' && Math.abs(p.radius - 0.062) < 0.001 && p.widthSegments === 18 && p.heightSegments === 16) caps.push(o);
    });
    const capWorld = [];
    caps.forEach((c) => {
      c.scale.set(0.95, 0.70, 0.90);
      const ag = c.parent;
      const pw = new THREE.Vector3();
      ag.getWorldPosition(pw);
      const target = new THREE.Vector3(Math.sign(pw.x || 1) * 0.170, 1.281, 0);
      c.position.copy(ag.worldToLocal(target));
      const w = new THREE.Vector3();
      c.getWorldPosition(w);
      capWorld.push(+w.x.toFixed(3));
    });
    baru.updateMatrixWorld(true);
    console.log('[nara-hybrid-fix] shoulders attached: caps=' + caps.length + ' capWorldX=[' + capWorld.join(', ') + '] armGroupsMoved=' + moved.size);
  })();
  // ---------- 2i. FIX runtime: kempesin BENJOLAN kapsul bahu (user 2026-12-01 02:41 WIB "jgn terlalu kembunh" + "perhatiin, kayak benjolan nggak?" + "coba kanan juga") ----------
  // Diagnosa probe (dunia, baseline setelah 2h): kapsul (0.95/0.70/0.90,
  // pusat ±0.170/1.281) box x [0.105,0.235] y [1.232,1.330] — puncak 1.324
  // mendome 0.031 DI ATAS ujung silinder lengan (1.293) + tepi luar 0.235
  // menonjol 0.008 ke luar siluet lengan (0.227) -> kebaca BENJOLAN bulat
  // di kedua pundak (screenshot user dev-shots/nara-shoulder-lump-target.jpg,
  // coretan merah di pundak kiri; user: kanan juga sama).
  // Perbaikan (SIMETRIS, kedua pundak): pipihkan kapsul jadi bantalan datar
  // (0.80/0.45/0.70) + geser pusat sedikit ke dalam (±0.163, 1.278):
  // tepi dalam 0.113 (tetap tumpang tindih dengan tepi torso 0.12),
  // tepi luar 0.213 (di DALAM siluet lengan 0.227 — tidak menonjol lagi),
  // puncak 1.306 (cuma 0.013 di atas ujung lengan — lereng halus, bukan dome),
  // z ±0.043 (di dalam lebar lengan 0.051 — tidak mengembung depan/belakang).
  // Pasang lewat koordinat dunia (worldToLocal) seperti 2h — kapsul adalah
  // ANAK grup lengan yang ter-tilt, geser lokal menghasilkan posisi asimetris.
  // Muka/rambut/tangan/badan/kerah/outfit/tinggi/rasio TIDAK diubah.
  (function deflateNaraShoulderLumps() {
    const caps = [];
    torso.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'SphereGeometry' && Math.abs(p.radius - 0.062) < 0.001 && p.widthSegments === 18 && p.heightSegments === 16) caps.push(o);
    });
    baru.updateMatrixWorld(true);
    const capWorld = [];
    caps.forEach((c) => {
      c.scale.set(0.80, 0.45, 0.70);
      const ag = c.parent;
      const pw = new THREE.Vector3();
      ag.getWorldPosition(pw);
      const target = new THREE.Vector3(Math.sign(pw.x || 1) * 0.163, 1.278, 0);
      c.position.copy(ag.worldToLocal(target));
      const w = new THREE.Vector3();
      c.getWorldPosition(w);
      capWorld.push(+w.x.toFixed(3));
    });
    baru.updateMatrixWorld(true);
    console.log('[nara-hybrid-fix] shoulder lumps deflated: caps=' + caps.length + ' capWorldX=[' + capWorld.join(', ') + ']');
  })();
  // ---------- 2j. FIX runtime: POTONG tepi luar pundak/lengan atas ikut garis merah user (user 2026-12-01 02:48 WIB "yg ku garisin di ptong bisa g" + follow-up "jadi bentuknya nggak persegi panjang") ----------
  // Diagnosa probe (dunia, baseline setelah 2i, _probe-nara-trim.mjs):
  //   profil tepi luar (depan): y 1.30 -> 0.196, y 1.28 -> 0.220, y 1.26-1.16 -> 0.218,
  //   y 1.14 -> 0.222, y 1.12 -> 0.228, y 1.10 -> 0.232, y 1.06 -> 0.236 (flare
  //   bawah lengan), y 1.04-0.90 -> 0.212-0.214.
  //   Garis merah user (dev-shots/nara-shoulder-trim-target.jpg, piksel merah
  //   dipetakan ke dunia via geometri crop fullbody + kamera frameFull, dua
  //   metode pemetaan sepakat +-0.01): baji kanan dari (|x| 0.16, y 1.34) ke
  //   (0.23, y 1.23); garis kiri dari (0.225, y 1.36) ke (0.28, y 1.24).
  //   Artinya tepi luar BARU: y 1.30 -> ~0.185, y 1.28 -> ~0.198, y 1.26 -> ~0.211,
  //   y 1.24 -> ~0.224, y <= 1.22 tidak berubah. Potongan terbesar di y ~1.28
  //   (~0.022), mengecil ke atas (puncak kapsul sudah menyempit sendiri) dan
  //   ke bawah (habis di y 1.22).
  // Perbaikan (SIMETRIS, kedua pundak) — BUKAN potong lurus/kotak: tarikan ke
  // dalam mengikuti kurva SMOOTHSTEP terhadap y (0 di y<=1.22, penuh di
  // y>=1.37), jadi tepi luar baru adalah lekuk bahu natural yang melengkung
  // mulus (curam di tengah, landai di kedua ujung), bukan persegi panjang:
  //   pull(y) = 0.045 * smoothstep(1.22, 1.37, y), hanya di sisi LUAR
  //   (faktor o = 0 di sumbu lengan, 1 di permukaan luar) — sisi DALAM tidak
  //   bergerak (pundak tetap NEMPEL ke torso, tanpa celah), depan/belakang
  //   tidak bergerak, tangan (y<1.22) tidak bergerak, lengan bawah y<1.22
  //   tidak berubah (tidak jadi kurus).
  //   (a) kapsul bahu (323 verts, 18x16 — resolusi cukup): deformasi vertex
  //       langsung di ruang dunia (localToWorld -> tarik x -> worldToLocal).
  //   (b) silinder lengan: geometry-nya heightSegments=1 (cuma 2 ring, tidak
  //       bisa di-taper mulus) -> REBUILD geometry baru CylinderGeometry
  //       (0.052, 0.06, 0.37, 18, 12) — radius/tinggi/UV SAMA, cuma lebih
  //       banyak ring — lalu deformasi yang sama. Material/mesh tidak diganti.
  // Muka/rambut/tangan/badan/kerah/outfit/tinggi/rasio TIDAK diubah.
  (function trimNaraOuterShoulder() {
    const P = 0.045, Y0 = 1.22, Y1 = 1.37;
    const ss = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    baru.updateMatrixWorld(true);
    const caps = [];
    torso.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'SphereGeometry' && Math.abs(p.radius - 0.062) < 0.001 && p.widthSegments === 18 && p.heightSegments === 16) caps.push(o);
    });
    const sleeves = [];
    baru.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.parameters) return;
      const p = o.geometry.parameters;
      if (o.geometry.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.052) < 0.001 && Math.abs(p.height - 0.37) < 0.001) sleeves.push(o);
    });
    // (b) rebuild silinder lengan dengan heightSegments=12 (bentuk + UV sama).
    let rebuilt = 0;
    sleeves.forEach((a) => {
      const p = a.geometry.parameters;
      const ng = new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, p.radialSegments, 12, p.openEnded);
      a.geometry.dispose();
      a.geometry = ng;
      rebuilt++;
    });
    baru.updateMatrixWorld(true);
    // Deformasi: tarik sisi luar ke dalam, pull = kurva smoothstep thd y dunia.
    const trimMesh = (mesh, rLocal) => {
      const pos = mesh.geometry.attributes.position;
      const cw = new THREE.Vector3();
      mesh.getWorldPosition(cw);
      const side = Math.sign(cw.x || 1);
      const v = new THREE.Vector3();
      let n = 0;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const w = v.clone().applyMatrix4(mesh.matrixWorld);
        const pull = P * ss((w.y - Y0) / (Y1 - Y0));
        if (pull <= 0) continue;
        const o = Math.max(0, Math.min(1, (side * v.x) / rLocal));
        if (o <= 0) continue;
        w.x -= side * pull * o;
        const nl = mesh.worldToLocal(w);
        pos.setXYZ(i, nl.x, nl.y, nl.z);
        n++;
      }
      pos.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingBox(); // box jangan basi (dipakai finalBox + probe)
      return n;
    };
    let capVerts = 0, sleeveVerts = 0;
    caps.forEach((c) => { capVerts += trimMesh(c, 0.05); });
    sleeves.forEach((a) => { sleeveVerts += trimMesh(a, 0.05); });
    baru.updateMatrixWorld(true);
    console.log('[nara-hybrid-fix] outer shoulder trimmed: caps=' + caps.length + ' capVerts=' + capVerts + ' sleeves=' + sleeves.length + ' rebuilt=' + rebuilt + ' sleeveVerts=' + sleeveVerts);
  })();
  // ---------- 2k. FIX runtime: kaki ada bentuknya + jeans tidak kelebihan kain + sabuk pinggang hilang ----------
  // (user 2026-12-01 03:13 WIB "benerin paha sama betisnya beb jangan lupa" +
  //  "nggak lurus gitu bentuk kaki" + sebelumnya "itu celananya dia kenapa" /
  //  "kayak ada yang kelebihan" — jeans kelebihan kain, lurus kayak kotak;
  //  pinggang ada garis kayak sabuk tipis)
  // Diagnosa probe (dunia, baseline setelah 2j, _probe-nara-legs.mjs):
  //  - profil kaki kanan (siluet): paha atas 0.154 (y 0.78) -> 0.120 (y 0.64)
  //    -> 0.104 (lutut, y 0.44) -> betis 0.102 (y 0.38) -> 0.088 (pergelangan,
  //    y 0.10): taper MONOTON lurus, tanpa lekuk — paha tidak penuh di atas,
  //    betis tidak ada tonjolan; dua kaki lurus sejajar + celah sempit (0.04)
  //    = satu balok navy dari pinggul ke sepatu.
  //  - pinggul jeans (pelvis CylinderGeometry 0.145/0.156, skala x 1.06):
  //    lebar 0.307, 32% LEBIH LEBAR dari pinggang hoodie yang sudah
  //    dilangsingin (0.232) — pinggul mengembang keluar, itu "kelebihan"-nya.
  //  - "sabuk tipis": waistHem terpisah (CylinderGeometry 0.164/0.162 h 0.045,
  //    skala 1.06/1/0.82, material ribbed beda) lebar 0.348 — LEBIH LEBAR
  //    dari hem hoodie (0.302) DAN pelvis (0.307), menonjol 0.02 ke tiap
  //    sisi + beda warna -> kebaca sabuk terpisah. Plus depan torso bawah
  //    (z -0.143) menonjol ~0.006 dari depan jeans (-0.137).
  // Perbaikan (SIMETRIS, kedua kaki):
  //  (1) pelvis dilangsingin x *0.90 (0.307 -> 0.276, rasio pinggul/pinggang
  //      1.32 -> 1.19, wajar) + z *0.97.
  //  (2) paha: REBUILD CylinderGeometry sama (0.068/0.052/0.37) dengan 8
  //      height segments (aslinya 1, tidak bisa dibentuk), lalu deformasi
  //      profil HALUS (smoothstep antar titik kontrol): penuh di paha atas,
  //      meruncing pelan ke lutut; faktor keseluruhan x/z *0.94 supaya jeans
  //      tidak kelebihan kain (tapi tidak lidi).
  //  (3) betis: REBUILD sama, profil: tonjolan betis di t~0.28, meruncing
  //      ke pergelangan; faktor keseluruhan *0.94.
  //  (4) lutut (sphere r 0.052) *0.94 + manset celana (torus r 0.042) *0.94
  //      supaya nyambung dengan kaki yang lebih langsing.
  //  (5) waistHem: skala (1.06/1/0.82) -> (0.88/1/0.76): lebar 0.348 -> 0.289
  //      (sejajar hem hoodie 0.302, tidak menonjol dari pelvis 0.276),
  //      z 0.134 -> 0.125 (masuk ke dalam depan jeans).
  //  (6) hem hoodie (baris bawah torso, ny<0.15): taper z *0.92 + x *0.98
  //      supaya depan hem masuk ke dalam jeans, langkah depan hilang.
  // Muka/rambut/pundak (disetujui "ok pas")/tangan/kerah/hoodie (lekukan
  // tetap)/sneakers/tinggi/rasio TIDAK diubah.
  (function shapeNaraLegsAndWaist() {
    const prof = (ctrl, t) => {
      if (t <= ctrl[0][0]) return ctrl[0][1];
      for (let i = 0; i < ctrl.length - 1; i++) {
        const a = ctrl[i], b = ctrl[i + 1];
        if (t <= b[0]) {
          const u = (t - a[0]) / (b[0] - a[0]);
          const s = u * u * (3 - 2 * u);
          return a[1] + (b[1] - a[1]) * s;
        }
      }
      return ctrl[ctrl.length - 1][1];
    };
    const done = new Set();
    const deformLegCyl = (mesh, ctrl, base) => {
      if (done.has(mesh.geometry)) return 0;
      done.add(mesh.geometry);
      const pos = mesh.geometry.attributes.position;
      const v = new THREE.Vector3();
      const p = mesh.geometry.parameters;
      const half = p.height / 2;
      let n = 0;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const t = (half - v.y) / p.height; // 0 atas, 1 bawah
        const f = base * prof(ctrl, Math.max(0, Math.min(1, t)));
        pos.setXYZ(i, v.x * f, v.y, v.z * f);
        n++;
      }
      pos.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingBox();
      return n;
    };
    // (2) paha + (3) betis: rebuild dulu (heightSegments 1 -> 8), lalu bentuk.
    let thighs = 0, calves = 0, thighVerts = 0, calfVerts = 0;
    baru.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.parameters) return;
      const p = o.geometry.parameters;
      if (o.geometry.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.068) < 0.001 && Math.abs(p.height - 0.37) < 0.001) {
        const ng = new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, p.radialSegments, 8, p.openEnded);
        o.geometry.dispose();
        o.geometry = ng;
        thighVerts += deformLegCyl(o, [[0, 1.00], [0.30, 1.06], [0.65, 1.00], [1, 0.96]], 0.94);
        thighs++;
      } else if (o.geometry.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.051) < 0.001 && Math.abs(p.height - 0.365) < 0.001) {
        const ng = new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, p.radialSegments, 8, p.openEnded);
        o.geometry.dispose();
        o.geometry = ng;
        calfVerts += deformLegCyl(o, [[0, 0.98], [0.28, 1.07], [0.60, 1.00], [1, 0.93]], 0.94);
        calves++;
      }
    });
    // (1) pelvis: langsingin x *0.90, z *0.97.
    let pelvisN = 0;
    baru.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.parameters) return;
      const p = o.geometry.parameters;
      if (o.geometry.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.145) < 0.001 && Math.abs(p.height - 0.13) < 0.001) {
        const pos = o.geometry.attributes.position;
        const v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i);
          pos.setXYZ(i, v.x * 0.90, v.y, v.z * 0.97);
        }
        pos.needsUpdate = true;
        o.geometry.computeVertexNormals();
        o.geometry.computeBoundingBox();
        pelvisN++;
      }
    });
    // (4) lutut + manset celana ikut mengecil supaya nyambung.
    let knees = 0, cuffs = 0;
    baru.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.parameters) return;
      const p = o.geometry.parameters;
      if (o.geometry.type === 'SphereGeometry' && Math.abs(p.radius - 0.052) < 0.001) { o.scale.setScalar(0.94); knees++; }
      if (o.geometry.type === 'TorusGeometry' && Math.abs(p.radius - 0.042) < 0.001 && Math.abs(p.tube - 0.008) < 0.001) { o.scale.setScalar(0.94); cuffs++; }
    });
    // (5) waistHem: jangan menonjol kayak sabuk.
    let hemFixed = false;
    baru.traverse((o) => {
      if (!hemFixed && o.isMesh && o.geometry && o.geometry.parameters &&
          o.geometry.type === 'CylinderGeometry' && Math.abs(o.geometry.parameters.radiusTop - 0.164) < 0.001 &&
          Math.abs(o.geometry.parameters.height - 0.045) < 0.001) {
        o.scale.set(0.88, 1.0, 0.76);
        hemFixed = true;
      }
    });
    // (6) hem hoodie: taper baris bawah (ny<0.15) supaya depan hem masuk ke dalam jeans.
    let torsoHemN = 0;
    baru.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.parameters) return;
      const p = o.geometry.parameters;
      if (o.geometry.type === 'CylinderGeometry' && Math.abs(p.radiusTop - 0.146) < 0.001 && Math.abs(p.height - 0.40) < 0.001) {
        const pos = o.geometry.attributes.position;
        const v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i);
          const ny = (v.y + 0.20) / 0.40;
          if (ny >= 0.15) continue;
          const u = (0.15 - ny) / 0.15;
          const s = u * u * (3 - 2 * u);
          pos.setXYZ(i, v.x * (1 - 0.02 * s), v.y, v.z * (1 - 0.08 * s));
          torsoHemN++;
        }
        pos.needsUpdate = true;
        o.geometry.computeVertexNormals();
        o.geometry.computeBoundingBox();
      }
    });
    baru.updateMatrixWorld(true);
    console.log('[nara-hybrid-fix] legs shaped: thighs=' + thighs + ' thighVerts=' + thighVerts + ' calves=' + calves + ' calfVerts=' + calfVerts + ' pelvis=' + pelvisN + ' knees=' + knees + ' cuffs=' + cuffs + ' waistHem=' + hemFixed + ' torsoHemVerts=' + torsoHemN);
  })();
  const finalBox = new THREE.Box3().setFromObject(baru);
  const totalFinal = finalBox.max.y - finalBox.min.y;

  // Kepala setelah skala akhir (ukur ulang mesh kepala di dunia)
  const headMeshWorldBox = new THREE.Box3().setFromObject(headMesh);
  const headFinalH = headMeshWorldBox.max.y - headMeshWorldBox.min.y;
  const headCenter = headMeshWorldBox.getCenter(new THREE.Vector3());
  const headSize = headMeshWorldBox.getSize(new THREE.Vector3());
  const headRadius = Math.max(headSize.x, headSize.y, headSize.z) / 2;
  const headGroupWorldBox = new THREE.Box3().setFromObject(oldHead);
  let meshCount = 0;
  baru.traverse((o) => { if (o.isMesh) meshCount++; });
  const hairTopWorld = finalBox.max.y;
  const chinWorld = headMeshWorldBox.min.y;
  const hairBottomWorld = headGroupWorldBox.min.y;
  console.log('[nara-hybrid] meshes=' + meshCount +
    ' headMeshH_nat=' + headMeshH.toFixed(3) +
    ' hairTopLocal=' + hairTopLocal.toFixed(3) +
    ' hairBottomLocal=' + hairBottomLocal.toFixed(3) +
    ' chinLocal=' + chinLocal.toFixed(3) +
    ' chinTorso=' + CHIN_TORSO.toFixed(3) +
    ' torsoWorldY=' + torsoWorldY.toFixed(3) +
    ' s=' + s.toFixed(4) + ' k=' + k.toFixed(4) +
    ' totalNat=' + totalNat.toFixed(3) +
    ' totalFinal=' + totalFinal.toFixed(3) +
    ' headFinalH=' + headFinalH.toFixed(3) +
    ' headRatio=1/' + (totalFinal / headFinalH).toFixed(2) +
    ' chinWorld=' + chinWorld.toFixed(3) +
    ' hairTopWorld=' + hairTopWorld.toFixed(3) +
    ' hairBottomWorld=' + hairBottomWorld.toFixed(3) +
    ' bboxY=[' + finalBox.min.y.toFixed(3) + ',' + finalBox.max.y.toFixed(3) + ']');

  // Ukur leher akhir (dunia) buat laporan: box leher setelah semua fix.
  let neckWorldH = null;
  if (neckMesh) {
    const nb = new THREE.Box3().setFromObject(neckMesh);
    neckWorldH = +(nb.max.y - nb.min.y).toFixed(4);
  }
  return {
    group: baru,
    headY: headCenter.y,
    headRadius: headRadius,
    totalHeight: totalFinal,
    headHeight: headFinalH,
    meshCount: meshCount,
    neckWorldH: neckWorldH,
    updateFn: (dt, time, mode, spd) => baru.userData.update(dt, { mode, speed: spd, elapsed: time }),
  };
}

window.buildTasyaHybrid = buildTasyaHybrid;
window.buildNaraHybrid = buildNaraHybrid;
