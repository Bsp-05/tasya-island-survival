// pohon-kelapa.js — Sistem Pohon Kelapa Prosedural Realistis (Three.js r169)
// Fitur: Batang beruas melengkung alami, tekstur serat kulit kayu PBR, buah kelapa bersabut,
// pelepah spiral phyllotaxis 137.5°, dan vertex shader hembusan angin GPU.

export function createCoconutPalmSystem(THREE, scene, options = {}) {
  const {
    count = 28,
    getTerrainHeight = () => 0,
    waterLevel = 0,
    islandRadius = 42,
    seed = 1337
  } = options;

  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };

  function mergeBufferGeometries(geos) {
    let totalVerts = 0;
    let totalIndices = 0;
    for (const g of geos) {
      totalVerts += g.attributes.position.count;
      totalIndices += g.index ? g.index.count : g.attributes.position.count;
    }
    const pos = new Float32Array(totalVerts * 3);
    const norm = new Float32Array(totalVerts * 3);
    const uv = new Float32Array(totalVerts * 2);
    const wind = new Float32Array(totalVerts);
    const indices = new Uint32Array(totalIndices);

    let vOffset = 0;
    let iOffset = 0;
    for (const g of geos) {
      const pAttr = g.attributes.position;
      const nAttr = g.attributes.normal;
      const uAttr = g.attributes.uv;
      const wAttr = g.attributes.aWind;
      pos.set(pAttr.array, vOffset * 3);
      if (nAttr) norm.set(nAttr.array, vOffset * 3);
      if (uAttr) uv.set(uAttr.array, vOffset * 2);
      if (wAttr) wind.set(wAttr.array, vOffset);

      if (g.index) {
        const idx = g.index.array;
        for (let i = 0; i < idx.length; i++) indices[iOffset + i] = idx[i] + vOffset;
        iOffset += idx.length;
      } else {
        for (let i = 0; i < pAttr.count; i++) indices[iOffset + i] = vOffset + i;
        iOffset += pAttr.count;
      }
      vOffset += pAttr.count;
    }

    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    merged.setAttribute('aWind', new THREE.BufferAttribute(wind, 1));
    merged.setIndex(new THREE.BufferAttribute(indices, 1));
    return merged;
  }

  // --- 1. Tekstur PBR Kulit Batang & Daun Kelapa ---
  function createBarkTextures() {
    const size = 512;
    const diffCanvas = document.createElement('canvas');
    const bumpCanvas = document.createElement('canvas');
    diffCanvas.width = bumpCanvas.width = size;
    diffCanvas.height = bumpCanvas.height = size;
    const dCtx = diffCanvas.getContext('2d');
    const bCtx = bumpCanvas.getContext('2d');

    dCtx.fillStyle = '#5c4938';
    dCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Serat vertikal kulit kayu
    for (let i = 0; i < 4200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = 12 + rand() * 38;
      const shade = rand();
      dCtx.strokeStyle = shade > 0.5 ? 'rgba(42, 31, 22, 0.35)' : 'rgba(122, 102, 82, 0.28)';
      dCtx.lineWidth = 0.8 + rand() * 1.4;
      dCtx.beginPath();
      dCtx.moveTo(x, y);
      dCtx.lineTo(x + (rand() - 0.5) * 3, y + len);
      dCtx.stroke();

      bCtx.strokeStyle = shade > 0.5 ? 'rgba(40,40,40,0.4)' : 'rgba(215,215,215,0.35)';
      bCtx.lineWidth = 1.2;
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x, y + len);
      bCtx.stroke();
    }

    // Cincin bekas pelepah horizontal
    const rings = 16;
    for (let r = 0; r < rings; r++) {
      const y = (r / rings) * size;
      const gradD = dCtx.createLinearGradient(0, y - 6, 0, y + 8);
      gradD.addColorStop(0, 'rgba(35, 25, 18, 0.65)');
      gradD.addColorStop(0.5, 'rgba(135, 115, 94, 0.35)');
      gradD.addColorStop(1, 'rgba(45, 34, 24, 0.45)');
      dCtx.fillStyle = gradD;
      dCtx.fillRect(0, y - 6, size, 14);

      const gradB = bCtx.createLinearGradient(0, y - 6, 0, y + 8);
      gradB.addColorStop(0, 'rgba(25,25,25,0.8)');
      gradB.addColorStop(0.5, 'rgba(240,240,240,0.7)');
      gradB.addColorStop(1, 'rgba(90,90,90,0.5)');
      bCtx.fillStyle = gradB;
      bCtx.fillRect(0, y - 6, size, 14);
    }

    const map = new THREE.CanvasTexture(diffCanvas);
    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    map.wrapS = map.wrapT = bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    map.repeat.set(2, 6);
    bumpMap.repeat.set(2, 6);
    map.colorSpace = THREE.SRGBColorSpace;
    return { map, bumpMap };
  }

  function createFrondTexture() {
    const w = 256, h = 512;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#1e4618');
    grad.addColorStop(0.55, '#2f6b22');
    grad.addColorStop(0.9, '#4c8c2b');
    grad.addColorStop(1, '#6fa336');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Tulang daun & urat halus
    ctx.fillStyle = '#5a7d2a';
    ctx.fillRect(w * 0.48, 0, w * 0.04, h);
    for (let i = 0; i < 600; i++) {
      const y = rand() * h;
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(20,50,15,0.25)' : 'rgba(130,185,65,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, y);
      ctx.lineTo(rand() > 0.5 ? 0 : w, y + 18);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // --- 2. Geometri Batang Kelapa Melengkung Beruas ---
  function buildCurvedTrunk(height, leanX, leanZ) {
    const segsY = 44;
    const segsR = 14;
    const rings = 22;
    const positions = [];
    const normals = [];
    const uvs = [];
    const winds = [];
    const indices = [];

    const p0 = new THREE.Vector3(0, 0, 0);
    const p1 = new THREE.Vector3(leanX * 0.35, height * 0.55, leanZ * 0.35);
    const p2 = new THREE.Vector3(leanX, height, leanZ);
    const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);

    for (let iy = 0; iy <= segsY; iy++) {
      const t = iy / segsY;
      const center = curve.getPoint(t);
      const tangent = curve.getTangent(t).normalize();
      const up = new THREE.Vector3(0, 0, 1);
      const binormal = new THREE.Vector3().crossVectors(tangent, up).normalize();
      const normal = new THREE.Vector3().crossVectors(binormal, tangent).normalize();

      // Akar melebar di pangkal + ruas cincin bertingkat
      const rootFlare = Math.exp(-t * 14) * 0.22;
      const taper = 0.27 * (1 - t * 0.54) + rootFlare;
      const ringStep = Math.pow(Math.sin(t * rings * Math.PI), 2) * 0.022 * (1 - t * 0.3);
      const radius = taper + ringStep;

      for (let ir = 0; ir <= segsR; ir++) {
        const u = ir / segsR;
        const theta = u * Math.PI * 2;
        const cos = Math.cos(theta);
        const sin = Math.sin(theta);

        const dir = new THREE.Vector3()
          .addScaledVector(normal, cos)
          .addScaledVector(binormal, sin)
          .normalize();

        const vx = center.x + dir.x * radius;
        const vy = center.y + dir.y * radius;
        const vz = center.z + dir.z * radius;

        positions.push(vx, vy, vz);
        normals.push(dir.x, dir.y, dir.z);
        uvs.push(u, t);
        winds.push(t * t * 0.35);
      }
    }

    const row = segsR + 1;
    for (let iy = 0; iy < segsY; iy++) {
      for (let ir = 0; ir < segsR; ir++) {
        const a = iy * row + ir;
        const b = a + row;
        const c = b + 1;
        const d = a + 1;
        indices.push(a, b, d, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('aWind', new THREE.Float32BufferAttribute(winds, 1));
    geo.setIndex(indices);
    return { geometry: geo, crownPos: p2 };
  }

  // --- 3. Geometri Satu Pelepah + Anak Daun Berlipat V ---
  function buildSingleFrond(length, archDrop, yaw, pitch) {
    const parts = [];
    const rachisSegs = 12;

    // Tulang pelepah utama (rachis)
    const rachisPts = [];
    for (let i = 0; i <= rachisSegs; i++) {
      const t = i / rachisSegs;
      rachisPts.push(new THREE.Vector3(0, Math.sin(t * Math.PI * 0.65) * 0.45 - t * t * archDrop, t * length));
    }
    const rachisCurve = new THREE.CatmullRomCurve3(rachisPts);
    const rachisGeo = new THREE.TubeGeometry(rachisCurve, 12, 0.032, 5, false);
    const rPos = rachisGeo.attributes.position;
    const rWind = new Float32Array(rPos.count);
    for (let i = 0; i < rPos.count; i++) {
      const zNorm = Math.max(0, rPos.getZ(i) / length);
      rWind[i] = 0.35 + zNorm * 0.85;
    }
    rachisGeo.setAttribute('aWind', new THREE.BufferAttribute(rWind, 1));
    parts.push(rachisGeo);

    // Anak daun (pinnae) kiri & kanan
    const pairs = 22;
    for (let p = 2; p <= pairs; p++) {
      const t = p / pairs;
      const origin = rachisCurve.getPoint(t);
      const bladeLen = Math.sin(t * Math.PI * 0.88) * 0.92 + 0.18;
      const bladeWidth = 0.055 * (1 - t * 0.35);

      for (const side of [-1, 1]) {
        const bGeo = new THREE.BufferGeometry();
        const droop = 0.22 + t * 0.32;
        const sweep = 0.18 + t * 0.25;
        const midX = side * bladeLen * 0.52;
        const midY = -droop * 0.38;
        const midZ = sweep * 0.45;
        const tipX = side * bladeLen;
        const tipY = -droop;
        const tipZ = sweep;

        // Bentuk V lipatan daun agar menangkap cahaya realistis
        const verts = new Float32Array([
          0, 0.012, -bladeWidth * 0.5,
          0, 0.012,  bladeWidth * 0.5,
          midX, midY + 0.016, midZ,
          midX, midY - 0.012, midZ - bladeWidth * 0.4,
          midX, midY - 0.012, midZ + bladeWidth * 0.4,
          tipX, tipY, tipZ
        ]);
        const uvs = new Float32Array([
          0.1, t,  0.9, t,
          0.5, t,  0.15, t,  0.85, t,
          0.5, t
        ]);
        const wFactor = 0.35 + t * 0.95;
        const winds = new Float32Array([wFactor, wFactor, wFactor + 0.1, wFactor + 0.1, wFactor + 0.1, wFactor + 0.25]);
        const idx = side === 1
          ? [0, 2, 3, 2, 1, 4, 3, 2, 5, 2, 4, 5]
          : [2, 0, 3, 1, 2, 4, 2, 3, 5, 4, 2, 5];

        bGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
        bGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        bGeo.setAttribute('aWind', new THREE.BufferAttribute(winds, 1));
        bGeo.setIndex(idx);
        bGeo.computeVertexNormals();
        bGeo.translate(origin.x, origin.y, origin.z);
        parts.push(bGeo);
      }
    }

    const frond = mergeBufferGeometries(parts);
    const euler = new THREE.Euler(pitch, yaw, 0, 'YXZ');
    frond.applyQuaternion(new THREE.Quaternion().setFromEuler(euler));
    return frond;
  }

  // --- 4. Material & GPU Wind Shader ---
  const windUniforms = { uTime: { value: 0 }, uWindStrength: { value: 1.0 } };

  function attachWindShader(material) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = windUniforms.uTime;
      shader.uniforms.uWindStrength = windUniforms.uWindStrength;
      shader.vertexShader = `
        attribute float aWind;
        uniform float uTime;
        uniform float uWindStrength;
      ` + shader.vertexShader;

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 worldBase = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          worldBase = instanceMatrix * worldBase;
        #endif
        float phase = worldBase.x * 0.27 + worldBase.z * 0.31;
        float gust = sin(uTime * 1.65 + phase) * 0.65 + sin(uTime * 3.1 + phase * 1.7) * 0.35;
        float flutter = sin(uTime * 6.5 + position.x * 4.0 + position.z * 4.0) * 0.04 * max(0.0, aWind - 0.35);
        transformed.x += (gust * 0.26 * aWind + flutter) * uWindStrength;
        transformed.z += (cos(uTime * 1.35 + phase) * 0.14 * aWind) * uWindStrength;
        transformed.y -= abs(gust) * 0.05 * aWind * uWindStrength;
        `
      );
    };
  }

  const barkTex = createBarkTextures();
  const trunkMat = new THREE.MeshStandardMaterial({
    map: barkTex.map,
    bumpMap: barkTex.bumpMap,
    bumpScale: 0.045,
    roughness: 0.92,
    metalness: 0.02
  });
  attachWindShader(trunkMat);

  const frondMat = new THREE.MeshStandardMaterial({
    map: createFrondTexture(),
    roughness: 0.55,
    metalness: 0.03,
    side: THREE.DoubleSide
  });
  attachWindShader(frondMat);

  const coconutMat = new THREE.MeshStandardMaterial({
    color: 0x4b3621,
    roughness: 0.85,
    metalness: 0.02
  });
  attachWindShader(coconutMat);

  // Bangun 2 variasi template pohon agar tidak seragam
  const variants = [
    { height: 6.4, leanX: 1.15, leanZ: 0.35 },
    { height: 5.5, leanX: -0.95, leanZ: 0.65 }
  ].map((cfg) => {
    const { geometry: trunkGeo, crownPos } = buildCurvedTrunk(cfg.height, cfg.leanX, cfg.leanZ);

    const frondGeos = [];
    const frondCount = 16;
    const goldenAngle = 2.3999632; // 137.5 derajat
    for (let i = 0; i < frondCount; i++) {
      const tier = i / frondCount;
      const yaw = i * goldenAngle;
      const pitch = -0.35 + tier * 0.92; // Dari tegak di pucuk hingga terkulai di bawah
      const len = 2.15 + Math.sin(tier * Math.PI) * 0.55;
      const drop = 0.75 + tier * 0.75;
      const fGeo = buildSingleFrond(len, drop, yaw, pitch);
      fGeo.translate(crownPos.x, crownPos.y - 0.06, crownPos.z);
      frondGeos.push(fGeo);
    }

    const cocoGeos = [];
    for (let c = 0; c < 5; c++) {
      const ang = (c / 5) * Math.PI * 2 + 0.4;
      const cGeo = new THREE.SphereGeometry(0.15, 10, 8);
      cGeo.scale(0.92, 1.15, 0.92);
      const wAttr = new Float32Array(cGeo.attributes.position.count).fill(0.35);
      cGeo.setAttribute('aWind', new THREE.BufferAttribute(wAttr, 1));
      cGeo.translate(
        crownPos.x + Math.cos(ang) * 0.21,
        crownPos.y - 0.22 - (c % 2) * 0.06,
        crownPos.z + Math.sin(ang) * 0.21
      );
      cocoGeos.push(cGeo);
    }

    return {
      trunkGeo,
      frondGeo: mergeBufferGeometries(frondGeos),
      cocoGeo: mergeBufferGeometries(cocoGeos)
    };
  });

  // Sebar posisi pohon di pesisir & dataran pulau
  const placements = [[], []];
  const colliders = [];
  let attempts = 0;
  while (colliders.length < count && attempts < count * 20) {
    attempts++;
    const angle = rand() * Math.PI * 2;
    const radius = 6.5 + rand() * (islandRadius - 9.5);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = getTerrainHeight(x, z);

    if (y < waterLevel + 0.35) continue;
    let tooClose = false;
    for (const c of colliders) {
      if (Math.hypot(x - c.x, z - c.z) < 3.4) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const vIdx = colliders.length % variants.length;
    const scale = 0.85 + rand() * 0.42;
    const rotY = rand() * Math.PI * 2;
    placements[vIdx].push({ x, y: y - 0.12, z, scale, rotY });
    colliders.push({ x, z, radius: 0.36 * scale });
  }

  const group = new THREE.Group();
  group.name = 'CoconutPalmSystem';
  const dummy = new THREE.Object3D();

  variants.forEach((v, idx) => {
    const list = placements[idx];
    if (!list.length) return;

    const trunkIM = new THREE.InstancedMesh(v.trunkGeo, trunkMat, list.length);
    const frondIM = new THREE.InstancedMesh(v.frondGeo, frondMat, list.length);
    const cocoIM = new THREE.InstancedMesh(v.cocoGeo, coconutMat, list.length);

    trunkIM.castShadow = true;
    trunkIM.receiveShadow = true;
    frondIM.castShadow = true;
    cocoIM.castShadow = true;

    list.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      trunkIM.setMatrixAt(i, dummy.matrix);
      frondIM.setMatrixAt(i, dummy.matrix);
      cocoIM.setMatrixAt(i, dummy.matrix);
    });

    group.add(trunkIM, frondIM, cocoIM);
  });

  scene.add(group);

  return {
    group,
    colliders,
    update(elapsed, windStrength = 1.0) {
      windUniforms.uTime.value = elapsed;
      windUniforms.uWindStrength.value = windStrength;
    },
    dispose() {
      scene.remove(group);
      barkTex.map.dispose();
      barkTex.bumpMap.dispose();
      trunkMat.dispose();
      frondMat.dispose();
      coconutMat.dispose();
    }
  };
}
