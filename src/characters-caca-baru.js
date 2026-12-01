// ============================================================
// characters-caca-baru.js — ADAPTER Caca BARU (FIX 10, dikunci user
// 2026-12-01 06:02 WIB "lock caca"). Dibangun OTOMATIS oleh
// /tmp/build_caca_hybrid.py dari dev-harness/caca-baru.html — JANGAN
// edit manual, edit harness lalu jalankan ulang scriptnya.
// Kode fix diekstrak VERBATIM dari harness (fixCacaBaru + FIX 8 +
// FIX 9 + FIX 10 + FIX 10b..10i + FIX 11 + FIX 12). File user
// game/src/caca-baru/character-caca-baru.js TIDAK diubah.
// buildCacaBaru(THREE) -> { group, headY, headRadius, totalHeight,
//   headHeight, meshCount, updateFn }.
// Merge helai: 342 helai tengah (fix 8/9/10) digabung per material
// jadi beberapa mesh — geometri/vertex SAMA PERSIS, render identik,
// kuncir (twin-tail) TIDAK disentuh.
// ============================================================
function buildCacaBaru(THREE) {
  if (typeof window === 'undefined' || typeof window.__cacaBaruCreate !== 'function') {
    throw new Error('caca-baru belum dimuat (tambah <script src="src/caca-baru/character-caca-baru.js"> + capture window.__cacaBaruCreate di index.html)');
  }
  const caca = window.__cacaBaruCreate(THREE);
  const group = caca.group;

  // --- catat mesh yang sudah ada SEBELUM fix (supaya merge nanti hanya
  // menyentuh helai BARU yang dibuat fix, bukan rambut asli kode user) ---
  const beforeMeshes = new Set();
  group.traverse((o) => { if (o.isMesh) beforeMeshes.add(o); });

  function fixCacaBaru(caca) {
    const logs = [];
    const group = caca.group;

    // helper: reshape tube geometry ring-by-ring (pola kira-baru)
    function reshapeTube(geo, tubularSegs, radialSegs, fn) {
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
    }

    // --- klasifikasi mesh ---
    const bangs = [], tailLocks = [], bowGroups = new Set(), eyePivots = new Set();
    let capMesh = null, collarMesh = null;
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const hex = m && m.color ? m.color.getHex() : -1;
      const n = o.geometry.attributes.position.count;
      if (n === 209 && (hex === 0x9c785e || hex === 0xb38d71)) bangs.push(o);
      else if (n === 231 && (hex === 0x9c785e || hex === 0xb38d71)) tailLocks.push(o);
      else if (hex === 0xf7d060 && o.parent) bowGroups.add(o.parent);
      else if (n === 667 && hex === 0xffffff && o.parent) eyePivots.add(o.parent);
      else if (n === 1485 && hex === 0x9c785e) capMesh = o;
      else if (n === 561 && hex === 0xf5cf60) collarMesh = o;
    });

    // 1) RAMBUT: putihkan warna material supaya tekstur milk-tea tampil
    const hairMats = new Set();
    group.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m && m.color && (m.color.getHex() === 0x9c785e || m.color.getHex() === 0xb38d71)) {
        hairMats.add(m);
      }
    });
    hairMats.forEach((m) => { m.color.setHex(0xffffff); });
    logs.push('hair mats whitened=' + hairMats.size);

    // 2) PITA: skala bowGroup x0,65 (simpul tetap di tempat)
    bowGroups.forEach((g) => { g.scale.setScalar(0.65); });
    logs.push('bows scaled=' + bowGroups.size);

    // 3) PONI: stagger ujung (tengah lebih pendek, lengkung halus) + kipas
    let bangsFixed = 0;
    bangs.forEach((b, bi) => {
      const geo = b.geometry;
      const pos = geo.attributes.position;
      let cx0 = 0;
      for (let j = 0; j < 11; j++) cx0 += pos.getX(j);
      cx0 /= 11;
      const spread = Math.min(1, Math.abs(cx0) / 0.28);
      const stag = 0.008 * (1 - spread * spread) + 0.002 * Math.sin(bi * 2.3);
      const fan = 0.005 * Math.sign(cx0 || 1) * spread;
      reshapeTube(geo, 18, 10, (i, nRings, c, s) => {
        if (i < 14) return null;
        const k = (i - 13) / 5;
        const nc = c.clone();
        nc.y += stag * k;
        nc.x += fan * k;
        return { center: nc, scale: 1 };
      });
      bangsFixed++;
    });
    logs.push('bangs staggered=' + bangsFixed);

    // 4) TWIN-TAIL: tebelin helai (x1,3) + tumpulkan ujung
    let tailsFixed = 0;
    tailLocks.forEach((t) => {
      reshapeTube(t.geometry, 20, 10, (i, nRings, c, s, centers, spreads) => {
        if (i >= 3 && i <= 18) return { center: c, scale: 1.3 };
        if (i >= 19) {
          const s10 = spreads[10] || s;
          const target = 0.45 * s10;
          const sc = Math.min(6, Math.max(1, target / Math.max(s, 1e-4)));
          return { center: c, scale: sc };
        }
        return null;
      });
      tailsFixed++;
    });
    logs.push('tail locks thickened=' + tailsFixed);

    // 5) CAP: pipihkan (y x0,90) + naikkan posisi supaya puncak tetap
    //    menutupi kepala. CATATAN: percobaan pertama (y x0,82 tanpa naik)
    //    bikin BOTAK di ubun-ubun (puncak cap 1,79 jatuh DI BAWAH puncak
    //    kepala 1,831 — kulit kepala kelihatan di view 3/4). Dengan y x0,90
    //    + posisi naik 0,03, puncak cap ~1,847 (di atas kepala 1,831) dan
    //    penampang cap di y 1,80 (~0,213) masih menutupi kepala (~0,146).
    if (capMesh) {
      capMesh.scale.y = 0.90;
      capMesh.position.y += 0.03;
      logs.push('cap flattened+raised');
    } else logs.push('cap NOT FOUND');

    // 6) MATA: pivot diskala x1,15 (lebih besar, warna coklat tetap)
    eyePivots.forEach((p) => { p.scale.setScalar(1.15); });
    logs.push('eye pivots scaled=' + eyePivots.size);

    // 7) KERAH: pipihkan (y x0,8)
    if (collarMesh) { collarMesh.scale.y = 0.8; logs.push('collar flattened'); }
    else logs.push('collar NOT FOUND');

    console.log('[caca-baru-fix] ' + logs.join(' | '));
  }

  // --- FIX 8 (user 04:50-04:51 WIB): RAMBUT DARI TENGAH, RAPAT SAMPAI PINGGIR ---
  // User: rambut "jarang-jarang" -> helai dibuat DARI TENGAH (belah tengah /
  // ubun-ubun) menyebar ke segala arah; "lanjut kepinggir smpai nutupin yg
  // coklat" -> sebarkan ke samping sampai cap coklat halus ketutup;
  // "poni depannya rambut helainya melewati yg coklat2" -> helai poni dari
  // tengah menumpang DI ATAS (lebih ke depan + sedikit lebih panjang dari)
  // lapisan poni coklat lama, jadi poni berlapis. Poni tetap berakhir di atas
  // alis (alis di y ~0,066 hairGroup) supaya mata tetap kelihatan penuh.
  // Runtime-only; file user TIDAK diubah. Muka tetap bulat chibi (instruksi
  // muka V-shape itu buat KIRA, BUKAN Caca). Helai baru castShadow=false
  // (pelajaran dari transplant Kira: helai di atas muka jangan melempar
  // bayangan ke muka).
  function fixCacaHairFromCenter(caca) {
    const group = caca.group;
    // cari hairGroup = parent cap (1485 verts) + kumpulkan material rambut
    // (sudah diputihkan fix 1, warnanya 0xffffff tapi map milk-tea tetap ada)
    let hairGroup = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) hairGroup = o.parent;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup || !hairMats.length) {
      console.log('[caca-baru] fix8 FAILED hairGroup=' + !!hairGroup + ' mats=' + hairMats.length);
      return;
    }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];

    // tapered tube builder (replikasi loft createTaperedHairLock kode user,
    // radial 8 supaya ringan; 17 ring x 9 = 153 verts per helai)
    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let j = 0; j <= rad; j++) {
          const a = (j / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(j / rad, t);
        }
      }
      for (let j = 1; j <= segs; j++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (j - 1) + (i - 1), b = (rad + 1) * j + (i - 1);
        const c = (rad + 1) * j + i, d = (rad + 1) * (j - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }

    // pseudo-random deterministik (hasil stabil antar render)
    let seed = 1234567;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }

    let added = 0;
    function addStrand(root, mid, tip, r0, mat) {
      hairGroup.add(makeStrand([root, mid, tip], r0, 0.003, mat));
      added++;
    }
    // akar di ubun-ubun: puncak cap setelah fix 5 ada di y ~0,397, jadi akar
    // di y ~0,385 (di permukaan cap) dengan jitter kecil supaya tidak
    // menumpuk di satu titik (anti "landak").
    function rootPt() {
      return new THREE.Vector3(j(0.03), 0.385 + j(0.008), 0.01 + j(0.02));
    }

    // (a) PONI DARI TENGAH — 18 helai, akar di ubun-ubun, menyebar ke dahi,
    //     menumpang DI DEPAN lapisan poni coklat lama (mid/tip z lebih negatif
    //     dari poni lama), ujung 0,085-0,12 (di atas alis 0,066).
    for (let i = 0; i < 18; i++) {
      const f = i / 17; // 0 kiri -> 1 kanan
      const tx = -0.27 + 0.54 * f + j(0.012);
      const edge = Math.abs(tx) / 0.27;
      const tipY = 0.115 - 0.022 * edge + j(0.006); // tengah ~0,115, tepi ~0,093
      const root = rootPt();
      const mid = new THREE.Vector3(tx * 0.55 + j(0.01), 0.27 + j(0.015), -0.375 - 0.015 * (1 - edge) + j(0.008));
      const tip = new THREE.Vector3(tx, tipY, -0.375 + j(0.01));
      addStrand(root, mid, tip, 0.023 + rnd() * 0.006, i % 2 ? hlMat : mainMat);
    }

    // (b) SISI — 12 helai per sisi, dari tengah ke pipi/samping, melewati
    //     dekat anchor twin-tail (+-0,345, 0,155) supaya pangkal tail nyambung.
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 12; i++) {
        const f = i / 11; // 0 depan -> 1 belakang
        const tipY = 0.14 - 0.30 * f + j(0.02);
        const tipZ = -0.16 + 0.30 * f + j(0.02);
        const root = rootPt();
        // mid digeser ke belakang (+z) + sedikit ke luar supaya helai lewat
        // DI BELAKANG pita kuning (pita di x ~+-0,37, y ~0,17, z ~-0,01),
        // bukan menutupi pita dari depan.
        const mid = new THREE.Vector3(side * (0.38 + rnd() * 0.03), 0.24 - 0.06 * f + j(0.015), -0.01 + 0.10 * f + j(0.015));
        const tip = new THREE.Vector3(side * (0.37 + rnd() * 0.03), tipY, tipZ);
        addStrand(root, mid, tip, 0.021 + rnd() * 0.005, i % 2 ? mainMat : hlMat);
      }
    });

    // (c) BELAKANG — 16 helai, dari tengah ke tengkuk, menutupi back shell.
    for (let i = 0; i < 16; i++) {
      const f = i / 15;
      const tx = -0.26 + 0.52 * f + j(0.015);
      const tipY = -0.06 - 0.16 * Math.abs(Math.sin(f * Math.PI)) + j(0.02);
      const root = rootPt();
      const mid = new THREE.Vector3(tx * 0.6 + j(0.012), 0.20 + j(0.015), 0.355 + j(0.01));
      const tip = new THREE.Vector3(tx, tipY, 0.36 + j(0.012));
      addStrand(root, mid, tip, 0.022 + rnd() * 0.005, i % 2 ? hlMat : mainMat);
    }

    window.__cacaFix8Strands = added;
    console.log('[caca-baru] fix8 center strands added=' + added + ' (poni 18 + sisi 24 + belakang 16)');
  }

  // --- FIX 9 (user 04:57-04:58 WIB): RAMBUT DITAMBAH TERUS + KERAH DIKECILIN ---
  // User 04:57 WIB: "tambhain trus yg di leher kecilin itu ya yg hodi" —
  // (1) TAMBAH helai rambut dari tengah (di atas 58 helai FIX 8); (2) KERAH
  // HOODIE di leher DIKECILIN (sekarang cincin donat tebal).
  // User 04:58 WIB: "tambahin trus rambut caca" — tambah LAGI, jauh lebih
  // lebat/bervolume. User 04:58 WIB: "yg di kuncir jngn di otak atik" —
  // KUNCIR (twin-tail) JANGAN DIUBAH SAMA SEKALI: mesh tail (231 verts)
  // tidak disentuh, dan helai baru TIDAK BOLEH menyentuh/masuk ke volume
  // kuncir (tail locks dunia: x +-0,325..0,68, y 1,24..1,70). Helai sisi
  // baru dibuat PENDEK (ujung di atas anchor kuncir, |x| <= 0,34, z ke
  // depan) supaya jelas tidak menyentuh kuncir; helai sisi di-routing
  // lewat BELAKANG pita kuning (seperti FIX 8) dan tidak menutupi pita.
  // Anti-nyatu (pelajaran Kira): radius tube TIDAK digemukkan (0,017-0,023,
  // lebih kecil dari FIX 8), helai baru di-offset setengah langkah di
  // antara helai FIX 8, jitter kedalaman akar/mid, warna dikontrasin
  // (main/hl + varian gelap clone 0xcfcfcf) supaya tetap berhelai 3D
  // dengan celah/naungan antar helai, bukan massa padat.
  // Runtime-only; file user TIDAK diubah. Muka tetap bulat chibi.
  function fixCacaFix9(caca) {
    const group = caca.group;
    let hairGroup = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) hairGroup = o.parent;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup || !hairMats.length) {
      console.log('[caca-baru] fix9 FAILED hairGroup=' + !!hairGroup + ' mats=' + hairMats.length);
      return;
    }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf); // ~19% lebih gelap -> kontras antar helai

    // tapered tube builder (sama seperti FIX 8)
    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let j = 0; j <= rad; j++) {
          const a = (j / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(j / rad, t);
        }
      }
      for (let j = 1; j <= segs; j++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (j - 1) + (i - 1), b = (rad + 1) * j + (i - 1);
        const c = (rad + 1) * j + i, d = (rad + 1) * (j - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }

    let seed = 987654321;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }

    let added = 0;
    function addStrand(root, mid, tip, r0, mat) {
      hairGroup.add(makeStrand([root, mid, tip], r0, 0.003, mat));
      added++;
    }
    function rootPt() {
      return new THREE.Vector3(j(0.035), 0.385 + j(0.01), 0.01 + j(0.025));
    }

    // (a) PONI +24 — setengah langkah di antara 18 helai FIX 8, 2 lapis:
    //     lapis depan (genap, z -0,39, ujung 0,10-0,12) + lapis belakang
    //     (ganjil, z -0,365, ujung 0,115-0,13). Ujung tetap di atas alis 0,066.
    for (let i = 0; i < 24; i++) {
      const f = (i + 0.5) / 24;
      const tx = -0.27 + 0.54 * f + j(0.01);
      const edge = Math.abs(tx) / 0.27;
      const front = i % 2 === 0;
      const tipY = (front ? 0.112 : 0.124) - 0.02 * edge + j(0.005);
      const root = rootPt();
      const mid = new THREE.Vector3(tx * 0.55 + j(0.01), 0.27 + j(0.015),
        (front ? -0.39 : -0.365) + j(0.007));
      const tip = new THREE.Vector3(tx, tipY, (front ? -0.39 : -0.372) + j(0.008));
      addStrand(root, mid, tip, 0.017 + rnd() * 0.005, pickMat(i));
    }

    // (b) SISI +28 (14 per sisi) — PENDEK, membingkai pipi, JAUH dari kuncir:
    //     ujung local y 0,02..0,12 (di bawah anchor kuncir 0,155) TAPI
    //     |x| <= 0,34 (di dalam anchor x 0,345) dan z ke depan (-0,05..-0,20),
    //     jadi helai menggantung di sisi PIPI; kuncir menyebar ke LUAR
    //     (x 0,33..0,68) dan ke belakang, jadi tidak bersentuhan. Mid di
    //     depan pita (z -0,08..-0,18) tapi x <= 0,34 < x pita 0,37, jadi
    //     tidak menutupi pita.
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 14; i++) {
        const f = i / 13; // 0 depan -> 1 belakang
        const tipY = 0.12 - 0.10 * f + j(0.015);
        const tipZ = -0.20 + 0.15 * f + j(0.015);
        const root = rootPt();
        const mid = new THREE.Vector3(side * (0.30 + 0.03 * f + rnd() * 0.02),
          0.26 - 0.08 * f + j(0.015), -0.10 - 0.08 * f + j(0.012));
        const tip = new THREE.Vector3(side * (0.31 + rnd() * 0.03), tipY, tipZ);
        addStrand(root, mid, tip, 0.018 + rnd() * 0.005, pickMat(i));
      }
    });

    // (c) BELAKANG +20 — setengah langkah di antara 16 helai FIX 8.
    for (let i = 0; i < 20; i++) {
      const f = (i + 0.5) / 20;
      const tx = -0.26 + 0.52 * f + j(0.012);
      const tipY = -0.05 - 0.17 * Math.abs(Math.sin(f * Math.PI)) + j(0.018);
      const root = rootPt();
      const mid = new THREE.Vector3(tx * 0.6 + j(0.012), 0.20 + j(0.015), 0.35 + j(0.01));
      const tip = new THREE.Vector3(tx, tipY, 0.355 + j(0.012));
      addStrand(root, mid, tip, 0.018 + rnd() * 0.005, pickMat(i));
    }

    // (d) KERAH: tipiskan tube torus (k=0,55) ke arah centerline R~0,128.
    //     Diagnosa probe: torus geometri R~0,13, tube r~0,087, outer
    //     diameter dunia 0,434, tinggi 0,145, inner hole 0,042 << leher
    //     0,095 (kerah menelan leher -> kebaca donat/ban). Setelah k=0,55:
    //     outer ~0,355, tinggi dunia ~0,077, inner ~0,082 (menempel leher
    //     0,095 dengan embed 0,013 -> tetap nyambung, tidak melayang).
    //     Puncak kerah 1,053+0,038=1,091, tepat di bawah dagu 1,099.
    //     Bawah kerah 1,015, masih menutupi ujung tali serut (1,026) dan
    //     menempel hoodie (sampai 1,066).
    let collarMesh = null;
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 561 && m && m.color && m.color.getHex() === 0xf5cf60) collarMesh = o;
    });
    if (collarMesh) {
      const pos = collarMesh.geometry.attributes.position;
      const R = 0.128, K = 0.55;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const rl = Math.hypot(x, z);
        if (rl < 1e-6) continue;
        const cx = x / rl * R, cz = z / rl * R;
        pos.setXYZ(i, cx + (x - cx) * K, y * K, cz + (z - cz) * K);
      }
      pos.needsUpdate = true;
      collarMesh.geometry.computeVertexNormals();
      collarMesh.geometry.computeBoundingBox();
      collarMesh.geometry.computeBoundingSphere();
      console.log('[caca-baru] fix9 collar thinned k=0.55');
    } else {
      console.log('[caca-baru] fix9 collar NOT FOUND');
    }

    window.__cacaFix9Strands = added;
    console.log('[caca-baru] fix9 extra strands added=' + added + ' (poni 24 + sisi 28 + belakang 20)');
  }

  // --- FIX 10 (user 05:03-05:06 WIB): MANGKOK -> RATAIN + FUKLIN COKLAT + KEPALA KECIL + BADAN SESUAI + TANGAN DIKIT ---
  // User 05:03 WIB: "kek mangkok" — rambut kebaca seperti mangkok (helm bulat
  // merata). User 05:04 WIB: "ratain" — puncak rambut diratain/datarin, jangan
  // mengembung bulat. User 05:04 WIB: "jdi rambut helainya di fuklin di coklt
  // itu depan belakng" — helai menutupi PENUH lapisan coklat depan + belakang.
  // User 05:05 WIB: "sampe tutupi coklat di kepala itu rambutnyaaaa" —
  // penegasan: rambut menutupi penuh coklat di kepala (depan, samping,
  // belakang, atas), tidak ada lagi coklat halus kelihatan.
  // User 05:06 WIB: "tangan caca kcilin dikit" — tangan dikecilin DIKIT.
  // User 05:06 WIB: "kepalanya kecilin" + "sesuain bntuk badan" — kepala
  // dikecilin (tetap bulat chibi, BUKAN V-shape — V-shape itu buat Kira),
  // badan disesuaikan bentuknya supaya serasi dengan kepala yang baru.
  // Larangan tetap: kuncir JANGAN diotak-atik (231-vert tail locks tidak
  // disentuh; helai baru tidak masuk volume kuncir). Pita kuning tetap
  // kelihatan, kerah hoodie kecil tetap, muka tetap bulat chibi.
  // Runtime-only; file user TIDAK diubah.
  function fixCacaFix10(caca) {
    const group = caca.group;
    let hairGroup = null, capMesh = null, backShell = null, headMesh = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485) { capMesh = o; if (o.parent) hairGroup = o.parent; }
      if (n === 1073) backShell = o;
      if (n === 3185) headMesh = o;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup || !headMesh) {
      console.log('[caca-baru] fix10 FAILED hairGroup=' + !!hairGroup + ' head=' + !!headMesh);
      return;
    }
    const headGroup = headMesh.parent;
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 555123;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    // permukaan cap (hairGroup-local) di titik (x,z): kepala bola r 0,365
    // + offset cap ~0,018. Dipakai supaya akar/mid helai baru duduk TEPAT
    // di permukaan cap (tidak melayang, tidak tenggelam).
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }

    // --- (a) RATAIN: pipihkan puncak cap + back shell + helai lama ---
    // Cap/back shell: kompres offset dari permukaan kepala x0,45 (puncak
    // cap 0,388 -> ~0,375, tetap di atas kulit 0,365). Helai lama
    // (153-vert FIX 8/9 + 209-vert locks asli): y>0,30 dikompres x0,55
    // (puncak helai 0,411 -> 0,361). Kuncir 231 TIDAK disentuh.
    function flattenCap(mesh) {
      const pos = mesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const r2 = x * x + z * z;
        if (r2 >= 0.365 * 0.365) continue;
        const headY = Math.sqrt(0.365 * 0.365 - r2);
        if (y > headY + 0.004) {
          let ny = headY + (y - headY) * 0.45;
          if (ny < headY + 0.005) ny = headY + 0.005;
          pos.setY(i, ny);
        }
      }
      pos.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingBox();
      mesh.geometry.computeBoundingSphere();
    }
    function flattenTop(mesh, thresh, k) {
      const pos = mesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        if (y > thresh) pos.setY(i, thresh + (y - thresh) * k);
      }
      pos.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingBox();
      mesh.geometry.computeBoundingSphere();
    }
    if (capMesh) flattenCap(capMesh);
    if (backShell) flattenCap(backShell);
    let flatCount = 0;
    hairGroup.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      if (n === 153 || n === 209) { flattenTop(o, 0.30, 0.55); flatCount++; }
    });
    console.log('[caca-baru] fix10 flattened strands/locks=' + flatCount);

    // --- (b) HELAI BARU: tutup coklat penuh + pecah siluet mangkok ---
    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0;
    function addStrand(root, mid, tip, r0, mat) {
      hairGroup.add(makeStrand([root, mid, tip], r0, 0.003, mat));
      added++;
    }
    // akar tersebar lebar di atas cap (duduk di permukaan cap via capY)
    function rootOnCap() {
      const x = j(0.16), z = j(0.13);
      return new THREE.Vector3(x, capY(x, z) + 0.004, z);
    }
    // (b1) MAHKOTA +20: menutupi cap, akar tersebar, ujung mengipas ke
    // segala arah, mid menempel cap (datar, tidak mengembung). Ujung
    // samping dibatasi |x|<=0,32 supaya jauh dari kuncir.
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + j(0.15);
      const r = 0.28 + rnd() * 0.10;
      let tx = Math.sin(a) * r;
      let tz = Math.cos(a) * r * 0.95;
      tx = THREE.MathUtils.clamp(tx, -0.32, 0.32);
      let tipY;
      if (tz < -0.12) tipY = 0.10 + rnd() * 0.04;       // depan -> dahi
      else if (tz > 0.12) tipY = -0.05 - rnd() * 0.10;  // belakang -> tengkuk
      else tipY = 0.05 + rnd() * 0.10;                  // samping -> pipi
      const root = rootOnCap();
      const mx = tx * 0.55, mz = tz * 0.55;
      const mid = new THREE.Vector3(mx + j(0.015), capY(mx, mz) + 0.012, mz + j(0.015));
      const tip = new THREE.Vector3(tx, tipY, tz);
      addStrand(root, mid, tip, 0.018 + rnd() * 0.005, pickMat(i));
    }
    // (b2) PONI lapis ke-3 +14: ujung SANGAT bervariasi (0,085-0,135) untuk
    // memecah garis lurus tepi poni; 3 lapis kedalaman. Tetap di atas alis.
    for (let i = 0; i < 14; i++) {
      const f = (i + 0.5) / 14;
      const tx = -0.26 + 0.52 * f + j(0.012);
      const edge = Math.abs(tx) / 0.26;
      const layer = i % 3;
      const zBase = -0.375 - layer * 0.014;
      const tipY = 0.085 + rnd() * 0.05 - 0.015 * edge;
      const root = rootOnCap();
      const mx = tx * 0.55, mz = zBase * 0.55;
      const mid = new THREE.Vector3(mx + j(0.01), capY(mx, mz) + 0.01, mz + j(0.007));
      const tip = new THREE.Vector3(tx, tipY, zBase + j(0.008));
      addStrand(root, mid, tip, 0.017 + rnd() * 0.005, pickMat(i));
    }
    // (b3) BELAKANG +14: lebih panjang (tutup back shell sampai tengkuk),
    // ujung flip keluar (z lebih besar dari mid).
    for (let i = 0; i < 14; i++) {
      const f = (i + 0.5) / 14;
      const tx = -0.25 + 0.50 * f + j(0.012);
      const tipY = -0.10 - rnd() * 0.15;
      const root = rootOnCap();
      const mid = new THREE.Vector3(tx * 0.6 + j(0.012), 0.18 + j(0.015), 0.33 + j(0.01));
      const tip = new THREE.Vector3(tx, tipY, 0.40 + j(0.015));
      addStrand(root, mid, tip, 0.018 + rnd() * 0.005, pickMat(i));
    }
    // (b4) SISI aksen +8 (4 per sisi): ujung flip keluar (x lebih besar
    // dari mid), panjang bervariasi; |x|<=0,32, ujung y>=0,02, z ke depan,
    // routing belakang pita — JAUH dari kuncir.
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 4; i++) {
        const tipY = 0.10 - i * 0.025 + j(0.012);
        const tipZ = -0.14 + i * 0.05 + j(0.012);
        const root = rootOnCap();
        const mid = new THREE.Vector3(side * (0.26 + rnd() * 0.02), 0.25 - i * 0.02 + j(0.012), -0.06 - i * 0.02 + j(0.01));
        const tip = new THREE.Vector3(side * (0.315 + rnd() * 0.005), tipY, tipZ);
        addStrand(root, mid, tip, 0.017 + rnd() * 0.005, pickMat(i));
      }
    });
    window.__cacaFix10Strands = added;
    console.log('[caca-baru] fix10 new strands added=' + added + ' (mahkota 20 + poni 14 + belakang 14 + sisi 8)');

    // --- (c) KEPALA KECILIN: scale headGroup x0,88 (tetap bulat chibi) ---
    // Semua isi kepala (kepala, muka, mata, rambut, kuncir, pita) ikut
    // mengecil proporsional, bentuk tidak berubah. Leher dipanjangin
    // sedikit (scale.y 1,2) supaya tetap nyambung ke kerah.
    let neckMesh = null;
    headGroup.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 112 && m && m.color && m.color.getHex() === 0xffe6d5 && Math.abs(o.position.y - 0.02) < 0.01) neckMesh = o;
    });
    headGroup.scale.setScalar(0.88);
    if (neckMesh) neckMesh.scale.y = 1.2;
    console.log('[caca-baru] fix10 head scaled 0.88, neck found=' + !!neckMesh);

    // --- (d) KERAH: ikut leher yang menipis (x/z x0,90) supaya tidak longgar ---
    let collarMesh = null;
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 561 && m && m.color && m.color.getHex() === 0xf5cf60) collarMesh = o;
    });
    if (collarMesh) collarMesh.scale.set(0.90, 1, 0.90);

    // --- (e) BADAN SESUAI: rampingin badan sedikit (x/z) supaya serasi ---
    // mesh.scale (bukan geometri) supaya pivot tetap di sumbu tengah.
    function slim(o, sx, sz) { o.scale.x *= sx; o.scale.z *= sz; }
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const hex = m && m.color ? m.color.getHex() : -1;
      const b = new THREE.Box3().setFromObject(o, true);
      const cy = (b.max.y + b.min.y) / 2;
      if (n === 493 && hex === 0xf5cf60) slim(o, 0.95, 0.95);        // torso hoodie
      else if (n === 429 && hex === 0xe3b846) slim(o, 0.95, 0.95);   // hem
      else if ((n === 475 || n === 377) && hex === 0xe3b846) slim(o, 0.95, 0.95); // hood belakang
      else if (n === 323 && hex === 0xf5cf60) slim(o, 0.95, 0.95);   // bahu
      else if (n === 112 && hex === 0xf5cf60) slim(o, 0.95, 0.95);   // lengan
      else if (n === 273 && hex === 0xe3b846) slim(o, 0.95, 0.95);   // cuff lengan
      else if (n === 172 && hex === 0x3b4252) slim(o, 0.96, 0.96);   // rok
      else if (n === 24 && hex === 0x3b4252) { o.position.x *= 0.96; o.position.z *= 0.96; slim(o, 0.96, 0.96); } // lipit rok
      else if (n === 112 && hex === 0xffe6d5 && cy < 0.6) slim(o, 0.97, 0.97); // kaki (bukan leher cy~1,1)
      else if (n === 112 && hex === 0xf8fafc) slim(o, 0.97, 0.97);   // kaos kaki
      else if (n === 231 && hex === 0xf8fafc) slim(o, 0.97, 0.97);   // cuff kaos kaki
      else if (n === 578 && hex === 0xf5cf60) slim(o, 0.97, 0.97);   // sepatu
      else if (n === 221 && hex === 0xffffff) slim(o, 0.97, 0.97);   // ujung sepatu
      else if (n === 24 && hex === 0xffffff) slim(o, 0.97, 0.97);    // sol sepatu
      else if (n === 996 && hex === 0xe3b846) slim(o, 0.95, 0.95);   // kantong
      else if (n === 348 && hex === 0xfff0b3) slim(o, 0.95, 0.95);   // bintang kantong
    });

    // --- (f) TANGAN DIKIT: telapak + jari sedikit lebih kecil ---
    // Telapak (130) + thenar (143): scale (0,90, 0,95, 0,90). Segmen jari
    // (286, 20): scale (0,88, 1, 0,88) — lebih tipis, PANJANG TETAP.
    // Pangkal jari (baseJoint): position.x x0,92 supaya jari tetap di atas
    // telapak yang menyempit.
    let handN = 0;
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const hex = m && m.color ? m.color.getHex() : -1;
      if (hex !== 0xffe6d5) return;
      if (n === 130) { o.scale.set(0.90, 0.95, 0.90); handN++; }
      else if (n === 143) { o.scale.set(0.90, 0.95, 0.90); handN++; }
      else if (n === 286) {
        o.scale.set(0.88, 1, 0.88);
        const par = o.parent;
        if (par && par.isGroup) {
          let hasMidChild = false;
          par.children.forEach((ch) => { if (ch.isGroup) hasMidChild = true; });
          if (hasMidChild && par.position.x !== 0) par.position.x *= 0.92;
        }
        handN++;
      }
    });
    console.log('[caca-baru] fix10 hands touched=' + handN + ' (telapak 2 + thenar 2 + jari 20 = 24)');
  }

  // --- FIX 10b (iterasi setelah baca render FIX 10): tutup pita coklat di belakang + samping, rapikan puncak ---
  // Temuan dari render: (1) pita coklat halus masih kelihatan sebagai strip
  // horizontal di belakang kepala (back shell di antara helai mahkota dan
  // helai belakang) dan di sisi atas (3/4); (2) akar helai mahkota sedikit
  // menonjol seperti duri kecil di puncak. Perbaikan: (a) pipihkan lagi
  // puncak helai (y>0,355 x0,4) supaya akar tidak menonjol; (b) +16 helai
  // belakang lapis ke-2 (setengah langkah di antara helai belakang FIX 10)
  // menutupi strip belakang; (c) +8 helai sisi atas (4 per sisi) menutupi
  // strip samping — tetap di belakang pita, jauh dari kuncir (|x|<=0,32).
  function fixCacaFix10b(caca) {
    const group = caca.group;
    let hairGroup = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) hairGroup = o.parent;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup) { console.log('[caca-baru] fix10b FAILED'); return; }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 777001;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }

    // (a) pipihkan lagi puncak helai (153 + 209): y>0,355 x0,4
    let flatN = 0;
    hairGroup.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      if (n !== 153 && n !== 209) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        if (y > 0.355) pos.setY(i, 0.355 + (y - 0.355) * 0.4);
      }
      pos.needsUpdate = true;
      o.geometry.computeVertexNormals();
      o.geometry.computeBoundingBox();
      o.geometry.computeBoundingSphere();
      flatN++;
    });

    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0;
    function addStrand(root, mid, tip, r0, mat) {
      hairGroup.add(makeStrand([root, mid, tip], r0, 0.003, mat));
      added++;
    }
    function rootOnCap() {
      const x = j(0.14), z = j(0.11);
      return new THREE.Vector3(x, capY(x, z) + 0.004, z);
    }
    // (b) BELAKANG lapis ke-2 +16: setengah langkah di antara 14 helai
    // belakang FIX 10, ujung -0,08..-0,22 (tutup strip tengah belakang).
    for (let i = 0; i < 16; i++) {
      const f = (i + 0.25) / 16;
      const tx = -0.25 + 0.50 * f + j(0.01);
      const tipY = -0.08 - rnd() * 0.14;
      const root = rootOnCap();
      const mid = new THREE.Vector3(tx * 0.6 + j(0.012), 0.17 + j(0.015), 0.335 + j(0.01));
      const tip = new THREE.Vector3(tx, tipY, 0.395 + j(0.012));
      addStrand(root, mid, tip, 0.018 + rnd() * 0.005, pickMat(i));
    }
    // (c) SISI atas +8 (4 per sisi): tutup strip samping atas, ujung
    // y 0,12-0,22, x<=0,32, z -0,02..+0,12, di belakang pita.
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 4; i++) {
        const tipY = 0.22 - i * 0.035 + j(0.012);
        const tipZ = -0.02 + i * 0.05 + j(0.012);
        const root = rootOnCap();
        const mid = new THREE.Vector3(side * (0.27 + rnd() * 0.02), 0.27 - i * 0.015 + j(0.012), 0.02 + i * 0.03 + j(0.01));
        const tip = new THREE.Vector3(side * (0.315 + rnd() * 0.005), tipY, tipZ);
        addStrand(root, mid, tip, 0.017 + rnd() * 0.005, pickMat(i));
      }
    });
    window.__cacaFix10bStrands = added;
    console.log('[caca-baru] fix10b flattened=' + flatN + ' new strands added=' + added + ' (belakang 16 + sisi 8)');
  }

  // --- FIX 10c (iterasi ke-2 setelah baca render FIX 10b): tutup pita coklat ---
  // Probe zona pita belakang (world y 1,35-1,50, z -0,45..-0,25): yang
  // menempati zona itu = back shell (1073) + cap (1485) + 69 helai yang
  // lewat — helai belakang FIX 10/10b menembus cap (tengah z 0,335 <
  // permukaan cap ~0,365) sehingga di ketinggian pita (local y -0,04..+0,05)
  // cuma ujungnya yang keluar, celahnya kebaca sebagai pita halus.
  // Perbaikan: +24 helai "penutup pita" belakang yang MENEMPEL di
  // permukaan kulit/cap (radius 0,39, di luar cap 0,388) lewat 4 titik
  // kurva, +8 helai sisi atas yang menempel di sisi (local y 0,10-0,17,
  // zona pita di view 3/4). Kuncir + pita tidak disentuh.
  function fixCacaFix10c(caca) {
    const group = caca.group;
    let hairGroup = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) hairGroup = o.parent;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup) { console.log('[caca-baru] fix10c FAILED'); return; }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 999331;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }
    // permukaan bola r=0,39 (di luar cap 0,388 + shell): z belakang / x samping
    function shellZ(x, y) { return Math.sqrt(Math.max(0.02, 0.39 * 0.39 - x * x - (y - 0.02) * (y - 0.02))) + 0.006; }
    function shellX(y, z) { return Math.sqrt(Math.max(0.02, 0.39 * 0.39 - z * z - (y - 0.02) * (y - 0.02))) + 0.006; }

    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0;
    function addStrand(points, r0, mat) {
      hairGroup.add(makeStrand(points, r0, 0.003, mat));
      added++;
    }
    function rootOnCap() {
      const x = j(0.14), z = j(0.11);
      return new THREE.Vector3(x, capY(x, z) + 0.004, z);
    }
    // (a) BELAKANG penutup pita +24: 4 titik menempel permukaan r=0,39,
    // x -0,24..0,24 setengah langkah, ujung y -0,10..-0,18 (tutup pita).
    for (let i = 0; i < 24; i++) {
      const f = (i + 0.25) / 24;
      const tx = -0.24 + 0.48 * f + j(0.008);
      const tipY = -0.10 - rnd() * 0.08;
      const root = rootOnCap();
      const p1 = new THREE.Vector3(tx * 0.6 + j(0.01), 0.22 + j(0.01), shellZ(tx * 0.6, 0.22));
      const p2 = new THREE.Vector3(tx, 0.02 + j(0.008), shellZ(tx, 0.02));
      const tip = new THREE.Vector3(tx, tipY, shellZ(tx, tipY));
      addStrand([root, p1, p2, tip], 0.018 + rnd() * 0.005, pickMat(i));
    }
    // (b) SISI atas penutup pita +8 (4 per sisi): menempel sisi r=0,39,
    // y 0,24 -> 0,10-0,16, z -0,02 -> 0,10 (di dalam pita, jauh dari kuncir).
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 4; i++) {
        const tipY = 0.16 - i * 0.02 + j(0.01);
        const tipZ = 0.02 + i * 0.03 + j(0.01);
        const root = rootOnCap();
        const p1 = new THREE.Vector3(side * shellX(0.24, 0.0), 0.24 + j(0.008), 0.0 + j(0.01));
        const tip = new THREE.Vector3(side * shellX(tipY, tipZ), tipY, tipZ);
        addStrand([root, p1, tip], 0.017 + rnd() * 0.005, pickMat(i));
      }
    });
    window.__cacaFix10cStrands = added;
    console.log('[caca-baru] fix10c band-cover strands added=' + added + ' (belakang 24 + sisi 8)');
  }

  // --- FIX 10d (iterasi ke-3 setelah baca render FIX 10c): tutup pita sisi ---
  // Belakang SUDAH ketutup (pita belakang hilang di view belakang). Sisa:
  // pita coklat halus di sisi atas (pelipis, local y 0,10-0,17, x +-0,30-0,36,
  // z -0,05..+0,15) — itu sisi cap yang terbuka di antara helai mahkota dan
  // poni; 4 helai sisi FIX 10c terlalu jarang (lebar total ~0,16) untuk
  // menutup pita ~0,15 x 0,30. Perbaikan: +28 helai penutup pelipis
  // (14 per sisi) menempel permukaan r=0,39, ujung bervariasi y 0,08-0,18,
  // z -0,08..+0,18. Bonus: rapikan 1 helai samping yang menggantung lurus
  // melewati dagu (sisa FIX 8) — jepit ujungnya ke y -0,05.
  function fixCacaFix10d(caca) {
    const group = caca.group;
    let hairGroup = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) hairGroup = o.parent;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup) { console.log('[caca-baru] fix10d FAILED'); return; }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 424242;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }
    function shellX(y, z) { return Math.sqrt(Math.max(0.02, 0.39 * 0.39 - z * z - (y - 0.02) * (y - 0.02))) + 0.006; }

    // (a) jepit helai samping yang menggantung melewati dagu
    let clampN = 0;
    hairGroup.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      if (n !== 153) return;
      const pos = o.geometry.attributes.position;
      let touched = false;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        if (y < -0.05 && Math.abs(x) > 0.28 && Math.abs(z) < 0.25) { pos.setY(i, -0.05); touched = true; }
      }
      if (touched) {
        pos.needsUpdate = true;
        o.geometry.computeVertexNormals();
        o.geometry.computeBoundingBox();
        o.geometry.computeBoundingSphere();
        clampN++;
      }
    });

    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0;
    function rootOnCap() {
      const x = j(0.14), z = j(0.11);
      return new THREE.Vector3(x, capY(x, z) + 0.004, z);
    }
    // (b) PELIPIS penutup pita +28 (14 per sisi): menempel permukaan r=0,39,
    // ujung y 0,08-0,18, z -0,08..+0,18 (tutup pita sisi atas depan-belakang).
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 14; i++) {
        const f = (i + 0.5) / 14;
        const tipY = 0.18 - f * 0.10 + j(0.008);
        const tipZ = -0.08 + f * 0.26 + j(0.01);
        const root = rootOnCap();
        const p1 = new THREE.Vector3(side * shellX(0.24, 0.0), 0.24 + j(0.008), 0.0 + j(0.01));
        const tip = new THREE.Vector3(side * shellX(tipY, tipZ), tipY, tipZ);
        hairGroup.add(makeStrand([root, p1, tip], 0.018 + rnd() * 0.005, 0.003, pickMat(i)));
        added++;
      }
    });
    window.__cacaFix10dStrands = added;
    console.log('[caca-baru] fix10d temple strands added=' + added + ' (14 per sisi), long side strands clamped=' + clampN);
  }

  // --- FIX 10e (iterasi ke-4 setelah baca render FIX 10d): tutup sisa pita ---
  // Pita belakang SUDAH hilang, pita sisi SUDAH menyempit tapi masih ada
  // strip halus di sudut depan-sisi (di atas poni, local y 0,10-0,20,
  // z -0,12..+0,05) — sudut itu luput dari helai pelipis FIX 10d yang
  // ujungnya menyebar ke z -0,08..+0,18. Perbaikan: (a) +16 helai (8 per
  // sisi) khusus sudut depan-sisi, ujung y 0,06-0,14, z -0,12..+0,02, offset
  // permukaan +0,015 (lebih menonjol, dijamin di luar cap) + radius sedikit
  // lebih besar; (b) kasarkan permukaan cap di zona strip (|x|>0,25,
  // y 0,08..0,22, z -0,15..0,20) dengan noise radial 0,005-0,012 supaya
  // sisa cap yang masih kelihatan kebaca bertekstur, bukan pita halus.
  // Kuncir + pita tidak disentuh.
  function fixCacaFix10e(caca) {
    const group = caca.group;
    let hairGroup = null, capMesh = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) { hairGroup = o.parent; capMesh = o; }
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup) { console.log('[caca-baru] fix10e FAILED'); return; }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 31337;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }
    function shellX(y, z) { return Math.sqrt(Math.max(0.02, 0.39 * 0.39 - z * z - (y - 0.02) * (y - 0.02))) + 0.015; }

    // (b) kasarkan cap di zona strip
    let roughN = 0;
    if (capMesh) {
      const pos = capMesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        if (Math.abs(x) > 0.25 && y >= 0.08 && y <= 0.22 && z >= -0.15 && z <= 0.20) {
          const len = Math.sqrt(x * x + (y - 0.02) * (y - 0.02) + z * z) || 1;
          const push = 0.005 + rnd() * 0.007;
          pos.setXYZ(i, x + (x / len) * push, y + ((y - 0.02) / len) * push, z + (z / len) * push);
          roughN++;
        }
      }
      pos.needsUpdate = true;
      capMesh.geometry.computeVertexNormals();
      capMesh.geometry.computeBoundingBox();
      capMesh.geometry.computeBoundingSphere();
    }

    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0;
    function rootOnCap() {
      const x = j(0.14), z = j(0.11);
      return new THREE.Vector3(x, capY(x, z) + 0.004, z);
    }
    // (a) sudut depan-sisi +16 (8 per sisi)
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 8; i++) {
        const f = (i + 0.5) / 8;
        const tipY = 0.14 - f * 0.08 + j(0.008);
        const tipZ = -0.12 + f * 0.14 + j(0.01);
        const root = rootOnCap();
        const p1 = new THREE.Vector3(side * shellX(0.24, -0.05), 0.24 + j(0.008), -0.05 + j(0.01));
        const tip = new THREE.Vector3(side * shellX(tipY, tipZ), tipY, tipZ);
        hairGroup.add(makeStrand([root, p1, tip], 0.020 + rnd() * 0.004, 0.003, pickMat(i)));
        added++;
      }
    });
    window.__cacaFix10eStrands = added;
    console.log('[caca-baru] fix10e front-corner strands added=' + added + ' (8 per sisi), cap roughened verts=' + roughN);
  }

  // --- FIX 10f (iterasi ke-5, DIAGNOSA PASTI via raycast): tutup strip diagonal depan ---
  // Raycast dari kamera 3/4 ke zona strip: first-hit terbanyak = CAP (1485,
  // 24/77 titik), titik kena world (0,17-0,21, 1,53-1,60, 0,26-0,32) =
  // diagonal DEPAN-kanan kepala (local x -0,17..-0,21, y 0,11-0,18,
  // z -0,26..-0,32) — di antara poni (local z -0,35) dan helai sisi
  // (local x +-0,35). Helai FIX 10d/10e meleset karena ujungnya di local
  // z -0,12..+0,18 (terlalu ke samping/belakang). Perbaikan: +16 helai
  // (8 per sisi) tepat di diagonal depan, menempel permukaan r=0,39,
  // ujung y 0,08-0,16, z -0,28..-0,33; + kasarkan cap di zona diagonal itu.
  function fixCacaFix10f(caca) {
    const group = caca.group;
    let hairGroup = null, capMesh = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) { hairGroup = o.parent; capMesh = o; }
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup) { console.log('[caca-baru] fix10f FAILED'); return; }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 555001;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }
    // z depan (negatif, local) pada bola r=0,39
    function shellZFront(x, y) { return -Math.sqrt(Math.max(0.02, 0.39 * 0.39 - x * x - (y - 0.02) * (y - 0.02))) - 0.008; }

    // kasarkan cap di zona diagonal depan
    let roughN = 0;
    if (capMesh) {
      const pos = capMesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        if (Math.abs(x) >= 0.12 && Math.abs(x) <= 0.28 && y >= 0.08 && y <= 0.22 && z >= -0.35 && z <= -0.20) {
          const len = Math.sqrt(x * x + (y - 0.02) * (y - 0.02) + z * z) || 1;
          const push = 0.005 + rnd() * 0.007;
          pos.setXYZ(i, x + (x / len) * push, y + ((y - 0.02) / len) * push, z + (z / len) * push);
          roughN++;
        }
      }
      pos.needsUpdate = true;
      capMesh.geometry.computeVertexNormals();
      capMesh.geometry.computeBoundingBox();
      capMesh.geometry.computeBoundingSphere();
    }

    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0;
    function rootOnCap() {
      const x = j(0.14), z = j(0.11);
      return new THREE.Vector3(x, capY(x, z) + 0.004, z);
    }
    // diagonal depan +16 (8 per sisi): ujung y 0,08-0,16, z -0,28..-0,33
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 8; i++) {
        const f = (i + 0.5) / 8;
        const tipY = 0.16 - f * 0.08 + j(0.008);
        const tx = side * (0.15 + f * 0.10 + j(0.008));
        const root = rootOnCap();
        const p1 = new THREE.Vector3(tx * 0.7 + j(0.01), 0.24 + j(0.008), shellZFront(tx * 0.7, 0.24));
        const tip = new THREE.Vector3(tx, tipY, shellZFront(tx, tipY));
        hairGroup.add(makeStrand([root, p1, tip], 0.020 + rnd() * 0.004, 0.003, pickMat(i)));
        added++;
      }
    });
    window.__cacaFix10fStrands = added;
    console.log('[caca-baru] fix10f front-diagonal strands added=' + added + ' (8 per sisi), cap roughened verts=' + roughN);
  }

  // --- FIX 10g (iterasi ke-6, diagnosa raycast ke-2): tutup strip diagonal depan ---
  // Raycast setelah FIX 10f: cap MASIH first-hit 22/77 titik, titik kena
  // world (0,19-0,21, 1,53-1,62, 0,23-0,26) = local (x -0,23, y 0,13-0,23,
  // z -0,26..-0,29). Dua sebab: (1) helai FIX 10f menempel TERLALU rapat
  // di cap (pusat helai cuma 0,01-0,013 di luar permukaan cap r=0,381,
  // jadi dari sudut 32 derajat helai tidak menutupi cap di belakangnya);
  // (2) helai menyempit ke akar (p1 di tx*0,7) sehingga di y 0,20-0,24
  // helai ada di x 0,14-0,17 padahal strip sampai x 0,23. Perbaikan:
  // +20 helai (10 per sisi) di radius 0,41 (0,03 menonjol dari cap),
  // LEBIH TEBAL (r 0,022-0,026), titik tengah + ujung TETAP di x strip
  // (tidak ditarik ke dalam): akar mahkota, p1 (tx, 0,23), ujung
  // (tx, 0,09-0,13), tx = +-(0,17..0,27).
  function fixCacaFix10g(caca) {
    const group = caca.group;
    let hairGroup = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) hairGroup = o.parent;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup) { console.log('[caca-baru] fix10g FAILED'); return; }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 777777;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }
    // z depan (negatif, local) pada bola r=0,41 — 0,03 di luar cap (0,381)
    function shellZ41(x, y) { return -Math.sqrt(Math.max(0.02, 0.41 * 0.41 - x * x - (y - 0.02) * (y - 0.02))) - 0.004; }

    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0;
    function rootOnCap() {
      const x = j(0.14), z = j(0.11);
      return new THREE.Vector3(x, capY(x, z) + 0.004, z);
    }
    // diagonal depan lapis luar +20 (10 per sisi)
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 10; i++) {
        const f = (i + 0.5) / 10;
        const tx = side * (0.17 + f * 0.10 + j(0.006));
        const tipY = 0.13 - f * 0.04 + j(0.008);
        const root = rootOnCap();
        const p1 = new THREE.Vector3(tx, 0.23 + j(0.006), shellZ41(tx, 0.23));
        const tip = new THREE.Vector3(tx, tipY, shellZ41(tx, tipY));
        hairGroup.add(makeStrand([root, p1, tip], 0.022 + rnd() * 0.004, 0.003, pickMat(i)));
        added++;
      }
    });
    window.__cacaFix10gStrands = added;
    console.log('[caca-baru] fix10g outer diagonal strands added=' + added + ' (10 per sisi, r=0.41, tebal)');
  }

  // --- FIX 10h (iterasi ke-7): helai diagonal menyilang tutup celah strip ---
  // Raycast setelah FIX 10g: cap MASIH first-hit 12/77 (dari 24 awal).
  // Semua helai sejauh ini VERTIKAL (mahkota -> bawah); celah di antara
  // helai vertikal adalah celah vertikal yang sejajar, dan dari sudut 32
  // derajat celah-celah itu kebaca sebagai pita. Perbaikan: +24 helai
  // (12 per sisi) yang berjalan DIAGONAL menyilang zona strip — akar di
  // mahkota, tengah di (tx+0,04, 0,18), ujung di (tx-0,04, 0,08) —
  // menyilang helai vertikal dan menutup celahnya, radius 0,415, tebal
  // (r 0,022-0,026). Ini lapis terakhir untuk strip; kalau setelah ini
  // masih ada sisa tipis, dilaporkan jujur apa adanya.
  function fixCacaFix10h(caca) {
    const group = caca.group;
    let hairGroup = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) hairGroup = o.parent;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup) { console.log('[caca-baru] fix10h FAILED'); return; }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 888111;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }
    // z depan (negatif, local) pada bola r=0,415
    function shellZ415(x, y) { return -Math.sqrt(Math.max(0.02, 0.415 * 0.415 - x * x - (y - 0.02) * (y - 0.02))) - 0.004; }

    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0;
    function rootOnCap() {
      const x = j(0.14), z = j(0.11);
      return new THREE.Vector3(x, capY(x, z) + 0.004, z);
    }
    // helai diagonal menyilang +24 (12 per sisi)
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 12; i++) {
        const f = (i + 0.5) / 12;
        const tx = side * (0.16 + f * 0.12 + j(0.006));
        const tipY = 0.12 - f * 0.05 + j(0.008);
        const root = rootOnCap();
        const p1 = new THREE.Vector3(tx + side * 0.04, 0.19 + j(0.006), shellZ415(tx + side * 0.04, 0.19));
        const tip = new THREE.Vector3(tx - side * 0.04, tipY, shellZ415(tx - side * 0.04, tipY));
        hairGroup.add(makeStrand([root, p1, tip], 0.022 + rnd() * 0.004, 0.003, pickMat(i)));
        added++;
      }
    });
    window.__cacaFix10hStrands = added;
    console.log('[caca-baru] fix10h cross-diagonal strands added=' + added + ' (12 per sisi, r=0.415, tebal)');
  }

  // --- FIX 10i (iterasi ke-8, FINAL): tutup sisa cap di sudut samping-depan ---
  // Raycast setelah FIX 10h: cap tinggal first-hit 6/77 (dari 24 awal),
  // titik kena world (0,26-0,285, 1,53-1,555, 0,16-0,20) = local
  // (x -0,26..-0,285, y 0,13-0,16, z -0,16..-0,20) — sudut samping-depan
  // dekat jangkar kuncir. Perbaikan: +12 helai (6 per sisi) tepat di
  // sudut itu, radius 0,415, tebal, ujung y 0,10-0,16 — tetap di dalam
  // jangkar kuncir (x 0,39) dan di belakang pita, jadi kuncir + pita aman.
  function fixCacaFix10i(caca) {
    const group = caca.group;
    let hairGroup = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) hairGroup = o.parent;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup) { console.log('[caca-baru] fix10i FAILED'); return; }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 121212;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }
    function shellZ415(x, y) { return -Math.sqrt(Math.max(0.02, 0.415 * 0.415 - x * x - (y - 0.02) * (y - 0.02))) - 0.004; }

    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0;
    function rootOnCap() {
      const x = j(0.14), z = j(0.11);
      return new THREE.Vector3(x, capY(x, z) + 0.004, z);
    }
    // sudut samping-depan +12 (6 per sisi): tx 0,26-0,30, ujung y 0,10-0,16
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 6; i++) {
        const f = (i + 0.5) / 6;
        const tx = side * (0.26 + f * 0.04 + j(0.005));
        const tipY = 0.16 - f * 0.06 + j(0.008);
        const root = rootOnCap();
        const p1 = new THREE.Vector3(tx, 0.22 + j(0.006), shellZ415(tx, 0.22));
        const tip = new THREE.Vector3(tx, tipY, shellZ415(tx, tipY));
        hairGroup.add(makeStrand([root, p1, tip], 0.022 + rnd() * 0.004, 0.003, pickMat(i)));
        added++;
      }
    });
    window.__cacaFix10iStrands = added;
    console.log('[caca-baru] fix10i side-front corner strands added=' + added + ' (6 per sisi, r=0.415, tebal)');
  }

  // --- FIX 11 (user 2026-12-01 10:28 WIB): KEPALA MASIH KEGEDAN ---
  // User: "kepala Caca masih kegedean" — setelah FIX 10 (kepala x0,88)
  // kepala masih terlalu besar (terukur headH 0,642, rasio 1/2,75).
  // Kecilin LAGI: headGroup x0,85 tambahan (kumulatif 0,88 x 0,85 =
  // 0,748 dari aslinya; target rasio ~1/3,05). Pivot headGroup ada di
  // y=0,44 (dekat dagu, lokal 0,015) jadi dagu hampir tidak bergerak
  // dan sambungan leher/kerah aman. Leher dikompensasi (x/z x1,176,
  // y x1,412) supaya diameter + panjang leher tetap seperti FIX 10
  // dan tetap menempel di lubang kerah (tidak ada celah). Twin-tail +
  // pita kuning ikut mengecil proporsional (di dalam headGroup) —
  // bentuknya TIDAK diubah. Rambut, muka, badan TIDAK diubah.
  // Runtime-only; file user TIDAK diubah.
  function fixCacaFix11(caca) {
    const group = caca.group;
    let headMesh = null;
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.geometry.attributes.position.count === 3185) headMesh = o;
    });
    if (!headMesh) { console.log('[caca-baru] fix11 FAILED head not found'); return; }
    const headGroup = headMesh.parent;
    headGroup.scale.multiplyScalar(0.85);
    let neckMesh = null;
    headGroup.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 112 && m && m.color && m.color.getHex() === 0xffe6d5 && Math.abs(o.position.y - 0.02) < 0.01) neckMesh = o;
    });
    if (neckMesh) neckMesh.scale.set(1 / 0.85, 1.2 / 0.85, 1 / 0.85);
    console.log('[caca-baru] fix11 head scaled x0.85 (kumulatif 0.748), neck found=' + !!neckMesh + ' headGroupScale=' + headGroup.scale.x.toFixed(4));
  }

  // --- FIX 12 (user 2026-12-01 10:30 WIB): RAMBUT MASIH BOTAK-BOTAK ---
  // User (ketawa): "rambut sih Caca masih botak-botak itu" — di render
  // depan/3-4 kelihatan bercak cap halus yang terang di sela-sela helai
  // (mahkota, pelipis, garis rambut di atas poni): helai lama tipis dan
  // berjarak, cap di bawahnya kebaca sebagai bercak botak.
  // Perbaikan: +~96 helai PENYELIP (interleave) yang menempel di
  // permukaan cap, mengisi celah antar helai lama: (a) 48 helai pendek
  // menempel mahkota (Fibonacci, menutupi celah antar akar helai
  // mahkota); (b) 24 helai belakang setengah langkah dari FIX 10c
  // (r=0,405, lebih tebal); (c) 16 helai sisi setengah langkah dari
  // FIX 10c/10d; (d) 16 helai garis rambut depan (menutupi pita terang
  // di atas poni). Semua helai di-offset setengah langkah + radius
  // bervariasi supaya tetap berhelai, bukan massa padat. Kuncir +
  // pita kuning TIDAK disentuh (zona jangkar kuncir dikecualikan).
  // Muka + badan TIDAK diubah. Runtime-only; file user TIDAK diubah.
  function fixCacaFix12(caca) {
    const group = caca.group;
    let hairGroup = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) hairGroup = o.parent;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup) { console.log('[caca-baru] fix12 FAILED'); return; }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 20261201;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }
    // z belakang (+) / x samping (+) pada bola r (di luar cap 0,388)
    function shellZ(x, y, r) { return Math.sqrt(Math.max(0.02, r * r - x * x - (y - 0.02) * (y - 0.02))) + 0.006; }
    function shellX(y, z, r) { return Math.sqrt(Math.max(0.02, r * r - z * z - (y - 0.02) * (y - 0.02))) + 0.006; }
    // z depan (-) pada bola kepala r=0,365 (0,008 menonjol dari permukaan)
    function surfZFront(x, y) { return -Math.sqrt(Math.max(0.02, 0.365 * 0.365 - x * x - y * y)) - 0.008; }

    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0, crownN = 0, backN = 0, sideN = 0, hairlineN = 0;
    function addStrand(points, r0, mat) {
      hairGroup.add(makeStrand(points, r0, 0.003, mat));
      added++;
    }
    function rootOnCap() {
      const x = j(0.14), z = j(0.11);
      return new THREE.Vector3(x, capY(x, z) + 0.004, z);
    }

    // (a) MAHKOTA isi: helai REBAH menempel cap (Fibonacci, y 0,99..0,11)
    //     menutupi celah antar akar helai mahkota FIX 10. Helai mengalir
    //     MENYUSUR permukaan cap (arah radial horizontal + turun mengikuti
    //     capY), BUKAN tegak radial — percobaan pertama helai tegak
    //     kebaca seperti duri/landak di puncak.
    const GA = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < 48; i++) {
      const yy = 1 - (i + 0.5) / 48 * 0.9; // cos(theta): 0,99..0,11
      const rad = Math.sqrt(Math.max(0, 1 - yy * yy));
      const th = GA * i;
      const x = Math.cos(th) * rad * 0.365;
      const z = Math.sin(th) * rad * 0.365;
      const py = yy * 0.365;
      if (z < -0.20 && py < 0.22) continue; // zona muka/dahi (poni yang urus)
      if (Math.abs(x) > 0.30 && py < 0.30 && z > -0.10) continue; // jangkar kuncir
      const rRoot = Math.hypot(x, z);
      const dx = rRoot > 0.02 ? x / rRoot : Math.cos(th);
      const dz = rRoot > 0.02 ? z / rRoot : Math.sin(th);
      const dir = rRoot > 0.25 ? -1 : 1; // dekat tepi cap: alir ke dalam
      const len = 0.10 + rnd() * 0.08;
      const travel = Math.min(len, dir > 0 ? 0.34 - rRoot : rRoot - 0.05);
      if (travel < 0.03) continue;
      const mx = x + dx * dir * travel * 0.5, mz = z + dz * dir * travel * 0.5;
      const tx2 = x + dx * dir * travel, tz2 = z + dz * dir * travel;
      const root = new THREE.Vector3(x, py + 0.022, z);
      const mid = new THREE.Vector3(mx, capY(mx, mz) + 0.010, mz);
      const tip = new THREE.Vector3(tx2, capY(tx2, tz2) + 0.008, tz2);
      addStrand([root, mid, tip], 0.016 + rnd() * 0.005, pickMat(i));
      crownN++;
    }

    // (b) BELAKANG penyelip +24: setengah langkah dari FIX 10c
    //     (f+0,5/24), radius 0,405 (lebih menonjol), lebih tebal.
    for (let i = 0; i < 24; i++) {
      const f = (i + 0.75) / 24;
      const tx = -0.24 + 0.48 * f + j(0.008);
      const tipY = -0.10 - rnd() * 0.08;
      const root = rootOnCap();
      const p1 = new THREE.Vector3(tx * 0.6 + j(0.01), 0.22 + j(0.01), shellZ(tx * 0.6, 0.22, 0.405));
      const p2 = new THREE.Vector3(tx, 0.02 + j(0.008), shellZ(tx, 0.02, 0.405));
      const tip = new THREE.Vector3(tx, tipY, shellZ(tx, tipY, 0.405));
      addStrand([root, p1, p2, tip], 0.020 + rnd() * 0.004, pickMat(i));
      backN++;
    }

    // (c) SISI penyelip +16 (8 per sisi): setengah langkah dari FIX 10c,
    //     ujung y 0,15-0,09, z 0,05..0,23, di belakang pita, jauh dari kuncir.
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 8; i++) {
        const tipY = 0.15 - i * 0.009 + j(0.01);
        const tipZ = 0.05 + i * 0.026 + j(0.01);
        const root = rootOnCap();
        const p1 = new THREE.Vector3(side * shellX(0.24, 0.0, 0.405), 0.24 + j(0.008), 0.0 + j(0.01));
        const tip = new THREE.Vector3(side * shellX(tipY, tipZ, 0.405), tipY, tipZ);
        addStrand([root, p1, tip], 0.019 + rnd() * 0.004, pickMat(i));
        sideN++;
      }
    });

    // (d) GARIS RAMBUT depan +16: menempel dahi atas, menutupi pita terang
    //     di atas poni; akar di mahkota, ujung di y 0,13-0,16 (di atas alis
    //     0,066, di belakang poni z -0,375 jadi muka tetap kebuka).
    for (let i = 0; i < 16; i++) {
      const f = (i + 0.5) / 16;
      const tx = -0.26 + 0.52 * f + j(0.008);
      const tipY = 0.13 + rnd() * 0.03;
      const root = new THREE.Vector3(tx * 0.4, capY(tx * 0.4, -0.08) + 0.004, -0.08);
      const mid = new THREE.Vector3(tx * 0.85, 0.22 + j(0.01), surfZFront(tx * 0.85, 0.22));
      const tip = new THREE.Vector3(tx, tipY, surfZFront(tx, tipY));
      addStrand([root, mid, tip], 0.018 + rnd() * 0.004, pickMat(i));
      hairlineN++;
    }

    window.__cacaFix12Strands = added;
    console.log('[caca-baru] fix12 densify strands added=' + added + ' (mahkota ' + crownN + ' + belakang ' + backN + ' + sisi ' + sideN + ' + garis rambut ' + hairlineN + ')');
  }

  // --- FIX 13 (user 2026-12-01 10:52 WIB): RAMBUT BELAKANG CACA MASIH BELUM FULL ---
  // User: "Caca yang belakang belum full itu rambutnya" — di view belakang
  // lineup (dev-shots/lineup-back.jpg) rambut belakang kelihatan tipis:
  // helai FIX 10c/12 berjarak, cap gelap kelihatan di sela-sela, dan ada
  // bercak terang di sudut belakang-sisi kanan (kulit/kepala kebaca).
  // Perbaikan: +52 helai PENYELIP KHUSUS BELAKANG, lapis luar r=0,41
  // (di luar helai FIX 12 r=0,405) supaya menutupi celah dari luar:
  // (a) 36 helai belakang, setengah langkah dari FIX 12 (f+0,25/36),
  //     lebih lebar (tx -0,28..+0,28), lebih tebal, ujung lebih panjang
  //     (y -0,20..-0,24, menutupi punggung bawah kepala sampai leher);
  // (b) 16 helai sudut belakang-sisi (8 per sisi) menutupi bercak terang
  //     di sudut (x +-0,20..0,28, y 0,22..-0,08, z +0,12..+0,30) — x
  //     dibatasi <=0,28 supaya tidak masuk zona jangkar kuncir.
  // Semua helai REBAH menyusur permukaan shell (bukan tegak radial —
  // pelajaran FIX 12a). Kuncir + pita kuning TIDAK disentuh. Muka +
  // badan + rambut depan/mahkota TIDAK diubah. Runtime-only.
  function fixCacaFix13(caca) {
    const group = caca.group;
    let hairGroup = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) hairGroup = o.parent;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup) { console.log('[caca-baru] fix13 FAILED'); return; }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 20261202;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }
    function shellZ(x, y, r) { return Math.sqrt(Math.max(0.02, r * r - x * x - (y - 0.02) * (y - 0.02))) + 0.006; }
    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0, backN = 0, cornerN = 0;
    function addStrand(points, r0, mat) {
      hairGroup.add(makeStrand(points, r0, 0.003, mat));
      added++;
    }
    function rootOnCapBack() {
      const x = j(0.12), z = 0.05 + rnd() * 0.10;
      return new THREE.Vector3(x, capY(x, z) + 0.004, z);
    }

    // (a) BELAKANG lapis luar +36: setengah langkah dari FIX 12, r=0,41,
    //     lebih lebar + lebih tebal + ujung lebih panjang (sampai leher).
    for (let i = 0; i < 36; i++) {
      const f = (i + 0.25) / 36;
      const tx = -0.28 + 0.56 * f + j(0.008);
      const tipY = -0.20 - rnd() * 0.04;
      const root = rootOnCapBack();
      const p1 = new THREE.Vector3(tx * 0.6 + j(0.01), 0.24 + j(0.01), shellZ(tx * 0.6, 0.24, 0.41));
      const p2 = new THREE.Vector3(tx, 0.02 + j(0.008), shellZ(tx, 0.02, 0.41));
      const tip = new THREE.Vector3(tx, tipY, shellZ(tx, tipY, 0.41));
      addStrand([root, p1, p2, tip], 0.022 + rnd() * 0.004, pickMat(i));
      backN++;
    }

    // (b) SUDUT belakang-sisi +16 (8 per sisi): tutup bercak terang sudut.
    //     x dibatasi <=0,28 (shellZ, bukan shellX) supaya tidak masuk zona
    //     jangkar kuncir (|x|>0,30).
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 8; i++) {
        const tipY = 0.04 - i * 0.016 + j(0.01);
        const px = side * (0.20 + i * 0.008);
        const tx = side * (0.24 + i * 0.006);
        const root = new THREE.Vector3(side * (0.10 + rnd() * 0.05), capY(0.12, 0.12) + 0.004, 0.12 + rnd() * 0.05);
        const p1 = new THREE.Vector3(px, 0.22 + j(0.008), shellZ(px, 0.22, 0.41));
        const tip = new THREE.Vector3(tx, tipY, shellZ(tx, tipY, 0.41));
        addStrand([root, p1, tip], 0.021 + rnd() * 0.004, pickMat(i));
        cornerN++;
      }
    });

    window.__cacaFix13Strands = added;
    console.log('[caca-baru] fix13 back densify strands added=' + added + ' (belakang ' + backN + ' + sudut ' + cornerN + ')');
  }

  // --- FIX 13b (diagnosa raycast 2026-12-01 10:55 WIB): BERCAK TERANG SISI-BELAKANG ---
  // Raycast belakang setelah FIX 13: kulit kepala (mesh 3185, #ffe6d5)
  // masih first-hit di 8 titik, strip vertikal di tiap sisi:
  // hairLocal |x| 0,347..0,358, y -0,14..-0,05, z +0,08..+0,18.
  // Itu sisi kepala di bawah + di belakang jangkar kuncir (kuncir di
  // hairLocal x 0,25..0,44, y -0,11..+0,20, z -0,04..+0,08) — helai
  // FIX 13 (b) berhenti di x<=0,28 jadi tidak menutupi strip ini.
  // Perbaikan: +16 helai "telinga-belakang" (8 per sisi) yang mengalir
  // dari mahkota belakang-sisi ke bawah, di radius 0,425 (di luar
  // permukaan kulit ~0,392), z +0,18..+0,26 — DI BELAKANG jangkar
  // kuncir (z kuncir max +0,08) jadi tidak menabrak kuncir/pita.
  // Helai REBAH menyusur shell. Kuncir + pita kuning TIDAK disentuh.
  // Muka + badan + rambut depan/mahkota/belakang (FIX 13) TIDAK diubah.
  function fixCacaFix13b(caca) {
    const group = caca.group;
    let hairGroup = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) hairGroup = o.parent;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup) { console.log('[caca-baru] fix13b FAILED'); return; }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 20261203;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }
    function shellZ(x, y, r) { return Math.sqrt(Math.max(0.02, r * r - x * x - (y - 0.02) * (y - 0.02))) + 0.006; }
    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0, earN = 0;
    function addStrand(points, r0, mat) {
      hairGroup.add(makeStrand(points, r0, 0.003, mat));
      added++;
    }

    // TELINGA-BELAKANG +16 (8 per sisi): tutup strip kulit |x| 0,35,
    // y -0,14..-0,05, z +0,08..+0,18. Helai mengalir dari mahkota
    // belakang-sisi ke bawah di shell r=0,425, z +0,18..+0,26 (di
    // belakang jangkar kuncir), ujung y -0,10..-0,17 (di atas leher).
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 8; i++) {
        const tx = side * (0.335 + i * 0.004 + j(0.005));
        const tipY = -0.10 - i * 0.010 + j(0.008);
        const root = new THREE.Vector3(side * (0.24 + rnd() * 0.05), capY(0.26, 0.14) + 0.004, 0.13 + rnd() * 0.04);
        const p1 = new THREE.Vector3(side * 0.315, 0.14 + j(0.01), shellZ(0.315, 0.14, 0.425));
        const p2 = new THREE.Vector3(tx * 0.97, 0.0 + j(0.008), shellZ(tx * 0.97, 0.0, 0.425));
        const tip = new THREE.Vector3(tx, tipY, shellZ(tx, tipY, 0.425));
        addStrand([root, p1, p2, tip], 0.020 + rnd() * 0.004, pickMat(i));
        earN++;
      }
    });

    window.__cacaFix13bStrands = added;
    console.log('[caca-baru] fix13b ear-back strands added=' + added + ' (telinga-belakang ' + earN + ')');
  }

  // --- FIX 13c (user 2026-12-01 11:01 WIB): SAMPING CACA MASIH TIPIS ---
  // User: "samping Caca tambahin" — di view samping kiri/kanan, sisi kepala
  // masih tipis: helai panjang berjarak, kulit kebaca di sela-sela, terutama
  // zona atas-sisi (pelipis, y 0,15..0,30) dan tengah-sisi (depan telinga).
  // Perbaikan: +40 helai PENYELIP SISI, lapis luar r=0,41 (di luar helai
  // FIX 12c r=0,405), setengah langkah dari FIX 12c:
  // (a) 24 helai sisi panjang (12 per sisi): akar di mahkota-sisi, mengalir
  //     ke bawah menyusur shell sampai ujung y -0,02..-0,12 (di bawah telinga);
  // (b) 16 helai pelipis (8 per sisi): helai pendek menutupi celah zona
  //     atas-sisi/pelipis (ujung y 0,12..0,22, z -0,03..+0,06 — depan,
  //     jauh dari jangkar kuncir yang di belakang).
  // Semua helai REBAH menyusur shell (bukan tegak). Kuncir + pita kuning
  // TIDAK disentuh. Muka + badan + rambut depan/mahkota/belakang (FIX 13/
  // 13b) TIDAK diubah. Runtime-only.
  function fixCacaFix13c(caca) {
    const group = caca.group;
    let hairGroup = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) hairGroup = o.parent;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup) { console.log('[caca-baru] fix13c FAILED'); return; }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 20261204;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }
    function shellX(y, z, r) { return Math.sqrt(Math.max(0.02, r * r - z * z - (y - 0.02) * (y - 0.02))) + 0.006; }
    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0, sideN = 0, templeN = 0;
    function addStrand(points, r0, mat) {
      hairGroup.add(makeStrand(points, r0, 0.003, mat));
      added++;
    }

    // (a) SISI panjang +24 (12 per sisi): setengah langkah dari FIX 12c,
    //     lapis luar r=0,41, ujung y 0,14..-0,10, z 0,03..0,20.
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 12; i++) {
        const tipY = 0.14 - i * 0.022 + j(0.01);
        const tipZ = 0.03 + i * 0.015 + j(0.01);
        const root = new THREE.Vector3(side * (0.10 + rnd() * 0.08), capY(0.14, 0.06) + 0.004, 0.02 + rnd() * 0.08);
        const p1 = new THREE.Vector3(side * shellX(0.24, 0.06, 0.41), 0.24 + j(0.008), 0.06 + j(0.01));
        const tip = new THREE.Vector3(side * shellX(tipY, tipZ, 0.41), tipY, tipZ);
        addStrand([root, p1, tip], 0.020 + rnd() * 0.004, pickMat(i));
        sideN++;
      }
    });

    // (b) PELIPIS +16 (8 per sisi): helai pendek zona atas-sisi, ujung
    //     y 0,22..0,14, z -0,03..+0,06 (depan, jauh dari jangkar kuncir).
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 8; i++) {
        const tipY = 0.22 - i * 0.012 + j(0.008);
        const tipZ = -0.03 + i * 0.012 + j(0.01);
        const root = new THREE.Vector3(side * (0.06 + rnd() * 0.06), capY(0.10, 0.05) + 0.004, 0.05 + rnd() * 0.04);
        const p1 = new THREE.Vector3(side * shellX(0.26, 0.02, 0.41), 0.26 + j(0.008), 0.02 + j(0.01));
        const tip = new THREE.Vector3(side * shellX(tipY, tipZ, 0.41), tipY, tipZ);
        addStrand([root, p1, tip], 0.019 + rnd() * 0.004, pickMat(i));
        templeN++;
      }
    });

    window.__cacaFix13cStrands = added;
    console.log('[caca-baru] fix13c side densify strands added=' + added + ' (sisi ' + sideN + ' + pelipis ' + templeN + ')');
  }

  // --- FIX 13d (perintah berdiri user 2026-12-01 11:07 WIB: "Caca kalau
  // masih botak diisi terus" — ronde 2). Raycast rapat (loc13d) setelah
  // FIX 13c: belakang 0, atas 0 (BERES), tapi sisi masih ada kulit di
  // STRIP BAWAH-SISI: hairLocal |x| 0,08..0,39, y -0,33..+0,03,
  // z -0,31..+0,15 (di depan telinga/kuncir, di bawah tirai sisi FIX 13c
  // yang ujungnya cuma y -0,10) + sudut garis-rambut depan (temple corner,
  // |x| ~0,25, y 0,0..0,18, z -0,26, di antara poni dan kuncir).
  // Perbaikan: +32 helai, lapis luar r=0,415:
  // (a) 20 helai jambang/sideburn (10 per sisi): akar mahkota-sisi,
  //     mengalir ke bawah menyusur shell sampai ujung y -0,12..-0,30
  //     (sampai rahang), z -0,18..+0,07 — menutup strip bawah-sisi;
  // (b) 12 helai sudut pelipis (6 per sisi): helai pendek di sudut
  //     garis-rambut depan, ujung y 0,18..0,03, z -0,28..-0,21.
  // Semua helai REBAH menyusur shell. Kuncir + pita kuning TIDAK
  // disentuh. Muka (mata/hidung/mulut/pipi tengah) TIDAK disentuh —
  // helai di x >= 0,26, jauh dari mata (|x| < 0,10). Runtime-only.
  function fixCacaFix13d(caca) {
    const group = caca.group;
    let hairGroup = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) hairGroup = o.parent;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup) { console.log('[caca-baru] fix13d FAILED'); return; }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 20261205;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }
    function shellX(y, z, r) { return Math.sqrt(Math.max(0.02, r * r - z * z - (y - 0.02) * (y - 0.02))) + 0.006; }
    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0, burnN = 0, cornerN = 0;
    function addStrand(points, r0, mat) {
      hairGroup.add(makeStrand(points, r0, 0.003, mat));
      added++;
    }

    // (a) JAMBANG panjang +20 (10 per sisi): ujung y -0,12..-0,30,
    //     z -0,18..+0,07, lapis luar r=0,415.
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 10; i++) {
        const tipY = -0.12 - i * 0.02 + j(0.008);
        const tipZ = -0.18 + i * 0.028 + j(0.01);
        const root = new THREE.Vector3(side * (0.10 + rnd() * 0.08), capY(0.14, 0.0) + 0.004, -0.02 + rnd() * 0.06);
        const p1 = new THREE.Vector3(side * shellX(0.15, -0.05, 0.415), 0.15 + j(0.008), -0.05 + j(0.01));
        const tip = new THREE.Vector3(side * shellX(tipY, tipZ, 0.415), tipY, tipZ);
        addStrand([root, p1, tip], 0.020 + rnd() * 0.004, pickMat(i));
        burnN++;
      }
    });

    // (b) SUDUT PELIPIS +12 (6 per sisi): ujung y 0,18..0,03,
    //     z -0,28..-0,21, lapis luar r=0,415.
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 6; i++) {
        const tipY = 0.18 - i * 0.03 + j(0.008);
        const tipZ = -0.28 + i * 0.015 + j(0.01);
        const root = new THREE.Vector3(side * (0.08 + rnd() * 0.06), capY(0.10, -0.12) + 0.004, -0.15 + rnd() * 0.06);
        const p1 = new THREE.Vector3(side * shellX(0.22, -0.20, 0.415), 0.22 + j(0.008), -0.20 + j(0.01));
        const tip = new THREE.Vector3(side * shellX(tipY, tipZ, 0.415), tipY, tipZ);
        addStrand([root, p1, tip], 0.019 + rnd() * 0.004, pickMat(i));
        cornerN++;
      }
    });

    window.__cacaFix13dStrands = added;
    console.log('[caca-baru] fix13d sideburn+corner strands added=' + added + ' (jambang ' + burnN + ' + sudut pelipis ' + cornerN + ')');
  }

  // --- FIX 13e (perintah berdiri user 2026-12-01 11:07 WIB: "Caca kalau
  // masih botak diisi terus" — ronde 3). Setelah FIX 13d: belakang 0,
  // atas 0, depan = muka (wajar), tapi SAMPING masih ada bercak di
  // depan telinga: hairLocal |x| 0,30..0,39, y -0,16..+0,02, z -0,25..
  // -0,04 (raycast rapat loc13d: sisi 48/47). Penyebab: helai jambang
  // FIX 13d cuma ~2 helai per sisi yang lewat ujung-depan zona itu.
  // Perbaikan: +24 helai (12 per sisi) KHUSUS depan-telinga, lapis
  // luar r=0,42, lebih tebal (r0 0,024): akar mahkota-depan-sisi,
  // mengalir ke bawah menyusur shell, ujung y +0,02..-0,20,
  // z -0,25..-0,05. Semua helai REBAH menyusur shell. Kuncir + pita
  // kuning TIDAK disentuh. Muka TIDAK disentuh (helai di x >= 0,34,
  // jauh dari mata |x| < 0,10). Runtime-only.
  function fixCacaFix13e(caca) {
    const group = caca.group;
    let hairGroup = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) hairGroup = o.parent;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup) { console.log('[caca-baru] fix13e FAILED'); return; }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 20261206;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }
    function shellX(y, z, r) { return Math.sqrt(Math.max(0.02, r * r - z * z - (y - 0.02) * (y - 0.02))) + 0.006; }
    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0;
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 12; i++) {
        const tipY = 0.02 - i * 0.02 + j(0.008);
        const tipZ = -0.25 + i * 0.018 + j(0.01);
        const root = new THREE.Vector3(side * (0.08 + rnd() * 0.06), capY(0.10, -0.12) + 0.004, -0.16 + rnd() * 0.06);
        const p1 = new THREE.Vector3(side * shellX(0.20, -0.15, 0.42), 0.20 + j(0.008), -0.15 + j(0.01));
        const tip = new THREE.Vector3(side * shellX(tipY, tipZ, 0.42), tipY, tipZ);
        hairGroup.add(makeStrand([root, p1, tip], 0.024 + rnd() * 0.004, 0.003, pickMat(i)));
        added++;
      }
    });

    window.__cacaFix13eStrands = added;
    console.log('[caca-baru] fix13e front-ear strands added=' + added + ' (depan-telinga 24)');
  }

  // --- FIX 13f (perintah berdiri user 2026-12-01 11:07 WIB: "Caca kalau
  // masih botak diisi terus" — ronde 4). Setelah FIX 13e: belakang 0,
  // atas 0, depan = muka (wajar), tapi SAMPING masih ada strip di
  // TELINGA: hairLocal |x| 0,32..0,39, y -0,16..0,0, z -0,09..+0,01
  // (raycast rapat: sudut dari sumbu -z 59-84 derajat = DI LUAR zona
  // muka, jadi ini celah rambut beneran, bukan pipi). Penyebab: helai
  // 13e cuma nutup z -0,25..-0,05; strip di z -0,09..+0,01 (tepat di
  // depan/tepi bawah jangkar kuncir) masih terbuka.
  // Perbaikan: +24 helai (12 per sisi) KHUSUS telinga, lapis luar
  // r=0,425 (di luar jangkar kuncir), tebal (r0 0,026): akar
  // mahkota-sisi, lewat BELAKANG kuncir (p1 z +0,12, aman dari
  // jangkar), melengkung ke bawah menutup strip telinga, ujung
  // y +0,02..-0,18, z -0,08..+0,07. Semua helai REBAH menyusur
  // shell. Kuncir + pita kuning TIDAK disentuh (helai lewat di luar
  // / belakang jangkar). Muka TIDAK disentuh. Runtime-only.
  function fixCacaFix13f(caca) {
    const group = caca.group;
    let hairGroup = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) hairGroup = o.parent;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup) { console.log('[caca-baru] fix13f FAILED'); return; }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 20261207;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }
    function shellX(y, z, r) { return Math.sqrt(Math.max(0.02, r * r - z * z - (y - 0.02) * (y - 0.02))) + 0.006; }
    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0;
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 12; i++) {
        const tipY = 0.02 - i * 0.018 + j(0.008);
        const tipZ = -0.08 + i * 0.014 + j(0.01);
        const root = new THREE.Vector3(side * (0.10 + rnd() * 0.08), capY(0.14, 0.05) + 0.004, 0.0 + rnd() * 0.08);
        const p1 = new THREE.Vector3(side * shellX(0.18, 0.12, 0.425), 0.18 + j(0.008), 0.12 + j(0.01));
        const tip = new THREE.Vector3(side * shellX(tipY, tipZ, 0.425), tipY, tipZ);
        hairGroup.add(makeStrand([root, p1, tip], 0.026 + rnd() * 0.004, 0.003, pickMat(i)));
        added++;
      }
    });

    window.__cacaFix13fStrands = added;
    console.log('[caca-baru] fix13f ear strands added=' + added + ' (telinga 24)');
  }

  // --- FIX 13g (perintah berdiri user 2026-12-01 11:07 WIB: "Caca kalau
  // masih botak diisi terus" — ronde 5). Setelah FIX 13f: belakang 0,
  // atas 0, depan = muka (wajar), tapi SAMPING masih ada strip di
  // TELINGA: sisi local-x+ (tampil sideR): |x| 0,36..0,39, y -0,16..
  // -0,05, z -0,04..+0,01; sisi local-x- (tampil sideL): |x| ~0,32,
  // y -0,12..-0,02, z ~-0,19 (raycast muka-vs-celah: sudut dari sumbu
  // -z 59-84 derajat = DI LUAR zona muka). Penyebab: helai 13f
  // z-nya meleset ~0,04 dari strip + terlalu tipis di ujung.
  // Perbaikan: +20 helai TIRAI TELINGA VERTIKAL (10 per sisi): helai
  // menggantung lurus dari y +0,18 ke y -0,20 di z TETAP (menutup
  // strip vertikal penuh), 2 lapis (r=0,42 + r=0,43 offset z 0,02),
  // tebal (r0 0,024). z per sisi ASIMETRIS (strip kiri-kanan beda z):
  // sisi +1: z -0,08..+0,08; sisi -1: z -0,25..-0,09. Semua helai
  // REBAH menyusur shell. Kuncir + pita kuning TIDAK disentuh
  // (helai di luar/di belakang jangkar). Muka TIDAK disentuh.
  // Runtime-only.
  function fixCacaFix13g(caca) {
    const group = caca.group;
    let hairGroup = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) hairGroup = o.parent;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup) { console.log('[caca-baru] fix13g FAILED'); return; }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 20261208;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }
    function shellX(y, z, r) { return Math.sqrt(Math.max(0.02, r * r - z * z - (y - 0.02) * (y - 0.02))) + 0.006; }
    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0;
    // z per sisi asimetris (strip kiri-kanan beda z, hasil raycast)
    const zSets = { '1': [-0.08, -0.04, 0.0, 0.04, 0.08], '-1': [-0.25, -0.21, -0.17, -0.13, -0.09] };
    [-1, 1].forEach((side) => {
      const zs = zSets[String(side)];
      zs.forEach((z0, k) => {
        [0.42, 0.43].forEach((r, layer) => {
          const z = z0 + (layer === 1 ? 0.02 : 0) + j(0.005);
          const root = new THREE.Vector3(side * (0.08 + rnd() * 0.06), capY(0.12, z * 0.5) + 0.004, z * 0.6 + j(0.01));
          const p1 = new THREE.Vector3(side * shellX(0.18, z, r), 0.18 + j(0.006), z);
          const tip = new THREE.Vector3(side * shellX(-0.20, z, r), -0.20 + j(0.008), z);
          hairGroup.add(makeStrand([root, p1, tip], 0.024 + rnd() * 0.003, 0.003, pickMat(k * 2 + layer)));
          added++;
        });
      });
    });

    window.__cacaFix13gStrands = added;
    console.log('[caca-baru] fix13g ear-curtain strands added=' + added + ' (tirai telinga 20)');
  }

  // --- FIX 13h (perintah berdiri user 2026-12-01 11:07 WIB: "Caca kalau
  // masih botak diisi terus" — ronde 6, FINAL). Setelah FIX 13g: belakang
  // 0, atas 0, depan = muka (wajar), telinga sisi-x- BERES, tapi masih
  // ada strip BELAKANG-TELINGA sisi-x+ (tampil sideR): hairLocal x 0,34..
  // 0,36, y -0,16..-0,05, z +0,10..+0,15 (di belakang kuncir, di antara
  // zona FIX 13b z +0,18..+0,26 dan tirai 13g z <= +0,10) + 3 titik
  // sisa di telinga (0,389,-0,082,-0,041) dkk.
  // Perbaikan: +11 helai, lapis luar r=0,42/0,43, tebal:
  // (a) 6 helai tirai belakang-telinga sisi +1: z +0,10/+0,13/+0,16
  //     x 2 lapis, menggantung y +0,15..-0,20;
  // (b) 3 helai penguat telinga sisi +1: z -0,04/-0,02/0,0, r0 0,028;
  // (c) 2 helai penguat sisi -1: z -0,19/-0,17 (asuransi strip yang
  //     sudah ketutup 13g). Semua helai REBAH menyusur shell. Kuncir +
  //     pita kuning TIDAK disentuh. Muka + rahang/dagu TIDAK disentuh
  //     (titik y -0,25..-0,33 di raycast adalah DAGU, bukan botak).
  //     Runtime-only.
  function fixCacaFix13h(caca) {
    const group = caca.group;
    let hairGroup = null;
    const hairMats = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const n = o.geometry.attributes.position.count;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (n === 1485 && o.parent) hairGroup = o.parent;
      if ((n === 209 || n === 231) && m && m.map && !hairMats.includes(m)) hairMats.push(m);
    });
    if (!hairGroup) { console.log('[caca-baru] fix13h FAILED'); return; }
    const mainMat = hairMats[0], hlMat = hairMats[1] || hairMats[0];
    const darkMat = mainMat.clone();
    darkMat.color.setHex(0xcfcfcf);

    let seed = 20261209;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function j(a) { return (rnd() - 0.5) * 2 * a; }
    function pickMat(i) { return i % 3 === 0 ? darkMat : (i % 2 ? hlMat : mainMat); }
    function capY(x, z) {
      const r2 = x * x + z * z;
      if (r2 >= 0.365 * 0.365) return 0.02;
      return Math.sqrt(0.365 * 0.365 - r2) + 0.018;
    }
    function shellX(y, z, r) { return Math.sqrt(Math.max(0.02, r * r - z * z - (y - 0.02) * (y - 0.02))) + 0.006; }
    function makeStrand(points, r0, r1, mat) {
      const curve = new THREE.CatmullRomCurve3(points);
      const segs = 16, rad = 8;
      const frames = curve.computeFrenetFrames(segs, false);
      const pos = [], norm = [], uv = [], idx = [];
      const v = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = curve.getPointAt(t);
        const N = frames.normals[i], B = frames.binormals[i];
        const bulge = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5);
        const taper = Math.pow(1 - t, 0.72);
        const r = THREE.MathUtils.lerp(r1, r0, taper) * (0.75 + 0.25 * bulge);
        for (let k = 0; k <= rad; k++) {
          const a = (k / rad) * Math.PI * 2;
          const sin = Math.sin(a), cos = -Math.cos(a);
          n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
          v.set(pt.x + r * cos * N.x + r * sin * B.x,
                pt.y + r * cos * N.y + r * sin * B.y,
                pt.z + r * cos * N.z + r * sin * B.z);
          pos.push(v.x, v.y, v.z); norm.push(n.x, n.y, n.z); uv.push(k / rad, t);
        }
      }
      for (let k = 1; k <= segs; k++) for (let i = 1; i <= rad; i++) {
        const a = (rad + 1) * (k - 1) + (i - 1), b = (rad + 1) * k + (i - 1);
        const c = (rad + 1) * k + i, d = (rad + 1) * (k - 1) + i;
        idx.push(a, b, d, b, c, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setIndex(idx);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      return mesh;
    }
    let added = 0;
    function vStrand(side, z, r, r0, yTop, yBot, mat) {
      const root = new THREE.Vector3(side * (0.08 + rnd() * 0.06), capY(0.12, z * 0.5) + 0.004, z * 0.6 + j(0.01));
      const p1 = new THREE.Vector3(side * shellX(yTop, z, r), yTop + j(0.006), z);
      const tip = new THREE.Vector3(side * shellX(yBot, z, r), yBot + j(0.008), z);
      hairGroup.add(makeStrand([root, p1, tip], r0, 0.003, mat));
      added++;
    }
    // (a) tirai belakang-telinga sisi +1
    [0.10, 0.13, 0.16].forEach((z0, k) => {
      vStrand(1, z0, 0.42, 0.026, 0.15, -0.20, pickMat(k));
      vStrand(1, z0 + 0.015, 0.43, 0.026, 0.15, -0.20, pickMat(k + 1));
    });
    // (b) penguat telinga sisi +1
    [-0.04, -0.02, 0.0].forEach((z0, k) => {
      vStrand(1, z0, 0.42, 0.028, 0.10, -0.20, pickMat(k));
    });
    // (c) penguat sisi -1
    [-0.19, -0.17].forEach((z0, k) => {
      vStrand(-1, z0, 0.42, 0.026, 0.10, -0.15, pickMat(k));
    });

    window.__cacaFix13hStrands = added;
    console.log('[caca-baru] fix13h back-ear strands added=' + added + ' (belakang-telinga 11)');
  }









  // --- jalankan ke-21 fix runtime, urutan sama seperti harness ---
  fixCacaBaru(caca); // fix 1-7: rambut diputihkan, pita x0.65, poni stagger, tail tebal, cap rata, mata x1.15, kerah rata
  fixCacaHairFromCenter(caca); // FIX 8: 58 helai dari tengah (poni 18 + sisi 24 + belakang 16)
  fixCacaFix9(caca); // FIX 9: +72 helai + kerah hoodie dikecilin (kuncir TIDAK disentuh)
  fixCacaFix10(caca); // FIX 10: mangkok -> ratain + fuklin coklat, kepala x0.88, badan sesuai, tangan dikit
  fixCacaFix10b(caca); // FIX 10b: tutup strip coklat belakang+samping
  fixCacaFix10c(caca); // FIX 10c: helai penutup pita r=0,39
  fixCacaFix10d(caca); // FIX 10d: tutup pita pelipis sisi
  fixCacaFix10e(caca); // FIX 10e: tutup sisa pita sudut depan-sisi + kasarkan cap
  fixCacaFix10f(caca); // FIX 10f: tutup strip diagonal depan
  fixCacaFix10g(caca); // FIX 10g: helai diagonal lapis luar r=0,41
  fixCacaFix10h(caca); // FIX 10h: helai diagonal menyilang tutup celah strip
  fixCacaFix10i(caca); // FIX 10i: tutup sisa cap sudut samping-depan
  fixCacaFix11(caca); // FIX 11: kepala dikecilin LAGI x0,85 (kumulatif 0,748) (user 2026-12-01 10:28 WIB)
  fixCacaFix12(caca); // FIX 12: rambut dirapatkan, +~96 helai penyelip tutup botak (user 2026-12-01 10:30 WIB)
  fixCacaFix13(caca); // FIX 13: rambut BELAKANG dirapatkan, +52 helai penyelip lapis luar r=0,41 (user 2026-12-01 10:52 WIB)
  fixCacaFix13b(caca); // FIX 13b: tutup bercak terang sisi-belakang, +16 helai telinga-belakang r=0,425 (diagnosa raycast 10:55 WIB)
  fixCacaFix13c(caca); // FIX 13c: sisi kiri-kanan dirapatkan, +40 helai penyelip lapis luar r=0,41 (user 2026-12-01 11:01 WIB)
  fixCacaFix13d(caca); // FIX 13d: jambang + sudut pelipis, +32 helai r=0,415 (perintah berdiri 11:07 WIB — ronde 2)
  fixCacaFix13e(caca); // FIX 13e: depan-telinga, +24 helai r=0,42 tebal (perintah berdiri 11:07 WIB — ronde 3)
  fixCacaFix13f(caca); // FIX 13f: telinga, +24 helai r=0,425 tebal (perintah berdiri 11:07 WIB — ronde 4)
  fixCacaFix13g(caca); // FIX 13g: tirai telinga vertikal, +20 helai r=0,42/0,43 (perintah berdiri 11:07 WIB — ronde 5)
  fixCacaFix13h(caca); // FIX 13h: belakang-telinga + penguat, +11 helai (perintah berdiri 11:07 WIB — ronde 6 FINAL)

  // --- MERGE helai tengah (mesh baru dari fix) per (parent, material) ---
  // Helai dibuat makeStrand: BufferGeometry posisi/normal/uv + index,
  // ditambah langsung ke hairGroup dengan transform identitas, geometri
  // sudah di ruang lokal hairGroup. Merge = gabung atribut + offset
  // index; vertex/normal/uv SAMA PERSIS -> render identik, draw call
  // turun (342 helai -> ~3 mesh). Kuncir + rambut asli kode user TIDAK
  // disentuh (mereka ada di beforeMeshes).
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
    console.log('[caca-baru] merge strands: ' + list.length + ' mesh -> 1 (mat #' + (mat && mat.color ? mat.color.getHexString() : '?') + ')');
  }

  // --- settle pose idle (sama seperti harness: 12 frame) lalu ukur ---
  for (let i = 0; i < 12; i++) caca.update(0.016, i * 0.016, { mode: 'idle', speed: 1.0 });
  group.updateMatrixWorld(true);
  const fullBox = new THREE.Box3().setFromObject(group, true);
  const totalHeight = fullBox.max.y - fullBox.min.y;
  let headMesh = null;
  group.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    if (o.geometry.attributes.position.count === 3185) headMesh = o; // kepala (Sphere 64x48)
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
  console.log('[caca-baru] meshes=' + meshCount + ' (baru: ' + newMeshes.length + ' helai -> ' + mergedCount + ' merged)' +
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
    updateFn: (dt, time, mode, spd) => caca.update(dt, time, { mode, speed: spd }),
  };
}
window.buildCacaBaru = buildCacaBaru;
