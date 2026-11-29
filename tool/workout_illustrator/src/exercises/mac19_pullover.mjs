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
  id: 'mac19',
  slug: 'mac19_pullover',
  outputFilename: 'mac19_pullover.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_pullover';
  const frame = palette.steelFrame;

  // Base frame & 4 rubber feet
  machine.add(
    boxTube([0, 0.052, -0.74], [0, 0.052, 0.52], 0.06, 0.06, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(boxTube([-0.28, 0.052, 0.5], [0.28, 0.052, 0.5], 0.058, 0.058, frame, palette));
  machine.add(rubberFoot(-0.28, 0.5, palette));
  machine.add(rubberFoot(0.28, 0.5, palette));

  machine.add(boxTube([-0.36, 0.052, -0.24], [0.36, 0.052, -0.24], 0.056, 0.056, frame, palette));
  machine.add(rubberFoot(-0.36, -0.24, palette));
  machine.add(rubberFoot(0.36, -0.24, palette));

  // Seat, backrest & lap restraint belt
  machine.add(boxTube([0, 0.052, 0.04], [0, 0.33, 0.04], 0.058, 0.058, frame, palette));
  machine.add(
    upholsteryPad([0, 0.345, 0.04], [0, 1, 0], [0, 0, -1], 0.38, 0.34, 0.07, palette),
  );
  machine.add(
    boxTube([0, 0.052, -0.14], [0, 0.96, -0.22], 0.058, 0.058, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(
    upholsteryPad(
      [0, 0.69, -0.14],
      [0, 0.087, 0.996],
      [0, 0.996, -0.087],
      0.34,
      0.52,
      0.07,
      palette,
    ),
  );
  machine.add(
    upholsteryPad(
      [0, 0.525, 0.23],
      [0, -0.45, -0.89],
      [0, 0.89, -0.45],
      0.4,
      0.065,
      0.025,
      palette,
      { noBacking: true },
    ),
  );
  machine.add(boxTube([0, 0.28, 0.04], [0, 0.315, 0.23], 0.04, 0.04, frame, palette));
  machine.add(boxTube([-0.245, 0.315, 0.23], [0.245, 0.315, 0.23], 0.032, 0.032, frame, palette));
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.235, 0.315, 0.23], [s * 0.235, 0.48, 0.23], 0.022, 0.022, palette.upholstery, palette),
    );
    machine.add(
      boxTube([s * 0.235, 0.48, 0.23], [s * 0.2, 0.525, 0.23], 0.022, 0.022, palette.upholstery, palette),
    );
  }

  // Rear weight stack, cam stanchions, overhead axle & cam wheel
  machine.add(
    weightStackTower([0, 0, -0.66], 0, palette, {
      height: 1.56,
      numPlates: 12,
      liftedCount: 5,
      liftGap: 0.07,
    }),
  );
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.32, 0.052, -0.24], [s * 0.32, 1.12, -0.24], 0.054, 0.054, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(boxTube([s * 0.32, 1.12, -0.24], [s * 0.24, 1.48, -0.66], 0.05, 0.05, frame, palette));
  }
  machine.add(
    boxTube([-0.4, 1.12, -0.24], [0.4, 1.12, -0.24], 0.05, 0.05, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );

  const cam = buildWeightDisc(0.145, 0.036, palette);
  cam.rotation.z = Math.PI / 2;
  cam.position.set(-0.35, 1.12, -0.24);
  machine.add(cam);

  // Lower pulley supports, header boom & cable routing clear of weight stack
  machine.add(boxTube([-0.35, 0.052, -0.24], [-0.35, 0.052, -0.42], 0.044, 0.044, frame, palette));
  machine.add(boxTube([-0.35, 0.052, -0.42], [0, 0.052, -0.48], 0.044, 0.044, frame, palette));
  machine.add(boxTube([-0.35, 0.052, -0.42], [-0.35, 0.16, -0.42], 0.04, 0.04, frame, palette));
  machine.add(boxTube([0, 0.052, -0.48], [0, 0.16, -0.48], 0.04, 0.04, frame, palette));
  machine.add(
    boxTube([0, 1.53, -0.66], [0, 1.53, -0.46], 0.054, 0.054, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(
    pulleyAndCable(
      [
        [-0.35, 1.0, -0.24],
        [-0.35, 0.16, -0.42],
        [0, 0.16, -0.48],
        [0, 1.48, -0.48],
        [0, 1.48, -0.66],
        [0, 1.43, -0.66],
      ],
      [1, 2, 3, 4],
      palette,
      { cableRadius: 0.008 },
    ),
  );

  // Overhead swing arms, twin under-elbow roller pads & cross-bar handle
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.38, 1.12, -0.24], [s * 0.38, 1.2, 0.08], 0.044, 0.044, frame, palette, {
        capStart: true,
      }),
    );
    machine.add(boxTube([s * 0.38, 1.2, 0.08], [s * 0.38, 0.93, 0.33], 0.044, 0.044, frame, palette));
    machine.add(
      boxTube([s * 0.38, 0.93, 0.33], [s * 0.38, 0.635, 0.246], 0.044, 0.044, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(boxTube([s * 0.38, 0.93, 0.33], [s * 0.3, 0.93, 0.33], 0.036, 0.036, frame, palette));
    machine.add(
      boxTube([s * 0.38, 0.635, 0.246], [s * 0.33, 0.635, 0.246], 0.036, 0.036, frame, palette),
    );
    machine.add(rollerPad([s * 0.18, 0.635, 0.246], [s * 0.33, 0.635, 0.246], 0.048, palette));
  }
  machine.add(
    handleGrip([-0.3, 0.93, 0.33], [0.3, 0.93, 0.33], 'straight', palette, {
      gripFracs: [0.117, 0.883],
      sleeveLen: 0.12,
    }),
  );

  root.add(machine);

  // Seated with elbows resting on roller pads and hands gripping pullover bar
  rig.applyPose({
    hipHalfWidth: 0.11,
    pelvisPos: [0, 0.44, 0.04],
    pelvisPitchDeg: 0,
    torsoPitchDeg: -5,
    neckPitchDeg: 5,
    headPitchDeg: 0,
    arms: {
      L: {
        target: [0.23, 0.93, 0.33],
        pole: [0.15, -0.55, 0.85],
        hand: {
          gripAxis: [-1, 0, 0],
          palmOutHint: [0, 0.2, 0.98],
          fingerCurl: 1.2,
          thumbCurl: 0.65,
        },
      },
      R: {
        target: [-0.23, 0.93, 0.33],
        pole: [-0.15, -0.55, 0.85],
        hand: {
          gripAxis: [-1, 0, 0],
          palmOutHint: [0, 0.2, 0.98],
          fingerCurl: 1.2,
          thumbCurl: 0.65,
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
      yawDeg: -52,
      pitchDeg: 18,
      fovDeg: 30,
      target: [0, 0.72, -0.14],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
      bottomMarginPct: 0.045,
    },
    extraFloorDecals: [{ x: 0, z: -0.12, rx: 0.32, rz: 0.6, opacity: 0.12 }],
  };
}
