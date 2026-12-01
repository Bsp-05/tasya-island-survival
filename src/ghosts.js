// Pulau Tasya — Penjaga Api Unggun 3D: SETAN (game/src/ghosts.js).
// 3 hantu Indonesia sebagai musuh malam: Pocong, Kuntilanak, Tuyul.
// Diadaptasi dari kode user (dev-harness/setan-user.html, VERBATIM —
// file user TIDAK diubah; yang diambil hanya 3 builder model + animasi,
// dipindah ke namespace GHOST_* supaya tidak bentrok dengan game).
// Dihapus dari kode user: Tailwind CDN, Google Fonts, import map r169,
// OrbitControls, HUD/tombol preview, senter, environment malam (bulan,
// kabut, kunang-kunang, api kecil, palem — game sudah punya semuanya).
// Game pakai Three.js r152 UMD vendor lokal (window.THREE), 0 URL eksternal.
//
// Aturan main (perintah user 2026-12-01 11:30-11:34 WIB):
// - Setan keluar MALAM saja (siang tidak ada). spawn() di siang = no-op.
// - Setan + serigala MENCAR-MENCAR: spawn tersebar, sudut beda dari serigala.
// - Kalau API MATI, setan NYAMPERIN pemain (logika sama seperti serigala:
//   kejar pemain; api menyala + pagar = mundur ke zona aman; kipas = kabur).
// - Sentuhan setan = hawa dingin (-6 Warmth, cooldown 2 dtk/setan).
//   TIDAK menggigit / TIDAK mengurangi Health langsung (serigala tetap
//   satu-satunya yang menggigit) — supaya balance malam tidak brutal.
// - KUNTILANAK: rambut atas/botak diisi helai (cap padat + helai TubeGeometry
//   yang di-merge jadi 1 mesh) sampai tidak kelihatan botak dari sudut mana
//   pun; helai menempel mengikuti bentuk kepala, simetris kiri-kanan.
// - Lampu: maksimal 1 PointLight redup per hantu (Pocong aura, Kuntilanak
//   spektral, Tuyul 0). Semua mesh setan castShadow=false (malam hari,
//   hemat shadow pass).
//
// API sistem (dipakai main.js):
//   createGhostSystem(THREE, rng, { scene, getGroundHeight, collide, isNight })
//     .spawn(n)            spawn min(n,3) setan (Pocong, Kuntilanak, Tuyul)
//     .remove()            hapus semua setan dari scene + dispose
//     .update(dt, time, { playerPos, fireLit, safeR, onChill })
//     .scareNearFire(r)    fleeT=3 buat setan dalam radius r dari api
//     .teleport(dist, angles)  tes/shot: pindah semua setan ke lingkaran r
//     .getGhosts()         [{ kind, x, z, fleeT }] (debug)
//     .list                array entri setan aktif
//     .countMeshes()       { pocong, kuntilanak, tuyul, total }

