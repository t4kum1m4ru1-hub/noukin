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
  id: 'mac14',
  slug: 'mac14_pec_fly',
  outputFilename: 'mac14_pec_fly.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_pec_fly';
  const frame = palette.steelFrame;

  // Base spine, front T-bar & 2 rubber feet
  machine.add(
    boxTube([0, 0.052, -0.66], [0, 0.052, 0.56], 0.06, 0.06, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(boxTube([-0.3, 0.052, 0.54], [0.3, 0.052, 0.54], 0.058, 0.058, frame, palette));
  machine.add(rubberFoot(-0.3, 0.54, palette));
  machine.add(rubberFoot(0.3, 0.54, palette));

  // Seat post, seat pad & tall backrest column rising to overhead boom
  machine.add(boxTube([0, 0.052, 0.03], [0, 0.33, 0.03], 0.058, 0.058, frame, palette));
  machine.add(
    upholsteryPad([0, 0.345, 0.03], [0, 1, 0], [0, 0, -1], 0.38, 0.34, 0.07, palette),
  );
  machine.add(boxTube([0, 0.052, -0.21], [0, 1.12, -0.24], 0.058, 0.058, frame, palette));
  machine.add(boxTube([0, 1.12, -0.24], [0, 1.65, -0.26], 0.054, 0.054, frame, palette));
  machine.add(boxTube([0, 0.68, -0.227], [0, 0.68, -0.145], 0.052, 0.052, frame, palette));
  machine.add(
    upholsteryPad(
      [0, 0.68, -0.115],
      [0, 0.03, 0.9995],
      [0, 0.9995, -0.03],
      0.28,
      0.48,
      0.075,
      palette,
    ),
  );

  // Rear weight stack tower & overhead boom
  machine.add(
    weightStackTower([0, 0, -0.58], 0, palette, {
      height: 1.68,
      numPlates: 12,
      liftedCount: 6,
      liftGap: 0.07,
    }),
  );
  machine.add(
    boxTube([0, 1.65, -0.58], [0, 1.65, -0.06], 0.062, 0.062, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );

  // Overhead pivot drop, cross-axle & rear crank
  machine.add(boxTube([0, 1.65, -0.08], [0, 1.56, -0.08], 0.056, 0.056, frame, palette));
  machine.add(
    boxTube([-0.2, 1.56, -0.08], [0.2, 1.56, -0.08], 0.05, 0.05, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([0, 1.56, -0.08], [0, 1.56, -0.22], 0.044, 0.044, frame, palette, {
      capEnd: true,
    }),
  );

  // Twin overhead cam discs, wide sweeping fly arms, outer drop arms & vertical handles
  for (const s of [-1, 1]) {
    const camDisc = buildWeightDisc(0.11, 0.024, palette);
    camDisc.position.set(s * 0.14, 1.56, -0.08);
    machine.add(camDisc);

    machine.add(
      boxTube([s * 0.14, 1.56, -0.08], [s * 0.53, 1.52, 0.2], 0.044, 0.044, frame, palette, {
        capStart: true,
        capEnd: true,
      }),
    );
    machine.add(
      boxTube([s * 0.53, 1.52, 0.2], [s * 0.53, 0.95, 0.31], 0.044, 0.044, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      boxTube([s * 0.53, 0.95, 0.31], [s * 0.35, 0.95, 0.31], 0.038, 0.038, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      handleGrip([s * 0.35, 0.95, 0.31], [s * 0.35, 0.71, 0.31], 'straight', palette, {
        gripFracs: [0.52],
        sleeveLen: 0.14,
      }),
    );
  }

  // Top pulleys & cable routing from weight stack to overhead crank
  machine.add(
    pulleyAndCable(
      [
        [0, 1.55, -0.58],
        [0, 1.6, -0.56],
        [0, 1.6, -0.18],
        [0, 1.56, -0.22],
      ],
      [1, 2],
      palette,
      { carabinerAtEnd: true },
    ),
  );

  root.add(machine);

  // Upright seated pose gripping vertical fly handles with semi-bent wide elbows
  rig.applyPose({
    hipHalfWidth: 0.11,
    pelvisPos: [0, 0.44, 0.03],
    pelvisPitchDeg: 0,
    pelvisYawDeg: 0,
    pelvisRollDeg: 0,
    torsoPitchDeg: -2,
    neckPitchDeg: 2,
    headPitchDeg: 0,
    arms: {
      L: {
        target: [0.35, 0.825, 0.31],
        pole: [0.9, -0.05, -0.35],
        hand: {
          gripAxis: [0, 1, 0],
          palmOutHint: [-0.95, 0, -0.3],
          fingerCurl: 1.2,
          thumbCurl: 0.65,
        },
      },
      R: {
        target: [-0.35, 0.825, 0.31],
        pole: [-0.9, -0.05, -0.35],
        hand: {
          gripAxis: [0, -1, 0],
          palmOutHint: [0.95, 0, -0.3],
          fingerCurl: 1.2,
          thumbCurl: 0.65,
        },
      },
    },
    legs: {
      L: {
        ankle: [0.115, 0.09, 0.29],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
      R: {
        ankle: [-0.115, 0.09, 0.29],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -44,
      pitchDeg: 16,
      fovDeg: 30,
      target: [0, 0.72, -0.06],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
      bottomMarginPct: 0.045,
    },
    extraFloorDecals: [{ x: 0, z: -0.1, rx: 0.28, rz: 0.55, opacity: 0.12 }],
  };
}
