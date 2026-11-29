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
  id: 'mac17',
  slug: 'mac17_seated_row',
  outputFilename: 'mac17_seated_row.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_seated_row';
  const frame = palette.steelFrame;

  // Base spine & rear/mid crossbars with 4 rubber feet
  machine.add(
    boxTube([0, 0.052, -0.46], [0, 0.052, 1.0], 0.06, 0.06, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(boxTube([-0.26, 0.052, -0.44], [0.26, 0.052, -0.44], 0.058, 0.058, frame, palette));
  machine.add(rubberFoot(-0.26, -0.44, palette));
  machine.add(rubberFoot(0.26, -0.44, palette));

  machine.add(boxTube([-0.22, 0.052, 0.46], [0.22, 0.052, 0.46], 0.056, 0.056, frame, palette));
  machine.add(rubberFoot(-0.22, 0.46, palette));
  machine.add(rubberFoot(0.22, 0.46, palette));

  // Long horizontal bench
  machine.add(boxTube([0, 0.052, -0.34], [0, 0.33, -0.34], 0.058, 0.058, frame, palette));
  machine.add(boxTube([0, 0.052, 0.01], [0, 0.33, 0.01], 0.058, 0.058, frame, palette));
  machine.add(
    upholsteryPad([0, 0.345, -0.17], [0, 1, 0], [0, 0, -1], 0.36, 0.48, 0.07, palette),
  );

  // Twin angled footplates with open central cable channel
  for (const s of [-1, 1]) {
    machine.add(
      upholsteryPad(
        [s * 0.145, 0.2584, 0.4141],
        [0, 0.469, -0.883],
        [0, 0.883, 0.469],
        0.19,
        0.32,
        0.05,
        palette,
        { isFootplate: true },
      ),
    );
    machine.add(
      boxTube([s * 0.145, 0.052, 0.46], [s * 0.145, 0.243, 0.443], 0.048, 0.048, frame, palette),
    );
  }

  // Front weight stack tower, top pulley boom, low-pulley stanchion & cable
  machine.add(
    weightStackTower([0, 0, 0.88], 0, palette, {
      height: 1.54,
      numPlates: 12,
      liftedCount: 5,
      liftGap: 0.07,
    }),
  );
  machine.add(
    boxTube([0, 1.51, 0.88], [0, 1.51, 0.64], 0.056, 0.056, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([0, 0.052, 0.69], [0, 0.45, 0.69], 0.052, 0.052, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(boxTube([0, 0.44, 0.69], [0, 0.44, 0.66], 0.044, 0.044, frame, palette));
  machine.add(
    pulleyAndCable(
      [
        [0, 1.41, 0.88],
        [0, 1.47, 0.86],
        [0, 1.47, 0.66],
        [0, 0.44, 0.66],
        [0, 0.635, 0.12],
      ],
      [1, 2, 3],
      palette,
      { carabinerAtEnd: true },
    ),
  );

  // Close-grip V-handle
  for (const s of [-1, 1]) {
    machine.add(
      handleGrip([s * 0.08, 0.56, 0.04], [s * 0.08, 0.7, 0.04], 'dualStub', palette, {
        gripFracs: [0.5],
        sleeveLen: 0.12,
      }),
    );
    machine.add(
      boxTube([s * 0.08, 0.7, 0.04], [0, 0.65, 0.12], 0.018, 0.018, palette.satinMetal, palette),
    );
    machine.add(
      boxTube([s * 0.08, 0.56, 0.04], [0, 0.62, 0.12], 0.018, 0.018, palette.satinMetal, palette),
    );
  }
  machine.add(boxTube([0, 0.615, 0.12], [0, 0.655, 0.12], 0.028, 0.028, palette.satinMetal, palette));

  root.add(machine);

  // Seated on horizontal bench bracing feet on angled footplates and rowing V-handle toward abdomen
  rig.applyPose({
    hipHalfWidth: 0.12,
    pelvisPos: [0, 0.44, -0.23],
    pelvisPitchDeg: 0,
    torsoPitchDeg: -4,
    neckPitchDeg: 4,
    headPitchDeg: 0,
    arms: {
      L: {
        target: [0.08, 0.63, 0.04],
        pole: [0.95, -0.3, -0.6],
        hand: {
          gripAxis: [0, 1, 0],
          palmOutHint: [-0.95, 0.1, -0.25],
          fingerCurl: 1.2,
          thumbCurl: 0.65,
        },
      },
      R: {
        target: [-0.08, 0.63, 0.04],
        pole: [-0.95, -0.3, -0.6],
        hand: {
          gripAxis: [0, -1, 0],
          palmOutHint: [0.95, 0.1, -0.25],
          fingerCurl: 1.2,
          thumbCurl: 0.65,
        },
      },
    },
    legs: {
      L: {
        ankle: [0.145, 0.27, 0.29],
        pole: [0, 1, 0.3],
        foot: { soleNormal: [0, 0.469, -0.883], toeDir: [0, 0.883, 0.469] },
      },
      R: {
        ankle: [-0.145, 0.27, 0.29],
        pole: [0, 1, 0.3],
        foot: { soleNormal: [0, 0.469, -0.883], toeDir: [0, 0.883, 0.469] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -58,
      pitchDeg: 16,
      fovDeg: 30,
      target: [0, 0.62, 0.25],
      targetWidthPct: 0.88,
      targetHeightPct: 0.89,
      bottomMarginPct: 0.045,
    },
    extraFloorDecals: [{ x: 0, z: 0.22, rx: 0.26, rz: 0.65, opacity: 0.12 }],
  };
}
