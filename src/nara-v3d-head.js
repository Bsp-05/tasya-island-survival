// DEV ONLY — fungsi v3 Nara diekstrak VERBATIM dari anime-face-v3.html
// (countMeshes, checkNaN, fixInnerShellGap, findHairRoot, densifyNaraHairV3c, withRibbon).
// Dipakai harness nara-hybrid.html untuk membangun kepala Nara v3d
// (rambut navy dipanjangin sampai dada + poni lembut berlapis + tint gelap).
// File user TIDAK diubah; anime-face-v3.html sendiri TIDAK disentuh.

function countMeshes(g) {
  let n = 0;
  g.traverse((o) => { if (o.isMesh) n += 1; });
  return n;
}

function checkNaN(group, label) {
  const bad = [];
  group.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (!Number.isFinite(p.getX(i)) || !Number.isFinite(p.getY(i)) || !Number.isFinite(p.getZ(i))) {
        const chain = [];
        let cur = o;
        while (cur && cur !== group) { chain.unshift(cur.name || cur.type); cur = cur.parent; }
        const pp = o.parent ? o.parent.position : null;
        bad.push({ chain: chain.join('/'), verts: p.count, firstNaN: i,
          pivot: pp ? [pp.x.toFixed(3), pp.y.toFixed(3), pp.z.toFixed(3)].join(',') : '-',
          geo: o.geometry.type, params: o.geometry.parameters ? JSON.stringify(o.geometry.parameters).slice(0, 120) : '-' });
        break;
      }
    }
  });
  if (bad.length) {
    console.log('[nan]', label, 'BAD=' + bad.length);
    bad.forEach((b) => console.log('[nan-item]', label, JSON.stringify(b)));
  } else console.log('[nan]', label, 'clean');
  return bad;
}

function fixInnerShellGap(group, label) {
  let n = 0;
  group.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.parameters) return;
    const p = o.geometry.parameters;
    if (p.phiStart === undefined || p.phiLength === undefined) return;
    if (Math.abs(p.phiStart - Math.PI * 0.30) > 0.02) return;
    if (Math.abs(p.phiLength - Math.PI * 1.40) > 0.02) return;
    o.rotation.y = Math.PI / 2;
    n++;
  });
  console.log('[shellfix]', label, 'rotated', n);
  return n;
}

function findHairRoot(headGroup) {
  let best = null; let bestN = 0;
  headGroup.children.forEach((c) => {
    if (!c.isGroup) return;
    const n = countMeshes(c);
    if (n > bestN) { bestN = n; best = c; }
  });
  return best;
}

