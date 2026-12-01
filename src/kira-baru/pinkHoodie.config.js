// ============================================================================
// PULAU TASYA — LIVE ES MODULE CHARACTER DEFINITION (pink_hoodie)
// Edit parameter atau fungsi di bawah ini, lalu tekan "Apply Changes".
// ============================================================================

// [SECTION: CHARACTER_CONFIG]
export const CHARACTER_CONFIG = {
  "id": "pink_hoodie",
  "name": "3. Sakura Hoodie Pink",
  "role": "Campfire Companion — Layered Pink Bob & Golden Eyes",
  "proportions": {
    "scaleRatio": 1,
    "headScale": 1,
    "torsoHeight": 0.4,
    "legLength": 0.735
  },
  "expression": "Smiling",
  "face": {
    "eyeSize": 1.04,
    "eyeWidth": 1.04,
    "eyeHeight": 1.05,
    "eyeSpacing": 1.02,
    "eyeAngle": -0.02,
    "upperEyelid": 0.03,
    "lowerEyelid": 0.05,
    "irisSize": 1.03,
    "pupilSize": 0.98,
    "highlight": 1.15,
    "eyeDepth": 0,
    "faceWidth": 1.02,
    "faceHeight": 0.99,
    "jawWidth": 0.98,
    "chinShape": -0.04,
    "cheekVolume": 1.06,
    "foreheadProportion": 1.01,
    "noseSize": 0.94,
    "noseBridge": 0.96,
    "noseProjection": 0.98,
    "nosePosition": 0,
    "mouthWidth": 1.02,
    "mouthHeight": 0.3,
    "lipShape": 0.48,
    "mouthPosition": 0,
    "browAngle": 0.06,
    "browHeight": 0.002,
    "cheekBlush": 1.08
  },
  "palette": {
    "skinBase": "#FFEBE0",
    "hairMain": "#F4A6B6",
    "hairHighlight": "#FFD4DF",
    "hairShadow": "#C96A82",
    "hairRibbonAccent": "#F4A6B6",
    "irisTop": "#6E3508",
    "irisMid": "#B86214",
    "irisBottom": "#FAD04C",
    "topMain": "#F6C4CF",
    "topTrim": "#E5A8B7",
    "topAccent": "#E396A8",
    "bottomMain": "#6C8EB2",
    "bottomTrim": "#4B6B8F",
    "sockColor": "#FFFFFF",
    "shoeMain": "#F6F8FB",
    "shoeAccent": "#F3B5C5"
  },
  "style": {
    "hairStyle": "layered_sakura_bob",
    "outfitStyle": "hoodie_denim_shorts"
  }
};

