// ============================================================================
// BAGIAN 3/4 — Kepala, Wajah, Mata, Mulut & Rambut Bob Pink
// Karakter Pink Hoodie 3D — Pulau Tasya
// ============================================================================

export function buildHead(THREE, m, torso) {
  const {
    skinMat, bodySkinMat, scleraMat, irisMat, catchlightMat,
    lashMat, browMat, mouthLineMat, mouthInnerMat, teethMat, tongueMat,
    hairSilkyMat, hairHighlightMat, hairShadowUnderMat
  } = m;

  // --------------------------------------------------------------------------
  // B. Custom Silky Tapered Hair Ribbon Builder (Organic Flat-Oval Sweep, Twist-Free)
  // --------------------------------------------------------------------------
  function createTaperedHairRibbon(
    curvePoints,
    widthProfile,
    thicknessProfile,
    material,
    tubularSegs = 24,
    radialSegs = 12
  ) {
    const curve = new THREE.CatmullRomCurve3(curvePoints);
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    const evalWidth = typeof widthProfile === 'function'
      ? widthProfile
      : (t) => {
          const rootEase = Math.sin(Math.min(1, t * 5.0) * (Math.PI * 0.5));
          const tipTaper = Math.pow(Math.max(0, 1 - t), 0.72);
          return THREE.MathUtils.lerp(widthProfile[1], widthProfile[0], tipTaper) * (0.78 + 0.22 * rootEase);
        };

    const evalThickness = typeof thicknessProfile === 'function'
      ? thicknessProfile
      : (t) => {
          const rootEase = Math.sin(Math.min(1, t * 5.0) * (Math.PI * 0.5));
          const tipTaper = Math.pow(Math.max(0, 1 - t), 0.76);
          return THREE.MathUtils.lerp(thicknessProfile[1], thicknessProfile[0], tipTaper) * (0.78 + 0.22 * rootEase);
        };

    // Parallel-transport frame stabilized by outward radial direction from head center
    // so S-curve bob tips never flip 180 degrees at inflection points
    let prevNormal = null;
    const tangent = new THREE.Vector3();
    const outward = new THREE.Vector3();
    const binormal = new THREE.Vector3();
    const normal = new THREE.Vector3();
    const vertex = new THREE.Vector3();
    const vNorm = new THREE.Vector3();

    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      const pt = curve.getPointAt(t);
      curve.getTangentAt(t, tangent).normalize();

      // Outward radial vector from cranial center (0, 0.02, 0.01)
      outward.set(pt.x, (pt.y - 0.02) * 0.35, pt.z - 0.01);
      if (outward.lengthSq() < 1e-6) outward.set(0, 0, -1);
      outward.normalize();

      // Project outward perpendicular to tangent
      normal.copy(outward).addScaledVector(tangent, -outward.dot(tangent));
      if (normal.lengthSq() < 1e-5) {
        normal.set(0, 0, 1).addScaledVector(tangent, -tangent.z);
      }
      normal.normalize();

      if (prevNormal && normal.dot(prevNormal) < 0) {
        normal.negate();
      }
      prevNormal = normal.clone();

      // Binormal spans the wide flat face of the silky hair ribbon
      binormal.crossVectors(tangent, normal).normalize();

      const halfW = Math.max(0.0005, evalWidth(t) * 0.5);
      const halfT = Math.max(0.0004, evalThickness(t) * 0.5);

      for (let j = 0; j <= radialSegs; j++) {
        const theta = (j / radialSegs) * Math.PI * 2;
        const cos = Math.cos(theta); // across ribbon width (binormal)
        const sin = Math.sin(theta); // across ribbon thickness (normal)

        // Subtle silky camber ridge along outer face (sin > 0) for soft volume
        const camber = sin > 0 ? 1.18 : 0.85;
        const localW = halfW * cos;
        const localT = halfT * sin * camber;

        vertex.copy(pt)
          .addScaledVector(binormal, localW)
          .addScaledVector(normal, localT);

        vNorm.set(0, 0, 0)
          .addScaledVector(binormal, cos / halfW)
          .addScaledVector(normal, (sin * camber) / halfT);
        if (vNorm.lengthSq() < 1e-8) vNorm.copy(normal);
        vNorm.normalize();

        positions.push(vertex.x, vertex.y, vertex.z);
        normals.push(vNorm.x, vNorm.y, vNorm.z);
        uvs.push(j / radialSegs, t);
      }
    }

    for (let i = 0; i < tubularSegs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * (radialSegs + 1) + j;
        const b = (i + 1) * (radialSegs + 1) + j;
        const c = (i + 1) * (radialSegs + 1) + (j + 1);
        const d = i * (radialSegs + 1) + (j + 1);
        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // --------------------------------------------------------------------------
  // G. DEEP 3D SCULPTED ANIME HEAD & FACE (40x40x40 Quad-Sphere, Full Z-Depth)
  // --------------------------------------------------------------------------
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.40, -0.004);
  torso.add(headGroup);

  // Slender teenage neck
  const neckGeo = new THREE.CylinderGeometry(0.041, 0.050, 0.105, 22);
  const neckMesh = new THREE.Mesh(neckGeo, bodySkinMat);
  neckMesh.position.set(0, 0.036, 0.010);
  neckMesh.castShadow = true;
  headGroup.add(neckMesh);

  // Analytical 3D Facial Sculpture Function (shared by vertex builder & surface attachment)
  function evaluateSculptedHeadPoint(dir) {
    // Full 3D cranial proportions: Z-depth (0.123) >= X-width (0.116) for zero flatness
    let x = dir.x * 0.116;
    let y = dir.y * 0.132;
    let z = dir.z * 0.123;

    // 1. Full, soft rounded 3D cheeks (zygomatic & buccal volume flanking nose/mouth)
    const cheekYBand = Math.exp(-Math.pow((y + 0.022) / 0.038, 2));
    x *= 1.0 + cheekYBand * 0.046;

    // 2. Smooth temple-to-jaw transition & softly rounded lower face
    if (y < -0.024) {
      const jawT = THREE.MathUtils.clamp((-0.024 - y) / 0.108, 0, 1);
      const smoothJaw = jawT * jawT * (3 - 2 * jawT);
      x *= 1.0 - smoothJaw * 0.28;
      z *= 1.0 - smoothJaw * 0.16;
    }

    // 3. Authentic 3D Facial Contours on the Front (-Z) Hemisphere
    if (dir.z < 0) {
      const frontWeight = Math.pow(-dir.z, 1.2);

      // A. Rounded forehead curving smoothly into subtle brow ridge (y ~ +0.027)
      const browRidge = Math.exp(-Math.pow((y - 0.027) / 0.014, 2)) *
                        Math.exp(-Math.pow(x / 0.072, 2));
      z -= browRidge * 0.0052;

      // B. Gently recessed orbital eye sockets so 3D glossy eyeballs sit INSIDE the face
      const socketL = Math.exp(-((x + 0.044) * (x + 0.044)) / (2 * 0.020 * 0.020) -
                                ((y - 0.002) * (y - 0.002)) / (2 * 0.018 * 0.018));
      const socketR = Math.exp(-((x - 0.044) * (x - 0.044)) / (2 * 0.020 * 0.020) -
                                ((y - 0.002) * (y - 0.002)) / (2 * 0.018 * 0.018));
      z += (socketL + socketR) * 0.0082;

      // C. Forward 3D cheek puff (anterior malar volume)
      const cheekPuffL = Math.exp(-((x + 0.056) * (x + 0.056)) / (2 * 0.026 * 0.026) -
                                  ((y + 0.026) * (y + 0.026)) / (2 * 0.024 * 0.024));
      const cheekPuffR = Math.exp(-((x - 0.056) * (x - 0.056)) / (2 * 0.026 * 0.026) -
                                  ((y + 0.026) * (y + 0.026)) / (2 * 0.024 * 0.024));
      z -= (cheekPuffL + cheekPuffR) * 0.0072;

      // D. Distinct, cute 3D nose: sloped nasal bridge + forward-projecting tip (-Z)
      const bridgeBand = y <= 0.012 && y >= -0.028
        ? THREE.MathUtils.smoothstep(0.012 - y, 0, 0.036) * Math.exp(-Math.pow((y + 0.024) / 0.022, 2))
        : 0;
      const bridgeWidth = Math.exp(-Math.pow(x / 0.011, 2));
      const noseTip = Math.exp(-(x * x) / (2 * 0.0085 * 0.0085) -
                               ((y + 0.026) * (y + 0.026)) / (2 * 0.0080 * 0.0080));
      z -= (bridgeBand * bridgeWidth * 0.0085 + noseTip * 0.0115);

      // E. Subtle upper-lip & lower-lip curvature + labiomental dip + rounded forward chin
      const upperLip = Math.exp(-(x * x) / (2 * 0.018 * 0.018) -
                                ((y + 0.051) * (y + 0.051)) / (2 * 0.0065 * 0.0065));
      const mouthDip = Math.exp(-(x * x) / (2 * 0.019 * 0.019) -
                                ((y + 0.060) * (y + 0.060)) / (2 * 0.0065 * 0.0065));
      const lowerLip = Math.exp(-(x * x) / (2 * 0.016 * 0.016) -
                                ((y + 0.070) * (y + 0.070)) / (2 * 0.0065 * 0.0065));
      const chinDip = Math.exp(-(x * x) / (2 * 0.022 * 0.022) -
                               ((y + 0.080) * (y + 0.080)) / (2 * 0.0060 * 0.0060));
      const chinProj = Math.exp(-(x * x) / (2 * 0.024 * 0.024) -
                                ((y + 0.098) * (y + 0.098)) / (2 * 0.015 * 0.015));

      z -= (upperLip * 0.0055 - mouthDip * 0.0040 + lowerLip * 0.0052 - chinDip * 0.0028 + chinProj * 0.0088) * frontWeight;
    }

    // 4. Natural nape tuck into neck socket on back-lower cranium (+Z, y < -0.045)
    if (dir.z > 0 && y < -0.045) {
      const napeT = THREE.MathUtils.clamp((-0.045 - y) / 0.087, 0, 1);
      const backMask = Math.pow(dir.z, 1.2);
      z *= 1.0 - napeT * napeT * 0.34 * backMask;
    }

    return new THREE.Vector3(x, y, z);
  }

  // High-Subdivision 40x40x40 Quad-Sphere Head Geometry
  const headGeo = new THREE.BoxGeometry(1, 1, 1, 40, 40, 40);
  const hPos = headGeo.attributes.position;
  const hUv = headGeo.attributes.uv;
  const hv = new THREE.Vector3();

  for (let i = 0; i < hPos.count; i++) {
    hv.fromBufferAttribute(hPos, i).normalize();
    const sculpted = evaluateSculptedHeadPoint(hv);
    hPos.setXYZ(i, sculpted.x, sculpted.y, sculpted.z);

    // Clean spherical UV mapping centered at front face (-Z => u = 0.5, +Y => v = 0)
    const azimuth = Math.atan2(hv.x, -hv.z); // [-PI, PI], 0 at front center -Z
    const u = 0.5 + azimuth / (Math.PI * 2);
    const v = 0.5 - Math.asin(THREE.MathUtils.clamp(hv.y, -1, 1)) / Math.PI;
    hUv.setXY(i, u, v);
  }
  headGeo.computeVertexNormals();

  const headCenterY = 0.174;
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.position.y = headCenterY;
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Delicate Sculpted Ears
  [-1, 1].forEach(side => {
    const earGeo = new THREE.SphereGeometry(0.020, 16, 14);
    earGeo.scale(0.44, 1.14, 0.78);
    const ear = new THREE.Mesh(earGeo, bodySkinMat);
    ear.position.set(side * 0.118, headCenterY - 0.018, 0.012);
    ear.rotation.z = -side * 0.12;
    ear.rotation.y = side * 0.18;
    headGroup.add(ear);
  });

  // --- Multi-Layered 3D Golden-Amber Anime Eyes (#B86214 -> #FAD04C) Inside Recessed Sockets ---
  function buildGoldenAmberAnimeEye(sideSign) {
    const eyePivot = new THREE.Group();
    // Positioned inside the recessed orbital socket behind the brow ridge
    eyePivot.position.set(sideSign * 0.044, headCenterY + 0.002, -0.104);
    eyePivot.rotation.y = sideSign * 0.24;
    eyePivot.rotation.x = 0.02;

    // 1. Curved White Sclera Dome
    const scleraGeo = new THREE.SphereGeometry(0.0255, 32, 24);
    scleraGeo.scale(1.06, 1.08, 0.34);
    const scleraMesh = new THREE.Mesh(scleraGeo, scleraMat);
    eyePivot.add(scleraMesh);

    // 2. Glossy Golden-Amber Iris with Concave Meniscus Depth
    const irisGeo = new THREE.SphereGeometry(0.0192, 32, 24);
    irisGeo.scale(0.93, 1.12, 0.36);
    const irisMesh = new THREE.Mesh(irisGeo, irisMat);
    irisMesh.position.set(-sideSign * 0.001, -0.001, -0.006);
    eyePivot.add(irisMesh);

    // 3. Multi-Layered Crisp White Specular Catchlights
    const bigCatchGeo = new THREE.SphereGeometry(0.0050, 14, 12);
    bigCatchGeo.scale(0.88, 1.14, 0.42);
    const bigCatch = new THREE.Mesh(bigCatchGeo, catchlightMat);
    bigCatch.position.set(0.0065, 0.0082, -0.0132);
    eyePivot.add(bigCatch);

    const smallCatchGeo = new THREE.SphereGeometry(0.0025, 12, 10);
    smallCatchGeo.scale(1.0, 1.0, 0.45);
    const smallCatch = new THREE.Mesh(smallCatchGeo, catchlightMat);
    smallCatch.position.set(-0.0072, -0.0078, -0.0126);
    eyePivot.add(smallCatch);

    const microCatchGeo = new THREE.SphereGeometry(0.0014, 10, 8);
    const microCatch = new THREE.Mesh(microCatchGeo, catchlightMat);
    microCatch.position.set(0.0022, 0.0112, -0.0128);
    eyePivot.add(microCatch);

    // 4. Curved 3D Dark Warm-Brown Upper Eyelash Arch & Thin Lower Lash Line
    const upperLashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-sideSign * 0.0250, 0.004, -0.006),
      new THREE.Vector3(-sideSign * 0.012, 0.0240, -0.0102),
      new THREE.Vector3( sideSign * 0.010, 0.0255, -0.0102),
      new THREE.Vector3( sideSign * 0.0260, 0.0080, -0.006),
      new THREE.Vector3( sideSign * 0.0305, 0.0118, -0.005)
    ]);
    const upperLashGeo = new THREE.TubeGeometry(upperLashCurve, 24, 0.0027, 8, false);
    eyePivot.add(new THREE.Mesh(upperLashGeo, lashMat));

    const lowerLashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-sideSign * 0.013, -0.024, -0.0075),
      new THREE.Vector3(0, -0.0268, -0.0085),
      new THREE.Vector3( sideSign * 0.014, -0.023, -0.0075)
    ]);
    const lowerLashGeo = new THREE.TubeGeometry(lowerLashCurve, 14, 0.0010, 6, false);
    eyePivot.add(new THREE.Mesh(lowerLashGeo, browMat));

    // 5. Animated 3D Upper Eyelid Shell (Blinks smoothly every ~3.5s)
    const lidGroup = new THREE.Group();
    const lidShellGeo = new THREE.SphereGeometry(0.0268, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
    lidShellGeo.scale(1.10, 1.15, 0.42);
    lidGroup.add(new THREE.Mesh(lidShellGeo, bodySkinMat));

    const closedRimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-sideSign * 0.0258, 0.001, -0.009),
      new THREE.Vector3(0, 0.005, -0.0135),
      new THREE.Vector3( sideSign * 0.0258, 0.001, -0.009)
    ]);
    const closedRimGeo = new THREE.TubeGeometry(closedRimCurve, 16, 0.0023, 8, false);
    lidGroup.add(new THREE.Mesh(closedRimGeo, lashMat));

    lidGroup.rotation.x = -1.15;
    lidGroup.visible = false;
    eyePivot.add(lidGroup);

    // 6. Expressive Rose-Brown Eyebrow Cleanly Above Brow Ridge
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-sideSign * 0.017, 0.0355, -0.009),
      new THREE.Vector3(0, 0.0398, -0.010),
      new THREE.Vector3( sideSign * 0.018, 0.0355, -0.009)
    ]);
    const browGeo = new THREE.TubeGeometry(browCurve, 14, 0.0013, 8, false);
    eyePivot.add(new THREE.Mesh(browGeo, browMat));

    headGroup.add(eyePivot);
    return { eyePivot, lidGroup };
  }

  const rightEye = buildGoldenAmberAnimeEye(1);
  const leftEye = buildGoldenAmberAnimeEye(-1);

  // --- Sculpted 3D Open Happy Smile (With Soft Pink Interior, Teeth Ridge & Tongue Depth) ---
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, headCenterY - 0.060, -0.111);
  headGroup.add(mouthGroup);

  // Soft happy smile baseline (visible in gentle Idle)
  const closedSmileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.014, 0.0032, 0.0022),
    new THREE.Vector3(-0.006, -0.0014, -0.0008),
    new THREE.Vector3( 0.000, -0.0022, -0.0014),
    new THREE.Vector3( 0.006, -0.0014, -0.0008),
    new THREE.Vector3( 0.014, 0.0032, 0.0022)
  ]);
  const closedSmileGeo = new THREE.TubeGeometry(closedSmileCurve, 20, 0.0013, 8, false);
  const closedSmileMesh = new THREE.Mesh(closedSmileGeo, mouthLineMat);
  mouthGroup.add(closedSmileMesh);

  // Sculpted 3D Open Happy 'D' Smile (Pink interior cavity + subtle teeth + 3D tongue)
  const openMouthGroup = new THREE.Group();

  const dShape = new THREE.Shape();
  const mw = 0.0145;
  const mh = 0.0125;
  dShape.moveTo(-mw, 0.0020);
  dShape.quadraticCurveTo(0, 0.0034, mw, 0.0020);
  dShape.bezierCurveTo(mw * 0.90, -mh, -mw * 0.90, -mh, -mw, 0.0020);
  dShape.closePath();

  const dCavityGeo = new THREE.ShapeGeometry(dShape, 20);
  dCavityGeo.rotateY(Math.PI);
  const dCavityMesh = new THREE.Mesh(dCavityGeo, mouthInnerMat);
  dCavityMesh.position.z = 0.0004;
  openMouthGroup.add(dCavityMesh);

  // Subtle upper teeth highlight strip
  const teethGeo = new THREE.BoxGeometry(mw * 1.48, 0.0022, 0.0012);
  const teethMesh = new THREE.Mesh(teethGeo, teethMat);
  teethMesh.position.set(0, 0.0008, -0.0002);
  openMouthGroup.add(teethMesh);

  // Cute 3D pink tongue pillow
  const tongueGeo = new THREE.SphereGeometry(0.0072, 14, 12);
  tongueGeo.scale(1.22, 0.68, 0.42);
  const tongueMesh = new THREE.Mesh(tongueGeo, tongueMat);
  tongueMesh.position.set(0, -0.0064, -0.0006);
  openMouthGroup.add(tongueMesh);

  // Sculpted 3D lip rim around the happy open smile
  const dRimCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-mw, 0.0020, -0.0006),
    new THREE.Vector3(0, 0.0032, -0.0012),
    new THREE.Vector3(mw, 0.0020, -0.0006),
    new THREE.Vector3(mw * 0.56, -mh * 0.72, -0.0002),
    new THREE.Vector3(0, -mh * 0.95, 0.0002),
    new THREE.Vector3(-mw * 0.56, -mh * 0.72, -0.0002),
    new THREE.Vector3(-mw, 0.0020, -0.0006)
  ]);
  const dRimGeo = new THREE.TubeGeometry(dRimCurve, 28, 0.00115, 8, true);
  openMouthGroup.add(new THREE.Mesh(dRimGeo, mouthLineMat));

  mouthGroup.add(openMouthGroup);

  // --------------------------------------------------------------------------
  // H. SILKY, VOLUMETRIC, MULTI-LAYERED PINK BOB HAIR (62+ Layered Locks in 3 Tiers)
  // --------------------------------------------------------------------------
  const hairGroup = new THREE.Group();
  hairGroup.position.y = headCenterY;
  headGroup.add(hairGroup);

  // LAYER 1: Inner Shadow Under-Layer (#C96A82) — Zero Bald Gaps at Nape & Behind Ears
  const innerCrownCapGeo = new THREE.SphereGeometry(0.128, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.58);
  innerCrownCapGeo.scale(1.04, 1.12, 1.07);
  const innerCrownCap = new THREE.Mesh(innerCrownCapGeo, hairShadowUnderMat);
  innerCrownCap.position.set(0, 0.010, 0.008);
  innerCrownCap.rotation.x = 0.24;
  hairGroup.add(innerCrownCap);

  // Inner occipital/nape dark-rose shell hugging behind ears & neck
  const innerBackShellGeo = new THREE.SphereGeometry(0.126, 36, 26, -Math.PI * 0.16, Math.PI * 1.32, Math.PI * 0.20, Math.PI * 0.74);
  innerBackShellGeo.scale(1.03, 1.06, 1.06);
  const innerBackShell = new THREE.Mesh(innerBackShellGeo, hairShadowUnderMat);
  innerBackShell.position.set(0, -0.002, 0.012);
  hairGroup.add(innerBackShell);

  // 16 Inner Nape & Behind-Ear Shadow Under-Locks (#C96A82)
  const innerUnderCount = 16;
  for (let i = 0; i < innerUnderCount; i++) {
    const u = (i / (innerUnderCount - 1)) * 2 - 1; // -1 (left ear) to +1 (right ear)
    const absU = Math.abs(u);
    const angle = u * Math.PI * 0.56; // wraps cleanly from behind left ear around nape to behind right ear

    const rootR = 0.116;
    const rootX = Math.sin(angle) * rootR;
    const rootZ = Math.cos(angle) * rootR + 0.006;

    const midR = 0.130;
    const midX = Math.sin(angle) * midR;
    const midZ = Math.cos(angle) * midR + 0.010;

    // Tucks softly inward toward nape at bottom so zero scalp ever shows
    const tipR = 0.114 + absU * 0.018;
    const tipX = Math.sin(angle) * tipR;
    const tipY = -0.158 - (1 - absU) * 0.022;
    const tipZ = Math.cos(angle) * tipR + 0.004;

    const pts = [
      new THREE.Vector3(rootX * 0.92, 0.045, rootZ * 0.92),
      new THREE.Vector3(midX, -0.055, midZ),
      new THREE.Vector3(tipX, tipY, tipZ)
    ];

    hairGroup.add(
      createTaperedHairRibbon(pts, [0.044, 0.006], [0.018, 0.003], hairShadowUnderMat, 18, 10)
    );
  }

  // LAYER 2: Voluminous Fluffy Bob Shell (Crown Whorl + 26 S-Curve Flipped-Out Ribbons)
  const crownWhorlGroup = new THREE.Group();
  crownWhorlGroup.position.set(-0.012, 0.146, -0.006);
  hairGroup.add(crownWhorlGroup);

  for (let w = 0; w < 6; w++) {
    const wa = (w / 6) * Math.PI * 2;
    const whorlPts = [
      new THREE.Vector3(0, 0.004, 0),
      new THREE.Vector3(Math.cos(wa) * 0.024, 0.002, Math.sin(wa) * 0.024),
      new THREE.Vector3(Math.cos(wa + 0.5) * 0.052, -0.012, Math.sin(wa + 0.5) * 0.052)
    ];
    crownWhorlGroup.add(
      createTaperedHairRibbon(whorlPts, [0.016, 0.003], [0.007, 0.002], hairHighlightMat, 12, 8)
    );
  }

  // LAYER 2B: Crown Center Cover — tutup tengah atas (user 2026-11-30).
  // 10 helai mahkota menyebar dari pusar rambut ke segala arah (termasuk
  // depan, sampai dahi atas saja — muka TIDAK ketutup). Lebar/tebal SAMA
  // dengan helai bob luar (ketebalan TIDAK diubah). Ujungnya masuk ke
  // lapisan bob luar, jadi tidak ada celah kulit/cangkang gelap di tengah.
  const crownCoverCount = 10;
  for (let k = 0; k < crownCoverCount; k++) {
    const ka = (k / crownCoverCount) * Math.PI * 2;
    const kSin = Math.sin(ka);
    const kCos = Math.cos(ka);
    const kEndR = (k % 2 === 0) ? 0.125 : 0.112;
    const kEndY = (k % 2 === 0) ? 0.080 : 0.095;
    const kMat = k % 3 === 0 ? hairHighlightMat : hairSilkyMat;
    const crownCoverPts = [
      new THREE.Vector3(-0.012, 0.160, -0.006),
      new THREE.Vector3(-0.012 + kSin * 0.06, 0.145, -0.006 + kCos * 0.06),
      new THREE.Vector3(-0.012 + kSin * 0.10, 0.120, -0.006 + kCos * 0.10),
      new THREE.Vector3(-0.012 + kSin * kEndR, kEndY, -0.006 + kCos * kEndR)
    ];
    hairGroup.add(
      createTaperedHairRibbon(crownCoverPts, [0.044, 0.0022], [0.016, 0.0018], kMat, 18, 10)
    );
  }

  // Spring-driven pivot for the fluffy outer bob shell
  const backHairPivot = new THREE.Group();
  backHairPivot.position.set(0, 0.045, 0.018);
  hairGroup.add(backHairPivot);

  const outerBobStrands = [];
  const outerBobCount = 26;
  for (let i = 0; i < outerBobCount; i++) {
    const u = (i / (outerBobCount - 1)) * 2 - 1; // -1 (left temple) to +1 (right temple)
    const absU = Math.abs(u);
    const angle = u * Math.PI * 0.64; // sweeps from left temple around back to right temple
    const mat = i % 3 === 0 ? hairHighlightMat : hairSilkyMat;

    // Radiates from crown whorl
    const crownX = -0.012 + Math.sin(angle) * 0.032;
    const crownZ = -0.020 + Math.cos(angle) * 0.032;

    // Upper parietal curve over cranium
    const upperR = 0.132;
    const upperX = Math.sin(angle) * upperR;
    const upperZ = Math.cos(angle) * upperR - 0.008;

    // Fluffy mid-temple / ear puff (wide airy volume)
    const puffR = 0.156 + (1 - absU * 0.5) * 0.012;
    const puffX = Math.sin(angle) * puffR;
    const puffY = -0.055 - (1 - absU) * 0.012;
    const puffZ = Math.cos(angle) * puffR - 0.004;

    // Inward cheek/jawline hug
    const hugR = 0.140 + (1 - absU) * 0.010;
    const hugX = Math.sin(angle) * hugR;
    const hugY = -0.132 - (1 - absU) * 0.018;
    const hugZ = Math.cos(angle) * hugR - 0.008;

    // Signature S-curve outward-flipped bob tips!
    const flickR = 0.174 + (1 - absU * 0.4) * 0.014;
    const flickX = Math.sin(angle) * flickR;
    const flickY = -0.168 - (1 - absU) * 0.018;
    const flickZ = Math.cos(angle) * flickR + 0.004;

    const pts = [
      new THREE.Vector3(crownX, 0.102, crownZ),
      new THREE.Vector3(upperX, 0.052, upperZ),
      new THREE.Vector3(puffX, puffY, puffZ),
      new THREE.Vector3(hugX, hugY, hugZ),
      new THREE.Vector3(flickX, flickY, flickZ)
    ];

    const baseW = 0.044 + (1 - absU) * 0.010;
    const mesh = createTaperedHairRibbon(
      pts,
      [baseW, 0.0022],
      [0.016, 0.0018],
      mat,
      24,
      12
    );
    backHairPivot.add(mesh);
    outerBobStrands.push({ mesh, phase: i * 0.44, u });
  }

  // LAYER 3: 18 Wispy Front Bangs, 4 Cheek-Framing Side Locks & 2 Spring Ahoge Wisps
  const bangSpecs = [
    // Inner brow-skimming delicate fringe tier (11 locks)
    { x0: -0.098, x1: -0.108, y1: 0.042, zMid: -0.114, zEnd: -0.100, w: 0.022, mat: hairSilkyMat },
    { x0: -0.082, x1: -0.088, y1: 0.045, zMid: -0.120, zEnd: -0.107, w: 0.024, mat: hairHighlightMat },
    { x0: -0.066, x1: -0.070, y1: 0.043, zMid: -0.125, zEnd: -0.112, w: 0.025, mat: hairSilkyMat },
    { x0: -0.048, x1: -0.052, y1: 0.050, zMid: -0.128, zEnd: -0.116, w: 0.024, mat: hairHighlightMat },
    { x0: -0.032, x1: -0.034, y1: 0.044, zMid: -0.130, zEnd: -0.118, w: 0.026, mat: hairSilkyMat },
    { x0: -0.015, x1: -0.017, y1: 0.043, zMid: -0.131, zEnd: -0.119, w: 0.025, mat: hairHighlightMat },
    { x0:  0.002, x1:  0.000, y1: 0.047, zMid: -0.131, zEnd: -0.119, w: 0.024, mat: hairSilkyMat },
    { x0:  0.018, x1:  0.016, y1: 0.043, zMid: -0.130, zEnd: -0.118, w: 0.026, mat: hairHighlightMat },
    { x0:  0.036, x1:  0.034, y1: 0.050, zMid: -0.128, zEnd: -0.116, w: 0.024, mat: hairSilkyMat },
    { x0:  0.056, x1:  0.058, y1: 0.044, zMid: -0.125, zEnd: -0.113, w: 0.025, mat: hairHighlightMat },
    { x0:  0.078, x1:  0.086, y1: 0.043, zMid: -0.119, zEnd: -0.106, w: 0.023, mat: hairSilkyMat },
    // Outer airy overlapping wispy bangs & fine stray fringe tips (7 locks)
    { x0: -0.074, x1: -0.078, y1: 0.054, zMid: -0.124, zEnd: -0.112, w: 0.014, mat: hairHighlightMat },
    { x0: -0.040, x1: -0.042, y1: 0.055, zMid: -0.132, zEnd: -0.121, w: 0.015, mat: hairSilkyMat },
    { x0: -0.022, x1: -0.024, y1: 0.052, zMid: -0.134, zEnd: -0.123, w: 0.016, mat: hairHighlightMat },
    { x0: -0.006, x1: -0.005, y1: 0.056, zMid: -0.134, zEnd: -0.123, w: 0.012, mat: hairSilkyMat },
    { x0:  0.010, x1:  0.009, y1: 0.052, zMid: -0.134, zEnd: -0.123, w: 0.016, mat: hairHighlightMat },
    { x0:  0.028, x1:  0.026, y1: 0.055, zMid: -0.132, zEnd: -0.121, w: 0.015, mat: hairSilkyMat },
    { x0:  0.066, x1:  0.070, y1: 0.054, zMid: -0.124, zEnd: -0.112, w: 0.014, mat: hairHighlightMat }
  ];

  bangSpecs.forEach(b => {
    const pts = [
      new THREE.Vector3(-0.012 + b.x0 * 0.45, 0.145, -0.012),
      new THREE.Vector3(b.x0 * 0.90, 0.104, b.zMid),
      new THREE.Vector3(b.x1, b.y1, b.zEnd)
    ];
    hairGroup.add(
      createTaperedHairRibbon(pts, [b.w, 0.0010], [0.007, 0.0010], b.mat, 18, 10)
    );
  });

  // 4 Cheek-Framing Side Locks Curving Along Cheeks with Flipped-Out Ends
  [-1, 1].forEach(side => {
    const primarySidePts = [
      new THREE.Vector3(-0.012 + side * 0.042, 0.142, -0.010),
      new THREE.Vector3(side * 0.116, 0.068, -0.050),
      new THREE.Vector3(side * 0.134, -0.022, -0.064),
      new THREE.Vector3(side * 0.116, -0.098, -0.058),
      new THREE.Vector3(side * 0.146, -0.144, -0.048)
    ];
    hairGroup.add(
      createTaperedHairRibbon(primarySidePts, [0.036, 0.0018], [0.014, 0.0016], hairSilkyMat, 24, 12)
    );

    const straySidePts = [
      new THREE.Vector3(side * 0.112, 0.056, -0.034),
      new THREE.Vector3(side * 0.148, -0.038, -0.042),
      new THREE.Vector3(side * 0.176, -0.108, -0.036)
    ];
    hairGroup.add(
      createTaperedHairRibbon(straySidePts, [0.014, 0.0008], [0.006, 0.0008], hairHighlightMat, 18, 8)
    );
  });

  // 2 Thin Expressive Top Hair Wisps (Ahoge) with Spring-Damper Physics
  const ahogePivot = new THREE.Group();
  ahogePivot.position.set(-0.010, 0.146, -0.004);
  hairGroup.add(ahogePivot);

  const mainAhogePts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.010, 0.028, 0.006),
    new THREE.Vector3(0.032, 0.044, 0.016),
    new THREE.Vector3(0.054, 0.036, 0.024)
  ];
  ahogePivot.add(
    createTaperedHairRibbon(mainAhogePts, [0.011, 0.0007], [0.005, 0.0007], hairHighlightMat, 16, 8)
  );

  const subAhogePts = [
    new THREE.Vector3(-0.006, -0.002, 0.004),
    new THREE.Vector3(-0.022, 0.022, 0.012),
    new THREE.Vector3(-0.042, 0.030, 0.020)
  ];
  ahogePivot.add(
    createTaperedHairRibbon(subAhogePts, [0.0085, 0.0006], [0.004, 0.0006], hairSilkyMat, 14, 8)
  );

  return {
    headGroup, rightEye, leftEye,
    closedSmileMesh, openMouthGroup,
    backHairPivot, outerBobStrands, ahogePivot
  };
}
