import * as THREE from '/vendor/three/build/three.module.js';
import {
  buildSteppedVoxelHair,
  createChamferedBoxGeometry,
  createFacetedPrismGeometry,
  createLowPolyJointCapGeometry,
  makeMesh,
} from './geometry_helpers.mjs';

/**
 * Shared character kinematic constants (1 unit = 1 meter).
 * Right-handed Y-up: +Z forward, +X character's left.
 */
export const RIG_METRICS = {
  halfHipW: 0.105,
  halfShoulderW: 0.23,
  pelvisToShoulder: 0.36,
  shoulderToHeadCenter: 0.27,
  upperArmLen: 0.24,
  forearmLen: 0.22,
  thighLen: 0.30,
  shinLen: 0.30,
  ankleToSole: 0.09,
};

/**
 * Builds an articulated 5-part mitten hand whose grip center sits at
 * y = -gripOffset below the wrist joint so 2-bone IK to the handle target
 * wraps the bar cleanly with zero gaps.
 */
function buildHandAssembly(sideSign, palette) {
  const hand = new THREE.Group();
  hand.name = `${sideSign > 0 ? 'L' : 'R'}_hand`;

  // Palm block
  const palm = makeMesh(
    createChamferedBoxGeometry(0.072, 0.062, 0.044, 0.006),
    palette.skin,
    'hand_palm',
  );
  palm.position.set(0, -0.022, 0.004);
  hand.add(palm);

  // 4-finger curled mitten block (proximal + distal phalanges)
  const fingerPivot = new THREE.Group();
  fingerPivot.name = 'hand_finger_pivot';
  fingerPivot.position.set(0, -0.044, 0.006);
  fingerPivot.rotation.x = 1.08; // curled snugly around bar toward +Z

  const prox = makeMesh(
    createChamferedBoxGeometry(0.068, 0.032, 0.026, 0.005),
    palette.skin,
    'hand_fingers_prox',
  );
  prox.position.set(0, -0.015, 0);
  fingerPivot.add(prox);

  const distalPivot = new THREE.Group();
  distalPivot.position.set(0, -0.028, 0);
  distalPivot.rotation.x = 1.05;
  const distal = makeMesh(
    createChamferedBoxGeometry(0.066, 0.028, 0.022, 0.005),
    palette.skin,
    'hand_fingers_distal',
  );
  distal.position.set(0, -0.013, 0);
  distalPivot.add(distal);
  fingerPivot.add(distalPivot);

  hand.add(fingerPivot);

  // Opposing thumb on lateral (+sideSign) side in anatomical palm-forward orientation
  const thumbPivot = new THREE.Group();
  thumbPivot.name = 'hand_thumb_pivot';
  thumbPivot.position.set(sideSign * 0.034, -0.02, 0.018);
  thumbPivot.rotation.set(0.65, 0, -sideSign * 0.45);
  const thumb = makeMesh(
    createChamferedBoxGeometry(0.024, 0.048, 0.024, 0.005),
    palette.skin,
    'hand_thumb',
  );
  thumb.position.set(0, -0.022, 0);
  thumbPivot.add(thumb);
  hand.add(thumbPivot);

  return { hand, fingerPivot, distalPivot, thumbPivot };
}

/**
 * Builds the low-poly sneaker + white sock cuff assembly.
 * Ankle joint sits at (0, 0, 0); sole bottom sits flush at y = -0.090 m.
 */
