// pohon-kelapa-realistis.js — Pohon Kelapa Realistis Pulau Tasya (Three.js r152)
// SUMBER: kode user dev-harness/pohon-kelapa-user.js (BAGIAN 2/3) +
// dev-harness/pulau-user.js (BAGIAN 3/3, fisika jatuh) — VERBATIM, file user
// TIDAK diubah (md5 tercatat di laporan). Yang disalin ke sini: class
// IslandNatureAudio, _getNaturalPalmAssets, buildNaturalCoconutMesh,
// createRealisticCoconutTree — persis, hanya ditambah kata `export`.
// Perintah user 2026-12-01 14:48 WIB: "ambil pohon kelapanya sama jatuhnya,
// sisanya terserah". 12 pohon realistis (bukan 3 demo) biar nggak sepi;
// kelapa JATUH + bisa diambil + dimakan; kelapa busuk tanah DIHAPUS
// (world.js); tebang 3x + log kayu dimasukkan (keputusan Tasya).
// 0 URL eksternal. Three.js r152 lokal (game) — kode user r128, dicek:
// tidak ada API r128 yang hilang (semua BufferGeometry); satu penyesuaian
// r152 ada di adapter (colorSpace SRGB buat albedo).

export class IslandNatureAudio {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.noiseBuffer = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        const len = Math.floor(this.ctx.sampleRate * 1.6);
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playAxeChop(hitNumber = 1) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    // Heavy woody knock
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const basePitch = 165 - hitNumber * 14;
    osc.frequency.setValueAtTime(basePitch, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);

    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);

    // Crisp wood fiber bite noise
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1100, now);
      bp.Q.value = 1.4;

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.22, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(this.ctx.destination);
      src.start(now, 0.05, 0.12);
    }
  }

  playWoodCrack() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx || !this.noiseBuffer) return;

    const now = this.ctx.currentTime;
    // Series of sharp fibrous wood snaps as trunk begins to fall
    [0, 0.09, 0.21, 0.36].forEach((offset, idx) => {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(950 + idx * 240, now + offset);
      bp.Q.value = 2.4;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.26, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.ctx.destination);
      src.start(now + offset, idx * 0.15, 0.13);
    });
  }

  playTreeGroundSlam() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    // Deep low-end sub thud when massive trunk hits beach sand
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.45);

    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);

    // Frond rustle & sand spray burst
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(850, now);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.24, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

      src.connect(lp);
      lp.connect(nGain);
      nGain.connect(this.ctx.destination);
      src.start(now, 0.2, 0.45);
    }
  }

  playCoconutBounce(strength = 1.0) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140 * Math.max(0.75, strength), now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.2);

    gain.gain.setValueAtTime(Math.min(0.28, 0.22 * strength), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  playLeafRustle() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx || !this.noiseBuffer) return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1500, now);
    bp.Q.value = 1.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now, Math.random() * 0.4, 0.38);
  }

  playCollect() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.14);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }
}

const _naturalPalmCache = new WeakMap();

