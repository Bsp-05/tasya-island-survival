// Pulau Tasya — Penjaga Api Unggun 3D: SHOTS (game/src/shots.js).
// Scene screenshot deterministik buat `?shot=<nama>&seed=<n>`.
// Dipakai main.js: setelah game boot, kalau ada ?shot=, terapkan scene
// ini (hari, waktu, cuaca, posisi pemain, api, serigala, inventory),
// tunggu scene stabil, lalu tandai window.__shotReady = true supaya
// Playwright bisa screenshot.
//
// 4 screenshot (maks 4, pertama = cover). Kriteria juri 1: screenshot
// harus menunjukkan game survival yang lengkap — karakter di dunia
// dengan siang dan malam, readout health + hunger, inventory kecil,
// sesuatu yang dikumpulkan + sesuatu yang dibangun, dan ancaman di layar.
//   1-cover.jpg — siang hari 1, Tasya + NPC di sekitar api menyala.
//   2-night.jpg — malam hari 1, api terang, serigala mengintai di tepi.
//   3-gather.jpg — siang, Tasya kumpul kayu + kelapa, inventory terisi.
//   4-storm.jpg — hujan + angin, api mengecil, HUD cuaca hujan.
//
// Kontrak debug API yang dipakai apply() (diimplementasikan main.js):
//   game.debug.setDay(day, dayT)        day 1..3, dayT 0..1 (0 = fajar)
//   game.debug.setWeather({ rain, wind })
//   game.debug.setPlayer(x, z, yaw)
//   game.debug.setInventory({ wood, coconut })
//   game.debug.setFire(fuel)            0..100
//   game.debug.setStats({ health, warmth, energy })
//   game.debug.spawnWolves(n)           n serigala malam di tepi api
//   game.debug.setView(name)            'campfire' | 'player' | 'front'
//   game.debug.setState('playing')      pastikan loop jalan (tidak pause)

export const SHOTS = [
  {
    name: '1-cover.jpg',
    query: '?shot=cover&seed=1',
    title: 'Siang hari 1 — api menyala, Tasya + teman di sekitar api',
    apply(g) {
      g.setDay(1, 0.35); // siang terang
      g.setWeather({ rain: 0, wind: 0.2 });
      g.setPlayer(0, 4.5, 0); // spawn, menghadap api
      g.setFire(78);
      g.setInventory({ wood: 3, coconut: 2 });
      g.setStats({ health: 100, warmth: 92, energy: 84 });
      // View 'player' (bukan 'campfire'): kamera di belakang Tasya, dia
      // di tengah frame membelakangi kamera, api + NPC di depan. View
      // 'campfire' bikin Tasya (spawn 0,4.5) keluar frame — cuma sepatu
      // di tepi kiri bawah — padahal cover wajib nunjukin Tasya + NPC.
      g.setView('player');
      g.setState('playing');
    },
  },
  {
    name: '2-night.jpg',
    query: '?shot=night&seed=1',
    title: 'Malam hari 1 — api terang, serigala mengintai',
    apply(g) {
      g.setDay(1, 0.85); // malam
      g.setWeather({ rain: 0, wind: 0.3 });
      g.setPlayer(0, 4.5, 0);
      g.setFire(64);
      g.setInventory({ wood: 5, coconut: 1 });
      g.setStats({ health: 88, warmth: 76, energy: 62 });
      g.spawnWolves(3); // ancaman di layar
      // Serigala spawn di r=34 (di luar frame) — pindahkan ke r=10 di
      // seberang api (sudut 240°/270°/300°) supaya kelihatan + mata merah
      // emissive-nya menyala di kegelapan.
      g.teleportWolves(10, [4 * Math.PI / 3, 3 * Math.PI / 2, 5 * Math.PI / 3]);
      // View 'player' (alasan sama seperti cover): 'campfire' bikin
      // Tasya keluar frame; di sini kamera di belakang Tasya, api +
      // serigala di seberang api tetap kelihatan.
      g.setView('player');
      g.setState('playing');
    },
  },
  {
    name: '3-gather.jpg',
    query: '?shot=gather&seed=1',
    title: 'Siang — Tasya kumpul kayu apung + kelapa',
    apply(g) {
      g.setDay(2, 0.3); // hari 2 siang
      g.setWeather({ rain: 0, wind: 0.15 });
      g.setPlayer(6.5, 9.5, 2.4); // dekat kayu apung di pantai
      g.setFire(55);
      g.setInventory({ wood: 4, coconut: 3 });
      g.setStats({ health: 100, warmth: 88, energy: 71 });
      g.setView('player');
      g.setState('playing');
    },
  },
  {
    name: '4-storm.jpg',
    query: '?shot=storm&seed=1',
    title: 'Hujan + angin — api mengecil, bertahan di dekat api',
    apply(g) {
      g.setDay(2, 0.55); // sore mendung
      g.setWeather({ rain: 0.85, wind: 0.8 });
      g.setPlayer(0, 3.2, 0); // merapat ke api
      g.setFire(38); // api mengecil karena hujan
      g.setInventory({ wood: 2, coconut: 2 });
      g.setStats({ health: 94, warmth: 64, energy: 58 });
      // View 'player' (alasan sama seperti cover): 'campfire' bikin
      // Tasya keluar frame.
      g.setView('player');
      g.setState('playing');
    },
  },
];

export function findShot(name) {
  return SHOTS.find((s) => s.name.startsWith(name) || s.query.includes(`shot=${name}`)) || null;
}

export function applyShot(game, name) {
  const shot = findShot(name);
  if (!shot) return false;
  shot.apply(game.debug);
  return true;
}