function buildFootAssembly(sideSign, palette) {
  const foot = new THREE.Group();
  foot.name = `${sideSign > 0 ? 'L' : 'R'}_sneaker`;

  // Thick white outsole / midsole (y in [-0.090, -0.056])
  const sole = makeMesh(
    createChamferedBoxGeometry(0.116, 0.034, 0.224, 0.006),
    palette.whiteTrim,
    'sneaker_sole',
  );
  sole.position.set(0, -0.073, 0.048);
  foot.add(sole);

  // Blue sneaker collar / rear upper
  const rearUpper = makeMesh(
    createChamferedBoxGeometry(0.108, 0.07, 0.118, 0.008),
    palette.sneakerBlue,
    'sneaker_rear',
  );
  rearUpper.position.set(0, -0.023, -0.002);
  foot.add(rearUpper);

  // Blue sneaker sloped toe box
  const toeUpper = makeMesh(
    createChamferedBoxGeometry(0.106, 0.042, 0.112, 0.008),
    palette.sneakerBlue,
    'sneaker_toe',
  );
  toeUpper.position.set(0, -0.038, 0.098);
  toeUpper.rotation.x = 0.08;
  foot.add(toeUpper);

  // White tongue / 3 lace bars across instep
  for (let i = 0; i < 3; i++) {
    const lace = makeMesh(
      createChamferedBoxGeometry(0.052, 0.009, 0.013, 0.002),
      palette.whiteTrim,
      `sneaker_lace_${i}`,
    );
    lace.position.set(0, -0.008 - i * 0.011, 0.045 + i * 0.022);
    lace.rotation.x = 0.42;
    foot.add(lace);
  }

  // Two parallel angled white stripes on both side panels (outer stronger)
  for (const panelSide of [-1, 1]) {
    for (let s = 0; s < 2; s++) {
      const stripe = makeMesh(
        new THREE.BoxGeometry(0.006, 0.044, 0.015),
        palette.whiteTrim,
        `sneaker_stripe_${panelSide}_${s}`,
      );
      stripe.position.set(
        panelSide * 0.055,
        -0.035,
        0.016 + s * 0.026,
      );
      stripe.rotation.x = 0.55;
      foot.add(stripe);
    }
  }

  return foot;
}

/**
 * Analytic 2-bone IK solver from rootPos to targetPos with segment lengths L1, L2
 * and pole hint direction poleWorldPos (or direction vector).
 * Returns world positions { midPos, endPos } where midPos is elbow or knee.
 */
export function solveTwoBoneIK(rootPos, targetPos, L1, L2, poleWorldDir) {
  const delta = new THREE.Vector3().subVectors(targetPos, rootPos);
  const rawDist = delta.length();
  const maxReach = L1 + L2 - 0.0005;
  const minReach = Math.abs(L1 - L2) + 0.005;
  const dist = THREE.MathUtils.clamp(rawDist, minReach, maxReach);

  const forward =
    rawDist > 1e-6
      ? delta.clone().divideScalar(rawDist)
      : new THREE.Vector3(0, -1, 0);

  // Orthonormalize pole direction perpendicular to forward
  const poleProj = poleWorldDir
    .clone()
    .addScaledVector(forward, -poleWorldDir.dot(forward));
  if (poleProj.lengthSq() < 1e-6) {
    poleProj.set(0, 0, 1);
    poleProj.addScaledVector(forward, -poleProj.dot(forward));
  }
  poleProj.normalize();

  const cosAngle = THREE.MathUtils.clamp(
    (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist),
    -1,
    1,
  );
  const sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));

  const midPos = rootPos
    .clone()
    .addScaledVector(forward, L1 * cosAngle)
    .addScaledVector(poleProj, L1 * sinAngle);

  const endPos =
    rawDist > maxReach
      ? rootPos.clone().addScaledVector(forward, maxReach)
      : targetPos.clone();

  return { midPos, endPos };
}

/**
 * Orients a bone group whose local segment runs along -Y from origin so that
 * -Y points along `dirWorld`, while local +Z aligns toward `twistHintWorld`.
 */
function alignSegmentNegY(group, dirWorld, twistHintWorld) {
  const negY = dirWorld.clone().normalize();
  const upY = negY.clone().negate();

  // Local +Z faces twistHintWorld, so local +X = upY x (+Z)
  let xAxis = new THREE.Vector3().crossVectors(upY, twistHintWorld);
  if (xAxis.lengthSq() < 1e-6) {
    xAxis = new THREE.Vector3(1, 0, 0);
  }
  xAxis.normalize();
  const zAxis = new THREE.Vector3().crossVectors(xAxis, upY).normalize();
  xAxis = new THREE.Vector3().crossVectors(upY, zAxis).normalize();

  const m = new THREE.Matrix4().makeBasis(xAxis, upY, zAxis);
  const qWorld = new THREE.Quaternion().setFromRotationMatrix(m);

  if (group.parent) {
    group.parent.updateMatrixWorld(true);
    const parentQuat = new THREE.Quaternion();
    group.parent.getWorldQuaternion(parentQuat);
    group.quaternion.copy(parentQuat.invert().multiply(qWorld));
  } else {
    group.quaternion.copy(qWorld);
  }
  group.updateMatrixWorld(true);
}

