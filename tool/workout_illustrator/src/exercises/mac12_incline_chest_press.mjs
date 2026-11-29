import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  handleGrip,
  plateHornWithDiscs,
  rubberFoot,
  upholsteryPad,
} from '../machines/machine_parts.mjs';

export const meta = {
  id: 'mac12',
  slug: 'mac12_incline_chest_press',
  outputFilename: 'mac12_incline_chest_press.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_incline_chest_press';
  const frame = palette.steelFrame;

  // Twin base floor rails, 4 crossbars, and 4 rubber feet
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.34, 0.052, -0.82], [s * 0.34, 0.052, 0.64], 0.06, 0.06, frame, palette, {
        capStart: true,
        capEnd: true,
      }),
    );
  }
  machine.add(boxTube([-0.38, 0.052, 0.62], [0.38, 0.052, 0.62], 0.058, 0.058, frame, palette));
  machine.add(boxTube([-0.38, 0.052, -0.8], [0.38, 0.052, -0.8], 0.058, 0.058, frame, palette));
  machine.add(boxTube([-0.34, 0.052, -0.54], [0.34, 0.052, -0.54], 0.056, 0.056, frame, palette));
  machine.add(boxTube([-0.34, 0.052, -0.06], [0.34, 0.052, -0.06], 0.056, 0.056, frame, palette));
  machine.add(rubberFoot(-0.38, 0.62, palette));
  machine.add(rubberFoot(0.38, 0.62, palette));
  machine.add(rubberFoot(-0.38, -0.8, palette));
  machine.add(rubberFoot(0.38, -0.8, palette));

  // Seat post & slightly tilted seat pad
  machine.add(boxTube([0, 0.052, -0.06], [0, 0.3, -0.06], 0.058, 0.058, frame, palette));
  machine.add(
    upholsteryPad(
      [0, 0.315, -0.04],
      [0, 0.996, -0.087],
      [0, -0.087, -0.996],
      0.38,
      0.32,
      0.07,
      palette,
    ),
  );

  // 45-degree reclined backrest spine & pad
  machine.add(boxTube([0, 0.26, -0.06], [0, 0.26, -0.18], 0.056, 0.056, frame, palette));
  machine.add(
    boxTube([0, 0.26, -0.18], [0, 0.68, -0.6], 0.056, 0.056, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(boxTube([0, 0.66, -0.54], [0, 0.66, -0.6], 0.054, 0.054, frame, palette));
  machine.add(
    upholsteryPad(
      [0, 0.47, -0.3],
      [0, 0.7071, 0.7071],
      [0, 0.7071, -0.7071],
      0.34,
      0.54,
      0.075,
      palette,
    ),
  );

  // Twin rear pivot uprights, gussets, crossbeam & main pivot axle
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.34, 0.052, -0.54], [s * 0.34, 0.72, -0.54], 0.058, 0.058, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      boxTube([s * 0.34, 0.68, -0.54], [s * 0.34, 0.052, -0.8], 0.052, 0.052, frame, palette),
    );
  }
  machine.add(boxTube([-0.34, 0.66, -0.54], [0.34, 0.66, -0.54], 0.054, 0.054, frame, palette));
  machine.add(
    boxTube([-0.47, 0.68, -0.54], [0.47, 0.68, -0.54], 0.05, 0.05, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );

  // Upward-angled converging press arms, pronated handles, rear weight arms & plate horns
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.45, 0.68, -0.54], [s * 0.36, 0.99, 0.0], 0.048, 0.048, frame, palette, {
        capStart: true,
        capEnd: true,
      }),
    );
    machine.add(
      handleGrip([s * 0.36, 0.99, 0.0], [s * 0.14, 0.99, 0.0], 'straight', palette, {
        gripFracs: [0.64],
        sleeveLen: 0.11,
      }),
    );
    machine.add(
      boxTube([s * 0.45, 0.68, -0.54], [s * 0.45, 0.78, -0.78], 0.048, 0.048, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      plateHornWithDiscs(
        [s * 0.475, 0.78, -0.78],
        [s, 0, 0],
        0.25,
        [
          { radius: 0.2, thickness: 0.055 },
          { radius: 0.2, thickness: 0.055 },
        ],
        palette,
      ),
    );
  }

  root.add(machine);

  // Character reclined 45 deg on incline bench pressing upward
  rig.applyPose({
    hipHalfWidth: 0.115,
    pelvisPos: [0, 0.43, -0.07],
    pelvisPitchDeg: -36,
    pelvisYawDeg: 0,
    pelvisRollDeg: 0,
    torsoPitchDeg: -9,
    neckPitchDeg: 26,
    headPitchDeg: 8,
    arms: {
      L: {
        target: [0.22, 0.99, 0.0],
        pole: [0.5, -0.5, -0.55],
        hand: {
          gripAxis: [-1, 0, 0],
          palmOutHint: [0, -0.7, 0.71],
          fingerCurl: 1.2,
          thumbCurl: 0.65,
        },
      },
      R: {
        target: [-0.22, 0.99, 0.0],
        pole: [-0.5, -0.5, -0.55],
        hand: {
          gripAxis: [-1, 0, 0],
          palmOutHint: [0, -0.7, 0.71],
          fingerCurl: 1.2,
          thumbCurl: 0.65,
        },
      },
    },
    legs: {
      L: {
        ankle: [0.125, 0.09, 0.35],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
      R: {
        ankle: [-0.125, 0.09, 0.35],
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
      pitchDeg: 15,
      fovDeg: 30,
      target: [0, 0.56, -0.18],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
      bottomMarginPct: 0.045,
    },
    extraFloorDecals: [{ x: 0, z: -0.12, rx: 0.38, rz: 0.68, opacity: 0.11 }],
  };
}
