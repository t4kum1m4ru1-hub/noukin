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
  id: 'mac27',
  slug: 'mac27_abdominal_crunch',
  outputFilename: 'mac27_abdominal_crunch.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_abdominal_crunch';
  const frame = palette.steelFrame;

  // Base spine & front foot crossbar with 2 rubber feet (ahead of toes)
  machine.add(boxTube([0, 0.052, -0.66], [0, 0.052, 0.54], 0.06, 0.06, frame, palette, { capEnd: true }));
  machine.add(boxTube([-0.28, 0.052, 0.52], [0.28, 0.052, 0.52], 0.058, 0.058, frame, palette));
  machine.add(rubberFoot(-0.28, 0.52, palette));
  machine.add(rubberFoot(0.28, 0.52, palette));

  // Seat pad & compact lower-back lumbar pad (leaves upper back clear to crunch forward)
  machine.add(
    upholsteryPad([0, 0.345, -0.02], [0, 1, 0], [0, 0, -1], 0.38, 0.34, 0.07, palette),
  );
  machine.add(boxTube([0, 0.052, -0.02], [0, 0.33, -0.02], 0.058, 0.058, frame, palette));
  machine.add(boxTube([0, 0.052, -0.22], [0, 0.64, -0.22], 0.054, 0.054, frame, palette, { capEnd: true }));
  machine.add(
    upholsteryPad([0, 0.54, -0.18], [0, 0, 1], [0, 1, 0], 0.3, 0.24, 0.07, palette),
  );

  // Rear weight stack tower
  machine.add(
    weightStackTower([0, 0, -0.58], 0, palette, {
      height: 1.48,
      numPlates: 12,
      liftedCount: 5,
      liftGap: 0.07,
    }),
  );

  // Twin overhead yoke uprights + grounded crossbar with rubber feet (braced back to tower)
  machine.add(boxTube([-0.22, 0.052, -0.24], [0.22, 0.052, -0.24], 0.054, 0.054, frame, palette));
  machine.add(rubberFoot(-0.22, -0.24, palette));
  machine.add(rubberFoot(0.22, -0.24, palette));
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.18, 0.052, -0.24], [s * 0.18, 1.26, -0.22], 0.054, 0.054, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      boxTube([s * 0.18, 1.26, -0.22], [s * 0.18, 1.42, -0.58], 0.048, 0.048, frame, palette),
    );
  }
  machine.add(
    boxTube([-0.42, 1.26, -0.22], [0.42, 1.26, -0.22], 0.048, 0.048, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(boxTube([0, 1.26, -0.22], [0, 1.26, -0.32], 0.044, 0.044, frame, palette, { capEnd: true }));

  // Wide overhead crunch yoke arms (x = +-0.40) + forward horizontal handles + chest pad brackets
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.4, 1.26, -0.22], [s * 0.4, 1.35, 0.06], 0.044, 0.044, frame, palette, {
        capStart: true,
      }),
    );
    machine.add(
      boxTube([s * 0.4, 1.35, 0.06], [s * 0.4, 1.02, 0.28], 0.044, 0.044, frame, palette),
    );
    machine.add(
      boxTube([s * 0.4, 1.02, 0.28], [s * 0.4, 0.59, 0.28], 0.044, 0.044, frame, palette, {
        capEnd: true,
      }),
    );
    // Forward-inward bracket to outer end of horizontal crunch handle (clear of arms & face)
    machine.add(
      boxTube([s * 0.4, 0.89, 0.28], [s * 0.35, 0.88, 0.4], 0.036, 0.036, frame, palette),
    );
    machine.add(
      handleGrip([s * 0.35, 0.88, 0.4], [s * 0.22, 0.88, 0.4], 'dualStub', palette, {
        gripFracs: [0.55],
        sleeveLen: 0.11,
      }),
    );
    // Lower side bracket connecting yoke cleanly into chest pad ends
    machine.add(
      boxTube([s * 0.4, 0.6, 0.28], [s * 0.16, 0.6, 0.23], 0.038, 0.038, frame, palette),
    );
  }

  // Charcoal-cushioned upper-chest crunch pad (noBacking so cushion faces camera & chest)
  machine.add(
    upholsteryPad(
      [0, 0.605, 0.22],
      [0, 0.34, 0.94],
      [0, 0.94, -0.34],
      0.34,
      0.14,
      0.065,
      palette,
      { noBacking: true },
    ),
  );

  // Cable from tower top to yoke crank
  machine.add(
    pulleyAndCable(
      [
        [0, 1.35, -0.58],
        [0, 1.43, -0.56],
        [0, 1.26, -0.32],
      ],
      [1],
      palette,
      { carabinerAtEnd: true },
    ),
  );

  root.add(machine);

  // Character flexing torso forward-downward 28 deg into chest pad, hands gripping forward handles
  rig.applyPose({
    pelvisPos: [0, 0.44, -0.02],
    pelvisPitchDeg: 0,
    torsoPitchDeg: 28,
    neckPitchDeg: 10,
    headPitchDeg: 6,
    arms: {
      L: {
        target: [0.28, 0.88, 0.4],
        pole: [0.2, -0.8, 0.5],
        hand: { gripAxis: [1, 0, 0], palmOutHint: [0, -0.3, -0.95], fingerCurl: 1.2 },
      },
      R: {
        target: [-0.28, 0.88, 0.4],
        pole: [-0.2, -0.8, 0.5],
        hand: { gripAxis: [1, 0, 0], palmOutHint: [0, -0.3, -0.95], fingerCurl: 1.2 },
      },
    },
    legs: {
      L: {
        ankle: [0.105, 0.09, 0.275],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
      R: {
        ankle: [-0.105, 0.09, 0.275],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -58,
      pitchDeg: 14,
      fovDeg: 30,
      target: [0, 0.68, -0.14],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [{ x: 0, z: -0.1, rx: 0.28, rz: 0.56, opacity: 0.12 }],
  };
}