const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// Tekstur prosedural (dari kode user, verbatim logic — CanvasTexture saja).
// ---------------------------------------------------------------------------
function ghostCreateShroudTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d6d0c0';
  ctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 83, 66, 0.14)' : 'rgba(245, 242, 232, 0.22)';
    ctx.fillRect(Math.random() * 256, Math.random() * 512, 1 + Math.random() * 2, 16 + Math.random() * 40);
  }
  for (let s = 0; s < 38; s++) {
    const x = Math.random() * 256;
    const y = Math.random() * 512;
    const r = 10 + Math.random() * 34;
    const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
    grad.addColorStop(0, 'rgba(66, 52, 34, 0.42)');
    grad.addColorStop(0.6, 'rgba(94, 78, 52, 0.22)');
    grad.addColorStop(1, 'rgba(94, 78, 52, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let c = 0; c < 22; c++) {
    const y = Math.random() * 512;
    ctx.strokeStyle = 'rgba(56, 48, 36, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + 6, 170, y - 6, 256, y + 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function ghostCreateGownTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#e2e8f0');
  grad.addColorStop(0.55, '#cbd5e1');
  grad.addColorStop(0.85, '#94a3b8');
  grad.addColorStop(1, '#475569');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 450);
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = (x / 8) % 2 === 0 ? 'rgba(30, 41, 59, 0.16)' : 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(x, 0, 4, 460);
  }
  for (let i = 0; i < 30; i++) {
    const x = Math.random() * 256;
    const y = 260 + Math.random() * 200;
    const r = 8 + Math.random() * 24;
    const stain = ctx.createRadialGradient(x, y, 1, x, y, r);
    stain.addColorStop(0, 'rgba(51, 41, 35, 0.45)');
    stain.addColorStop(1, 'rgba(51, 41, 35, 0)');
    ctx.fillStyle = stain;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let x = 0; x < 256; x += 3) {
    const toothLen = 15 + Math.sin(x * 0.19) * 18 + Math.random() * 28;
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x, 445, 2.5, toothLen);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function ghostCreateHairTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 512);
  for (let i = 0; i < 340; i++) {
    const startX = Math.random() * 256;
    const len = 340 + Math.random() * 170;
    const wave = (Math.random() - 0.5) * 26;
    ctx.strokeStyle = i % 4 === 0 ? '#1e293b' : '#06080d';
    ctx.lineWidth = 2 + Math.random() * 3.5;
    ctx.beginPath();
    ctx.moveTo(startX, 0);
    ctx.bezierCurveTo(startX + wave, len * 0.35, startX - wave, len * 0.7, startX + wave * 0.6, len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------------------------------------------------------------------
// Helper: gabung banyak TubeGeometry jadi 1 BufferGeometry (1 draw call).
// ---------------------------------------------------------------------------
function ghostMergeGeometries(THREE, geos) {
  let vCount = 0;
  let iCount = 0;
  for (const g of geos) {
    vCount += g.attributes.position.count;
    iCount += g.index.count;
  }
  const pos = new Float32Array(vCount * 3);
  const nor = new Float32Array(vCount * 3);
  const uv = new Float32Array(vCount * 2);
  const idx = new Uint32Array(iCount);
  let vo = 0;
  let io = 0;
  for (const g of geos) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, vo * 3);
    nor.set(g.attributes.normal.array, vo * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
    const ia = g.index.array;
    for (let i = 0; i < ia.length; i++) idx[io + i] = ia[i] + vo;
    vo += n;
    io += ia.length;
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  merged.setIndex(new THREE.BufferAttribute(idx, 1));
  return merged;
}

// ---------------------------------------------------------------------------
// 1. POCONG (dari kode user createPocong — kain kafan lathe + ikatan tali
//    + wajah gelap + mata kuning menyala + aura; animasi lompat).
//    DIKURUSIN + DIKECILIN (user 2026-12-01 12:45 WIB: "pocongnya dari
//    kaki sampai kepala kurusin (kecilin), sama kepala kecilin") — profil
//    kafan ×0,78 (radius maks 0,27 -> 0,211), kepala 0,115 -> 0,090,
//    simpul atas + tali + mata disesuaikan ke badan yang lebih ramping.
//    KERUCUT KEPALA DIKECILIN LAGI (user 2026-12-01 12:50 WIB: "kecilin
//    lagi kerucut di kepala, paling kecil itu kerucut, biar kayak iketan
//    pocong") — simpul atas 0,12×0,24 -> kerucut kecil 0,04×0,10, lalu
//    dibulatkan jadi simpul ikatan (bola pipih r=0,038, skala y 1,25) di
//    y=1,815: cuma tonjolan bulat kecil yang nongol di atas kafan, kayak
//    simpul tali pengikat, bukan kerucut runcing.
//    DIKURUSIN LAGI (user 2026-12-01 12:57 WIB: "kecilin lagi badan
//    pocongnya, kurang tipis") — profil kafan ×0,78 LAGI (kumulatif
//    ×0,61 dari asli; radius maks 0,211 -> 0,165), tali ikatan ikut
//    ×0,78, posisi muka disesuaikan ke permukaan kafan yang lebih
//    ramping (z 0,125 -> 0,10). Kepala + simpul ikatan TIDAK diubah.
//    PERHALUS (user 2026-12-01 13:00-13:01 WIB: "dikit lagi, tali
//    bulet-bulet kamu nggak tipisin? yang di kepala kecilnya sama kayak
//    yang paling kecil" + "biar kayak iketan") — profil kafan ×0,9
//    LAGI (kumulatif ×0,55 dari asli; radius maks 0,165 -> 0,149),
//    tali ikatan DITIPISIN (tube 0,018 -> 0,012) + ring disesuaikan
//    ke badan yang lebih kurus, muka z 0,10 -> 0,09; simpul atas
//    diganti jadi SIMPUL TALI ASLI (TorusKnot kecil bahan tali,
//    lebar total ~0,026 = sekecil diameter tube tali terkecil) —
//    kebaca sebagai ikatan tali yang diikat, bukan bola polos.
//    RING + SIMPUL (user 2026-12-01 13:06-13:07 WIB: coretan HIJAU
//    atas = simpul kepala JANGAN dikecilin, sudah pas; coretan HIJAU
//    bawah = cincin tali di leher/badan atas yang DIKECILIN ("yang
//    kayak ring"); "balikin lagi yang di kepala") — cincin tali
//    DITIPISIN LAGI (tube 0,012 -> 0,008) + lingkar dirapatkan ke badan
//    (margin 0,003 -> 0,002); simpul kepala dibalikin ke BOLA PIPIH
//    kecil (bukan TorusKnot berbelit), ukuran TETAP sekecil tali
//    terkecil (lebar ~0,026) sesuai "sudah pas" dari coretan hijau atas.
//    SIMPUL DIKECILIN KE TENGAH (user 2026-12-01 13:15 WIB: "ikatannya
//    kecilin beb, yang di kepala") — bola 0,038 kegedean, tapi jangan
//    sekecil 0,013 yang dulu sampai hilang: r=0,025 (lebar ~0,05),
//    y 1,815 -> 1,805 supaya tetap duduk di cincin atas.
//    KOREKSI (user 2026-12-01 13:20 WIB: "yang ilang malah buletan di
//    kepala itu, ring nya beb, yang dikecilin") — yang harus DIKECILIN
//    itu RING di kepala, BUKAN bolanya: bola dibalikin ke 0,038 (jelas
//    kelihatan, jangan dikecilin lagi), ring kepala (y=1,79) yang
//    dikecilin — tube 0,008 -> 0,005 + lingkar dirapatkan ke kafan
//    (r 0,062 -> 0,0605, tonjolan ~0,010 -> ~0,0055). Ring leher/badan/
//    kaki TIDAK diubah (tube tetap 0,008).
//    Tinggi tetap ~1,9; lompat + gemetar + aura + perilaku tidak berubah.
// ---------------------------------------------------------------------------
function ghostCreatePocong(THREE) {
  const root = new THREE.Group();
  root.name = 'Pocong';
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const shroudTex = ghostCreateShroudTexture(THREE);
  const shroudMat = new THREE.MeshStandardMaterial({ map: shroudTex, roughness: 0.92, metalness: 0.02 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x8c8270, roughness: 0.95 });

  const bodyProfile = [
    new THREE.Vector2(0.043, 0.02),
    new THREE.Vector2(0.077, 0.14),
    new THREE.Vector2(0.115, 0.34),
    new THREE.Vector2(0.098, 0.55),
    new THREE.Vector2(0.137, 0.85),
    new THREE.Vector2(0.149, 1.18),
    new THREE.Vector2(0.121, 1.38),
    new THREE.Vector2(0.071, 1.46),
    new THREE.Vector2(0.115, 1.63),
    new THREE.Vector2(0.060, 1.79),
  ];
  const shroudGeo = new THREE.LatheGeometry(bodyProfile, 18);
  const pos = shroudGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ripple = Math.sin(vy * 14 + vx * 9) * 0.008;
    pos.setXYZ(i, vx + ripple, vy, vz + ripple * 0.8);
  }
  shroudGeo.computeVertexNormals();
  const shroudMesh = new THREE.Mesh(shroudGeo, shroudMat);
  bodyPivot.add(shroudMesh);

  // Simpul IKATAN di atas kepala — BOLA PIPIH (dikembalikan ke ukuran
  // JELAS r=0,038 atas koreksi user 2026-12-01 13:20 WIB: "yang ilang
  // malah buletan di kepala itu, ring nya beb, yang dikecilin" — yang
  // dikecilin itu RING kepala, BUKAN bola. Bola 0,025 sempat dibaca
  // user sebagai "ilang" karena terlalu kecil; 0,038 = ukuran yang
  // dulu ditandai HIJAU user sebagai "sudah pas, jangan dikecilin".
  // JANGAN dikecilin lagi. Bukan TorusKnot berbelit, bukan kerucut.
  // Nama variabel dipertahankan supaya animasi goyangan saat lompat
  // tetap jalan.
  const topKnotFlare = new THREE.Mesh(
    new THREE.SphereGeometry(0.038, 12, 10),
    ropeMat,
  );
  topKnotFlare.scale.set(1, 1.25, 1);
  topKnotFlare.position.set(0.005, 1.815, -0.005);
  bodyPivot.add(topKnotFlare);

  // RING KEPALA — KOREKSI user 2026-12-01 13:25 WIB: "tipisnya jangan,
  // tapi kecilin" + "lingkarnya kecilin biar pas di bawah bola".
  // JANGAN ditipisin: tube BALIK ke 0,008 (tebal semula). Yang
  // dikecilin LINGKARNYA: r 0,0605 -> 0,040 + naik y 1,79 -> 1,80
  // supaya ring duduk PAS di bawah/melingkari dasar bola simpul
  // (bola r 0,038 di y 1,815; di y=1,80 penampang bola ~0,036, jadi
  // ring r 0,040 tube 0,008 melingkari dasar bola dengan rapat,
  // tonjolan ~0,012 — lingkar 0,380 -> 0,251, -34%). Ring di y=1,79
  // r sekecil ini bakal ketelen kafan (radius kafan 0,060), jadi
  // HARUS naik ke y=1,80. Ring leher/badan/kaki TIDAK diubah.
  // Bola simpul kepala (r 0,038) TIDAK diubah.
  const tieHeights = [
    { y: 1.80, r: 0.040, tube: 0.008 },
    { y: 1.46, r: 0.073, tube: 0.008 },
    { y: 0.55, r: 0.100, tube: 0.008 },
    { y: 0.14, r: 0.079, tube: 0.008 },
  ];
  for (const t of tieHeights) {
    const tie = new THREE.Mesh(new THREE.TorusGeometry(t.r, t.tube, 7, 16), ropeMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.y = t.y;
    bodyPivot.add(tie);
  }

  const faceGroup = new THREE.Group();
  faceGroup.position.set(0, 1.63, 0.09);
  bodyPivot.add(faceGroup);
  const darkFace = new THREE.Mesh(
    new THREE.SphereGeometry(0.090, 14, 14),
    new THREE.MeshStandardMaterial({ color: 0x161412, roughness: 0.95 }),
  );
  darkFace.scale.set(0.88, 1.12, 0.55);
  faceGroup.add(darkFace);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const glowEyes = [];
  for (const ex of [-0.028, 0.028]) {
    const socket = new THREE.Mesh(
      new THREE.SphereGeometry(0.019, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x050505 }),
    );
    socket.position.set(ex, 0.02, 0.038);
    faceGroup.add(socket);
    const glowEye = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), eyeMat);
    glowEye.position.set(ex, 0.02, 0.049);
    faceGroup.add(glowEye);
    glowEyes.push(glowEye);
  }

  // 1 cahaya redup (aura hijau pucat) — sesuai budget: maks 1 per hantu.
  const aura = new THREE.PointLight(0xd9f99d, 0.5, 3.2);
  aura.position.set(0, 1.5, 0.35);
  bodyPivot.add(aura);

  return {
    root,
    bodyPivot,
    topKnotFlare,
    glowEyes,
    aura,
    // ANIMASI (pilihan Tasya, user serahkan penuh 2026-12-01 11:48 WIB):
    // lompat (kode user) + 3 tambahan: (1) GEMETAR — goyangan kecil
    // frekuensi tinggi di badan (shiver) supaya tidak kaku; (2) aura
    // hijau berdenyut mengikuti lompatan (terang di puncak lompat);
    // (3) makin dekat pemain, Pocong makin membungkuk ke depan +
    // mata menyala membesar (fx.close 0..1 dari sistem).
    update(dt, time, fx) {
      const close = fx && typeof fx.close === 'number' ? fx.close : 0;
      const hopCycle = time * 3.4;
      const hopWave = Math.max(0, Math.sin(hopCycle));
      bodyPivot.position.y = Math.pow(hopWave, 1.6) * 0.28;
      bodyPivot.position.z = Math.sin(hopCycle * 0.5) * 0.22;
      bodyPivot.rotation.x = Math.cos(hopCycle) * 0.14 + close * 0.12;
      bodyPivot.rotation.z = Math.sin(hopCycle * 0.5) * 0.05 + Math.sin(time * 23) * (0.015 + close * 0.015);
      topKnotFlare.rotation.x = -Math.cos(hopCycle) * 0.25;
      aura.intensity = 0.5 + hopWave * 0.35 + close * 0.25;
      const eyeScale = 1 + close * 0.4 + hopWave * 0.15;
      for (const e of glowEyes) e.scale.setScalar(eyeScale);
    },
  };
}

