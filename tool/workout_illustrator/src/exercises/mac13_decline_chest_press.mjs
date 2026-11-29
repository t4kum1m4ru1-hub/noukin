import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  handleGrip,
  plateHornWithDiscs,
  rubberFoot,
  upholsteryPad,
} from '../machines/machine_parts.mjs';

export const meta = {
  id: 'mac13',
  slug: 'mac13_decline_chest_press',
  outputFilename: 'mac13_decline_chest_press.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_decline_chest_press';
  const frame = palette.steelFrame;

  // Wide twin base rails, central spine, 4 crossbars & 4 rubber feet
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.47, 0.052, -0.62], [s * 0.47, 0.052, 0.52], 0.06, 0.06, frame, palette, {
        capStart: true,
        capEnd: true,
      }),
    );
  }
  machine.add(boxTube([0, 0.052, -0.26], [0, 0.052, 0.5], 0.058, 0.058, frame, palette));
  machine.add(boxTube([-0.51, 0.052, 0.5], [0.51, 0.052, 0.5], 0.058, 0.058, frame, palette));
  machine.add(boxTube([-0.51, 0.052, -0.6], [0.51, 0.052, -0.6], 0.058, 0.058, frame, palette));
  machine.add(boxTube([-0.47, 0.052, -0.26], [0.47, 0.052, -0.26], 0.056, 0.056, frame, palette));
  machine.add(boxTube([-0.47, 0.052, 0.0], [0.47, 0.052, 0.0], 0.056, 0.056, frame, palette));
  machine.add(rubberFoot(-0.51, 0.5, palette));
  machine.add(rubberFoot(0.51, 0.5, palette));
  machine.add(rubberFoot(-0.51, -0.6, palette));
  machine.add(rubberFoot(0.51, -0.6, palette));

  // Seat post, seat pad & forward-supporting backrest
  machine.add(boxTube([0, 0.052, 0.0], [0, 0.34, 0.0], 0.058, 0.058, frame, palette));
  machine.add(
    upholsteryPad([0, 0.36, 0.0], [0, 1, 0], [0, 0, -1], 0.38, 0.34, 0.07, palette),
  );
  machine.add(
    boxTube([0, 0.052, -0.175], [0, 0.94, -0.16], 0.056, 0.056, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(boxTube([0, 0.78, -0.26], [0, 0.78, -0.165], 0.052, 0.052, frame, palette));
  machine.add(
    upholsteryPad(
      [0, 0.68, -0.135],
      [0, -0.03, 0.9995],
      [0, 0.9995, 0.03],
      0.32,
      0.5,
      0.07,
      palette,
    ),
  );

  // Mid-height crossbeam & wide twin outer pivot towers with downward-forward converging lever arms
  machine.add(boxTube([-0.47, 0.78, -0.26], [0.47, 0.78, -0.26], 0.054, 0.054, frame, palette));
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.47, 0.052, -0.26], [s * 0.47, 1.18, -0.26], 0.058, 0.058, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      boxTube([s * 0.47, 0.88, -0.26], [s * 0.47, 0.052, -0.6], 0.052, 0.052, frame, palette),
    );
    machine.add(
      boxTube([s * 0.44, 1.12, -0.26], [s * 0.55, 1.12, -0.26], 0.05, 0.05, frame, palette, {
        capStart: true,
        capEnd: true,
      }),
    );
    machine.add(
      boxTube([s * 0.53, 1.12, -0.26], [s * 0.49, 0.79, 0.11], 0.046, 0.046, frame, palette, {
        capStart: true,
      }),
    );
    machine.add(
      boxTube([s * 0.49, 0.79, 0.11], [s * 0.37, 0.64, 0.37], 0.046, 0.046, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      handleGrip([s * 0.37, 0.64, 0.37], [s * 0.14, 0.64, 0.37], 'straight', palette, {
        gripFracs: [0.65],
        sleeveLen: 0.11,
      }),
    );
    machine.add(
      boxTube([s * 0.53, 1.12, -0.26], [s * 0.53, 0.86, -0.54], 0.046, 0.046, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      plateHornWithDiscs(
        [s * 0.555, 0.86, -0.54],
        [s, 0, 0],
        0.24,
        [
          { radius: 0.2, thickness: 0.055 },
          { radius: 0.18, thickness: 0.05 },
        ],
        palette,
      ),
    );
  }

  root.add(machine);

  // Seated character pressing downward and forward at lower-chest height
  rig.applyPose({
    hipHalfWidth: 0.115,
    pelvisPos: [0, 0.455, -0.01],
    pelvisPitchDeg: 0,
    pelvisYawDeg: 0,
    pelvisRollDeg: 0,
    torsoPitchDeg: 5,
    neckPitchDeg: -4,
    headPitchDeg: 2,
    arms: {
      L: {
        target: [0.22, 0.64, 0.37],
        pole: [0.5, 0.25, -0.8],
        hand: {
          gripAxis: [-1, 0, 0],
          palmOutHint: [0, -0.42, 0.91],
          fingerCurl: 1.2,
          thumbCurl: 0.65,
        },
      },
      R: {
        target: [-0.22, 0.64, 0.37],
        pole: [-0.5, 0.25, -0.8],
        hand: {
          gripAxis: [-1, 0, 0],
          palmOutHint: [0, -0.42, 0.91],
          fingerCurl: 1.2,
          thumbCurl: 0.65,
        },
      },
    },
    legs: {
      L: {
        ankle: [0.125, 0.09, 0.25],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
      R: {
        ankle: [-0.125, 0.09, 0.25],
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
      target: [0, 0.62, -0.08],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
      bottomMarginPct: 0.045,
    },
    extraFloorDecals: [{ x: 0, z: -0.05, rx: 0.48, rz: 0.56, opacity: 0.11 }],
  };
}
