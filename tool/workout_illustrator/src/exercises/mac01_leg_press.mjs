import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  handleGrip,
  plateHornWithDiscs,
  rubberFoot,
  upholsteryPad,
} from '../machines/machine_parts.mjs';

export const meta = {
  id: 'mac1',
  slug: 'mac01_leg_press',
  outputFilename: 'mac01_leg_press.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_leg_press';
  const frame = palette.steelFrame;

  // Twin base floor rails & 3 crossbars with 6 stepped rubber feet
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.28, 0.052, -0.76], [s * 0.28, 0.052, 0.78], 0.062, 0.062, frame, palette, {
        capStart: true,
        capEnd: true,
      }),
    );
  }
  for (const z of [-0.74, 0.08, 0.76]) {
    machine.add(boxTube([-0.34, 0.052, z], [0.34, 0.052, z], 0.06, 0.06, frame, palette));
    machine.add(rubberFoot(-0.34, z, palette));
    machine.add(rubberFoot(0.34, z, palette));
  }

  // Seat pad & pedestal
  machine.add(
    upholsteryPad([0, 0.27, -0.17], [0, 1, 0], [0, 0, -1], 0.38, 0.3, 0.075, palette),
  );
  machine.add(boxTube([0, 0.052, -0.17], [0, 0.26, -0.17], 0.06, 0.06, frame, palette));

  // Reclined 38-deg backrest pad & rear support struts
  machine.add(
    upholsteryPad(
      [0, 0.4525, -0.52],
      [0, 0.788, 0.616],
      [0, 0.616, -0.788],
      0.36,
      0.56,
      0.075,
      palette,
    ),
  );
  machine.add(boxTube([0, 0.26, -0.26], [0, 0.635, -0.73], 0.056, 0.056, frame, palette, { capEnd: true }));
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.16, 0.38, -0.50], [s * 0.28, 0.055, -0.74], 0.05, 0.05, frame, palette),
    );
  }

  // Side dual-stub handles beside seat
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.16, 0.23, -0.21], [s * 0.24, 0.23, -0.21], 0.04, 0.04, frame, palette),
    );
    machine.add(
      handleGrip(
        [s * 0.24, 0.215, -0.21],
        [s * 0.24, 0.355, -0.025],
        'dualStub',
        palette,
        { gripFracs: [0.6], sleeveLen: 0.13 },
      ),
    );
  }

  // 45-degree twin guide rails with satin silver slide tracks + rear tower
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.22, 0.08, -0.02], [s * 0.22, 0.9, 0.8], 0.058, 0.058, frame, palette, {
        silverTrack: true,
        upHint: [0, 1, -1],
        capStart: true,
        capEnd: true,
      }),
    );
    machine.add(
      boxTube([s * 0.22, 0.052, 0.78], [s * 0.22, 0.96, 0.78], 0.062, 0.062, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      boxTube([s * 0.22, 0.58, 0.78], [s * 0.28, 0.055, 0.46], 0.05, 0.05, frame, palette),
    );
  }
  machine.add(boxTube([-0.22, 0.91, 0.78], [0.22, 0.91, 0.78], 0.06, 0.06, frame, palette));

  // Sled footplate (leaned 20 deg back from vertical), carriage brackets, and twin plate horns
  machine.add(
    upholsteryPad(
      [0, 0.641, 0.332],
      [0, 0.342, -0.94],
      [0, 0.94, 0.342],
      0.5,
      0.44,
      0.055,
      palette,
      { isFootplate: true },
    ),
  );
  for (const s of [-1, 1]) {
    // Carriage sleeve along 45-deg rail
    machine.add(
      boxTube([s * 0.22, 0.54, 0.44], [s * 0.22, 0.7, 0.6], 0.074, 0.074, frame, palette),
    );
    // Sled gussets from footplate backing to carriage
    machine.add(
      boxTube([s * 0.21, 0.63, 0.37], [s * 0.22, 0.64, 0.54], 0.052, 0.052, frame, palette),
    );
    machine.add(
      boxTube([s * 0.21, 0.52, 0.41], [s * 0.22, 0.56, 0.48], 0.044, 0.044, frame, palette),
    );
    // Lateral plate horns with 2 stepped-voxel discs per side
    machine.add(
      plateHornWithDiscs(
        [s * 0.255, 0.56, 0.54],
        [s, 0, 0],
        0.27,
        [
          { radius: 0.2, thickness: 0.055 },
          { radius: 0.2, thickness: 0.055 },
        ],
        palette,
      ),
    );
  }

  root.add(machine);

  // Character reclined at 38 deg above -Z, knees ~105 deg, soles flush on footplate
  rig.applyPose({
    pelvisPos: [0, 0.355, -0.185],
    pelvisPitchDeg: -51.8,
    torsoPitchDeg: 0,
    neckPitchDeg: 38,
    headPitchDeg: 4,
    arms: {
      L: {
        target: [0.24, 0.298, -0.104],
        pole: [0.15, -0.5, -1.0],
        hand: { gripAxis: [0, 0.61, 0.79], palmOutHint: [-0.9, 0.4, -0.2], fingerCurl: 1.2 },
      },
      R: {
        target: [-0.24, 0.298, -0.104],
        pole: [-0.15, -0.5, -1.0],
        hand: { gripAxis: [0, -0.61, -0.79], palmOutHint: [0.9, 0.4, -0.2], fingerCurl: 1.2 },
      },
    },
    legs: {
      L: {
        ankle: [0.105, 0.668, 0.222],
        pole: [0, 1.0, -0.3],
        foot: { soleNormal: [0, 0.342, -0.94], toeDir: [0, 0.94, 0.342] },
      },
      R: {
        ankle: [-0.105, 0.668, 0.222],
        pole: [0, 1.0, -0.3],
        foot: { soleNormal: [0, 0.342, -0.94], toeDir: [0, 0.94, 0.342] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -66,
      pitchDeg: 15,
      fovDeg: 30,
      target: [0, 0.48, -0.02],
      targetWidthPct: 0.9,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [
      { x: 0, z: -0.34, rx: 0.32, rz: 0.42, opacity: 0.1 },
      { x: 0, z: 0.44, rx: 0.34, rz: 0.42, opacity: 0.1 },
    ],
  };
}