/**
 * Shared articulated voxel/low-poly character rig.
 */
export class CharacterRig {
  constructor(palette) {
    this.palette = palette;
    this.metrics = { ...RIG_METRICS };

    this.root = new THREE.Group();
    this.root.name = 'character_root';

    this.pelvis = new THREE.Group();
    this.pelvis.name = 'pelvis';
    this.root.add(this.pelvis);

    this._buildPelvisAndShorts();
    this._buildTorsoAndHead();
    this._buildArms();
    this._buildLegs();
  }

  _buildPelvisAndShorts() {
    const p = this.palette;

    // Pelvis shorts waistband
    const waist = makeMesh(
      createChamferedBoxGeometry(0.355, 0.13, 0.215, 0.012),
      p.shortsCharcoal,
      'shorts_waist',
    );
    waist.position.set(0, 0.005, 0);
    this.pelvis.add(waist);

    // Waist white side stripe continuations (upper waistband only, meets hip stripe cleanly)
    for (const s of [-1, 1]) {
      const hipStripe = makeMesh(
        new THREE.BoxGeometry(0.02, 0.066, 0.026),
        p.whiteTrim,
        `shorts_waist_stripe_${s > 0 ? 'L' : 'R'}`,
      );
      hipStripe.position.set(s * 0.178, 0.033, 0);
      this.pelvis.add(hipStripe);
    }

    // Spine base pivot at top of pelvis
    this.spinePivot = new THREE.Group();
    this.spinePivot.name = 'spine_pivot';
    this.spinePivot.position.set(0, 0.02, 0);
    this.pelvis.add(this.spinePivot);
  }

