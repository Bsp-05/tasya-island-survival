// Pulau Tasya — Buah jatuh (game/src/fruit-fall.js).
// Animasi jatuh kecil: buah lepas dari pohon, jatuh gravitasi, pantul
// sekali, mendarat, baru kehitung kepetik. Dipakai HANYA jambu
// (kuntilanak-merah.js). Kelapa TETAP dari tanah (world.js) — tidak
// lewat sini (tidak ada kelapa di pohon kelapa).
// Pemanggil yang membuat mesh jatuh + yang menyembunyikan/menghitung saat
// mendarat (onLanded). Modul ini cuma menggerakkan jatuhnya.

const GRAVITY = 12; // m/s^2 — jatuh ~0.7 dtk dari 2.5 m, ~0.9 dtk dari 5 m

export function createFruitFall(THREE, scene) {
  const falling = []; // { mesh, vy, groundY, driftX, driftZ, bounced, onLanded }

  function spawn(mesh, startPos, groundY, onLanded, driftX = 0, driftZ = 0) {
    // startPos: Vector3 posisi dunia awal. Mesh harus sudah ada di scene.
    mesh.position.copy(startPos);
    const f = {
      mesh,
      vy: 0,
      groundY,
      driftX,
      driftZ,
      bounced: false,
      onLanded,
    };
    falling.push(f);
    return f;
  }

  function cancel(mesh) {
    const i = falling.findIndex((f) => f.mesh === mesh);
    if (i >= 0) falling.splice(i, 1);
  }

  function update(dt) {
    for (let i = falling.length - 1; i >= 0; i -= 1) {
      const f = falling[i];
      f.vy -= GRAVITY * dt;
      f.mesh.position.y += f.vy * dt;
      f.mesh.position.x += f.driftX * dt;
      f.mesh.position.z += f.driftZ * dt;
      if (f.mesh.position.y <= f.groundY) {
        f.mesh.position.y = f.groundY;
        if (!f.bounced && f.vy < -2.5) {
          f.vy = -f.vy * 0.32; // pantulan kecil sekali, lalu diam
          f.bounced = true;
        } else {
          falling.splice(i, 1);
          const lp = f.mesh.position.clone();
          if (f.onLanded) f.onLanded(lp);
        }
      }
    }
  }

  return { spawn, cancel, update, count: () => falling.length };
}