export function _getNaturalPalmAssets(THREE) {
  let cache = _naturalPalmCache.get(THREE);
  if (cache) return cache;

  // A. Weathered Silver-Taupe & Earthy Palm Bark Texture + Bump Map
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 256;
  bCanvas.height = 512;
  const bCtx = bCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 512;
  const mCtx = bumpCanvas.getContext('2d');

  const baseGrad = bCtx.createLinearGradient(0, 512, 0, 0);
  baseGrad.addColorStop(0.0, '#54493d');
  baseGrad.addColorStop(0.45, '#695d4f');
  baseGrad.addColorStop(1.0, '#73685a');
  bCtx.fillStyle = baseGrad;
  bCtx.fillRect(0, 0, 256, 512);

  mCtx.fillStyle = '#808080';
  mCtx.fillRect(0, 0, 256, 512);

  // Vertical fibrous bark grain
  for (let i = 0; i < 750; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 512;
    const h = 14 + Math.random() * 44;
    bCtx.fillStyle = i % 2 === 0 ? 'rgba(62, 53, 44, 0.30)' : 'rgba(134, 123, 108, 0.25)';
    bCtx.fillRect(x, y, 1.6, h);
    mCtx.fillStyle = i % 2 === 0 ? 'rgba(56, 56, 56, 0.35)' : 'rgba(195, 195, 195, 0.35)';
    mCtx.fillRect(x, y, 1.6, h);
  }

  // Horizontal annular leaf-scar ring bands
  for (let y = 10; y < 512; y += 20) {
    const ry = y + (Math.random() - 0.5) * 3.5;
    bCtx.fillStyle = 'rgba(58, 49, 40, 0.65)';
    bCtx.fillRect(0, ry, 256, 4);
    mCtx.fillStyle = 'rgba(26, 26, 26, 0.90)';
    mCtx.fillRect(0, ry, 256, 4);

    bCtx.fillStyle = 'rgba(145, 134, 118, 0.45)';
    bCtx.fillRect(0, ry + 4, 256, 3.5);
    mCtx.fillStyle = 'rgba(224, 224, 224, 0.85)';
    mCtx.fillRect(0, ry + 4, 256, 3.5);
  }

  // Subtle natural olive lichen/moss patches near lower trunk
  for (let m = 0; m < 24; m++) {
    const mx = Math.random() * 256;
    const my = 340 + Math.random() * 170;
    const mr = 8 + Math.random() * 18;
    const mg = bCtx.createRadialGradient(mx, my, 1, mx, my, mr);
    mg.addColorStop(0, 'rgba(72, 89, 50, 0.36)');
    mg.addColorStop(1, 'rgba(72, 89, 50, 0)');
    bCtx.fillStyle = mg;
    bCtx.beginPath();
    bCtx.arc(mx, my, mr, 0, Math.PI * 2);
    bCtx.fill();
  }

  const barkMap = new THREE.CanvasTexture(bCanvas);
  barkMap.wrapS = THREE.RepeatWrapping;
  barkMap.wrapT = THREE.RepeatWrapping;
  barkMap.repeat.set(1, 5);

  const barkBump = new THREE.CanvasTexture(bumpCanvas);
  barkBump.wrapS = THREE.RepeatWrapping;
  barkBump.wrapT = THREE.RepeatWrapping;
  barkBump.repeat.set(1, 5);

  const barkMat = new THREE.MeshStandardMaterial({
    map: barkMap,
    bumpMap: barkBump,
    bumpScale: 0.036,
    roughness: 0.88,
    metalness: 0.0,
  });

  const innerWoodMat = new THREE.MeshStandardMaterial({
    color: 0xc9b48c,
    roughness: 0.85,
    metalness: 0.0,
  });

  // B. Natural Olive-Forest Palm Leaflet Texture (#2f4922 -> #3a572c -> #476834 -> #6b783c tips)
  function createNaturalFrondTexture(isLowerSunWarmed) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    if (isLowerSunWarmed) {
      g.addColorStop(0.0, '#3a572c');
      g.addColorStop(0.55, '#526b34');
      g.addColorStop(1.0, '#6b783c');
    } else {
      g.addColorStop(0.0, '#2f4922');
      g.addColorStop(0.52, '#3a572c');
      g.addColorStop(1.0, '#476834');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 256);

    // Woody green-brown midrib vein (#676b39)
    ctx.fillStyle = '#676b39';
    ctx.fillRect(61, 0, 6, 256);

    // Fine organic leaf fiber striations
    for (let x = 6; x < 128; x += 5) {
      ctx.fillStyle = 'rgba(220, 224, 185, 0.08)';
      ctx.fillRect(x, 0, 1.5, 256);
    }
    return new THREE.CanvasTexture(c);
  }

  const canopyFrondMat = new THREE.MeshStandardMaterial({
    map: createNaturalFrondTexture(false),
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const lowerFrondMat = new THREE.MeshStandardMaterial({
    map: createNaturalFrondTexture(true),
    vertexColors: true,
    roughness: 0.84,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  // C. Natural Muted Sage-Green (#556b39) & Fibrous Weathered Husk-Brown (#66482f) Coconuts
  function createNaturalCoconutMaps(isBrown) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');

    const b = document.createElement('canvas');
    b.width = 256;
    b.height = 256;
    const btx = b.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    if (isBrown) {
      grad.addColorStop(0.0, '#735337');
      grad.addColorStop(0.55, '#66482f');
      grad.addColorStop(1.0, '#4f3622');
    } else {
      grad.addColorStop(0.0, '#627844');
      grad.addColorStop(0.55, '#556b39');
      grad.addColorStop(1.0, '#44572c');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    btx.fillStyle = '#808080';
    btx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 620; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const len = 18 + Math.random() * 58;
      ctx.fillStyle = isBrown
        ? (i % 2 === 0 ? 'rgba(58, 38, 22, 0.35)' : 'rgba(138, 106, 76, 0.26)')
        : (i % 2 === 0 ? 'rgba(54, 70, 35, 0.25)' : 'rgba(128, 148, 96, 0.24)');
      ctx.fillRect(x, y, 1.5, len);

      btx.fillStyle = i % 2 === 0 ? 'rgba(52, 52, 52, 0.38)' : 'rgba(198, 198, 198, 0.38)';
      btx.fillRect(x, y, 1.5, len);
    }

    // Natural 3-ridge husk seams
    for (let r = 0; r < 3; r++) {
      const rx = (r / 3) * 256 + 32;
      ctx.fillStyle = 'rgba(42, 34, 24, 0.28)';
      ctx.fillRect(rx, 0, 3, 256);
      btx.fillStyle = 'rgba(38, 38, 38, 0.68)';
      btx.fillRect(rx, 0, 3, 256);
    }

    return {
      map: new THREE.CanvasTexture(c),
      bumpMap: new THREE.CanvasTexture(b),
    };
  }

  const sageHusk = createNaturalCoconutMaps(false);
  const brownHusk = createNaturalCoconutMaps(true);

  const sageCoconutMat = new THREE.MeshStandardMaterial({
    map: sageHusk.map,
    bumpMap: sageHusk.bumpMap,
    bumpScale: 0.018,
    roughness: 0.62,
    metalness: 0.0,
  });

  const brownCoconutMat = new THREE.MeshStandardMaterial({
    map: brownHusk.map,
    bumpMap: brownHusk.bumpMap,
    bumpScale: 0.026,
    roughness: 0.82,
    metalness: 0.0,
  });

  const sageCalyxMat = new THREE.MeshStandardMaterial({ color: 0x8f9960, roughness: 0.82, metalness: 0.0 });
  const brownCalyxMat = new THREE.MeshStandardMaterial({ color: 0x7d6245, roughness: 0.85, metalness: 0.0 });
  const petioleStalkMat = new THREE.MeshStandardMaterial({ color: 0x676b39, roughness: 0.82, metalness: 0.0 });

  // D. Pinnate Palm Frond Geometry with Vertex Color Ambient Occlusion & Sun-Lit Tips
  function buildNaturalFrondGeometry(length, droop, span) {
    const positions = [];
    const normals = [];
    const uvs = [];
    const colors = [];
    const indices = [];

    const baseShade = new THREE.Color(0x7d8576); // Subtle inner crown AO shadow
    const midShade = new THREE.Color(0xd6dbc8);
    const tipShade = new THREE.Color(0xffffff);  // Sun-kissed outer leaflets

    const pushTri = (p0, p1, p2, uv0, uv1, uv2, c0, c1, c2) => {
      const base = positions.length / 3;
      positions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
      uvs.push(uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1]);
      colors.push(c0.r, c0.g, c0.b, c1.r, c1.g, c1.b, c2.r, c2.g, c2.b);

      const e1 = new THREE.Vector3().subVectors(p1, p0);
      const e2 = new THREE.Vector3().subVectors(p2, p0);
      const n = new THREE.Vector3().crossVectors(e1, e2).normalize();
      normals.push(n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z);
      indices.push(base, base + 1, base + 2);
    };

    const spine = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, length * 0.16, length * 0.34),
      new THREE.Vector3(0, -length * droop * 0.22, length * 0.72),
      new THREE.Vector3(0, -length * droop, length),
    ]);

    // Curved tapered rachis stem
    const stemSegs = 12;
    for (let s = 0; s < stemSegs; s++) {
      const t0 = s / stemSegs;
      const t1 = (s + 1) / stemSegs;
      const c0 = spine.getPointAt(t0);
      const c1 = spine.getPointAt(t1);
      const w0 = THREE.MathUtils.lerp(0.044, 0.006, t0);
      const w1 = THREE.MathUtils.lerp(0.044, 0.006, t1);

      const col0 = baseShade.clone().lerp(tipShade, t0);
      const col1 = baseShade.clone().lerp(tipShade, t1);

      const l0 = new THREE.Vector3(-w0, 0, 0).add(c0);
      const r0 = new THREE.Vector3(w0, 0, 0).add(c0);
      const top0 = new THREE.Vector3(0, w0 * 0.9, 0).add(c0);

      const l1 = new THREE.Vector3(-w1, 0, 0).add(c1);
      const r1 = new THREE.Vector3(w1, 0, 0).add(c1);
      const top1 = new THREE.Vector3(0, w1 * 0.9, 0).add(c1);

      pushTri(l0, top0, l1, [0.4, t0], [0.5, t0], [0.4, t1], col0, col0, col1);
      pushTri(top0, top1, l1, [0.5, t0], [0.5, t1], [0.4, t1], col0, col1, col1);
      pushTri(top0, r0, r1, [0.5, t0], [0.6, t0], [0.6, t1], col0, col0, col1);
      pushTri(top0, r1, top1, [0.5, t0], [0.6, t1], [0.5, t1], col0, col1, col1);
    }

    // 24 pairs (48 individual V-folded leaflets)
    const pairs = 24;
    for (let i = 0; i < pairs; i++) {
      const t = 0.08 + (i / (pairs - 1)) * 0.90;
      const pt = spine.getPointAt(t);
      const env = Math.sin(Math.pow((t - 0.06) / 0.94, 0.72) * Math.PI * 0.92 + 0.14);
      const leafLen = span * (0.28 + env * 0.78);
      const halfBaseW = 0.030 * (0.55 + env * 0.55);

      const rootCol = baseShade.clone().lerp(midShade, t);
      const ridgeCol = midShade.clone().lerp(tipShade, t * 0.8 + 0.2);

      [-1, 1].forEach(side => {
        const sweep = THREE.MathUtils.lerp(0.24, 0.62, t);
        const dirX = side * Math.cos(sweep);
        const dirZ = Math.sin(sweep);
        const midDrop = -leafLen * 0.09;
        const tipDrop = -leafLen * (0.40 + t * 0.16);

        const bFront = new THREE.Vector3(pt.x + side * 0.015, pt.y, pt.z + halfBaseW);
        const bBack = new THREE.Vector3(pt.x + side * 0.015, pt.y, pt.z - halfBaseW);
        const midRidge = new THREE.Vector3(
          pt.x + dirX * (leafLen * 0.52),
          pt.y + 0.022 + midDrop,
          pt.z + dirZ * (leafLen * 0.52)
        );
        const tipPt = new THREE.Vector3(
          pt.x + dirX * leafLen,
          pt.y + tipDrop,
          pt.z + dirZ * leafLen
        );

        pushTri(bFront, midRidge, tipPt, [0.1, 0], [0.5, 0.52], [0.5, 1.0], rootCol, ridgeCol, tipShade);
        pushTri(midRidge, bBack, tipPt, [0.5, 0.52], [0.9, 0], [0.5, 1.0], ridgeCol, rootCol, tipShade);
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    return geo;
  }

  // 3-lobed ovoid coconut geometry (radius = 0.27m, organic triangular cross-section)
  const coconutGeo = new THREE.SphereGeometry(0.27, 18, 18);
  const cPos = coconutGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const vx = cPos.getX(i);
    const vy = cPos.getY(i);
    const vz = cPos.getZ(i);
    const ang = Math.atan2(vz, vx);
    const lobe = 1.0 + Math.cos(ang * 3) * 0.055;
    const yNorm = (vy + 0.27) / 0.54;
    const taper = THREE.MathUtils.lerp(0.84, 1.03, yNorm);
    cPos.setXYZ(i, vx * lobe * taper, vy * 1.20, vz * lobe * taper);
  }
  coconutGeo.computeVertexNormals();

  const calyxGeo = new THREE.CylinderGeometry(0.082, 0.115, 0.06, 8);
  const stalkGeo = new THREE.CylinderGeometry(0.016, 0.022, 0.52, 6);

  cache = {
    barkMat,
    innerWoodMat,
    canopyFrondMat,
    lowerFrondMat,
    sageCoconutMat,
    brownCoconutMat,
    sageCalyxMat,
    brownCalyxMat,
    petioleStalkMat,
    coconutGeo,
    calyxGeo,
    stalkGeo,
    upperFrondGeo: buildNaturalFrondGeometry(2.45, 0.22, 0.68),
    middleFrondGeo: buildNaturalFrondGeometry(3.15, 0.38, 0.84),
    lowerFrondGeo: buildNaturalFrondGeometry(3.25, 0.54, 0.82),
  };
  _naturalPalmCache.set(THREE, cache);
  return cache;
}