  _buildTorsoAndHead() {
    const p = this.palette;

    // Abdomen (lower shirt)
    const abdomen = makeMesh(
      createFacetedPrismGeometry(0.156, 0.146, 0.16, 8, false),
      p.shirtBlue,
      'shirt_abdomen',
    );
    // Prism grows -Y by default; shift up so it spans y=0..0.16
    abdomen.position.set(0, 0.16, 0);
    abdomen.scale.set(1.22, 1.0, 0.68);
    this.spinePivot.add(abdomen);

    // Mid-spine overlap cap for seamless crunch/recline
    const midCap = makeMesh(
      createLowPolyJointCapGeometry(0.154),
      p.shirtBlue,
      'shirt_mid_cap',
    );
    midCap.position.set(0, 0.155, 0);
    midCap.scale.set(1.22, 0.55, 0.68);
    this.spinePivot.add(midCap);

    // Chest pivot
    this.chestPivot = new THREE.Group();
    this.chestPivot.name = 'chest_pivot';
    this.chestPivot.position.set(0, 0.15, 0);
    this.spinePivot.add(this.chestPivot);

    // Upper chest shirt (spans local y = 0 .. 0.22 -> pelvis y = 0.17 .. 0.39)
    const chest = makeMesh(
      createFacetedPrismGeometry(0.174, 0.156, 0.225, 8, false),
      p.shirtBlue,
      'shirt_chest',
    );
    chest.position.set(0, 0.225, 0);
    chest.scale.set(1.25, 1.0, 0.7);
    this.chestPivot.add(chest);

    // Outer crew-neck collar rim & recessed inner collar ring
    const collarOuter = makeMesh(
      createFacetedPrismGeometry(0.098, 0.106, 0.024, 8, false),
      p.shirtBlue,
      'shirt_collar_outer',
    );
    collarOuter.position.set(0, 0.242, 0.005);
    this.chestPivot.add(collarOuter);

    const collarInner = makeMesh(
      createFacetedPrismGeometry(0.078, 0.082, 0.02, 8, false),
      p.shirtCollarInner,
      'shirt_collar_inner',
    );
    collarInner.position.set(0, 0.246, 0.005);
    this.chestPivot.add(collarInner);

    // Neck & Head pivots (shoulder line is at spine local y=0.36 -> chest local y=0.21)
    this.neckPivot = new THREE.Group();
    this.neckPivot.name = 'neck_pivot';
    this.neckPivot.position.set(0, 0.21, 0);
    this.chestPivot.add(this.neckPivot);

    const neck = makeMesh(
      createFacetedPrismGeometry(0.06, 0.066, 0.15, 8, false),
      p.skin,
      'neck',
    );
    neck.position.set(0, 0.16, 0);
    this.neckPivot.add(neck);

    this.headPivot = new THREE.Group();
    this.headPivot.name = 'head_pivot';
    this.headPivot.position.set(0, this.metrics.shoulderToHeadCenter, 0);
    this.neckPivot.add(this.headPivot);

    // Head block (0.294 W x 0.256 H x 0.274 D)
    const headBox = makeMesh(
      createChamferedBoxGeometry(0.294, 0.256, 0.274, 0.008),
      p.skin,
      'head_block',
    );
    this.headPivot.add(headBox);

    // Ears (L/R)
    for (const s of [-1, 1]) {
      const earOuter = makeMesh(
        createChamferedBoxGeometry(0.04, 0.086, 0.056, 0.004),
        p.skin,
        `ear_${s > 0 ? 'L' : 'R'}`,
      );
      earOuter.position.set(s * 0.166, -0.015, -0.01);
      this.headPivot.add(earOuter);

      const earInner = makeMesh(
        new THREE.BoxGeometry(0.012, 0.048, 0.03),
        p.skinShadow,
        `ear_recess_${s > 0 ? 'L' : 'R'}`,
      );
      earInner.position.set(s * 0.183, -0.015, -0.008);
      this.headPivot.add(earInner);
    }

    // Eyebrows & vertical rectangular eyes (no white sclera)
    for (const s of [-1, 1]) {
      const brow = makeMesh(
        new THREE.BoxGeometry(0.056, 0.019, 0.014),
        p.darkFeature,
        `eyebrow_${s > 0 ? 'L' : 'R'}`,
      );
      brow.position.set(s * 0.068, 0.046, 0.142);
      this.headPivot.add(brow);

      const eye = makeMesh(
        new THREE.BoxGeometry(0.03, 0.058, 0.012),
        p.darkFeature,
        `eye_${s > 0 ? 'L' : 'R'}`,
      );
      eye.position.set(s * 0.068, -0.006, 0.141);
      this.headPivot.add(eye);
    }

    // Protruding boxy nose
    const nose = makeMesh(
      createChamferedBoxGeometry(0.044, 0.038, 0.038, 0.004),
      p.skin,
      'nose',
    );
    nose.position.set(0, -0.04, 0.153);
    this.headPivot.add(nose);

    // Subtle recessed horizontal mouth line
    const mouth = makeMesh(
      new THREE.BoxGeometry(0.07, 0.012, 0.008),
      p.mouth,
      'mouth',
    );
    mouth.position.set(0, -0.088, 0.139);
    this.headPivot.add(mouth);

    // Stepped voxel hair cluster
    const hair = buildSteppedVoxelHair(p, 0.032);
    this.headPivot.add(hair);
  }

