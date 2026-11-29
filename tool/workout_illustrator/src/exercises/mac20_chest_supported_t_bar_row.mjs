import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  handleGrip,
  plateHornWithDiscs,
  rubberFoot,
  upholsteryPad,
} from '../machines/machine_parts.mjs';

export const meta = {
  id: 'mac20',
  slug: 'mac20_chest_supported_t_bar_row',
  outputFilename: 'mac20_chest_supported_t_bar_row.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_chest_supported_t_bar_row';
  const frame = palette.steelFrame;

  // Twin base rails, crossbars & 4 rubber feet
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.11, 0.052, -0.52], [s * 0.11, 0.052, 0.56], 0.056, 0.056, frame, palette, {
        capStart: true,
        capEnd: true,
      }),
    );
  }
  machine.add(boxTube([-0.26, 0.052, -0.5], [0.26, 0.052, -0.5], 0.058, 0.058, frame, palette));
  machine.add(rubberFoot(-0.26, -0.5, palette));
  machine.add(rubberFoot(0.26, -0.5, palette));

  machine.add(boxTube([-0.11, 0.052, -0.18], [0.11, 0.052, -0.18], 0.052, 0.052, frame, palette));

  machine.add(boxTube([-0.3, 0.052, 0.54], [0.3, 0.052, 0.54], 0.058, 0.058, frame, palette));
  machine.add(rubberFoot(-0.3, 0.54, palette));
  machine.add(rubberFoot(0.3, 0.54, palette));

  // Rear angled standing footplate & pedestal
  machine.add(
    upholsteryPad(
      [0, 0.1311, -0.4772],
      [0, 0.766, 0.643],
      [0, 0.643, -0.766],
      0.44,
      0.28,
      0.05,
      palette,
      { isFootplate: true },
    ),
  );
  machine.add(boxTube([0, 0.052, -0.5], [0, 0.106, -0.498], 0.056, 0.056, frame, palette));

  // 45-degree central spine, split front stanchions & chest pad
  machine.add(
    boxTube([0, 0.052, -0.5], [0, 0.69, 0.15], 0.058, 0.058, frame, palette, {
      capEnd: true,
    }),
  );
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.11, 0.052, 0.15], [s * 0.11, 0.69, 0.15], 0.052, 0.052, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(boxTube([s * 0.11, 0.052, 0.54], [s * 0.11, 0.42, 0.15], 0.046, 0.046, frame, palette));
  }
  machine.add(boxTube([-0.11, 0.69, 0.15], [0.11, 0.69, 0.15], 0.052, 0.052, frame, palette));
  machine.add(
    upholsteryPad(
      [0, 0.723, 0.115],
      [0, 0.7071, -0.7071],
      [0, 0.7071, 0.7071],
      0.28,
      0.4,
      0.075,
      palette,
    ),
  );

  // Pivoted central T-bar lever beam, wide pronated bar & coaxial front discs
  machine.add(
    boxTube([0, 0.052, -0.18], [0, 0.18, -0.18], 0.056, 0.056, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([0, 0.18, -0.18], [0, 0.67, 0.37], 0.05, 0.05, frame, palette, {
      capStart: true,
    }),
  );
  machine.add(boxTube([0, 0.57, 0.26], [0, 0.59, 0.26], 0.04, 0.04, frame, palette));
  machine.add(
    handleGrip([-0.32, 0.59, 0.26], [0.32, 0.59, 0.26], 'straight', palette, {
      gripFracs: [0.125, 0.875],
      sleeveLen: 0.12,
    }),
  );
  machine.add(
    plateHornWithDiscs(
      [0, 0.67, 0.37],
      [0, 0.665, 0.747],
      0.26,
      [
        { radius: 0.2, thickness: 0.055 },
        { radius: 0.17, thickness: 0.048 },
      ],
      palette,
    ),
  );

  root.add(machine);

  // Prone 45-deg pose braced against chest pad pulling wide T-bar up
  rig.applyPose({
    hipHalfWidth: 0.115,
    pelvisPos: [0, 0.68, -0.14],
    pelvisPitchDeg: 45,
    torsoPitchDeg: 0,
    neckPitchDeg: -32,
    headPitchDeg: -6,
    arms: {
      L: {
        target: [0.24, 0.59, 0.26],
        pole: [0.5, 0.4, -0.7],
        hand: {
          gripAxis: [1, 0, 0],
          palmOutHint: [0, 0.65, 0.72],
          fingerCurl: 1.2,
          thumbCurl: 0.65,
        },
      },
      R: {
        target: [-0.24, 0.59, 0.26],
        pole: [-0.5, 0.4, -0.7],
        hand: {
          gripAxis: [1, 0, 0],
          palmOutHint: [0, 0.65, 0.72],
          fingerCurl: 1.2,
          thumbCurl: 0.65,
        },
      },
    },
    legs: {
      L: {
        ankle: [0.115, 0.25, -0.44],
        pole: [0, 0.2, 1.0],
        foot: { soleNormal: [0, 0.766, 0.643], toeDir: [0, -0.643, 0.766] },
      },
      R: {
        ankle: [-0.115, 0.25, -0.44],
        pole: [0, 0.2, 1.0],
        foot: { soleNormal: [0, 0.766, 0.643], toeDir: [0, -0.643, 0.766] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -60,
      pitchDeg: 15,
      fovDeg: 30,
      target: [0, 0.56, -0.02],
      targetWidthPct: 0.9,
      targetHeightPct: 0.89,
      bottomMarginPct: 0.045,
    },
    extraFloorDecals: [{ x: 0, z: 0.02, rx: 0.28, rz: 0.56, opacity: 0.12 }],
  };
}