// ---------------------------------------------------------------------------
// 2. KUNTILANAK (dari kode user createKuntilanak — gaun sobek, rambut
//    panjang, mata merah, melayang) + PERBAIKAN RAMBUT BOTAK.
//    LENGAN + SLEEVE DIHAPUS TOTAL (user 2026-12-01 13:29 WIB: "hapus
//    aja lah beb, jelek") — sempat dibalikin ke kode asli 13:21 WIB,
//    tetap jelek menurut user. Kembali ke v5: gaun putih ngambang,
//    TIDAK ADA lengan/tangan/cakar. LEHER DIPENDEKIN 13:29 WIB
//    (0.30 -> 0.20, kepala turun 2.00 -> 1.94).
//    Masalah kode user: kepala = bola kulit pucat; tirai rambut belakang
//    (silinder terbuka) cuma menutup belakang ~198°, TIDAK ADA penutup
//    ubun-ubun — dari depan/samping/atas, ubun-ubun + dahi atas kelihatan
//    kulit pucat = "botak". Perbaikan (runtime, di file game ini):
//      (a) cap padat gelap mengikuti bentuk ellipsoid kepala (sphere
//          segment, skala 4.5% lebih besar dari kulit) sampai garis
//          rambut di atas mata — kulit ubun-ubun tertutup penuh;
//      (b) cap tekstur helai (tekstur rambut user, alphaTest) di atasnya;
//      (c) ~26 helai TubeGeometry dari garis rambut depan, melewati ubun,
//          turun ke belakang menyatu ke tirai rambut — simetris kiri-kanan,
//          menempel di permukaan kepala (bukan berdiri/mahkota).
//    Total tambahan: 3 draw call (cap padat + cap helai + helai merge).
// ---------------------------------------------------------------------------
//      (c) 49 helai TubeGeometry (merge 1 mesh): dahi -> ubun -> belakang,
//          sisi kepala, + helai panjang menempel di tirai belakang —
//          simetris kiri-kanan, rebah mengikuti permukaan kepala.
//    Total tambahan: 3 draw call (cap padat + cap helai + helai merge).
//    DENSIFIKASI (user 2026-12-01 11:48 WIB): dari 14 helai -> 49 helai —
//    seluruh rambut harus PADAT lebat, tidak tipis/jarang di bagian mana
//    pun (depan, samping, belakang, atas); helai rebah, bukan berdiri.
//    MUKA (user 2026-12-01 12:40 WIB): muka jadi strip tipis nyatu sama
//    jubah ("kunti ilang") — referensi = kode ASLI user: oval pucat lebar,
//    mata merah, mulut hitam, dibingkai rambut. Kulit TETAP pucat (jangan
//    diubah warna). Perbaikan: helai depan digeser keluar + disempitkan
//    (muka kebuka lebar), rim cap dinaikkan (dahi pucat kelihatan), leher
//    + dagu ditambahkan (muka terpisah dari jubah).
//    RAMBUT DIBULETIN + DIKECILIN (user 2026-12-01 12:43 WIB): massa rambut
//    kotak/rata di atas kepala -> mengikuti lengkung bulat kubah kepala;
//    massa rambut lebih ramping. Caranya: tepi atas tirai belakang
//    diturunkan + disempitkan (bukan lagi garis rata paling atas), cap
//    + helai dirapatkan ke kepala, helai depan disempitkan.
//    LENGAN TETAP DIHAPUS (user 11:54 WIB) + GAUN + TEPI SOBEK TETAP ADA
//    (user 12:42 WIB, coretan hijau = jangan dihapus): yang dihapus cuma
//    silinder lengan + bola tangan; gaun putih + noda/sobeknya utuh.
//    RAPIHIN (user 2026-12-01 12:52 WIB "rambutnya nggak rapi") +
//    TEMPELAN (user 12:53 WIB "yang depan kayak tempelan"): helai ubun
//    dihaluskan (punggung ubun berundak + pusaran di puncak) + ujung
//    bawah diratakan (dulu bergerigi); helai depan DATAR (plane) diganti
//    kunci rambut tube 3D yang menyatu; goyangan helai depan
//    dicerminkan simetris (dulu fasenya beda -> selalu miring beda);
//    mata + mulut sedikit ditenggelamkan supaya muka tidak seperti
//    topeng yang ditempel.
//    LENGAN + SLEEVE DIHAPUS TOTAL (user 2026-12-01 13:29 WIB:
//    "hapus aja lah beb, jelek"): sempat dibalikin ke kode asli 13:21
//    WIB (lengan pucat silinder 0.032->0.024 + sleeve BIDANG DATAR
//    PlaneGeometry 0.52 x 0.42), tetap jelek menurut user — dihapus
//    lagi, kembali ke v5 gaun ngambang tanpa lengan. Tangan cakar
//    tetap tidak ada (user 12:55 WIB).
//    LEHER DIPENDEKIN (user 13:29 WIB): 0.30 -> 0.20, kepala 2.00 ->
//    1.94; leher tampak 0.098 -> 0.038, dagu berjarak 0.032 dari gaun.
// ---------------------------------------------------------------------------
function ghostKuntiHairStrands(THREE) {
  const geos = [];
  // Lapisan helai di permukaan ellipsoid kepala. u: 0 = dahi, PI/2 = ubun,
  // PI = belakang. scale = jarak helai dari kulit (1.06 dalam, 1.11 luar).
  function headStrand(x0, uStops, radius, scale, tubular) {
    const a = 0.145 * 0.88 * scale;
    const b = 0.145 * 1.12 * scale;
    const c = 0.145 * 0.94 * scale;
    const s = Math.sqrt(Math.max(0.04, 1 - (x0 / a) * (x0 / a)));
    // RAPIHIN (ronde 4): dulu y = b*sin(u)*s — helai luar (s kecil)
    // puncak ubun-ubunnya jauh lebih rendah dari helai tengah, jadi
    // punggung ubun berundak + ujung-ujungnya berkumpul jadi pusaran di
    // puncak. Sekarang y = b*sin(u)*(0.6+0.4*s): puncak helai luar
    // terangkat, punggung ubun halus dan rata.
    const yf = 0.6 + 0.4 * s;
    const pts = uStops.map((u) => new THREE.Vector3(x0, b * Math.sin(u) * yf, c * Math.cos(u) * s));
    // Ujung bawah RATA (ronde 4): dulu ujung helai (u=3.9) berakhir di
    // y -0.03..-0.12 tergantung s -> tepi bawah rambut bergerigi, panjang
    // tidak rata. Helai yang sampai ke belakang (u akhir >= 3.0)
    // diteruskan lurus ke bawah sampai y -0.135 yang sama — hemline rata.
    if (uStops[uStops.length - 1] >= 3.0) {
      const last = pts[pts.length - 1];
      pts.push(new THREE.Vector3(last.x, -0.125, last.z));
      pts.push(new THREE.Vector3(last.x, -0.135, last.z * 1.02));
    }
    geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), tubular, radius, 5, false));
  }
  const uLong = [0.15, 0.7, 1.2, 1.57, 2.0, 2.5, 3.0, 3.5, 3.9];
  // Lapisan DALAM (20 helai): dahi -> ubun -> belakang bawah, rapat.
  // Skala 1.04 (dulu 1.06): helai dirapatkan ke kepala — rambut lebih
  // ramping mengikuti kubah (user 12:43 WIB "kecilin").
  for (const x0 of [0.010, 0.028, 0.045, 0.062, 0.077, 0.090, 0.101, 0.111, 0.119, 0.125]) {
    for (const sgn of [-1, 1]) headStrand(x0 * sgn, uLong, 0.0068, 1.04, 16);
  }
  // Lapisan LUAR (12 helai): volume di atas lapisan dalam.
  for (const x0 of [0.015, 0.05, 0.085]) {
    for (const sgn of [-1, 1]) headStrand(x0 * sgn, uLong, 0.006, 1.08, 16);
  }
  // Sisi kepala (6 helai): ubun turun ke sisi, 3 jalur per sisi.
  for (const sgn of [-1, 1]) {
    headStrand(0.118 * sgn, [0.9, 1.4, 1.9, 2.4], 0.006, 1.04, 10);
    headStrand(0.124 * sgn, [0.6, 1.1, 1.6, 2.1], 0.006, 1.06, 10);
    headStrand(0.128 * sgn, [0.4, 0.9, 1.4, 1.9], 0.0058, 1.04, 10);
  }
  // Sisi depan (4 helai): membingkai wajah dari ubun ke pipi.
  for (const sgn of [-1, 1]) {
    headStrand(0.126 * sgn, [0.35, 0.8, 1.3, 1.8], 0.006, 1.05, 10);
    headStrand(0.122 * sgn, [0.5, 1.0, 1.5, 2.0], 0.0058, 1.06, 10);
  }
  // Tirai belakang (7 helai): helai panjang menempel di permukaan tirai
  // rambut (kerucut: radius membesar ke bawah), dari ubun ke punggung.
  // r(y) = radius tirai pada tinggi y (0.155 di atas -> 0.32 di bawah).
  for (const x0 of [0, 0.05, -0.05, 0.10, -0.10, 0.14, -0.14]) {
    const pts = [];
    for (let k = 0; k <= 4; k++) {
      const y = 0.15 - k * 0.26; // 0.15 .. -0.89
      const r = 0.155 + (0.18 - y) / 1.28 * 0.165;
      const z = -Math.sqrt(Math.max(0.0004, r * r - x0 * x0)) * 1.02;
      pts.push(new THREE.Vector3(x0, y, z));
    }
    geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.007, 5, false));
  }
  return ghostMergeGeometries(THREE, geos);
}

