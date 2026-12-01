// ============================================================================
// BAGIAN 4/4 — Animasi & Fungsi Utama (entry point)
// Karakter Pink Hoodie 3D — Pulau Tasya (Three.js r160+ Standalone Model)
// Standar Koordinat: +Y = Atas (groundY = 0), -Z = Depan Karakter
// Cara pakai di Pulau Tasya:
//   import * as THREE from 'three';
//   import { createPinkHoodieCharacter } from './pink-hoodie/bagian4-animasi-utama.js';
//   const karakter = createPinkHoodieCharacter(THREE);
//   scene.add(karakter);
//   // Di dalam animation loop (dt dalam detik, otomatis di-clamp <= 0.05):
//   karakter.userData.update(dt, { mode: 'walk', speed: 1.0 });
// ============================================================================
import { createMaterials } from './bagian1-tekstur-material.js';
import { buildBody } from './bagian2-badan.js';
import { buildHead } from './bagian3-kepala-rambut.js';

export function createPinkHoodieCharacter(THREE) {
  const m = createMaterials(THREE);
  const {
    root, rig, torso,
    leftLeg, rightLeg, leftArm, rightArm,
    rightChestString, leftChestString
  } = buildBody(THREE, m);
  const {
    headGroup, rightEye, leftEye,
    closedSmileMesh, openMouthGroup,
    backHairPivot, outerBobStrands, ahogePivot
  } = buildHead(THREE, m, torso);

  // --------------------------------------------------------------------------
  // I. Fluid, Non-Stiff Animation Controller (Clamped dt <= 0.05s)
  // --------------------------------------------------------------------------
  let blinkTimer = 3.5;
  let blinkProgress = 0;
  let isBlinking = false;
  let mouthOpenCurrent = 0.28;

  const bobHairSpring = { angX: 0, angZ: 0, velX: 0, velZ: 0 };
  const ahogeSpring = { angX: 0, angZ: 0, velX: 0, velZ: 0 };

  function applyBlinkAmount(amt) {
    const clamped = THREE.MathUtils.clamp(amt, 0, 1);
    [rightEye, leftEye].forEach(eye => {
      eye.lidGroup.visible = clamped > 0.03;
      eye.lidGroup.rotation.x = THREE.MathUtils.lerp(-1.15, 0.06, clamped);
    });
  }

  function applyMouthOpen(amt) {
    const clamped = THREE.MathUtils.clamp(amt, 0, 1);
    closedSmileMesh.visible = clamped < 0.22;
    openMouthGroup.visible = clamped >= 0.14;
    const s = Math.max(0.01, clamped);
    openMouthGroup.scale.set(0.65 + s * 0.35, 0.35 + s * 0.65, 1);
  }

  function update(dt, state = {}) {
    const safeDt = Math.min(dt, 0.05);
    const mode = state.mode || 'idle';
    const speed = state.speed || 0;
    const elapsed = state.elapsed !== undefined ? state.elapsed : performance.now() * 0.001;

    // 1. Natural 3D Upper Eyelid Blinking Every ~3.5 Seconds
    blinkTimer -= safeDt;
    if (blinkTimer <= 0 && !isBlinking) {
      isBlinking = true;
      blinkTimer = 3.3 + Math.random() * 0.45;
    }
    if (isBlinking) {
      blinkProgress += safeDt * 11.5;
      if (blinkProgress >= 2.0) {
        blinkProgress = 0;
        isBlinking = false;
      }
      const wave = blinkProgress <= 1.0 ? blinkProgress : 2.0 - blinkProgress;
      applyBlinkAmount(wave);
    } else {
      applyBlinkAmount(0);
    }

    // 2. Smooth Pose Targets (-Z is Character Forward)
    let targetRigY = 0;
    let targetRigScaleY = 1.0;
    let targetTorsoX = 0;
    let targetTorsoZ = 0;
    let targetHeadX = 0;
    let targetHeadY = 0;
    let targetHeadZ = 0;
    let targetLeftLegX = 0;
    let targetRightLegX = 0;
    let targetLeftArmX = 0;
    let targetRightArmX = 0;
    let targetLeftArmZ = -0.10;
    let targetRightArmZ = 0.10;
    let targetLeftArmY = 0;
    let targetRightArmY = 0;
    let targetMouthOpen = 0.30; // Soft happy parted smile in idle/walk
    let targetHandCurl = 0.32;
    let targetHandSpread = 0.0;

    if (mode === 'idle') {
      const breath = Math.sin(elapsed * 2.2);
      const sway = Math.sin(elapsed * 1.1);
      targetRigY = breath * 0.010;
      targetTorsoX = -0.015 + breath * 0.010;
      targetTorsoZ = sway * 0.014;
      targetHeadX = 0.015 + Math.sin(elapsed * 1.4) * 0.016;
      targetHeadY = Math.sin(elapsed * 0.85) * 0.055;
      targetHeadZ = -sway * 0.018;
      targetLeftArmZ = -0.10 - breath * 0.015;
      targetRightArmZ = 0.10 + breath * 0.015;
      targetHandCurl = 0.32 + breath * 0.04;
    } else if (mode === 'walk') {
      const freq = 7.4;
      const stride = Math.sin(elapsed * freq);
      targetRigY = Math.abs(Math.cos(elapsed * freq)) * 0.028;
      targetTorsoX = -0.05;
      targetTorsoZ = stride * 0.032;
      targetHeadX = 0.025;
      targetHeadZ = -stride * 0.02;
      targetLeftLegX = -stride * 0.50;
      targetRightLegX = stride * 0.50;
      targetLeftArmX = stride * 0.40;
      targetRightArmX = -stride * 0.40;
      targetLeftArmZ = -0.11;
      targetRightArmZ = 0.11;
      targetHandCurl = 0.36;
      targetMouthOpen = 0.38;
    } else if (mode === 'run') {
      const freq = 11.8;
      const stride = Math.sin(elapsed * freq);
      targetRigY = Math.abs(Math.cos(elapsed * freq)) * 0.064;
      targetTorsoX = -0.14;
      targetTorsoZ = stride * 0.050;
      targetHeadX = 0.07;
      targetHeadZ = -stride * 0.03;
      targetLeftLegX = -stride * 0.86;
      targetRightLegX = stride * 0.86;
      targetLeftArmX = stride * 0.80;
      targetRightArmX = -stride * 0.80;
      targetLeftArmZ = -0.16;
      targetRightArmZ = 0.16;
      targetHandCurl = 0.62;
      targetMouthOpen = 0.62;
    } else if (mode === 'jump') {
      const phase = (elapsed * 2.0) % 1;
      const arc = Math.sin(phase * Math.PI);
      const isAnticipation = phase < 0.14;
      const isLanding = phase > 0.86;
      if (isAnticipation || isLanding) {
        targetRigY = -0.045;
        targetRigScaleY = 0.94;
        targetTorsoX = -0.11;
        targetLeftLegX = -0.24;
        targetRightLegX = -0.24;
        targetLeftArmX = 0.25;
        targetRightArmX = 0.25;
        targetMouthOpen = 0.18;
      } else {
        targetRigY = arc * 0.46;
        targetRigScaleY = 1.02;
        targetTorsoX = 0.04;
        targetLeftLegX = -arc * 0.34;
        targetRightLegX = arc * 0.24;
        targetLeftArmZ = -0.18 - arc * 1.08;
        targetRightArmZ = 0.18 + arc * 1.08;
        targetLeftArmX = arc * 0.20;
        targetRightArmX = arc * 0.20;
        targetMouthOpen = arc > 0.22 ? 0.95 : 0.35;
        targetHandCurl = 0.08;
        targetHandSpread = arc * 0.85;
      }
    } else if (mode === 'wave') {
      const breath = Math.sin(elapsed * 2.4);
      targetRigY = breath * 0.012;
      targetTorsoZ = 0.035;
      targetHeadY = -0.06;
      targetHeadZ = -0.04;
      targetHeadX = 0.02 + Math.sin(elapsed * 4.0) * 0.022;
      targetRightArmZ = 2.42 + Math.sin(elapsed * 8.2) * 0.24;
      targetRightArmX = 0.16;
      targetRightArmY = -0.22;
      targetLeftArmZ = -0.10;
      targetMouthOpen = 1.0;
      targetHandCurl = 0.04;
      targetHandSpread = 0.95;
    }

    const lerpRate = Math.min(1, safeDt * 12);
    rig.position.y = THREE.MathUtils.lerp(rig.position.y, targetRigY, lerpRate);
    rig.scale.y = THREE.MathUtils.lerp(rig.scale.y, targetRigScaleY, lerpRate);

    torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, targetTorsoX, lerpRate);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, targetTorsoZ, lerpRate);
    headGroup.rotation.x = THREE.MathUtils.lerp(headGroup.rotation.x, targetHeadX, lerpRate);
    headGroup.rotation.y = THREE.MathUtils.lerp(headGroup.rotation.y, targetHeadY, lerpRate);
    headGroup.rotation.z = THREE.MathUtils.lerp(headGroup.rotation.z, targetHeadZ, lerpRate);

    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, targetLeftLegX, lerpRate);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, targetRightLegX, lerpRate);

    leftArm.armPivot.rotation.x = THREE.MathUtils.lerp(leftArm.armPivot.rotation.x, targetLeftArmX, lerpRate);
    rightArm.armPivot.rotation.x = THREE.MathUtils.lerp(rightArm.armPivot.rotation.x, targetRightArmX, lerpRate);
    leftArm.armPivot.rotation.z = THREE.MathUtils.lerp(leftArm.armPivot.rotation.z, targetLeftArmZ, lerpRate);
    rightArm.armPivot.rotation.z = THREE.MathUtils.lerp(rightArm.armPivot.rotation.z, targetRightArmZ, lerpRate);
    leftArm.armPivot.rotation.y = THREE.MathUtils.lerp(leftArm.armPivot.rotation.y, targetLeftArmY, lerpRate);
    rightArm.armPivot.rotation.y = THREE.MathUtils.lerp(rightArm.armPivot.rotation.y, targetRightArmY, lerpRate);

    rightArm.hand.setHandPose(targetHandCurl, targetHandSpread);
    leftArm.hand.setHandPose(mode === 'wave' ? 0.28 : targetHandCurl, mode === 'wave' ? 0.05 : targetHandSpread);

    mouthOpenCurrent = THREE.MathUtils.lerp(mouthOpenCurrent, targetMouthOpen, lerpRate);
    applyMouthOpen(mouthOpenCurrent);

    rightChestString.rotation.x = -torso.rotation.x * 0.8 + Math.sin(elapsed * 4.5) * 0.025;
    leftChestString.rotation.x = -torso.rotation.x * 0.8 + Math.cos(elapsed * 4.2) * 0.025;

    // 3. Damped Spring Physics for Layered Short Bob Hair & Expressive Top Ahoge Wisps
    const verticalImpulse = (targetRigY - rig.position.y) * 24.0;
    const backwardLift = (mode === 'run' ? 0.22 : mode === 'walk' ? 0.10 : 0.012) + speed * 0.05;
    const targetBobX = backwardLift + verticalImpulse * 0.16 + Math.sin(elapsed * 2.2) * 0.018;
    const targetBobZ = torso.rotation.z * 1.35 + Math.cos(elapsed * 1.9) * 0.020;

    const stiffness = 62.0;
    const damping = 7.4;

    bobHairSpring.velX = (bobHairSpring.velX + (targetBobX - bobHairSpring.angX) * stiffness * safeDt) * Math.exp(-damping * safeDt);
    bobHairSpring.velZ = (bobHairSpring.velZ + (targetBobZ - bobHairSpring.angZ) * stiffness * safeDt) * Math.exp(-damping * safeDt);
    bobHairSpring.angX += bobHairSpring.velX * safeDt;
    bobHairSpring.angZ += bobHairSpring.velZ * safeDt;

    backHairPivot.rotation.x = THREE.MathUtils.clamp(bobHairSpring.angX, -0.22, 0.38);
    backHairPivot.rotation.z = THREE.MathUtils.clamp(bobHairSpring.angZ, -0.28, 0.28);

    for (let i = 0; i < outerBobStrands.length; i++) {
      const s = outerBobStrands[i];
      s.mesh.rotation.z = Math.sin(elapsed * 2.8 + s.phase) * 0.014;
    }

    // Expressive spring bounce on top ahoge wisps
    const targetAhogeX = -backwardLift * 1.35 - verticalImpulse * 0.42 + Math.sin(elapsed * 3.2) * 0.045;
    const targetAhogeZ = -torso.rotation.z * 2.1 + Math.cos(elapsed * 2.7) * 0.055;
    const ahogeStiff = 48.0;
    const ahogeDamp = 5.4;

    ahogeSpring.velX = (ahogeSpring.velX + (targetAhogeX - ahogeSpring.angX) * ahogeStiff * safeDt) * Math.exp(-ahogeDamp * safeDt);
    ahogeSpring.velZ = (ahogeSpring.velZ + (targetAhogeZ - ahogeSpring.angZ) * ahogeStiff * safeDt) * Math.exp(-ahogeDamp * safeDt);
    ahogeSpring.angX += ahogeSpring.velX * safeDt;
    ahogeSpring.angZ += ahogeSpring.velZ * safeDt;

    ahogePivot.rotation.x = THREE.MathUtils.clamp(ahogeSpring.angX, -0.45, 0.45);
    ahogePivot.rotation.z = THREE.MathUtils.clamp(ahogeSpring.angZ, -0.45, 0.45);
  }

  root.userData.update = update;
  return root;
}