export function buildNaturalCoconutMesh(THREE, assets, isRipe) {
  const nutGroup = new THREE.Group();
  const body = new THREE.Mesh(
    assets.coconutGeo,
    isRipe ? assets.brownCoconutMat : assets.sageCoconutMat
  );
  body.castShadow = true;
  body.receiveShadow = true;
  nutGroup.add(body);

  const cap = new THREE.Mesh(
    assets.calyxGeo,
    isRipe ? assets.brownCalyxMat : assets.sageCalyxMat
  );
  cap.position.y = 0.295;
  nutGroup.add(cap);

  return nutGroup;
}

export function createRealisticCoconutTree(THREE, variant = 'center_tall', seed = 1) {
  let _s = (Math.floor(Math.abs(seed) * 9973) + 1337) % 2147483647;
  if (_s <= 0) _s += 2147483646;
  const rand = () => {
    _s = (_s * 16807) % 2147483647;
    return (_s - 1) / 2147483646;
  };

  const assets = _getNaturalPalmAssets(THREE);
  const rootGroup = new THREE.Group();
  rootGroup.name = `PohonKelapa_${variant}_${seed}`;

  // Base stump remains planted in sand when trunk is felled
  const stumpGroup = new THREE.Group();
  rootGroup.add(stumpGroup);

  // Pivot at chop height (y = 0.82m) so felled trunk hinges naturally from cut notch
  const cutHeight = 0.82;
  const fallPivot = new THREE.Group();
  fallPivot.position.y = cutHeight;
  rootGroup.add(fallPivot);

  let curvePts;
  let baseR;
  let topR;
  let naturalFallYaw;

  if (variant === 'left_lean') {
    curvePts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.34, 1.8, 0.16),
      new THREE.Vector3(-0.72, 3.8, 0.36),
      new THREE.Vector3(-0.92, 5.5, 0.48),
      new THREE.Vector3(-0.96, 6.4, 0.52),
    ];
    baseR = 0.32;
    topR = 0.15;
    naturalFallYaw = -0.35; // Falls left-forward onto open beach sand
  } else if (variant === 'right_curve') {
    curvePts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.36, 1.9, 0.20),
      new THREE.Vector3(0.20, 4.0, 0.44),
      new THREE.Vector3(0.62, 5.8, 0.52),
      new THREE.Vector3(0.82, 6.7, 0.58),
    ];
    baseR = 0.33;
    topR = 0.15;
    naturalFallYaw = 0.42; // Falls right-forward onto open beach sand
  } else {
    curvePts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.18, 2.0, 0.22),
      new THREE.Vector3(0.44, 4.3, 0.48),
      new THREE.Vector3(0.56, 6.3, 0.64),
      new THREE.Vector3(0.62, 7.3, 0.70),
    ];
    baseR = 0.36;
    topR = 0.16;
    naturalFallYaw = 0.08; // Falls forward onto open beach sand
  }

  // 1. Build Flared Root Buttress Stump (y = 0 to y = cutHeight)
  const stumpCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.08, 0),
    new THREE.Vector3(curvePts[1].x * 0.2, cutHeight * 0.5, curvePts[1].z * 0.2),
    new THREE.Vector3(curvePts[1].x * 0.42, cutHeight, curvePts[1].z * 0.42),
  ]);
  const stumpGeo = new THREE.TubeGeometry(stumpCurve, 10, 1, 14, false);
  const sPos = stumpGeo.attributes.position;
  const vTmp = new THREE.Vector3();
  for (let i = 0; i < sPos.count; i++) {
    const segIdx = Math.floor(i / 15);
    const t = Math.min(1, segIdx / 10);
    const center = stumpCurve.getPointAt(t);
    vTmp.fromBufferAttribute(sPos, i).sub(center);
    const flare = Math.pow(1 - t, 1.7) * 0.48;
    const r = THREE.MathUtils.lerp(baseR, baseR * 0.88, t) * (1 + flare);
    vTmp.multiplyScalar(r).add(center);
    sPos.setXYZ(i, vTmp.x, vTmp.y, vTmp.z);
  }
  stumpGeo.computeVertexNormals();
  const stumpMesh = new THREE.Mesh(stumpGeo, assets.barkMat);
  stumpMesh.castShadow = true;
  stumpMesh.receiveShadow = true;
  stumpMesh.userData.isPalmClickable = true;
  stumpGroup.add(stumpMesh);

  // Inner wood cross-section cap on stump (revealed when tree is chopped/felled)
  const stumpCap = new THREE.Mesh(
    new THREE.CylinderGeometry(baseR * 0.84, baseR * 0.86, 0.06, 14),
    assets.innerWoodMat
  );
  stumpCap.position.set(curvePts[1].x * 0.42, cutHeight - 0.01, curvePts[1].z * 0.42);
  stumpCap.visible = false;
  stumpGroup.add(stumpCap);

  // Visible V-Notch Axe Cut Wedge on trunk base (grows deeper with each axe hit)
  const notchWedge = new THREE.Mesh(
    new THREE.CylinderGeometry(baseR * 0.85, baseR * 0.85, 0.16, 14),
    assets.innerWoodMat
  );
  notchWedge.position.set(0, 0.04, 0);
  notchWedge.scale.set(0.01, 1, 0.01);
  notchWedge.visible = false;
  fallPivot.add(notchWedge);

  // 2. Build Upper Curved Trunk with Sculpted Annular Leaf-Scar Ridges
  const upperPts = curvePts.map((p, idx) =>
    idx === 0
      ? new THREE.Vector3(0, 0, 0)
      : new THREE.Vector3(
          p.x - curvePts[1].x * 0.42,
          Math.max(0.2, p.y - cutHeight),
          p.z - curvePts[1].z * 0.42
        )
  );
  const upperCurve = new THREE.CatmullRomCurve3(upperPts);
  const tubularSegs = 44;
  const radialSegs = 14;
  const trunkGeo = new THREE.TubeGeometry(upperCurve, tubularSegs, 1, radialSegs, false);
  const tPos = trunkGeo.attributes.position;
  const ringVerts = radialSegs + 1;

  for (let i = 0; i < tPos.count; i++) {
    const segIdx = Math.floor(i / ringVerts);
    const t = Math.min(1, segIdx / tubularSegs);
    const center = upperCurve.getPointAt(t);
    vTmp.fromBufferAttribute(tPos, i).sub(center);

    const baseTaper = THREE.MathUtils.lerp(baseR * 0.86, topR, Math.pow(t, 0.85));
    // Subtle physical annular leaf-scar ridge undulation along trunk
    const ringRidge = 1.0 + Math.sin(t * Math.PI * 36) * 0.032;
    vTmp.multiplyScalar(baseTaper * ringRidge).add(center);
    tPos.setXYZ(i, vTmp.x, vTmp.y, vTmp.z);
  }
  trunkGeo.computeVertexNormals();

  const trunkMesh = new THREE.Mesh(trunkGeo, assets.barkMat);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  trunkMesh.userData.isPalmClickable = true;
  fallPivot.add(trunkMesh);

  // 3. Crown Group at Top Tip of Trunk
  const crownTip = upperPts[upperPts.length - 1];
  const crownGroup = new THREE.Group();
  crownGroup.position.copy(crownTip);
  fallPivot.add(crownGroup);

  // 22 Arched Pinnate Palm Fronds across 3 Phyllotactic Tiers
  const frondPivots = [];
  const tiers = [
    { count: 6, pitch: -0.96, geo: assets.upperFrondGeo, mat: assets.canopyFrondMat, yOff: 0.34, amp: 0.042 },
    { count: 8, pitch: -0.44, geo: assets.middleFrondGeo, mat: assets.canopyFrondMat, yOff: 0.26, amp: 0.062 },
    { count: 8, pitch: -0.06, geo: assets.lowerFrondGeo, mat: assets.lowerFrondMat, yOff: 0.16, amp: 0.078 },
  ];

  tiers.forEach((tier, tIdx) => {
    for (let f = 0; f < tier.count; f++) {
      const pivot = new THREE.Group();
      const yaw = (f / tier.count) * Math.PI * 2 + tIdx * 0.48 + (rand() - 0.5) * 0.14;
      pivot.position.y = tier.yOff;
      pivot.rotation.order = 'YXZ';
      pivot.rotation.y = yaw;
      pivot.rotation.x = tier.pitch;
      pivot.rotation.z = (f % 2 === 0 ? 1 : -1) * 0.06;

      const frondMesh = new THREE.Mesh(tier.geo, tier.mat);
      frondMesh.castShadow = true;
      frondMesh.receiveShadow = true;
      frondMesh.userData.isPalmClickable = true;
      pivot.add(frondMesh);

      crownGroup.add(pivot);
      frondPivots.push({
        pivot,
        basePitch: tier.pitch,
        baseRoll: pivot.rotation.z,
        phase: yaw + tIdx * 1.1,
        amp: tier.amp,
      });
    }
  });

  // 4. Cluster of 9 Natural Muted Sage-Green & Husk-Brown Coconuts
  const coconutSlots = [];
  const nutCount = 9;
  for (let c = 0; c < nutCount; c++) {
    const ang = (c / nutCount) * Math.PI * 2 + (c % 2) * 0.22;
    const rad = THREE.MathUtils.lerp(0.38, 0.56, (c % 3) / 2);
    const yPos = -THREE.MathUtils.lerp(0.42, 0.78, (c % 3) / 2);
    const isRipe = (c + seed) % 2 === 0;

    const nx = Math.cos(ang) * rad;
    const nz = Math.sin(ang) * rad;

    const stalk = new THREE.Mesh(assets.stalkGeo, assets.petioleStalkMat);
    stalk.position.set(nx * 0.55, yPos * 0.45, nz * 0.55);
    stalk.rotation.z = -Math.cos(ang) * 0.5;
    stalk.rotation.x = Math.sin(ang) * 0.5;
    crownGroup.add(stalk);

    const nutMesh = buildNaturalCoconutMesh(THREE, assets, isRipe);
    nutMesh.position.set(nx, yPos, nz);
    nutMesh.rotation.set(Math.sin(ang) * 0.24, ang, -Math.cos(ang) * 0.24);
    nutMesh.traverse(ch => {
      if (ch.isMesh) ch.userData.isPalmClickable = true;
    });
    crownGroup.add(nutMesh);

    coconutSlots.push({
      mesh: nutMesh,
      stalk,
      isRipe,
      attached: true,
      regrowTimer: 0,
    });
  }

  const controller = {
    variant,
    seed,
    rootGroup,
    stumpGroup,
    fallPivot,
    crownGroup,
    frondPivots,
    coconuts: coconutSlots,
    trunkHeight: crownTip.y + cutHeight,
    naturalFallYaw,
    // Felling state ("bisa jatuh")
    hp: 3,
    maxHp: 3,
    state: 'standing', // 'standing' | 'falling' | 'fallen'
    fallAngle: 0,
    fallVel: 0,
    fallBounce: 0,
    shudderEnergy: 0,
    shudderPhase: 0,
    shake() {
      this.shudderEnergy = 1.0;
      this.shudderPhase = 0;
    },
    registerChopHit() {
      if (this.state !== 'standing') return 'already_fallen';
      this.hp -= 1;
      this.shake();

      // Reveal progressive axe cut notch at base
      notchWedge.visible = true;
      const notchScale = THREE.MathUtils.clamp((this.maxHp - this.hp) / this.maxHp, 0.35, 1.0);
      notchWedge.scale.set(notchScale, 1, notchScale);

      if (this.hp <= 0) {
        this.state = 'falling';
        this.fallVel = 0.22; // Initial slow tip-over before gravity accelerates
        stumpCap.visible = true;
        return 'felled';
      }
      return 'hit';
    },
    regrow() {
      this.hp = this.maxHp;
      this.state = 'standing';
      this.fallAngle = 0;
      this.fallVel = 0;
      this.fallBounce = 0;
      this.shudderEnergy = 0;
      fallPivot.visible = true;
      fallPivot.rotation.set(0, 0, 0);
      stumpCap.visible = false;
      notchWedge.visible = false;
      notchWedge.scale.set(0.01, 1, 0.01);

      // Regrow all 9 coconuts on cluster
      for (let j = 0; j < coconutSlots.length; j++) {
        coconutSlots[j].attached = true;
        coconutSlots[j].mesh.visible = true;
        coconutSlots[j].stalk.visible = true;
        coconutSlots[j].mesh.scale.setScalar(0.15);
      }
    },
    update(elapsed, dt, onTreeSlamCallback) {
      if (this.shudderEnergy > 0) {
        this.shudderEnergy = Math.max(0, this.shudderEnergy - dt * 1.6);
        this.shudderPhase += dt * 36;
      }

      if (this.state === 'standing') {
        const shudder = Math.sin(this.shudderPhase) * this.shudderEnergy * 0.055;
        const breezeX = Math.sin(elapsed * 1.15 + seed) * 0.018 + shudder;
        const breezeZ = Math.cos(elapsed * 1.02 + seed) * 0.020 + shudder * 0.65;
        crownGroup.rotation.x = breezeX;
        crownGroup.rotation.z = breezeZ;
        fallPivot.rotation.z = shudder * 0.25;

        for (let i = 0; i < frondPivots.length; i++) {
          const fp = frondPivots[i];
          const flutter =
            Math.sin(elapsed * 1.85 + fp.phase) * fp.amp +
            Math.sin(this.shudderPhase + fp.phase) * this.shudderEnergy * 0.08;
          fp.pivot.rotation.x = fp.basePitch + flutter;
          fp.pivot.rotation.z = fp.baseRoll + flutter * 0.4;
        }

        // Regrow detached coconuts over 7 seconds
        for (let j = 0; j < coconutSlots.length; j++) {
          const slot = coconutSlots[j];
          if (!slot.attached) {
            slot.regrowTimer -= dt;
            if (slot.regrowTimer <= 0) {
              slot.attached = true;
              slot.mesh.visible = true;
              slot.stalk.visible = true;
              slot.mesh.scale.setScalar(0.15);
            }
          } else if (slot.mesh.scale.x < 0.999) {
            slot.mesh.scale.setScalar(Math.min(1, slot.mesh.scale.x + dt * 2.2));
          }
        }
      } else if (this.state === 'falling') {
        // Realistic rotational gravity acceleration: alpha = (3*g / 2*L) * sin(theta)
        const sinTheta = Math.max(0.12, Math.sin(this.fallAngle + 0.08));
        const angularAccel = 2.45 * sinTheta;
        this.fallVel += angularAccel * dt;
        this.fallAngle += this.fallVel * dt;

        // Fronds trail backward slightly from air drag as tree falls
        for (let i = 0; i < frondPivots.length; i++) {
          const fp = frondPivots[i];
          fp.pivot.rotation.x = fp.basePitch - Math.min(0.32, this.fallVel * 0.14);
        }

        // Ground contact angle (~1.46 rad on sloped sand)
        const groundAngle = 1.46;
        if (this.fallAngle >= groundAngle) {
          this.fallAngle = groundAngle;
          if (this.fallBounce === 0) {
            this.fallBounce = 1;
            this.fallVel = -this.fallVel * 0.24; // Heavy wood-on-sand rebound
            this.shudderEnergy = 1.2;
            this.shudderPhase = 0;
            if (onTreeSlamCallback) onTreeSlamCallback(this);
          } else {
            this.fallVel = 0;
            this.state = 'fallen';
          }
        }

        fallPivot.rotation.order = 'YXZ';
        fallPivot.rotation.y = this.naturalFallYaw;
        fallPivot.rotation.x = this.fallAngle;
      } else if (this.state === 'fallen') {
        // Frond spring bounce settling after impact
        const settleFlutter = Math.sin(this.shudderPhase) * this.shudderEnergy * 0.12;
        for (let i = 0; i < frondPivots.length; i++) {
          const fp = frondPivots[i];
          fp.pivot.rotation.x = fp.basePitch + 0.14 + settleFlutter;
        }
      }
    },
  };

  rootGroup.traverse(obj => {
    if (obj.userData.isPalmClickable) {
      obj.userData.treeController = controller;
    }
  });

  return controller;
}