// [SECTION: HeadSculptor]
export function sculptHeadVertices(baseDirs, outPositions, face) {
  const fWidth = face.faceWidth ?? 1.0;
  const fHeight = face.faceHeight ?? 1.0;
  const jWidth = face.jawWidth ?? 0.98;
  const chinVal = face.chinShape ?? 0.0;
  const cheekVol = face.cheekVolume ?? 1.0;
  const foreheadVal = face.foreheadProportion ?? 1.0;

  const count = baseDirs.length / 3;
  for (let i = 0; i < count; i++) {
    const idx = i * 3;
    const dx = baseDirs[idx];
    const dy = baseDirs[idx + 1];
    const dz = baseDirs[idx + 2];

    let x = dx * 0.116 * fWidth;
    let y = dy * 0.132 * fHeight;
    let z = dz * 0.123;

    if (dy > 0.15) {
      const fhT = Math.min(1, (dy - 0.15) / 0.85);
      y *= 1.0 + (foreheadVal - 1.0) * 0.24 * fhT;
      x *= 1.0 + (foreheadVal - 1.0) * 0.08 * fhT;
    }

    const cheekBand = Math.exp(-Math.pow((dy + 0.16) / 0.28, 2));
    x *= 1.0 + cheekBand * (0.048 * cheekVol);

    if (dy < -0.16) {
      const jawT = Math.min(1, Math.max(0, (-0.16 - dy) / 0.84));
      const smoothJaw = jawT * jawT * (3 - 2 * jawT);
      const taperFactor = (0.28 + chinVal * 0.14) / Math.max(0.65, jWidth);
      x *= 1.0 - smoothJaw * Math.min(0.46, Math.max(0.10, taperFactor));
      z *= 1.0 - smoothJaw * 0.15;
      y -= smoothJaw * chinVal * 0.015;
    }

    if (dz < 0) {
      const frontWeight = Math.pow(-dz, 1.2);
      const browRidge = Math.exp(-Math.pow((dy - 0.20) / 0.11, 2)) * Math.exp(-Math.pow(dx / 0.62, 2));
      z -= browRidge * 0.0052;

      const socketL = Math.exp(-Math.pow((dx + 0.38) / 0.17, 2) - Math.pow((dy - 0.01) / 0.14, 2));
      const socketR = Math.exp(-Math.pow((dx - 0.38) / 0.17, 2) - Math.pow((dy - 0.01) / 0.14, 2));
      z += (socketL + socketR) * 0.0085;

      const cheekPuffL = Math.exp(-Math.pow((dx + 0.48) / 0.22, 2) - Math.pow((dy + 0.20) / 0.18, 2));
      const cheekPuffR = Math.exp(-Math.pow((dx - 0.48) / 0.22, 2) - Math.pow((dy + 0.20) / 0.18, 2));
      z -= (cheekPuffL + cheekPuffR) * (0.0072 * cheekVol);

      const upperLip = Math.exp(-Math.pow(dx / 0.16, 2) - Math.pow((dy + 0.39) / 0.05, 2));
      const mouthDip = Math.exp(-Math.pow(dx / 0.17, 2) - Math.pow((dy + 0.46) / 0.05, 2));
      const lowerLip = Math.exp(-Math.pow(dx / 0.14, 2) - Math.pow((dy + 0.54) / 0.05, 2));
      const chinProj = Math.exp(-Math.pow(dx / 0.20, 2) - Math.pow((dy + 0.74) / 0.12, 2));
      z -= (upperLip * 0.0052 - mouthDip * 0.0038 + lowerLip * 0.0050 + chinProj * (0.0085 + chinVal * 0.004)) * frontWeight;
    }

    if (dz > 0 && dy < -0.34) {
      const napeT = Math.min(1, (-0.34 - dy) / 0.66);
      z *= 1.0 - napeT * napeT * 0.34 * Math.pow(dz, 1.2);
    }

    outPositions[idx] = x;
    outPositions[idx + 1] = y;
    outPositions[idx + 2] = z;
  }
}

// [SECTION: EyeRig]
export function getEyeTransformSummary(face) {
  return {
    spacing: face.eyeSpacing,
    scale: [face.eyeSize * face.eyeWidth, face.eyeSize * face.eyeHeight],
    tiltRad: face.eyeAngle,
    irisScale: face.irisSize,
    pupilScale: face.pupilSize
  };
}

// [SECTION: NoseAndMouth]
export function getNoseAndMouthSummary(face) {
  return {
    noseScale: [face.noseSize, face.noseSize * face.noseBridge, face.noseSize * face.noseProjection],
    mouthWidth: face.mouthWidth,
    mouthOpen: face.mouthHeight,
    lipCurve: face.lipShape
  };
}

// [SECTION: ExpressionSolver]
export function resolveExpression(config = CHARACTER_CONFIG) {
  return {
    expression: config.expression,
    browAngle: config.face.browAngle,
    browHeight: config.face.browHeight,
    cheekBlush: config.face.cheekBlush
  };
}

// [SECTION: HairAndOutfit]
export const HAIR_AND_OUTFIT_META = {
  hairStyle: CHARACTER_CONFIG.style.hairStyle,
  outfitStyle: CHARACTER_CONFIG.style.outfitStyle,
  palette: CHARACTER_CONFIG.palette
};
