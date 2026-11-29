import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  handleGrip,
  plateHornWithDiscs,
  rubberFoot,
  upholsteryPad,
} from '../machines/machine_parts.mjs';

export const meta = {
  id: 'mac25',
  slug: 'mac25_preacher_curl',
  outputFilename: 'mac25_preacher_curl.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_preacher_curl';
  const frame = palette.steelFrame;

  // Base center rail, front/rear crossbars & 4 rubber feet
  machine.add(
    boxTube([0, 0.052, -0.3], [0, 0.052, 0.64], 0.058, 0.058, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([-0.26, 0.052, -0.28], [0.26, 0.052, -0.28], 0.055, 0.055, frame, palette),
  );
  machine.add(
    boxTube([-0.3, 0.052, 0.6], [0.3, 0.052, 0.6], 0.055, 0.055, frame, palette),
  );
  machine.add(rubberFoot(-0.26, -0.28, palette));
  machine.add(rubberFoot(0.26, -0.28, palette));
  machine.add(rubberFoot(-0.3, 0.6, palette));
  machine.add(rubberFoot(0.3, 0.6, palette));

  // Low seat pad (no backrest) & vertical post
  machine.add(
    boxTube([0, 0.052, -0.13], [0, 0.29, -0.13], 0.056, 0.056, frame, palette),
  );
  machine.add(
    upholsteryPad(
      [0, 0.305, -0.13],
      [0, 1, 0],
      [0, 0, -1],
      0.38,
      0.32,
      0.07,
      palette,
    ),
  );

  // Steep 50-deg wide preacher cushion & front angled stanchion + gusset
  machine.add(
    boxTube([0, 0.052, 0.36], [0, 0.501, 0.065], 0.058, 0.058, frame, palette),
  );
  machine.add(
    boxTube([0, 0.24, 0.235], [0, 0.052, 0.045], 0.046, 0.046, frame, palette),
  );
  machine.add(
    upholsteryPad(
      [0, 0.545, 0.0858],
      [0, 0.6428, 0.766],
      [0, 0.766, -0.6428],
      0.56,
      0.18,
      0.064,
      palette,
    ),
  );

  // Plate-loaded front lever cradle, axle stanchions, catch forks & EZ curl bar
  machine.add(
    boxTube([-0.33, 0.36, 0.43], [0.33, 0.36, 0.43], 0.046, 0.046, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.26, 0.052, 0.41], [s * 0.26, 0.052, 0.6], 0.048, 0.048, frame, palette, {
        capStart: true,
      }),
    );
    machine.add(
      boxTube([s * 0.26, 0.052, 0.43], [s * 0.26, 0.36, 0.43], 0.048, 0.048, frame, palette),
    );
    machine.add(
      boxTube([s * 0.32, 0.36, 0.43], [s * 0.32, 0.65, 0.34], 0.042, 0.042, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      boxTube([s * 0.22, 0.36, 0.43], [s * 0.22, 0.48, 0.34], 0.036, 0.036, frame, palette, {
        capEnd: true,
      }),
    );
  }
  machine.add(
    handleGrip([-0.32, 0.65, 0.34], [0.32, 0.65, 0.34], 'ezBar', palette, {
      gripFracs: [0.18, 0.82],
      sleeveLen: 0.12,
    }),
  );

  // Forward counterweight arm & dual plate horns with stepped-voxel weight discs
  machine.add(
    boxTube([0, 0.36, 0.43], [0, 0.29, 0.62], 0.048, 0.048, frame, palette),
  );
  machine.add(
    plateHornWithDiscs(
      [0.03, 0.29, 0.62],
      [1, 0, 0],
      0.24,
      [
        { radius: 0.18, thickness: 0.05 },
        { radius: 0.16, thickness: 0.045 },
      ],
      palette,
    ),
  );
  machine.add(
    plateHornWithDiscs(
      [-0.03, 0.29, 0.62],
      [-1, 0, 0],
      0.24,
      [
        { radius: 0.18, thickness: 0.05 },
        { radius: 0.16, thickness: 0.045 },
      ],
      palette,
    ),
  );

  root.add(machine);

  // Character leaning slightly forward with elbows braced flush on steep preacher pad
  rig.applyPose({
    hipHalfWidth: 0.125,
    pelvisPos: [0, 0.4, -0.13],
    pelvisPitchDeg: 0,
    torsoPitchDeg: 10,
    neckPitchDeg: -2,
    headPitchDeg: 6,
    arms: {
      L: {
        target: [0.2, 0.65, 0.34],
        pole: [-0.04, -0.61, 0.79],
        hand: {
          gripAxis: [1, 0, 0],
          palmOutHint: [0, 0.89, -0.45],
          fingerCurl: 1.25,
        },
      },
      R: {
        target: [-0.2, 0.65, 0.34],
        pole: [0.04, -0.61, 0.79],
        hand: {
          gripAxis: [1, 0, 0],
          palmOutHint: [0, 0.89, -0.45],
          fingerCurl: 1.25,
        },
      },
    },
    legs: {
      L: {
        ankle: [0.135, 0.09, 0.22],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
      R: {
        ankle: [-0.135, 0.09, 0.22],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -50,
      pitchDeg: 17,
      fovDeg: 30,
      target: [0, 0.54, 0.16],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [{ x: 0, z: 0.16, rx: 0.28, rz: 0.46, opacity: 0.12 }],
  };
}
