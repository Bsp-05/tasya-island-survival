// ============================================================
// characters-kira-baru.js — ADAPTER Kira BARU (SECTION 18+19, muka BULAT
// kayak Caca + celana jelas, user 2026-12-01 06:02 WIB; integrasi ke game
// 06:25 WIB "masukin ke game jadiikan 1"). Dibangun OTOMATIS oleh
// dev-harness/build_kira_hybrid.py dari dev-harness/kira-baru.html — JANGAN
// edit manual, edit harness lalu jalankan ulang scriptnya.
// Kode fix diekstrak VERBATIM dari harness (30 fungsi: fixKira* +
// transplantStrandHair, SECTION 1-19). File user game/src/kira-baru/
// (pinkHoodie.js, pinkHoodie.materials.js, pinkHoodie.body.js,
// pinkHoodie.config.js) TIDAK diubah — di-import sebagai ES module.
// buildKiraBaru(THREE) -> { group, headY, headRadius, totalHeight,
//   headHeight, meshCount, updateFn }.
// Rambut lama (96 mesh, lenticular + klon) DIHAPUS (bukan disembunyikan).
// Helai baru (560) di-merge per (parent, material) jadi beberapa mesh —
// geometri/vertex SAMA PERSIS, render identik.
// ============================================================
import { createPinkHoodieCharacter } from './kira-baru/pinkHoodie.js';
import { sculptHeadVertices, CHARACTER_CONFIG } from './kira-baru/pinkHoodie.config.js';

