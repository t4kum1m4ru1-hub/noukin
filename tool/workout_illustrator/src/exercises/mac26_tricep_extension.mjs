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
  id: 'mac26',
  slug: 'mac26_tricep_extension',
  outputFilename: 'mac26_tricep_extension.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_tricep_extension';
  const frame = palette.steelFrame;

  // Base spine & front T-bar with 2 rubber feet (ahead of toes)
  machine.add(
    boxTube([0, 0.052, -0.66], [0, 0.052, 0.54], 0.06, 0.06, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([-0.28, 0.052, 0.52], [0.28, 0.052, 0.52], 0.058, 0.058, frame, palette),
  );
  machine.add(rubberFoot(-0.28, 0.52, palette));
  machine.add(rubberFoot(0.28, 0.52, palette));

  // Seat post & pad
  machine.add(
    boxTube([0, 0.052, -0.04], [0, 0.33, -0.04], 0.058, 0.058, frame, palette),
  );
  machine.add(
    upholsteryPad(
      [0, 0.345, -0.04],
      [0, 1, 0],
      [0, 0, -1],
      0.38,
      0.34,
      0.07,
      palette,
    ),
  );

  // Backrest column & pad
  machine.add(
    boxTube([0, 0.052, -0.22], [0, 1.02, -0.22], 0.056, 0.056, frame, palette),
  );
  machine.add(
    upholsteryPad(
      [0, 0.68, -0.175],
      [0, 0, 1],
      [0, 1, 0],
      0.32,
      0.48,
      0.07,
      palette,
    ),
  );

  // Front angled stanchion & forward elbow-support cushion
  machine.add(
    boxTube([0, 0.052, 0.36], [0, 0.52, 0.16], 0.054, 0.054, frame, palette),
  );
  machine.add(
    upholsteryPad(
      [0, 0.5572, 0.1678],
      [0, 0.96, 0.28],
      [0, 0.28, -0.96],
      0.48,
      0.15,
      0.064,
      palette,
    ),
  );

  // Rear weight stack tower & overhead frame brace
  machine.add(
    weightStackTower([0, 0, -0.58], 0, palette, {
      height: 1.54,
      numPlates: 12,
      liftedCount: 5,
      liftGap: 0.07,
    }),
  );
  machine.add(
    boxTube([0, 1.51, -0.58], [0, 1.51, -0.2], 0.06, 0.06, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([0, 1.02, -0.22], [0, 1.51, -0.26], 0.052, 0.052, frame, palette),
  );

  // Elbow-level pivot axle, side cam disc, twin outer lever arms & tricep press bar
  machine.add(
    boxTube([-0.28, 0.55, 0.18], [0.28, 0.55, 0.18], 0.046, 0.046, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.26, 0.55, 0.18], [s * 0.26, 0.58, 0.39], 0.042, 0.042, frame, palette, {
        capEnd: true,
      }),
    );
  }
  machine.add(
    handleGrip([-0.26, 0.58, 0.39], [0.26, 0.58, 0.39], 'straight', palette, {
      gripFracs: [0.19, 0.81],
      sleeveLen: 0.12,
    }),
  );

  const cam = buildWeightDisc(0.11, 0.03, palette);
  cam.rotation.z = Math.PI / 2;
  cam.position.set(0.28, 0.55, 0.18);
  machine.add(cam);

  // Lower pulley uprights & cable routing (guide pulleys >= 0.20 m clear of tower)
  machine.add(
    boxTube([0.28, 0.052, -0.22], [0.28, 0.16, -0.22], 0.04, 0.04, frame, palette),
  );
  machine.add(
    boxTube([0, 0.052, -0.38], [0, 0.16, -0.38], 0.04, 0.04, frame, palette),
  );
  machine.add(
    pulleyAndCable(
      [
        [0.28, 0.45, 0.18],
        [0.28, 0.16, -0.22],
        [0.0, 0.16, -0.38],
        [0.0, 1.46, -0.38],
        [0.0, 1.46, -0.58],
        [0.0, 1.38, -0.58],
      ],
      [1, 2, 3, 4],
      palette,
    ),
  );

  root.add(machine);

  // Seated character with elbows braced on pad, pushing tricep bar forward-downward
  rig.applyPose({
    hipHalfWidth: 0.12,
    pelvisPos: [0, 0.44, -0.04],
    pelvisPitchDeg: 0,
    torsoPitchDeg: 10,
    neckPitchDeg: -6,
    arms: {
      L: {
        target: [0.16, 0.58, 0.39],
        pole: [-0.14, -0.55, 0.75],
        hand: {
          gripAxis: [-1, 0, 0],
          palmOutHint: [0, -0.76, -0.65],
          fingerCurl: 1.2,
        },
      },
      R: {
        target: [-0.16, 0.58, 0.39],
        pole: [0.14, -0.55, 0.75],
        hand: {
          gripAxis: [-1, 0, 0],
          palmOutHint: [0, -0.76, -0.65],
          fingerCurl: 1.2,
        },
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
      yawDeg: -54,
      pitchDeg: 16,
      fovDeg: 30,
      target: [0, 0.66, -0.05],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [{ x: 0, z: -0.08, rx: 0.28, rz: 0.54, opacity: 0.12 }],
  };
}