  _buildArms() {
    const p = this.palette;
    this.arms = {};

    for (const side of ['L', 'R']) {
      const s = side === 'L' ? 1 : -1;
      const shoulder = new THREE.Group();
      shoulder.name = `${side}_shoulder`;
      // Chest pivot is at y=0.15 above spinePivot (y=0.02), so chest local y=0.19 -> y=0.36 above pelvis
      shoulder.position.set(s * this.metrics.halfShoulderW, 0.19, 0);
      this.chestPivot.add(shoulder);

      // Shoulder cap (blue shirt blend)
      const shoulderCap = makeMesh(
        createLowPolyJointCapGeometry(0.078),
        p.shirtBlue,
        `${side}_shoulder_cap`,
      );
      shoulderCap.scale.set(0.92, 0.92, 0.92);
      shoulder.add(shoulderCap);

      // Open t-shirt sleeve frustum + recessed dark inner sleeve cuff
      const sleeve = makeMesh(
        createFacetedPrismGeometry(0.082, 0.09, 0.125, 8, false),
        p.shirtBlue,
        `${side}_sleeve`,
      );
      shoulder.add(sleeve);

      const sleeveInner = makeMesh(
        createFacetedPrismGeometry(0.068, 0.072, 0.02, 8, false),
        p.shirtCollarInner,
        `${side}_sleeve_inner`,
      );
      sleeveInner.position.set(0, -0.106, 0);
      shoulder.add(sleeveInner);

      // Upper arm (0.240 m)
      const upperArm = makeMesh(
        createFacetedPrismGeometry(0.051, 0.0475, this.metrics.upperArmLen, 8, false),
        p.skin,
        `${side}_upper_arm`,
      );
      shoulder.add(upperArm);

      // Elbow pivot + cap
      const elbow = new THREE.Group();
      elbow.name = `${side}_elbow`;
      elbow.position.set(0, -this.metrics.upperArmLen, 0);
      shoulder.add(elbow);

      const elbowCap = makeMesh(
        createLowPolyJointCapGeometry(0.0475),
        p.skin,
        `${side}_elbow_cap`,
      );
      elbow.add(elbowCap);

      // Forearm ends slightly before grip center so palm+fingers wrap the bar at y=-0.220
      const forearmMeshLen = this.metrics.forearmLen - 0.024;
      const forearm = makeMesh(
        createFacetedPrismGeometry(0.0475, 0.04, forearmMeshLen, 8, false),
        p.skin,
        `${side}_forearm`,
      );
      elbow.add(forearm);

      // Wrist/hand group positioned so grip center sits at y = -forearmLen (-0.220)
      const wrist = new THREE.Group();
      wrist.name = `${side}_wrist`;
      wrist.position.set(0, -forearmMeshLen, 0);
      elbow.add(wrist);

      const handParts = buildHandAssembly(s, p);
      wrist.add(handParts.hand);

      this.arms[side] = { shoulder, elbow, wrist, ...handParts };
    }
  }

  _buildLegs() {
    const p = this.palette;
    this.legs = {};

    for (const side of ['L', 'R']) {
      const s = side === 'L' ? 1 : -1;
      const hip = new THREE.Group();
      hip.name = `${side}_hip`;
      hip.position.set(s * this.metrics.halfHipW, 0, 0);
      this.pelvis.add(hip);

      // Shorts leg prism + vertical white side stripe
      const shortsLeg = makeMesh(
        createFacetedPrismGeometry(0.086, 0.094, 0.175, 8, false),
        p.shortsCharcoal,
        `${side}_shorts_leg`,
      );
      hip.add(shortsLeg);

      const stripe = makeMesh(
        new THREE.BoxGeometry(0.02, 0.165, 0.026),
        p.whiteTrim,
        `${side}_shorts_stripe`,
      );
      stripe.position.set(s * 0.095, -0.088, 0);
      hip.add(stripe);

      // Thigh (0.300 m)
      const thigh = makeMesh(
        createFacetedPrismGeometry(0.068, 0.06, this.metrics.thighLen, 8, false),
        p.skin,
        `${side}_thigh`,
      );
      hip.add(thigh);

      // Knee pivot + cap
      const knee = new THREE.Group();
      knee.name = `${side}_knee`;
      knee.position.set(0, -this.metrics.thighLen, 0);
      hip.add(knee);

      const kneeCap = makeMesh(
        createLowPolyJointCapGeometry(0.06),
        p.skin,
        `${side}_knee_cap`,
      );
      knee.add(kneeCap);

      // Shin (0.300 m)
      const shin = makeMesh(
        createFacetedPrismGeometry(0.056, 0.044, this.metrics.shinLen, 8, false),
        p.skin,
        `${side}_shin`,
      );
      knee.add(shin);

      // White sock cuff wrapping lower shin down to ankle
      const sock = makeMesh(
        createFacetedPrismGeometry(0.05, 0.052, 0.09, 8, false),
        p.whiteTrim,
        `${side}_sock`,
      );
      sock.position.set(0, -(this.metrics.shinLen - 0.09), 0);
      knee.add(sock);

      // Ankle + sneaker (sole bottom at y = -0.090)
      const ankle = new THREE.Group();
      ankle.name = `${side}_ankle`;
      ankle.position.set(0, -this.metrics.shinLen, 0);
      knee.add(ankle);

      const foot = buildFootAssembly(s, p);
      ankle.add(foot);

      this.legs[side] = { hip, knee, ankle, foot };
    }
  }

