// Pulau Tasya — BAHASA / I18N (game/src/i18n.js).
// Toggle EN/ID untuk SEMUA string UI (HUD, prompt, tombol, layar Start/Pause/
// Win/Lose, toast, float text). Default EN (perintah user). Pilihan disimpan
// di localStorage ('tasya-lang'). TIDAK ada logika game di sini — cuma kamus
// + penerapan ke DOM. String EN = teks asli UI user / main.js (verbatim);
// string ID = terjemahan. Jangan ubah key tanpa ubah pemakainya di main.js.

export const LANGS = ['en', 'id'];
export const DEFAULT_LANG = 'en';
const STORE_KEY = 'tasya-lang';

const STR = {
  en: {
    'lbl.day': 'Day',
    'lbl.hold': 'Hold',
    'lbl.health': 'Health',
    'lbl.warmth': 'Warmth',
    'lbl.energy': 'Energy',
    'lbl.fuel': 'Fuel',
    'lbl.score': 'Score:',
    'act.gather': 'Gather',
    'act.addWood': 'Add Wood',
    'act.fan': 'Fan Fire',
    'act.sit': 'Sit',
    'act.eat': 'Eat',
    'act.build': 'Build Fence',
    'act.pause': 'Pause',
    'act.sound': 'Sound',
    'act.muted': 'Muted',
    'btn.start': 'Start',
    'btn.howto': 'How to Play',
    'btn.resume': 'Resume',
    'btn.restart': 'Restart',
    'btn.menu': 'Main Menu',
    'btn.continue': 'Continue',
    'btn.retry': 'Retry',
    'btn.soundPrefix': 'Sound: ',
    'screen.pauseTitle': 'Pause',
    'screen.winTitle': 'Rescued!',
    'screen.loseTitle': "You Didn't<br/>Make It",
    'stat.days': 'Days Survived: ',
    'stat.score': 'Score: ',
    'howto.1': '<strong>Explore &amp; Gather:</strong> Hold <strong>E</strong> near trees or branches to collect Wood, Coconut, Guava, and Mango.',
    'howto.2': '<strong>Stay Warm &amp; Fed:</strong> Add wood and fan the campfire to keep <strong>Warmth</strong> high; eat tropical fruit to restore <strong>Energy</strong>.',
    'howto.3': '<strong>Survive 3 Days:</strong> Build fences for shelter and hold out until rescue arrives on Day 3!',
    'menu.best': 'Best score: {n}',
    'menu.noBest': 'No score yet — be the first firekeeper!',
    'hud.fireLit': 'Fire is lit',
    'hud.fireOut': 'FIRE IS OUT!',
    'hud.rain': 'Rain',
    'hud.windy': 'Windy',
    'hud.clear': 'Clear',
    'hud.day': 'Day',
    'hud.night': 'Night',
    'prompt.gatherWood': 'to gather wood',
    'prompt.pickGuava': 'to pick guava',
    'prompt.pickMango': 'to pick mango',
    'prompt.pickCoconut': 'to pick coconut',
    'prompt.sit': 'to sit and rest',
    'toast.wolves': 'Wolves and ghosts are coming! Keep the fire burning!',
    'toast.fenceDone': 'Fence complete (4)!',
    'toast.fenceNeedWood': 'Need 2 wood for a fence!',
    'toast.fenceNearFire': 'Get closer to the fire to build a fence!',
    'toast.fenceBuilt': 'Fence {n}/4 built — wolves keep further away!',
    'toast.nearFire': 'Get closer to the fire first!',
    'toast.noWood': 'No wood! Gather wood first (hold E).',
    'toast.fuelFull': 'Fuel is already full!',
    'toast.fireOut': 'Fire is out! Add wood first (F).',
    'toast.noFruit': 'No coconuts, guavas or mangoes! Gather some first (hold E).',
    'toast.energyFull': 'Energy is already full!',
    'toast.standUp': 'Standing up.',
    'toast.sitLog': 'Sit on a log near the fire!',
    'toast.sitting': 'Sitting down to rest — Energy slowly recovers.',
    'toast.chopNear': 'Get closer to a coconut tree first! (Chop: T)',
    'toast.treeFallen': 'This tree has already fallen.',
    'toast.day1': 'Day 1 — keep the fire burning until rescue!',
    'toast.dayN': 'Day {d} of {total} — keep surviving!',
    'toast.rainStart': 'Rain is falling! The fire dies fast — add wood!',
    'toast.rainStop': 'The rain stopped.',
    'toast.coconutFell': 'Coconut fell on the sand — pick it up with hold E!',
    'float.fenceBuilt': 'Fence built!',
    'float.fuel': '+25 Fuel',
    'float.wolvesFlee': 'Wolves flee!',
    'float.ghostsFlee': 'Ghosts flee!',
    'float.energy': '+{n} Energy',
    'float.coconutFell': 'Coconut fell!',
    'float.guava': '+1 Guava',
    'float.mango': '+1 Mango',
    'float.wood': '+1 Wood',
    'float.coconut': '+1 Coconut',
    'float.freezing': 'Freezing!',
    'float.bitingCold': 'Biting cold!',
    'lose.fireDied': 'The fire died and the cold night defeated you.',
    'lose.starved': 'You starved.',
    'lose.wolves': 'The wolves defeated you.',
    'lose.default': 'You did not survive.',
  },
  id: {
    'lbl.day': 'Hari',
    'lbl.hold': 'Tahan',
    'lbl.health': 'Darah',
    'lbl.warmth': 'Kehangatan',
    'lbl.energy': 'Energi',
    'lbl.fuel': 'Bahan Bakar',
    'lbl.score': 'Skor:',
    'act.gather': 'Kumpul',
    'act.addWood': 'Tambah Kayu',
    'act.fan': 'Kipas Api',
    'act.sit': 'Duduk',
    'act.eat': 'Makan',
    'act.build': 'Bangun Pagar',
    'act.pause': 'Jeda',
    'act.sound': 'Suara',
    'act.muted': 'Senyap',
    'btn.start': 'Mulai',
    'btn.howto': 'Cara Main',
    'btn.resume': 'Lanjut',
    'btn.restart': 'Mulai Ulang',
    'btn.menu': 'Menu Utama',
    'btn.continue': 'Lanjut',
    'btn.retry': 'Coba Lagi',
    'btn.soundPrefix': 'Suara: ',
    'screen.pauseTitle': 'Jeda',
    'screen.winTitle': 'Selamat!',
    'screen.loseTitle': 'Kamu Tidak<br/>Berhasil',
    'stat.days': 'Hari Bertahan: ',
    'stat.score': 'Skor: ',
    'howto.1': '<strong>Jelajah &amp; Kumpul:</strong> Tahan <strong>E</strong> di dekat pohon atau dahan untuk mengumpulkan Kayu, Kelapa, Jambu, dan Mangga.',
    'howto.2': '<strong>Tetap Hangat &amp; Kenyang:</strong> Tambah kayu dan kipasi api unggun agar <strong>Kehangatan</strong> tetap tinggi; makan buah tropis untuk memulihkan <strong>Energi</strong>.',
    'howto.3': '<strong>Bertahan 3 Hari:</strong> Bangun pagar sebagai perlindungan dan bertahan sampai tim penyelamat datang di Hari 3!',
    'menu.best': 'Skor terbaik: {n}',
    'menu.noBest': 'Belum ada skor — jadilah penjaga api pertama!',
    'hud.fireLit': 'Api menyala',
    'hud.fireOut': 'API PADAM!',
    'hud.rain': 'Hujan',
    'hud.windy': 'Berangin',
    'hud.clear': 'Cerah',
    'hud.day': 'Siang',
    'hud.night': 'Malam',
    'prompt.gatherWood': 'untuk mengumpulkan kayu',
    'prompt.pickGuava': 'untuk memetik jambu',
    'prompt.pickMango': 'untuk memetik mangga',
    'prompt.pickCoconut': 'untuk memetik kelapa',
    'prompt.sit': 'untuk duduk istirahat',
    'toast.wolves': 'Serigala dan hantu datang! Jaga api tetap menyala!',
    'toast.fenceDone': 'Pagar lengkap (4)!',
    'toast.fenceNeedWood': 'Butuh 2 kayu untuk pagar!',
    'toast.fenceNearFire': 'Mendekatlah ke api untuk membangun pagar!',
    'toast.fenceBuilt': 'Pagar {n}/4 terpasang — serigala menjauh!',
    'toast.nearFire': 'Mendekatlah ke api dulu!',
    'toast.noWood': 'Tidak ada kayu! Kumpulkan kayu dulu (tahan E).',
    'toast.fuelFull': 'Bahan bakar sudah penuh!',
    'toast.fireOut': 'Api padam! Tambah kayu dulu (F).',
    'toast.noFruit': 'Tidak ada kelapa, jambu, atau mangga! Kumpulkan dulu (tahan E).',
    'toast.energyFull': 'Energi sudah penuh!',
    'toast.standUp': 'Berdiri.',
    'toast.sitLog': 'Duduk di batang kayu dekat api!',
    'toast.sitting': 'Duduk istirahat — Energi pulih perlahan.',
    'toast.chopNear': 'Mendekatlah ke pohon kelapa dulu! (Tebang: T)',
    'toast.treeFallen': 'Pohon ini sudah tumbang.',
    'toast.day1': 'Hari 1 — jaga api tetap menyala sampai tim penyelamat datang!',
    'toast.dayN': 'Hari {d} dari {total} — terus bertahan!',
    'toast.rainStart': 'Hujan turun! Api cepat padam — tambah kayu!',
    'toast.rainStop': 'Hujan berhenti.',
    'toast.coconutFell': 'Kelapa jatuh di pasir — ambil dengan tahan E!',
    'float.fenceBuilt': 'Pagar terpasang!',
    'float.fuel': '+25 Bahan Bakar',
    'float.wolvesFlee': 'Serigala kabur!',
    'float.ghostsFlee': 'Hantu kabur!',
    'float.energy': '+{n} Energi',
    'float.coconutFell': 'Kelapa jatuh!',
    'float.guava': '+1 Jambu',
    'float.mango': '+1 Mangga',
    'float.wood': '+1 Kayu',
    'float.coconut': '+1 Kelapa',
    'float.freezing': 'Kedinginan!',
    'float.bitingCold': 'Dingin menggigit!',
    'lose.fireDied': 'Api padam dan malam yang dingin mengalahkanmu.',
    'lose.starved': 'Kamu kelaparan.',
    'lose.wolves': 'Serigala mengalahkanmu.',
    'lose.default': 'Kamu tidak bertahan.',
  },
};