// ============================================================================
// ADAPTER GAME — bukan kode user (ditulis buat integrasi Pulau Tasya, r152)
// Mirip pola kuntilanak-merah.js: kode user verbatim di atas, adapter game
// di bawah, main.js yang wiring (import + update + aksi + prompt).
//
// createRealisticPalmGrove(THREE, opts):
//   12 palem realistis (kode user) di sekitar api, tersebar (seeded, bukan
//   Math.random bebas) — hindari api / tumpukan kayu / gubuk / pohon jambu /
//   palem lain (lewat opts.avoid). Tiap pohon: 9 kelapa di mahkota,
//   bisa ditebang (T, 3x) sampai tumbang, kelapa JATUH (fisika user:
//   gravitasi + pantul 2x + debu pasir) lalu jadi collectible game
//   (tahan E, +1 kelapa). Tahan E dekat pohon berdiri = petik 1 kelapa
//   (jatuh dulu). Pohon tumbang = 3 log kayu (tahan E, +1 kayu).
//   Fajar: pohon tumbang tumbuh lagi (regrowFallen). Kelapa tumbuh lagi
//   sendiri 7,5 dtk (timer kode user).
//
// Adaptasi r128 -> r152: tidak ada API r128 yang hilang di kode user
// (semua BufferGeometry). Satu-satunya penyesuaian: peta albedo kanvas
// user diberi colorSpace SRGB (r152; tanpa ini tekstur kelihatan gelap),
// bumpMap tetap linear. Sisanya verbatim.
// ============================================================================

