// Pulau Tasya — Penjaga Api Unggun 3D: INPUT (game/src/input.js).
// Keyboard + mouse + sentuh: joystick virtual (kiri, floating) + drag
// kamera (kanan) + wheel zoom + tombol aksi (DOM) + tombol keyboard.
// Pola dari harness _test-world.html (sudah terverifikasi), dipindah ke
// modul dengan action edge-triggered (tekan sekali = satu aksi).
//
// Pemetaan tombol (desktop Chrome, keyboard + mouse):
//   WASD / panah ......... jalan (relatif kamera)
//   E / Space ............ Interaksi (kumpul kayu/kelapa, pakai sit spot)
//   F .................... Tambah Kayu (stoke api, 1 kayu)
//   Q .................... Kipas Api (fan, kobarkan api)
//   C .................... Duduk / Bangun (di batang duduk)
//   R .................... Makan Kelapa (+Energy)
//   P / Esc .............. Pause / lanjut
//   M .................... Mute / unmute
// Sentuh: joystick kiri = jalan, seret kanan = putar kamera, tombol
// aksi besar di bawah kanan (min 60px, padding tepi 24px).
//
// Standar terkunci: touch-action none / user-select none / overflow
// hidden (di index.html); dt tidak dipakai di sini (event-driven).

const KEY_ACTIONS = {
  e: 'interact',
  ' ': 'interact',
  f: 'stoke',
  q: 'fan',
  c: 'sit',
  r: 'eat',
  g: 'build',
  p: 'pause',
  escape: 'pause',
  m: 'mute',
  t: 'chop', // T: Tebang Pohon Kelapa (realistis, 3x sampai tumbang)
};

