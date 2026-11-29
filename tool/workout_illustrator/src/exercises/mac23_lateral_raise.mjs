import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  handleGrip,
  pulleyAndCable,
  rollerPad,
  rubberFoot,
  upholsteryPad,
  weightStackTower,
} from '../machines/machine_parts.mjs';

export const meta = {
  id: 'mac23',
  slug: 'mac23_lateral_raise',
  outputFilename: 'mac23_lateral_raise.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_lateral_raise';
  const frame = palette.steelFrame;

  // Base spine & front T-bar with 2 rubber feet
  machine.add(
    boxTube([0, 0.052, -0.68], [0, 0.052, 0.52], 0.06, 0.06, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([-0.28, 0.052, 0.5], [0.28, 0.052, 0.5], 0.058, 0.058, frame, palette),
  );
  machine.add(rubberFoot(-0.28, 0.5, palette));
  machine.add(rubberFoot(0.28, 0.5, palette));

  // Seat post & pad
  machine.add(
    boxTube([0, 0.052, 0.02], [0, 0.33, 0.02], 0.058, 0.058, frame, palette),
  );
  machine.add(
    upholsteryPad(
      [0, 0.345, 0.02],
      [0, 1, 0],
      [0, 0, -1],
      0.38,
      0.34,
      0.07,
      palette,
    ),
  );

  // Backrest post & pad (angled 6 deg back)
  machine.add(
    boxTube([0, 0.052, -0.16], [0, 1.02, -0.24], 0.058, 0.058, frame, palette),
  );
  machine.add(
    upholsteryPad(
      [0, 0.68, -0.165],
      [0, 0.105, 0.994],
      [0, 0.994, -0.105],
      0.32,
      0.52,
      0.072,
      palette,
    ),
  );

  // Rear weight stack tower
  machine.add(
    weightStackTower([0, 0, -0.6], 0, palette, {
      height: 1.54,
      numPlates: 12,
      liftedCount: 5,
      liftGap: 0.07,
    }),
  );

  // Overhead cable boom, brace & rear shoulder-level pivot crossbar
  machine.add(
    boxTube([0, 1.51, -0.6], [0, 1.51, -0.26], 0.06, 0.06, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([0, 1.02, -0.24], [0, 1.51, -0.26], 0.054, 0.054, frame, palette),
  );
  machine.add(
    boxTube([-0.56, 0.9, -0.24], [0.56, 0.9, -0.24], 0.048, 0.048, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([0, 0.9, -0.24], [0, 0.9, -0.34], 0.044, 0.044, frame, palette, {
      capEnd: true,
    }),
  );

  // Side lateral-raise lever arms, forearm roller pads & horizontal handles
  for (const s of [-1, 1]) {
    machine.add(
      boxTube(
        [s * 0.55, 0.9, -0.24],
        [s * 0.55, 0.87, 0.125],
        0.042,
        0.042,
        frame,
        palette,
        { capStart: true },
      ),
    );
    machine.add(
      boxTube(
        [s * 0.55, 0.87, 0.125],
        [s * 0.55, 0.76, 0.23],
        0.042,
        0.042,
        frame,
        palette,
        { capEnd: true },
      ),
    );
    machine.add(
      boxTube(
        [s * 0.55, 0.87, 0.125],
        [s * 0.46, 0.87, 0.125],
        0.034,
        0.034,
        frame,
        palette,
      ),
    );
    machine.add(
      rollerPad([s * 0.46, 0.87, 0.06], [s * 0.46, 0.87, 0.19], 0.05, palette),
    );
    machine.add(
      handleGrip(
        [s * 0.55, 0.76, 0.23],
        [s * 0.4, 0.76, 0.23],
        'straight',
        palette,
        { gripFracs: [0.6], sleeveLen: 0.1 },
      ),
    );
  }

  // Pulley & cable routing from tower top to rear pivot crank
  machine.add(
    pulleyAndCable(
      [
        [0, 1.41, -0.6],
        [0, 1.46, -0.58],
        [0, 1.46, -0.28],
        [0, 0.9, -0.28],
      ],
      [1, 2],
      palette,
      { carabinerAtEnd: true },
    ),
  );

  root.add(machine);

  // Seated character raising arms laterally with forearms under roller pads
  rig.applyPose({
    pelvisPos: [0, 0.44, 0.02],
    pelvisPitchDeg: 0,
    torsoPitchDeg: -6,
    neckPitchDeg: 5,
    arms: {
      L: {
        target: [0.46, 0.76, 0.23],
        pole: [0.95, -0.1, -0.2],
        hand: {
          gripAxis: [-1, 0, 0],
          palmOutHint: [0, -1, 0],
          fingerCurl: 1.2,
        },
      },
      R: {
        target: [-0.46, 0.76, 0.23],
        pole: [-0.95, -0.1, -0.2],
        hand: {
          gripAxis: [-1, 0, 0],
          palmOutHint: [0, -1, 0],
          fingerCurl: 1.2,
        },
      },
    },
    legs: {
      L: {
        ankle: [0.115, 0.09, 0.3],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
      R: {
        ankle: [-0.115, 0.09, 0.3],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -42,
      pitchDeg: 18,
      fovDeg: 30,
      target: [0, 0.68, -0.08],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [{ x: 0, z: -0.1, rx: 0.28, rz: 0.56, opacity: 0.12 }],
  };
}