function ghostCreateKuntilanak(THREE) {
  const root = new THREE.Group();
  root.name = 'Kuntilanak';
  const floatPivot = new THREE.Group();
  floatPivot.position.y = 0.28;
  root.add(floatPivot);

  const gownTex = ghostCreateGownTexture(THREE);
  const gownMat = new THREE.MeshStandardMaterial({
    map: gownTex, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.88,
  });
  const hairTex = ghostCreateHairTexture(THREE);
  const hairMat = new THREE.MeshStandardMaterial({
    map: hairTex, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.92,
  });
  const paleSkinMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 });

  const gownGeo = new THREE.CylinderGeometry(0.16, 0.46, 1.62, 22, 12, true);
  const gPos = gownGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const vx = gPos.getX(i);
    const vy = gPos.getY(i);
    const vz = gPos.getZ(i);
    const angle = Math.atan2(vz, vx);
    const tDown = (0.81 - vy) / 1.62;
    const drape = Math.sin(angle * 7 + vy * 3) * 0.035 * tDown;
    gPos.setXYZ(i, vx + Math.cos(angle) * drape, vy, vz + Math.sin(angle) * drape);
  }
  gownGeo.computeVertexNormals();
  const gownMesh = new THREE.Mesh(gownGeo, gownMat);
  gownMesh.position.y = 0.85;
  floatPivot.add(gownMesh);

  const upperTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.36, 14), gownMat);
  upperTorso.position.y = 1.56;
  floatPivot.add(upperTorso);

  // LENGAN + SLEEVE DIHAPUS TOTAL (user 2026-12-01 13:29 WIB: "hapus
  // aja lah beb, jelek") — lengan pucat + sleeve bidang datar yang
  // dibalikin ke kode asli (13:21 WIB) ternyata tetap jelek menurut
  // user. Kembali ke v5: gaun putih ngambang, TIDAK ADA lengan/tangan/
  // cakar. Tidak ada sisa referensi leftArm/rightArm/sleeves di sini.

  // LEHER (user 2026-12-01 12:40 WIB): muka nyatu sama jubah karena
  // kepala langsung nempel di torso atas tanpa leher. Leher kulit pucat
  // (SAMA seperti muka, warna asli 0xcbd5e1 — jangan diubah) memisahkan
  // oval muka dari jubah putih lewat bentuk: kolom leher sempit di antara
  // kepala lebar dan torso — bukan lewat warna.
  // LEHER DIPENDEKIN (user 2026-12-01 13:29 WIB, "lehernya bener kata
  // kamu, pendekin"): tinggi 0.30 -> 0.20, kepala ikut turun 2.00 ->
  // 1.94 — leher tampak 0.098 -> 0.038, dagu tetap berjarak 0.032 dari
  // gaun (tidak nempel).
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.06, 0.2, 12), paleSkinMat);
  neck.position.y = 1.79;
  floatPivot.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.94, 0.02);
  floatPivot.add(headGroup);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 16), paleSkinMat);
  headMesh.scale.set(0.88, 1.12, 0.94);
  headGroup.add(headMesh);

  // DAGU (batas rahang): tonjolan kecil di bawah muka supaya dagu +
  // rahang kebaca — muka tidak mengalir lurus ke leher/jubah.
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), paleSkinMat);
  chin.scale.set(1.15, 0.72, 0.9);
  chin.position.set(0, -0.132, 0.05);
  headGroup.add(chin);

  // MATA + MULUT DITENGGELAMKAN (ronde 4 "tempelan"): dulu soket + pupil
  // + mulut menonjol di permukaan muka seperti bola ditempel -> muka
  // kebaca seperti topeng putih yang ditempel. Sekarang soket/pupil/
  // mulut masuk sedikit ke dalam kepala — mata jadi cekungan, mulut jadi
  // bukaan gelap, bukan tempelan.
  const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
  for (const ex of [-0.044, 0.044]) {
    const socket = new THREE.Mesh(
      new THREE.SphereGeometry(0.021, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x0f172a }),
    );
    socket.position.set(ex, 0.015, 0.110);
    headGroup.add(socket);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), eyeGlowMat);
    pupil.position.set(ex, 0.015, 0.124);
    headGroup.add(pupil);
  }
  const mouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.025, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x1e1b18 }),
  );
  mouth.scale.set(0.8, 1.3, 0.35);
  mouth.position.set(0, -0.065, 0.113);
  headGroup.add(mouth);

  // Tirai rambut belakang (kode user) — menutup belakang ~198°.
  // DIBULETIN + DIKECILIN (user 2026-12-01 12:43 WIB): dulu tepi atas
  // tirai (y +0.18, radius 0.155) LEBIH TINGGI dari kubah cap (+0.17)
  // dan menjorok ke samping kepala — dari depan kebaca sebagai garis
  // rata kotak di atas kepala. Sekarang tepi atas diturunkan ke +0.06
  // (pusat -0.58) dan disempitkan (radius atas 0.12, bawah 0.28):
  // di y +0.06, ujung tirai (x ±0.118) jatuh TEPAT DI DALAM siluet kubah
  // cap (x ±0.122) — tersembunyi, titik tertinggi siluet = kubah yang
  // BULAT. Tirai tetap menutup punggung (tumpang tindih dengan rim cap).
  const backHair = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.28, 1.28, 16, 6, true, Math.PI * 0.45, Math.PI * 1.1),
    hairMat,
  );
  backHair.position.set(0, -0.58, -0.02);
  headGroup.add(backHair);
  // KUNCI RAMBUT DEPAN 3D (ronde 4 "rapihin + tempelan", user 2026-12-01
  // 12:52-12:53 WIB): dulu 2 bidang datar PlaneGeometry (0.14 x 0.85)
  // digantung di kiri-kanan muka — dari depan kebaca seperti panel
  // hitam datar yang DITEMPEL (stiker), bukan rambut; ujungnya rata
  // seperti papan dipotong. Sekarang tiap sisi = 3 helai tube 3D
  // (radius 0.016-0.02) yang mengalir dari bawah kubah rambut, membingkai
  // pipi, sampai dada — punya volume, ujungnya meruncing ke bawah, dan
  // menyatu dengan massa rambut ubun-ubun. Material solid gelap SAMA
  // seperti helai ubun (strandMesh) supaya menyatu, bukan panel
  // bertekstur terpisah. Dua sisi DICERMINKAN persis (parameter sama,
  // x dikali -1) — sama panjang, sama sudut.
  const frontLockMat = new THREE.MeshStandardMaterial({ color: 0x0a0c10, roughness: 0.9 });
  const frontStrands = [];
  for (const side of [-1, 1]) {
    const sg = side;
    const lockGeos = [];
    // [x, y, z] x5 per helai: bawah kubah -> pipi -> dagu -> dada.
    const lockPaths = [
      [[0.085, 0.06, 0.115], [0.115, -0.08, 0.125], [0.12, -0.28, 0.105], [0.105, -0.48, 0.075], [0.095, -0.66, 0.05]],
      [[0.105, 0.08, 0.085], [0.135, -0.06, 0.10], [0.14, -0.28, 0.08], [0.125, -0.48, 0.05], [0.115, -0.68, 0.03]],
      [[0.125, 0.06, 0.05], [0.15, -0.06, 0.065], [0.155, -0.26, 0.045], [0.14, -0.44, 0.025], [0.13, -0.62, 0.015]],
    ];
    const lockRadii = [0.02, 0.018, 0.016];
    lockPaths.forEach((path, li) => {
      const pts = path.map(([px, py, pz]) => new THREE.Vector3(px * sg, py, pz));
      lockGeos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, lockRadii[li], 6, false));
    });
    const lockGroup = new THREE.Group();
    lockGroup.add(new THREE.Mesh(ghostMergeGeometries(THREE, lockGeos), frontLockMat));
    headGroup.add(lockGroup);
    frontStrands.push(lockGroup);
  }

  // --- PERBAIKAN BOTAK (tambahan game, bukan kode user) ---
  // (a) Cap padat gelap: sphere segment dari ubun sampai garis rambut
  //     (thetaLength 1.25 rad ~ 72°, tepi depan di y ~ +0.05 — di atas
  //     mata tapi memberi ruang dahi pucat supaya oval muka kebaca lebar
  //     seperti aslinya; dulu 1.45 rad, rim di +0.02, dahi ketutup penuh),
  //     skala 3% lebih besar dari bola kulit — mengikuti ellipsoid.
  const capGeo = new THREE.SphereGeometry(0.145, 24, 12, 0, TAU, 0, 1.25);
  const capSolid = new THREE.Mesh(
    capGeo,
    new THREE.MeshStandardMaterial({ color: 0x0a0c10, roughness: 0.95 }),
  );
  capSolid.scale.set(0.88 * 1.03, 1.12 * 1.03, 0.94 * 1.03);
  headGroup.add(capSolid);
  // (b) Cap tekstur helai di atas cap padat (detail helai dari tekstur user).
  const capStrands = new THREE.Mesh(capGeo, hairMat);
  capStrands.scale.set(0.88 * 1.05, 1.12 * 1.05, 0.94 * 1.05);
  headGroup.add(capStrands);
  // (c) Helai 3D (49 tube, merge 1 mesh): dahi -> ubun -> belakang.
  const strandMesh = new THREE.Mesh(
    ghostKuntiHairStrands(THREE),
    new THREE.MeshStandardMaterial({ color: 0x0a0c10, roughness: 0.9 }),
  );
  headGroup.add(strandMesh);

  // LENGAN + SLEEVE + TANGAN CAKAR SEMUA DIHAPUS (user 2026-12-01
  // 13:29 WIB: "hapus aja lah beb, jelek") — lengan pucat + sleeve
  // gaun yang sempat dibalikin ke kode asli (13:21 WIB) dihapus lagi.
  // Kuntilanak = gaun putih ngambang, tanpa lengan/tangan/cakar.

  // 1 cahaya redup (spektral biru dingin) — sesuai budget.
  const spectralLight = new THREE.PointLight(0x93c5fd, 0.7, 4.2);
  spectralLight.position.set(0, 1.35, 0.4);
  floatPivot.add(spectralLight);

  return {
    root,
    floatPivot,
    headGroup,
    gownMesh,
    backHair,
    frontStrands,
    spectralLight,
    // ANIMASI (pilihan Tasya, user serahkan penuh 2026-12-01 11:48 WIB):
    // melayang + goyang (kode user) + 3 tambahan: (1) rambut goyang —
    // tirai belakang + helai depan berayun pelan seirama melayang;
    // (2) makin dekat pemain, kepala makin miring + gaun mengembang
    // (fx.close 0..1 dari sistem); (3) cahaya spektral berdenyut pelan.
    // Lengan TIDAK ADA lagi (dihapus 13:29 WIB, user: jelek).
    update(dt, time, fx) {
      const close = fx && typeof fx.close === 'number' ? fx.close : 0;
      floatPivot.position.y = 0.28 + Math.sin(time * 1.65) * 0.12;
      floatPivot.position.x = Math.sin(time * 0.9) * 0.14;
      floatPivot.rotation.z = Math.sin(time * 1.2) * 0.05;
      headGroup.rotation.z = Math.sin(time * 1.4) * 0.16 + close * 0.12;
      headGroup.rotation.x = 0.08 + Math.cos(time * 1.8) * 0.06 + close * 0.08;
      backHair.rotation.z = Math.sin(time * 1.1) * 0.05;
      backHair.rotation.x = Math.sin(time * 0.8) * 0.03;
      for (let i = 0; i < frontStrands.length; i++) {
        // frontStrands[0] = sisi -1 (kunci kiri), [1] = sisi +1 (kunci
        // kanan). Goyang DICERMINKAN (ronde 4): dulu fasenya beda
        // (i*1.7) -> di foto beku kedua helai selalu miring beda ->
        // kelihatan tidak simetris/rapi. Sekarang fase sama, amplitudo
        // dicerminkan, jadi kedua kunci selalu simetris.
        frontStrands[i].rotation.z = (i === 0 ? 0.02 : -0.02) + (i === 0 ? 1 : -1) * Math.sin(time * 1.3) * 0.03;
      }
      const billow = 1 + Math.sin(time * 1.65) * 0.02 + close * 0.04;
      gownMesh.scale.set(billow, 1, billow);
      spectralLight.intensity = 0.7 + Math.sin(time * 2.2) * 0.15 + close * 0.2;
    },
  };
}

