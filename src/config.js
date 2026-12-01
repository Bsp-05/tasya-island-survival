// Pulau Tasya — tuning numbers in one place. Every value here is a design
// choice: how long a day lasts, how fast hunger drains, what things cost.
export const STEP = 1 / 60;

export const ISLAND_RADIUS = 52;
export const WORLD_SIZE = 140;

export const DAY_SECONDS = 150;
export const DAY_FRACTION = 0.62; // share of a day that is daylight
export const DAYS_TO_WIN = 3;

export const PLAYER = {
  speed: 7.5,
  radius: 0.6,
  health: 100,
  hunger: 100,
  hungerDrainPerSecond: 100 / (DAY_SECONDS * 1.4),
  starveDamagePerSecond: 2.5,
  campfireHealPerSecond: 3,
  gatherRange: 2.6,
  gatherSeconds: 0.55,
  interactCooldown: 0.15,
};

export const COSTS = {
  campfire: { wood: 3, stone: 2 },
  shelter: { wood: 5, fiber: 3 },
  fence: { wood: 2 },
};

export const SAFE_RADIUS_FIRE = 7;
export const SAFE_RADIUS_FENCE = 13;

export const WOLF = {
  speed: 4.6,
  nightCount: 3,
  biteDamage: 12,
  biteCooldown: 1.4,
  attackRange: 1.7,
  spawnDistance: 34,
};

export const RESOURCES = {
  tree: { hp: 3, yields: { wood: 1 } },
  rock: { hp: 3, yields: { stone: 1 } },
  bush: { hp: 3, yields: { berry: 1 } },
  grass: { hp: 2, yields: { fiber: 1 } },
};

export const COUNTS = { trees: 46, rocks: 20, bushes: 16, grass: 60 };

// Api unggun (Penjaga Api Unggun 3D): bahan bakar kayu + cuaca.
// Dipakai game/src/campfire.js. Api padam di malam hari = dingin
// (coldDamagePerSecond) + serigala makin berani (world.js).
export const FIRE = {
  fuelMax: 100,
  startFuel: 60,
  burnSeconds: 240, // 1 tangki penuh = 4 menit saat tenang
  fuelPerWood: 25, // 1 kayu = +25 bahan bakar
  stokeBoost: 0.55,
  rainBurn: 2.4, // hujan mempercepat padam (pengali laju bakar)
  windBurn: 0.3, // angin mengipasi -> lebih cepat habis
  rainSuppress: 0.45, // hujan menekan tinggi api
  coldDamagePerSecond: 2, // HP berkurang saat api padam di malam hari
  relightWood: 1, // kayu untuk menyalakan lagi api yang padam
};

// Cuaca: hujan + angin berubah sepanjang hari.
export const WEATHER = {
  rainChancePerDay: 0.45,
  rainDurationMin: 20,
  rainDurationMax: 45,
  windBase: 0.2,
  windGust: 0.6,
};

export const BEST_KEY = 'pulau-tasya-best';