// Peta EN (string penyebab kalah dari main.js) -> key kamus, supaya layar Lose
// bisa diterjemahkan ulang saat bahasa diganti (state.loseCause menyimpan EN).
const LOSE_CAUSE_BY_EN = {
  'The fire died and the cold night defeated you.': 'lose.fireDied',
  'You starved.': 'lose.starved',
  'The wolves defeated you.': 'lose.wolves',
  'You did not survive.': 'lose.default',
};

let lang = DEFAULT_LANG;
try {
  const saved = window.localStorage.getItem(STORE_KEY);
  if (saved === 'en' || saved === 'id') lang = saved;
} catch { /* storage diblokir — pakai default EN */ }

export function getLanguage() { return lang; }

/** Ambil string key di bahasa aktif; {nama} diganti dari vars. Fallback EN. */
export function t(key, vars) {
  let s = (STR[lang] && STR[lang][key]) ?? STR.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

/** Terjemahkan penyebab kalah (disimpan sebagai string EN) ke bahasa aktif. */
export function tCause(enText) {
  if (!enText) return t('lose.default');
  const key = LOSE_CAUSE_BY_EN[enText];
  return key ? t(key) : enText;
}

// Elemen statis (teks di HTML) -> key kamus. mode: text | html | firstText
// (firstText = ganti text node pertama saja, mis. "Days Survived: <span>3</span>").
const STATIC = [
  { sel: '#hud-day-label', key: 'lbl.day' },
  { sel: '.status-bar-pill:has([aria-label="Health"]) .status-bar-label', key: 'lbl.health' },
  { sel: '.status-bar-pill:has([aria-label="Warmth"]) .status-bar-label', key: 'lbl.warmth' },
  { sel: '.status-bar-pill:has([aria-label="Energy"]) .status-bar-label', key: 'lbl.energy' },
  { sel: '.status-bar-pill:has([aria-label="Fire fuel"]) .status-bar-label', key: 'lbl.fuel' },
  { sel: '.score-label', key: 'lbl.score' },
  { sel: '#toast-wood span', key: 'float.wood' },
  { sel: '#toast-coconut span', key: 'float.coconut' },
  { sel: '#toast-guava span', key: 'float.guava' },
  { sel: '#toast-mango span', key: 'float.mango' },
  { sel: '#interaction-prompt .prompt-text > span:first-child', key: 'lbl.hold' },
  { sel: '#btn-gather .action-btn-label', key: 'act.gather' },
  { sel: '#btn-add-wood .action-btn-label', key: 'act.addWood' },
  { sel: '#btn-fan-fire .action-btn-label', key: 'act.fan' },
  { sel: '#btn-sit .action-btn-label', key: 'act.sit' },
  { sel: '#btn-eat .action-btn-label', key: 'act.eat' },
  { sel: '#btn-build-fence .action-btn-label', key: 'act.build' },
  { sel: '#btn-pause .action-btn-label', key: 'act.pause' },
  { sel: '#btn-mute-label', key: 'act.sound' },
  { sel: '#btn-start span', key: 'btn.start' },
  { sel: '#btn-howto span', key: 'btn.howto' },
  { sel: '#screen-start .howto-drawer li:nth-child(1)', key: 'howto.1', mode: 'html' },
  { sel: '#screen-start .howto-drawer li:nth-child(2)', key: 'howto.2', mode: 'html' },
  { sel: '#screen-start .howto-drawer li:nth-child(3)', key: 'howto.3', mode: 'html' },
  { sel: '#screen-pause .title-rescued', key: 'screen.pauseTitle' },
  { sel: '#btn-resume span', key: 'btn.resume' },
  { sel: '#btn-restart-pause span', key: 'btn.restart' },
  { sel: '#btn-menu-pause span', key: 'btn.menu' },
  { sel: '#btn-mute span', key: 'btn.soundPrefix', mode: 'firstText' },
  { sel: '#screen-win .title-rescued', key: 'screen.winTitle' },
  { sel: '#screen-win .stat-row:nth-child(1)', key: 'stat.days', mode: 'firstText' },
  { sel: '#screen-win .stat-row:nth-child(2)', key: 'stat.score', mode: 'firstText' },
  { sel: '#btn-again-win span', key: 'btn.continue' },
  { sel: '#screen-lose .title-lose', key: 'screen.loseTitle', mode: 'html' },
  { sel: '#screen-lose .stat-row:nth-child(1)', key: 'stat.days', mode: 'firstText' },
  { sel: '#screen-lose .stat-row:nth-child(2)', key: 'stat.score', mode: 'firstText' },
  { sel: '#btn-again-lose span', key: 'btn.retry' },
  { sel: '#btn-touch-gather .touch-action-label', key: 'act.gather' },
  { sel: '#btn-touch-eat .touch-action-label', key: 'act.eat' },
  { sel: '#btn-touch-stoke .touch-action-label', key: 'act.addWood' },
];

function setFirstText(el, value) {
  for (const node of el.childNodes) {
    if (node.nodeType === 3) { node.textContent = value; return true; }
  }
  return false;
}

/** Terapkan bahasa ke semua teks statis + status tombol EN/ID. Null-safe. */
export function applyLanguage(l) {
  if (l === 'en' || l === 'id') lang = l;
  document.documentElement.lang = lang === 'id' ? 'id' : 'en';
  for (const { sel, key, mode } of STATIC) {
    let el = null;
    try { el = document.querySelector(sel); } catch { el = null; }
    if (!el) continue;
    const value = t(key);
    if (mode === 'html') el.innerHTML = value;
    else if (mode === 'firstText') setFirstText(el, value);
    else el.textContent = value;
  }
  const btn = document.getElementById('btn-lang');
  if (btn) {
    for (const seg of btn.querySelectorAll('.lang-seg')) {
      seg.classList.toggle('active', seg.dataset.lang === lang);
    }
  }
  return lang;
}

export function setLanguage(l) {
  applyLanguage(l);
  try { window.localStorage.setItem(STORE_KEY, lang); } catch { /* abaikan */ }
  return lang;
}