// ---------------------------------------------------------------------------
// 3. TUYUL (dari kode user createTuyul — kepala besar botak, kulit hijau
//    pucat, celana dalam putih, jongkok menyelinap; animasi jinjit).
// ---------------------------------------------------------------------------
function ghostCreateTuyul(THREE) {
  const root = new THREE.Group();
  root.name = 'Tuyul';
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0x8ea394, roughness: 0.72, metalness: 0.03 });
  const clothMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.88 });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 14), skinMat);
  torso.scale.set(0.92, 1.28, 0.96);
  torso.position.set(0, 0.43, 0.04);
  torso.rotation.x = 0.34;
  bodyPivot.add(torso);
  const loincloth = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.11, 0.15, 14), clothMat);
  loincloth.position.set(0, 0.29, 0.01);
  loincloth.rotation.x = 0.22;
  bodyPivot.add(loincloth);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0.14);
  bodyPivot.add(headGroup);
  const baldHead = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 18), skinMat);
  baldHead.scale.set(0.96, 1.06, 1.02);
  headGroup.add(baldHead);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 6), skinMat);
    ear.position.set(side * 0.18, -0.01, -0.01);
    ear.rotation.z = side * -1.15;
    headGroup.add(ear);
  }
  for (const ex of [-0.062, 0.062]) {
    const eyeBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.2 }),
    );
    eyeBall.scale.set(1.05, 1.15, 0.75);
    eyeBall.position.set(ex, 0.01, 0.158);
    headGroup.add(eyeBall);
    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(0.014, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfde047 }),
    );
    glint.position.set(ex, 0.014, 0.182);
    headGroup.add(glint);
  }
  const grin = new THREE.Mesh(
    new THREE.TorusGeometry(0.045, 0.008, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x1e293b }),
  );
  grin.rotation.z = Math.PI;
  grin.position.set(0, -0.068, 0.168);
  headGroup.add(grin);

  function createTuyulArm(sideSign) {
    const armPivot = new THREE.Group();
    // FIX TANGAN (user 2026-12-01 11:48 WIB — tangan Tuyul kelihatan
    // LEPAS): di kode user, pivot lengan di x=±0.16 padahal permukaan
    // torso di tinggi bahu cuma x~0.10 — lengan menggantung di samping
    // badan dengan celah; ujung lengan atas tidak masuk torso, dan tangan
    // (r=0.032) cuma bersentuhan tipis dengan ujung lengan bawah.
    // Perbaikan: pivot masuk ke ±0.11, lengan atas dipanjangin (0.2 ->
    // 0.24) supaya ujung atas masuk torso, bola bahu r=0.045 + bola siku
    // r=0.035 + bola pergelangan r=0.028 menjembatani tiap sambungan,
    // tangan dibesarin (r=0.042) dan dipindah tepat ke ujung lengan bawah.
    armPivot.position.set(sideSign * 0.11, 0.54, 0.08);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat);
    armPivot.add(shoulder);
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.24, 8), skinMat);
    upperArm.position.set(sideSign * 0.02, -0.05, 0.06);
    upperArm.rotation.x = -0.65;
    upperArm.rotation.z = sideSign * -0.25;
    armPivot.add(upperArm);
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), skinMat);
    elbow.position.set(0, -0.13, 0.12);
    armPivot.add(elbow);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.19, 8), skinMat);
    forearm.position.set(sideSign * -0.02, -0.1, 0.19);
    forearm.rotation.x = Math.PI / 2.3;
    forearm.rotation.z = sideSign * 0.35;
    armPivot.add(forearm);
    const wrist = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), skinMat);
    wrist.position.set(sideSign * -0.02, -0.085, 0.285);
    armPivot.add(wrist);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), skinMat);
    hand.position.set(sideSign * -0.03, -0.085, 0.29);
    armPivot.add(hand);
    return armPivot;
  }
  const leftArm = createTuyulArm(-1);
  const rightArm = createTuyulArm(1);
  bodyPivot.add(leftArm, rightArm);

  function createTuyulLeg(sideSign) {
    const legPivot = new THREE.Group();
    legPivot.position.set(sideSign * 0.085, 0.25, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.034, 0.16, 8), skinMat);
    thigh.position.set(0, -0.06, 0.04);
    thigh.rotation.x = -0.52;
    legPivot.add(thigh);
    // FIX (cek lanjutan tangan — lutut juga celah ~0.02 di kode user:
    // ujung paha dan ujung betis tidak bertemu di titik lutut): bola
    // lutut r=0.04 + bola pergelangan kaki r=0.03 menjembatani sambungan.
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), skinMat);
    knee.position.set(0, -0.113, 0.04);
    legPivot.add(knee);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.16, 8), skinMat);
    shin.position.set(0, -0.17, 0.03);
    shin.rotation.x = 0.42;
    legPivot.add(shin);
    const ankle = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), skinMat);
    ankle.position.set(0, -0.235, 0.03);
    legPivot.add(ankle);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.028, 0.11), skinMat);
    foot.position.set(0, -0.24, 0.06);
    legPivot.add(foot);
    return legPivot;
  }
  const leftLeg = createTuyulLeg(-1);
  const rightLeg = createTuyulLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // Timer cekikikan (diset sistem saat suara giggle berbunyi).
  let giggleT = 0;
  return {
    root,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    setGiggle(t) { giggleT = t; },
    // ANIMASI (pilihan Tasya, user serahkan penuh 2026-12-01 11:48 WIB):
    // menyelinap jinjit (kode user) + 2 tambahan: (1) saat cekikikan,
    // kepala mendongak ke belakang 0.6 detik (sinkron suara giggle);
    // (2) makin dekat pemain, gerakan makin lincah — tangan menggosok
    // lebih cepat + langkah menyelinap melebar (fx.close 0..1).
    update(dt, time, fx) {
      const close = fx && typeof fx.close === 'number' ? fx.close : 0;
      if (giggleT > 0) giggleT -= dt;
      const gig = Math.max(0, giggleT / 0.6);
      const sneakCycle = time * 4.2;
      bodyPivot.position.y = Math.abs(Math.sin(sneakCycle)) * 0.045;
      bodyPivot.position.z = Math.sin(time * 1.1) * (0.25 + close * 0.15);
      bodyPivot.rotation.z = Math.sin(sneakCycle) * 0.08;
      headGroup.rotation.y = Math.sin(time * 1.7) * 0.34;
      headGroup.rotation.z = Math.cos(time * 2.1) * 0.08;
      headGroup.rotation.x = -0.3 * gig;
      leftLeg.rotation.x = Math.sin(sneakCycle) * 0.38;
      rightLeg.rotation.x = -Math.sin(sneakCycle) * 0.38;
      const rubSpeed = 6.5 + gig * 4 + close * 3;
      leftArm.position.z = 0.08 + Math.sin(time * rubSpeed) * 0.025;
      rightArm.position.z = 0.08 - Math.sin(time * rubSpeed) * 0.025;
    },
  };
}

