import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  handleGrip,
  plateHornWithDiscs,
  pulleyAndCable,
  rubberFoot,
  upholsteryPad,
} from '../machines/machine_parts.mjs';
import { createChamferedBoxGeometry, makeMesh } from '../rig/geometry_helpers.mjs';

export const meta = {
  id: 'mac4',
  slug: 'mac04_belt_squat',
  outputFilename: 'mac04_belt_squat.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_belt_squat';
  const frame = palette.steelFrame;

  // Twin outer base rails & 6 rubber feet (central slot kept open under platforms)
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.4, 0.052, -0.76], [s * 0.4, 0.052, 0.58], 0.06, 0.06, frame, palette, {
        capStart: true,
        capEnd: true,
      }),
    );
    machine.add(boxTube([s * 0.42, 0.052, -0.08], [s * 0.12, 0.052, -0.08], 0.056, 0.056, frame, palette));
    machine.add(rubberFoot(s * 0.42, -0.74, palette));
    machine.add(rubberFoot(s * 0.42, -0.08, palette));
    machine.add(rubberFoot(s * 0.42, 0.56, palette));
  }
  for (const z of [-0.74, 0.56]) {
    machine.add(boxTube([-0.42, 0.052, z], [0.42, 0.052, z], 0.058, 0.058, frame, palette));
  }

  // Elevated split foot platforms leaving central slot x in [-0.09, +0.09] open
  for (const s of [-1, 1]) {
    machine.add(
      upholsteryPad(
        [s * 0.24, 0.215, 0.02],
        [0, 1, 0],
        [0, 0, -1],
        0.3,
        0.56,
        0.05,
        palette,
        { isFootplate: true },
      ),
    );
    for (const px of [s * 0.37, s * 0.12]) {
      for (const pz of [-0.22, 0.26]) {
        machine.add(boxTube([px, 0.052, pz], [px, 0.19, pz], 0.044, 0.044, frame, palette));
      }
    }
    // Lateral brace tying inner platform posts to base rail
    machine.add(boxTube([s * 0.12, 0.052, -0.22], [s * 0.4, 0.052, -0.22], 0.044, 0.044, frame, palette));
    machine.add(boxTube([s * 0.12, 0.052, 0.26], [s * 0.4, 0.052, 0.26], 0.044, 0.044, frame, palette));
  }

  // Front T-handrail
  machine.add(boxTube([0, 0.052, 0.5], [0, 0.92, 0.44], 0.058, 0.058, frame, palette, { capEnd: true }));
  machine.add(boxTube([0, 0.052, 0.32], [0, 0.38, 0.47], 0.048, 0.048, frame, palette));
  machine.add(
    handleGrip([-0.3, 0.92, 0.44], [0.3, 0.92, 0.44], 'straight', palette, {
      gripFracs: [0.18, 0.82],
      sleeveLen: 0.13,
    }),
  );

  // Rear pivot stanchions, axle, under-platform lever arm, plate horns & vertical chain
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.14, 0.052, -0.7], [s * 0.14, 0.16, -0.7], 0.052, 0.052, frame, palette),
    );
    machine.add(
      boxTube([s * 0.14, 0.14, -0.52], [s * 0.14, 0.24, -0.52], 0.046, 0.046, frame, palette),
    );
    machine.add(
      plateHornWithDiscs(
        [s * 0.2, 0.24, -0.52],
        [s, 0, 0],
        0.26,
        [
          { radius: 0.19, thickness: 0.055 },
          { radius: 0.19, thickness: 0.055 },
        ],
        palette,
      ),
    );
  }
  machine.add(
    boxTube([-0.16, 0.14, -0.7], [0.16, 0.14, -0.7], 0.046, 0.046, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(boxTube([0, 0.14, -0.7], [0, 0.16, 0.02], 0.054, 0.054, frame, palette, { capEnd: true }));
  machine.add(boxTube([-0.16, 0.14, -0.52], [0.16, 0.14, -0.52], 0.046, 0.046, frame, palette));
  machine.add(boxTube([-0.2, 0.24, -0.52], [0.2, 0.24, -0.52], 0.048, 0.048, frame, palette));

  // Vertical chain/cable through central slot to waist belt carabiner
  machine.add(
    pulleyAndCable([[0, 0.16, 0.02], [0, 0.59, 0.02]], [], palette, {
      cableRadius: 0.011,
      carabinerAtEnd: true,
    }),
  );

  // Waist squat belt around character pelvis + downward front V-strap to carabiner
  const beltGroup = new THREE.Group();
  beltGroup.name = 'squat_waist_belt';
  beltGroup.position.set(0, 0.785, -0.07);
  beltGroup.rotation.x = THREE.MathUtils.degToRad(16);
  const beltMesh = makeMesh(
    createChamferedBoxGeometry(0.395, 0.11, 0.245, 0.01),
    palette.upholstery,
    'belt_strap',
  );
  beltGroup.add(beltMesh);
  machine.add(beltGroup);
  machine.add(
    boxTube([0, 0.72, 0.048], [0, 0.59, 0.02], 0.032, 0.022, palette.upholstery, palette),
  );

  root.add(machine);

  // Half-squat posture gripping front T-handrail
  rig.applyPose({
    hipHalfWidth: 0.125,
    pelvisPos: [0, 0.76, -0.07],
    pelvisPitchDeg: 16,
    torsoPitchDeg: 10,
    neckPitchDeg: -18,
    headPitchDeg: -6,
    arms: {
      L: {
        target: [0.2, 0.92, 0.44],
        pole: [0.35, -0.8, -0.2],
        hand: { gripAxis: [-1, 0, 0], palmOutHint: [0, -0.35, 0.94], fingerCurl: 1.2 },
      },
      R: {
        target: [-0.2, 0.92, 0.44],
        pole: [-0.35, -0.8, -0.2],
        hand: { gripAxis: [-1, 0, 0], palmOutHint: [0, -0.35, 0.94], fingerCurl: 1.2 },
      },
    },
    legs: {
      L: {
        ankle: [0.21, 0.33, 0.02],
        pole: [0.22, 0.2, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0.15, 0, 1] },
      },
      R: {
        ankle: [-0.21, 0.33, 0.02],
        pole: [-0.22, 0.2, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [-0.15, 0, 1] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -38,
      pitchDeg: 18,
      fovDeg: 30,
      target: [0, 0.78, -0.04],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [{ x: 0, z: -0.1, rx: 0.42, rz: 0.62, opacity: 0.12 }],
  };
}
