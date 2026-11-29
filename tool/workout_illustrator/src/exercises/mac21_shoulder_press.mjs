import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  handleGrip,
  pulleyAndCable,
  rubberFoot,
  upholsteryPad,
  weightStackTower,
} from '../machines/machine_parts.mjs';

export const meta = {
  id: 'mac21',
  slug: 'mac21_shoulder_press',
  outputFilename: 'mac21_shoulder_press.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_shoulder_press';
  const frame = palette.steelFrame;

  // Base spine & front T-bar with 2 rubber feet (ahead of sneakers)
  machine.add(
    boxTube([0, 0.052, -0.68], [0, 0.052, 0.56], 0.06, 0.06, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([-0.3, 0.052, 0.54], [0.3, 0.052, 0.54], 0.058, 0.058, frame, palette),
  );
  machine.add(rubberFoot(-0.3, 0.54, palette));
  machine.add(rubberFoot(0.3, 0.54, palette));

  // Seat post & pad
  machine.add(
    boxTube([0, 0.052, 0.04], [0, 0.33, 0.04], 0.058, 0.058, frame, palette),
  );
  machine.add(
    upholsteryPad(
      [0, 0.345, 0.04],
      [0, 1, 0],
      [0, 0, -1],
      0.38,
      0.34,
      0.07,
      palette,
    ),
  );

  // Backrest column (angled 8 deg back) & pad
  machine.add(
    boxTube([0, 0.052, -0.14], [0, 1.02, -0.246], 0.058, 0.058, frame, palette),
  );
  machine.add(
    upholsteryPad(
      [0, 0.69, -0.155],
      [0, 0.139, 0.99],
      [0, 0.99, -0.139],
      0.34,
      0.54,
      0.075,
      palette,
    ),
  );

  // Rear weight stack tower
  machine.add(
    weightStackTower([0, 0, -0.6], 0, palette, {
      height: 1.66,
      numPlates: 12,
      liftedCount: 5,
      liftGap: 0.07,
    }),
  );

  // Overhead boom, brace, pivot axle & rear cable crank (clear above hair)
  machine.add(
    boxTube([0, 1.63, -0.6], [0, 1.63, -0.26], 0.062, 0.062, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([0, 1.02, -0.246], [0, 1.63, -0.34], 0.054, 0.054, frame, palette),
  );
  machine.add(
    boxTube([0, 1.63, -0.26], [0, 1.54, -0.26], 0.056, 0.056, frame, palette),
  );
  machine.add(
    boxTube([-0.38, 1.54, -0.26], [0.38, 1.54, -0.26], 0.05, 0.05, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([0, 1.54, -0.26], [0, 1.54, -0.39], 0.044, 0.044, frame, palette, {
      capEnd: true,
    }),
  );

  // Dual overhead press lever arms & horizontal shoulder-press handles
  for (const s of [-1, 1]) {
    machine.add(
      boxTube(
        [s * 0.36, 1.54, -0.26],
        [s * 0.36, 1.38, 0.04],
        0.048,
        0.048,
        frame,
        palette,
        { capStart: true, capEnd: true },
      ),
    );
    machine.add(
      boxTube(
        [s * 0.36, 1.38, 0.04],
        [s * 0.36, 1.18, 0.04],
        0.048,
        0.048,
        frame,
        palette,
        { capEnd: true },
      ),
    );
    machine.add(
      handleGrip(
        [s * 0.36, 1.18, 0.04],
        [s * 0.21, 1.18, 0.04],
        'straight',
        palette,
        { gripFracs: [0.47], sleeveLen: 0.11 },
      ),
    );
  }

  // Pulley & cable routing from tower top to overhead crank
  machine.add(
    pulleyAndCable(
      [
        [0, 1.53, -0.6],
        [0, 1.58, -0.58],
        [0, 1.58, -0.32],
        [0, 1.54, -0.39],
      ],
      [1, 2],
      palette,
      { carabinerAtEnd: true },
    ),
  );

  root.add(machine);

  // Seated upright character pressing overhead handles
  rig.applyPose({
    pelvisPos: [0, 0.44, 0.02],
    pelvisPitchDeg: 0,
    torsoPitchDeg: -8,
    neckPitchDeg: 6,
    arms: {
      L: {
        target: [0.29, 1.18, 0.04],
        pole: [0.7, -0.3, 0.4],
        hand: {
          gripAxis: [-1, 0, 0],
          palmOutHint: [0, -0.1, 0.99],
          fingerCurl: 1.2,
        },
      },
      R: {
        target: [-0.29, 1.18, 0.04],
        pole: [-0.7, -0.3, 0.4],
        hand: {
          gripAxis: [-1, 0, 0],
          palmOutHint: [0, -0.1, 0.99],
          fingerCurl: 1.2,
        },
      },
    },
    legs: {
      L: {
        ankle: [0.115, 0.09, 0.31],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
      R: {
        ankle: [-0.115, 0.09, 0.31],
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
      target: [0, 0.72, -0.08],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [{ x: 0, z: -0.1, rx: 0.28, rz: 0.56, opacity: 0.12 }],
  };
}