  /**
   * Solves 2-bone analytical IK for left or right arm and orients the curled
   * hand cleanly around the target bar/grip.
   */
  solveArmIK(side, targetArr, poleDirArr, handOpts = {}) {
    const arm = this.arms[side];
    const s = side === 'L' ? 1 : -1;

    this.root.updateMatrixWorld(true);
    const shoulderPos = new THREE.Vector3();
    arm.shoulder.getWorldPosition(shoulderPos);

    const targetPos = new THREE.Vector3(...targetArr);
    const poleDir = new THREE.Vector3(...poleDirArr);

    const { midPos, endPos } = solveTwoBoneIK(
      shoulderPos,
      targetPos,
      this.metrics.upperArmLen,
      this.metrics.forearmLen,
      poleDir,
    );

    const uDir = new THREE.Vector3().subVectors(midPos, shoulderPos).normalize();
    const fDir = new THREE.Vector3().subVectors(endPos, midPos).normalize();

    // Twist upper arm so elbow cap & sleeve face cleanly outward/forward
    const armTwist = new THREE.Vector3().subVectors(midPos, shoulderPos).cross(fDir);
    if (armTwist.lengthSq() < 1e-6) armTwist.set(s, 0, 0);
    alignSegmentNegY(arm.shoulder, uDir, poleDir);
    alignSegmentNegY(arm.elbow, fDir, poleDir);

    // Orient hand to align finger wrap perpendicular to gripAxis
    if (handOpts.gripAxis && handOpts.palmOutHint) {
      const gripX = new THREE.Vector3(...handOpts.gripAxis).normalize();
      const palmOut = new THREE.Vector3(...handOpts.palmOutHint).normalize();
      // Hand local: -Y = along forearm/fingers reach, +Z = curled finger wrap direction (toward bar)
      // Align local X with gripAxis, local +Z with palmOut (or perpendicular to gripAxis)
      const zAxis = palmOut
        .clone()
        .addScaledVector(gripX, -palmOut.dot(gripX))
        .normalize();
      const yAxis = new THREE.Vector3().crossVectors(zAxis, gripX).normalize();
      const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis).normalize();

      const m = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
      const qWorld = new THREE.Quaternion().setFromRotationMatrix(m);
      arm.elbow.updateMatrixWorld(true);
      const parentQuat = new THREE.Quaternion();
      arm.elbow.getWorldQuaternion(parentQuat);
      arm.wrist.quaternion.copy(parentQuat.invert().multiply(qWorld));
    }

    if (typeof handOpts.fingerCurl === 'number') {
      arm.fingerPivot.rotation.x = handOpts.fingerCurl;
    }
    if (typeof handOpts.thumbCurl === 'number') {
      arm.thumbPivot.rotation.x = handOpts.thumbCurl;
    }

