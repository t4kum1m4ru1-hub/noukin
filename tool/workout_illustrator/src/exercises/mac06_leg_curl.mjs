import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  buildWeightDisc,
  handleGrip,
  pulleyAndCable,
  rollerPad,
  rubberFoot,
  upholsteryPad,
  weightStackTower,
} from '../machines/machine_parts.mjs';

export const meta = {
  id: 'mac6',
  slug: 'mac06_leg_curl',
  outputFilename: 'mac06_leg_curl.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_leg_curl';
  const frame = palette.steelFrame;

  // Base frame & 4 rubber feet + side connector to weight stack
  machine.add(
    boxTube([0, 0.052, -0.44], [0, 0.052, 0.6], 0.06, 0.06, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  for (const z of [-0.42, 0.58]) {
    machine.add(boxTube([-0.26, 0.052, z], [0.26, 0.052, z], 0.058, 0.058, frame, palette));
    machine.add(rubberFoot(-0.26, z, palette));
    machine.add(rubberFoot(0.26, z, palette));
  }
  machine.add(boxTube([0, 0.052, -0.18], [0.84, 0.052, -0.18], 0.056, 0.056, frame, palette));

  // Bench pedestals & upper bench sub-frame
  machine.add(boxTube([0, 0.052, -0.06], [0, 0.56, -0.06], 0.056, 0.056, frame, palette));
  machine.add(boxTube([0, 0.052, 0.34], [0, 0.59, 0.34], 0.056, 0.056, frame, palette));
  machine.add(boxTube([0, 0.54, -0.24], [0, 0.57, 0.52], 0.054, 0.054, frame, palette, { capEnd: true }));

  // Peaked hip/thigh pad & front chest pad
  machine.add(
    upholsteryPad(
      [0, 0.585, -0.06],
      [0, 0.927, -0.375],
      [0, 0.375, 0.927],
      0.4,
      0.36,
      0.075,
      palette,
    ),
  );
  machine.add(
    upholsteryPad(
      [0, 0.618, 0.29],
      [0, 0.99, 0.139],
      [0, -0.139, 0.99],
      0.38,
      0.38,
      0.075,
      palette,
    ),
  );

  machine.add(
    boxTube([-0.15, 0.55, 0.52], [0.15, 0.55, 0.52], 0.044, 0.044, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );

  // Front hand grips
  for (const s of [-1, 1]) {
    machine.add(boxTube([s * 0.14, 0.55, 0.52], [s * 0.24, 0.5, 0.58], 0.04, 0.04, frame, palette));
    machine.add(
      handleGrip([s * 0.24, 0.5, 0.58], [s * 0.24, 0.63, 0.54], 'dualStub', palette, {
        gripFracs: [0.54],
        sleeveLen: 0.12,
      }),
    );
  }

  // Rear cam pivot, cam wheel, +X-side swing arm & ankle roller pad (axle lowered below knees)
  machine.add(boxTube([0, 0.052, -0.32], [0, 0.44, -0.26], 0.052, 0.052, frame, palette));
  machine.add(
    boxTube([-0.24, 0.44, -0.26], [0.34, 0.44, -0.26], 0.046, 0.046, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  const camWheel = buildWeightDisc(0.105, 0.03, palette);
  camWheel.rotation.z = Math.PI / 2;
  camWheel.position.set(0.33, 0.44, -0.26);
  machine.add(camWheel);

  machine.add(
    boxTube([0.25, 0.44, -0.26], [0.25, 0.872, -0.24], 0.042, 0.042, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(rollerPad([-0.22, 0.872, -0.24], [0.25, 0.872, -0.24], 0.055, palette));

  // Side weight stack tower (+X) & lower pulley brackets outside stack plates
  machine.add(
    weightStackTower([0.64, 0, -0.18], 0, palette, {
      height: 1.48,
      numPlates: 12,
      liftedCount: 5,
      liftGap: 0.07,
    }),
  );
  machine.add(boxTube([0.34, 0.052, 0.02], [0.34, 0.14, 0.02], 0.04, 0.04, frame, palette));
  machine.add(boxTube([0.64, 0.052, 0.02], [0.64, 0.14, 0.02], 0.04, 0.04, frame, palette));
  machine.add(boxTube([0.34, 0.052, -0.18], [0.34, 0.052, 0.02], 0.044, 0.044, frame, palette));
  machine.add(boxTube([0.64, 0.052, -0.18], [0.64, 0.052, 0.02], 0.044, 0.044, frame, palette));
  machine.add(boxTube([0.64, 1.45, -0.18], [0.64, 1.45, 0.02], 0.048, 0.048, frame, palette, { capEnd: true }));

  machine.add(
    pulleyAndCable(
      [
        [0.33, 0.34, -0.26],
        [0.34, 0.14, 0.02],
        [0.64, 0.14, 0.02],
        [0.64, 1.42, -0.02],
        [0.64, 1.42, -0.18],
        [0.64, 1.35, -0.18],
      ],
      [1, 2, 3, 4],
      palette,
    ),
  );

  root.add(machine);

  // Prone lying leg curl pose (pole = [0, -1, -0.2] keeps knees down & shorts stripes outward)
  rig.applyPose({
    hipHalfWidth: 0.11,
    pelvisPos: [0, 0.74, 0.04],
    pelvisPitchDeg: 82,
    torsoPitchDeg: 0,
    neckPitchDeg: -55,
    headPitchDeg: -10,
    arms: {
      L: {
        target: [0.24, 0.56, 0.56],
        pole: [0.35, -0.8, 0.2],
        hand: { gripAxis: [0, 0.96, -0.29], palmOutHint: [-0.95, 0.1, 0.3], fingerCurl: 1.2 },
      },
      R: {
        target: [-0.24, 0.56, 0.56],
        pole: [-0.35, -0.8, 0.2],
        hand: { gripAxis: [0, -0.96, 0.29], palmOutHint: [0.95, 0.1, 0.3], fingerCurl: 1.2 },
      },
    },
    legs: {
      L: {
        ankle: [0.11, 0.89, -0.36],
        pole: [0, -1.0, -0.2],
        foot: { soleNormal: [0, -0.907, 0.42], toeDir: [0, -0.42, -0.907] },
      },
      R: {
        ankle: [-0.11, 0.89, -0.36],
        pole: [0, -1.0, -0.2],
        foot: { soleNormal: [0, -0.907, 0.42], toeDir: [0, -0.42, -0.907] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -64,
      pitchDeg: 16,
      fovDeg: 30,
      target: [0.15, 0.68, 0.04],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [
      { x: 0, z: 0.08, rx: 0.28, rz: 0.52, opacity: 0.12 },
      { x: 0.3, z: -0.18, rx: 0.32, rz: 0.22, opacity: 0.11 },
    ],
  };
}
