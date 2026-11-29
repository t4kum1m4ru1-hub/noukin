import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  handleGrip,
  plateHornWithDiscs,
  rubberFoot,
  upholsteryPad,
} from '../machines/machine_parts.mjs';

export const meta = {
  id: 'mac18',
  slug: 'mac18_iso_lateral_row',
  outputFilename: 'mac18_iso_lateral_row.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_iso_lateral_row';
  const frame = palette.steelFrame;

  // Base frame & 4 rubber feet
  machine.add(
    boxTube([0, 0.052, -0.34], [0, 0.052, 0.56], 0.06, 0.06, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(boxTube([-0.26, 0.052, -0.32], [0.26, 0.052, -0.32], 0.058, 0.058, frame, palette));
  machine.add(rubberFoot(-0.26, -0.32, palette));
  machine.add(rubberFoot(0.26, -0.32, palette));

  machine.add(boxTube([-0.36, 0.052, 0.54], [0.36, 0.052, 0.54], 0.058, 0.058, frame, palette));
  machine.add(rubberFoot(-0.36, 0.54, palette));
  machine.add(rubberFoot(0.36, 0.54, palette));

  // Open-back seat
  machine.add(boxTube([0, 0.052, -0.1], [0, 0.33, -0.1], 0.058, 0.058, frame, palette));
  machine.add(
    upholsteryPad([0, 0.345, -0.1], [0, 1, 0], [0, 0, -1], 0.36, 0.32, 0.07, palette),
  );

  // Front upright mast, angled chest support pad & overhead pivot crossbar
  machine.add(
    boxTube([0, 0.052, 0.42], [0, 1.44, 0.34], 0.062, 0.062, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(boxTube([0, 0.72, 0.38], [0, 0.733, 0.131], 0.052, 0.052, frame, palette));
  machine.add(
    upholsteryPad(
      [0, 0.726, 0.09],
      [0, -0.174, -0.985],
      [0, 0.985, -0.174],
      0.26,
      0.34,
      0.07,
      palette,
    ),
  );
  machine.add(
    boxTube([-0.39, 1.38, 0.34], [0.39, 1.38, 0.34], 0.056, 0.056, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  for (const s of [-1, 1]) {
    machine.add(boxTube([s * 0.28, 1.38, 0.34], [0, 1.04, 0.36], 0.046, 0.046, frame, palette));
  }

  // Dual independent lever arms, vertical handles & front plate horns
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.36, 1.38, 0.34], [s * 0.36, 0.875, 0.24], 0.048, 0.048, frame, palette, {
        capStart: true,
        capEnd: true,
      }),
    );
    machine.add(boxTube([s * 0.36, 0.875, 0.24], [s * 0.26, 0.875, 0.24], 0.036, 0.036, frame, palette));
    machine.add(
      handleGrip([s * 0.26, 0.685, 0.24], [s * 0.26, 0.875, 0.24], 'dualStub', palette, {
        gripFracs: [0.5],
        sleeveLen: 0.12,
      }),
    );
    machine.add(
      boxTube([s * 0.36, 1.38, 0.34], [s * 0.36, 0.64, 0.56], 0.048, 0.048, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      plateHornWithDiscs(
        [s * 0.385, 0.64, 0.56],
        [s, 0, 0],
        0.25,
        [
          { radius: 0.2, thickness: 0.055 },
          { radius: 0.16, thickness: 0.048 },
        ],
        palette,
      ),
    );
  }

  root.add(machine);

  // Seated leaning forward into chest pad pulling dual lever handles back
  rig.applyPose({
    hipHalfWidth: 0.115,
    pelvisPos: [0, 0.44, -0.1],
    pelvisPitchDeg: 0,
    torsoPitchDeg: 10,
    neckPitchDeg: -6,
    headPitchDeg: 0,
    arms: {
      L: {
        target: [0.26, 0.78, 0.24],
        pole: [0.25, -0.65, -0.72],
        hand: {
          gripAxis: [0, 1, 0],
          palmOutHint: [-0.95, 0.05, -0.25],
          fingerCurl: 1.2,
          thumbCurl: 0.65,
        },
      },
      R: {
        target: [-0.26, 0.78, 0.24],
        pole: [-0.25, -0.65, -0.72],
        hand: {
          gripAxis: [0, -1, 0],
          palmOutHint: [0.95, 0.05, -0.25],
          fingerCurl: 1.2,
          thumbCurl: 0.65,
        },
      },
    },
    legs: {
      L: {
        ankle: [0.12, 0.09, 0.18],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
      R: {
        ankle: [-0.12, 0.09, 0.18],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -64,
      pitchDeg: 17,
      fovDeg: 30,
      target: [0, 0.68, 0.14],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
      bottomMarginPct: 0.045,
    },
    extraFloorDecals: [{ x: 0, z: 0.12, rx: 0.3, rz: 0.45, opacity: 0.12 }],
  };
}
