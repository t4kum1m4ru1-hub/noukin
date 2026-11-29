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
  id: 'mac5',
  slug: 'mac05_leg_extension',
  outputFilename: 'mac05_leg_extension.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_leg_extension';
  const frame = palette.steelFrame;

  // Base frame & 4 rubber feet + side connector to weight stack
  machine.add(
    boxTube([0, 0.052, -0.34], [0, 0.052, 0.44], 0.06, 0.06, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  for (const z of [-0.32, 0.42]) {
    machine.add(boxTube([-0.24, 0.052, z], [0.24, 0.052, z], 0.058, 0.058, frame, palette));
    machine.add(rubberFoot(-0.24, z, palette));
    machine.add(rubberFoot(0.24, z, palette));
  }
  machine.add(boxTube([0, 0.052, -0.12], [0.84, 0.052, -0.12], 0.056, 0.056, frame, palette));

  // Seat pad & pedestal
  machine.add(boxTube([0, 0.052, 0.03], [0, 0.42, 0.03], 0.058, 0.058, frame, palette));
  machine.add(
    upholsteryPad([0, 0.435, 0.03], [0, 1, 0], [0, 0, -1], 0.4, 0.38, 0.075, palette),
  );

  // Reclined 11-deg backrest & support column
  machine.add(
    boxTube([0, 0.052, -0.2], [0, 0.96, -0.28], 0.056, 0.056, frame, palette, { capEnd: true }),
  );
  machine.add(
    upholsteryPad(
      [0, 0.77, -0.2],
      [0, 0.191, 0.982],
      [0, 0.982, -0.191],
      0.36,
      0.52,
      0.075,
      palette,
    ),
  );

  // Side grip handles (support strut at rear end of handle bar, clear of hands)
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.18, 0.42, -0.06], [s * 0.24, 0.53, -0.06], 0.036, 0.036, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      handleGrip([s * 0.24, 0.53, -0.07], [s * 0.24, 0.53, 0.12], 'dualStub', palette, {
        gripFracs: [0.58],
        sleeveLen: 0.12,
      }),
    );
  }

  // Knee pivot axle, cam wheel, central swing arm & shin roller pad
  machine.add(boxTube([0, 0.052, 0.3], [0, 0.41, 0.26], 0.052, 0.052, frame, palette));
  machine.add(
    boxTube([-0.24, 0.41, 0.26], [0.34, 0.41, 0.26], 0.046, 0.046, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  const camWheel = buildWeightDisc(0.105, 0.03, palette);
  camWheel.rotation.z = Math.PI / 2;
  camWheel.position.set(0.33, 0.41, 0.26);
  machine.add(camWheel);

  machine.add(boxTube([0, 0.41, 0.26], [0, 0.471, 0.5], 0.042, 0.042, frame, palette, { capEnd: true }));
  machine.add(rollerPad([-0.22, 0.471, 0.5], [0.22, 0.471, 0.5], 0.055, palette));

  // Side weight stack tower (+X) & lower pulley brackets outside stack plates
  machine.add(
    weightStackTower([0.64, 0, -0.12], 0, palette, {
      height: 1.5,
      numPlates: 12,
      liftedCount: 5,
      liftGap: 0.07,
    }),
  );
  machine.add(boxTube([0.34, 0.052, 0.08], [0.34, 0.14, 0.08], 0.04, 0.04, frame, palette));
  machine.add(boxTube([0.64, 0.052, 0.08], [0.64, 0.14, 0.08], 0.04, 0.04, frame, palette));
  machine.add(boxTube([0.34, 0.052, -0.12], [0.34, 0.052, 0.08], 0.044, 0.044, frame, palette));
  machine.add(boxTube([0.64, 0.052, -0.12], [0.64, 0.052, 0.08], 0.044, 0.044, frame, palette));
  machine.add(boxTube([0.64, 1.47, -0.12], [0.64, 1.47, 0.08], 0.048, 0.048, frame, palette, { capEnd: true }));

  machine.add(
    pulleyAndCable(
      [
        [0.33, 0.31, 0.26],
        [0.34, 0.14, 0.08],
        [0.64, 0.14, 0.08],
        [0.64, 1.44, 0.04],
        [0.64, 1.44, -0.12],
        [0.64, 1.37, -0.12],
      ],
      [1, 2, 3, 4],
      palette,
    ),
  );

  root.add(machine);

  // Seated leg extension pose
  rig.applyPose({
    hipHalfWidth: 0.115,
    pelvisPos: [0, 0.56, -0.02],
    pelvisPitchDeg: 0,
    torsoPitchDeg: -11,
    neckPitchDeg: 8,
    headPitchDeg: 0,
    arms: {
      L: {
        target: [0.24, 0.53, 0.04],
        pole: [0.4, -0.3, -0.7],
        hand: { gripAxis: [0, 0, 1], palmOutHint: [-0.95, 0.25, 0], fingerCurl: 1.2 },
      },
      R: {
        target: [-0.24, 0.53, 0.04],
        pole: [-0.4, -0.3, -0.7],
        hand: { gripAxis: [0, 0, -1], palmOutHint: [0.95, 0.25, 0], fingerCurl: 1.2 },
      },
    },
    legs: {
      L: {
        ankle: [0.115, 0.34, 0.48],
        pole: [0, 1.0, 0.2],
        foot: { soleNormal: [0, 0.667, 0.745], toeDir: [0, 0.745, -0.667] },
      },
      R: {
        ankle: [-0.115, 0.34, 0.48],
        pole: [0, 1.0, 0.2],
        foot: { soleNormal: [0, 0.667, 0.745], toeDir: [0, 0.745, -0.667] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -46,
      pitchDeg: 16,
      fovDeg: 30,
      target: [0.18, 0.66, 0.08],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [{ x: 0.26, z: -0.08, rx: 0.36, rz: 0.32, opacity: 0.12 }],
  };
}
