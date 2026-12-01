// ============================================================================
// BAGIAN 1/4 — Tekstur Prosedural & Material PBR
// Karakter Pink Hoodie 3D — Pulau Tasya
// ============================================================================

export function createMaterials(THREE) {
  // Helper: Create 2D drawing canvas (OffscreenCanvas with HTMLCanvasElement fallback)
  function makeDrawingSurface(w, h) {
    if (typeof OffscreenCanvas !== 'undefined') {
      try {
        const oc = new OffscreenCanvas(w, h);
        const ctx = oc.getContext('2d');
        if (ctx) return { surface: oc, ctx };
      } catch (e) {
        // Fallback to standard DOM canvas
      }
    }
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return { surface: c, ctx: c.getContext('2d') };
  }

  // --------------------------------------------------------------------------
  // A. High-Resolution 1024x1024 Procedural Skin, Hair, Iris, Fleece & Denim Textures
  // --------------------------------------------------------------------------
  function createSculptedSkinTexture() {
    const size = 1024;
    const { surface, ctx } = makeDrawingSurface(size, size);

    // Warm porcelain-peach base (#FFEBE0)
    ctx.fillStyle = '#FFEBE0';
    ctx.fillRect(0, 0, size, size);

    // UV convention on our sculpted head:
    // u = 0.5 is Front Center (-Z), v = 0.5 is Eye Level, v = 0 is Top Crown, v = 1 is Chin/Neck
    const cx = size * 0.5;

    // 1. Soft Ambient Occlusion under bangs (forehead top band)
    const bangAO = ctx.createLinearGradient(0, size * 0.14, 0, size * 0.44);
    bangAO.addColorStop(0.0, 'rgba(218, 152, 134, 0.34)');
    bangAO.addColorStop(0.55, 'rgba(226, 166, 148, 0.14)');
    bangAO.addColorStop(1.0, 'rgba(255, 235, 224, 0)');
    ctx.fillStyle = bangAO;
    ctx.fillRect(0, size * 0.14, size, size * 0.30);

    // 2. Soft Ambient Occlusion under chin & jawline (bottom band)
    const chinAO = ctx.createLinearGradient(0, size * 0.72, 0, size * 0.96);
    chinAO.addColorStop(0.0, 'rgba(255, 235, 224, 0)');
    chinAO.addColorStop(0.55, 'rgba(214, 148, 132, 0.28)');
    chinAO.addColorStop(1.0, 'rgba(196, 128, 114, 0.44)');
    ctx.fillStyle = chinAO;
    ctx.fillRect(0, size * 0.72, size, size * 0.24);

    // 3. Subtle orbital socket upper shadow
    [-1, 1].forEach(side => {
      const ex = cx + side * size * 0.062;
      const ey = size * 0.485;
      const orbGrad = ctx.createRadialGradient(ex, ey - 10, 6, ex, ey, 54);
      orbGrad.addColorStop(0.0, 'rgba(216, 154, 138, 0.24)');
      orbGrad.addColorStop(1.0, 'rgba(255, 235, 224, 0)');
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(ex, ey, 54, 0, Math.PI * 2);
      ctx.fill();
    });

    // 4. Warm Peach-Rose Cheek Blush & Fine Anime Diagonal Hatch Lines
    [-1, 1].forEach(side => {
      const bx = cx + side * size * 0.088;
      const by = size * 0.565;

      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(1.45, 0.78);
      const blushGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
      blushGrad.addColorStop(0.0, 'rgba(248, 146, 158, 0.46)');
      blushGrad.addColorStop(0.62, 'rgba(252, 174, 178, 0.22)');
      blushGrad.addColorStop(1.0, 'rgba(255, 235, 224, 0)');
      ctx.fillStyle = blushGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Delicate anime blush hatch strokes
      ctx.strokeStyle = 'rgba(236, 118, 136, 0.42)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      for (let h = -2; h <= 2; h++) {
        const hx = bx + h * 11;
        const hy = by + (h % 2) * 2;
        ctx.beginPath();
        ctx.moveTo(hx - 4, hy + 7);
        ctx.lineTo(hx + 5, hy - 7);
        ctx.stroke();
      }
    });

    // 5. Delicate Nose Bridge & Tip Warm Highlight + Sub-nasal Shadow
    const noseShadow = ctx.createRadialGradient(cx, size * 0.585, 2, cx, size * 0.585, 20);
    noseShadow.addColorStop(0.0, 'rgba(216, 148, 132, 0.28)');
    noseShadow.addColorStop(1.0, 'rgba(255, 235, 224, 0)');
    ctx.fillStyle = noseShadow;
    ctx.beginPath();
    ctx.arc(cx, size * 0.585, 20, 0, Math.PI * 2);
    ctx.fill();

    const noseSpec = ctx.createRadialGradient(cx, size * 0.558, 1, cx, size * 0.558, 14);
    noseSpec.addColorStop(0.0, 'rgba(255, 250, 246, 0.65)');
    noseSpec.addColorStop(1.0, 'rgba(255, 235, 224, 0)');
    ctx.fillStyle = noseSpec;
    ctx.beginPath();
    ctx.arc(cx, size * 0.558, 14, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(surface);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  function createSilkyPinkHairTextures() {
    const size = 1024;
    const { surface: colorSurf, ctx } = makeDrawingSurface(size, size);
    const { surface: bumpSurf, ctx: bCtx } = makeDrawingSurface(size, size);
    const { surface: roughSurf, ctx: rCtx } = makeDrawingSurface(size, size);

    // Root-to-tip pastel pink gradient (#CE6E86 -> #F4A5B6 -> #FFD8E2)
    const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
    baseGrad.addColorStop(0.0, '#CE6E86');
    baseGrad.addColorStop(0.24, '#E68BA0');
    baseGrad.addColorStop(0.58, '#F4A5B6');
    baseGrad.addColorStop(0.86, '#FBC2CF');
    baseGrad.addColorStop(1.0, '#FFD8E2');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Base roughness map (silky mid-gloss ~0.46)
    rCtx.fillStyle = '#787878';
    rCtx.fillRect(0, 0, size, size);

    // 950+ fine silky vertical hair fibers for realistic anisotropic strands
    for (let i = 0; i < 980; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size * 0.85;
      const len = 120 + Math.random() * 440;
      const lw = 0.8 + Math.random() * 1.9;
      const wave = (Math.random() - 0.5) * 4.0;
      const mode = i % 3;

      if (mode === 0) {
        ctx.strokeStyle = 'rgba(255, 232, 239, 0.34)';
        bCtx.strokeStyle = 'rgba(210, 210, 210, 0.45)';
        rCtx.strokeStyle = 'rgba(68, 68, 68, 0.42)';
      } else if (mode === 1) {
        ctx.strokeStyle = 'rgba(194, 96, 122, 0.28)';
        bCtx.strokeStyle = 'rgba(72, 72, 72, 0.45)';
        rCtx.strokeStyle = 'rgba(148, 148, 148, 0.36)';
      } else {
        ctx.strokeStyle = 'rgba(246, 178, 194, 0.30)';
        bCtx.strokeStyle = 'rgba(155, 155, 155, 0.35)';
        rCtx.strokeStyle = 'rgba(98, 98, 98, 0.32)';
      }

      [ctx, bCtx, rCtx].forEach(c => {
        c.lineWidth = lw;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + wave, y + len * 0.5, x - wave * 0.5, y + len);
        c.stroke();
      });
    }

    // Double-band silky anime hair specular highlight halo
    const halo1 = ctx.createLinearGradient(0, size * 0.28, 0, size * 0.48);
    halo1.addColorStop(0.0, 'rgba(255, 242, 246, 0)');
    halo1.addColorStop(0.5, 'rgba(255, 242, 246, 0.38)');
    halo1.addColorStop(1.0, 'rgba(255, 242, 246, 0)');
    ctx.fillStyle = halo1;
    ctx.fillRect(0, size * 0.28, size, size * 0.20);

    const roughHalo = rCtx.createLinearGradient(0, size * 0.26, 0, size * 0.50);
    roughHalo.addColorStop(0.0, 'rgba(55, 55, 55, 0)');
    roughHalo.addColorStop(0.5, 'rgba(42, 42, 42, 0.55)');
    roughHalo.addColorStop(1.0, 'rgba(55, 55, 55, 0)');
    rCtx.fillStyle = roughHalo;
    rCtx.fillRect(0, size * 0.26, size, size * 0.24);

    const map = new THREE.CanvasTexture(colorSurf);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;

    const bumpMap = new THREE.CanvasTexture(bumpSurf);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

    const roughnessMap = new THREE.CanvasTexture(roughSurf);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

    return { map, bumpMap, roughnessMap };
  }

  function createGoldenAmberIrisTexture() {
    const size = 512;
    const { surface, ctx } = makeDrawingSurface(size, size);
    const cx = size * 0.5;
    const cy = size * 0.5;
    const r = size * 0.48;

    // Deep warm amber-brown (#B86214) to golden yellow (#FAD04C)
    const baseGrad = ctx.createRadialGradient(cx, cy, r * 0.14, cx, cy, r);
    baseGrad.addColorStop(0.0, '#5E2B06');
    baseGrad.addColorStop(0.36, '#8F480D');
    baseGrad.addColorStop(0.74, '#B86214');
    baseGrad.addColorStop(0.92, '#6E3508');
    baseGrad.addColorStop(1.0, '#441F04');
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Luminous golden-yellow lower crescent glow (#FAD04C)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.89, 0, Math.PI * 2);
    ctx.clip();

    const goldGlow = ctx.createRadialGradient(cx, cy + r * 0.44, 8, cx, cy + r * 0.36, r * 0.68);
    goldGlow.addColorStop(0.0, 'rgba(255, 240, 140, 0.98)');
    goldGlow.addColorStop(0.52, 'rgba(250, 208, 76, 0.82)');
    goldGlow.addColorStop(1.0, 'rgba(184, 98, 20, 0)');
    ctx.fillStyle = goldGlow;
    ctx.fillRect(0, 0, size, size);

    // Fine radial iris striations
    for (let i = 0; i < 84; i++) {
      const ang = (i / 84) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0
        ? 'rgba(84, 38, 6, 0.25)'
        : 'rgba(255, 244, 172, 0.28)';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * (r * 0.27), cy + Math.sin(ang) * (r * 0.27));
      ctx.lineTo(cx + Math.cos(ang) * (r * 0.89), cy + Math.sin(ang) * (r * 0.89));
      ctx.stroke();
    }
    ctx.restore();

    // Deep espresso-amber pupil
    const pupilGrad = ctx.createRadialGradient(cx, cy - 5, 4, cx, cy - 5, r * 0.34);
    pupilGrad.addColorStop(0.0, '#1F0E04');
    pupilGrad.addColorStop(0.76, '#3D1E08');
    pupilGrad.addColorStop(1.0, 'rgba(61, 30, 8, 0)');
    ctx.fillStyle = pupilGrad;
    ctx.beginPath();
    ctx.arc(cx, cy - 5, r * 0.34, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(surface);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  function createScleraTexture() {
    const size = 256;
    const { surface, ctx } = makeDrawingSurface(size, size);

    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.0, '#d8c8cd');
    grad.addColorStop(0.28, '#f5eff2');
    grad.addColorStop(0.56, '#ffffff');
    grad.addColorStop(1.0, '#fffdfd');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(surface);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  function createPinkFleeceTexture() {
    const size = 256;
    const { surface, ctx } = makeDrawingSurface(size, size);

    ctx.fillStyle = '#F6C4CF';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 3000; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      ctx.fillStyle = Math.random() > 0.5
        ? 'rgba(255, 255, 255, 0.12)'
        : 'rgba(196, 120, 140, 0.08)';
      ctx.fillRect(x, y, 1.5, 1.5);
    }

    const map = new THREE.CanvasTexture(surface);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(4, 4);
    return map;
  }

  function createBlueShortsDenimTexture() {
    const size = 256;
    const { surface, ctx } = makeDrawingSurface(size, size);

    ctx.fillStyle = '#6C8EB2';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(218, 234, 250, 0.14)';
    ctx.lineWidth = 1;
    for (let i = -size; i < size * 2; i += 4) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
    }
    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      ctx.fillStyle = Math.random() > 0.5
        ? 'rgba(62, 92, 128, 0.16)'
        : 'rgba(176, 206, 236, 0.12)';
      ctx.fillRect(x, y, 2, 1);
    }

    const map = new THREE.CanvasTexture(surface);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3, 3);
    return map;
  }

  // --------------------------------------------------------------------------
  // C. PBR Materials (Sculpted Skin, Silky Hair Physical Sheen, Golden Eyes, Outfit)
  // --------------------------------------------------------------------------
  const skinTex = createSculptedSkinTexture();
  const hairTex = createSilkyPinkHairTextures();
  const irisTex = createGoldenAmberIrisTexture();
  const scleraTex = createScleraTexture();
  const fleeceMap = createPinkFleeceTexture();
  const denimMap = createBlueShortsDenimTexture();

  const skinMat = new THREE.MeshPhysicalMaterial({
    map: skinTex,
    color: 0xffffff,
    roughness: 0.50,
    metalness: 0.0,
    sheen: 0.35,
    sheenRoughness: 0.62,
    sheenColor: new THREE.Color(0xffcbb8)
  });

  const bodySkinMat = new THREE.MeshPhysicalMaterial({
    color: 0xffebe0,
    roughness: 0.52,
    metalness: 0.0,
    sheen: 0.32,
    sheenRoughness: 0.64,
    sheenColor: new THREE.Color(0xffcbb8)
  });

  const scleraMat = new THREE.MeshPhysicalMaterial({
    map: scleraTex,
    roughness: 0.14,
    clearcoat: 0.78,
    clearcoatRoughness: 0.08
  });

  const irisMat = new THREE.MeshPhysicalMaterial({
    map: irisTex,
    roughness: 0.07,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04
  });

  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lashMat = new THREE.MeshStandardMaterial({ color: 0x331c14, roughness: 0.40 });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x9e5866, roughness: 0.48 });
  const mouthLineMat = new THREE.MeshStandardMaterial({ color: 0xa45452, roughness: 0.44 });
  const mouthInnerMat = new THREE.MeshStandardMaterial({ color: 0xc24c5d, roughness: 0.55 });
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xfff8f9, roughness: 0.35 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xff8ea4, roughness: 0.46 });

  // Silky Pastel Pink Hair Material (Outer & Mid Layers)
  const hairSilkyMat = new THREE.MeshPhysicalMaterial({
    map: hairTex.map,
    bumpMap: hairTex.bumpMap,
    bumpScale: 0.0055,
    roughnessMap: hairTex.roughnessMap,
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.02,
    sheen: 0.75,
    sheenColor: new THREE.Color(0xffe6ee),
    sheenRoughness: 0.38,
    clearcoat: 0.22,
    clearcoatRoughness: 0.28
  });

  // Soft Highlighted Strand Variant for Wispy Bangs & Top Layers
  const hairHighlightMat = new THREE.MeshPhysicalMaterial({
    map: hairTex.map,
    bumpMap: hairTex.bumpMap,
    bumpScale: 0.0045,
    roughnessMap: hairTex.roughnessMap,
    color: 0xfff2f6,
    roughness: 0.40,
    metalness: 0.02,
    sheen: 0.78,
    sheenColor: new THREE.Color(0xffeef4),
    sheenRoughness: 0.35,
    clearcoat: 0.24,
    clearcoatRoughness: 0.26
  });

  // Inner Shadow Under-Layer Hair Material (#C96A82 darker rose)
  const hairShadowUnderMat = new THREE.MeshPhysicalMaterial({
    map: hairTex.map,
    bumpMap: hairTex.bumpMap,
    bumpScale: 0.005,
    color: 0xc96a82,
    roughness: 0.54,
    metalness: 0.01,
    sheen: 0.45,
    sheenColor: new THREE.Color(0xf4a5b6),
    sheenRoughness: 0.52
  });

  const hoodiePinkMat = new THREE.MeshStandardMaterial({
    map: fleeceMap,
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.02
  });

  const hoodieRibMat = new THREE.MeshStandardMaterial({
    map: fleeceMap,
    color: 0xedd3da,
    roughness: 0.84,
    metalness: 0.02
  });

  const innerTeeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xfafbfc,
    roughness: 0.72,
    metalness: 0.01
  });

  const drawstringPinkMat = new THREE.MeshStandardMaterial({
    color: 0xe396a8,
    roughness: 0.60,
    metalness: 0.04
  });

  const denimShortsMat = new THREE.MeshStandardMaterial({
    map: denimMap,
    color: 0xffffff,
    roughness: 0.80,
    metalness: 0.03
  });

  const denimSeamMat = new THREE.MeshStandardMaterial({
    color: 0x4b6b8f,
    roughness: 0.86
  });

  const rivetMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.32,
    metalness: 0.65
  });

  const shoeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf6f8fb,
    roughness: 0.42,
    metalness: 0.02
  });

  const shoeSoleMat = new THREE.MeshStandardMaterial({
    color: 0xe2e7ee,
    roughness: 0.66
  });

  const shoePinkAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf3b5c5,
    roughness: 0.46
  });

  return {
    skinMat, bodySkinMat, scleraMat, irisMat, catchlightMat,
    lashMat, browMat, mouthLineMat, mouthInnerMat, teethMat, tongueMat,
    hairSilkyMat, hairHighlightMat, hairShadowUnderMat,
    hoodiePinkMat, hoodieRibMat, innerTeeWhiteMat, drawstringPinkMat,
    denimShortsMat, denimSeamMat, rivetMat,
    shoeWhiteMat, shoeSoleMat, shoePinkAccentMat
  };
}