function densifyNaraHairV3c(root) {
  const u = root.userData;
  const headGroup = u.headGroup;
  const hairRoot = findHairRoot(headGroup);
  let hairMat = null;
  hairRoot.traverse((o) => {
    if (hairMat || !o.isMesh) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m && m.map) hairMat = m;
  });
  // (a) tint rambut ke navy gelap referensi (render 140,158,180 -> ref 54,74,107).
  hairRoot.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m && m.map && m.color) m.color.setRGB(0.42, 0.51, 0.64);
  });
  withRibbon(() => {
    // (b) poni lapis ke-2: 9 helai di antara 8 helai asli, lebih lebar,
    //     ujung di atas alis (tengah y>=0.14; luar menyapu ke pelipis).
    const fringe2 = [
      [-0.24, 0.10, 0.115], [-0.19, 0.15, 0.115], [-0.13, 0.17, 0.125],
      [-0.07, 0.14, 0.125], [-0.01, 0.17, 0.12], [0.05, 0.14, 0.125],
      [0.11, 0.17, 0.12], [0.17, 0.14, 0.125], [0.22, 0.10, 0.115],
    ];
    fringe2.forEach(([bx, dropY, w]) => {
      hairRoot.add(createLenticularHairRibbon([
        [bx * 0.35, 0.455, 0.218],
        [bx * 0.85, 0.31, 0.403],
        [bx * 1.02, dropY + 0.06, 0.416],
        [bx * 1.06, dropY, 0.400]
      ], w, 0.026, hairMat, 16, 1.02));
    });
    // (c) poni lapis ke-3: 5 helai pendek di dahi atas (isi celah atas).
    [-0.10, -0.05, 0.00, 0.05, 0.10].forEach((bx, i) => {
      const dropY = 0.19 + (i % 2) * 0.02;
      hairRoot.add(createLenticularHairRibbon([
        [bx * 0.35, 0.455, 0.226],
        [bx * 0.85, 0.34, 0.411],
        [bx * 1.02, dropY + 0.05, 0.424],
        [bx * 1.06, dropY, 0.408]
      ], 0.10, 0.024, hairMat, 16, 1.02));
    });
    // (c2) v3d: lapis poni ke-4, helai LEBAR di antara ujung runcing lapis 2
    //     supaya tepi poni lembut, tidak seperti sisir.
    const fringe4 = [
      [-0.16, 0.13, 0.145], [-0.08, 0.16, 0.15], [0.02, 0.13, 0.145],
      [0.09, 0.16, 0.15], [0.15, 0.13, 0.145],
    ];
    fringe4.forEach(([bx, dropY, w]) => {
      hairRoot.add(createLenticularHairRibbon([
        [bx * 0.35, 0.455, 0.226],
        [bx * 0.85, 0.31, 0.411],
        [bx * 1.02, dropY + 0.06, 0.424],
        [bx * 1.06, dropY, 0.408]
      ], w, 0.026, hairMat, 16, 1.02));
    });
    // (d) massa ubun-ubun (garis hijau): 6 helai mahkota + 2 helai sisi atas.
    for (let k = 0; k < 6; k++) {
      const a = ((k + 0.5) / 6) * Math.PI * 2;
      const sinA = Math.sin(a), cosA = Math.cos(a);
      hairRoot.add(createLenticularHairRibbon([
        [0, 0.51, 0],
        [sinA * 0.16, 0.48, cosA * 0.16],
        [sinA * 0.30, 0.40, cosA * 0.30],
        [sinA * 0.40, 0.27, cosA * 0.40]
      ], 0.21, 0.044, hairMat, 16, 0.85));
    }
    [-1, 1].forEach((side) => {
      const vol = [
        [[0.05, 0.48, 0.12], [0.26, 0.34, 0.30], [0.40, 0.08, 0.30], [0.43, -0.18, 0.24], 0.30],
        [[0.09, 0.46, 0.16], [0.30, 0.30, 0.32], [0.43, 0.02, 0.28], [0.45, -0.26, 0.20], 0.32],
      ];
      vol.forEach(([p0, p1, p2, p3, w]) => {
        hairRoot.add(createLenticularHairRibbon([
          [side * p0[0], p0[1], p0[2]],
          [side * p1[0], p1[1], p1[2]],
          [side * p2[0], p2[1], p2[2]],
          [side * p3[0], p3[1], p3[2]]
        ], w, 0.05, hairMat, 20, 1.0));
      });
    });
    // (f) v3d-nara: PONI LEMBUT (rombak tepi poni, lapis (b)/(c)/(c2) + 8
    //     helai asli TETAP di bawah sebagai isi rapat). Masalah v3c: semua
    //     helai jatuh lurus ke bawah, ujung di y yang hampir sama, jadi
    //     tepinya seperti sisir/gerigi. Perbaikan: lapis depan BARU, 13
    //     helai TIPIS (0.065-0.115) dengan panjang BERVARIASI (dropY
    //     0.03-0.19, selang-seling panjang-pendek, bukan gradasi rata),
    //     ujung MENYAPU KE SAMPING (tip x = bx * 1.25-1.9, makin ke luar
    //     makin menyapu) + titik ke-5 "hook" (ujung menekuk ke samping &
    //     sedikit naik) supaya ujung MELENGKUNG HALUS, bukan potongan
    //     lurus. z disusun 0.418-0.436 (di depan lapis lama 0.40-0.424)
    //     supaya lapis ini yang menentukan tepi poni. Helai ditandai
    //     userData.softBang: outline-nya dibuang di post hook fixNaraV3d
    //     supaya tepi tidak digaris hitam bergerigi. Plus 5 helai wispy
    //     pendek di dahi atas (lapis paling depan) + 2 helai tepi yang
    //     mengalir ke pelipis, menjembatani poni ke rambut samping.
    const softFringe = [
      // [bx, dropY, width, zFront] — tengah PENDEK (0.13-0.16, di atas
      // alis), luar lebih panjang & menyapu (0.06-0.10); helai LEBAR
      // (0.095-0.12) supaya saling tumpang tindih, bukan tali tipis.
      [-0.26, 0.06, 0.100, 0.420], [-0.21, 0.10, 0.110, 0.428],
      [-0.17, 0.08, 0.100, 0.420], [-0.12, 0.13, 0.120, 0.432],
      [-0.08, 0.15, 0.110, 0.424], [-0.03, 0.16, 0.120, 0.436],
      [0.02, 0.15, 0.120, 0.422], [0.06, 0.13, 0.110, 0.430],
      [0.11, 0.10, 0.110, 0.426], [0.15, 0.08, 0.100, 0.434],
      [0.19, 0.07, 0.100, 0.422], [0.23, 0.09, 0.100, 0.428],
      [0.26, 0.06, 0.095, 0.420],
    ];
    softFringe.forEach(([bx, dropY, w, zF]) => {
      const sweep = 1.10 + Math.abs(bx) * 0.6; // sapuan PELAN (v3d-1
      // kebablasan: 1.82x bikin ujung menanduk ke samping seperti antena)
      const tipX = bx * sweep;
      const hookX = tipX + Math.sign(bx || 1) * 0.02; // tekuk tipis saja
      const hookY = dropY + 0.012; // ujung sedikit naik = melengkung
      const m = createLenticularHairRibbon([
        [bx * 0.35, 0.455, 0.218],
        [bx * 0.85, 0.31, 0.403],
        [bx * 1.05, dropY + 0.07, zF - 0.006],
        [tipX, dropY, zF - 0.014],
        [hookX, hookY, zF - 0.020]
      ], w, 0.022, hairMat, 20, 1.02);
      m.userData.softBang = true;
      hairRoot.add(m);
    });
    // Wispy pendek dahi atas (isi celah, paling depan, sangat tipis).
    [-0.14, -0.07, 0.00, 0.07, 0.14].forEach((bx, i) => {
      const dropY = 0.21 + (i % 2) * 0.025;
      const tipX = bx * 1.25;
      const m = createLenticularHairRibbon([
        [bx * 0.35, 0.455, 0.226],
        [bx * 0.85, 0.34, 0.411],
        [bx * 1.10, dropY + 0.05, 0.432],
        [tipX, dropY, 0.418],
        [tipX + Math.sign(bx || 1) * 0.02, dropY + 0.015, 0.412]
      ], 0.062, 0.020, hairMat, 16, 1.02);
      m.userData.softBang = true;
      hairRoot.add(m);
    });
    // Helai tepi poni -> pelipis (v3d-1: ujung di x ±0.45, y 0.05 menanduk
    // horizontal seperti antena. Sekarang: ikuti lengkung kepala ke bawah,
    // membingkai pipi sampai rahang, ujung menekuk ke dalam).
    [-1, 1].forEach((side) => {
      const m = createLenticularHairRibbon([
        [side * 0.12, 0.44, 0.22],
        [side * 0.28, 0.30, 0.40],
        [side * 0.36, 0.10, 0.40],
        [side * 0.38, -0.12, 0.36],
        [side * 0.35, -0.08, 0.33]
      ], 0.10, 0.022, hairMat, 18, 1.02);
      m.userData.softBang = true;
      hairRoot.add(m);
    });
    // (f2) v3d-2: lapis poni paling depan, helai LEBAR (0.16-0.19) yang
    //     saling tumpang tindih — ujung runcing tiap helai jadi lebar &
    //     melengkung seperti kunci rambut anime, bukan gerigi tipis.
    //     z 0.44 (paling depan), dropY selang-seling 0.09/0.12.
    const broadFringe = [
      [-0.21, 0.09, 0.17], [-0.14, 0.12, 0.19], [-0.07, 0.09, 0.18],
      [0.00, 0.12, 0.19], [0.07, 0.09, 0.18], [0.14, 0.12, 0.19],
      [0.21, 0.09, 0.17],
    ];
    broadFringe.forEach(([bx, dropY, w]) => {
      const tipX = bx * 1.18;
      const m = createLenticularHairRibbon([
        [bx * 0.35, 0.455, 0.228],
        [bx * 0.85, 0.32, 0.412],
        [bx * 1.05, dropY + 0.07, 0.438],
        [tipX, dropY, 0.428],
        [tipX + Math.sign(bx || 1) * 0.02, dropY + 0.012, 0.422]
      ], w, 0.022, hairMat, 20, 1.02);
      m.userData.softBang = true;
      hairRoot.add(m);
    });
    // (g) v3d-nara: PANJANGIN RAMBUT SAMPAI DADA (user 2026-12-01 00:05 WIB,
    //     "nara rambutnya panjangin sampai se dada", sesuai referensi 2D).
    //     Helai asli sudah panjang, tapi ujungnya rata di sekitar bahu dan
    //     ketutup framing close-up kepala. Lapis panjang BARU di luar lapis
    //     asli: 12 helai luar + 8 helai dalam, ujung y -0.92..-1.00
    //     (torso-local sekitar -0.15, di bawah hem hoodie — sisi rambut di
    //     referensi menjuntai sampai pinggang) dengan titik ujung menekuk
    //     ke dalam (melengkung halus, bukan lurus). Plus 2 helai depan
    //     (chest lock) yang jatuh DI DEPAN dada sampai ujung y -0.58
    //     (torso-local 0.22, setinggi dada) + 2 helai pelipis panjang yang
    //     membingkai pipi sampai ujung y -0.45. Tetap navy gelap (hairMat
    //     yang sama, sudah di-tint), tetap rapat (lapis baru menumpuk di
    //     luar lapis asli, bukan menggantikannya).
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      const angle = -Math.PI * 0.76 + t * Math.PI * 1.52;
      const sinA = Math.sin(angle), cosA = -Math.cos(angle);
      const endY = -0.94 - (i % 3) * 0.03; // panjang bervariasi
      hairRoot.add(createLenticularHairRibbon([
        [sinA * 0.12, 0.468, cosA * 0.12 - 0.015],
        [sinA * 0.44, 0.20, cosA * 0.43 - 0.02],
        [sinA * 0.54, -0.18, cosA * 0.49 - 0.05],
        [sinA * 0.56, -0.52, cosA * 0.50 - 0.06],
        [sinA * 0.50, endY + 0.10, cosA * 0.44 - 0.05],
        [sinA * 0.42, endY, cosA * 0.38 - 0.04] // ujung menekuk ke dalam
      ], 0.20, 0.048, hairMat, 26, 1.0));
    }
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      const angle = -Math.PI * 0.72 + t * Math.PI * 1.44;
      const sinA = Math.sin(angle), cosA = -Math.cos(angle);
      const endY = -0.86 - (i % 2) * 0.04;
      hairRoot.add(createLenticularHairRibbon([
        [sinA * 0.16, 0.43, cosA * 0.16 - 0.02],
        [sinA * 0.42, 0.15, cosA * 0.41 - 0.03],
        [sinA * 0.49, -0.22, cosA * 0.45 - 0.05],
        [sinA * 0.50, -0.55, cosA * 0.44 - 0.05],
        [sinA * 0.44, endY, cosA * 0.38 - 0.04]
      ], 0.19, 0.042, hairMat, 22, 0.74));
    }
    // Chest lock depan (kiri-kanan): jatuh di depan dada, ujung di dada.
    [-1, 1].forEach((side) => {
      hairRoot.add(createLenticularHairRibbon([
        [side * 0.19, 0.40, 0.22],
        [side * 0.28, 0.12, 0.33],
        [side * 0.31, -0.20, 0.30],
        [side * 0.29, -0.48, 0.27],
        [side * 0.23, -0.58, 0.24] // ujung menekuk ke dalam, di dada
      ], 0.11, 0.026, hairMat, 24, 1.04));
      // Helai pelipis panjang: bingkai pipi sampai dada atas.
      hairRoot.add(createLenticularHairRibbon([
        [side * 0.20, 0.38, 0.22],
        [side * 0.31, 0.14, 0.33],
        [side * 0.34, -0.12, 0.29],
        [side * 0.33, -0.36, 0.25],
        [side * 0.28, -0.45, 0.22]
      ], 0.095, 0.024, hairMat, 20, 1.02));
    });
  }, window.__naraRibbon);
  // (e) kerah hoodie biru di pangkal leher (coretan hijau di bawah dagu).
  // v3d: sedikit lebih tinggi supaya tepinya mengintip di sekitar rahang.
  const collarMat = new THREE.MeshStandardMaterial({ color: '#8fbce3', roughness: 0.75, side: THREE.DoubleSide });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.25, 0.09, 24, 1, true), collarMat);
  collar.position.set(0, 0.485, 0.01);
  collar.scale.set(1.02, 1, 1.08);
  u.torsoGroup.add(collar);
  u.collarV3c = collar; // v3e: ikut dikecilkan saat kepala dikecilkan.
}

function withRibbon(fn, ribbon) {
  const prev = window.createLenticularHairRibbon;
  window.createLenticularHairRibbon = ribbon;
  try { return fn(); } finally { window.createLenticularHairRibbon = prev; }
}
