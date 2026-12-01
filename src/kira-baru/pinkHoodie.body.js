// ============================================================================
// File 2/3 — Tubuh karakter: celana pendek denim, kaki, sneaker, hoodie, lengan, tangan
// Export: buildBody(THREE, materials)
//   -> { root, rig, hips, torso, leftLeg, rightLeg, leftArm, rightArm,
//        rightChestString, leftChestString }
// Standar koordinat: +Y = atas (groundY = 0), -Z = depan karakter
// ============================================================================

export function buildBody(THREE, m) {
  const {
    bodySkinMat, hoodiePinkMat, hoodieRibMat, innerTeeWhiteMat, drawstringPinkMat,
    denimShortsMat, denimSeamMat, rivetMat,
    shoeWhiteMat, shoeSoleMat, shoePinkAccentMat
  } = m;

  // --------------------------------------------------------------------------
  // D. Root Hierarchy & Lower Body (Blue Denim Shorts, Slender Legs, White-Pink Sneakers)
  // --------------------------------------------------------------------------
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  const hips = new THREE.Group();
  hips.position.y = 0.84;
  rig.add(hips);

  // Medium-light blue denim shorts pelvis (#6C8EB2)
  const pelvisGeo = new THREE.CylinderGeometry(0.146, 0.158, 0.145, 28);
  const pelvisMesh = new THREE.Mesh(pelvisGeo, denimShortsMat);
  pelvisMesh.position.y = -0.022;
  pelvisMesh.scale.set(1.06, 1.0, 0.84);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hips.add(pelvisMesh);

  const waistBeltGeo = new THREE.TorusGeometry(0.146, 0.008, 8, 28);
  waistBeltGeo.rotateX(Math.PI / 2);
  waistBeltGeo.scale(1.06, 0.84, 1.0);
  const waistBelt = new THREE.Mesh(waistBeltGeo, denimSeamMat);
  waistBelt.position.y = 0.044;
  hips.add(waistBelt);

  const flySeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.003, 0.003, 0.095, 6),
    denimSeamMat
  );
  flySeam.position.set(0, -0.015, -0.132);
  flySeam.rotation.x = 0.05;
  hips.add(flySeam);

  [-1, 1].forEach(side => {
    const pocketCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.072, 0.036, -0.118),
      new THREE.Vector3(side * 0.106, 0.012, -0.098),
      new THREE.Vector3(side * 0.138, 0.008, -0.056)
    ]);
    const pGeo = new THREE.TubeGeometry(pocketCurve, 12, 0.0028, 6, false);
    hips.add(new THREE.Mesh(pGeo, denimSeamMat));

    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 8), rivetMat);
    rivet.position.set(side * 0.136, 0.010, -0.058);
    hips.add(rivet);
  });

  function buildTeenageLeg(sideSign) {
    const legPivot = new THREE.Group();
    legPivot.position.set(sideSign * 0.082, -0.03, 0);

    const shortLegGeo = new THREE.CylinderGeometry(0.074, 0.077, 0.135, 22);
    const shortLegMesh = new THREE.Mesh(shortLegGeo, denimShortsMat);
    shortLegMesh.position.y = -0.068;
    shortLegMesh.scale.set(1.0, 1.0, 1.04);
    shortLegMesh.castShadow = true;
    shortLegMesh.receiveShadow = true;
    legPivot.add(shortLegMesh);

    const shortHemGeo = new THREE.TorusGeometry(0.076, 0.0075, 10, 22);
    shortHemGeo.rotateX(Math.PI / 2);
    shortHemGeo.scale(1.0, 1.04, 1.0);
    const shortHem = new THREE.Mesh(shortHemGeo, denimSeamMat);
    shortHem.position.y = -0.134;
    legPivot.add(shortHem);

    const thighGeo = new THREE.CylinderGeometry(0.064, 0.050, 0.245, 20);
    const thighMesh = new THREE.Mesh(thighGeo, bodySkinMat);
    thighMesh.position.y = -0.252;
    thighMesh.castShadow = true;
    thighMesh.receiveShadow = true;
    legPivot.add(thighMesh);

    const kneeGeo = new THREE.SphereGeometry(0.050, 16, 14);
    kneeGeo.scale(0.96, 1.05, 1.02);
    const kneeMesh = new THREE.Mesh(kneeGeo, bodySkinMat);
    kneeMesh.position.y = -0.375;
    legPivot.add(kneeMesh);

    const calfGeo = new THREE.CylinderGeometry(0.050, 0.036, 0.355, 20);
    const calfMesh = new THREE.Mesh(calfGeo, bodySkinMat);
    calfMesh.position.y = -0.552;
    calfMesh.castShadow = true;
    calfMesh.receiveShadow = true;
    legPivot.add(calfMesh);

    const sockRimGeo = new THREE.TorusGeometry(0.038, 0.007, 8, 18);
    sockRimGeo.rotateX(Math.PI / 2);
    const sockRim = new THREE.Mesh(sockRimGeo, shoeWhiteMat);
    sockRim.position.y = -0.722;
    legPivot.add(sockRim);

    // White Low-Top Sneaker with Pastel Pink Trim (#F3B5C5)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.735, -0.028);

    const soleGeo = new THREE.BoxGeometry(0.094, 0.020, 0.215);
    const soleMesh = new THREE.Mesh(soleGeo, shoeSoleMat);
    soleMesh.position.set(0, -0.065, -0.012);
    soleMesh.castShadow = true;
    soleMesh.receiveShadow = true;
    shoeGroup.add(soleMesh);

    const pinkSoleTipGeo = new THREE.CylinderGeometry(0.047, 0.047, 0.021, 18);
    const pinkSoleTip = new THREE.Mesh(pinkSoleTipGeo, shoePinkAccentMat);
    pinkSoleTip.position.set(0, -0.0645, -0.105);
    shoeGroup.add(pinkSoleTip);

    const upperGeo = new THREE.CapsuleGeometry(0.045, 0.095, 8, 18);
    upperGeo.rotateX(Math.PI / 2);
    upperGeo.scale(1.02, 0.78, 1.0);
    const upperMesh = new THREE.Mesh(upperGeo, shoeWhiteMat);
    upperMesh.position.set(0, -0.034, -0.022);
    upperMesh.castShadow = true;
    shoeGroup.add(upperMesh);

    const toeGeo = new THREE.SphereGeometry(0.046, 18, 14);
    toeGeo.scale(1.02, 0.72, 1.15);
    const toeMesh = new THREE.Mesh(toeGeo, shoeWhiteMat);
    toeMesh.position.set(0, -0.036, -0.088);
    toeMesh.castShadow = true;
    shoeGroup.add(toeMesh);

    const collarGeo = new THREE.TorusGeometry(0.042, 0.011, 10, 20);
    collarGeo.rotateX(Math.PI / 2 - 0.18);
    const collarMesh = new THREE.Mesh(collarGeo, shoePinkAccentMat);
    collarMesh.position.set(0, -0.008, 0.014);
    shoeGroup.add(collarMesh);

    const tongueGeo = new THREE.BoxGeometry(0.038, 0.032, 0.012);
    const tongueMesh = new THREE.Mesh(tongueGeo, shoePinkAccentMat);
    tongueMesh.position.set(0, -0.004, -0.016);
    tongueMesh.rotation.x = -0.35;
    shoeGroup.add(tongueMesh);

    [-1, 1].forEach(flank => {
      const stripeGeo = new THREE.BoxGeometry(0.004, 0.013, 0.056);
      const stripe = new THREE.Mesh(stripeGeo, shoePinkAccentMat);
      stripe.position.set(flank * 0.046, -0.035, -0.025);
      stripe.rotation.x = 0.14;
      shoeGroup.add(stripe);
    });

    for (let l = 0; l < 3; l++) {
      const zPos = -0.022 - l * 0.018;
      const yPos = -0.014 - l * 0.004;
      const lace1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.046, 6), shoeWhiteMat);
      lace1.position.set(0, yPos, zPos);
      lace1.rotation.z = Math.PI / 2;
      lace1.rotation.y = 0.35;
      shoeGroup.add(lace1);

      const lace2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.046, 6), shoeWhiteMat);
      lace2.position.set(0, yPos + 0.001, zPos);
      lace2.rotation.z = Math.PI / 2;
      lace2.rotation.y = -0.35;
      shoeGroup.add(lace2);
    }

    legPivot.add(shoeGroup);
    return legPivot;
  }

  const leftLeg = buildTeenageLeg(-1);
  const rightLeg = buildTeenageLeg(1);
  hips.add(leftLeg, rightLeg);

  // --------------------------------------------------------------------------
  // E. Pastel Pink Pullover Hoodie (#F6C4CF), White Inner Tee, Drawstrings & Pocket
  // --------------------------------------------------------------------------
  const torso = new THREE.Group();
  torso.position.y = 0.01;
  hips.add(torso);

  const torsoGeo = new THREE.CylinderGeometry(0.146, 0.168, 0.40, 32, 14);
  const tPos = torsoGeo.attributes.position;
  const tv = new THREE.Vector3();
  for (let i = 0; i < tPos.count; i++) {
    tv.fromBufferAttribute(tPos, i);
    const ny = (tv.y + 0.20) / 0.40;
    const waistCurve = -Math.exp(-Math.pow((ny - 0.36) / 0.22, 2)) * 0.055;
    const chestCurve = Math.exp(-Math.pow((ny - 0.68) / 0.20, 2)) * 0.068;
    tv.x *= 1.08 + waistCurve;
    tv.z *= 0.80 + waistCurve * 0.5;
    if (tv.z < 0) {
      tv.z -= chestCurve * 0.26 * Math.cos((tv.x / 0.16) * Math.PI * 0.5);
    }
    tPos.setXYZ(i, tv.x, tv.y, tv.z);
  }
  torsoGeo.computeVertexNormals();

  const torsoMesh = new THREE.Mesh(torsoGeo, hoodiePinkMat);
  torsoMesh.position.y = 0.20;
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torso.add(torsoMesh);

  const waistHemGeo = new THREE.CylinderGeometry(0.164, 0.162, 0.044, 32);
  const waistHem = new THREE.Mesh(waistHemGeo, hoodieRibMat);
  waistHem.position.y = 0.012;
  waistHem.scale.set(1.06, 1.0, 0.82);
  waistHem.castShadow = true;
  torso.add(waistHem);

  function buildKangarooPocket() {
    const pocketGroup = new THREE.Group();
    pocketGroup.position.set(0, 0.095, -0.130);
    pocketGroup.rotation.x = -0.03;

    const wBot = 0.215;
    const wTop = 0.135;
    const h = 0.125;
    const kShape = new THREE.Shape();
    kShape.moveTo(-wTop * 0.5, h * 0.5);
    kShape.lineTo(wTop * 0.5, h * 0.5);
    kShape.lineTo(wBot * 0.5, -h * 0.5);
    kShape.lineTo(-wBot * 0.5, -h * 0.5);
    kShape.closePath();

    const kGeo = new THREE.ExtrudeGeometry(kShape, {
      depth: 0.016,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.004,
      bevelThickness: 0.004
    });
    kGeo.rotateY(Math.PI);
    const kMesh = new THREE.Mesh(kGeo, hoodiePinkMat);
    kMesh.castShadow = true;
    pocketGroup.add(kMesh);

    [-1, 1].forEach(side => {
      const seamCurve = new THREE.LineCurve3(
        new THREE.Vector3(side * wTop * 0.5, h * 0.5, -0.018),
        new THREE.Vector3(side * wBot * 0.5, -h * 0.5, -0.018)
      );
      const seamGeo = new THREE.TubeGeometry(seamCurve, 4, 0.0032, 6, false);
      pocketGroup.add(new THREE.Mesh(seamGeo, hoodieRibMat));
    });

    return pocketGroup;
  }
  torso.add(buildKangarooPocket());

  const innerTeeGeo = new THREE.CylinderGeometry(0.088, 0.112, 0.065, 24);
  const innerTee = new THREE.Mesh(innerTeeGeo, innerTeeWhiteMat);
  innerTee.position.set(0, 0.382, -0.028);
  innerTee.scale.set(1.04, 1.0, 0.90);
  torso.add(innerTee);

  const innerTeeRimGeo = new THREE.TorusGeometry(0.076, 0.008, 10, 24);
  innerTeeRimGeo.rotateX(Math.PI / 2 - 0.15);
  const innerTeeRim = new THREE.Mesh(innerTeeRimGeo, innerTeeWhiteMat);
  innerTeeRim.position.set(0, 0.412, -0.024);
  torso.add(innerTeeRim);

  const collarGeo = new THREE.TorusGeometry(0.116, 0.034, 16, 32);
  collarGeo.rotateX(Math.PI / 2 - 0.25);
  const collarMesh = new THREE.Mesh(collarGeo, hoodiePinkMat);
  collarMesh.position.set(0, 0.395, -0.006);
  collarMesh.castShadow = true;
  torso.add(collarMesh);

  const innerCollarGeo = new THREE.TorusGeometry(0.092, 0.020, 12, 28);
  innerCollarGeo.rotateX(Math.PI / 2 - 0.22);
  const innerCollar = new THREE.Mesh(innerCollarGeo, hoodieRibMat);
  innerCollar.position.set(0, 0.404, -0.008);
  torso.add(innerCollar);

  const backHoodGeo = new THREE.SphereGeometry(0.162, 24, 18);
  backHoodGeo.scale(1.18, 0.62, 0.72);
  const backHood = new THREE.Mesh(backHoodGeo, hoodieRibMat);
  backHood.position.set(0, 0.365, 0.105);
  backHood.rotation.x = -0.32;
  backHood.castShadow = true;
  torso.add(backHood);

  function buildDrawstring(xOffset, length) {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.375, -0.125);

    const cordGeo = new THREE.CylinderGeometry(0.0072, 0.0072, length, 10);
    const cord = new THREE.Mesh(cordGeo, drawstringPinkMat);
    cord.position.y = -length * 0.5;
    cord.castShadow = true;
    pivot.add(cord);

    const agletGeo = new THREE.CapsuleGeometry(0.0092, 0.015, 6, 10);
    const aglet = new THREE.Mesh(agletGeo, hoodieRibMat);
    aglet.position.y = -length - 0.008;
    pivot.add(aglet);

    return pivot;
  }
  const rightChestString = buildDrawstring(0.044, 0.155);
  const leftChestString = buildDrawstring(-0.044, 0.160);
  torso.add(rightChestString, leftChestString);

  // --------------------------------------------------------------------------
  // F. Articulated 5-Finger Hands & Pastel Pink Hoodie Sleeves
  // --------------------------------------------------------------------------
  function buildArticulatedHand(sideSign) {
    const handPivot = new THREE.Group();

    const palmGeo = new THREE.BoxGeometry(0.044, 0.054, 0.020, 4, 4, 3);
    const pPos = palmGeo.attributes.position;
    const pv = new THREE.Vector3();
    for (let i = 0; i < pPos.count; i++) {
      pv.fromBufferAttribute(pPos, i);
      const tKnuckle = 0.5 - pv.y / 0.054;
      const widthScale = 0.76 + tKnuckle * 0.34;
      const thickScale = 1.0 - Math.abs(pv.x / 0.022) * 0.24;
      pv.x *= widthScale;
      pv.z *= thickScale;
      pv.x -= sideSign * Math.pow(pv.z / 0.011, 2) * 0.0025;
      pPos.setXYZ(i, pv.x, pv.y, pv.z);
    }
    palmGeo.computeVertexNormals();

    const palmMesh = new THREE.Mesh(palmGeo, bodySkinMat);
    palmMesh.position.y = -0.026;
    palmMesh.castShadow = true;
    handPivot.add(palmMesh);

    const thenarGeo = new THREE.SphereGeometry(0.013, 12, 10);
    thenarGeo.scale(0.95, 1.35, 0.85);
    const thenarMesh = new THREE.Mesh(thenarGeo, bodySkinMat);
    thenarMesh.position.set(-sideSign * 0.013, -0.029, -0.006);
    handPivot.add(thenarMesh);

    function createTwoSegmentFinger(radius, len1, len2) {
      const baseJoint = new THREE.Group();

      const seg1Geo = new THREE.CapsuleGeometry(radius, len1, 6, 10);
      const seg1 = new THREE.Mesh(seg1Geo, bodySkinMat);
      seg1.position.y = -len1 * 0.5;
      seg1.castShadow = true;
      baseJoint.add(seg1);

      const midJoint = new THREE.Group();
      midJoint.position.y = -len1;
      baseJoint.add(midJoint);

      const seg2Geo = new THREE.CapsuleGeometry(radius * 0.86, len2, 6, 10);
      const seg2 = new THREE.Mesh(seg2Geo, bodySkinMat);
      seg2.position.y = -len2 * 0.5;
      seg2.castShadow = true;
      midJoint.add(seg2);

      return { baseJoint, midJoint };
    }

    const thumb = createTwoSegmentFinger(0.0068, 0.018, 0.015);
    thumb.baseJoint.position.set(-sideSign * 0.022, -0.028, -0.007);
    thumb.baseJoint.rotation.z = -sideSign * 0.60;
    thumb.baseJoint.rotation.x = 0.34;
    thumb.midJoint.rotation.z = sideSign * 0.28;
    handPivot.add(thumb.baseJoint);

    const fingerSpecs = [
      { xOff: -sideSign * 0.0175, r: 0.0060, l1: 0.020, l2: 0.016, splay: -sideSign * 0.05 },
      { xOff: -sideSign * 0.0058, r: 0.0064, l1: 0.023, l2: 0.018, splay: -sideSign * 0.01 },
      { xOff:  sideSign * 0.0062, r: 0.0058, l1: 0.020, l2: 0.016, splay:  sideSign * 0.03 },
      { xOff:  sideSign * 0.0175, r: 0.0050, l1: 0.015, l2: 0.013, splay:  sideSign * 0.07 }
    ];

    const fingers = fingerSpecs.map(spec => {
      const f = createTwoSegmentFinger(spec.r, spec.l1, spec.l2);
      f.baseJoint.position.set(spec.xOff, -0.051, 0);
      f.baseJoint.rotation.z = spec.splay;
      f.baseSplay = spec.splay;
      handPivot.add(f.baseJoint);
      return f;
    });

    function setHandPose(curlAmount, spreadAmount) {
      const baseCurl = -sideSign * curlAmount * 0.66;
      const midCurl = -sideSign * curlAmount * 0.80;

      fingers.forEach((f, idx) => {
        const stagger = 1 + idx * 0.08;
        f.baseJoint.rotation.z = f.baseSplay * (1 + spreadAmount * 2.2) + baseCurl * stagger;
        f.midJoint.rotation.z = midCurl * stagger;
      });

      thumb.baseJoint.rotation.z = -sideSign * (0.60 + spreadAmount * 0.24 - curlAmount * 0.20);
      thumb.midJoint.rotation.z = sideSign * (0.28 + curlAmount * 0.34);
    }

    setHandPose(0.32, 0.0);
    return { handPivot, setHandPose };
  }

  function buildHoodieArm(sideSign) {
    const armPivot = new THREE.Group();
    armPivot.position.set(sideSign * 0.176, 0.355, 0);

    const shoulderGeo = new THREE.SphereGeometry(0.062, 18, 16);
    const shoulderMesh = new THREE.Mesh(shoulderGeo, hoodiePinkMat);
    shoulderMesh.castShadow = true;
    armPivot.add(shoulderMesh);

    const sleeveGeo = new THREE.CylinderGeometry(0.052, 0.060, 0.37, 18);
    const sleeveMesh = new THREE.Mesh(sleeveGeo, hoodiePinkMat);
    sleeveMesh.position.y = -0.185;
    sleeveMesh.castShadow = true;
    armPivot.add(sleeveMesh);

    const cuffGeo = new THREE.CylinderGeometry(0.048, 0.044, 0.044, 18);
    const cuffMesh = new THREE.Mesh(cuffGeo, hoodieRibMat);
    cuffMesh.position.y = -0.382;
    cuffMesh.castShadow = true;
    armPivot.add(cuffMesh);

    const hand = buildArticulatedHand(sideSign);
    hand.handPivot.position.y = -0.402;
    armPivot.add(hand.handPivot);

    return { armPivot, hand };
  }

  const rightArm = buildHoodieArm(1);
  const leftArm = buildHoodieArm(-1);
  torso.add(rightArm.armPivot, leftArm.armPivot);

  return {
    root, rig, hips, torso,
    leftLeg, rightLeg, leftArm, rightArm,
    rightChestString, leftChestString
  };
}