// RNG kecil ber-seed (deterministik) buat penempatan pohon.
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GRAVITY = -15.5;
const NUT_RADIUS = 0.24;

export function createRealisticPalmGrove(THREE, opts = {}) {
  const {
    scene,
    count = 12,
    seed = 20261201,
    getGroundHeight = () => 0,
    collectibles = null, // array world.collectibles (push kelapa jatuh + log)
    addCollider = () => {},
    onToast = () => {},
    onFloatText = () => {},
    onShake = () => {},
    avoid = [], // [{x, z, r}]
    radiusMin = 9,
    radiusMax = 20,
  } = opts;

  const group = new THREE.Group();
  group.name = 'RealisticPalmGrove';
  scene.add(group);

  // --- Aset user + koreksi r152 (albedo -> SRGB, bump tetap linear) ---
  const assets = _getNaturalPalmAssets(THREE);
  for (const m of [assets.barkMat, assets.canopyFrondMat, assets.lowerFrondMat, assets.sageCoconutMat, assets.brownCoconutMat]) {
    if (m && m.map) m.map.colorSpace = THREE.SRGBColorSpace;
  }

  // --- Audio user (procedural Web Audio, konteks sendiri) ---
  const palmAudio = new IslandNatureAudio();

  // --- Geometri bersama (fisika user) ---
  const pickupRingGeo = new THREE.RingGeometry(0.32, 0.44, 24);
  pickupRingGeo.rotateX(-Math.PI / 2);
  const woodChipGeo = new THREE.BoxGeometry(0.08, 0.03, 0.04);
  const sandDustGeo = new THREE.SphereGeometry(0.055, 6, 6);

  // --- Penempatan (seeded, tersebar, hindari avoid) ---
  const rand = mulberry32(seed);
  const variants = ['left_lean', 'center_tall', 'right_curve'];
  const placed = [];
  let attempts = 0;
  while (placed.length < count && attempts < count * 120) {
    attempts += 1;
    const a = rand() * Math.PI * 2;
    const r = radiusMin + rand() * (radiusMax - radiusMin);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = getGroundHeight(x, z);
    if (y < 0.35) continue; // tepi pantai / air
    let ok = true;
    for (const av of avoid) {
      if (Math.hypot(x - av.x, z - av.z) < (av.r || 3)) { ok = false; break; }
    }
    if (!ok) continue;
    for (const p of placed) {
      if (Math.hypot(x - p.x, z - p.z) < 4.2) { ok = false; break; }
    }
    if (!ok) continue;
    placed.push({ x, z });
  }
  // Fallback: kalau area padat, longgarkan radius sampai 26.
  let guard = 0;
  while (placed.length < count && guard < 400) {
    guard += 1;
    const a = rand() * Math.PI * 2;
    const r = radiusMin + rand() * (26 - radiusMin);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (getGroundHeight(x, z) < 0.35) continue;
    let ok = true;
    for (const p of placed) {
      if (Math.hypot(x - p.x, z - p.z) < 3.4) { ok = false; break; }
    }
    if (!ok) continue;
    placed.push({ x, z });
  }

  // --- Bangun 12 pohon ---
  const trees = [];
  const TAU = Math.PI * 2;
  placed.forEach((p, i) => {
    const variant = variants[i % variants.length];
    const treeSeed = 14 + i * 17;
    const ctrl = createRealisticCoconutTree(THREE, variant, treeSeed);
    const scale = 0.8 + rand() * 0.15;
    const yaw = rand() * TAU;
    const gy = getGroundHeight(p.x, p.z);
    ctrl.rootGroup.position.set(p.x, gy - 0.04, p.z);
    ctrl.rootGroup.rotation.y = yaw;
    ctrl.rootGroup.scale.setScalar(scale);
    group.add(ctrl.rootGroup);
    addCollider(p.x, p.z, 0.36 * scale);
    const wrapper = { index: i, ctrl, x: p.x, z: p.z, scale, yaw, variant };
    // Pseudo-collectible "petik kelapa" — SATU objek per pohon, referensi
    // STABIL (jangan buat objek baru tiap panggil: main.js membandingkan
    // state.gatherTarget !== near pakai referensi; objek baru tiap frame
    // bikin progress kumpul reset terus dan petik tidak pernah jalan —
    // pola sama seperti kuntiRed.nearestGuava yang mengembalikan record
    // buah yang sama dari array fruits).
    wrapper.shakeRec = { id: `palm-shake-${i}`, kind: 'palm-shake', x: p.x, z: p.z, treeIndex: i };
    ctrl.__groveTree = wrapper;
    trees.push(wrapper);
  });

  // --- Kelapa jatuh / log / partikel (fisika user, diadaptasi ke terrain game) ---
  const falling = []; // {mesh, ring, vx, vy, vz, rx, ry, rz, bounces, settled, treeIndex}
  const grounded = []; // sudah mendarat, menunggu diambil (juga di collectibles)
  const logs = []; // log kayu dari pohon tumbang
  const particles = []; // serpih kayu + debu pasir
  let nutSeq = 0;

  function spawnWoodChipBurst(worldPos) {
    for (let i = 0; i < 14; i++) {
      const chip = new THREE.Mesh(woodChipGeo, assets.innerWoodMat);
      chip.position.copy(worldPos);
      chip.position.y += 0.85;
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 2.2;
      group.add(chip);
      particles.push({
        mesh: chip,
        vx: Math.cos(ang) * spd,
        vy: 1.8 + Math.random() * 2.2,
        vz: Math.sin(ang) * spd,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        life: 0.65,
        maxLife: 0.65,
        isDust: false,
      });
    }
  }

  function spawnSandImpactDust(worldPos, dustCount = 14, dustScale = 1.0) {
    const dustMat = new THREE.MeshBasicMaterial({ color: 0xded3be, transparent: true, opacity: 0.72 });
    for (let i = 0; i < dustCount; i++) {
      const p = new THREE.Mesh(sandDustGeo, dustMat.clone());
      p.position.copy(worldPos);
      p.position.y += 0.08;
      const ang = (i / dustCount) * Math.PI * 2 + Math.random() * 0.4;
      const spd = (1.1 + Math.random() * 1.8) * dustScale;
      group.add(p);
      particles.push({
        mesh: p,
        vx: Math.cos(ang) * spd,
        vy: (1.2 + Math.random() * 1.6) * dustScale,
        vz: Math.sin(ang) * spd,
        rx: 0,
        ry: 0,
        life: 0.75,
        maxLife: 0.75,
        isDust: true,
      });
    }
  }

  // Kelapa lepas dari mahkota + jatuh (kode user detachSingleCoconut,
  // getBeachHeight diganti getGroundHeight game). detachSlot melepaskan
  // SATU slot tertentu (dipakai pas pohon tumbang supaya SEMUA kelapa
  // lepas — intent kode user "release all remaining crown coconuts";
  // kalau pakai detachSingleCoconut acak di dalam forEach, sebagian slot
  // bisa kelewat karena pick acaknya nabrak slot yang sudah lepas).
  function detachSlot(tree, slot, forwardBias = 0.55) {
    const worldPos = new THREE.Vector3();
    slot.mesh.getWorldPosition(worldPos);

    slot.attached = false;
    slot.mesh.visible = false;
    slot.stalk.visible = false;
    slot.regrowTimer = 7.5;

    const nutMesh = buildNaturalCoconutMesh(THREE, assets, slot.isRipe);
    nutMesh.position.copy(worldPos);

    const ringMesh = new THREE.Mesh(
      pickupRingGeo,
      new THREE.MeshBasicMaterial({ color: 0xd9b36c, transparent: true, opacity: 0.0 }),
    );
    ringMesh.position.copy(worldPos);

    group.add(nutMesh);
    group.add(ringMesh);

    const rec = {
      kind: 'coconut',
      treeIndex: tree.index,
      mesh: nutMesh,
      ring: ringMesh,
      vx: (Math.random() - 0.5) * 0.9,
      vy: -0.35,
      vz: forwardBias + Math.random() * 0.75,
      rx: (Math.random() - 0.5) * 4.5,
      ry: (Math.random() - 0.5) * 3.5,
      rz: (Math.random() - 0.5) * 4.5,
      bounces: 0,
      settled: false,
      id: null,
    };
    nutMesh.traverse((ch) => {
      if (ch.isMesh) ch.userData.pickupRecord = rec;
    });
    ringMesh.userData.pickupRecord = rec;
    falling.push(rec);
    return rec;
  }

  // Satu kelapa acak lepas (petik / pukulan kapak) — persis kode user.
  function detachSingleCoconut(tree, forwardBias = 0.55) {
    const attached = tree.ctrl.coconuts.filter((c) => c.attached);
    const slot = attached.length > 0
      ? attached[Math.floor(Math.random() * attached.length)]
      : tree.ctrl.coconuts[0];
    return detachSlot(tree, slot, forwardBias);
  }

  // 3 log kayu di sepanjang batang tumbang (kode user
  // spawnHarvestableLogsForTree; jarak dikali skala pohon).
  function spawnHarvestableLogsForTree(tree) {
    const basePos = tree.ctrl.rootGroup.position;
    const yaw = tree.ctrl.naturalFallYaw + tree.ctrl.rootGroup.rotation.y;
    const forwardDir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    [2.1, 3.6, 5.1].forEach((dist, k) => {
      const d = dist * tree.scale;
      const lx = basePos.x + forwardDir.x * d + (Math.random() - 0.5) * 0.35;
      const lz = basePos.z + forwardDir.z * d + (Math.random() - 0.5) * 0.35;
      const ly = getGroundHeight(lx, lz) + 0.16;
      const logMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.17, 0.95, 10),
        assets.barkMat,
      );
      logMesh.position.set(lx, ly, lz);
      logMesh.rotation.z = Math.PI / 2;
      logMesh.rotation.y = yaw + 0.4;
      logMesh.castShadow = true;
      logMesh.receiveShadow = true;
      const ringMesh = new THREE.Mesh(
        pickupRingGeo,
        new THREE.MeshBasicMaterial({ color: 0xd9b36c, transparent: true, opacity: 0.55 }),
      );
      ringMesh.position.set(lx, getGroundHeight(lx, lz) + 0.03, lz);
      group.add(logMesh);
      group.add(ringMesh);
      const id = `log-${tree.index}-${k}`;
      const logRec = { kind: 'wood', id, mesh: logMesh, ring: ringMesh };
      logMesh.userData.pickupRecord = logRec;
      ringMesh.userData.pickupRecord = logRec;
      logs.push(logRec);
      if (collectibles) {
        collectibles.push({ id, kind: 'wood', x: lx, y: ly, z: lz, taken: false, mesh: logMesh, index: -1, oneShot: true, palmLog: true });
      }
    });
  }

  // Callback pohon menghantam tanah (kode user onTreeSlamGround;
  // guncang kamera game lewat onShake).
  function onTreeSlam(treeCtrl) {
    palmAudio.playTreeGroundSlam();
    onShake();
    const tree = treeCtrl.__groveTree;
    const basePos = treeCtrl.rootGroup.position;
    const yaw = treeCtrl.naturalFallYaw + treeCtrl.rootGroup.rotation.y;
    const dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    [2.0, 4.0, 6.0].forEach((d) => {
      const dustPt = new THREE.Vector3(
        basePos.x + dir.x * d,
        getGroundHeight(basePos.x + dir.x * d, basePos.z + dir.z * d),
        basePos.z + dir.z * d,
      );
      spawnSandImpactDust(dustPt, 12, 1.25);
    });
    if (tree) spawnHarvestableLogsForTree(tree);
    onToast('The tree slammed into the sand! Wood & coconuts ready to grab.');
  }

  // --- Aksi game ---
  function chopNearest(playerPos, maxD = 4.5) {
    let best = null;
    let bestD = maxD;
    for (const t of trees) {
      if (t.ctrl.state !== 'standing') continue;
      const d = Math.hypot(t.x - playerPos.x, t.z - playerPos.z);
      if (d < bestD) { bestD = d; best = t; }
    }
    if (!best) return 'none';
    const hitNumber = best.ctrl.maxHp - best.ctrl.hp + 1;
    const result = best.ctrl.registerChopHit();
    spawnWoodChipBurst(best.ctrl.rootGroup.position);
    palmAudio.playAxeChop(hitNumber);
    if (result === 'hit') {
      detachSingleCoconut(best, 0.7);
      onToast(`Chop ${hitNumber}/3 — the tree trunk shakes!`);
    } else if (result === 'felled') {
      palmAudio.playWoodCrack();
      onToast('The coconut tree fell onto the beach sand!');
      best.ctrl.coconuts.forEach((slot) => {
        if (slot.attached) detachSlot(best, slot, 1.15);
      });
    }
    return result;
  }

  function nearestShakableTree(playerPos, maxD) {
    let best = null;
    let bestD = maxD;
    for (const t of trees) {
      if (t.ctrl.state !== 'standing') continue;
      if (!t.ctrl.coconuts.some((c) => c.attached)) continue;
      const d = Math.hypot(t.x - playerPos.x, t.z - playerPos.z);
      if (d < bestD) { bestD = d; best = t; }
    }
    if (!best) return null;
    return best.shakeRec;
  }

  function shakeTree(id) {
    const t = trees.find((w) => `palm-shake-${w.index}` === id);
    if (!t || t.ctrl.state !== 'standing') return false;
    t.ctrl.shake();
    palmAudio.playLeafRustle();
    detachSingleCoconut(t, 0.65);
    return true;
  }

  function regrowFallen() {
    for (const t of trees) {
      if (t.ctrl.state === 'fallen' || t.ctrl.state === 'falling') t.ctrl.regrow();
    }
  }

  function setMuted(m) { palmAudio.enabled = !m; }

  // --- Update per frame (pohon + fisika kelapa + partikel + ring) ---
  function updatePhysics(dt, elapsed) {
    for (let i = falling.length - 1; i >= 0; i--) {
      const c = falling[i];
      if (c.settled) continue;
      c.vy += GRAVITY * dt;
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += c.vz * dt;
      c.mesh.rotation.x += c.rx * dt;
      c.mesh.rotation.y += c.ry * dt;
      c.mesh.rotation.z += c.rz * dt;
      const floorY = getGroundHeight(c.mesh.position.x, c.mesh.position.z) + NUT_RADIUS;
      if (c.mesh.position.y <= floorY) {
        c.mesh.position.y = floorY;
        const impactVel = Math.abs(c.vy);
        if (c.bounces === 0) {
          spawnSandImpactDust(c.mesh.position, 10, Math.min(1.2, impactVel / 9.5));
          palmAudio.playCoconutBounce(Math.min(1.25, impactVel / 8.5));
          c.vy = impactVel * 0.24;
          c.vx += (Math.random() - 0.5) * 0.85;
          c.vz += 0.45 + Math.random() * 0.6;
          c.rx *= 0.45;
          c.rz *= 0.45;
          c.bounces = 1;
        } else if (c.bounces === 1) {
          palmAudio.playCoconutBounce(0.55);
          c.vy = impactVel * 0.12;
          c.vx *= 0.6;
          c.vz *= 0.6;
          c.bounces = 2;
        } else {
          c.vy = 0;
          c.vx *= Math.pow(0.08, dt);
          c.vz *= Math.pow(0.10, dt);
          c.mesh.rotation.x += c.vz * 3.8 * dt;
          c.mesh.rotation.z -= c.vx * 3.8 * dt;
          if (Math.hypot(c.vx, c.vz) < 0.06) {
            c.settled = true;
            falling.splice(i, 1);
            grounded.push(c);
            // Jadi collectible game (tahan E): kind 'coconut', sekali pakai.
            const id = `nut-${c.treeIndex}-${nutSeq++}`;
            c.id = id;
            if (collectibles) {
              collectibles.push({ id, kind: 'coconut', x: c.mesh.position.x, y: c.mesh.position.y, z: c.mesh.position.z, taken: false, mesh: c.mesh, index: -1, oneShot: true, fallen: true });
            }
          }
        }
      }
    }

    // Ring berdenyut di bawah kelapa yang sudah mendarat; kalau kelapa
    // sudah diambil (mesh tidak kelihatan), bersihkan ring + hapus.
    for (let g = 0; g < grounded.length; g++) {
      const gc = grounded[g];
      if (!gc.mesh.visible) {
        group.remove(gc.ring);
        gc.ring.material.dispose();
        grounded.splice(g, 1);
        g -= 1;
        continue;
      }
      const gy = getGroundHeight(gc.mesh.position.x, gc.mesh.position.z) + 0.03;
      gc.ring.position.set(gc.mesh.position.x, gy, gc.mesh.position.z);
      gc.ring.material.opacity = 0.42 + Math.sin(elapsed * 3.6 + g) * 0.16;
    }

    // Ring log kayu (pohon tumbang): denyut + bersihkan kalau sudah diambil.
    for (let w = 0; w < logs.length; w++) {
      const lg = logs[w];
      if (!lg.mesh.visible) {
        group.remove(lg.ring);
        lg.ring.material.dispose();
        lg.mesh.geometry.dispose();
        logs.splice(w, 1);
        w -= 1;
        continue;
      }
      lg.ring.material.opacity = 0.42 + Math.sin(elapsed * 3.6 + w + 1.5) * 0.16;
    }

    // Partikel serpih kayu + debu pasir.
    for (let p = particles.length - 1; p >= 0; p--) {
      const pt = particles[p];
      pt.life -= dt;
      pt.vy -= (pt.isDust ? 4.8 : 9.8) * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.rotation.x += pt.rx * dt;
      pt.mesh.rotation.y += pt.ry * dt;
      if (pt.isDust) {
        pt.mesh.material.opacity = Math.max(0, (pt.life / pt.maxLife) * 0.72);
        pt.mesh.scale.addScalar(dt * 1.5);
      }
      if (pt.life <= 0) {
        group.remove(pt.mesh);
        if (pt.isDust) pt.mesh.material.dispose();
        particles.splice(p, 1);
      }
    }
  }

  function update(dt, elapsed) {
    const dtC = Math.min(Math.max(dt, 0), 0.05);
    for (const t of trees) t.ctrl.update(elapsed, dtC, (ctrl) => onTreeSlam(ctrl));
    updatePhysics(dtC, elapsed);
  }

  function countMeshes() {
    let n = 0;
    group.traverse((o) => { if (o.isMesh) n += 1; });
    return n;
  }

  return {
    group,
    update,
    chopNearest,
    nearestShakableTree,
    shakeTree,
    regrowFallen,
    setMuted,
    countMeshes,
    treeCount: () => trees.length,
    standingCount: () => trees.filter((t) => t.ctrl.state === 'standing').length,
    treePositions: () => trees.map((t) => ({ x: +t.x.toFixed(2), z: +t.z.toFixed(2), variant: t.variant, scale: +t.scale.toFixed(2), state: t.ctrl.state })),
    coconutsAttached: () => trees.reduce((n, t) => n + t.ctrl.coconuts.filter((c) => c.attached).length, 0),
    fallingCount: () => falling.length,
    groundedCount: () => grounded.length,
  };
}
