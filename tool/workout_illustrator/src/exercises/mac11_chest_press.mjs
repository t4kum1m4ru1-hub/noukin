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
  id: 'mac11',
  slug: 'mac11_chest_press',
  outputFilename: 'mac11_chest_press.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_chest_press';
  const frame = palette.steelFrame;

  // Base spine & front T-bar with 2 rubber feet (well ahead of sneakers)
  machine.add(boxTube([0, 0.052, -0.66], [0, 0.052, 0.56], 0.06, 0.06, frame, palette, { capEnd: true }));
  machine.add(boxTube([-0.3, 0.052, 0.54], [0.3, 0.052, 0.54], 0.058, 0.058, frame, palette));
  machine.add(rubberFoot(-0.3, 0.54, palette));
  machine.add(rubberFoot(0.3, 0.54, palette));

  // Seat pad & vertical post
  machine.add(
    upholsteryPad([0, 0.345, 0.04], [0, 1, 0], [0, 0, -1], 0.38, 0.34, 0.07, palette),
  );
  machine.add(boxTube([0, 0.052, 0.04], [0, 0.33, 0.04], 0.058, 0.058, frame, palette));

  // Backrest column (angled 6 deg back) & pad
  machine.add(boxTube([0, 0.052, -0.14], [0, 1.04, -0.23], 0.058, 0.058, frame, palette));
  machine.add(
    upholsteryPad(
      [0, 0.7, -0.15],
      [0, 0.105, 0.994],
      [0, 0.994, -0.105],
      0.34,
      0.56,
      0.075,
      palette,
    ),
  );

  // Rear weight stack tower
  machine.add(
    weightStackTower([0, 0, -0.58], 0, palette, {
      height: 1.56,
      numPlates: 12,
      liftedCount: 5,
      liftGap: 0.07,
    }),
  );

  // Overhead boom & brace
  machine.add(
    boxTube([0, 1.53, -0.58], [0, 1.53, -0.1], 0.062, 0.062, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(boxTube([0, 1.04, -0.23], [0, 1.53, -0.26], 0.054, 0.054, frame, palette));
  machine.add(boxTube([0, 1.53, -0.12], [0, 1.44, -0.12], 0.056, 0.056, frame, palette));

  // Overhead pivot axle & rear crank arm for cable attachment
  machine.add(
    boxTube([-0.35, 1.44, -0.12], [0.35, 1.44, -0.12], 0.05, 0.05, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(boxTube([0, 1.44, -0.12], [0, 1.44, -0.25], 0.044, 0.044, frame, palette, { capEnd: true }));

  // Dual forward-pressing arms + horizontal chest-press handles
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.32, 1.44, -0.12], [s * 0.32, 0.85, 0.33], 0.048, 0.048, frame, palette, {
        capStart: true,
        capEnd: true,
      }),
    );
    machine.add(
      boxTube([s * 0.32, 0.86, 0.33], [s * 0.32, 0.76, 0.33], 0.048, 0.048, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      handleGrip(
        [s * 0.32, 0.78, 0.33],
        [s * 0.16, 0.78, 0.33],
        'straight',
        palette,
        { gripFracs: [0.5], sleeveLen: 0.12 },
      ),
    );
  }

  // Pulley & cable routing from weight stack top to press-arm crank
  machine.add(
    pulleyAndCable(
      [
        [0, 1.43, -0.58],
        [0, 1.48, -0.56],
        [0, 1.48, -0.18],
        [0, 1.44, -0.25],
      ],
      [1, 2],
      palette,
      { carabinerAtEnd: true },
    ),
  );

  root.add(machine);

  // Seated upright character pressing forward at ~60% extension
  rig.applyPose({
    pelvisPos: [0, 0.44, 0.02],
    pelvisPitchDeg: 0,
    torsoPitchDeg: -9.5,
    neckPitchDeg: 8,
    arms: {
      L: {
        target: [0.24, 0.78, 0.33],
        pole: [0.5, -0.25, -0.7],
        hand: { gripAxis: [-1, 0, 0], palmOutHint: [0, -0.3, 0.9], fingerCurl: 1.2 },
      },
      R: {
        target: [-0.24, 0.78, 0.33],
        pole: [-0.5, -0.25, -0.7],
        hand: { gripAxis: [-1, 0, 0], palmOutHint: [0, -0.3, 0.9], fingerCurl: 1.2 },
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
      yawDeg: -50,
      pitchDeg: 17,
      fovDeg: 30,
      target: [0, 0.66, -0.05],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [{ x: 0, z: -0.1, rx: 0.28, rz: 0.55, opacity: 0.12 }],
  };
}
