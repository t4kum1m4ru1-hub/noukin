import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  handleGrip,
  plateHornWithDiscs,
  rubberFoot,
  upholsteryPad,
} from '../machines/machine_parts.mjs';

export const meta = {
  id: 'mac8',
  slug: 'mac08_glute_hip_thrust',
  outputFilename: 'mac08_glute_hip_thrust.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_glute_hip_thrust';
  const frame = palette.steelFrame;

  // Twin base floor rails & 3 crossbars with 6 stepped rubber feet
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.3, 0.052, -0.68], [s * 0.3, 0.052, 0.62], 0.06, 0.06, frame, palette, {
        capStart: true,
        capEnd: true,
      }),
    );
  }
  for (const z of [-0.66, -0.04, 0.6]) {
    machine.add(boxTube([-0.32, 0.052, z], [0.32, 0.052, z], 0.058, 0.058, frame, palette));
    machine.add(rubberFoot(-0.32, z, palette));
    machine.add(rubberFoot(0.32, z, palette));
  }

  // Rear upper-back support pad & stanchions
  for (const s of [-1, 1]) {
    machine.add(boxTube([s * 0.16, 0.052, -0.5], [s * 0.16, 0.32, -0.35], 0.054, 0.054, frame, palette));
    machine.add(boxTube([s * 0.28, 0.052, -0.16], [s * 0.16, 0.3, -0.34], 0.046, 0.046, frame, palette));
  }
  machine.add(boxTube([-0.2, 0.32, -0.35], [0.2, 0.32, -0.35], 0.05, 0.05, frame, palette));
  machine.add(
    upholsteryPad(
      [0, 0.335, -0.32],
      [0, 0.966, 0.259],
      [0, 0.259, -0.966],
      0.46,
      0.26,
      0.075,
      palette,
    ),
  );

  // Low elevated angled footplate (+Z)
  for (const s of [-1, 1]) {
    machine.add(boxTube([s * 0.24, 0.052, 0.32], [s * 0.24, 0.11, 0.34], 0.048, 0.048, frame, palette));
    machine.add(boxTube([s * 0.24, 0.052, 0.58], [s * 0.24, 0.22, 0.56], 0.048, 0.048, frame, palette));
    machine.add(boxTube([s * 0.24, 0.11, 0.34], [s * 0.24, 0.22, 0.56], 0.044, 0.044, frame, palette));
  }
  machine.add(
    upholsteryPad(
      [0, 0.155, 0.43],
      [0, 0.894, -0.447],
      [0, 0.447, 0.894],
      0.54,
      0.34,
      0.05,
      palette,
      { isFootplate: true },
    ),
  );

  // Twin pivoting side lever arms, hip-thrust pad yoke, forward grip handles & -X plate horn
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.3, 0.052, -0.48], [s * 0.41, 0.052, -0.48], 0.052, 0.052, frame, palette),
    );
    machine.add(rubberFoot(s * 0.41, -0.48, palette, 0, 0.9));
    machine.add(boxTube([s * 0.41, 0.052, -0.48], [s * 0.41, 0.28, -0.48], 0.052, 0.052, frame, palette));
    machine.add(
      boxTube([s * 0.41, 0.28, -0.48], [s * 0.41, 0.56, 0.04], 0.046, 0.046, frame, palette, {
        capStart: true,
      }),
    );
    machine.add(
      boxTube([s * 0.41, 0.56, 0.04], [s * 0.41, 0.64, 0.04], 0.044, 0.044, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      boxTube([s * 0.41, 0.64, 0.04], [s * 0.41, 0.57, 0.09], 0.034, 0.034, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      handleGrip([s * 0.41, 0.57, 0.09], [s * 0.26, 0.57, 0.09], 'dualStub', palette, {
        gripFracs: [0.5],
        sleeveLen: 0.09,
      }),
    );
  }
  machine.add(
    boxTube([-0.44, 0.28, -0.48], [0.44, 0.28, -0.48], 0.046, 0.046, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([-0.41, 0.64, 0.04], [0.41, 0.64, 0.04], 0.044, 0.044, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(
    upholsteryPad([0, 0.6, 0.04], [0, -1, 0], [0, 0, -1], 0.44, 0.16, 0.065, palette),
  );

  // Camera-facing -X rear plate horn
  machine.add(boxTube([-0.41, 0.36, -0.34], [-0.43, 0.36, -0.34], 0.044, 0.044, frame, palette));
  machine.add(
    plateHornWithDiscs(
      [-0.43, 0.36, -0.34],
      [-1, 0, 0],
      0.24,
      [
        { radius: 0.2, thickness: 0.055 },
        { radius: 0.2, thickness: 0.055 },
      ],
      palette,
    ),
  );

  root.add(machine);

  // Supine bridge hip-thrust pose (pole = [0, 1, 0.2] keeps shorts stripes outward)
  rig.applyPose({
    hipHalfWidth: 0.115,
    pelvisPos: [0, 0.46, 0.02],
    pelvisPitchDeg: -82,
    torsoPitchDeg: -4,
    neckPitchDeg: 48,
    headPitchDeg: 24,
    arms: {
      L: {
        target: [0.32, 0.57, 0.09],
        pole: [0.15, -1.0, -0.2],
        hand: { gripAxis: [1, 0, 0], palmOutHint: [0, -1, 0], fingerCurl: 1.2 },
      },
      R: {
        target: [-0.32, 0.57, 0.09],
        pole: [-0.15, -1.0, -0.2],
        hand: { gripAxis: [-1, 0, 0], palmOutHint: [0, -1, 0], fingerCurl: 1.2 },
      },
    },
    legs: {
      L: {
        ankle: [0.125, 0.244, 0.352],
        pole: [0, 1, 0.2],
        foot: { soleNormal: [0, 0.894, -0.447], toeDir: [0, 0.447, 0.894] },
      },
      R: {
        ankle: [-0.125, 0.244, 0.352],
        pole: [0, 1, 0.2],
        foot: { soleNormal: [0, 0.894, -0.447], toeDir: [0, 0.447, 0.894] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -66,
      pitchDeg: 18,
      fovDeg: 30,
      target: [-0.06, 0.36, -0.04],
      targetWidthPct: 0.88,
      targetHeightPct: 0.89,
    },
    extraFloorDecals: [{ x: 0, z: -0.04, rx: 0.36, rz: 0.56, opacity: 0.12 }],
  };
}
