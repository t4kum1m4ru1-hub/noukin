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
  id: 'mac22',
  slug: 'mac22_rear_delt',
  outputFilename: 'mac22_rear_delt.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_rear_delt';
  const frame = palette.steelFrame;

  // Base spine & rear T-bar with 2 rubber feet
  machine.add(
    boxTube([0, 0.052, -0.34], [0, 0.052, 0.84], 0.06, 0.06, frame, palette, {
      capStart: true,
    }),
  );
  machine.add(
    boxTube([-0.28, 0.052, -0.32], [0.28, 0.052, -0.32], 0.058, 0.058, frame, palette),
  );
  machine.add(rubberFoot(-0.28, -0.32, palette));
  machine.add(rubberFoot(0.28, -0.32, palette));

  // Seat post & pad
  machine.add(
    boxTube([0, 0.052, -0.08], [0, 0.33, -0.08], 0.058, 0.058, frame, palette),
  );
  machine.add(
    upholsteryPad(
      [0, 0.345, -0.08],
      [0, 1, 0],
      [0, 0, -1],
      0.34,
      0.38,
      0.07,
      palette,
    ),
  );

  // Front chest support stanchion & vertical pad facing character (-Z)
  machine.add(
    boxTube([0, 0.052, 0.25], [0, 0.68, 0.167], 0.056, 0.056, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(
    upholsteryPad(
      [0, 0.67, 0.13],
      [0, -0.139, -0.99],
      [0, 0.99, -0.139],
      0.24,
      0.36,
      0.068,
      palette,
    ),
  );

  // Front weight stack tower (+Z) & side base rails connecting uprights to H-base
  machine.add(
    weightStackTower([0, 0, 0.76], 0, palette, {
      height: 1.54,
      numPlates: 12,
      liftedCount: 5,
      liftGap: 0.07,
    }),
  );
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.24, 0.052, 0.64], [s * 0.24, 0.052, 0.88], 0.058, 0.058, frame, palette),
    );
  }

  // Overhead boom & turret cam above head
  machine.add(
    boxTube([0, 1.51, 0.76], [0, 1.51, 0.18], 0.062, 0.062, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([0, 1.51, 0.18], [0, 1.4, 0.18], 0.06, 0.06, frame, palette, {
      capEnd: true,
    }),
  );
  const cam = buildWeightDisc(0.11, 0.032, palette);
  cam.position.set(0, 1.42, 0.18);
  machine.add(cam);

  // Swept rear-delt fly arms & vertical grip handles
  for (const s of [-1, 1]) {
    machine.add(
      boxTube(
        [0, 1.44, 0.18],
        [s * 0.58, 1.44, -0.14],
        0.044,
        0.044,
        frame,
        palette,
        { capStart: true, capEnd: true },
      ),
    );
    machine.add(
      boxTube(
        [s * 0.58, 1.44, -0.14],
        [s * 0.58, 0.9, -0.14],
        0.044,
        0.044,
        frame,
        palette,
        { capEnd: true },
      ),
    );
    machine.add(
      handleGrip(
        [s * 0.58, 0.9, -0.14],
        [s * 0.58, 0.68, -0.14],
        'dualStub',
        palette,
        { gripFracs: [0.5], sleeveLen: 0.15 },
      ),
    );
  }

  // Overhead pulley & cable from front tower to turret cam
  machine.add(
    pulleyAndCable(
      [
        [0, 1.41, 0.76],
        [0, 1.47, 0.72],
        [0, 1.47, 0.25],
        [0, 1.42, 0.18],
      ],
      [1, 2],
      palette,
      { carabinerAtEnd: true },
    ),
  );

  root.add(machine);

  // Character seated facing chest pad (+Z), sweeping arms backward in reverse fly
  rig.applyPose({
    hipHalfWidth: 0.14,
    pelvisPos: [0, 0.44, -0.08],
    pelvisPitchDeg: 0,
    torsoPitchDeg: 8,
    neckPitchDeg: -4,
    arms: {
      L: {
        target: [0.58, 0.79, -0.14],
        pole: [0.3, 0.1, -0.9],
        hand: {
          gripAxis: [0, 1, 0],
          palmOutHint: [-0.25, 0, 0.97],
          fingerCurl: 1.2,
        },
      },
      R: {
        target: [-0.58, 0.79, -0.14],
        pole: [-0.3, 0.1, -0.9],
        hand: {
          gripAxis: [0, -1, 0],
          palmOutHint: [0.25, 0, 0.97],
          fingerCurl: 1.2,
        },
      },
    },
    legs: {
      L: {
        ankle: [0.16, 0.09, 0.14],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
      R: {
        ankle: [-0.16, 0.09, 0.14],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -64,
      pitchDeg: 17,
      fovDeg: 30,
      target: [0, 0.72, 0.22],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [{ x: 0, z: 0.22, rx: 0.28, rz: 0.56, opacity: 0.12 }],
  };
}
