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
  id: 'mac29',
  slug: 'mac29_back_extension',
  outputFilename: 'mac29_back_extension.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_back_extension';
  const frame = palette.steelFrame;

  // Base rail, front crossbar, side tower branch & 3 rubber feet
  machine.add(
    boxTube([0, 0.052, -0.44], [0, 0.052, 0.62], 0.06, 0.06, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([-0.28, 0.052, 0.58], [0.28, 0.052, 0.58], 0.058, 0.058, frame, palette),
  );
  machine.add(
    boxTube([0, 0.052, -0.24], [0.64, 0.052, -0.24], 0.056, 0.056, frame, palette),
  );
  machine.add(
    boxTube([0.64, 0.052, -0.24], [0.64, 0.052, -0.02], 0.056, 0.056, frame, palette),
  );
  machine.add(rubberFoot(-0.28, 0.58, palette));
  machine.add(rubberFoot(0.28, 0.58, palette));
  machine.add(rubberFoot(0, -0.42, palette));

  // Seat post & pad
  machine.add(
    boxTube([0, 0.052, -0.02], [0, 0.33, -0.02], 0.058, 0.058, frame, palette),
  );
  machine.add(
    upholsteryPad(
      [0, 0.345, -0.02],
      [0, 1, 0],
      [0, 0, -1],
      0.38,
      0.34,
      0.07,
      palette,
    ),
  );

  // Angled front footplate & support strut
  machine.add(
    boxTube([0, 0.052, 0.54], [0, 0.2, 0.52], 0.052, 0.052, frame, palette),
  );
  machine.add(
    upholsteryPad(
      [0, 0.222, 0.492],
      [0, 0.64, -0.77],
      [0, 0.77, 0.64],
      0.44,
      0.26,
      0.055,
      palette,
      { isFootplate: true },
    ),
  );

  // Side seat handles (widened to ±0.28 with uprights behind grips) & connected lap restraint
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.16, 0.32, -0.02], [s * 0.28, 0.32, -0.02], 0.038, 0.038, frame, palette),
    );
    machine.add(
      boxTube([s * 0.28, 0.32, -0.02], [s * 0.28, 0.42, -0.02], 0.038, 0.038, frame, palette),
    );
    machine.add(
      handleGrip(
        [s * 0.28, 0.42, -0.02],
        [s * 0.28, 0.42, 0.19],
        'dualStub',
        palette,
        { gripFracs: [0.65], sleeveLen: 0.11 },
      ),
    );
  }
  machine.add(
    boxTube([0, 0.052, 0.22], [-0.24, 0.052, 0.22], 0.04, 0.04, frame, palette),
  );
  machine.add(
    boxTube([-0.24, 0.052, 0.22], [-0.24, 0.605, 0.22], 0.036, 0.036, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([-0.24, 0.605, 0.22], [-0.24, 0.605, 0.16], 0.034, 0.034, frame, palette),
  );
  machine.add(
    boxTube([-0.24, 0.605, 0.16], [-0.14, 0.605, 0.16], 0.034, 0.034, frame, palette),
  );
  machine.add(
    upholsteryPad(
      [0, 0.605, 0.16],
      [0, -0.82, 0.57],
      [0, 0.57, 0.82],
      0.36,
      0.08,
      0.05,
      palette,
      { noBacking: true },
    ),
  );

  // Low/rear pivot axle (clear of shorts/abdomen), outboard +X cam & rear upper-back roller pad
  machine.add(
    boxTube([0, 0.052, -0.16], [0, 0.345, -0.16], 0.052, 0.052, frame, palette),
  );
  machine.add(
    boxTube([0, 0.345, -0.16], [0.37, 0.345, -0.16], 0.048, 0.048, frame, palette, {
      capEnd: true,
    }),
  );
  const cam = buildWeightDisc(0.11, 0.03, palette);
  cam.rotation.z = Math.PI / 2;
  cam.position.set(0.35, 0.345, -0.16);
  machine.add(cam);

  machine.add(
    boxTube([0.35, 0.345, -0.16], [0.29, 0.72, -0.265], 0.046, 0.046, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(
    rollerPad([-0.21, 0.72, -0.265], [0.29, 0.72, -0.265], 0.058, palette),
  );

  // Side (+X) weight stack tower & lower pulley cable routing (0.22 m clear of tower stack)
  machine.add(
    weightStackTower([0.64, 0, -0.02], 0, palette, {
      height: 1.48,
      numPlates: 12,
      liftedCount: 5,
      liftGap: 0.07,
    }),
  );
  machine.add(
    boxTube([0.35, 0.052, -0.24], [0.35, 0.16, -0.24], 0.04, 0.04, frame, palette),
  );
  machine.add(
    boxTube([0.64, 0.052, -0.24], [0.64, 0.16, -0.24], 0.04, 0.04, frame, palette),
  );
  machine.add(
    boxTube([0.64, 1.45, -0.02], [0.64, 1.45, -0.26], 0.048, 0.048, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(
    pulleyAndCable(
      [
        [0.35, 0.245, -0.16],
        [0.35, 0.16, -0.24],
        [0.64, 0.16, -0.24],
        [0.64, 1.4, -0.24],
        [0.64, 1.4, -0.02],
        [0.64, 1.32, -0.02],
      ],
      [1, 2, 3, 4],
      palette,
    ),
  );

  root.add(machine);

  // Seated character extending torso 20 deg back against upper-back roller pad
  rig.applyPose({
    hipHalfWidth: 0.115,
    pelvisPos: [0, 0.44, -0.02],
    pelvisPitchDeg: 0,
    torsoPitchDeg: -20,
    neckPitchDeg: 14,
    headPitchDeg: 4,
    arms: {
      L: {
        target: [0.28, 0.42, 0.12],
        pole: [0.85, 0.0, -0.45],
        hand: {
          gripAxis: [0, 0, 1],
          palmOutHint: [-1, 0.2, 0],
          fingerCurl: 1.2,
        },
      },
      R: {
        target: [-0.28, 0.42, 0.12],
        pole: [-0.85, 0.0, -0.45],
        hand: {
          gripAxis: [0, 0, -1],
          palmOutHint: [1, 0.2, 0],
          fingerCurl: 1.2,
        },
      },
    },
    legs: {
      L: {
        ankle: [0.115, 0.264, 0.373],
        pole: [0, 0.5, 0.85],
        foot: { soleNormal: [0, 0.64, -0.77], toeDir: [0, 0.77, 0.64] },
      },
      R: {
        ankle: [-0.115, 0.264, 0.373],
        pole: [0, 0.5, 0.85],
        foot: { soleNormal: [0, 0.64, -0.77], toeDir: [0, 0.77, 0.64] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -56,
      pitchDeg: 15,
      fovDeg: 30,
      target: [0.16, 0.64, -0.02],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [{ x: 0.24, z: -0.04, rx: 0.34, rz: 0.44, opacity: 0.12 }],
  };
}