    this.root.updateMatrixWorld(true);
    return { shoulderPos, elbowPos: midPos, wristTargetPos: endPos };
  }

  /**
   * Solves 2-bone analytical IK for left or right leg and aligns sneaker sole
   * with a target surface normal and toe forward direction.
   */
  solveLegIK(side, ankleTargetArr, poleDirArr, footOpts = {}) {
    const leg = this.legs[side];

    this.root.updateMatrixWorld(true);
    const hipPos = new THREE.Vector3();
    leg.hip.getWorldPosition(hipPos);

    const targetPos = new THREE.Vector3(...ankleTargetArr);
    const poleDir = new THREE.Vector3(...poleDirArr);

    const { midPos, endPos } = solveTwoBoneIK(
      hipPos,
      targetPos,
      this.metrics.thighLen,
      this.metrics.shinLen,
      poleDir,
    );

    const tDir = new THREE.Vector3().subVectors(midPos, hipPos).normalize();
    const sDir = new THREE.Vector3().subVectors(endPos, midPos).normalize();

    alignSegmentNegY(leg.hip, tDir, poleDir);
    alignSegmentNegY(leg.knee, sDir, poleDir);

    // Orient sneaker: local +Y = soleUpNormal, local +Z = toeDir
    const soleUp = new THREE.Vector3(
      ...(footOpts.soleNormal || [0, 1, 0]),
    ).normalize();
    const toeHint = new THREE.Vector3(
      ...(footOpts.toeDir || [0, 0, 1]),
    ).normalize();
    const toeZ = toeHint
      .clone()
      .addScaledVector(soleUp, -toeHint.dot(soleUp))
      .normalize();
    const xAxis = new THREE.Vector3().crossVectors(soleUp, toeZ).normalize();
    const zAxis = new THREE.Vector3().crossVectors(xAxis, soleUp).normalize();

    const m = new THREE.Matrix4().makeBasis(xAxis, soleUp, zAxis);
    const qWorld = new THREE.Quaternion().setFromRotationMatrix(m);
    leg.knee.updateMatrixWorld(true);
    const parentQuat = new THREE.Quaternion();
    leg.knee.getWorldQuaternion(parentQuat);
    leg.ankle.quaternion.copy(parentQuat.invert().multiply(qWorld));

    this.root.updateMatrixWorld(true);
    return { hipPos, kneePos: midPos, anklePos: endPos };
  }

  /**
   * Applies a high-level declarative pose spec for an exercise scene.
   */
  applyPose(pose) {
    const deg = THREE.MathUtils.degToRad;

    const hipW = pose.hipHalfWidth ?? this.metrics.halfHipW;
    this.legs.L.hip.position.x = hipW;
    this.legs.R.hip.position.x = -hipW;

    this.pelvis.position.set(...(pose.pelvisPos || [0, 0.44, 0]));
    this.pelvis.rotation.set(
      deg(pose.pelvisPitchDeg || 0),
      deg(pose.pelvisYawDeg || 0),
      deg(pose.pelvisRollDeg || 0),
    );

    // Split torso tilt evenly across spinePivot & chestPivot for natural curvature
    const tPitch = deg(pose.torsoPitchDeg || 0);
    const tYaw = deg(pose.torsoYawDeg || 0);
    const tRoll = deg(pose.torsoRollDeg || 0);
    this.spinePivot.rotation.set(tPitch * 0.45, tYaw * 0.45, tRoll * 0.45);
    this.chestPivot.rotation.set(tPitch * 0.55, tYaw * 0.55, tRoll * 0.55);

    this.neckPivot.rotation.set(
      deg(pose.neckPitchDeg || 0),
      deg(pose.neckYawDeg || 0),
      deg(pose.neckRollDeg || 0),
    );
    this.headPivot.rotation.set(
      deg(pose.headPitchDeg || 0),
      deg(pose.headYawDeg || 0),
      deg(pose.headRollDeg || 0),
    );

    this.root.updateMatrixWorld(true);

    const solved = { arms: {}, legs: {} };
    if (pose.legs) {
      for (const side of ['L', 'R']) {
        if (pose.legs[side]) {
          const l = pose.legs[side];
          solved.legs[side] = this.solveLegIK(side, l.ankle, l.pole, l.foot);
        }
      }
    }
    if (pose.arms) {
      for (const side of ['L', 'R']) {
        if (pose.arms[side]) {
          const a = pose.arms[side];
          solved.arms[side] = this.solveArmIK(side, a.target, a.pole, a.hand);
        }
      }
    }
    return solved;
  }
}
