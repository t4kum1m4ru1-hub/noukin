import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  handleGrip,
  pulleyAndCable,
  rollerPad,
  rubberFoot,
  upholsteryPad,
  weightStackTower,
} from '../machines/machine_parts.mjs';

export const meta = {
  id: 'mac16',
  slug: 'mac16_lat_pulldown',
  outputFilename: 'mac16_lat_pulldown.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_lat_pulldown';
  const frame = palette.steelFrame;

  // Base spine & rear T-bar with 2 rubber feet
  machine.add(boxTube([0, 0.052, -0.3], [0, 0.052, 0.76], 0.06, 0.06, frame, palette, { capStart: true }));
  machine.add(boxTube([-0.26, 0.052, -0.28], [0.26, 0.052, -0.28], 0.058, 0.058, frame, palette));
  machine.add(rubberFoot(-0.26, -0.28, palette));
  machine.add(rubberFoot(0.26, -0.28, palette));

  // Seat pad & vertical post
  machine.add(
    upholsteryPad([0, 0.345, -0.02], [0, 1, 0], [0, 0, -1], 0.38, 0.34, 0.07, palette),
  );
  machine.add(boxTube([0, 0.052, -0.02], [0, 0.33, -0.02], 0.058, 0.058, frame, palette));

  // Thigh hold-down roller stanchion & dual rollers (tangent on top of thighs)
  machine.add(boxTube([0, 0.052, 0.44], [0, 0.54, 0.235], 0.055, 0.055, frame, palette, { capEnd: true }));
  machine.add(boxTube([-0.2, 0.53, 0.21], [0.2, 0.53, 0.21], 0.036, 0.036, frame, palette));
  machine.add(rollerPad([0.04, 0.53, 0.21], [0.2, 0.53, 0.21], 0.058, palette));
  machine.add(rollerPad([-0.04, 0.53, 0.21], [-0.2, 0.53, 0.21], 0.058, palette));

  // Tall weight stack tower at +Z
  machine.add(
    weightStackTower([0, 0, 0.68], 0, palette, {
      height: 1.96,
      numPlates: 12,
      liftedCount: 6,
      liftGap: 0.07,
    }),
  );

  // Overhead boom extending back over seat + twin diagonal braces anchored to tower uprights
  machine.add(
    boxTube([0, 1.93, 0.68], [0, 1.93, 0.1], 0.064, 0.064, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  for (const s of [-1, 1]) {
    machine.add(boxTube([s * 0.24, 1.58, 0.68], [0, 1.93, 0.38], 0.05, 0.05, frame, palette));
  }

  // Pulleys & vertical cable dropping to angled lat bar
  machine.add(
    pulleyAndCable(
      [
        [0, 1.83, 0.68],
        [0, 1.88, 0.64],
        [0, 1.87, 0.13],
        [0, 1.24, 0.13],
      ],
      [1, 2],
      palette,
      { carabinerAtEnd: true },
    ),
  );

  // Wide angled lat bar
  machine.add(
    handleGrip(null, null, 'angledLat', palette, {
      center: [0, 1.21, 0.13],
      innerHalfSpan: 0.28,
      wingLength: 0.21,
      wingDropDeg: 22,
    }),
  );

  root.add(machine);

  // Character seated under rollers pulling lat bar down (pronated overhand grip)
  const drop = THREE.MathUtils.degToRad(22);
  rig.applyPose({
    hipHalfWidth: 0.125,
    pelvisPos: [0, 0.44, -0.02],
    pelvisPitchDeg: 0,
    torsoPitchDeg: -9.5,
    neckPitchDeg: 6,
    arms: {
      L: {
        target: [0.37, 1.174, 0.13],
        pole: [0.45, -0.25, -0.35],
        hand: {
          gripAxis: [-Math.cos(drop), Math.sin(drop), 0],
          palmOutHint: [0, -0.35, 0.94],
          fingerCurl: 1.2,
        },
      },
      R: {
        target: [-0.37, 1.174, 0.13],
        pole: [-0.45, -0.25, -0.35],
        hand: {
          gripAxis: [-Math.cos(drop), -Math.sin(drop), 0],
          palmOutHint: [0, -0.35, 0.94],
          fingerCurl: 1.2,
        },
      },
    },
    legs: {
      L: {
        ankle: [0.125, 0.09, 0.275],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
      R: {
        ankle: [-0.125, 0.09, 0.275],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -54,
      pitchDeg: 14,
      fovDeg: 30,
      target: [0, 0.94, 0.26],
      targetWidthPct: 0.87,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [{ x: 0, z: 0.2, rx: 0.26, rz: 0.55, opacity: 0.12 }],
  };
}