// ---------------------------------------------------------------------------
// Sistem setan: spawn malam, AI cermin serigala, hapus saat fajar.
// ---------------------------------------------------------------------------
const GHOST_KINDS = [
  { kind: 'pocong', speed: 3.4, chillRange: 1.5, build: ghostCreatePocong },
  { kind: 'kuntilanak', speed: 2.8, chillRange: 1.6, build: ghostCreateKuntilanak },
  { kind: 'tuyul', speed: 4.4, chillRange: 1.3, build: ghostCreateTuyul },
];

export function createGhostSystem(THREE, rng, opts) {
  const scene = opts.scene;
  const getGroundHeight = opts.getGroundHeight;
  const collide = opts.collide;
  const isNight = opts.isNight || (() => true);
  const audio = opts.audio || null; // suara setan (opsional, dari main.js)
  const list = [];

  function disposeGhost(g) {
    g.api.root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (m.map) m.map.dispose();
          m.dispose();
        }
      }
    });
  }

  function spawn(n) {
    // Setan keluar MALAM saja — di siang hari spawn ditolak.
    if (!isNight()) {
      console.warn('[ghosts] spawn ditolak: masih siang');
      return 0;
    }
    remove();
    const count = Math.max(0, Math.min(n || 3, GHOST_KINDS.length));
    for (let i = 0; i < count; i++) {
      const def = GHOST_KINDS[i];
      const api = def.build(THREE);
      // Hemat shadow pass: setan tidak melempar/menerima bayangan.
      api.root.traverse((o) => {
        if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; }
      });
      // MENCAR: sudut offset +60° dari pola serigala ((i/n)*TAU),
      // jarak 30 (serigala 34) — tidak berkelompok dengan serigala.
      const a = (i / count) * TAU + Math.PI / 3 + rng() * 0.5;
      const x = Math.cos(a) * 30;
      const z = Math.sin(a) * 30;
      api.root.position.set(x, getGroundHeight(x, z), z);
      api.root.rotation.y = Math.atan2(x, z); // menghadap api
      scene.add(api.root);
      list.push({
        kind: def.kind, api, group: api.root,
        speed: def.speed, chillRange: def.chillRange,
        fleeT: 0, chillT: 0,
        lastHalf: 0, lastSound: -99, soundGap: 5,
      });
    }
    if (count > 0) console.log(`[ghosts] spawn ${count}: pocong, kuntilanak, tuyul`);
    return count;
  }

  function remove() {
    for (const g of list) {
      scene.remove(g.group);
      disposeGhost(g);
    }
    list.length = 0;
  }

  function update(dt, time, ctx) {
    if (list.length === 0) return;
    const p = ctx.playerPos;
    for (const g of list) {
      const wp = g.group.position;
      const dP = Math.hypot(wp.x - p.x, wp.z - p.z);
      const dF = Math.hypot(wp.x, wp.z);
      let tx = p.x - wp.x;
      let tz = p.z - wp.z;
      let speed = g.speed;
      let moving = true;
      if (g.fleeT > 0) {
        g.fleeT -= dt;
        tx = wp.x; tz = wp.z; // kabur menjauhi api
        speed = 5.5;
      } else if (ctx.fireLit && dF < ctx.safeR) {
        tx = wp.x; tz = wp.z; // takut api/pagar: mundur
        speed = g.speed * 0.8;
      } else if (dP < 1.2) {
        moving = false; // sudah dekat, mengintai
      }
      const len = Math.hypot(tx, tz);
      if (moving && len > 0.01) {
        const step = speed * dt;
        wp.x += (tx / len) * step;
        wp.z += (tz / len) * step;
        g.group.rotation.y = Math.atan2(-(tx / len), -(tz / len));
        if (collide) collide(wp, 0.5);
        wp.y = getGroundHeight(wp.x, wp.z);
      }
      if (g.chillT > 0) g.chillT -= dt;
      if (dP < g.chillRange && g.chillT <= 0 && g.fleeT <= 0) {
        g.chillT = 2.0;
        if (ctx.onChill) ctx.onChill(g.kind, wp);
      }
      // --- Suara setan (malam saja; volume naik saat mendekat) ---
      if (audio) {
        const prox = Math.max(0, Math.min(1, 1 - dP / 25)); // 1 dekat, 0 jauh
        if (g.kind === 'pocong') {
          // "Dup" tiap mendarat: animasi lompat (builder) pakai hopCycle =
          // time*3.4; mendarat saat hopCycle melewati kelipatan ganjil PI.
          const half = Math.floor(time * 3.4 / Math.PI);
          if (half !== g.lastHalf) {
            g.lastHalf = half;
            if (half % 2 === 1 && prox > 0.02) audio.pocongThump(prox);
          }
        } else if (g.kind === 'kuntilanak') {
          if (dP < 14 && time - g.lastSound > g.soundGap) {
            g.lastSound = time;
            g.soundGap = 6 + rng() * 3;
            // ATURAN ASLI MITOS (user 2026-12-01, disetujui "iya"):
            // suara Kuntilanak TERBALIK — KERAS = JAUH, PELAN = DEKAT.
            // Makin pelan suaranya, makin dekat dia = makin waspada.
            // Hanya Kuntilanak yang dibalik; Pocong & Tuyul tetap normal.
            const invProx = 1 - prox; // dekat (prox 1) -> 0, jauh -> 1
            audio.kuntiWail(0.15 + 0.85 * invProx);
          }
        } else if (g.kind === 'tuyul') {
          if (dP < 12 && time - g.lastSound > g.soundGap) {
            g.lastSound = time;
            g.soundGap = 4 + rng() * 3;
            audio.tuyulGiggle(Math.max(0.15, prox));
            // Kepala mendongak saat cekikikan (animasi pilihan Tasya).
            if (g.api.setGiggle) g.api.setGiggle(0.6);
          }
        }
      }
      // fx.close 0..1 (1 = sangat dekat) buat animasi "makin dekat makin
      // menyeramkan": Pocong membungkuk + mata membesar, Kuntilanak
      // merentang + gaun mengembang, Tuyul makin lincah.
      g.api.update(dt, time, { close: Math.max(0, Math.min(1, 1 - dP / 12)) });
    }
  }

  function scareNearFire(radius) {
    let n = 0;
    for (const g of list) {
      const d = Math.hypot(g.group.position.x, g.group.position.z);
      if (d < radius) { g.fleeT = 3; n += 1; }
    }
    return n;
  }

  function teleport(dist, angles) {
    list.forEach((g, i) => {
      const a = angles && angles[i] != null ? angles[i] : (i / Math.max(1, list.length)) * TAU;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      g.group.position.set(x, getGroundHeight(x, z), z);
      g.group.rotation.y = Math.atan2(x, z);
    });
  }

  function getGhosts() {
    return list.map((g) => ({
      kind: g.kind,
      x: +g.group.position.x.toFixed(2),
      z: +g.group.position.z.toFixed(2),
      fleeT: +g.fleeT.toFixed(2),
    }));
  }

  function countMeshes() {
    const out = { pocong: 0, kuntilanak: 0, tuyul: 0, total: 0, lights: 0 };
    for (const g of list) {
      let n = 0;
      let l = 0;
      g.api.root.traverse((o) => {
        if (o.isMesh) n += 1;
        if (o.isLight) l += 1;
      });
      out[g.kind] = n;
      out.total += n;
      out.lights += l;
    }
    return out;
  }

  return { list, spawn, remove, update, scareNearFire, teleport, getGhosts, countMeshes };
}
