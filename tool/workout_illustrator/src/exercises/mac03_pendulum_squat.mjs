import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  handleGrip,
  plateHornWithDiscs,
  rubberFoot,
  upholsteryPad,
} from '../machines/machine_parts.mjs';

export const meta = {
  id: 'mac3',
  slug: 'mac03_pendulum_squat',
  outputFilename: 'mac03_pendulum_squat.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_pendulum_squat';
  const frame = palette.steelFrame;

  // Twin base floor rails & 3 crossbars with 6 stepped rubber feet
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.32, 0.052, -0.88], [s * 0.32, 0.052, 0.6], 0.062, 0.062, frame, palette, {
        capStart: true,
        capEnd: true,
      }),
    );
  }
  for (const z of [-0.86, -0.14, 0.58]) {
    machine.add(boxTube([-0.36, 0.052, z], [0.36, 0.052, z], 0.06, 0.06, frame, palette));
    machine.add(rubberFoot(-0.36, z, palette));
    machine.add(rubberFoot(0.36, z, palette));
  }
  for (const z of [0.22, 0.48]) {
    machine.add(boxTube([-0.32, 0.052, z], [0.32, 0.052, z], 0.052, 0.052, frame, palette));
  }

  // Rear pendulum pivot tower
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.2, 0.052, -0.82], [s * 0.2, 1.56, -0.82], 0.062, 0.062, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      boxTube([s * 0.2, 0.84, -0.82], [s * 0.32, 0.055, -0.34], 0.05, 0.05, frame, palette),
    );
  }
  machine.add(
    boxTube([-0.26, 1.54, -0.82], [0.26, 1.54, -0.82], 0.052, 0.052, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );

  // Overhead curved pendulum boom + rear counterweight stub + top yoke crossbar
  machine.add(
    boxTube([0, 1.54, -0.82], [0, 1.44, -1.04], 0.062, 0.062, frame, palette, { capEnd: true }),
  );
  machine.add(boxTube([0, 1.54, -0.82], [0, 1.62, -0.52], 0.062, 0.062, frame, palette));
  machine.add(boxTube([0, 1.62, -0.52], [0, 1.56, -0.2], 0.062, 0.062, frame, palette));
  machine.add(
    boxTube([-0.4, 1.56, -0.2], [0.4, 1.56, -0.2], 0.058, 0.058, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );

  // Twin curved hanger arms flanking head/shoulders + plate horns on overhead boom
  for (const s of [-1, 1]) {
    machine.add(boxTube([s * 0.4, 1.56, -0.2], [s * 0.4, 1.18, -0.24], 0.048, 0.048, frame, palette));
    machine.add(boxTube([s * 0.4, 1.18, -0.24], [s * 0.4, 0.855, -0.15], 0.048, 0.048, frame, palette));
    machine.add(boxTube([s * 0.4, 0.855, -0.15], [s * 0.4, 0.62, -0.29], 0.048, 0.048, frame, palette));

    // Plate horns on overhead boom (well clear of character head)
    machine.add(
      plateHornWithDiscs(
        [s * 0.03, 1.61, -0.52],
        [s, 0, 0],
        0.27,
        [
          { radius: 0.2, thickness: 0.055 },
          { radius: 0.2, thickness: 0.055 },
        ],
        palette,
      ),
    );

    // Shoulder pads & mounting brackets (widened clear of head_block, raised clear of shoulder caps)
    machine.add(
      boxTube([s * 0.4, 0.855, -0.15], [s * 0.21, 0.885, -0.15], 0.044, 0.044, frame, palette),
    );
    machine.add(
      upholsteryPad(
        [s * 0.21, 0.855, -0.15],
        [0, -0.951, 0.309],
        [0, 0.309, 0.951],
        0.095,
        0.22,
        0.075,
        palette,
      ),
    );

    // Forward-angled handles bracketed outboard/forward clear of sleeves
    machine.add(
      boxTube([s * 0.4, 0.855, -0.15], [s * 0.4, 0.78, 0.01], 0.04, 0.04, frame, palette),
    );
    machine.add(
      handleGrip(
        [s * 0.4, 0.78, 0.01],
        [s * 0.4, 0.94, 0.14],
        'dualStub',
        palette,
        { gripFracs: [0.62], sleeveLen: 0.11 },
      ),
    );
  }
  machine.add(boxTube([-0.4, 0.62, -0.29], [0.4, 0.62, -0.29], 0.048, 0.048, frame, palette));

  // 18-deg reclined backrest connected to rear crossbar
  machine.add(
    upholsteryPad(
      [0, 0.578, -0.249],
      [0, 0.309, 0.951],
      [0, 0.951, -0.309],
      0.34,
      0.46,
      0.075,
      palette,
    ),
  );

  // Angled front footplate & twin support struts
  machine.add(
    upholsteryPad(
      [0, 0.18, 0.36],
      [0, 0.906, -0.423],
      [0, 0.423, 0.906],
      0.56,
      0.44,
      0.055,
      palette,
      { isFootplate: true },
    ),
  );
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.22, 0.052, 0.48], [s * 0.22, 0.19, 0.43], 0.048, 0.048, frame, palette),
    );
    machine.add(
      boxTube([s * 0.22, 0.052, 0.22], [s * 0.22, 0.1, 0.25], 0.048, 0.048, frame, palette),
    );
  }

  root.add(machine);

  // Deep pendulum squat pose (high pole keeps shorts stripes outward)
  rig.applyPose({
    hipHalfWidth: 0.115,
    pelvisPos: [0, 0.39, -0.02],
    pelvisPitchDeg: -18,
    torsoPitchDeg: 0,
    neckPitchDeg: 14,
    headPitchDeg: 4,
    arms: {
      L: {
        target: [0.4, 0.88, 0.09],
        pole: [0.3, -0.9, 0.15],
        hand: { gripAxis: [0, 0.78, 0.63], palmOutHint: [-0.92, 0.25, -0.25], fingerCurl: 1.2 },
      },
      R: {
        target: [-0.4, 0.88, 0.09],
        pole: [-0.3, -0.9, 0.15],
        hand: { gripAxis: [0, -0.78, -0.63], palmOutHint: [0.92, 0.25, -0.25], fingerCurl: 1.2 },
      },
    },
    legs: {
      L: {
        ankle: [0.115, 0.287, 0.31],
        pole: [0.03, 1.0, 0.3],
        foot: { soleNormal: [0, 0.906, -0.423], toeDir: [0, 0.423, 0.906] },
      },
      R: {
        ankle: [-0.115, 0.287, 0.31],
        pole: [-0.03, 1.0, 0.3],
        foot: { soleNormal: [0, 0.906, -0.423], toeDir: [0, 0.423, 0.906] },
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
      target: [0, 0.8, -0.22],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [
      { x: 0, z: -0.48, rx: 0.34, rz: 0.42, opacity: 0.11 },
      { x: 0, z: 0.26, rx: 0.34, rz: 0.38, opacity: 0.11 },
    ],
  };
}