export function buildKiraBaru(THREE) {
  // smileMesh: garis senyum torus (diisi fixKiraMouth, seperti harness).
  let smileMesh = null;

  function fixKiraFaceAndHair(kira) {
    const sstep = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
    const logs = [];
    let headMesh = null, capMesh = null;
    const bangMeshes = [], earMeshes = [];
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const hex = m && m.color ? m.color.getHex() : -1;
      if (n === 10086) headMesh = o; // kepala (Box 40x40x40 -> 6*41*41)
      else if (n === 1189 && hex === 0xc96a82) capMesh = o; // inner crown cap
      else if (n === 209 && (hex === 0xffffff || hex === 0xfff2f6)) bangMeshes.push(o); // 18 poni
      else if (n === 255 && hex === 0xffebe0 &&
        Math.abs(Math.abs(o.position.x) - 0.118) < 0.005 &&
        Math.abs(o.position.y - 0.156) < 0.005) earMeshes.push(o); // 2 telinga
    });

    // 1) MUKA — sculpt ulang dengan parameter Tasya-like
    if (headMesh) {
      const geo = headMesh.geometry;
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      const n = pos.count;
      const baseDirs = new Float32Array(n * 3);
      const outPos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const az = (uv.getX(i) - 0.5) * Math.PI * 2;
        const el = (0.5 - uv.getY(i)) * Math.PI;
        const ce = Math.cos(el);
        baseDirs[i * 3] = Math.sin(az) * ce;
        baseDirs[i * 3 + 1] = Math.sin(el);
        baseDirs[i * 3 + 2] = -Math.cos(az) * ce;
      }
      // "Mukanya samain" (user 01:27 WIB) + KOREKSI 01:38 WIB ("muka kira itu
      // loh" — bentuk MUKA Kira harus SAMA kayak Tasya dan Nara, bukan cuma
      // dekat). Resculpt parametrik kemarin cuma "dekat": dagu Kira masih
      // sedikit lebih lancip, pipi sedikit kurang lebar dari Tasya (diakui
      // agen sebelumnya). Parameter didorong lebih jauh ke arah Tasya v3f
      // (patokan sbs3d-tasya.jpg + fullbody3-nara.jpg): muka lebih BULAT,
      // pipi lebih PENUH/LEBAR, dagu lebih KECIL/RATA (tidak lancip).
      // Terukur sebelum: cheekWidth 0,2544, chinWidth 0,1566 (62% pipi),
      // faceRatioWH 1,071. Target: chinWidth ~0,19 (75% pipi).
      // --- OVAL (user 03:29 WIB: "kepalanya oval aja, bisa nggak?") ---
      // Kepala Kira BULAT (terukur baseline probe _probe-kira-oval.mjs:
      // headBox x 0,2705 / y 0,2409, faceRatioWH 1,123, cheekWidth 0,2618,
      // chinWidth 0,1802). User mau OVAL (lonjong natural): lebih tinggi +
      // lebih sempit dari samping. Parameter dibalik dari "bulat" ke "oval":
      // faceWidth 1,10 -> 0,95 (sempit), faceHeight 0,93 -> 1,02 (tinggi),
      // jawWidth 1,12 -> 1,00 (rahang meruncing), chinShape -0,40 -> -0,15
      // (dagu sedikit lebih panjang, tidak rata-lebar lagi), cheekVolume
      // 1,30 -> 1,00 (pipi tidak mengembang). Target terukur: headBox x
      // ~0,231 / y ~0,267, faceRatioWH ~0,87 (oval, bukan telur).
      const face = { ...CHARACTER_CONFIG.face,
        faceWidth: 0.95, faceHeight: 1.02, jawWidth: 1.00,
        chinShape: -0.15, cheekVolume: 1.00, foreheadProportion: 1.00 };
      sculptHeadVertices(baseDirs, outPos, face);
      // POST-PASS (runtime-only, di atas sculpt):
      // (a) RATAKAN ALUR MULUT — relief bibir/mulut bawaan sculpt bikin alur
      //     sedalam ~0,0136 (bibir atas z 0,1234 vs lantai mulut 0,1098),
      //     garis senyum tenggelam di bayangan alur -> kebaca "jalanan rusak".
      //     90% relief diratakan supaya permukaan mulut hampir datar seperti
      //     muka Tasya; (b) DAGU DILEBARIN + ujungnya diratain (tidak lancip).
      //     (arah sculpt: depan = -z; z -= relief -> bibir maju, mulut mundur)
      for (let i = 0; i < n; i++) {
        const dx = baseDirs[i * 3], dy = baseDirs[i * 3 + 1], dz = baseDirs[i * 3 + 2];
        if (dz >= 0) continue; // hanya muka depan
        const fw = Math.pow(-dz, 1.2);
        const upperLip = Math.exp(-Math.pow(dx / 0.16, 2) - Math.pow((dy + 0.39) / 0.05, 2));
        const mouthDip = Math.exp(-Math.pow(dx / 0.17, 2) - Math.pow((dy + 0.46) / 0.05, 2));
        const lowerLip = Math.exp(-Math.pow(dx / 0.14, 2) - Math.pow((dy + 0.54) / 0.05, 2));
        outPos[i * 3 + 2] += (upperLip * 0.0052 + lowerLip * 0.0050) * 0.90 * fw;
        outPos[i * 3 + 2] -= mouthDip * 0.0038 * 0.90 * fw;
        // (b) DAGU: iterasi 1 cuma gerak 0,1566 -> 0,1642 (target ~0,19, 75%
        // pipi) karena pelebaran lama terpusat di tengah dagu, sementara lebar
        // dagu ditentukan SISI dagu. Iterasi 2: lebarkan MERATA di seluruh
        // band dagu/rahang bawah (fungsi dy saja, bukan gaussian tengah),
        // ujung dagu tetap diratain supaya tidak lancip (patokan Tasya v3f:
        // dagu lebar dan rata).
        // --- OVAL (user 03:29 WIB): dagu TIDAK dilebarin lagi — kepala oval
        // butuh dagu meruncing halus, bukan lebar-rata. Faktor pelebaran
        // 0,15 -> 0,05 (hanya menjaga dagu tidak lancip, bukan melebarkan).
        const chinBand = Math.min(1, Math.max(0, (-0.50 - dy) / 0.30));
        const chinW = Math.exp(-Math.pow((dy + 0.74) / 0.14, 2)) * Math.exp(-Math.pow(dx / 0.30, 2));
        outPos[i * 3] *= 1 + 0.05 * chinBand;
        outPos[i * 3 + 2] += chinW * 0.0035 * fw; // ujung dagu sedikit mundur (rata)
      }
      let maxD = 0;
      for (let i = 0; i < n; i++) {
        const dx = outPos[i * 3] - pos.getX(i);
        const dy = outPos[i * 3 + 1] - pos.getY(i);
        const dz = outPos[i * 3 + 2] - pos.getZ(i);
        maxD = Math.max(maxD, Math.hypot(dx, dy, dz));
        pos.setXYZ(i, outPos[i * 3], outPos[i * 3 + 1], outPos[i * 3 + 2]);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      logs.push('head resculpt OK maxDelta=' + maxD.toFixed(4));
    } else logs.push('head NOT FOUND');

    // Telinga + mata ikut keluar sedikit (kepala melebar di pipi; soket mata
    // ikut melebar bersama faceWidth, jadi pivot mata digeser ke tengah soket)
    // --- OVAL (user 03:29 WIB): kepala menyempit (faceWidth 1,10 -> 0,95),
    // soket mata pindah ke dalam (pusat soket ~±0,0433) dan telinga menempel
    // di sisi kepala yang lebih sempit (0,118 asli * 0,95/1,02 = 0,110).
    earMeshes.forEach((e) => { e.position.x = (e.position.x < 0 ? -0.110 : 0.110); });
    logs.push('ears nudged=' + earMeshes.length);
    const eyePivots = new Set();
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 825 && o.parent) eyePivots.add(o.parent);
    });
    eyePivots.forEach((p) => { p.position.x = (p.position.x < 0 ? -0.0435 : 0.0435); });
    logs.push('eye pivots nudged=' + eyePivots.size);

    // 2a) CAP — DIHAPUS total (user 01:49 WIB: "itu yg ping di kepala apus aja beb").
    // Pita pink gelap di dahi (tepi bawah inner crown cap #C96A82, bola shell
    // 1189 verts) disembunyikan sepenuhnya, bukan cuma dinaikin lagi. Yang
    // menutupi dahi sekarang cuma poni (sudah ditebelin + ditambah helainya
    // di fixKiraCheekHair2, termasuk upper fringe yang menutupi zona bekas pita).
    if (capMesh) {
      capMesh.visible = false;
      logs.push('cap hidden');
    } else logs.push('cap NOT FOUND');

    // 2b) PONI — naikkan + stagger ujungnya (tepi wispy, tidak rata) + kipas
    // ujung sedikit ke kiri/kanan supaya helai tidak paralel seperti sisir
    bangMeshes.forEach((b, bi) => {
      const pos = b.geometry.attributes.position;
      const h1 = Math.abs(Math.sin((bi + 1) * 12.9898) * 43758.5453 % 1);
      const h2 = Math.abs(Math.sin((bi + 1) * 78.233) * 12543.1234 % 1);
      const stag = 0.006 + 0.014 * h1;
      const xShift = (h2 - 0.5) * 0.008;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const w = sstep((0.075 - y) / 0.035);
        const d = stag * w;
        if (d > 0.0005) pos.setY(i, y + d);
        if (Math.abs(xShift) > 0.0005 && w > 0) pos.setX(i, pos.getX(i) + xShift * w);
      }
      pos.needsUpdate = true;
      b.geometry.computeVertexNormals();
      b.geometry.computeBoundingBox();
      b.geometry.computeBoundingSphere();
    });
    logs.push('bangs staggered=' + bangMeshes.length);
    console.log('[kira-baru-fix] ' + logs.join(' | '));
  }

  function fixKiraCheekHair2(kira) {
    const logs = [];
    const h1 = (k) => Math.abs(Math.sin(k * 12.9898) * 43758.5453 % 1);
    const h2 = (k) => Math.abs(Math.sin(k * 78.233) * 12543.1234 % 1);

    // --- (a) PIPI: isi zona pipi (post-pass radial pada mesh kepala) ---
    // Arah lokal: depan = -z, atas = +y, pusat kepala ~ origin lokal.
    // Zona pipi: |dx| ~0,52, dy ~-0,06 (tengah-bawah pipi, di bawah tulang
    // pipi). Dorong radial ke depan max ~0,009 supaya pipi penuh bulat;
    // mata (dx~0,36) cuma kena ~0,004 (soket tetap di belakang bola mata),
    // mulut (dy -0,46) dan hidung (dx~0) nyaris tidak kena.
    let headMesh = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 10086) headMesh = o;
    });
    if (headMesh) {
      const geo = headMesh.geometry;
      const pos = geo.attributes.position;
      const n = pos.count;
      let moved = 0, maxPush = 0;
      for (let i = 0; i < n; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const len = Math.hypot(x, y, z);
        if (len < 0.02) continue;
        const dx = x / len, dy = y / len, dz = z / len;
        if (dz > -0.35) continue; // hanya muka depan (lokal -z)
        const g = Math.exp(-Math.pow((Math.abs(dx) - 0.52) / 0.22, 2))
                * Math.exp(-Math.pow((dy + 0.06) / 0.22, 2));
        const fw = Math.pow(-dz, 1.2);
        // --- OVAL (user 03:29 WIB): pipi tetap penuh tapi TIDAK mengembang
        // lebar — push 0,009 -> 0,006 supaya pipi tidak membulat lagi.
        const push = 0.006 * g * fw;
        if (push < 0.0004) continue;
        pos.setXYZ(i, x + dx * push, y + dy * push, z + dz * push);
        moved++;
        if (push > maxPush) maxPush = push;
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      logs.push('cheek filled verts=' + moved + ' maxPush=' + maxPush.toFixed(4));
    } else logs.push('head NOT FOUND (cheek)');

    // --- (b) BINTIK: sembunyikan 2 tabung #9e5866 105-vert ---
    let dotsHidden = 0;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (o.geometry.attributes.position.count === 105 && m && m.color && m.color.getHex() === 0x9e5866) {
        o.visible = false;
        dotsHidden++;
      }
    });
    logs.push('dot tubes hidden=' + dotsHidden);

    // --- (c) RAMBUT: tebelin poni + klon helai (depan, atas, samping) ---
    // CATATAN STRUKTUR (terukur probe kode asli): SEMUA poni punya position
    // (0,0,0) — sebarannya ada di GEOMETRI (bbox center x -0,05..+0,08),
    // bukan di position. Jadi "tengah/tepi" diukur dari bbox center, bukan
    // position.x. Dan clone() menyalin scale yang SUDAH ditebelin — kalau
    // dikali lagi, helai jadi 2,2x lebar dan mengembang sampai |x| 0,223
    // (terbukti captest). Karena itu klon pakai scale ASLI sebagai basis.
    const bangMeshes = [];
    const sideMeshes = [];
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const hex = m && m.color ? m.color.getHex() : -1;
      const n = o.geometry.attributes.position.count;
      if (n === 209 && (hex === 0xffffff || hex === 0xfff2f6)) bangMeshes.push(o);
      else if (n === 325 && (hex === 0xffffff || hex === 0xfff2f6)) sideMeshes.push(o);
    });
    const bboxCX = (o) => {
      const b = new THREE.Box3().setFromObject(o);
      return (b.min.x + b.max.x) / 2;
    };
    const taper = (cx) => 1.15 + 0.25 * (1 - Math.min(1, Math.abs(cx) / 0.09));
    // Simpan scale asli + bbox center SEBELUM diubah apa pun.
    bangMeshes.forEach((b) => { b.userData.origScale = b.scale.clone(); b.userData.cx = bboxCX(b); });
    sideMeshes.forEach((s) => { s.userData.origScale = s.scale.clone(); });
    // Tebelin 18 poni asli — tapering: tengah x1,40, tepi (pelipis) x1,15.
    bangMeshes.forEach((b) => { b.scale.x *= taper(b.userData.cx); });
    // Rapatkan bob samping ke kepala (kayak Nara): helai samping bawaan kode
    // user mengipas sampai |x| 0,188 (terukur probe asli) — tanpa cap, sayapnya
    // kelihatan. Scale horizontal 0,8 menarik ujung helai masuk; akar di
    // ubun-ubun nyaris tidak bergerak karena dekat sumbu.
    sideMeshes.forEach((s) => { s.scale.x *= 0.8; s.scale.z *= 0.8; });
    // Klon HANYA dari poni TENGAH (|bbox center| < 0,055) yang menggantung
    // ke bawah; poni tepi/pelipis dikecualikan (klonnya mengipas ke luar).
    const central = bangMeshes.filter((b) => Math.abs(b.userData.cx) < 0.055);
    const srcBangs = central.length >= 6 ? central : bangMeshes;
    let clones = 0;
    const addClone = (src, dx, dy, sx, sy, rz) => {
      const c = src.clone();
      // Basis scale = ASLI (pre-thickening), bukan scale yang sudah ditebelin.
      c.scale.copy(src.userData.origScale);
      c.position.x += dx; c.position.y += dy;
      c.scale.x *= sx; c.scale.y *= sy;
      c.rotation.z += rz;
      src.parent.add(c);
      clones++;
    };
    // 12 klon pengisi celah: di samping sumbernya (offset kecil), panjang &
    // arah bervariasi, ujung stagger. Hairline melengkung: tengah sedikit
    // lebih tinggi (scale.y lebih kecil di tengah).
    for (let k = 0; k < 12; k++) {
      const src = srcBangs[Math.floor(h1(k + 100) * srcBangs.length)];
      const dir = h1(k + 150) > 0.5 ? 1 : -1;
      const off = dir * (0.004 + 0.006 * h2(k + 100));
      const curveY = 0.97 + 0.03 * Math.min(1, Math.abs(src.userData.cx) / 0.09);
      addClone(src, off, (h2(k + 120) - 0.5) * 0.004,
        taper(src.userData.cx) * (1.0 + 0.15 * h1(k + 200)), curveY * (0.94 + 0.14 * h2(k + 200)), (h1(k + 300) - 0.5) * 0.06);
    }
    // 6 klon "upper fringe": akar TETAP di hairline (jangan dinaikin — akar
    // yang melayang bikin helai mencuat ke atas seperti tunas), tapi helai
    // lebih PENDEK (scale.y 0,72-0,82) sehingga ujungnya berakhir lebih
    // tinggi: hairline berlapis melengkung (tengah lebih tinggi/pendek,
    // pelipis lebih rendah/panjang — kayak Nara).
    for (let k = 0; k < 6; k++) {
      const src = srcBangs[Math.floor(h1(k + 400) * srcBangs.length)];
      const sy = 0.72 + 0.10 * Math.min(1, Math.abs(src.userData.cx) / 0.09);
      addClone(src, (h2(k + 400) - 0.5) * 0.012, (h2(k + 450) - 0.5) * 0.004,
        taper(src.userData.cx) * 1.1, sy, (h1(k + 600) - 0.5) * 0.06);
    }
    // 4 klon samping (rapatkan bob samping): ikut tuck — clone menyalin scale
    // hasil tuck (0,8), cuma panjang bervariasi tipis.
    for (let k = 0; k < 4 && sideMeshes.length > 0; k++) {
      const src = sideMeshes[Math.floor(h1(k + 700) * sideMeshes.length)];
      const c = src.clone();
      c.position.x += (h2(k + 700) - 0.5) * 0.008;
      c.position.y += (h2(k + 710) - 0.5) * 0.006;
      c.scale.y *= 0.96 + 0.08 * h1(k + 800);
      src.parent.add(c);
      clones++;
    }
    logs.push('bangs thickened=' + bangMeshes.length + ' sides tucked=' + sideMeshes.length + ' clones=' + clones);
    console.log('[kira-baru-cheekhair] ' + logs.join(' | '));
  }

  function fixKiraHairSmooth(kira) {
    const logs = [];
  const THREE = window.THREE;
    const doneGeos = new Set();

    // Reshape ribbon geometry ring-by-ring. fn(i, nRings, center, spread,
    // centers, spreads) -> { center, scale } atau null (ring tidak diubah).
    // spread = jarak antar-vertex terjauh di ring (lebar penampang).
    function reshapeRibbon(geo, tubularSegs, radialSegs, fn) {
      if (doneGeos.has(geo)) return false;
      doneGeos.add(geo);
      const pos = geo.attributes.position;
      const perRing = radialSegs + 1;
      const nRings = tubularSegs + 1;
      const centers = [];
      for (let i = 0; i < nRings; i++) {
        let cx = 0, cy = 0, cz = 0;
        for (let j = 0; j < perRing; j++) {
          cx += pos.getX(i * perRing + j);
          cy += pos.getY(i * perRing + j);
          cz += pos.getZ(i * perRing + j);
        }
        centers.push(new THREE.Vector3(cx / perRing, cy / perRing, cz / perRing));
      }
      const spreads = [];
      for (let i = 0; i < nRings; i++) {
        let mx = 0;
        for (let a = 0; a < perRing; a++) for (let b = a + 1; b < perRing; b++) {
          const d = Math.hypot(
            pos.getX(i * perRing + a) - pos.getX(i * perRing + b),
            pos.getY(i * perRing + a) - pos.getY(i * perRing + b),
            pos.getZ(i * perRing + a) - pos.getZ(i * perRing + b));
          if (d > mx) mx = d;
        }
        spreads.push(mx);
      }
      for (let i = 0; i < nRings; i++) {
        const t = fn(i, nRings, centers[i], spreads[i], centers, spreads);
        if (!t) continue;
        for (let j = 0; j < perRing; j++) {
          const idx = i * perRing + j;
          pos.setXYZ(idx,
            t.center.x + (pos.getX(idx) - centers[i].x) * t.scale,
            t.center.y + (pos.getY(idx) - centers[i].y) * t.scale,
            t.center.z + (pos.getZ(idx) - centers[i].z) * t.scale);
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      return true;
    }

    // --- (a) AHOGE: sembunyikan 2 helai yang menjulang ke atas ---
    // Parent pivot di (-0.010, 0.146, -0.004); target tidak punya ahoge.
    let ahogeHidden = 0;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const p = o.parent;
      if (p && Math.abs(p.position.x + 0.010) < 0.002 &&
          Math.abs(p.position.y - 0.146) < 0.002 && Math.abs(p.position.z + 0.004) < 0.002) {
        o.visible = false;
        ahogeHidden++;
      }
    });

    // --- (b) STRAY FLYAWAY: sembunyikan 2 helai tipis di sisi pipi ---
    // n=171, mat #fff2f6, parent hairGroup (0, 0.174, 0). (n=171 #f6f8fb di
    // lengan TIDAK disentuh — beda material + beda parent.)
    let strayHidden = 0;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const p = o.parent;
      if (o.geometry.attributes.position.count === 171 && m && m.color &&
          m.color.getHex() === 0xfff2f6 && p &&
          Math.abs(p.position.x) < 0.002 && Math.abs(p.position.y - 0.174) < 0.002 &&
          Math.abs(p.position.z) < 0.002) {
        o.visible = false;
        strayHidden++;
      }
    });

    // --- (c) PONI: bulatkan ujung jarum jadi ujung tumpul ---
    // 19 ring x 11 verts. Target spread ujung ~0,7-0,95x spread ring 14
    // (taper halus ke ujung tumpul ~0,006, bukan jarum 0,001); pusat ujung
    // ditarik sedikit ke belakang supaya ujung membulat, bukan menusuk.
    const roundBangTip = (geo) => reshapeRibbon(geo, 18, 10, (i, n, c, s, centers, spreads) => {
      const s14 = spreads[14];
      if (i === 18) {
        const nc = c.clone().add(centers[16].clone().sub(c).multiplyScalar(0.45));
        const sc = Math.min(6, Math.max(1.5, (0.70 * s14) / Math.max(s, 1e-4)));
        return { center: nc, scale: sc };
      }
      if (i === 17) {
        const nc = c.clone().add(centers[15].clone().sub(c).multiplyScalar(0.20));
        const sc = Math.min(2.5, Math.max(0.8, (0.80 * s14) / Math.max(s, 1e-4)));
        return { center: nc, scale: sc };
      }
      if (i === 16) return { center: c, scale: Math.min(1.6, Math.max(1.0, (0.85 * s14) / Math.max(s, 1e-4))) };
      if (i === 15) return { center: c, scale: Math.min(1.4, Math.max(1.0, (0.95 * s14) / Math.max(s, 1e-4))) };
      return null;
    });

    // --- (d) BOB + SIDE LOCK: halusin jadi massa, ujung tumpul, flip lembut ---
    // 25 ring x 13 verts. Bagian tengah dilebarin sedikit (helai bertetangga
    // overlap -> massa, bukan string terpisah); ujung ditarik ke dalam
    // (hilangkan flare melebar), ujung dibulatkan, flip keluar tipis di 3 ring
    // terakhir kayak target. opt: bob {inward 0,18, lift 0}, side {0,25, 0,03}.
    const smoothBob = (geo, opt) => reshapeRibbon(geo, 24, 12, (i, n, c, s, centers, spreads) => {
      const s12 = spreads[12];
      if (i >= 6 && i <= 16) return { center: c, scale: 1.12 };
      if (i >= 17) {
        const k = (i - 16) / 8; // 0,125..1
        const nc = c.clone();
        nc.x *= (1 - opt.inward * k);
        nc.z *= (1 - opt.inward * k);
        nc.y += opt.lift * k;
        if (i >= 22) { // flip lembut ke luar di ujung (kayak target)
          const r = Math.hypot(nc.x, nc.z);
          if (r > 1e-4) {
            const f = 0.002 + 0.002 * (i - 22);
            nc.x += (nc.x / r) * f;
            nc.z += (nc.z / r) * f;
          }
        }
        let sc = 1;
        if (i === 24) sc = Math.min(4, Math.max(0.7, (0.26 * s12) / Math.max(s, 1e-4)));
        else if (i === 23) sc = Math.min(3, Math.max(0.7, (0.32 * s12) / Math.max(s, 1e-4)));
        else if (i === 22) sc = Math.min(2.5, Math.max(0.8, (0.39 * s12) / Math.max(s, 1e-4)));
        else if (i >= 17) sc = 1.05;
        return { center: nc, scale: sc };
      }
      return null;
    });

    // --- (e) UNDER-LOCK GELAP: angkat ujungnya supaya tidak menjuntai di bawah bob ---
    // 19 ring x 11 verts, #C96A82. Ujung dunia 1,247-1,268 -> naik ~0,06 jadi
    // ~1,31 (di dalam bob, tidak kelihatan merah gelap di tepi bawah; ujung
    // bob paling tinggi 1,302, jadi under-lock harus di atas itu).
    const tuckUnder = (geo) => reshapeRibbon(geo, 18, 10, (i, n, c, s, centers, spreads) => {
      if (i >= 13) {
        const k = (i - 12) / 6; // 0,17..1 — mulai dari ring 13 supaya penampang
        const nc = c.clone();   // ring 14 (penentu min-y) ikut naik
        nc.y += 0.06 * k;
        nc.x *= (1 - 0.10 * k);
        nc.z *= (1 - 0.10 * k);
        const s14 = spreads[14];
        let sc = 1;
        if (i === 18) sc = Math.min(3, Math.max(0.8, (0.5 * s14) / Math.max(s, 1e-4)));
        return { center: nc, scale: sc };
      }
      return null;
    });

    // --- klasifikasi + eksekusi ---
    let bangsRounded = 0, bobSmoothed = 0, sideSmoothed = 0, underTucked = 0;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const hex = m && m.color ? m.color.getHex() : -1;
      const n = o.geometry.attributes.position.count;
      const p = o.parent;
      const px = p ? p.position.x : 0, py = p ? p.position.y : 0, pz = p ? p.position.z : 0;
      const isHairGroup = Math.abs(px) < 0.002 && Math.abs(py - 0.174) < 0.002 && Math.abs(pz) < 0.002;
      const isBackPivot = Math.abs(px) < 0.002 && Math.abs(py - 0.045) < 0.002 && Math.abs(pz - 0.018) < 0.002;
      if (n === 209 && (hex === 0xffffff || hex === 0xfff2f6) && isHairGroup) {
        if (roundBangTip(o.geometry)) bangsRounded++;
      } else if (n === 209 && hex === 0xc96a82 && isHairGroup) {
        if (tuckUnder(o.geometry)) underTucked++;
      } else if (n === 325 && isBackPivot) {
        if (smoothBob(o.geometry, { inward: 0.18, lift: 0 })) bobSmoothed++;
      } else if (n === 325 && isHairGroup) {
        if (smoothBob(o.geometry, { inward: 0.25, lift: 0.03 })) sideSmoothed++;
      }
    });
    logs.push('ahoge hidden=' + ahogeHidden + ' stray hidden=' + strayHidden +
      ' bangs rounded=' + bangsRounded + ' bob smoothed=' + bobSmoothed +
      ' side smoothed=' + sideSmoothed + ' under tucked=' + underTucked);
    console.log('[kira-baru-hairsmooth] ' + logs.join(' | '));
  }

  function fixKiraHairSoft2(kira) {
    const logs = [];
    const THREE = window.THREE;
    const doneGeos = new Set();
    const h1 = (k) => Math.abs(Math.sin(k * 12.9898) * 43758.5453 % 1);

    // Putar offset ring di sekitar sumbu Y lokal (mendekati sumbu helai untuk
    // poni yang menggantung vertikal); sudut membesar ke arah ujung.
    function twistRibbon(geo, tubularSegs, radialSegs, maxDeg, startRing, zVar) {
      if (doneGeos.has(geo)) return false;
      doneGeos.add(geo);
      const pos = geo.attributes.position;
      const perRing = radialSegs + 1;
      const nRings = tubularSegs + 1;
      const seed = h1(pos.count * 7 + 13);
      const dir = seed > 0.5 ? 1 : -1;
      const maxRad = (maxDeg * Math.PI / 180) * dir;
      const zOff = zVar ? (h1(pos.count * 3 + 5) - 0.5) * 2 * zVar : 0;
      for (let i = 0; i < nRings; i++) {
        const k = Math.max(0, (i - startRing) / (nRings - 1 - startRing));
        const th = maxRad * k * k;
        const cos = Math.cos(th), sin = Math.sin(th);
        let cx = 0, cz = 0;
        for (let j = 0; j < perRing; j++) {
          cx += pos.getX(i * perRing + j);
          cz += pos.getZ(i * perRing + j);
        }
        cx /= perRing; cz /= perRing;
        for (let j = 0; j < perRing; j++) {
          const idx = i * perRing + j;
          const ox = pos.getX(idx) - cx;
          const oz = pos.getZ(idx) - cz;
          const nx = ox * cos + oz * sin;
          const nz = -ox * sin + oz * cos;
          pos.setXYZ(idx, cx + nx, pos.getY(idx), cz + nz + zOff * k);
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      return true;
    }

    let bangsTwisted = 0, bobTwisted = 0, sideTwisted = 0, shellRaised = 0;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const hex = m && m.color ? m.color.getHex() : -1;
      const n = o.geometry.attributes.position.count;
      const p = o.parent;
      const px = p ? p.position.x : 0, py = p ? p.position.y : 0, pz = p ? p.position.z : 0;
      const isHairGroup = Math.abs(px) < 0.002 && Math.abs(py - 0.174) < 0.002 && Math.abs(pz) < 0.002;
      const isBackPivot = Math.abs(px) < 0.002 && Math.abs(py - 0.045) < 0.002 && Math.abs(pz - 0.018) < 0.002;
      if (n === 209 && (hex === 0xffffff || hex === 0xfff2f6) && isHairGroup) {
        if (twistRibbon(o.geometry, 18, 10, 12, 6, 0.003)) bangsTwisted++;
      } else if (n === 325 && isBackPivot) {
        if (twistRibbon(o.geometry, 24, 12, 8, 8, 0)) bobTwisted++;
      } else if (n === 325 && isHairGroup) {
        if (twistRibbon(o.geometry, 24, 12, 8, 8, 0)) sideTwisted++;
      } else if (n === 999 && hex === 0xc96a82 && o.visible) {
        o.position.y += 0.012; // shell gelap naik supaya tidak mengintip di bawah bob
        shellRaised++;
      }
    });
    logs.push('bangs twisted=' + bangsTwisted + ' bob twisted=' + bobTwisted +
      ' side twisted=' + sideTwisted + ' shell raised=' + shellRaised);
    console.log('[kira-baru-hairsoft2] ' + logs.join(' | '));
  }

  function transplantStrandHair(kira) {
    const THREE = window.THREE;
    const logs = [];
    // --- cari headGroup + hairGroup lama ---
    let headMesh = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 10086) headMesh = o;
    });
    if (!headMesh) { console.log('[kira-baru-strandhair] head NOT FOUND'); return; }
    const headGroup = headMesh.parent;
    let oldHairGroup = null;
    headGroup.children.forEach((c) => {
      if (c.isGroup && Math.abs(c.position.x) < 0.001 &&
          Math.abs(c.position.y - 0.174) < 0.001 && Math.abs(c.position.z) < 0.001) oldHairGroup = c;
    });
    // --- sembunyikan rambut lama (pita lenticular + klon-klonnya) ---
    let oldHidden = 0;
    if (oldHairGroup) {
      oldHairGroup.traverse((o) => { if (o.isMesh) oldHidden++; });
      oldHairGroup.visible = false;
      logs.push('old hair hidden meshes=' + oldHidden);
    } else logs.push('old hairGroup NOT FOUND');

    // --- grup baru untuk helai transplant (anak headGroup, origin = headGroup) ---
    const strandHairGroup = new THREE.Group();
    headGroup.add(strandHairGroup);

    // --- pemetaan koordinat file baru -> headGroup Kira lama ---
    const mapP = (x, y, z) => new THREE.Vector3(-0.67 * x, 0.174 + 0.70 * (y - 0.145), -0.73 * z);
    // TEBEL 2 (user 03:57 WIB "buat rambutnya tebel" + 04:00 WIB "blom"
    // + 04:01 WIB "itu kaya nyatu ya g 3D?"): R 1,05 -> 0,90. Radius
    // DITURUNIN karena R 1,05 bikin helai saling menembus dan menyatu jadi
    // satu massa padat tanpa celah (kelihatan nyatu, bukan 3D). Tebal sekarang
    // dari LAPISAN + VARIASI KEDALAMAN, bukan dari tube gemuk: poni 2 lapis
    // (lapis depan + lapis belakang), ujung poni di-stagger, tier bob
    // direnggangin, warna helai tetangga dikontrasin (ganjil lebih gelap).
    // Helai tetap TERPISAH: ada celah + naungan antar helai, jadi rambut
    // kebaca bervolume 3D, bukan satu permukaan datar yang menyatu.
    const R = 0.90; // skala radius tube (0,69 proporsional -> 0,80 -> 1,05 tebel -> 0,90 anti-nyatu)
    const RB = 0.98; // skala radius tube khusus PONI (fokus rambut depan, sedikit lebih tebal dari bob)

    // --- material helai (palet pink file baru, verbatim) ---
    const hairPalette = [0xf7a8bf, 0xf294b0, 0xfbc2d3, 0xe87d9d, 0xf59eb8];
    // ANTI-NYATU: material ganjil dibuat lebih gelap (warna x0,88) + sheen
    // lebih rendah, supaya helai tetangga (0,1,2,3,4 berurutan) kontras
    // terang-gelap dan tiap helai tetap kebaca terpisah, bukan menyatu.
    const hairMaterials = hairPalette.map((hex, mi) => {
      const c = new THREE.Color(hex);
      if (mi % 2 === 1) c.multiplyScalar(0.88);
      return new THREE.MeshPhysicalMaterial({
        color: c, roughness: 0.36, metalness: 0.04,
        sheen: mi % 2 === 1 ? 0.45 : 0.85, sheenRoughness: 0.35, sheenColor: new THREE.Color(0xffe6ee),
        clearcoat: 0.25, clearcoatRoughness: 0.35, side: THREE.DoubleSide
      });
    });

    // --- createTaperedHairStrandGeometry (verbatim dari file baru) ---
    function createTaperedHairStrandGeometry(curve, tubularSegments = 20, radialSegments = 7, baseRadius = 0.011) {
      const frames = curve.computeFrenetFrames(tubularSegments, false);
      const geometry = new THREE.BufferGeometry();
      const vertices = [], normals = [], uvs = [], indices = [];
      for (let i = 0; i <= tubularSegments; i++) {
        const u = i / tubularSegments;
        const P = curve.getPointAt(u);
        const N = frames.normals[i];
        const B = frames.binormals[i];
        const taper = Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.5) * Math.pow(1.0 - u, 0.68) + (1.0 - u) * 0.25;
        // TRANSPLANT FIX (iterasi 1): taper asli -> 0 di ujung (jarum lancip),
        // di close-up ketat poni kebaca seperti lidi berjarak. Lantai 0,30x
        // bikin ujung TUMPUL (~0,006, sama seperti poni lama yang dihalusin).
        const radius = Math.max(baseRadius * 0.30, baseRadius * taper);
        for (let j = 0; j <= radialSegments; j++) {
          const v = (j / radialSegments) * Math.PI * 2;
          const sin = Math.sin(v);
          const cos = -Math.cos(v);
          const rx = radius * 1.18;
          const rz = radius * 0.72;
          const nx = cos * N.x + sin * B.x;
          const ny = cos * N.y + sin * B.y;
          const nz = cos * N.z + sin * B.z;
          vertices.push(P.x + (rx * cos * N.x + rz * sin * B.x),
                        P.y + (rx * cos * N.y + rz * sin * B.y),
                        P.z + (rx * cos * N.z + rz * sin * B.z));
          normals.push(nx, ny, nz);
          uvs.push(u, j / radialSegments);
        }
      }
      for (let j = 1; j <= tubularSegments; j++) {
        for (let i = 1; i <= radialSegments; i++) {
          const a = (radialSegments + 1) * (j - 1) + (i - 1);
          const b = (radialSegments + 1) * j + (i - 1);
          const c = (radialSegments + 1) * j + i;
          const d = (radialSegments + 1) * (j - 1) + i;
          indices.push(a, b, d);
          indices.push(b, c, d);
        }
      }
      geometry.setIndex(indices);
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      return geometry;
    }

    let strandCount = 0;
    function addHairStrand(points, baseRadius, matIndex) {
      const curve = new THREE.CatmullRomCurve3(points);
      const geo = createTaperedHairStrandGeometry(curve, 18, 6, baseRadius);
      const mesh = new THREE.Mesh(geo, hairMaterials[matIndex % hairMaterials.length]);
      mesh.castShadow = false;    // TRANSPLANT: jangan bayangin muka (cacat file baru)
      mesh.receiveShadow = false;
      const rootPos = points[0].clone();
      geo.translate(-rootPos.x, -rootPos.y, -rootPos.z);
      mesh.position.copy(rootPos);
      strandHairGroup.add(mesh);
      strandCount++;
    }

    // A. Poni depan (42 helai) — UJUNG DINAIKIN: 0,132 (level mata) -> 0,211
    //    (di atas alis; sejajar poni lama 0,2165). mid1/mid2 ikut dinaikin
    //    supaya kurva tetap turun mulus: akar 0,315 -> mid1 0,27 -> mid2 0,238 -> ujung 0,211.
    for (let i = 0; i < 42; i++) {
      const t = (i / 41) * 2 - 1;
      const side = t < 0 ? -1 : 1;
      const spread = Math.abs(t);
      // ANTI-NYATU: jitter kedalaman akar (helai tidak sebidang) supaya
      // helai tetap terpisah 3D, bukan menyatu.
      // RUBAH PONI (user 04:04 WIB "iya poninya rubah"): tepi bawah poni
      // sebelumnya ZIGZAG karena ujung di-stagger pola gergaji (i%4)*0,003
      // — helai tetangga naik-turun 0,009 membentuk garis "W". Sekarang
      // ujung mengikuti LENGKUNG HALUS seperti referensi 2D: tengah sedikit
      // lebih pendek (0,218, belah tengah lembut), tepi sedikit lebih panjang
      // (0,212, tetap di atas alis), tanpa pola gergaji. Variasi halus
      // ±0,0008 (sinus lembut) supaya tepi tidak kaku lurus, tapi tetap
      // halus — bukan zigzag. Helai tetap terpisah (jitter + kontras warna).
      const dz = ((i % 3) - 1) * 0.004;
      const tipY = 0.218 - 0.006 * Math.pow(spread, 1.5) + 0.0008 * Math.sin(i * 1.7);
      const root = mapP(t * 0.035, 0.345 - spread * 0.015, 0.045 + dz);
      const mid1 = mapP(t * 0.085, 0.27 - spread * 0.02, 0.158 + dz);
      const mid2 = mapP(t * 0.105 + side * 0.01, 0.238 - spread * 0.025, 0.176 + dz);
      const tip = mapP(t * 0.095 - side * (0.012 * (1 - spread)), tipY, 0.168 + dz);
      addHairStrand([root, mid1, mid2, tip], (0.0105 + (i % 3) * 0.002) * RB, i);
    }

    // A2. Pengisi belah tengah: 2 helai tengah (ujung di x ~0, tidak menyilang)
    //    menutup celah diamond di tengah dahi tempat 2 helai tengah menyilang.
    //    RUBAH PONI (04:04 WIB): ujung 0,211 -> 0,217, sejajar lengkung baru
    //    di tengah (0,218) supaya tidak menonjol di bawah helai tetangga.
    [[0, 0], [2, 0.004]].forEach(([mi, dx]) => {
      const root = mapP(dx, 0.345, 0.045);
      const mid1 = mapP(dx, 0.27, 0.158);
      const mid2 = mapP(dx * 1.5, 0.238, 0.176);
      const tip = mapP(dx, 0.217, 0.168);
      addHairStrand([root, mid1, mid2, tip], 0.0125 * RB, mi);
    });

    // A3. DIHAPUS (04:01 WIB "nyatu, g 3D"): 8 helai poni pengisi setengah
    //    langkah dihapus — densitas di satu bidang yang bikin poni menyatu
    //    jadi lembaran padat. Diganti A5: lapis ke-2 di BELAKANG fringe.
    // A5. LAPIS BELAKANG poni (16 helai): akar + mid digeser ke belakang
    //    (z -0,012), ujung lebih tinggi (0,219, lebih pendek) tapi ujung
    //    tetap di depan yang sama supaya tidak menembus dahi — kebaca lewat
    //    celah fringe depan sebagai lapisan dalam yang lebih gelap, jadi poni
    //    kebaca TEBAL bervolume 3D (2 lapis + celah), bukan satu lembar.
    for (let i = 0; i < 16; i++) {
      const t = ((i + 0.5) / 16) * 2 - 1;
      const side = t < 0 ? -1 : 1;
      const spread = Math.abs(t);
      const root = mapP(t * 0.035, 0.345 - spread * 0.015, 0.033);
      const mid1 = mapP(t * 0.085, 0.27 - spread * 0.02, 0.150);
      const mid2 = mapP(t * 0.105 + side * 0.01, 0.238 - spread * 0.025, 0.170);
      const tip = mapP(t * 0.095 - side * (0.012 * (1 - spread)), 0.219 - spread * 0.004, 0.168);
      addHairStrand([root, mid1, mid2, tip], (0.011 + (i % 3) * 0.002) * RB * 0.9, i + 1);
    }

    // B. Side lock membingkai pipi (48 helai) — verbatim, cuma dipetakan
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 24; i++) {
        const layer = i / 23;
        const zOff = 0.08 - layer * 0.09;
        const root = mapP(side * 0.04, 0.34, 0.01 + zOff * 0.3);
        const upper = mapP(side * (0.155 + layer * 0.018), 0.23, 0.06 + zOff * 0.8);
        const cheek = mapP(side * (0.172 + layer * 0.016), 0.11, 0.07 + zOff * 0.85);
        const tip = mapP(side * (0.195 + (i % 4) * 0.012), 0.015 - (i % 3) * 0.014, 0.05 + zOff * 0.8);
        addHairStrand([root, upper, cheek, tip], (0.0125 + (i % 3) * 0.002) * R, i + (side > 0 ? 2 : 0));
      }
    });

    // B2. TEBEL: 16 helai side-lock pengisi (8 per sisi) di celah antar-layer.
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 8; i++) {
        const layer = (i + 0.5) / 8;
        const zOff = 0.08 - layer * 0.09;
        const root = mapP(side * 0.04, 0.34, 0.01 + zOff * 0.3);
        const upper = mapP(side * (0.155 + layer * 0.018), 0.23, 0.06 + zOff * 0.8);
        const cheek = mapP(side * (0.172 + layer * 0.016), 0.11, 0.07 + zOff * 0.85);
        const tip = mapP(side * (0.195 + (i % 4) * 0.012), 0.015 - (i % 3) * 0.014, 0.05 + zOff * 0.8);
        addHairStrand([root, upper, cheek, tip], (0.0135 + (i % 3) * 0.002) * R, i + (side > 0 ? 3 : 1));
      }
    });

    // C. Back & crown bob (120 helai, 3 tier) — verbatim, cuma dipetakan.
    // ANTI-NYATU: langkah tier 0,055 -> 0,075 (lapis tier lebih renggang,
    // ada celah + naungan antar tier, bob kebaca berlapis 3D).
    for (let i = 0; i < 120; i++) {
      const layer = Math.floor(i / 40);
      const angleNorm = (i % 40) / 39;
      const theta = Math.PI + (angleNorm - 0.5) * (Math.PI * 1.48);
      const radiusScale = 1.0 + layer * 0.075;
      const root = mapP(Math.sin(theta) * 0.045, 0.348 - layer * 0.008, Math.cos(theta) * 0.045 - 0.01);
      const crown = mapP(Math.sin(theta) * 0.168 * radiusScale, 0.235 - layer * 0.012, Math.cos(theta) * 0.175 * radiusScale - 0.01);
      const mid = mapP(Math.sin(theta) * 0.186 * radiusScale, 0.115 - layer * 0.015, Math.cos(theta) * 0.192 * radiusScale - 0.015);
      const flare = 0.205 * radiusScale + (i % 5) * 0.007;
      const tip = mapP(Math.sin(theta) * flare, 0.012 - (layer * 0.01) - (i % 4) * 0.008, Math.cos(theta) * flare - 0.02);
      addHairStrand([root, crown, mid, tip], (0.013 + (layer * 0.0015)) * R, i + layer);
    }

    // C2. TEBEL (dikurangi 04:01 WIB): 30 helai bob pengisi (10 per tier,
    //    sudut setengah langkah) — tadinya 60; separuh dihapus supaya ada
    //    celah antar helai, bob tetap bervolume lewat tier yang direnggangin.
    for (let tier = 0; tier < 3; tier++) {
      for (let i = 0; i < 10; i++) {
        const angleNorm = (i + 0.5) / 10;
        const theta = Math.PI + (angleNorm - 0.5) * (Math.PI * 1.48);
        const radiusScale = 1.0 + tier * 0.075;
        const root = mapP(Math.sin(theta) * 0.045, 0.348 - tier * 0.008, Math.cos(theta) * 0.045 - 0.01);
        const crown = mapP(Math.sin(theta) * 0.168 * radiusScale, 0.235 - tier * 0.012, Math.cos(theta) * 0.175 * radiusScale - 0.01);
        const mid = mapP(Math.sin(theta) * 0.186 * radiusScale, 0.115 - tier * 0.015, Math.cos(theta) * 0.192 * radiusScale - 0.015);
        const flare = 0.205 * radiusScale + (i % 5) * 0.007;
        const tip = mapP(Math.sin(theta) * flare, 0.012 - (tier * 0.01) - (i % 4) * 0.008, Math.cos(theta) * flare - 0.02);
        addHairStrand([root, crown, mid, tip], (0.013 + (tier * 0.0015)) * R, i + tier + 1);
      }
    }

    // D. Scalp cap (verbatim bentuk file baru, disesuaikan): phiLength 0,62PI ->
    //    0,42PI + rotation.x +0,30 (depan -Z Kira lama: +0,30 mengangkat tepi
    //    depan ke atas) supaya tepi depan berakhir di y ~0,25 (di atas alis,
    //    di bawah poni, tidak menutupi dahi/mata). Radius sedikit lebih besar
    //    dari kepala (0,120 / 0,140 / 0,126 vs kepala 0,115 / 0,134 / 0,126)
    //    supaya tidak z-fight dengan kulit. TANPA bayangan (cacat muka gelap).
    const capGeo = new THREE.SphereGeometry(0.168, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.42);
    // TRANSPLANT FIX (iterasi 2): kubah cap masih kebaca sebagai dome PUCAT di
    // ubun-ubun (permukaan halus menangkap cahaya, puncak di atas akar helai).
    // (a) skala y 0,72 -> 0,66: puncak turun ke ~0,292, sejajar akar helai
    // (0,293), tepi depan tetap ~0,244 (di atas alis, di bawah poni).
    // (b) material khusus lebih GELAP (#e87d9d) + sheen rendah + tanpa
    // clearcoat: celah antar-helai kebaca sebagai bayangan rambut, bukan dome.
    const capMat = new THREE.MeshPhysicalMaterial({
      color: 0xe87d9d, roughness: 0.5, metalness: 0.04,
      sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffd5e1),
      side: THREE.DoubleSide
    });
    const cap = new THREE.Mesh(capGeo, capMat);
    // TRANSPLANT FIX (iterasi 3): kubah pucat di ubun-ubun ternyata PUNCAK
    // KEPALA (kulit, y 0,308) yang menjulang di atas akar helai (0,293) dan
    // cap (0,292). Cap dinaikin menutupi puncak kepala (skala y 0,66 -> 0,88,
    // puncak ~0,329) + akar helai dinaikin +0,03 ke dekat puncak cap.
    cap.scale.set(0.714, 0.88, 0.75);
    cap.position.copy(mapP(0, 0.155, -0.008));
    cap.rotation.x = 0.30;
    cap.castShadow = false;
    cap.receiveShadow = false;
    strandHairGroup.add(cap);

    logs.push('strands=' + strandCount + ' cap added');
    console.log('[kira-baru-strandhair] ' + logs.join(' | '));
  }

  function fixKiraMouth(kira) {
    const logs = [];
    // Cari rongga mulut lewat mouthInnerMat (0xc24c5d, unik) -> openMouthGroup
    // -> mouthGroup. Jangan andalkan nama/indeks: struktur dicari dari material.
    let cavity = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m && m.color && m.color.getHex() === 0xc24c5d) cavity = o;
    });
    if (!cavity) {
      console.log('[kira-baru-mouth] mouth cavity NOT FOUND');
      return null;
    }
    const openGroup = cavity.parent;
    const mouthGroup = openGroup.parent;
    // Sembunyikan mulut terbuka (rongga + gigi + lidah + rim)
    openGroup.visible = false;
    // Sembunyikan garis senyum tipis bawaan Kira + pinjam mouthLineMat-nya
    let ownSmile = null, lineMat = null;
    mouthGroup.children.forEach((c) => {
      if (c !== openGroup && c.isMesh) {
        ownSmile = c;
        lineMat = Array.isArray(c.material) ? c.material[0] : c.material;
        c.visible = false;
      }
    });
    // Garis senyum tertutup ala Tasya (torus arc, skala kepala Kira).
    // POSISI DINAMIS (perbaikan "kempot / jalanan rusak", user 01:36 WIB):
    // torus kemarin ditaruh di origin mouthGroup (z dunia 0,119) sementara
    // permukaan kulit di garis mulut ada di z 0,1098 dan bibir atas menonjol
    // sampai 0,1234 — jadi garis senyum MENGAMBANG 0,009 di depan kulit di
    // dalam alur sedalam 0,0136 yang berbayang -> kebaca kayak retakan jalan.
    // Alur sudah diratakan di fixKiraFaceAndHair; di sini permukaan kulit di
    // garis mulut DIUKUR langsung dari mesh kepala, lalu torus ditaruh tepat
    // DI permukaan (+0,001), bukan mengambang. Tube sedikit ditebalin
    // (0,0012 -> 0,0018) supaya senyum kebaca juga dari jarak full body.
    // --- OVAL (user 03:29 WIB): kepala menyempit (lebar ~0,85x), garis
    // senyum ikut menyempit: radius 0,0098 -> 0,0085, tube tetap 0,0018.
    const smileGeo = new THREE.TorusGeometry(0.0085, 0.0018, 6, 14, Math.PI * 0.75);
    const smile = new THREE.Mesh(smileGeo,
      lineMat || new THREE.MeshStandardMaterial({ color: 0xa45452, roughness: 0.44 }));
    smile.rotation.z = Math.PI * 1.125;
    smile.position.set(0, 0, 0);
    mouthGroup.add(smile);
    // ukur permukaan kulit di garis mulut (dunia) -> geser torus ke permukaan
    let headMesh = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 10086) headMesh = o;
    });
    if (headMesh) {
      kira.updateMatrixWorld(true);
      const mgp = new THREE.Vector3();
      mouthGroup.getWorldPosition(mgp);
      const pos = headMesh.geometry.attributes.position;
      const v = new THREE.Vector3();
      let surfZ = -1e9;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        headMesh.localToWorld(v);
        if (Math.abs(v.y - mgp.y) < 0.004 && Math.abs(v.x - mgp.x) < 0.010 && v.z > surfZ) surfZ = v.z;
      }
      if (surfZ > -1e8) {
        // local +z mouthGroup -> dunia -z (root diputar PI): z0 = groupZ - targetZ
        smile.position.z = mgp.z - (surfZ + 0.001);
        logs.push('smile on skin surfZ=' + surfZ.toFixed(4) + ' z0=' + smile.position.z.toFixed(4));
      } else logs.push('skin surface NOT MEASURED');
    }
    smileMesh = smile; // simpan referensi untuk frameMouth/probe
    logs.push('open hidden, tasya smile added');
    console.log('[kira-baru-mouth] ' + logs.join(' | '));
    const assertClosed = () => {
      openGroup.visible = false;
      if (ownSmile) ownSmile.visible = false;
      smile.visible = true;
    };
    return assertClosed;
  }

  function fixKiraBody(kira) {
    const logs = [];
    let torsoMesh = null, waistHem = null, pocketGroup = null;
    const shoulderPivots = [];
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const b = new THREE.Box3().setFromObject(o);
      // torso hoodie: silinder 625 verts, y 0,85-1,25, x +-0,18
      if (n === 625 && o.geometry.type === 'CylinderGeometry' &&
          b.min.y > 0.84 && b.max.y < 1.27) torsoMesh = o;
      // waist hem: silinder 196 verts, y 0,84-0,89
      if (n === 196 && o.geometry.type === 'CylinderGeometry' &&
          b.min.y > 0.83 && b.max.y < 0.90) waistHem = o;
      // kantong kanguru: extrude 132 verts -> parent group-nya yang digeser
      if (n === 132 && o.geometry.type === 'ExtrudeGeometry') pocketGroup = o.parent;
      // bola bahu: sphere 323 verts, y 1,14-1,28 -> parent = armPivot
      if (n === 323 && o.geometry.type === 'SphereGeometry' && o.parent &&
          !shoulderPivots.includes(o.parent)) shoulderPivots.push(o.parent);
    });
    if (torsoMesh) {
      // Terukur sebelum: dada (ny 0,68) ~0,165, pinggang (ny 0,36) ~0,164,
      // bawah (ny 0) ~0,181 — hampir tidak ada lekuk pinggang. Target:
      // dada ~0,167, pinggang ~0,148, pinggul ~0,184.
      const pos = torsoMesh.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const ny = (v.y + 0.20) / 0.40;
        const waistG = Math.exp(-Math.pow((ny - 0.34) / 0.20, 2));
        const hipG = Math.exp(-Math.pow((ny - 0.08) / 0.14, 2));
        const chestG = Math.exp(-Math.pow((ny - 0.68) / 0.20, 2));
        v.x *= 1 - 0.10 * waistG + 0.03 * hipG + 0.01 * chestG;
        v.z *= 1 - 0.035 * waistG + 0.02 * hipG; // z lebih pelan supaya kantong tetap nempel
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      pos.needsUpdate = true;
      torsoMesh.geometry.computeVertexNormals();
      torsoMesh.geometry.computeBoundingBox();
      torsoMesh.geometry.computeBoundingSphere();
      logs.push('torso reshaped');
    } else logs.push('torso NOT FOUND');
    if (waistHem) { waistHem.scale.x *= 1.03; waistHem.scale.z *= 1.02; logs.push('hem scaled'); }
    if (pocketGroup) {
      pocketGroup.position.z += 0.004; // ikut masuk mengikuti pinggang
      pocketGroup.scale.x = 0.98;
      logs.push('pocket nudged');
    }
    shoulderPivots.forEach((p) => {
      p.position.x = (p.position.x < 0 ? -0.169 : 0.169);
      p.children.forEach((c) => {
        if (c.isMesh && c.geometry && c.geometry.type === 'SphereGeometry') c.scale.x = 0.93;
      });
    });
    logs.push('shoulders narrowed=' + shoulderPivots.length);
    console.log('[kira-baru-body] ' + logs.join(' | '));
  }

  function fixKiraShorts(kira) {
    const logs = [];
    let pelvis = null, belt = null, fly = null;
    const legs = [], thighs = [], hems = [], pockets = [], rivets = [];
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const p = o.geometry.parameters || {};
      const g = o.geometry.type;
      if (g === 'CylinderGeometry' && p.radiusTop === 0.146 && p.radiusBottom === 0.158 && p.height === 0.145) pelvis = o;
      else if (g === 'CylinderGeometry' && p.radiusTop === 0.074 && p.radiusBottom === 0.077 && p.height === 0.135) legs.push(o);
      else if (g === 'CylinderGeometry' && p.radiusTop === 0.064 && p.height === 0.245) thighs.push(o);
      else if (g === 'TorusGeometry' && p.radius === 0.076 && p.tube === 0.0075) hems.push(o);
      else if (g === 'TorusGeometry' && p.radius === 0.146 && p.tube === 0.008) belt = o;
      else if (g === 'CylinderGeometry' && p.radiusTop === 0.003 && p.height === 0.095) fly = o;
      else if (g === 'TubeGeometry' && p.radius === 0.0028) pockets.push(o);
      else if (g === 'SphereGeometry' && p.radius === 0.0042) rivets.push(o);
    });
    const finish = (mesh, tag) => {
      mesh.geometry.attributes.position.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingBox();
      mesh.geometry.computeBoundingSphere();
      logs.push(tag);
    };
    if (pelvis) {
      // pelvis: bawah naik -0,0725 -> -0,023 (dunia 0,795), x/z *0,88 merata
      const pos = pelvis.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        v.y = 0.0725 + (v.y - 0.0725) * (0.0955 / 0.145);
        v.x *= 0.88; v.z *= 0.88;
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      finish(pelvis, 'pelvis compressed+slim');
    } else logs.push('pelvis NOT FOUND');
    legs.forEach((leg) => {
      // kaki celana -> stub pendek: geometri y 0,0675..-0,0675 dipadatkan ke
      // 0,0675..0,038 (dunia 0,8095..0,78), x/z *0,89 (sisi rata, tidak kembung)
      const pos = leg.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        v.y = 0.0675 - (0.0675 - v.y) * (0.0295 / 0.135);
        v.x *= 0.89; v.z *= 0.89;
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      finish(leg, 'leg stub');
    });
    if (!legs.length) logs.push('legs NOT FOUND');
    thighs.forEach((th) => {
      // paha kulit dipanjangin ke atas sampai 0,785 (masuk ke dalam stub,
      // menutup celah di bawah hem baru) — geometri y *1,4273, posisi -0,200
      const pos = th.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        v.y *= 1.4273;
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      finish(th, 'thigh extended');
      th.position.y = -0.200;
    });
    if (!thighs.length) logs.push('thighs NOT FOUND');
    hems.forEach((h) => {
      h.position.y = -0.03; // dunia 0,78 — hem baru
      h.scale.set(0.87, 1, 0.905);
      logs.push('hem moved');
    });
    if (!hems.length) logs.push('hems NOT FOUND');
    if (belt) { belt.scale.set(0.88, 1, 0.88); logs.push('belt slim'); }
    else logs.push('belt NOT FOUND');
    if (fly) {
      // fly dipendekin (0,095 -> 0,0775) + digeser ke permukaan pelvis baru
      const pos = fly.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        v.y *= 0.816;
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      finish(fly, 'fly shortened');
      fly.position.y = -0.006;
      fly.position.z = -0.1165;
    } else logs.push('fly NOT FOUND');
    pockets.forEach((pk) => {
      const pos = pk.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        v.x *= 0.88; v.z *= 0.88;
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      finish(pk, 'pocket slim');
    });
    rivets.forEach((rv) => { rv.position.x *= 0.88; rv.position.z *= 0.88; });
    logs.push('rivets nudged=' + rivets.length);
    console.log('[kira-baru-shorts] ' + logs.join(' | '));
  }

  function fixKiraFaceSmall(kira) {
    const logs = [];
    const S = 0.90;
    let headMesh = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 10086) headMesh = o;
    });
    if (!headMesh) { console.log('[kira-baru-facesmall] head NOT FOUND'); return; }
    const headGroup = headMesh.parent;
    kira.updateMatrixWorld(true);
    const fullBox = new THREE.Box3().setFromObject(kira);
    const hgPos = new THREE.Vector3();
    headGroup.getWorldPosition(hgPos);
    const topLocal = fullBox.max.y - hgPos.y; // puncak kepala (rambut) di atas origin headGroup
    headGroup.scale.setScalar(S);
    headGroup.position.y += (1 - S) * topLocal;
    logs.push('head scaled x' + S + ' raise=' + ((1 - S) * topLocal).toFixed(4));
    let neck = null;
    headGroup.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'CylinderGeometry' && p.radiusTop === 0.041 && p.height === 0.105) neck = o;
    });
    if (neck) {
      neck.scale.y = 1.55; // bawah leher turun lagi masuk ke torso (atas kerah)
      logs.push('neck lengthened x1.55');
    } else logs.push('neck NOT FOUND');
    console.log('[kira-baru-facesmall] ' + logs.join(' | '));
  }

  function fixKiraEyesTasya(kira) {
    const logs = [];
    const THREE = window.THREE;
    const pivots = new Set();
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 825 && o.parent) pivots.add(o.parent);
    });
    let irisScaled = 0, lashRebuilt = 0, browRebuilt = 0;
    pivots.forEach((pivot) => {
      const s = Math.sign(pivot.position.x) || 1; // sideSign
      pivot.children.forEach((c) => {
        if (!c.isMesh || !c.geometry) return;
        const p = c.geometry.parameters || {};
        const n = c.geometry.attributes.position ? c.geometry.attributes.position.count : -1;
        if (n === 825 && p.radius === 0.0192) {
          c.scale.setScalar(0.95); // iris sedikit lebih kecil (sklera lebih kelihatan)
          irisScaled++;
        } else if (c.geometry.type === 'TubeGeometry' && p.radius === 0.0027) {
          // bulu mata atas ala Tasya: tipis, lengkung lembut, ujung luar naik
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-s * 0.0240, 0.006, -0.006),
            new THREE.Vector3(-s * 0.012, 0.0230, -0.0102),
            new THREE.Vector3( s * 0.008, 0.0245, -0.0102),
            new THREE.Vector3( s * 0.022, 0.0185, -0.007),
            new THREE.Vector3( s * 0.0285, 0.0205, -0.0055)
          ]);
          c.geometry.dispose();
          c.geometry = new THREE.TubeGeometry(curve, 24, 0.0022, 8, false);
          lashRebuilt++;
        } else if (c.geometry.type === 'TubeGeometry' && p.radius === 0.0013) {
          // alis ala Tasya: lebih tipis, lebih lurus, sedikit lebih tinggi
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-s * 0.017, 0.0375, -0.009),
            new THREE.Vector3(0, 0.0405, -0.010),
            new THREE.Vector3( s * 0.018, 0.0375, -0.009)
          ]);
          c.geometry.dispose();
          c.geometry = new THREE.TubeGeometry(curve, 14, 0.0011, 8, false);
          browRebuilt++;
        }
      });
    });
    logs.push('pivots=' + pivots.size + ' iris scaled=' + irisScaled +
      ' lash rebuilt=' + lashRebuilt + ' brow rebuilt=' + browRebuilt);
    console.log('[kira-baru-eyes] ' + logs.join(' | '));
  }

  function fixKiraHairWispy(kira) {
    const logs = [];
    const THREE = window.THREE;
    const h1 = (k) => Math.abs(Math.sin(k * 12.9898) * 43758.5453 % 1);
    let headMesh = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 10086) headMesh = o;
    });
    if (!headMesh) { console.log('[kira-baru-hairwispy] head NOT FOUND'); return; }
    const headGroup = headMesh.parent;
    let strandGroup = null;
    headGroup.traverse((g) => {
      if (g.isGroup && g !== headGroup && !strandGroup) {
        let has = false;
        g.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count === 133) has = true; });
        if (has) strandGroup = g;
      }
    });
    if (!strandGroup) { console.log('[kira-baru-hairwispy] strandGroup NOT FOUND'); return; }
    const strands = [];
    strandGroup.traverse((o) => {
      if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count === 133) strands.push(o);
    });
    const HC = new THREE.Vector3(0, 0.174, 0); // pusat kepala (headGroup local)
    let bangs = 0, sides = 0, bobs = 0;
    strands.forEach((s, si) => {
      const pos = s.geometry.attributes.position;
      const perRing = 7, nRings = 19;
      const centers = [];
      for (let i = 0; i < nRings; i++) {
        let cx = 0, cy = 0, cz = 0;
        for (let j = 0; j < perRing; j++) {
          const idx = i * perRing + j;
          cx += pos.getX(idx); cy += pos.getY(idx); cz += pos.getZ(idx);
        }
        centers.push(new THREE.Vector3(cx / perRing, cy / perRing, cz / perRing));
      }
      const tip = centers[18].clone().add(s.position); // headGroup local
      const a = h1(si * 3 + 11), b = h1(si * 7 + 23), c = h1(si * 5 + 41);
      const isBang = tip.z < -0.09 && tip.y > 0.18;
      const isSide = !isBang && Math.abs(tip.x) > 0.10 && tip.z > -0.09 && tip.z < 0.02;
      const isBob = !isBang && !isSide && tip.z > 0.0;
      const out = new THREE.Vector3(tip.x - HC.x, 0, tip.z - HC.z);
      if (out.lengthSq() < 1e-6) out.set(0, 0, tip.z < 0 ? -1 : 1);
      out.normalize();
      for (let i = 13; i < nRings; i++) {
        const k = (i - 13) / 5; // 0..1 menuju ujung
        let ox = 0, oy = 0, oz = 0;
        if (isBang) {
          ox += (a - 0.5) * 2 * 0.004 * k;   // kipas lateral (menyebar)
          oz += (b - 0.5) * 2 * 0.002 * k;   // maju-mundur tipis (kedalaman)
          oy += (c - 0.5) * 2 * 0.0012 * k;  // panjang ujung bervariasi halus
        } else if (isSide || isBob) {
          const f = (0.003 + 0.004 * a) * k; // flip keluar
          ox += out.x * f;
          oz += out.z * f;
          oy += 0.0018 * k;                  // ujung sedikit terangkat
        }
        for (let j = 0; j < perRing; j++) {
          const idx = i * perRing + j;
          pos.setXYZ(idx, pos.getX(idx) + ox, pos.getY(idx) + oy, pos.getZ(idx) + oz);
        }
        if (i >= 17) { // penampang ujung sedikit dilebarin (tidak lancip)
          const sc = 1 + 0.12 * k;
          const ncx = centers[i].x + ox, ncz = centers[i].z + oz;
          for (let j = 0; j < perRing; j++) {
            const idx = i * perRing + j;
            pos.setXYZ(idx,
              ncx + (pos.getX(idx) - ncx) * sc,
              pos.getY(idx),
              ncz + (pos.getZ(idx) - ncz) * sc);
          }
        }
      }
      pos.needsUpdate = true;
      s.geometry.computeVertexNormals();
      s.geometry.computeBoundingBox();
      s.geometry.computeBoundingSphere();
      if (isBang) bangs++; else if (isSide) sides++; else if (isBob) bobs++;
    });
    logs.push('wispy bangs=' + bangs + ' sides=' + sides + ' bobs=' + bobs);

    // (c) DIBATALKAN: jumbai mahkota malah kebaca seperti duri/antenna
    // di puncak kepala (render 04:30 WIB) — cap halus dibiarkan apa adanya.
    console.log('[kira-baru-hairwispy] ' + logs.join(' | '));
  }

  function fixKiraShortsLong(kira) {
    const logs = [];
    const legs = [], hems = [];
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'CylinderGeometry' && p.radiusTop === 0.074 && p.radiusBottom === 0.077 && p.height === 0.135) legs.push(o);
      else if (o.geometry.type === 'TorusGeometry' && p.radius === 0.076 && p.tube === 0.0075) hems.push(o);
    });
    legs.forEach((leg) => {
      // stub sekarang lokal y 0,0675..0,038 (dunia 0,8095..0,78) -> rentang
      // ke 0,0675..-0,032 (dunia 0,8095..~0,71): atas tetap, bawah turun.
      const pos = leg.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        v.y = 0.0675 - (0.0675 - v.y) * (0.0995 / 0.0295);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      pos.needsUpdate = true;
      leg.geometry.computeVertexNormals();
      leg.geometry.computeBoundingBox();
      leg.geometry.computeBoundingSphere();
    });
    logs.push('legs lengthened=' + legs.length);
    hems.forEach((h) => {
      h.position.y -= 0.0725; // hem torus turun dari dunia 0,7825 ke ~0,71
      logs.push('hem moved to ~0.71');
    });
    if (!hems.length) logs.push('hems NOT FOUND');
    console.log('[kira-baru-shortslong] ' + logs.join(' | '));
  }

  function fixKiraHandsSlim(kira) {
    const logs = [];
    const armPivots = [];
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 323 && o.geometry.type === 'SphereGeometry' &&
          o.parent && !armPivots.includes(o.parent)) armPivots.push(o.parent);
    });
    let palms = 0, segs = 0, joints = 0;
    armPivots.forEach((arm) => {
      const hand = arm.children.find((c) => c.isGroup && Math.abs(c.position.y + 0.402) < 0.01);
      if (!hand) return;
      hand.traverse((o) => {
        if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
        if (o.geometry.type === 'BoxGeometry') { o.scale.x *= 0.85; o.scale.z *= 0.85; palms++; }
        else if (o.geometry.type === 'CapsuleGeometry') { o.scale.x *= 0.85; o.scale.z *= 0.85; segs++; }
        else if (o.geometry.type === 'SphereGeometry') { o.scale.x *= 0.85; o.scale.z *= 0.85; }
      });
      hand.children.forEach((c) => {
        if (!c.isGroup) return;
        if (Math.abs(c.position.y + 0.051) < 0.005 || Math.abs(c.position.y + 0.028) < 0.005) {
          c.position.x *= 0.88;
          joints++;
        }
      });
    });
    logs.push('armPivots=' + armPivots.length + ' palms=' + palms + ' segs=' + segs + ' joints=' + joints);
    console.log('[kira-baru-hands] ' + logs.join(' | '));
  }

  function fixKiraBodyCurves(kira) {
    const logs = [];
    let torsoMesh = null, waistHem = null, pocketGroup = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const b = new THREE.Box3().setFromObject(o);
      if (n === 625 && o.geometry.type === 'CylinderGeometry' && b.min.y > 0.84 && b.max.y < 1.27) torsoMesh = o;
      if (n === 196 && o.geometry.type === 'CylinderGeometry' && b.min.y > 0.83 && b.max.y < 0.90) waistHem = o;
      if (n === 132 && o.geometry.type === 'ExtrudeGeometry') pocketGroup = o.parent;
    });
    if (torsoMesh) {
      const pos = torsoMesh.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const ny = (v.y + 0.20) / 0.40;
        const waistG = Math.exp(-Math.pow((ny - 0.34) / 0.20, 2));
        const hipG = Math.exp(-Math.pow((ny - 0.08) / 0.14, 2));
        const chestG = Math.exp(-Math.pow((ny - 0.68) / 0.20, 2));
        v.x *= 1 - 0.08 * waistG + 0.02 * chestG + 0.01 * hipG;
        v.z *= 1 - 0.03 * waistG + 0.01 * hipG;
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      pos.needsUpdate = true;
      torsoMesh.geometry.computeVertexNormals();
      torsoMesh.geometry.computeBoundingBox();
      torsoMesh.geometry.computeBoundingSphere();
      logs.push('torso curves deepened');
    } else logs.push('torso NOT FOUND');
    if (waistHem) { waistHem.scale.x *= 0.99; waistHem.scale.z *= 0.99; logs.push('hem kept'); }
    else logs.push('hem NOT FOUND');
    if (pocketGroup) {
      pocketGroup.scale.x *= 0.97;
      pocketGroup.position.z -= 0.003; // ikut masuk mengikuti pinggang
      logs.push('pocket nudged');
    } else logs.push('pocket NOT FOUND');
    console.log('[kira-baru-bodycurves] ' + logs.join(' | '));
  }

  function fixKiraNeckShortSlim(kira) {
    const logs = [];
    let headMesh = null, torsoMesh = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      if (n === 10086) headMesh = o;
      const b = new THREE.Box3().setFromObject(o);
      if (n === 625 && o.geometry.type === 'CylinderGeometry' && b.min.y > 0.84 && b.max.y < 1.27) torsoMesh = o;
    });
    if (!headMesh) { console.log('[kira-baru-neck16] head NOT FOUND'); return; }
    const headGroup = headMesh.parent;
    kira.updateMatrixWorld(true);
    const hgPos = new THREE.Vector3();
    headGroup.getWorldPosition(hgPos);
    let neck = null;
    headGroup.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'CylinderGeometry' && p.radiusTop === 0.041 && p.height === 0.105) neck = o;
    });
    if (!neck) { console.log('[kira-baru-neck16] neck NOT FOUND'); return; }
    const oldBox = new THREE.Box3().setFromObject(neck);
    const torsoTop = torsoMesh ? new THREE.Box3().setFromObject(torsoMesh).max.y : 1.2543;
    const headBot = new THREE.Box3().setFromObject(headMesh).min.y;
    // panjang baru dunia: 0,105 * 0,90 (headGroup) * 1,05 = 0,0992
    const newLen = 0.105 * 0.90 * 1.05;
    const botTarget = torsoTop - 0.008; // bawah leher tetap di dalam torso
    const ctrTarget = botTarget + newLen / 2;
    neck.scale.set(0.85, 1.05, 0.85);
    neck.position.y = (ctrTarget - hgPos.y) / 0.90;
    kira.updateMatrixWorld(true);
    const nb = new THREE.Box3().setFromObject(neck);
    logs.push('neck len ' + (oldBox.max.y - oldBox.min.y).toFixed(4) + '->' + (nb.max.y - nb.min.y).toFixed(4) +
      ' diamBot ' + (oldBox.max.x - oldBox.min.x).toFixed(4) + '->' + (nb.max.x - nb.min.x).toFixed(4) +
      ' bot ' + nb.min.y.toFixed(4) + ' (torsoTop ' + torsoTop.toFixed(4) + ')' +
      ' top ' + nb.max.y.toFixed(4) + ' (headBot ' + headBot.toFixed(4) + ')');
    console.log('[kira-baru-neck16] ' + logs.join(' | '));
  }

  function fixKiraBodySlim2(kira, opts) {
    const { bxz = 0.86, arm = 0.80, leg = 0.84, armPivot = 0.88, shoe = 0.86,
      skipCollar = false, tag = 'kira-baru-bodyslim2' } = opts || {};
    const logs = [];
    const BXZ = bxz, ARM = arm, LEG = leg;
    let torsoMesh = null, waistHem = null, pocketGroup = null, pelvis = null, belt = null, fly = null;
    let innerTee = null, innerTeeRim = null, collarMesh = null, innerCollar = null, backHood = null;
    const legs = [], thighs = [], hems = [], pockets = [], rivets = [];
    const calves = [], knees = [], sockRims = [];
    const armPivots = [], legPivots = [];
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const p = o.geometry.parameters || {};
      const g = o.geometry.type;
      const n = o.geometry.attributes.position.count;
      const b = new THREE.Box3().setFromObject(o);
      if (n === 625 && g === 'CylinderGeometry' && b.min.y > 0.84 && b.max.y < 1.27) torsoMesh = o;
      else if (n === 196 && g === 'CylinderGeometry' && b.min.y > 0.83 && b.max.y < 0.90) waistHem = o;
      else if (n === 132 && g === 'ExtrudeGeometry') pocketGroup = o.parent;
      else if (g === 'CylinderGeometry' && p.radiusTop === 0.146 && p.radiusBottom === 0.158 && p.height === 0.145) pelvis = o;
      else if (g === 'TorusGeometry' && p.radius === 0.146 && p.tube === 0.008) belt = o;
      else if (g === 'CylinderGeometry' && p.radiusTop === 0.003 && p.height === 0.095) fly = o;
      else if (g === 'CylinderGeometry' && p.radiusTop === 0.074 && p.radiusBottom === 0.077 && p.height === 0.135) { legs.push(o); if (o.parent && !legPivots.includes(o.parent)) legPivots.push(o.parent); }
      else if (g === 'CylinderGeometry' && p.radiusTop === 0.064 && p.height === 0.245) thighs.push(o);
      else if (g === 'CylinderGeometry' && p.radiusTop === 0.050 && p.radiusBottom === 0.036 && p.height === 0.355) calves.push(o);
      else if (g === 'SphereGeometry' && p.radius === 0.050) knees.push(o);
      else if (g === 'TorusGeometry' && p.radius === 0.038 && p.tube === 0.007) sockRims.push(o);
      else if (g === 'TorusGeometry' && p.radius === 0.076 && p.tube === 0.0075) hems.push(o);
      else if (g === 'TubeGeometry' && p.radius === 0.0028) pockets.push(o);
      else if (g === 'SphereGeometry' && p.radius === 0.0042) rivets.push(o);
      else if (g === 'CylinderGeometry' && p.radiusTop === 0.088 && p.radiusBottom === 0.112) innerTee = o;
      else if (g === 'TorusGeometry' && p.radius === 0.076 && p.tube === 0.008) innerTeeRim = o;
      else if (g === 'TorusGeometry' && p.radius === 0.116 && p.tube === 0.034) collarMesh = o;
      else if (g === 'TorusGeometry' && p.radius === 0.092 && p.tube === 0.020) innerCollar = o;
      else if (g === 'SphereGeometry' && p.radius === 0.162) backHood = o;
      if (n === 323 && g === 'SphereGeometry' && o.parent && !armPivots.includes(o.parent)) armPivots.push(o.parent);
    });
    const finish = (mesh) => {
      mesh.geometry.attributes.position.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingBox();
      mesh.geometry.computeBoundingSphere();
    };
    // permukaan depan torso (lokal -z) di tinggi tertentu, sebelum/sesudah slim
    const torsoSurfZ = (yGeo) => {
      if (!torsoMesh) return null;
      const p = torsoMesh.geometry.attributes.position;
      let mz = 1e9;
      for (let i = 0; i < p.count; i++) {
        if (Math.abs(p.getY(i) - yGeo) > 0.02) continue;
        mz = Math.min(mz, p.getZ(i));
      }
      return mz < 1e8 ? mz : null;
    };
    const surfPocketBefore = torsoSurfZ(-0.105); // kantong: torso-lokal y 0,095
    const surfStringBefore = torsoSurfZ(0.175);  // tali serut: torso-lokal y 0,375
    if (torsoMesh) {
      const pos = torsoMesh.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        v.x *= BXZ; v.z *= BXZ;
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      finish(torsoMesh);
      logs.push('torso x/z *' + BXZ);
    } else logs.push('torso NOT FOUND');
    const surfPocketAfter = torsoSurfZ(-0.105);
    const surfStringAfter = torsoSurfZ(0.175);
    const dPocket = (surfPocketBefore !== null && surfPocketAfter !== null) ? surfPocketAfter - surfPocketBefore : 0;
    const dString = (surfStringBefore !== null && surfStringAfter !== null) ? surfStringAfter - surfStringBefore : 0;
    if (waistHem) { waistHem.scale.x *= BXZ; waistHem.scale.z *= BXZ; logs.push('hem *' + BXZ); }
    if (pocketGroup) { pocketGroup.scale.x *= BXZ; pocketGroup.position.z += dPocket; logs.push('pocket dz=' + dPocket.toFixed(4)); }
    if (innerTee) { innerTee.scale.x *= BXZ; innerTee.scale.z *= BXZ; logs.push('innerTee slim'); }
    if (innerTeeRim) { innerTeeRim.scale.x *= BXZ; innerTeeRim.scale.z *= BXZ; logs.push('teeRim slim'); }
    if (collarMesh && !skipCollar) { collarMesh.scale.x *= 0.90; collarMesh.scale.z *= 0.90; logs.push('collar *0.90'); }
    if (innerCollar && !skipCollar) { innerCollar.scale.x *= 0.90; innerCollar.scale.z *= 0.90; logs.push('innerCollar *0.90'); }
    if (backHood && !skipCollar) { backHood.scale.x *= 0.90; backHood.scale.z *= 0.90; logs.push('backHood *0.90'); }
    // tali serut: ikut permukaan dada yang masuk + posisi x ikut menyempit
    let strings = 0;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'CylinderGeometry' && p.radiusTop === 0.0072 && o.parent) {
        const pivot = o.parent;
        if (Math.abs(pivot.position.y - 0.375) < 0.01) {
          pivot.position.x *= BXZ;
          pivot.position.z += dString;
          strings++;
        }
      }
    });
    logs.push('drawstrings=' + strings + ' dz=' + dString.toFixed(4));
    // celana: pelvis + sabuk + fly + kaki celana + hem + kantong + rivet
    if (pelvis) {
      const pos = pelvis.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); v.x *= BXZ; v.z *= BXZ; pos.setXYZ(i, v.x, v.y, v.z); }
      finish(pelvis);
      logs.push('pelvis *' + BXZ);
    }
    if (belt) { belt.scale.x *= BXZ; belt.scale.z *= BXZ; logs.push('belt slim'); }
    if (fly) {
      const pos = fly.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); v.x *= BXZ; v.z *= BXZ; pos.setXYZ(i, v.x, v.y, v.z); }
      finish(fly);
      fly.position.z *= BXZ; // ikut permukaan pelvis yang menyempit merata
      logs.push('fly slim+z');
    }
    legs.forEach((leg) => {
      const pos = leg.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); v.x *= BXZ; v.z *= BXZ; pos.setXYZ(i, v.x, v.y, v.z); }
      finish(leg);
    });
    logs.push('shortLegs=' + legs.length);
    hems.forEach((h) => { h.scale.x *= BXZ; h.scale.z *= BXZ; });
    logs.push('shortHems=' + hems.length);
    pockets.forEach((pk) => {
      const pos = pk.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); v.x *= BXZ; v.z *= BXZ; pos.setXYZ(i, v.x, v.y, v.z); }
      finish(pk);
    });
    rivets.forEach((rv) => { rv.position.x *= BXZ; rv.position.z *= BXZ; });
    logs.push('shortPockets=' + pockets.length + ' rivets=' + rivets.length);
    // lengan: pivot masuk + bahu/lengan/manset menyempit
    armPivots.forEach((arm) => {
      arm.position.x *= armPivot;
      arm.children.forEach((c) => {
        if (!c.isMesh || !c.geometry) return;
        const p = c.geometry.parameters || {};
        const g = c.geometry.type;
        if (g === 'SphereGeometry' && p.radius === 0.062) { c.scale.x *= ARM; c.scale.z *= ARM; }
        else if (g === 'CylinderGeometry' && p.radiusTop === 0.052 && p.radiusBottom === 0.060) { c.scale.x *= ARM; c.scale.z *= ARM; }
        else if (g === 'CylinderGeometry' && p.radiusTop === 0.048 && p.radiusBottom === 0.044) { c.scale.x *= ARM; c.scale.z *= ARM; }
      });
    });
    logs.push('arms=' + armPivots.length + ' *' + ARM);
    // kaki: paha + lutut + betis + kaus kaki menyempit, sepatu ikut
    thighs.forEach((th) => {
      const pos = th.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); v.x *= LEG; v.z *= LEG; pos.setXYZ(i, v.x, v.y, v.z); }
      finish(th);
    });
    knees.forEach((k) => { k.scale.x *= LEG; k.scale.z *= LEG; });
    calves.forEach((cf) => {
      const pos = cf.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); v.x *= LEG; v.z *= LEG; pos.setXYZ(i, v.x, v.y, v.z); }
      finish(cf);
    });
    sockRims.forEach((s) => { s.scale.x *= LEG; s.scale.z *= LEG; });
    logs.push('thighs=' + thighs.length + ' knees=' + knees.length + ' calves=' + calves.length + ' socks=' + sockRims.length);
    legPivots.forEach((leg) => {
      leg.children.forEach((c) => {
        if (c.isGroup && Math.abs(c.position.y + 0.735) < 0.01) { c.scale.x *= shoe; c.scale.z *= shoe; }
      });
    });
    logs.push('shoes slimmed pivots=' + legPivots.length);
    console.log('[' + tag + '] ' + logs.join(' | '));
  }

  function fixKiraHandsSlim2(kira, opts) {
    const { handF = 0.72, jointF = 0.78, tag = 'kira-baru-hands2' } = opts || {};
    const logs = [];
    const armPivots = [];
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 323 && o.geometry.type === 'SphereGeometry' &&
          o.parent && !armPivots.includes(o.parent)) armPivots.push(o.parent);
    });
    let palms = 0, segs = 0, joints = 0;
    armPivots.forEach((arm) => {
      const hand = arm.children.find((c) => c.isGroup && Math.abs(c.position.y + 0.402) < 0.01);
      if (!hand) return;
      hand.traverse((o) => {
        if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
        if (o.geometry.type === 'BoxGeometry') { o.scale.x *= handF; o.scale.z *= handF; palms++; }
        else if (o.geometry.type === 'CapsuleGeometry') { o.scale.x *= handF; o.scale.z *= handF; segs++; }
        else if (o.geometry.type === 'SphereGeometry') { o.scale.x *= handF; o.scale.z *= handF; }
      });
      hand.children.forEach((c) => {
        if (!c.isGroup) return;
        if (Math.abs(c.position.y + 0.051) < 0.005 || Math.abs(c.position.y + 0.028) < 0.005) {
          c.position.x *= jointF;
          joints++;
        }
      });
    });
    logs.push('armPivots=' + armPivots.length + ' palms=' + palms + ' segs=' + segs + ' joints=' + joints);
    console.log('[' + tag + '] ' + logs.join(' | '));
  }

  function fixKiraFaceVShape(kira, opts) {
    const { cheekVolume = 0.35, pullIn = 0.10, tag = 'kira-baru-vshape' } = opts || {};
    const logs = [];
    let headMesh = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 10086) headMesh = o;
    });
    if (!headMesh) { console.log('[kira-baru-vshape] head NOT FOUND'); return; }
    const headGroup = headMesh.parent;
    kira.updateMatrixWorld(true);
    const boxBefore = new THREE.Box3().setFromObject(headMesh);
    const widthAt = (yC) => {
      const p = headMesh.geometry.attributes.position;
      let m = 0;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        if (z >= 0 || Math.abs(y - yC) > 0.008) continue;
        m = Math.max(m, Math.abs(x));
      }
      return m * 2 * 0.90; // lebar dunia (headGroup x0,90)
    };
    const wBefore = { cheek: widthAt(-0.0215), jaw: widthAt(-0.046), chin: widthAt(-0.098) };
    // --- re-sculpt parametrik (baseDirs dari UV, seperti fixKiraFaceAndHair) ---
    const geo = headMesh.geometry;
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const n = pos.count;
    const baseDirs = new Float32Array(n * 3);
    const outPos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const az = (uv.getX(i) - 0.5) * Math.PI * 2;
      const el = (0.5 - uv.getY(i)) * Math.PI;
      const ce = Math.cos(el);
      baseDirs[i * 3] = Math.sin(az) * ce;
      baseDirs[i * 3 + 1] = Math.sin(el);
      baseDirs[i * 3 + 2] = -Math.cos(az) * ce;
    }
    const face = { ...CHARACTER_CONFIG.face,
      faceWidth: 0.95, faceHeight: 1.02, jawWidth: 0.88,
      chinShape: 0.35, cheekVolume, foreheadProportion: 1.00 };
    sculptHeadVertices(baseDirs, outPos, face);
    for (let i = 0; i < n; i++) {
      const dx = baseDirs[i * 3], dy = baseDirs[i * 3 + 1], dz = baseDirs[i * 3 + 2];
      if (dz >= 0) continue; // hanya muka depan
      const fw = Math.pow(-dz, 1.2);
      // (a) alur mulut TETAP diratakan 90% (jangan sampai senyum jadi retakan)
      const upperLip = Math.exp(-Math.pow(dx / 0.16, 2) - Math.pow((dy + 0.39) / 0.05, 2));
      const mouthDip = Math.exp(-Math.pow(dx / 0.17, 2) - Math.pow((dy + 0.46) / 0.05, 2));
      const lowerLip = Math.exp(-Math.pow(dx / 0.14, 2) - Math.pow((dy + 0.54) / 0.05, 2));
      outPos[i * 3 + 2] += (upperLip * 0.0052 + lowerLip * 0.0050) * 0.90 * fw;
      outPos[i * 3 + 2] -= mouthDip * 0.0038 * 0.90 * fw;
      // (b) pipi ditarik masuk (gaussian pipi; mata/mulut nyaris tidak kena)
      if (Math.abs(dx) > 0.10) {
        const cg = Math.exp(-Math.pow((dy + 0.17) / 0.16, 2));
        outPos[i * 3] *= 1 - pullIn * cg;
      }
    }
    for (let i = 0; i < n; i++) pos.setXYZ(i, outPos[i * 3], outPos[i * 3 + 1], outPos[i * 3 + 2]);
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    kira.updateMatrixWorld(true);
    const boxAfter = new THREE.Box3().setFromObject(headMesh);
    const wAfter = { cheek: widthAt(-0.0215), jaw: widthAt(-0.046), chin: widthAt(-0.098) };
    logs.push('headBox x ' + (boxBefore.max.x - boxBefore.min.x).toFixed(4) + '->' + (boxAfter.max.x - boxAfter.min.x).toFixed(4) +
      ' y ' + (boxBefore.max.y - boxBefore.min.y).toFixed(4) + '->' + (boxAfter.max.y - boxAfter.min.y).toFixed(4));
    logs.push('cheek ' + wBefore.cheek.toFixed(4) + '->' + wAfter.cheek.toFixed(4) +
      ' jaw ' + wBefore.jaw.toFixed(4) + '->' + wAfter.jaw.toFixed(4) +
      ' chin ' + wBefore.chin.toFixed(4) + '->' + wAfter.chin.toFixed(4));
    // --- mata: pivot ke tengah soket baru (ANALITIK — scan "z paling dalam"
    // SALAH: kelengkungan kepala bikin z naik ke arah sisi, jadi scan malah
    // nemu tepi kepala (x ~0,09) dan mata jadi kelebaran. Pusat soket dari
    // konstruksi sculpt: dx=+-0,38 -> x = 0,38*0,116*faceWidth
    // *(1+cheekBand(mata)*0,048*cheekVol)*(1-pullIn(mata))
    // = 0,0419*(1+0,677*0,048*cheekVol)*(1-pullIn*0,263) — untuk V-shape
    // (cheekVol 0,35, pullIn 0,10) = 0,0412; untuk pipi tembem dikit
    // (cheekVol 0,55, pullIn 0,06) = 0,0420.
    // Validasi: rumus yang sama untuk oval (cheekVol 1,00, tanpa pull-in)
    // memberi 0,0432, sama dengan pusat soket terukur probe (~0,0433). ---
    const eyeX = 0.0419 * (1 + 0.677 * 0.048 * cheekVolume) * (1 - pullIn * 0.263);
    let pivotsFixed = 0;
    const eyePivots = new Set();
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 825 && o.parent) eyePivots.add(o.parent);
    });
    eyePivots.forEach((p) => {
      const side = Math.sign(p.position.x) || 1;
      p.position.x = side * eyeX;
      pivotsFixed++;
    });
    logs.push('eye pivots recentered=' + pivotsFixed + ' x=' + eyeX.toFixed(4));
    // --- telinga: tempel ke permukaan baru (diukur: |x| max di tinggi telinga) ---
    let earsFixed = 0;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const hex = m && m.color ? m.color.getHex() : -1;
      if (o.geometry.attributes.position.count !== 255 || hex !== 0xffebe0) return;
      const side = Math.sign(o.position.x) || 1;
      const ey = o.position.y - 0.174; // geometry-local y telinga
      let surfX = 0;
      for (let i = 0; i < n; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        if (Math.sign(x) !== side || Math.abs(y - ey) > 0.005 || Math.abs(z) > 0.05) continue;
        surfX = Math.max(surfX, Math.abs(x));
      }
      if (surfX > 0) { o.position.x = side * (surfX - 0.002); earsFixed++; }
    });
    logs.push('ears reseated=' + earsFixed);
    // --- senyum: seat ulang ke permukaan baru (diukur seperti fixKiraMouth) ---
    if (smileMesh) {
      const mouthGroup = smileMesh.parent;
      kira.updateMatrixWorld(true);
      const mgp = new THREE.Vector3();
      mouthGroup.getWorldPosition(mgp);
      const v = new THREE.Vector3();
      let surfZ = -1e9;
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(pos, i);
        headMesh.localToWorld(v);
        if (Math.abs(v.y - mgp.y) < 0.004 && Math.abs(v.x - mgp.x) < 0.010 && v.z > surfZ) surfZ = v.z;
      }
      if (surfZ > -1e8) {
        smileMesh.position.z = mgp.z - (surfZ + 0.001);
        logs.push('smile reseated surfZ=' + surfZ.toFixed(4));
      } else logs.push('smile surface NOT MEASURED');
    }
    // --- blush: seat ulang ke permukaan terdekat kalau ada ---
    let blushFixed = 0;
    kira.traverse((o) => {
      if (!o.isGroup || o.children.length < 3) return;
      const hasGlow = o.children.some((c) => c.isMesh && c.geometry && c.geometry.type === 'CircleGeometry');
      if (!hasGlow) return;
      kira.updateMatrixWorld(true);
      const bp = new THREE.Vector3();
      o.getWorldPosition(bp);
      const v = new THREE.Vector3();
      let best = null, bestD = 1e9;
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(pos, i);
        headMesh.localToWorld(v);
        const d = v.distanceToSquared(bp);
        if (d < bestD) { bestD = d; best = v.clone(); }
      }
      if (best) {
        const center = new THREE.Vector3();
        new THREE.Box3().setFromObject(headMesh).getCenter(center);
        const dir = best.clone().sub(center).normalize();
        const target = best.clone().add(dir.multiplyScalar(0.001));
        o.position.copy(o.parent.worldToLocal(target));
        blushFixed++;
      }
    });
    logs.push('blush reseated=' + blushFixed);
    // --- side-lock: samakan juluran kiri-kanan (bingkai pipi, seperti probe sim) ---
    let strandGroup = null;
    headGroup.traverse((g) => {
      if (g.isGroup && g !== headGroup && !strandGroup) {
        let has = false;
        g.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count === 133) has = true; });
        if (has) strandGroup = g;
      }
    });
    if (strandGroup) {
      const tipOf = (o) => {
        const p = o.geometry.attributes.position;
        let cx = 0, cy = 0, cz = 0;
        for (let j = 0; j < 7; j++) { const i = 18 * 7 + j; cx += p.getX(i); cy += p.getY(i); cz += p.getZ(i); }
        return o.localToWorld(new THREE.Vector3(cx / 7, cy / 7, cz / 7));
      };
      const L = [], R = [];
      strandGroup.traverse((o) => {
        if (!o.isMesh || o.geometry.attributes.position.count !== 133) return;
        const t = tipOf(o);
        if (Math.abs(t.x) > 0.10 && t.z > -0.09 && t.z < 0.02) (t.x < 0 ? L : R).push({ mesh: o, tip: t });
      });
      const ext = (arr) => arr.length ? Math.max(...arr.map((a) => Math.abs(a.tip.x))) : 0;
      const eL = ext(L), eR = ext(R);
      if (eL > 0 && eR > 0 && Math.abs(eL - eR) > 0.001) {
        const dLocal = (Math.max(eL, eR) - Math.min(eL, eR)) / 0.90;
        const wider = eL > eR ? L : R;
        // TANDA: x dunia terbalik vs x lokal (root diputar PI), geser ke tengah = += sign(tip.x)
        wider.forEach((a) => { a.mesh.position.x += Math.sign(a.tip.x) * dLocal; });
        logs.push('side-lock balanced L=' + eL.toFixed(4) + ' R=' + eR.toFixed(4) + ' shift=' + dLocal.toFixed(4) + ' n=' + wider.length);
      } else logs.push('side-lock already balanced L=' + eL.toFixed(4) + ' R=' + eR.toFixed(4));
    } else logs.push('strandGroup NOT FOUND (side-lock)');
    console.log('[' + tag + '] ' + logs.join(' | '));
  }

  function fixKiraHairSeparateThick(kira) {
    const logs = [];
    const THREE = window.THREE;
    const h1 = (k) => Math.abs(Math.sin(k * 12.9898) * 43758.5453 % 1);
    let headMesh = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 10086) headMesh = o;
    });
    if (!headMesh) { console.log('[kira-baru-hair16] head NOT FOUND'); return; }
    const headGroup = headMesh.parent;
    let strandGroup = null;
    headGroup.traverse((g) => {
      if (g.isGroup && g !== headGroup && !strandGroup) {
        let has = false;
        g.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count === 133) has = true; });
        if (has) strandGroup = g;
      }
    });
    if (!strandGroup) { console.log('[kira-baru-hair16] strandGroup NOT FOUND'); return; }
    const strands = [];
    strandGroup.traverse((o) => {
      if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count === 133) strands.push(o);
    });
    const HC = new THREE.Vector3(0, 0.174, 0);
    const classify = (s) => {
      const pos = s.geometry.attributes.position;
      const perRing = 7;
      let cx = 0, cy = 0, cz = 0;
      for (let j = 0; j < perRing; j++) {
        const idx = 18 * perRing + j;
        cx += pos.getX(idx); cy += pos.getY(idx); cz += pos.getZ(idx);
      }
      const tip = new THREE.Vector3(cx / perRing, cy / perRing, cz / perRing).add(s.position);
      if (tip.z < -0.09 && tip.y > 0.18) return 'bang';
      if (Math.abs(tip.x) > 0.10 && tip.z > -0.09 && tip.z < 0.02) return 'side';
      if (tip.z > 0.0) return 'bob';
      return 'other';
    };
    // (e1) PONI DIPISAH: selang-seling kedalaman per helai + jitter lateral/
    // panjang (ring 13..18, ramp ke ujung). Bukan zigzag: tepi bawah tetap
    // lengkung halus karena stagger y kecil (+-0,0015) dan acak halus.
    let bangs = 0, sides = 0, bobs = 0;
    strands.forEach((s, si) => {
      const kind = classify(s);
      if (kind === 'bang') bangs++;
      else if (kind === 'side') sides++;
      else if (kind === 'bob') bobs++;
      if (kind !== 'bang') return;
      const pos = s.geometry.attributes.position;
      const perRing = 7, nRings = 19;
      const parity = (si % 2 === 0) ? -1 : 1;
      for (let i = 13; i < nRings; i++) {
        const k = (i - 13) / 5;
        const ox = (h1(si * 13 + 7) - 0.5) * 2 * 0.0025 * k;
        const oz = parity * 0.004 * k + (h1(si * 17 + 3) - 0.5) * 2 * 0.001 * k;
        const oy = (h1(si * 11 + 5) - 0.5) * 2 * 0.0015 * k;
        for (let j = 0; j < perRing; j++) {
          const idx = i * perRing + j;
          pos.setXYZ(idx, pos.getX(idx) + ox, pos.getY(idx) + oy, pos.getZ(idx) + oz);
        }
      }
      pos.needsUpdate = true;
      s.geometry.computeVertexNormals();
      s.geometry.computeBoundingBox();
      s.geometry.computeBoundingSphere();
    });
    logs.push('separated bangs=' + bangs + ' sides=' + sides + ' bobs=' + bobs);
    // (e2) TEBELIN PAKAI HELAI (semua): klon ~90 helai, tube TIDAK digemukin.
    // Klon berbagi geometri dengan sumber (sudah dipisah di atas) + material
    // kontras (+2 indeks palet) supaya lapisan terbaca, bukan menyatu.
    const mats = [];
    strands.forEach((s) => { if (s.material && !mats.includes(s.material)) mats.push(s.material); });
    const byKind = { bang: [], side: [], bob: [] };
    strands.forEach((s) => { const k = classify(s); if (byKind[k]) byKind[k].push(s); });
    let clones = 0;
    const cloneStrand = (src, dx, dy, dz, rz, sc) => {
      const c = src.clone();
      c.position.x += dx;
      c.position.y += dy;
      c.position.z += dz;
      c.rotation.z += rz;
      c.scale.multiplyScalar(sc);
      const mi = mats.indexOf(src.material);
      if (mi >= 0 && mats.length > 1) c.material = mats[(mi + 2) % mats.length];
      c.castShadow = false;
      c.receiveShadow = false;
      strandGroup.add(c);
      clones++;
    };
    byKind.bang.forEach((s, i) => {
      if (i % 2 !== 0) return; // ~setengah poni -> lapis belakang
      cloneStrand(s, (h1(i * 3 + 1) - 0.5) * 0.004, 0.002, 0.007, (h1(i * 5 + 2) - 0.5) * 0.04, 0.98 + h1(i * 7 + 3) * 0.04);
    });
    byKind.side.forEach((s, i) => {
      if (h1(i * 3 + 9) < 0.4) return; // ~60% side lock
      const dir = Math.sign(s.position.x) || 1;
      cloneStrand(s, dir * 0.004, -0.001, 0.004, (h1(i * 5 + 4) - 0.5) * 0.04, 0.98 + h1(i * 7 + 5) * 0.04);
    });
    byKind.bob.forEach((s, i) => {
      if (i % 5 !== 0) return; // ~1 dari 5 bob
      cloneStrand(s, (h1(i * 3 + 11) - 0.5) * 0.004, -0.001, 0.005, (h1(i * 5 + 6) - 0.5) * 0.04, 0.98 + h1(i * 7 + 7) * 0.04);
    });
    kira.updateMatrixWorld(true);
    let total = 0;
    strandGroup.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count === 133) total++; });
    logs.push('clones added=' + clones + ' strands total ' + strands.length + '->' + total + ' mats=' + mats.length);
    // (e3) SIDE-LOCK DISEIMBANGIN LAGI (setelah klon: klon side mendorong
    // juluran keluar lagi, jadi balance 16d harus diulang di set akhir).
    kira.updateMatrixWorld(true);
    const tipOfW = (o) => {
      const p = o.geometry.attributes.position;
      let cx = 0, cy = 0, cz = 0;
      for (let j = 0; j < 7; j++) { const i = 18 * 7 + j; cx += p.getX(i); cy += p.getY(i); cz += p.getZ(i); }
      return o.localToWorld(new THREE.Vector3(cx / 7, cy / 7, cz / 7));
    };
    const sL = [], sR = [];
    strandGroup.traverse((o) => {
      if (!o.isMesh || o.geometry.attributes.position.count !== 133) return;
      const t = tipOfW(o);
      if (Math.abs(t.x) > 0.10 && t.z > -0.09 && t.z < 0.02) (t.x < 0 ? sL : sR).push({ mesh: o, tip: t });
    });
    const sExt = (arr) => arr.length ? Math.max(...arr.map((a) => Math.abs(a.tip.x))) : 0;
    const sEL = sExt(sL), sER = sExt(sR);
    if (sEL > 0 && sER > 0 && Math.abs(sEL - sER) > 0.001) {
      const dLocal = (Math.max(sEL, sER) - Math.min(sEL, sER)) / 0.90;
      const wider = sEL > sER ? sL : sR;
      // TANDA: x dunia terbalik vs x lokal (root diputar PI), geser ke tengah = += sign(tip.x)
      wider.forEach((a) => { a.mesh.position.x += Math.sign(a.tip.x) * dLocal; });
      logs.push('side-lock rebalanced L=' + sEL.toFixed(4) + ' R=' + sER.toFixed(4) + ' shift=' + dLocal.toFixed(4) + ' n=' + wider.length);
    } else logs.push('side-lock balanced L=' + sEL.toFixed(4) + ' R=' + sER.toFixed(4));
    console.log('[kira-baru-hair16] ' + logs.join(' | '));
  }

  function fixKiraNeckShort17(kira) {
    const logs = [];
    let headMesh = null, torsoMesh = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      if (n === 10086) headMesh = o;
      const b = new THREE.Box3().setFromObject(o);
      if (n === 625 && o.geometry.type === 'CylinderGeometry' && b.min.y > 0.84 && b.max.y < 1.27) torsoMesh = o;
    });
    if (!headMesh) { console.log('[kira-baru-neck17] head NOT FOUND'); return; }
    const headGroup = headMesh.parent;
    // kepala turun 0,016 dunia (leher kelihatan lebih pendek; tinggi total
    // 1,618 -> ~1,602 — dilaporkan jujur di probe)
    headGroup.position.y -= 0.016;
    kira.updateMatrixWorld(true);
    const torsoTop = torsoMesh ? new THREE.Box3().setFromObject(torsoMesh).max.y : 1.2543;
    const headBot = new THREE.Box3().setFromObject(headMesh).min.y;
    let neck = null;
    headGroup.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'CylinderGeometry' && p.radiusTop === 0.041 && p.height === 0.105) neck = o;
    });
    if (!neck) { console.log('[kira-baru-neck17] neck NOT FOUND'); return; }
    const oldBox = new THREE.Box3().setFromObject(neck);
    const hgPos = new THREE.Vector3();
    headGroup.getWorldPosition(hgPos);
    // panjang baru = 0,105 * 0,90 (slim S16) * 0,69 (scale.y 1,05 -> 0,69)
    const newLen = 0.105 * 0.90 * 0.69;
    const botTarget = torsoTop - 0.008;
    const ctrTarget = botTarget + newLen / 2;
    neck.scale.set(0.85, 0.69, 0.85);
    neck.position.y = (ctrTarget - hgPos.y) / 0.90;
    kira.updateMatrixWorld(true);
    const nb = new THREE.Box3().setFromObject(neck);
    logs.push('headGroup -0.016 headBot ' + headBot.toFixed(4) +
      ' neck len ' + (oldBox.max.y - oldBox.min.y).toFixed(4) + '->' + (nb.max.y - nb.min.y).toFixed(4) +
      ' bot ' + nb.min.y.toFixed(4) + ' (torsoTop ' + torsoTop.toFixed(4) + ')' +
      ' top ' + nb.max.y.toFixed(4) + ' (headBot ' + headBot.toFixed(4) + ')');
    console.log('[kira-baru-neck17] ' + logs.join(' | '));
  }

  function fixKiraCollarSmall17(kira) {
    const logs = [];
    const findTorus = (rad, tube) => {
      let found = null;
      kira.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        const p = o.geometry.parameters || {};
        if (o.geometry.type === 'TorusGeometry' && p.radius === rad && p.tube === tube) found = o;
      });
      return found;
    };
    const collar = findTorus(0.116, 0.034);
    const innerCollar = findTorus(0.092, 0.020);
    const teeRim = findTorus(0.076, 0.008);
    if (collar) {
      const before = new THREE.Box3().setFromObject(collar);
      collar.geometry = new THREE.TorusGeometry(0.074, 0.022, 12, 40);
      // PENTING: geometri torus asli di-rotateX(PI/2) di kode user supaya
      // ring-nya datar (bidang XZ, mengelilingi leher); tanpa ini ring tegak
      // vertikal (bidang XY) — bug yang ketemu di probe pertama SECTION 17.
      collar.geometry.rotateX(Math.PI / 2);
      collar.scale.set(1, 1, 1);
      collar.geometry.computeBoundingBox();
      collar.geometry.computeBoundingSphere();
      kira.updateMatrixWorld(true);
      const after = new THREE.Box3().setFromObject(collar);
      logs.push('collar outerX ' + (before.max.x - before.min.x).toFixed(4) + '->' + (after.max.x - after.min.x).toFixed(4) +
        ' innerHoleR 0.0738->0.0520 (leher 0.0381, celah ~0.009)' +
        ' yTop ' + before.max.y.toFixed(4) + '->' + after.max.y.toFixed(4) +
        ' yBot ' + before.min.y.toFixed(4) + '->' + after.min.y.toFixed(4));
    } else logs.push('collar NOT FOUND');
    if (innerCollar) {
      const before = new THREE.Box3().setFromObject(innerCollar);
      innerCollar.geometry = new THREE.TorusGeometry(0.070, 0.016, 12, 40);
      innerCollar.geometry.rotateX(Math.PI / 2); // sama: ring datar (lihat atas)
      innerCollar.scale.set(1, 1, 1);
      innerCollar.geometry.computeBoundingBox();
      innerCollar.geometry.computeBoundingSphere();
      kira.updateMatrixWorld(true);
      const after = new THREE.Box3().setFromObject(innerCollar);
      logs.push('innerCollar outerX ' + (before.max.x - before.min.x).toFixed(4) + '->' + (after.max.x - after.min.x).toFixed(4) +
        ' innerHoleR 0.0648->0.0540');
    } else logs.push('innerCollar NOT FOUND');
    if (teeRim) {
      const before = new THREE.Box3().setFromObject(teeRim);
      teeRim.scale.x *= 0.88; teeRim.scale.z *= 0.88;
      kira.updateMatrixWorld(true);
      const after = new THREE.Box3().setFromObject(teeRim);
      logs.push('teeRim outerX ' + (before.max.x - before.min.x).toFixed(4) + '->' + (after.max.x - after.min.x).toFixed(4));
    } else logs.push('teeRim NOT FOUND');
    let backHood = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'SphereGeometry' && p.radius === 0.162) backHood = o;
    });
    if (backHood) { backHood.scale.x *= 0.92; backHood.scale.z *= 0.92; logs.push('backHood *0.92'); }
    else logs.push('backHood NOT FOUND');
    console.log('[kira-baru-collar17] ' + logs.join(' | '));
  }

  function fixKiraThighJoin17(kira) {
    const logs = [];
    const HEM_Y = 0.7125;
    const sstep = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
    // flare radius paha (world y): 1,0 di bawah 0,58 -> 1,16 di hem (step
    // 0,010 -> ~0,002) -> 1,05 di ujung atas (tetap di dalam denim)
    const flareAt = (wy) => {
      if (wy <= 0.58) return 1.0;
      if (wy <= HEM_Y) return 1.0 + 0.16 * sstep((wy - 0.58) / (HEM_Y - 0.58));
      if (wy <= 0.7873) return 1.16 - 0.11 * sstep((wy - HEM_Y) / (0.7873 - HEM_Y));
      return 1.05;
    };
    let thighs = 0, hems = 0;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const p = o.geometry.parameters || {};
      // --- paha kulit: cylinder radiusTop 0,064 / height 0,245 ---
      if (o.geometry.type === 'CylinderGeometry' && p.radiusTop === 0.064 && p.height === 0.245) {
        const g = o.geometry;
        const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
        const idx = g.index;
        const RC = 21; // radialSegments+1 kolom (layout torso standar: baris
        // 0 = atas idx 0..20, baris 1 = bawah idx 21..41 — terverifikasi dari
        // pola index (0,21,1 / 21,22,1 ...))
        const NR = 9; // ring baru (8 segmen) menggantikan 2 ring lama
        const v = new THREE.Vector3();
        const ringTop = [], ringBot = [];
        for (let j = 0; j < RC; j++) {
          ringTop.push({ p: [pos.getX(j), pos.getY(j), pos.getZ(j)],
            n: [nor.getX(j), nor.getY(j), nor.getZ(j)],
            u: [uv.getX(j), uv.getY(j)] });
          ringBot.push({ p: [pos.getX(RC + j), pos.getY(RC + j), pos.getZ(RC + j)],
            n: [nor.getX(RC + j), nor.getY(RC + j), nor.getZ(RC + j)],
            u: [uv.getX(RC + j), uv.getY(RC + j)] });
        }
        const sideP = [], sideN = [], sideU = [];
        for (let r = 0; r < NR; r++) {
          const t = r / (NR - 1); // 0 = atas, 1 = bawah
          for (let j = 0; j < RC; j++) {
            const a = ringTop[j], b = ringBot[j];
            const lx = a.p[0] + (b.p[0] - a.p[0]) * t;
            const ly = a.p[1] + (b.p[1] - a.p[1]) * t;
            const lz = a.p[2] + (b.p[2] - a.p[2]) * t;
            v.set(lx, ly, lz);
            o.localToWorld(v);
            const f = flareAt(v.y);
            sideP.push(lx * f, ly, lz * f);
            const nx = a.n[0] + (b.n[0] - a.n[0]) * t;
            const ny = a.n[1] + (b.n[1] - a.n[1]) * t;
            const nz = a.n[2] + (b.n[2] - a.n[2]) * t;
            const nl = Math.hypot(nx, ny, nz) || 1;
            sideN.push(nx / nl, ny / nl, nz / nl);
            sideU.push(a.u[0] + (b.u[0] - a.u[0]) * t, a.u[1] + (b.u[1] - a.u[1]) * t);
          }
        }
        // cap verts lama (idx 42..akhir) dipertahankan apa adanya
        const capStart = 42;
        const capCount = pos.count - capStart;
        const capP = [], capN = [], capU = [];
        for (let i = 0; i < capCount; i++) {
          capP.push(pos.getX(capStart + i), pos.getY(capStart + i), pos.getZ(capStart + i));
          capN.push(nor.getX(capStart + i), nor.getY(capStart + i), nor.getZ(capStart + i));
          capU.push(uv.getX(capStart + i), uv.getY(capStart + i));
        }
        // index baru: sisi 8 band x 20 quad x 2 tri; cap di-remap
        const newIdx = [];
        for (let r = 0; r < NR - 1; r++) {
          for (let j = 0; j < RC - 1; j++) {
            const a = r * RC + j, b = a + 1, c = a + RC, d = c + 1;
            newIdx.push(a, c, b, b, c, d);
          }
        }
        const sideVerts = NR * RC;
        for (let i = 120; i < idx.count; i++) {
          newIdx.push(sideVerts + (idx.array[i] - capStart));
        }
        const ng = new THREE.BufferGeometry();
        ng.setAttribute('position', new THREE.Float32BufferAttribute(sideP.concat(capP), 3));
        ng.setAttribute('normal', new THREE.Float32BufferAttribute(sideN.concat(capN), 3));
        ng.setAttribute('uv', new THREE.Float32BufferAttribute(sideU.concat(capU), 2));
        ng.setIndex(newIdx);
        ng.addGroup(0, (NR - 1) * (RC - 1) * 6, 0);
        ng.addGroup((NR - 1) * (RC - 1) * 6, 60, 1);
        ng.addGroup((NR - 1) * (RC - 1) * 6 + 60, 60, 2);
        ng.computeBoundingBox(); ng.computeBoundingSphere();
        ng.userData.thigh17 = true;
        o.geometry = ng;
        o.userData.thigh17 = true;
        thighs++;
      }
      // --- hem torus celana: pipihkan ridge (scale.y 0,7) ---
      if (o.geometry.type === 'TorusGeometry') {
        const pp = o.geometry.parameters || {};
        if (pp.radius === 0.076 && pp.tube === 0.0075) { o.scale.y *= 0.7; hems++; }
      }
    });
    logs.push('thighs subdivided+flared=' + thighs + ' hemTorus flattened=' + hems);
    console.log('[kira-baru-thigh17] ' + logs.join(' | '));
  }

  function fixKiraBangsWispy17(kira) {
    const logs = [];
    const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    let strandGroup = null;
    kira.traverse((o) => {
      if (o.isGroup && o.children.length > 100 && o.children.every((c) => c.isMesh)) strandGroup = o;
    });
    if (!strandGroup) { console.log('[kira-baru-bangs17] strandGroup NOT FOUND'); return; }
    const strands = strandGroup.children.filter((c) => c.isMesh && c.geometry.attributes.position.count === 133);
    // ujung helai = rata-rata ring 18 + s.position (mesh punya offset posisi;
    // tanpa +s.position klasifikasinya kosong — bug yang ketemu di probe
    // pertama SECTION 17: bangs=0). Sama seperti classify() SECTION 16.
    const tipLocal = (s) => {
      const pos = s.geometry.attributes.position;
      let cx = 0, cy = 0, cz = 0;
      for (let j = 0; j < 7; j++) {
        const i = 18 * 7 + j;
        cx += pos.getX(i); cy += pos.getY(i); cz += pos.getZ(i);
      }
      return new THREE.Vector3(cx / 7, cy / 7, cz / 7).add(s.position);
    };
    let bangs = 0, tipYMinB = Infinity, tipYMaxB = -Infinity, tipYMinA = Infinity, tipYMaxA = -Infinity;
    strands.forEach((s, si) => {
      const tip = tipLocal(s); // headGroup space (geometri + s.position)
      // klasifikasi poni: ujung di depan muka (z lokal < -0,09, depan = -Z)
      if (!(tip.z < -0.09 && tip.y > 0.15)) return;
      bangs++;
      const pos = s.geometry.attributes.position;
      // ujung geometri mentah (untuk localToWorld — tanpa s.position, supaya
      // tidak dihitung dua kali) dan arah helai
      const tipGeoAvg = () => {
        let cx = 0, cy = 0, cz = 0;
        for (let j = 0; j < 7; j++) {
          const i = 18 * 7 + j;
          cx += pos.getX(i); cy += pos.getY(i); cz += pos.getZ(i);
        }
        return new THREE.Vector3(cx / 7, cy / 7, cz / 7);
      };
      const w0 = s.localToWorld(tipGeoAvg());
      tipYMinB = Math.min(tipYMinB, w0.y); tipYMaxB = Math.max(tipYMaxB, w0.y);
      const root = new THREE.Vector3(pos.getX(0), pos.getY(0), pos.getZ(0));
      const dir = tipGeoAvg().sub(root).normalize();
      // variasi panjang ASIMETRIS: pendekin lebih banyak (s.d. 0,010) daripada
      // panjangin (s.d. 0,003) — ujung tidak boleh turun melewati alis
      const lv = hash(si * 7 + 1) * 2 - 1; // [-1,1]
      const dLen = lv < 0 ? lv * 0.010 : lv * 0.003;
      // kipas lateral: helai luar mengipas lebih jauh ke samping
      const spread = THREE.MathUtils.clamp(tip.x / 0.13, -1, 1);
      const fan = Math.sign(tip.x || 1) * (0.0015 + 0.0035 * Math.abs(spread));
      const jz = (hash(si * 7 + 3) * 2 - 1) * 0.002;
      const jx = (hash(si * 7 + 5) * 2 - 1) * 0.001;
      for (let r = 13; r <= 18; r++) {
        const k = (r - 13) / 5;
        for (let j = 0; j < 7; j++) {
          const vi = r * 7 + j;
          pos.setX(vi, pos.getX(vi) + (dir.x * dLen + fan * k * k + jx * k));
          pos.setY(vi, pos.getY(vi) + dir.y * dLen);
          pos.setZ(vi, pos.getZ(vi) + (dir.z * dLen + jz * k));
        }
      }
      pos.needsUpdate = true;
      s.geometry.computeVertexNormals();
      s.geometry.computeBoundingBox();
      s.geometry.computeBoundingSphere();
      const w1 = s.localToWorld(tipGeoAvg());
      tipYMinA = Math.min(tipYMinA, w1.y); tipYMaxA = Math.max(tipYMaxA, w1.y);
    });
    logs.push('bangs=' + bangs + ' tipY world ' + tipYMinB.toFixed(4) + '..' + tipYMaxB.toFixed(4) +
      ' -> ' + tipYMinA.toFixed(4) + '..' + tipYMaxA.toFixed(4));
    console.log('[kira-baru-bangs17] ' + logs.join(' | '));
  }

  function fixKiraCheeksSym18(kira) {
    const logs = [];
    let headMesh = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 10086) headMesh = o;
    });
    if (!headMesh) { console.log('[kira-baru-cheek18] head NOT FOUND'); return; }
    const headGroup = headMesh.parent;
    const pos = headMesh.geometry.attributes.position;
    headMesh.geometry.computeBoundingBox();
    const gb = headMesh.geometry.boundingBox;
    const yMin = gb.min.y, yMax = gb.max.y, h = yMax - yMin;
    const yC = yMin + 0.42 * h, yW = 0.13 * h, xC = 0.085, xW = 0.022;
    // (1) ISI PIPI di zona merah (sisi wajah dekat pipi): dorong keluar
    //     halus di pita pipi, simetris (fungsi |x|), dagu tidak disentuh.
    let filled = 0, maxPush = 0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const ax = Math.abs(x);
      if (ax < 0.05 || ax > 0.115) continue;
      const f = 0.004 * Math.exp(-Math.pow((y - yC) / yW, 2)) * Math.exp(-Math.pow((ax - xC) / xW, 2));
      if (f > 0.0002) { pos.setX(i, x + Math.sign(x) * f); filled++; if (f > maxPush) maxPush = f; }
    }
    // (2) SIMETRIS: rata-rata cermin tiap pasangan vertex (kunci y,z).
    //     Vertex tanpa pasangan di garis tengah dipaksa x=0.
    const key = (y, z) => Math.round(y / 0.0015) + ',' + Math.round(z / 0.0015);
    const left = new Map();
    for (let i = 0; i < pos.count; i++) {
      if (pos.getX(i) < -0.002) left.set(key(pos.getY(i), pos.getZ(i)), i);
    }
    let paired = 0, maxAsym = 0, unpaired = 0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      if (x > 0.002) {
        const k = key(pos.getY(i), pos.getZ(i));
        const j = left.get(k);
        if (j === undefined) { unpaired++; continue; }
        left.delete(k);
        const ax = (x + Math.abs(pos.getX(j))) / 2;
        const ay = (pos.getY(i) + pos.getY(j)) / 2;
        const az = (pos.getZ(i) + pos.getZ(j)) / 2;
        maxAsym = Math.max(maxAsym, Math.abs(x - Math.abs(pos.getX(j))));
        pos.setXYZ(i, ax, ay, az);
        pos.setXYZ(j, -ax, ay, az);
        paired++;
      } else if (Math.abs(x) <= 0.002) pos.setX(i, 0);
    }
    pos.needsUpdate = true;
    headMesh.geometry.computeVertexNormals();
    headMesh.geometry.computeBoundingBox();
    headMesh.geometry.computeBoundingSphere();
    logs.push('cheekFill verts=' + filled + ' maxPush=' + maxPush.toFixed(4) +
      ' symPairs=' + paired + ' maxAsymBefore=' + maxAsym.toFixed(4) + ' unpaired=' + unpaired);
    // (3) TELINGA: cerminkan kanan dari kiri (posisi + rotasi).
    const ears = [];
    headGroup.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'SphereGeometry' && p.radius === 0.020) ears.push(o);
    });
    if (ears.length === 2) {
      const eL = ears.find((e) => e.position.x < 0), eR = ears.find((e) => e.position.x > 0);
      if (eL && eR) {
        const mx = (-eL.position.x + eR.position.x) / 2;
        const my = (eL.position.y + eR.position.y) / 2;
        const mz = (eL.position.z + eR.position.z) / 2;
        eL.position.set(-mx, my, mz); eR.position.set(mx, my, mz);
        const rz = (Math.abs(eL.rotation.z) + Math.abs(eR.rotation.z)) / 2;
        const ry = (Math.abs(eL.rotation.y) + Math.abs(eR.rotation.y)) / 2;
        eL.rotation.z = rz; eR.rotation.z = -rz;
        eL.rotation.y = -ry; eR.rotation.y = ry;
        logs.push('ears mirrored x=±' + mx.toFixed(4));
      }
    } else logs.push('ears=' + ears.length + ' (expected 2)');
    console.log('[kira-baru-cheek18] ' + logs.join(' | '));
  }

  function fixKiraHairMore18(kira) {
    const logs = [];
    const h1 = (k) => Math.abs(Math.sin(k * 12.9898) * 43758.5453 % 1);
    let headMesh = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 10086) headMesh = o;
    });
    if (!headMesh) { console.log('[kira-baru-hair18] head NOT FOUND'); return; }
    const headGroup = headMesh.parent;
    let strandGroup = null;
    headGroup.traverse((g) => {
      if (g.isGroup && g !== headGroup && !strandGroup) {
        let has = false;
        g.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count === 133) has = true; });
        if (has) strandGroup = g;
      }
    });
    if (!strandGroup) { console.log('[kira-baru-hair18] strandGroup NOT FOUND'); return; }
    const strands = [];
    strandGroup.traverse((o) => {
      if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count === 133) strands.push(o);
    });
    const tipLocal = (s) => {
      const pos = s.geometry.attributes.position;
      let cx = 0, cy = 0, cz = 0;
      for (let j = 0; j < 7; j++) { const idx = 18 * 7 + j; cx += pos.getX(idx); cy += pos.getY(idx); cz += pos.getZ(idx); }
      return new THREE.Vector3(cx / 7, cy / 7, cz / 7).add(s.position);
    };
    const classify = (s) => {
      const tip = tipLocal(s);
      if (tip.z < -0.09 && tip.y > 0.18) return 'bang';
      if (Math.abs(tip.x) > 0.10 && tip.z > -0.09 && tip.z < 0.02) return 'side';
      if (tip.z > 0.0) return 'bob';
      return 'other';
    };
    const byKind = { bang: [], side: [], bob: [], other: [] };
    strands.forEach((s) => byKind[classify(s)].push(s));
    const mats = [];
    strands.forEach((s) => { if (s.material && !mats.includes(s.material)) mats.push(s.material); });
    let clones = 0;
    const cloneStrand = (src, dx, dy, dz, rz, sc) => {
      const c = src.clone();
      c.position.x += dx; c.position.y += dy; c.position.z += dz;
      c.rotation.z += rz; c.scale.multiplyScalar(sc);
      const mi = mats.indexOf(src.material);
      if (mi >= 0 && mats.length > 1) c.material = mats[(mi + 2) % mats.length];
      c.castShadow = false; c.receiveShadow = false;
      strandGroup.add(c); clones++;
    };
    // PONI: klon 2/3 (lapis depan + lapis belakang), ujung TIDAK turun
    // (skala <= 1,0 + dy naik) supaya tetap di atas alis.
    byKind.bang.forEach((s, i) => {
      if (i % 3 === 0) return;
      if (i % 3 === 1) cloneStrand(s, (h1(i * 3 + 31) - 0.5) * 0.004, 0.002, -0.002, (h1(i * 5 + 32) - 0.5) * 0.04, 0.97 + h1(i * 7 + 33) * 0.03);
      else cloneStrand(s, (h1(i * 3 + 41) - 0.5) * 0.004, 0.003, 0.007, (h1(i * 5 + 42) - 0.5) * 0.04, 0.97 + h1(i * 7 + 43) * 0.03);
    });
    // SISI BOB: klon ~50% sebagai lapis luar (geser keluar radial supaya
    // bob lebih penuh/bervolume dari depan + 3/4), bukan tube digemukkan.
    byKind.side.forEach((s, i) => {
      if (h1(i * 3 + 51) < 0.5) return;
      const dir = Math.sign(s.position.x) || 1;
      cloneStrand(s, dir * 0.005, -0.001, 0.004, (h1(i * 5 + 52) - 0.5) * 0.04, 0.98 + h1(i * 7 + 53) * 0.04);
    });
    // MAHKOTA + BOB BELAKANG: SENGAJA TIDAK DITAMBAH (koreksi user 05:37
    // "g makhkota" — cuma poni + sisi bob).
    kira.updateMatrixWorld(true);
    let total = 0, bangTipMin = Infinity;
    strandGroup.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || o.geometry.attributes.position.count !== 133) return;
      total++;
      if (classify(o) === 'bang') {
        // ujung dunia = geometri ring 18 -> localToWorld (BUKAN tipLocal +
        // localToWorld: tipLocal sudah mengandung s.position, jadi
        // transform-nya kehitung 2x — bug yang ketemu di probe S18).
        const p = o.geometry.attributes.position;
        let cx = 0, cy = 0, cz = 0;
        for (let j = 0; j < 7; j++) { const idx = 18 * 7 + j; cx += p.getX(idx); cy += p.getY(idx); cz += p.getZ(idx); }
        const tw = o.localToWorld(new THREE.Vector3(cx / 7, cy / 7, cz / 7));
        if (tw.y < bangTipMin) bangTipMin = tw.y;
      }
    });
    logs.push('before bang=' + byKind.bang.length + ' side=' + byKind.side.length + ' bob=' + byKind.bob.length +
      ' clones added=' + clones + ' strands total ' + strands.length + '->' + total +
      ' bangTipMinY=' + bangTipMin.toFixed(4) + ' (alis ~1,46, harus di atasnya)');
    // side-lock diseimbangin lagi (klon luar bisa geser juluran L/R).
    // tipOfW pakai ujung geometri saja (lihat catatan bug di atas).
    // Rentang z diukur di koordinat DUNIA (depan = +z): sisi = z -0,02..0,10.
    // (Rentang -0,09..0,02 di S16 itu rentang LOKAL — salah kalau dipakai
    // di koordinat dunia, jadi cuma ngukur helai belakang, bukan helai
    // depan yang membingkai muka. Bug ketemu di probe S18: L 0,1612 vs
    // R 0,1716 padahal rebalance S16/S18 bilang "balanced".)
    // Juluran diukur relatif ke garis tengah kepala (cxH), dan yang
    // digeser cuma helai yang menjulur LEBIH dari sisi satunya (masing-
    // masing sebesar kelebihannya), bukan seluruh sisi digeser rata.
    const tipOfW = (o) => {
      const p = o.geometry.attributes.position;
      let cx = 0, cy = 0, cz = 0;
      for (let j = 0; j < 7; j++) { const idx = 18 * 7 + j; cx += p.getX(idx); cy += p.getY(idx); cz += p.getZ(idx); }
      return o.localToWorld(new THREE.Vector3(cx / 7, cy / 7, cz / 7));
    };
    const hcW = new THREE.Vector3();
    headMesh.getWorldPosition(hcW);
    const cxH = hcW.x;
    const sL = [], sR = [];
    strandGroup.traverse((o) => {
      if (!o.isMesh || o.geometry.attributes.position.count !== 133) return;
      const t = tipOfW(o);
      if (Math.abs(t.x - cxH) > 0.10 && t.z > -0.02 && t.z < 0.10) (t.x < cxH ? sL : sR).push({ mesh: o, tip: t });
    });
    const sExt = (arr) => arr.length ? Math.max(...arr.map((a) => Math.abs(a.tip.x - cxH))) : 0;
    const sEL = sExt(sL), sER = sExt(sR);
    if (sEL > 0 && sER > 0 && Math.abs(sEL - sER) > 0.001) {
      const minExt = Math.min(sEL, sER);
      const wider = sEL > sER ? sL : sR;
      let shifted = 0, maxShift = 0;
      wider.forEach((a) => {
        const ext = Math.abs(a.tip.x - cxH);
        if (ext > minExt + 0.0005) {
          const dLocal = (ext - minExt) / 0.90;
          a.mesh.position.x += Math.sign(a.tip.x - cxH) * dLocal;
          shifted++; maxShift = Math.max(maxShift, dLocal);
        }
      });
      logs.push('side-lock rebalanced L=' + sEL.toFixed(4) + ' R=' + sER.toFixed(4) + ' shifted=' + shifted + ' maxShift=' + maxShift.toFixed(4));
    } else logs.push('side-lock balanced L=' + sEL.toFixed(4) + ' R=' + sER.toFixed(4));
    console.log('[kira-baru-hair18] ' + logs.join(' | '));
  }

  // 20b) SECTION 20b — BOB BELAKANG LEBIH FULL (user 2026-12-01 10:53 WIB
  //    "Kira juga" — rambut belakang Kira belum full, sama seperti Caca).
  //    Runtime-only. Pola klon SECTION 18: klon ~55% helai 'bob' (ujung
  //    z>0) dengan geser keluar (dx searah tip.x, dz +0,005 ke belakang,
  //    dy -0,001) + skala 0,97-1,0 + material selang-seling, jadi lapis
  //    luar yang mengisi celah antar helai bob. Mahkota TIDAK disentuh
  //    (SECTION 20 yang urus), poni + sisi TIDAK disentuh (SECTION 18
  //    sudah), muka/badan/celana/hood TIDAK diubah. File user TIDAK diubah.
  function fixKiraHairBack20(kira) {
    const logs = [];
    const h1 = (k) => Math.abs(Math.sin(k * 12.9898) * 43758.5453 % 1);
    let headMesh = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 10086) headMesh = o;
    });
    if (!headMesh) { console.log('[kira-baru-hairback20] head NOT FOUND'); return; }
    const headGroup = headMesh.parent;
    let strandGroup = null;
    headGroup.traverse((g) => {
      if (g.isGroup && g !== headGroup && !strandGroup) {
        let has = false;
        g.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count === 133) has = true; });
        if (has) strandGroup = g;
      }
    });
    if (!strandGroup) { console.log('[kira-baru-hairback20] strandGroup NOT FOUND'); return; }
    const strands = [];
    strandGroup.traverse((o) => {
      if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count === 133) strands.push(o);
    });
    const tipLocal = (s) => {
      const pos = s.geometry.attributes.position;
      let cx = 0, cy = 0, cz = 0;
      for (let j = 0; j < 7; j++) { const idx = 18 * 7 + j; cx += pos.getX(idx); cy += pos.getY(idx); cz += pos.getZ(idx); }
      return new THREE.Vector3(cx / 7, cy / 7, cz / 7).add(s.position);
    };
    const mats = [];
    strands.forEach((s) => { if (s.material && !mats.includes(s.material)) mats.push(s.material); });
    let clones = 0, bobN = 0;
    strands.forEach((s, i) => {
      const tip = tipLocal(s);
      if (!(tip.z > 0.0)) return; // cuma bob belakang
      bobN++;
      if (h1(i * 3 + 71) < 0.45) return; // ~55% diklon
      const c = s.clone();
      const dir = Math.sign(tip.x) || 1;
      c.position.x += dir * 0.004;
      c.position.y += -0.001;
      c.position.z += 0.005;
      c.rotation.z += (h1(i * 5 + 72) - 0.5) * 0.04;
      c.scale.multiplyScalar(0.97 + h1(i * 7 + 73) * 0.03);
      const mi = mats.indexOf(s.material);
      if (mi >= 0 && mats.length > 1) c.material = mats[(mi + 2) % mats.length];
      c.castShadow = false; c.receiveShadow = false;
      strandGroup.add(c); clones++;
    });
    kira.updateMatrixWorld(true);
    logs.push('bob=' + bobN + ' clones added=' + clones);
    console.log('[kira-baru-hairback20] ' + logs.join(' | '));
  }


  function fixKiraLegsShape18(kira) {
    const logs = [];
    // --- PAHA: skala tiap ring (9 ring S17) ke profil target + oval z ---
    // Profil (world y 0,683->0,438): paha atas penuh, meruncing halus
    // ke lutut — bukan tabung seragam lagi.
    const thighTarget = [0.053, 0.054, 0.053, 0.051, 0.049, 0.047, 0.045, 0.043, 0.042];
    let thighs = 0;
    kira.traverse((o) => {
      if (!o.isMesh || !o.userData.thigh17) return;
      const g = o.geometry, pos = g.attributes.position;
      const RC = 21, NR = 9;
      const pv = new THREE.Vector3();
      o.parent.getWorldPosition(pv);
      const ax = pv.x;
      const w = new THREE.Vector3();
      const ringR = [];
      for (let r = 0; r < NR; r++) {
        let rr = 0;
        for (let j = 0; j < RC; j++) {
          const i = r * RC + j;
          w.set(pos.getX(i), pos.getY(i), pos.getZ(i));
          o.localToWorld(w);
          rr += Math.hypot(w.x - ax, w.z);
        }
        ringR.push(rr / RC);
      }
      for (let r = 0; r < NR; r++) {
        const f = thighTarget[r] / ringR[r];
        // oval z NAIK BERTAHAP: ring atas (0-1, di bawah hem celana) z=1,00
        // supaya tidak menelan torus hem (r 0,0576) — kalau z 1,06 di sini,
        // torus setengah tenggelam di paha dan kebaca garis titik-titik
        // (cacat ketemu di render S18); ke bawah baru 1,06 penuh.
        const zOval = [1.00, 1.00, 1.03, 1.05, 1.06, 1.06, 1.06, 1.06, 1.06][r];
        for (let j = 0; j < RC; j++) {
          const i = r * RC + j;
          w.set(pos.getX(i), pos.getY(i), pos.getZ(i));
          o.localToWorld(w);
          const dx = (w.x - ax) * f, dz = w.z * f * zOval;
          w.set(ax + dx, w.y, dz);
          o.worldToLocal(w);
          pos.setXYZ(i, w.x, w.y, w.z);
        }
      }
      pos.needsUpdate = true;
      g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
      logs.push('thigh rings ' + ringR.map((v) => v.toFixed(4)).join('/') + ' -> ' + thighTarget.join('/'));
      thighs++;
    });
    logs.push('thighs=' + thighs);
    // --- BETIS: bangun ulang 11 ring dari 2 ring lama (cylinder
    //     heightSegments=1) — bulge betis atas, meruncing ke pergelangan,
    //     oval z + tonjolan belakang (gastrocnemius).
    const calfTarget = [0.040, 0.042, 0.044, 0.045, 0.044, 0.041, 0.037, 0.033, 0.030, 0.028, 0.027];
    let calves = 0;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type !== 'CylinderGeometry' || p.radiusTop !== 0.050 || p.radiusBottom !== 0.036 || p.height !== 0.355) return;
      const g = o.geometry, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
      const idx = g.index;
      const RC = 21, NR = 11;
      const pv = new THREE.Vector3();
      o.parent.getWorldPosition(pv);
      const ax = pv.x;
      const ringTop = [], ringBot = [];
      for (let j = 0; j < RC; j++) {
        ringTop.push({ p: [pos.getX(j), pos.getY(j), pos.getZ(j)], n: [nor.getX(j), nor.getY(j), nor.getZ(j)], u: [uv.getX(j), uv.getY(j)] });
        ringBot.push({ p: [pos.getX(RC + j), pos.getY(RC + j), pos.getZ(RC + j)], n: [nor.getX(RC + j), nor.getY(RC + j), nor.getZ(RC + j)], u: [uv.getX(RC + j), uv.getY(RC + j)] });
      }
      // radius dasar dari ring asli (sudah slim S16+S17), bukan asumsi
      const baseTop = ringTop.reduce((s, v) => s + Math.hypot(v.p[0], v.p[2]), 0) / RC;
      const baseBot = ringBot.reduce((s, v) => s + Math.hypot(v.p[0], v.p[2]), 0) / RC;
      const sideP = [], sideN = [], sideU = [];
      const v = new THREE.Vector3();
      for (let r = 0; r < NR; r++) {
        const t = r / (NR - 1);
        const baseR = baseTop + (baseBot - baseTop) * t;
        const f = calfTarget[r] / baseR;
        for (let j = 0; j < RC; j++) {
          const a = ringTop[j], b = ringBot[j];
          const lx = a.p[0] + (b.p[0] - a.p[0]) * t;
          const ly = a.p[1] + (b.p[1] - a.p[1]) * t;
          const lz = a.p[2] + (b.p[2] - a.p[2]) * t;
          v.set(lx, ly, lz);
          o.localToWorld(v);
          const dx = (v.x - ax) * f;
          let dz = v.z * f * 1.08;
          if (v.z < 0 && (r === 3 || r === 4)) dz -= 0.003; // belakang (world -z)
          v.set(ax + dx, v.y, dz);
          o.worldToLocal(v);
          sideP.push(v.x, v.y, v.z);
          const nx = a.n[0] + (b.n[0] - a.n[0]) * t;
          const ny = a.n[1] + (b.n[1] - a.n[1]) * t;
          const nz = a.n[2] + (b.n[2] - a.n[2]) * t;
          const nl = Math.hypot(nx, ny, nz) || 1;
          sideN.push(nx / nl, ny / nl, nz / nl);
          sideU.push(a.u[0] + (b.u[0] - a.u[0]) * t, a.u[1] + (b.u[1] - a.u[1]) * t);
        }
      }
      const capStart = 42, capCount = pos.count - capStart;
      const capP = [], capN = [], capU = [];
      for (let i = 0; i < capCount; i++) {
        capP.push(pos.getX(capStart + i), pos.getY(capStart + i), pos.getZ(capStart + i));
        capN.push(nor.getX(capStart + i), nor.getY(capStart + i), nor.getZ(capStart + i));
        capU.push(uv.getX(capStart + i), uv.getY(capStart + i));
      }
      const newIdx = [];
      for (let r = 0; r < NR - 1; r++) for (let j = 0; j < RC - 1; j++) {
        const a = r * RC + j, b = a + 1, c = a + RC, d = c + 1;
        newIdx.push(a, c, b, b, c, d);
      }
      const sideVerts = NR * RC;
      for (let i = 120; i < idx.count; i++) newIdx.push(sideVerts + (idx.array[i] - capStart));
      const ng = new THREE.BufferGeometry();
      ng.setAttribute('position', new THREE.Float32BufferAttribute(sideP.concat(capP), 3));
      ng.setAttribute('normal', new THREE.Float32BufferAttribute(sideN.concat(capN), 3));
      ng.setAttribute('uv', new THREE.Float32BufferAttribute(sideU.concat(capU), 2));
      ng.setIndex(newIdx);
      ng.computeBoundingBox(); ng.computeBoundingSphere();
      ng.userData.calf18 = true;
      o.geometry = ng;
      o.userData.calf18 = true;
      logs.push('calf baseR ' + baseTop.toFixed(4) + '->' + baseBot.toFixed(4) + ' target ' + calfTarget.join('/'));
      calves++;
    });
    logs.push('calves=' + calves);
    // --- LUTUT: dibesarin + didorong ke depan supaya kebaca (sebelumnya
    //     r 0,036 vs betis 0,038 = tidak ada definisi lutut sama sekali).
    let knees = 0;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'SphereGeometry' && p.radius === 0.050) {
        o.scale.x *= 1.30; o.scale.z *= 1.30; o.scale.y *= 1.05;
        o.position.z -= 0.004; // ke depan (front = world +z)
        knees++;
      }
    });
    logs.push('knees=' + knees + ' scale x/z x1.30 y x1.05 z-0.004');
    console.log('[kira-baru-legs18] ' + logs.join(' | '));
  }

  function fixKiraChest18(kira) {
    const logs = [];
    const findMesh = (test) => { let f = null; kira.traverse((o) => { if (!f && o.isMesh && o.geometry && test(o)) f = o; }); return f; };
    // (1) KAOS DALAM PUTIH — penyebab patch putih kayak celemek: tepi
    //     depannya (world z +0,110) MENONJOL 0,006 di depan dada hoodie
    //     (+0,104) di tengah dada (raycast depan y 1,04-1,20 kena putih
    //     duluan). Perbaiki: sempitkan x + pipihkan z + selipkan ke
    //     belakang, jadi cuma segitiga kecil putih di leher (referensi 2D).
    const innerTee = findMesh((o) => o.geometry.type === 'CylinderGeometry' && (o.geometry.parameters || {}).radiusTop === 0.088 && (o.geometry.parameters || {}).radiusBottom === 0.112);
    if (innerTee) {
      const b0 = new THREE.Box3().setFromObject(innerTee);
      innerTee.scale.x *= 0.62; innerTee.scale.z *= 0.70;
      innerTee.position.z -= 0.008; innerTee.position.y -= 0.006;
      kira.updateMatrixWorld(true);
      const b1 = new THREE.Box3().setFromObject(innerTee);
      logs.push('innerTee x ' + (b0.max.x - b0.min.x).toFixed(4) + '->' + (b1.max.x - b1.min.x).toFixed(4) +
        ' frontZ ' + b0.max.z.toFixed(4) + '->' + b1.max.z.toFixed(4) + ' (dada +0,104)');
    } else logs.push('innerTee NOT FOUND');
    // (2) RIM KAOS PUTIH di dalam kerah: kecilin supaya tidak kebaca
    //     cincin putih (donat) di dalam lingkar pink.
    const teeRim = findMesh((o) => o.geometry.type === 'TorusGeometry' && (o.geometry.parameters || {}).radius === 0.076 && (o.geometry.parameters || {}).tube === 0.008);
    if (teeRim) {
      const b0 = new THREE.Box3().setFromObject(teeRim);
      teeRim.scale.x *= 0.85; teeRim.scale.z *= 0.85;
      kira.updateMatrixWorld(true);
      const b1 = new THREE.Box3().setFromObject(teeRim);
      logs.push('teeRim x ' + (b0.max.x - b0.min.x).toFixed(4) + '->' + (b1.max.x - b1.min.x).toFixed(4));
    } else logs.push('teeRim NOT FOUND');
    // (3) TALI SERUT: dipendekin (kaku kayak 2 tongkat lurus) + miring
    //     dikit ke luar supaya jatuhnya natural.
    let strings = 0;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'CylinderGeometry' && p.radiusTop === 0.0072 && o.parent) {
        const pivot = o.parent;
        const len = p.height;
        o.scale.y *= 0.82;
        pivot.children.forEach((c) => {
          if (c.isMesh && c.geometry.type === 'CapsuleGeometry') c.position.y = -0.82 * len - 0.008;
        });
        pivot.rotation.z = Math.sign(pivot.position.x) * 0.05;
        strings++;
      }
    });
    logs.push('drawstrings shortened=' + strings + ' x0.82 + splay 0.05');
    // (4) BAHU: pivot masuk dikit + bola bahu/lengan dirampingin supaya
    //     bahu tidak mengembang di luar torso ramping.
    const armPivots = [];
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 323 && o.geometry.type === 'SphereGeometry' && o.parent && !armPivots.includes(o.parent)) armPivots.push(o.parent);
    });
    let shoulders = 0, arms = 0;
    armPivots.forEach((arm) => {
      arm.position.x *= 0.94;
      arm.children.forEach((c) => {
        if (!c.isMesh || !c.geometry) return;
        const p = c.geometry.parameters || {};
        const g = c.geometry.type;
        if (g === 'SphereGeometry' && p.radius === 0.062) { c.scale.x *= 0.92; c.scale.z *= 0.92; shoulders++; }
        else if (g === 'CylinderGeometry' && p.radiusTop === 0.052 && p.radiusBottom === 0.060) { c.scale.x *= 0.94; c.scale.z *= 0.94; arms++; }
        else if (g === 'CylinderGeometry' && p.radiusTop === 0.048 && p.radiusBottom === 0.044) { c.scale.x *= 0.94; c.scale.z *= 0.94; arms++; }
      });
    });
    logs.push('armPivots=' + armPivots.length + ' in x0.94 shoulders=' + shoulders + ' armSegs=' + arms);
    console.log('[kira-baru-chest18] ' + logs.join(' | '));
  }

  function fixKiraShortsHips18(kira) {
    const logs = [];
    // (1) KAKI CELANA: bangun ulang 7 ring dari 2 ring lama — atas lebih
    //     lebar (nyambung ke pinggul), meruncing halus ke hem, flare
    //     dikit di ujung hem supaya tidak kebaca terpotong.
    const shortTarget = [1.05, 1.03, 1.01, 1.00, 0.99, 0.98, 0.99];
    let shorts = 0;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type !== 'CylinderGeometry' || p.radiusTop !== 0.074 || p.radiusBottom !== 0.077 || p.height !== 0.135) return;
      const g = o.geometry, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
      const idx = g.index;
      const RC = 23, NR = 7;
      const ringTop = [], ringBot = [];
      for (let j = 0; j < RC; j++) {
        ringTop.push({ p: [pos.getX(j), pos.getY(j), pos.getZ(j)], n: [nor.getX(j), nor.getY(j), nor.getZ(j)], u: [uv.getX(j), uv.getY(j)] });
        ringBot.push({ p: [pos.getX(RC + j), pos.getY(RC + j), pos.getZ(RC + j)], n: [nor.getX(RC + j), nor.getY(RC + j), nor.getZ(RC + j)], u: [uv.getX(RC + j), uv.getY(RC + j)] });
      }
      const sideP = [], sideN = [], sideU = [];
      for (let r = 0; r < NR; r++) {
        const t = r / (NR - 1);
        const f = shortTarget[r];
        for (let j = 0; j < RC; j++) {
          const a = ringTop[j], b = ringBot[j];
          sideP.push((a.p[0] + (b.p[0] - a.p[0]) * t) * f, a.p[1] + (b.p[1] - a.p[1]) * t, (a.p[2] + (b.p[2] - a.p[2]) * t) * f);
          const nx = a.n[0] + (b.n[0] - a.n[0]) * t;
          const ny = a.n[1] + (b.n[1] - a.n[1]) * t;
          const nz = a.n[2] + (b.n[2] - a.n[2]) * t;
          const nl = Math.hypot(nx, ny, nz) || 1;
          sideN.push(nx / nl, ny / nl, nz / nl);
          sideU.push(a.u[0] + (b.u[0] - a.u[0]) * t, a.u[1] + (b.u[1] - a.u[1]) * t);
        }
      }
      const capStart = 46, capCount = pos.count - capStart;
      const capP = [], capN = [], capU = [];
      for (let i = 0; i < capCount; i++) {
        capP.push(pos.getX(capStart + i), pos.getY(capStart + i), pos.getZ(capStart + i));
        capN.push(nor.getX(capStart + i), nor.getY(capStart + i), nor.getZ(capStart + i));
        capU.push(uv.getX(capStart + i), uv.getY(capStart + i));
      }
      const newIdx = [];
      for (let r = 0; r < NR - 1; r++) for (let j = 0; j < RC - 1; j++) {
        const a = r * RC + j, b = a + 1, c = a + RC, d = c + 1;
        newIdx.push(a, c, b, b, c, d);
      }
      const sideVerts = NR * RC;
      for (let i = 132; i < idx.count; i++) newIdx.push(sideVerts + (idx.array[i] - capStart));
      const ng = new THREE.BufferGeometry();
      ng.setAttribute('position', new THREE.Float32BufferAttribute(sideP.concat(capP), 3));
      ng.setAttribute('normal', new THREE.Float32BufferAttribute(sideN.concat(capN), 3));
      ng.setAttribute('uv', new THREE.Float32BufferAttribute(sideU.concat(capU), 2));
      ng.setIndex(newIdx);
      ng.computeBoundingBox(); ng.computeBoundingSphere();
      ng.userData.shorts18 = true;
      o.geometry = ng;
      o.userData.shorts18 = true;
      shorts++;
    });
    // (2) HEM TORUS: dibesarin dikit supaya kebaca cincin hem yang jelas
    //     di luar paha (bukan setengah tenggelam jadi garis titik-titik —
    //     cacat ketemu di render S18: torus r 0,0576 vs paha 0,0572).
    let hems = 0;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'TorusGeometry' && p.radius === 0.076 && p.tube === 0.0075) { o.scale.x *= 1.05; o.scale.z *= 1.05; hems++; }
    });
    // (3) PIVOT KAKI MASUK DIKIT: celah selangkangan menyempit, kaki
    //     kebaca nempel ke pinggul (sepatu ikut, tetap napak tanah).
    //     (shorts sudah di-rebuild di (1) jadi parameter hilang — pakai
    //     userData.shorts18, bukan radiusTop/radiusBottom.)
    let pivots = 0;
    kira.traverse((o) => {
      if (!o.isGroup || o === kira) return;
      let hasShort = false, hasThigh = false;
      o.children.forEach((c) => {
        if (!c.isMesh || !c.geometry) return;
        if (c.userData.shorts18) hasShort = true;
        if (c.userData.thigh17) hasThigh = true;
      });
      if (hasShort && hasThigh) { o.position.x *= 0.963; pivots++; }
    });
    logs.push('shortLegs=' + shorts + ' hems=' + hems + ' legPivots in x0.963 n=' + pivots);
    console.log('[kira-baru-shorts18] ' + logs.join(' | '));
  }

  function fixKiraFaceRound19(kira) {
    const tag = 'kira-baru-round19';
    const logs = [];
    const cheekVolume = 1.30, pullIn = 0;
    let headMesh = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 10086) headMesh = o;
    });
    if (!headMesh) { console.log('[' + tag + '] head NOT FOUND'); return; }
    const headGroup = headMesh.parent;
    kira.updateMatrixWorld(true);
    const boxBefore = new THREE.Box3().setFromObject(headMesh);
    const widthAt = (yC) => {
      const p = headMesh.geometry.attributes.position;
      let m = 0;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        if (z >= 0 || Math.abs(y - yC) > 0.008) continue;
        m = Math.max(m, Math.abs(x));
      }
      return m * 2 * 0.90; // lebar dunia (headGroup x0,90)
    };
    const wBefore = { cheek: widthAt(-0.0215), jaw: widthAt(-0.046), chin: widthAt(-0.098) };
    // --- re-sculpt parametrik BULAT (baseDirs dari UV) ---
    const geo = headMesh.geometry;
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const n = pos.count;
    const baseDirs = new Float32Array(n * 3);
    const outPos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const az = (uv.getX(i) - 0.5) * Math.PI * 2;
      const el = (0.5 - uv.getY(i)) * Math.PI;
      const ce = Math.cos(el);
      baseDirs[i * 3] = Math.sin(az) * ce;
      baseDirs[i * 3 + 1] = Math.sin(el);
      baseDirs[i * 3 + 2] = -Math.cos(az) * ce;
    }
    // BULAT kayak Caca: muka lebih lebar + lebih pendek, rahang lebar
    // (tidak meruncing), dagu bulat (chinShape negatif), pipi penuh.
    // faceHeight 1,00 (bukan 0,98) supaya kepala tidak terlalu pendek:
    // rasio ~1/6,8, tetap bulat (WH ~1,00).
    const face = { ...CHARACTER_CONFIG.face,
      faceWidth: 1.06, faceHeight: 1.00, jawWidth: 1.06,
      chinShape: -0.30, cheekVolume, foreheadProportion: 1.00 };
    sculptHeadVertices(baseDirs, outPos, face);
    for (let i = 0; i < n; i++) {
      const dx = baseDirs[i * 3], dy = baseDirs[i * 3 + 1], dz = baseDirs[i * 3 + 2];
      if (dz >= 0) continue; // hanya muka depan
      const fw = Math.pow(-dz, 1.2);
      // alur mulut TETAP diratakan 90% (senyum jangan jadi retakan)
      const upperLip = Math.exp(-Math.pow(dx / 0.16, 2) - Math.pow((dy + 0.39) / 0.05, 2));
      const mouthDip = Math.exp(-Math.pow(dx / 0.17, 2) - Math.pow((dy + 0.46) / 0.05, 2));
      const lowerLip = Math.exp(-Math.pow(dx / 0.14, 2) - Math.pow((dy + 0.54) / 0.05, 2));
      outPos[i * 3 + 2] += (upperLip * 0.0052 + lowerLip * 0.0050) * 0.90 * fw;
      outPos[i * 3 + 2] -= mouthDip * 0.0038 * 0.90 * fw;
      // TIDAK ada pull-in pipi (bulat = pipi penuh, bukan ditarik masuk)
    }
    for (let i = 0; i < n; i++) pos.setXYZ(i, outPos[i * 3], outPos[i * 3 + 1], outPos[i * 3 + 2]);
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    kira.updateMatrixWorld(true);
    const boxAfter = new THREE.Box3().setFromObject(headMesh);
    const wAfter = { cheek: widthAt(-0.0215), jaw: widthAt(-0.046), chin: widthAt(-0.098) };
    logs.push('headBox x ' + (boxBefore.max.x - boxBefore.min.x).toFixed(4) + '->' + (boxAfter.max.x - boxAfter.min.x).toFixed(4) +
      ' y ' + (boxBefore.max.y - boxBefore.min.y).toFixed(4) + '->' + (boxAfter.max.y - boxAfter.min.y).toFixed(4));
    logs.push('cheek ' + wBefore.cheek.toFixed(4) + '->' + wAfter.cheek.toFixed(4) +
      ' jaw ' + wBefore.jaw.toFixed(4) + '->' + wAfter.jaw.toFixed(4) +
      ' chin ' + wBefore.chin.toFixed(4) + '->' + wAfter.chin.toFixed(4));
    // --- mata: pivot ke tengah soket baru (ANALITIK, rumus yang sama dengan
    // V-shape; cheekVol 1,30, pullIn 0 -> eyeX ~0,0437, lebih ke luar karena
    // muka lebih lebar) ---
    const eyeX = 0.0419 * (1 + 0.677 * 0.048 * cheekVolume) * (1 - pullIn * 0.263);
    let pivotsFixed = 0;
    const eyePivots = new Set();
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 825 && o.parent) eyePivots.add(o.parent);
    });
    eyePivots.forEach((p) => {
      const side = Math.sign(p.position.x) || 1;
      p.position.x = side * eyeX;
      pivotsFixed++;
    });
    logs.push('eye pivots recentered=' + pivotsFixed + ' x=' + eyeX.toFixed(4));
    // --- telinga: tempel ke permukaan baru ---
    let earsFixed = 0;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const hex = m && m.color ? m.color.getHex() : -1;
      if (o.geometry.attributes.position.count !== 255 || hex !== 0xffebe0) return;
      const side = Math.sign(o.position.x) || 1;
      const ey = o.position.y - 0.174; // geometry-local y telinga
      let surfX = 0;
      for (let i = 0; i < n; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        if (Math.sign(x) !== side || Math.abs(y - ey) > 0.005 || Math.abs(z) > 0.05) continue;
        surfX = Math.max(surfX, Math.abs(x));
      }
      if (surfX > 0) { o.position.x = side * (surfX - 0.002); earsFixed++; }
    });
    logs.push('ears reseated=' + earsFixed);
    // --- senyum: seat ulang ke permukaan baru ---
    if (smileMesh) {
      const mouthGroup = smileMesh.parent;
      kira.updateMatrixWorld(true);
      const mgp = new THREE.Vector3();
      mouthGroup.getWorldPosition(mgp);
      const v = new THREE.Vector3();
      let surfZ = -1e9;
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(pos, i);
        headMesh.localToWorld(v);
        if (Math.abs(v.y - mgp.y) < 0.004 && Math.abs(v.x - mgp.x) < 0.010 && v.z > surfZ) surfZ = v.z;
      }
      if (surfZ > -1e8) {
        smileMesh.position.z = mgp.z - (surfZ + 0.001);
        logs.push('smile reseated surfZ=' + surfZ.toFixed(4));
      } else logs.push('smile surface NOT MEASURED');
    }
    // --- blush: seat ulang ke permukaan terdekat kalau ada ---
    let blushFixed = 0;
    kira.traverse((o) => {
      if (!o.isGroup || o.children.length < 3) return;
      const hasGlow = o.children.some((c) => c.isMesh && c.geometry && c.geometry.type === 'CircleGeometry');
      if (!hasGlow) return;
      kira.updateMatrixWorld(true);
      const bp = new THREE.Vector3();
      o.getWorldPosition(bp);
      const v = new THREE.Vector3();
      let best = null, bestD = 1e9;
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(pos, i);
        headMesh.localToWorld(v);
        const d = v.distanceToSquared(bp);
        if (d < bestD) { bestD = d; best = v.clone(); }
      }
      if (best) {
        const center = new THREE.Vector3();
        new THREE.Box3().setFromObject(headMesh).getCenter(center);
        const dir = best.clone().sub(center).normalize();
        const target = best.clone().add(dir.multiplyScalar(0.001));
        o.position.copy(o.parent.worldToLocal(target));
        blushFixed++;
      }
    });
    logs.push('blush reseated=' + blushFixed);
    // --- side-lock: samakan juluran kiri-kanan (bingkai pipi) ---
    let strandGroup = null;
    headGroup.traverse((g) => {
      if (g.isGroup && g !== headGroup && !strandGroup) {
        let has = false;
        g.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count === 133) has = true; });
        if (has) strandGroup = g;
      }
    });
    if (strandGroup) {
      const tipOf = (o) => {
        const p = o.geometry.attributes.position;
        let cx = 0, cy = 0, cz = 0;
        for (let j = 0; j < 7; j++) { const i = 18 * 7 + j; cx += p.getX(i); cy += p.getY(i); cz += p.getZ(i); }
        return o.localToWorld(new THREE.Vector3(cx / 7, cy / 7, cz / 7));
      };
      const L = [], R = [];
      strandGroup.traverse((o) => {
        if (!o.isMesh || o.geometry.attributes.position.count !== 133) return;
        const t = tipOf(o);
        if (Math.abs(t.x) > 0.10 && t.z > -0.09 && t.z < 0.02) (t.x < 0 ? L : R).push({ mesh: o, tip: t });
      });
      const ext = (arr) => arr.length ? Math.max(...arr.map((a) => Math.abs(a.tip.x))) : 0;
      const eL = ext(L), eR = ext(R);
      if (eL > 0 && eR > 0 && Math.abs(eL - eR) > 0.001) {
        const dLocal = (Math.max(eL, eR) - Math.min(eL, eR)) / 0.90;
        const wider = eL > eR ? L : R;
        wider.forEach((a) => { a.mesh.position.x += Math.sign(a.tip.x) * dLocal; });
        logs.push('side-lock balanced L=' + eL.toFixed(4) + ' R=' + eR.toFixed(4) + ' shift=' + dLocal.toFixed(4) + ' n=' + wider.length);
      } else logs.push('side-lock already balanced L=' + eL.toFixed(4) + ' R=' + eR.toFixed(4));
    } else logs.push('strandGroup NOT FOUND (side-lock)');
    console.log('[' + tag + '] ' + logs.join(' | '));
  }

  function fixKiraShortsVisible19(kira) {
    const logs = [];
    let legs = 0, capCut = 0;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (!o.userData.shorts18) return;
      const geo = o.geometry;
      const pos = geo.attributes.position;
      // dinding = index 0..160 (7 ring x 23 kolom). Target radius per y:
      // atas (lokal +0,0675, dunia 0,8125) 0,062 — bawah (lokal -0,032,
      // dunia 0,7125) 0,058. Paha di dalamnya ~0,054, jadi denim jelas
      // menutup paha (margin 0,004-0,008), tidak ada lagi garis kulit
      // yang nusuk keluar lewat denim.
      const yTop = 0.0675, yBot = -0.032, rTop = 0.062, rBot = 0.058;
      for (let i = 0; i < 161 && i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const r = Math.hypot(x, z);
        if (r < 0.001) continue;
        const t = (yTop - y) / (yTop - yBot);
        const target = rTop + (rBot - rTop) * t;
        const f = target / r;
        pos.setXYZ(i, x * f, y, z * f);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      legs++;
      // HAPUS cap bawah: index 858..923 (66 index) dibuang, tinggal
      // dinding (792) + cap atas (66) = 858. Tabung jadi terbuka di bawah,
      // paha (r 0,054) menutup lubang — tidak ada lagi pinggir gerigi.
      if (geo.index && geo.index.count === 924) {
        const old = geo.index.array;
        const kept = old.slice(0, 858);
        geo.setIndex(new THREE.BufferAttribute(new Uint16Array(kept), 1));
        capCut++;
      }
    });
    logs.push('shortLegs widened=' + legs + ' bottomCapRemoved=' + capCut);
    console.log('[kira-baru-shorts19] ' + logs.join(' | '));
  }

  // 20) SECTION 20 — MAHKOTA RAPAT (user 2026-12-01 10:31 WIB "knp g km
  //    benerin" — mahkota/atas kepala Kira masih tipis/enggak rata).
  //    Runtime-only, di atas SECTION 19. File user (game/src/kira-baru/)
  //    + game TIDAK diubah. MEMBALIKKAN koreksi 05:37 WIB ("g makhkota",
  //    cuma poni + sisi) atas perintah user yang baru.
  //    DIAGNOSA (diukur _measure-kira-crown20.mjs, _probe-kira-crown20.mjs):
  //    - Kubang cap (dome kulit rambut) menjulang sampai y lokal 0,322
  //      (puncak), SEMENTARA akar semua 560 helai ada di y 0,303-0,318
  //      dalam cincin r~0,04 — jadi kubah cap yang HALUS + PUCAT menonjol
  //      di atas akar helai, dan helai C (back & crown) menyelam ke DALAM
  //      cap di bagian atasnya (baru muncul di tepi bawah kubah). Dari
  //      ATAS, mahkota kebaca sebagai dome botak yang besar, helai cuma
  //      kelihatan di tepi. Foto bukti: kira-crown20-before-top.jpg.
  //    - Cap (terukur): pusat lokal (0, 0,181, 0,0058), radius
  //      (0,120, 0,148, 0,126), rotX 0,30, material #e87d9d. Puncak
  //      kepala (kulit) y 0,306 — cap HARUS tetap menutupinya.
  //    FIX (REV 3): helai BARU melengkung DI ATAS kubah (depan -> puncak ->
  //    belakang, seperti rambut disisir ke atas mahkota), mengikuti
  //    permukaan ellipsoid cap + rotX 0,30, dengan offset keluar 0,000
  //    (garis tengah tepat di permukaan cap — rata, tube setengah
  //    terbenam, punggung cuma ~0,006 di atas kubah, jadi dari depan
  //    tidak jadi deretan duri/benjolan; dari atas tetap kebaca sebagai
  //    helai disisir). Ujung depan di theta -60 (di atas poni, bukan di
  //    depan poni) supaya tidak menusuk ke depan.
  //    Lapisan 1: 10 busur (5 pasang, x ±0,0075..±0,0675, spasi 0,015).
  //    Lapisan 2: 9 busur (4 pasang + 1 tengah, geser 0,0075, offset
  //    keluar +0,002). Poni + sisi bob TIDAK disentuh. Muka bulat,
  //    mata amber, badan, celana TIDAK diubah.
  //    REV 3 (user 2026-12-01 11:22-11:23 WIB): coretan merah = mahkota di
  //    atas poni harus DITAMBAH RAMBUT sampai FULL; "nggak usah ada
  //    mahkota" (menyatu natural, bukan bagian terpisah); "biar simetris"
  //    (kiri-kanan cermin); "kayak benjolan" (jangan menonjol) — jadi:
  //    19 busur spasi 0,015, OFF 0,000 (rata di permukaan cap), dibuat
  //    berpasangan cermin. Lihat addArcSingle/addArcPair di bawah.
  //    REV 4 (user 2026-12-01 12:03 WIB "gass buat"): tepi mahkota kiri-
  //    kanan masih sedikit tipis (x di luar ±0,07, dekat rim), tengah sudah
  //    full — +14 busur di |x| 0,075..0,105 (lapisan 3 + 4), simetris,
  //    OFF 0,000 (rata, tidak benjolan), menyatu dengan helai lama.
  function fixKiraCrownHair20(kira) {
    const THREE = window.THREE; // (adapter: THREE dari parameter buildKiraBaru)
    const logs = [];
    const h1 = (k) => Math.abs(Math.sin(k * 12.9898) * 43758.5453 % 1);
    let headMesh = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 10086) headMesh = o;
    });
    if (!headMesh) { console.log('[kira-baru-crown20] head NOT FOUND'); return; }
    const headGroup = headMesh.parent;
    let strandGroup = null;
    headGroup.traverse((g) => {
      if (g.isGroup && g !== headGroup && !strandGroup) {
        let has = false;
        g.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count === 133) has = true; });
        if (has) strandGroup = g;
      }
    });
    if (!strandGroup) { console.log('[kira-baru-crown20] strandGroup NOT FOUND'); return; }
    const mats = [];
    strandGroup.traverse((o) => {
      if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count === 133) {
        if (o.material && !mats.includes(o.material)) mats.push(o.material);
      }
    });
    if (!mats.length) { console.log('[kira-baru-crown20] no strand materials'); return; }
    // --- tapered tube geometry (salinan ringkas createTaperedHairStrandGeometry
    //     transplant; 18x6 -> 133 verts, konsisten dengan helai lain) ---
    function crownStrandGeo(curve, baseRadius) {
      const tubularSegments = 18, radialSegments = 6;
      const frames = curve.computeFrenetFrames(tubularSegments, false);
      const geometry = new THREE.BufferGeometry();
      const vertices = [], normals = [], uvs = [], indices = [];
      for (let i = 0; i <= tubularSegments; i++) {
        const u = i / tubularSegments;
        const P = curve.getPointAt(u);
        const N = frames.normals[i], B = frames.binormals[i];
        const taper = Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.5) * Math.pow(1.0 - u, 0.68) + (1.0 - u) * 0.25;
        const radius = Math.max(baseRadius * 0.30, baseRadius * taper);
        for (let j = 0; j <= radialSegments; j++) {
          const v = (j / radialSegments) * Math.PI * 2;
          const sin = Math.sin(v), cos = -Math.cos(v);
          const rx = radius * 1.18, rz = radius * 0.72;
          const nx = cos * N.x + sin * B.x, ny = cos * N.y + sin * B.y, nz = cos * N.z + sin * B.z;
          vertices.push(P.x + (rx * cos * N.x + rz * sin * B.x),
                        P.y + (rx * cos * N.y + rz * sin * B.y),
                        P.z + (rx * cos * N.z + rz * sin * B.z));
          normals.push(nx, ny, nz);
          uvs.push(u, j / radialSegments);
        }
      }
      for (let j = 1; j <= tubularSegments; j++) {
        for (let i = 1; i <= radialSegments; i++) {
          const a = (radialSegments + 1) * (j - 1) + (i - 1);
          const b = (radialSegments + 1) * j + (i - 1);
          const c = (radialSegments + 1) * j + i;
          const d = (radialSegments + 1) * (j - 1) + i;
          indices.push(a, b, d);
          indices.push(b, c, d);
        }
      }
      geometry.setIndex(indices);
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      return geometry;
    }
    // --- titik busur di atas kubah cap (pusat cap + rotX, terukur) ---
    const CC = { x: 0, y: 0.181, z: 0.0058 };
    const RX = 0.120, RY = 0.148, RZ = 0.126, TILT = 0.30, OFF = 0.000;
    const cosT = Math.cos(TILT), sinT = Math.sin(TILT);
    const arcPoint = (x, thetaDeg, extraOff) => {
      const k = Math.sqrt(Math.max(0.25, 1 - Math.pow(x / RX, 2)));
      const th = thetaDeg * Math.PI / 180;
      const dy0 = (RY + OFF + extraOff) * k * Math.cos(th);
      const dz0 = (RZ + OFF + extraOff) * k * Math.sin(th);
      const dy = dy0 * cosT - dz0 * sinT;
      const dz = dy0 * sinT + dz0 * cosT;
      return new THREE.Vector3(x, CC.y + dy, CC.z + dz);
    };
    const THETAS = [-60, -30, 0, 30, 60];
    let before = 0;
    strandGroup.traverse((o) => {
      if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count === 133) before++;
    });
    let added = 0;
    // REV 3 (user 2026-12-01 11:22-11:23 WIB: "yang aku coret tambahin
    // rambut" + "nggak usah ada mahkota" + "biar simetris" + "kayak
    // benjolan"):
    // - LEBIH RAPAT (coretan merah = mahkota di atas poni): 19 busur,
    //   spasi 0,015 (bukan 0,022) sampai mahkota FULL, tidak ada celah
    //   kulit/kepala kelihatan di sela rambut atas.
    // - RATA, BUKAN BENJOLAN: OFF 0,000 — garis tengah busur TEPAT di
    //   permukaan cap (tube setengah terbenam, punggung cuma ~0,006 di
    //   atas kubah), mengikuti bentuk kepala, tidak menonjol ke atas.
    // - SIMETRIS: busur dibuat BERPASANGAN (+x/-x) dengan parameter SAMA
    //   (jitter + radius + material dihitung dari |x|; skew dicerminkan)
    //   — kiri dan kanan persis cermin, tidak ada sisi lebih tebal/tinggi.
    // - MENYATU, BUKAN MAHKOTA TERPISAH: arah + warna + bentuk sama
    //   seperti helai lama (material helai yang sama, taper yang sama),
    //   ujung depan masuk ke poni, ujung belakang masuk ke bob — tidak
    //   ada bagian yang kelihatan seperti aksesori/bentuk mahkota.
    const addArcSingle = (x, extraOff, pairIdx, skewSign) => {
      const jStart = (h1(pairIdx * 3 + 11) - 0.5) * 12;
      const skew = (h1(pairIdx * 5 + 12) - 0.5) * 0.016 * skewSign;
      const baseR = 0.0095 + h1(pairIdx * 7 + 3) * 0.001;
      const mi = (pairIdx * 2 + 1) % mats.length;
      const pts = THETAS.map((t, ti) => {
        const th = ti === 0 ? t + jStart : t;
        const p = arcPoint(x, th, extraOff);
        p.x += skew * (th / 60);
        return p;
      });
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = crownStrandGeo(curve, baseR);
      const mesh = new THREE.Mesh(geo, mats[mi]);
      mesh.castShadow = false; mesh.receiveShadow = false;
      const rootPos = pts[0].clone();
      geo.translate(-rootPos.x, -rootPos.y, -rootPos.z);
      mesh.position.copy(rootPos);
      strandGroup.add(mesh);
      added++;
    };
    const addArcPair = (ax, extraOff, pairIdx) => {
      addArcSingle(-ax, extraOff, pairIdx, -1);
      addArcSingle(ax, extraOff, pairIdx, 1);
    };
    // Lapisan 1: 5 pasang (10 busur), spasi 0,015
    [0.0075, 0.0225, 0.0375, 0.0525, 0.0675].forEach((ax, i) => addArcPair(ax, 0, i));
    // Lapisan 2: 4 pasang + 1 tengah (9 busur), geser 0,0075, sedikit lebih tinggi
    [0.015, 0.03, 0.045, 0.06].forEach((ax, i) => addArcPair(ax, 0.002, 10 + i));
    addArcSingle(0, 0.002, 20, 1); // busur tengah (tunggal, di garis tengah)
    // REV 4 (user 2026-12-01 12:03 WIB "gass buat" — tepi mahkota masih
    // sedikit tipis di x di luar ±0,07, dekat rim; tengah sudah full):
    // - TEPI SAJA: 14 busur di |x| 0,075..0,105 (zona rim), simetris cermin,
    //   OFF 0,000 (rata di permukaan cap, tidak benjolan), material + taper
    //   sama (menyatu dengan helai lama). Tengah, poni, sisi bob TIDAK diubah.
    // - Lapisan 3: 4 pasang (8 busur), spasi 0,010, OFF 0.
    [0.075, 0.085, 0.095, 0.105].forEach((ax, i) => addArcPair(ax, 0, 30 + i));
    // - Lapisan 4: 3 pasang (6 busur), geser 0,005, OFF +0,002.
    [0.08, 0.09, 0.10].forEach((ax, i) => addArcPair(ax, 0.002, 40 + i));
    kira.updateMatrixWorld(true);
    let after = 0;
    strandGroup.traverse((o) => {
      if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count === 133) after++;
    });
    logs.push('crown arcs added=' + added + ' strands ' + before + '->' + after +
      ' apexY~0.322 (cap peak 0.322, head top 0.306)');
    console.log('[kira-baru-crown20] ' + logs.join(' | '));
  }

  // 22) SECTION 22 — HOOD DIHAPUS TOTAL (user 2026-12-01 11:02 WIB "hapus aja
  //    nggak sih kupluknya, Kira sama Nara"): benjolan hood di punggung atas
  //    (bola 0.162, posisi y 0.365 z 0.105, rotX -0.32) MENGGANTIKAN SECTION 21
  //    (pengecilan 0.46/0.45/0.47) — user minta DIHAPUS, bukan dikecilin.
  //    Mesh backHood dihapus dari parent-nya, punggung jadi rata bersih.
  //    Kerah hoodie + saku + lengan + badan + rambut + muka TIDAK diubah
  //    (hoodie dari depan tetap kebaca sebagai hoodie).
  function removeKiraHood22(kira) {
    let backHood = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'SphereGeometry' && p.radius === 0.162) backHood = o;
    });
    if (!backHood) { console.log('[kira-baru-hood22] backHood NOT FOUND (sudah dihapus?)'); return; }
    const parent = backHood.parent;
    if (parent) parent.remove(backHood);
    kira.updateMatrixWorld(true);
    console.log('[kira-baru-hood22] backHood REMOVED (mesh dihapus dari parent, punggung rata)');
  }

  // 23) SECTION 23 — LEHER PENDEK LAGI (user 2026-12-01 11:06 WIB "leher Kira
  //    pendekin"): SECTION 17 sudah pendekin leher (0,0996 -> 0,0656, kepala
  //    -0,016) tapi user bilang masih kepanjangan. Kepala diturunin LAGI
  //    -0,018 (total -0,034 dari asli) + leher dipendekin ke panjang yang
  //    dihitung dari target (bawah masuk torso 0,008, atas masuk kepala 0,005 —
  //    menutup celah ~0,004 antara ujung leher dan bawah dagu yang ada di
  //    SECTION 17). Kerah TIDAK ikut turun (kerah di cabang badan, bukan
  //    headGroup — terverifikasi di probe) jadi celah dagu-kerah mengecil
  //    0,0437 -> ~0,026. Rambut bob + muka bulat + mata amber TIDAK diubah
  //    (semua anak headGroup, ikut turun bareng kepala).
  function fixKiraNeckShort23(kira) {
    const logs = [];
    let headMesh = null, torsoMesh = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      if (n === 10086) headMesh = o;
      const b = new THREE.Box3().setFromObject(o);
      if (n === 625 && o.geometry.type === 'CylinderGeometry' && b.min.y > 0.84 && b.max.y < 1.27) torsoMesh = o;
    });
    if (!headMesh) { console.log('[kira-baru-neck23] head NOT FOUND'); return; }
    const headGroup = headMesh.parent;
    // kepala turun LAGI 0,018 dunia (total -0,034 dari asli; SECTION 17 -0,016)
    headGroup.position.y -= 0.018;
    kira.updateMatrixWorld(true);
    const torsoTop = torsoMesh ? new THREE.Box3().setFromObject(torsoMesh).max.y : 1.2543;
    const headBot = new THREE.Box3().setFromObject(headMesh).min.y;
    let neck = null;
    headGroup.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'CylinderGeometry' && p.radiusTop === 0.041 && p.height === 0.105) neck = o;
    });
    if (!neck) { console.log('[kira-baru-neck23] neck NOT FOUND'); return; }
    const oldBox = new THREE.Box3().setFromObject(neck);
    const hgPos = new THREE.Vector3();
    headGroup.getWorldPosition(hgPos);
    // panjang baru dihitung dari target: bawah masuk torso 0,008, atas
    // masuk kepala 0,005 (bukan dari scale lama — menggantikan S17)
    const botTarget = torsoTop - 0.008;
    const topTarget = headBot + 0.005;
    const newLen = topTarget - botTarget;
    const ctrTarget = botTarget + newLen / 2;
    neck.scale.set(0.85, newLen / (0.105 * 0.90), 0.85);
    neck.position.y = (ctrTarget - hgPos.y) / 0.90;
    kira.updateMatrixWorld(true);
    const nb = new THREE.Box3().setFromObject(neck);
    // kerah: torus luar (S17: radius 0.074 tube 0.022) — ukur celah dagu-kerah
    let collarTop = null;
    kira.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const p = o.geometry.parameters || {};
      if (o.geometry.type === 'TorusGeometry' && p.radius === 0.074 && p.tube === 0.022) {
        collarTop = new THREE.Box3().setFromObject(o).max.y;
      }
    });
    logs.push('headGroup -0.018 headBot ' + headBot.toFixed(4) +
      ' neck len ' + (oldBox.max.y - oldBox.min.y).toFixed(4) + '->' + (nb.max.y - nb.min.y).toFixed(4) +
      ' scaleY ' + neck.scale.y.toFixed(3) +
      ' bot ' + nb.min.y.toFixed(4) + ' (torsoTop ' + torsoTop.toFixed(4) + ')' +
      ' top ' + nb.max.y.toFixed(4) + ' (headBot ' + headBot.toFixed(4) + ')' +
      (collarTop !== null ? ' chinToCollar ' + (headBot - collarTop).toFixed(4) : ' collar NOT FOUND'));
    console.log('[kira-baru-neck23] ' + logs.join(' | '));
  }

  // --- bangun Kira dari kode user (ES module, verbatim) ---
  const kira = createPinkHoodieCharacter(THREE);
  const group = kira;
  kira.rotation.y = Math.PI; // depan -Z -> hadap kamera +Z (seperti harness)
  // settle pose idle 12 frame (seperti harness)
  for (let i = 0; i < 12; i++) kira.userData.update(0.016, { mode: 'idle', elapsed: i * 0.016 });
  kira.updateMatrixWorld(true);

  // --- catat mesh yang sudah ada SEBELUM fix (supaya merge nanti hanya
  // menyentuh helai BARU yang dibuat fix, bukan rambut/badan kode user) ---
  const beforeMeshes = new Set();
  group.traverse((o) => { if (o.isMesh) beforeMeshes.add(o); });

  // --- jalankan fix runtime, urutan SAMA seperti harness ---
  fixKiraFaceAndHair(kira); kira.updateMatrixWorld(true);
  fixKiraCheekHair2(kira); kira.updateMatrixWorld(true);
  fixKiraHairSmooth(kira); kira.updateMatrixWorld(true);
  fixKiraHairSoft2(kira); kira.updateMatrixWorld(true);
  transplantStrandHair(kira); kira.updateMatrixWorld(true);
  // MULUT: bungkus update supaya mulut tetap tertutup (seperti harness)
  const assertMouthClosed = fixKiraMouth(kira);
  if (assertMouthClosed) {
    const origUpdate = kira.userData.update;
    kira.userData.update = (dt, state) => { origUpdate(dt, state); assertMouthClosed(); };
    assertMouthClosed();
  }
  kira.updateMatrixWorld(true);
  fixKiraBody(kira); kira.updateMatrixWorld(true);
  fixKiraShorts(kira); kira.updateMatrixWorld(true);
  fixKiraFaceSmall(kira); kira.updateMatrixWorld(true);
  fixKiraEyesTasya(kira); kira.updateMatrixWorld(true);
  fixKiraHairWispy(kira); kira.updateMatrixWorld(true);
  fixKiraShortsLong(kira); kira.updateMatrixWorld(true);
  fixKiraHandsSlim(kira); kira.updateMatrixWorld(true);
  fixKiraBodyCurves(kira); kira.updateMatrixWorld(true);
  // SECTION 16: leher, badan, tangan, muka V-shape, rambut pisah/tebal
  fixKiraNeckShortSlim(kira); kira.updateMatrixWorld(true);
  fixKiraBodySlim2(kira); kira.updateMatrixWorld(true);
  fixKiraHandsSlim2(kira); kira.updateMatrixWorld(true);
  fixKiraFaceVShape(kira); kira.updateMatrixWorld(true);
  fixKiraHairSeparateThick(kira); kira.updateMatrixWorld(true);
  // SECTION 17: pipi tembem, leher pendek, kerah kecil, badan kecil,
  // paha nyambung, tangan kecil, poni wispy
  fixKiraFaceVShape(kira, { cheekVolume: 0.55, pullIn: 0.06, tag: 'kira-baru-cheek17' }); kira.updateMatrixWorld(true);
  fixKiraNeckShort17(kira); kira.updateMatrixWorld(true);
  fixKiraCollarSmall17(kira); kira.updateMatrixWorld(true);
  fixKiraBodySlim2(kira, { bxz: 0.90, arm: 0.90, leg: 0.90, armPivot: 0.94, shoe: 0.92, skipCollar: true, tag: 'kira-baru-bodyslim3' }); kira.updateMatrixWorld(true);
  fixKiraThighJoin17(kira); kira.updateMatrixWorld(true);
  fixKiraHandsSlim2(kira, { handF: 0.85, jointF: 0.88, tag: 'kira-baru-hands3' }); kira.updateMatrixWorld(true);
  fixKiraBangsWispy17(kira); kira.updateMatrixWorld(true);
  // SECTION 19 (muka bulat) DULU — re-sculpt kepala, baru SECTION 18 di atasnya
  fixKiraFaceRound19(kira); kira.updateMatrixWorld(true);
  // SECTION 18: pipi simetris, rambut lebih banyak, kaki berbentuk,
  // dada atas, celana/pinggul
  fixKiraCheeksSym18(kira); kira.updateMatrixWorld(true);
  fixKiraHairMore18(kira); kira.updateMatrixWorld(true);
  fixKiraHairBack20(kira); kira.updateMatrixWorld(true);
  fixKiraLegsShape18(kira); kira.updateMatrixWorld(true);
  fixKiraChest18(kira); kira.updateMatrixWorld(true);
  fixKiraShortsHips18(kira); kira.updateMatrixWorld(true);
  // SECTION 19: celana jelas kelihatan
  fixKiraShortsVisible19(kira); kira.updateMatrixWorld(true);
  // SECTION 20: mahkota rapat (user 2026-12-01 10:31 "knp g km benerin")
  fixKiraCrownHair20(kira); kira.updateMatrixWorld(true);
  // SECTION 22: hood DIHAPUS TOTAL (user 2026-12-01 11:02 "hapus aja nggak sih kupluknya, Kira sama Nara")
  // MENGGANTIKAN SECTION 21 (pengecilan) — hood dihapus, punggung rata.
  removeKiraHood22(kira); kira.updateMatrixWorld(true);
  // SECTION 23: leher PENDEK LAGI (user 2026-12-01 11:06 WIB "leher Kira pendekin")
  // Kepala -0,018 lagi (total -0,034 dari asli), leher dihitung ulang dari target.
  fixKiraNeckShort23(kira); kira.updateMatrixWorld(true);

  // --- HAPUS rambut lama (96 mesh lenticular + klon) — BUKAN disembunyikan ---
  // transplantStrandHair menyembunyikan oldHairGroup (anak headGroup di
  // posisi (0, 0.174, 0), visible=false). Hapus di AKHIR (setelah semua fix)
  // supaya fix yang traverse rambut lama tidak terganggu; yang dihapus
  // HANYA grup itu — mulut yang disembunyikan fixKiraMouth TIDAK disentuh.
  let oldDeleted = 0;
  {
    let headMesh = null;
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 10086) headMesh = o;
    });
    const headGroup = headMesh ? headMesh.parent : null;
    let oldHairGroup = null;
    if (headGroup) headGroup.children.forEach((c) => {
      if (c.isGroup && Math.abs(c.position.x) < 0.001 &&
          Math.abs(c.position.y - 0.174) < 0.001 && Math.abs(c.position.z) < 0.001) oldHairGroup = c;
    });
    if (oldHairGroup) {
      const dead = [];
      oldHairGroup.traverse((o) => { if (o.isMesh) dead.push(o); });
      for (const m of dead) {
        if (m.geometry) m.geometry.dispose();
        if (m.parent) m.parent.remove(m);
        oldDeleted++;
      }
      if (oldHairGroup.parent) oldHairGroup.parent.remove(oldHairGroup);
    }
    console.log('[kira-baru] old hair DELETED meshes=' + oldDeleted + ' (target 96)');
  }

  // --- MERGE helai baru (mesh baru dari fix) per (parent, material) ---
  // Helai dibuat tube (posisi/normal/uv + index), ditambah ke strand group
  // dengan transform lokal; klon berbagi geometri dengan sumber. Merge =
  // gabung atribut + offset index (matriks lokal di-bake); vertex/normal/uv
  // SAMA PERSIS -> render identik, draw call turun (560 helai -> ~5 mesh).
  // Cap (material unik, 1 mesh) tidak ikut merge. Rambut asli kode user
  // TIDAK disentuh (mereka ada di beforeMeshes).
  const newMeshes = [];
  group.traverse((o) => { if (o.isMesh && !beforeMeshes.has(o)) newMeshes.push(o); });
  const byParentMat = new Map();
  for (const m of newMeshes) {
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    const key = (m.parent ? m.parent.uuid : 'root') + '|' + (mat ? mat.uuid : 'nomat');
    if (!byParentMat.has(key)) byParentMat.set(key, { parent: m.parent, mat, list: [] });
    byParentMat.get(key).list.push(m);
  }
  let mergedCount = 0;
  for (const { parent, mat, list } of byParentMat.values()) {
    if (list.length < 2) continue; // satu mesh saja, tidak perlu di-merge
    const pos = [], norm = [], uv = [], idx = [];
    let base = 0, hasUV = false;
    for (const m of list) {
      m.updateMatrix();
      const geo = m.geometry.clone().applyMatrix4(m.matrix);
      const p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        pos.push(p.getX(i), p.getY(i), p.getZ(i));
        norm.push(n.getX(i), n.getY(i), n.getZ(i));
        if (u) { uv.push(u.getX(i), u.getY(i)); hasUV = true; }
      }
      const ix = geo.getIndex();
      for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + base);
      base += p.count;
      geo.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setIndex(idx);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    if (hasUV) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const merged = new THREE.Mesh(g, mat);
    merged.castShadow = false; merged.receiveShadow = false;
    for (const m of list) { parent.remove(m); m.geometry.dispose(); }
    parent.add(merged);
    mergedCount++;
    console.log('[kira-baru] merge strands: ' + list.length + ' mesh -> 1 (mat #' + (mat && mat.color ? mat.color.getHexString() : '?') + ')');
  }

  // --- ukur: tinggi total + kepala ASLI (10086 verts) ---
  group.updateMatrixWorld(true);
  const fullBox = new THREE.Box3().setFromObject(group, true);
  const totalHeight = fullBox.max.y - fullBox.min.y;
  let headMesh = null;
  group.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    if (o.geometry.attributes.position.count === 10086) headMesh = o;
  });
  let headY = totalHeight * 0.88, headRadius = 0.14, headHeight = 0;
  if (headMesh) {
    const b = new THREE.Box3().setFromObject(headMesh, true);
    const c = b.getCenter(new THREE.Vector3());
    const s = b.getSize(new THREE.Vector3());
    headY = c.y; headRadius = Math.max(s.x, s.y, s.z) / 2; headHeight = s.y;
  }
  let meshCount = 0;
  group.traverse((o) => { if (o.isMesh) meshCount++; });
  console.log('[kira-baru] meshes=' + meshCount + ' (baru: ' + newMeshes.length + ' helai -> ' + mergedCount + ' merged, lama dihapus: ' + oldDeleted + ')' +
    ' totalH=' + totalHeight.toFixed(3) +
    ' bboxY=[' + fullBox.min.y.toFixed(3) + ',' + fullBox.max.y.toFixed(3) + ']' +
    ' headH=' + headHeight.toFixed(3) +
    ' headRatio=1/' + (totalHeight / headHeight).toFixed(2) +
    ' headC=(' + headY.toFixed(3) + ')');
  return {
    group,
    headY,
    headRadius,
    totalHeight,
    headHeight,
    meshCount,
    updateFn: (dt, time, mode, spd) => kira.userData.update(dt, { mode, speed: spd, elapsed: time }),
  };
}
window.buildKiraBaru = buildKiraBaru;
