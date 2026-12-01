// integrate-environment.js — Snippet integrasi 4 sistem lingkungan (dari user)
// Pasang di main/world: import + inisialisasi + panggil update di loop utama.

import { createCoconutPalmSystem } from './environment/pohon-kelapa.js';
import { createCoastalRockSystem } from './environment/batu-karang.js';
import { createTropicalGrassSystem } from './environment/rumput-tropis.js';
import { createIslandAnimals } from './environment/hewan-pulau.js';

// 1. Inisialisasi keempat modul dengan fungsi tinggi daratan pulau milik Caca
const palmSystem = createCoconutPalmSystem(THREE, scene, {
  count: 28,
  getTerrainHeight,
  waterLevel: 0,
  islandRadius: 42
});

const rockSystem = createCoastalRockSystem(THREE, scene, {
  boulderCount: 36,
  pebbleCount: 160,
  getTerrainHeight,
  waterLevel: 0,
  islandRadius: 44
});

const grassSystem = createTropicalGrassSystem(THREE, scene, {
  clumpCount: 4200,
  getTerrainHeight,
  waterLevel: 0,
  islandRadius: 38
});

const animalSystem = createIslandAnimals(THREE, scene, {
  crabCount: 8,
  tortoiseCount: 4,
  seagullCount: 6,
  butterflyCount: 12,
  getTerrainHeight,
  waterLevel: 0,
  islandRadius: 40
});

// Gabungkan collider batang kelapa & batu karang untuk tabrakan karakter Tasya
const worldColliders = [...palmSystem.colliders, ...rockSystem.colliders];

// 2. Panggil di dalam requestAnimationFrame loop utama
function animate(dt, elapsed, tasyaPosition) {
  palmSystem.update(elapsed, 1.0);
  grassSystem.update(elapsed, tasyaPosition, 1.0);
  animalSystem.update(dt, elapsed, tasyaPosition);
}
