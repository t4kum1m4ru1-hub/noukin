import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  buildWeightDisc,
  handleGrip,
  pulleyAndCable,
  rubberFoot,
  upholsteryPad,
  weightStackTower,
} from '../machines/machine_parts.mjs';

export const meta = {
  id: 'mac24',
  slug: 'mac24_bicep_curl',
  outputFilename: 'mac24_bicep_curl.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_bicep_curl';
  const frame = palette.steelFrame;

  // Base frame & side weight stack connector beam (front T-bar ahead of toes)
  machine.add(boxTube([0, 0.05, -0.26], [0, 0.05, 0.56], 0.055, 0.055, frame, palette, { capEnd: true }));
  machine.add(boxTube([-0.25, 0.05, 0.54], [0.25, 0.05, 0.54], 0.055, 0.055, frame, palette));
  machine.add(rubberFoot(-0.25, 0.54, palette));
  machine.add(rubberFoot(0.25, 0.54, palette));
  machine.add(rubberFoot(0, -0.24, palette));
  machine.add(boxTube([0, 0.05, 0.2], [0.84, 0.05, 0.2], 0.055, 0.055, frame, palette));

  // Seat & lumbar backrest
  machine.add(
    upholsteryPad([0, 0.345, -0.02], [0, 1, 0], [0, 0, -1], 0.38, 0.34, 0.07, palette),
  );
  machine.add(boxTube([0, 0.05, -0.02], [0, 0.33, -0.02], 0.055, 0.055, frame, palette));
  machine.add(boxTube([0, 0.05, -0.21], [0, 0.78, -0.21], 0.052, 0.052, frame, palette, { capEnd: true }));
  machine.add(
    upholsteryPad([0, 0.63, -0.17], [0, 0, 1], [0, 1, 0], 0.3, 0.38, 0.07, palette),
  );

  // Front stanchion & 42-deg front arm-support pad (stanchion terminates inside pad backing)
  machine.add(boxTube([0, 0.05, 0.36], [0, 0.58, 0.25], 0.055, 0.055, frame, palette));
  machine.add(
    upholsteryPad(
      [0, 0.642, 0.178],
      [0, 0.743, 0.669],
      [0, 0.669, -0.743],
      0.48,
      0.26,
      0.068,
      palette,
    ),
  );

  // Sub-pad pivot axle (y=0.54, z=0.29 — completely below pad & forearm path) + outer lever arms
  machine.add(boxTube([0, 0.54, 0.258], [0, 0.54, 0.29], 0.048, 0.048, frame, palette));
  machine.add(
    boxTube([-0.33, 0.54, 0.29], [0.35, 0.54, 0.29], 0.044, 0.044, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );

  // Cam wheel at +X pivot
  const cam = buildWeightDisc(0.105, 0.03, palette);
  cam.rotation.z = Math.PI / 2;
  cam.position.set(0.33, 0.54, 0.29);
  machine.add(cam);

  // Twin curl lever arms outside x = +-0.32 & EZ curl handle bar
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.32, 0.54, 0.29], [s * 0.32, 0.853, 0.175], 0.04, 0.04, frame, palette, {
        capEnd: true,
      }),
    );
  }
  machine.add(
    handleGrip([-0.32, 0.853, 0.175], [0.32, 0.853, 0.175], 'ezBar', palette, {
      gripFracs: [0.14, 0.86],
      sleeveLen: 0.12,
    }),
  );

  // Side weight stack tower & visibly routed cam-to-tower pulley cable
  machine.add(
    weightStackTower([0.64, 0, 0.2], 0, palette, {
      height: 1.44,
      numPlates: 10,
      liftedCount: 5,
      liftGap: 0.06,
    }),
  );
  machine.add(boxTube([0.34, 0.05, 0.2], [0.34, 0.16, 0.2], 0.04, 0.04, frame, palette));
  machine.add(boxTube([0.64, 0.05, 0.2], [0.64, 0.16, 0.2], 0.04, 0.04, frame, palette));

  machine.add(
    pulleyAndCable(
      [
        [0.33, 0.44, 0.29],
        [0.34, 0.16, 0.2],
        [0.64, 0.16, 0.2],
        [0.64, 1.38, 0.2],
        [0.64, 1.31, 0.2],
      ],
      [1, 2, 3],
      palette,
      { cableRadius: 0.0085 },
    ),
  );

  root.add(machine);

  // Character leaned 19 deg forward with upper arms resting flush along 42-deg pad
  rig.applyPose({
    hipHalfWidth: 0.12,
    pelvisPos: [0, 0.44, -0.02],
    pelvisPitchDeg: 0,
    torsoPitchDeg: 19,
    neckPitchDeg: -4,
    headPitchDeg: 8,
    arms: {
      L: {
        target: [0.23, 0.853, 0.175],
        pole: [0.05, -0.5, 0.9],
        hand: { gripAxis: [1, 0, 0], palmOutHint: [0, -0.45, -0.89], fingerCurl: 1.25 },
      },
      R: {
        target: [-0.23, 0.853, 0.175],
        pole: [-0.05, -0.5, 0.9],
        hand: { gripAxis: [1, 0, 0], palmOutHint: [0, -0.45, -0.89], fingerCurl: 1.25 },
      },
    },
    legs: {
      L: {
        ankle: [0.12, 0.09, 0.275],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
      R: {
        ankle: [-0.12, 0.09, 0.275],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -48,
      pitchDeg: 16,
      fovDeg: 30,
      target: [0.16, 0.64, 0.14],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [
      { x: 0.26, z: 0.22, rx: 0.35, rz: 0.22, opacity: 0.12 },
    ],
  };
}