export function createInput(options = {}) {
  const dom = options.dom; // renderer.domElement (canvas)
  const joyBase = options.joyBase || null;
  const joyKnob = options.joyKnob || null;
  const buttons = options.buttons || {}; // { actionName: element }

  const keys = {}; // tombol yang sedang ditahan (lowercase)
  let joyActive = false;
  let joyId = null;
  let joyOrigin = { x: 0, y: 0 };
  const joyVec = { x: 0, y: 0 }; // -1..1
  let camDrag = null;
  let lookDX = 0; // akumulasi drag kamera (dipakai lalu di-reset main.js)
  let lookDY = 0;
  let wheelDelta = 0;
  let onAction = null; // (name) => void — diisi main.js

  function fireAction(name) {
    if (onAction) onAction(name);
  }

  function onKeyDown(e) {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    keys[k] = true;
    const act = KEY_ACTIONS[k];
    if (act) fireAction(act);
  }
  function onKeyUp(e) {
    keys[e.key.toLowerCase()] = false;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => {
    for (const k of Object.keys(keys)) keys[k] = false;
    joyVec.x = 0; joyVec.y = 0;
    joyActive = false; camDrag = null;
    // Jangan sembunyikan joystick tetap (mode sentuh) — cuma yang mengambang.
    if (!document.body.classList.contains('is-touch') && joyBase) joyBase.style.display = 'none';
  });

  // ---------- Pointer: joystick kiri + drag kamera kanan ------------------
  // Joystick HANYA untuk pointer sentuh/pen (bukan mouse desktop — drag mouse
  // = putar kamera). Di layar sentuh (body.is-touch) joystick TETAP di kiri
  // bawah: origin = titik tengah #joy-base (CSS fixed), dan hanya aktif kalau
  // sentuhan jatuh di dalam/di sekitar lingkaran itu; di luar itu = drag kamera.
  function isTouchPointer(e) { return e.pointerType === 'touch' || e.pointerType === 'pen'; }
  function joyFixedOrigin() {
    if (!joyBase || !document.body.classList.contains('is-touch')) return null;
    const r = joyBase.getBoundingClientRect();
    if (!r.width) return null;
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, r };
  }
  function onPointerDown(e) {
    if (!dom) return;
    const fixed = joyFixedOrigin();
    if (fixed && isTouchPointer(e)) {
      // Sentuh di dalam/di sekitar lingkaran joystick (margin 30px)?
      const m = 30;
      if (e.clientX >= fixed.r.left - m && e.clientX <= fixed.r.right + m
        && e.clientY >= fixed.r.top - m && e.clientY <= fixed.r.bottom + m
        && !joyActive) {
        joyActive = true;
        joyId = e.pointerId;
        joyOrigin = { x: fixed.x, y: fixed.y };
        try { dom.setPointerCapture(e.pointerId); } catch { /* abaikan */ }
        return;
      }
    } else if (!fixed && isTouchPointer(e) && e.clientX < window.innerWidth * 0.45 && !joyActive) {
      // Bukan mode sentuh-tetap (mis. touch laptop tanpa body.is-touch):
      // joystick mengambang seperti dulu, muncul di titik sentuh.
      joyActive = true;
      joyId = e.pointerId;
      joyOrigin = { x: e.clientX, y: e.clientY };
      if (joyBase) {
        joyBase.style.display = 'block';
        joyBase.style.left = `${e.clientX - 60}px`;
        joyBase.style.top = `${e.clientY - 60}px`;
      }
      try { dom.setPointerCapture(e.pointerId); } catch { /* abaikan */ }
      return;
    }
    if (!camDrag) {
      camDrag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try { dom.setPointerCapture(e.pointerId); } catch { /* abaikan */ }
    }
  }
  function onPointerMove(e) {
    if (joyActive && e.pointerId === joyId) {
      const dx = e.clientX - joyOrigin.x;
      const dy = e.clientY - joyOrigin.y;
      const len = Math.hypot(dx, dy);
      const cl = Math.min(len, 48);
      const nx = len ? dx / len : 0;
      const ny = len ? dy / len : 0;
      joyVec.x = nx * (cl / 48);
      joyVec.y = ny * (cl / 48);
      if (joyKnob) {
        joyKnob.style.left = `${34 + nx * cl}px`;
        joyKnob.style.top = `${34 + ny * cl}px`;
      }
    } else if (camDrag && e.pointerId === camDrag.id) {
      lookDX += e.clientX - camDrag.x;
      lookDY += e.clientY - camDrag.y;
      camDrag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    }
  }
  function onPointerEnd(e) {
    if (joyActive && e.pointerId === joyId) {
      joyActive = false;
      joyId = null;
      joyVec.x = 0; joyVec.y = 0;
      // Mode sentuh-tetap: lingkaran joystick TETAP tampil di kiri bawah,
      // cuma knob yang balik ke tengah. Mode mengambang: sembunyikan lagi.
      if (!document.body.classList.contains('is-touch') && joyBase) joyBase.style.display = 'none';
      if (joyKnob) { joyKnob.style.left = '34px'; joyKnob.style.top = '34px'; }
    }
    if (camDrag && e.pointerId === camDrag.id) camDrag = null;
  }
  function onWheel(e) {
    e.preventDefault();
    wheelDelta += e.deltaY;
  }
  if (dom) {
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerEnd);
    dom.addEventListener('pointercancel', onPointerEnd);
    dom.addEventListener('wheel', onWheel, { passive: false });
  }

  // ---------- Tombol aksi DOM (sentuh + klik mouse) -----------------------
  // buttons: { actionName: element | element[] } — satu aksi boleh punya dua
  // tombol (mis. btn-gather di action bar + btn-touch-gather di klaster sentuh).
  const buttonHandlers = [];
  // TAP-LATCH tombol Kumpul (user 2026-12-02 "ambil buah g bisa"): di HP
  // user cuma ngetap tombol Kumpul — padahal kumpul butuh TAHAN 0,55 dtk,
  // jadi tap biasa tidak pernah menyelesaikan apa-apa. Timer ini menahan
  // 'e' 2 dtk setelah lepas (cukup buat 1x kumpul penuh meski HP lag —
  // dt di-clamp 0,05 bikin kumpul lebih lama di HP lambat). Tap ulang =
  // latch ulang; tahan beneran tetap jalan selama ditekan.
  let interactReleaseTimer = null;
  for (const [name, elOrEls] of Object.entries(buttons)) {
    const els = Array.isArray(elOrEls) ? elOrEls : [elOrEls];
    for (const el of els) {
    if (!el) continue;
    const h = (e) => {
      e.preventDefault();
      fireAction(name);
      // FIX QA 2026-12-01: tombol Kumpul (interact) sebelumnya MATI —
      // main.js tidak punya cabang 'interact' di onAction, sedangkan kumpul
      // jalan dengan MENAHAN E/Spasi (gather loop baca isDown('e')).
      // Jadi tombol ini menahan 'e' selama ditekan; lepas = berhenti kumpul.
      if (name === 'interact') {
        keys['e'] = true;
        if (interactReleaseTimer) { clearTimeout(interactReleaseTimer); interactReleaseTimer = null; }
        const up = () => {
          interactReleaseTimer = setTimeout(() => {
            keys['e'] = false;
            interactReleaseTimer = null;
          }, 2000);
          window.removeEventListener('pointerup', up);
          window.removeEventListener('pointercancel', up);
        };
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
      }
    };
    el.addEventListener('pointerdown', h);
    buttonHandlers.push([el, h]);
    } // tiap elemen (bar + sentuh) untuk aksi yang sama
  }

  // ---------- API ----------------------------------------------------------
  function moveVec() {
    // Gabung joystick + keyboard; normalisasi ke panjang max 1.
    let mx = joyVec.x;
    let mz = joyVec.y;
    if (keys['w'] || keys['arrowup']) mz -= 1;
    if (keys['s'] || keys['arrowdown']) mz += 1;
    if (keys['a'] || keys['arrowleft']) mx -= 1;
    if (keys['d'] || keys['arrowright']) mx += 1;
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    return { x: mx, y: mz, active: len > 0.01 };
  }

  function consumeLook() {
    const d = { dx: lookDX, dy: lookDY };
    lookDX = 0;
    lookDY = 0;
    return d;
  }

  function consumeWheel() {
    const d = wheelDelta;
    wheelDelta = 0;
    return d;
  }

  function isDown(key) {
    return !!keys[key.toLowerCase()];
  }

  function dispose() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    if (dom) {
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerEnd);
      dom.removeEventListener('pointercancel', onPointerEnd);
      dom.removeEventListener('wheel', onWheel);
    }
    for (const [el, h] of buttonHandlers) el.removeEventListener('pointerdown', h);
  }

  return {
    keys,
    moveVec,
    consumeLook,
    consumeWheel,
    isDown,
    dispose,
    set onAction(fn) { onAction = fn; },
    get onAction() { return onAction; },
  };
}
