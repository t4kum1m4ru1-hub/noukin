import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  handleGrip,
  plateHornWithDiscs,
  rubberFoot,
  upholsteryPad,
} from '../machines/machine_parts.mjs';

export const meta = {
  id: 'mac10',
  slug: 'mac10_calf_raise',
  outputFilename: 'mac10_calf_raise.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_calf_raise';
  const frame = palette.steelFrame;

  // Center spine rail & rear/front crossbars with 4 rubber feet
  machine.add(
    boxTube([0, 0.052, -0.34], [0, 0.052, 0.56], 0.06, 0.06, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  for (const z of [-0.32, 0.52]) {
    machine.add(boxTube([-0.26, 0.052, z], [0.26, 0.052, z], 0.058, 0.058, frame, palette));
    machine.add(rubberFoot(-0.26, z, palette));
    machine.add(rubberFoot(0.26, z, palette));
  }

  // Low padded seat (no backrest)
  machine.add(boxTube([0, 0.052, -0.16], [0, 0.34, -0.16], 0.058, 0.058, frame, palette));
  machine.add(
    upholsteryPad([0, 0.355, -0.16], [0, 1, 0], [0, 0, -1], 0.36, 0.32, 0.07, palette),
  );

  // Front raised foot block
  for (const s of [-1, 1]) {
    machine.add(boxTube([s * 0.16, 0.052, 0.36], [s * 0.16, 0.14, 0.36], 0.048, 0.048, frame, palette));
  }
  machine.add(
    upholsteryPad(
      [0, 0.155, 0.36],
      [0, 0.966, -0.259],
      [0, 0.259, 0.966],
      0.4,
      0.12,
      0.04,
      palette,
      { isFootplate: true },
    ),
  );

  // Front pivot tower, knee-pad lever boom, knee pads, top plate horn & safety handles
  machine.add(boxTube([0, 0.052, 0.48], [0, 0.72, 0.48], 0.058, 0.058, frame, palette, { capEnd: true }));
  machine.add(boxTube([0, 0.052, 0.28], [0, 0.54, 0.48], 0.048, 0.048, frame, palette));
  machine.add(
    boxTube([-0.08, 0.7, 0.48], [0.08, 0.7, 0.48], 0.046, 0.046, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(boxTube([0, 0.7, 0.48], [0, 0.67, 0.12], 0.052, 0.052, frame, palette, { capEnd: true }));
  machine.add(
    boxTube([-0.25, 0.66, 0.12], [0.25, 0.66, 0.12], 0.044, 0.044, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );

  for (const s of [-1, 1]) {
    machine.add(
      upholsteryPad([s * 0.11, 0.64, 0.12], [0, -1, 0], [0, 0, -1], 0.15, 0.18, 0.06, palette),
    );
    machine.add(
      handleGrip([s * 0.245, 0.66, 0.12], [s * 0.245, 0.66, -0.02], 'dualStub', palette, {
        gripFracs: [0.5],
        sleeveLen: 0.11,
      }),
    );
  }

  // Top upright plate horn with 2 stepped-voxel discs
  machine.add(
    plateHornWithDiscs(
      [0, 0.7, 0.34],
      [0, 0.96, 0.28],
      0.26,
      [
        { radius: 0.175, thickness: 0.052 },
        { radius: 0.175, thickness: 0.052 },
      ],
      palette,
    ),
  );

  root.add(machine);

  // Seated plantarflexed calf raise pose
  rig.applyPose({
    pelvisPos: [0, 0.45, -0.16],
    pelvisPitchDeg: 0,
    torsoPitchDeg: 4,
    neckPitchDeg: -2,
    headPitchDeg: 6,
    arms: {
      L: {
        target: [0.245, 0.66, 0.05],
        pole: [0.35, -0.7, -0.6],
        hand: { gripAxis: [0, 0, -1], palmOutHint: [-0.95, -0.2, 0], fingerCurl: 1.2 },
      },
      R: {
        target: [-0.245, 0.66, 0.05],
        pole: [-0.35, -0.7, -0.6],
        hand: { gripAxis: [0, 0, 1], palmOutHint: [0.95, -0.2, 0], fingerCurl: 1.2 },
      },
    },
    legs: {
      L: {
        ankle: [0.115, 0.325, 0.3],
        pole: [0, 1, 0.2],
        foot: { soleNormal: [0, 0.906, 0.423], toeDir: [0, -0.423, 0.906] },
      },
      R: {
        ankle: [-0.115, 0.325, 0.3],
        pole: [0, 1, 0.2],
        foot: { soleNormal: [0, 0.906, 0.423], toeDir: [0, -0.423, 0.906] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -56,
      pitchDeg: 18,
      fovDeg: 30,
      target: [0, 0.56, 0.08],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [{ x: 0, z: 0.1, rx: 0.28, rz: 0.5, opacity: 0.14 }],
  };
}
