import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  buildWeightDisc,
  handleGrip,
  pulleyAndCable,
  rubberFoot,
  upholsteryPad,
  weightStackTower,
} from '../machines/machine_parts.mjs';

export const meta = {
  id: 'mac7',
  slug: 'mac07_abduction_adduction',
  outputFilename: 'mac07_abduction_adduction.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_abduction_adduction';
  const frame = palette.steelFrame;

  // Base spine, rear & front crossbars, and 4 rubber feet
  machine.add(
    boxTube([0, 0.052, -0.44], [0, 0.052, 0.86], 0.06, 0.06, frame, palette, { capStart: true }),
  );
  machine.add(boxTube([-0.28, 0.052, -0.42], [0.28, 0.052, -0.42], 0.058, 0.058, frame, palette));
  machine.add(rubberFoot(-0.28, -0.42, palette));
  machine.add(rubberFoot(0.28, -0.42, palette));
  machine.add(boxTube([-0.32, 0.052, 0.48], [0.32, 0.052, 0.48], 0.052, 0.052, frame, palette));
  machine.add(rubberFoot(-0.32, 0.48, palette, 0, 0.9));
  machine.add(rubberFoot(0.32, 0.48, palette, 0, 0.9));

  // Seat post & 5-deg reclined seat
  machine.add(boxTube([0, 0.052, -0.04], [0, 0.33, -0.04], 0.058, 0.058, frame, palette));
  machine.add(
    upholsteryPad(
      [0, 0.345, -0.04],
      [0, 0.996, 0.087],
      [0, 0.087, -0.996],
      0.38,
      0.34,
      0.07,
      palette,
    ),
  );

  // Backrest column & 14-deg reclined backrest
  machine.add(
    boxTube([0, 0.052, -0.22], [0, 0.98, -0.44], 0.056, 0.056, frame, palette, { capEnd: true }),
  );
  machine.add(boxTube([0, 0.68, -0.38], [0, 0.68, -0.3], 0.048, 0.048, frame, palette));
  machine.add(
    upholsteryPad(
      [0, 0.68, -0.27],
      [0, 0.242, 0.97],
      [0, 0.97, -0.242],
      0.34,
      0.54,
      0.075,
      palette,
    ),
  );

  // Side handles, dual pivoting thigh-pad wings & low stirrup footrests
  machine.add(boxTube([-0.12, 0.18, 0.02], [0.12, 0.18, 0.02], 0.036, 0.036, frame, palette));
  for (const s of [-1, 1]) {
    // Handle bracket routed below seat & outboard clear of shorts/waist
    machine.add(boxTube([0, 0.28, -0.04], [s * 0.32, 0.28, -0.12], 0.04, 0.04, frame, palette));
    machine.add(boxTube([s * 0.32, 0.28, -0.12], [s * 0.32, 0.35, -0.12], 0.04, 0.04, frame, palette));
    machine.add(
      handleGrip([s * 0.32, 0.35, -0.14], [s * 0.32, 0.49, -0.06], 'dualStub', palette, {
        gripFracs: [0.55],
        sleeveLen: 0.12,
      }),
    );

    // Pivot post & cam hub
    machine.add(boxTube([s * 0.12, 0.052, 0.02], [s * 0.12, 0.29, 0.02], 0.048, 0.048, frame, palette));
    const camHub = buildWeightDisc(0.062, 0.03, palette);
    camHub.position.set(s * 0.12, 0.29, 0.02);
    machine.add(camHub);

    // Swinging arm, outboard thigh-pad upright & outer thigh pad (tangent to outer thighs, clear of knees)
    machine.add(
      boxTube([s * 0.12, 0.29, 0.02], [s * 0.405, 0.29, 0.165], 0.042, 0.042, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      boxTube([s * 0.405, 0.29, 0.165], [s * 0.405, 0.432, 0.165], 0.038, 0.038, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      boxTube([s * 0.405, 0.432, 0.165], [s * 0.355, 0.432, 0.165], 0.036, 0.036, frame, palette),
    );
    machine.add(
      upholsteryPad(
        [s * 0.34, 0.432, 0.165],
        [-s * 0.85, 0, 0.52],
        [0, 1, 0],
        0.16,
        0.13,
        0.055,
        palette,
      ),
    );

    // Low footrest stirrup routed outboard clear of shins, socks & sneakers
    machine.add(boxTube([s * 0.376, 0.29, 0.15], [s * 0.376, 0.025, 0.22], 0.034, 0.034, frame, palette));
    machine.add(boxTube([s * 0.376, 0.025, 0.22], [s * 0.28, 0.025, 0.22], 0.028, 0.028, frame, palette));
    machine.add(
      upholsteryPad(
        [s * 0.28, 0.045, 0.23],
        [0, 1, 0],
        [0, 0, 1],
        0.14,
        0.18,
        0.03,
        palette,
        { isFootplate: true },
      ),
    );
  }

  // Front weight stack tower & pulley/cable (lower pulley at z=0.68 -> 0.18m clear of tower center)
  machine.add(
    weightStackTower([0, 0, 0.86], 0, palette, {
      width: 0.44,
      depth: 0.26,
      height: 1.24,
      numPlates: 10,
      liftedCount: 4,
      liftGap: 0.06,
    }),
  );
  machine.add(boxTube([0, 0.052, 0.68], [0, 0.2, 0.68], 0.042, 0.042, frame, palette));
  machine.add(boxTube([0, 1.21, 0.86], [0, 1.21, 0.74], 0.05, 0.05, frame, palette, { capEnd: true }));
  machine.add(
    pulleyAndCable(
      [
        [0, 1.11, 0.86],
        [0, 1.17, 0.78],
        [0, 0.18, 0.68],
        [0, 0.18, 0.02],
      ],
      [1, 2],
      palette,
      { cableRadius: 0.008 },
    ),
  );

  root.add(machine);

  // Seated hip abduction pose with wide thighs pressing outer pads
  rig.applyPose({
    hipHalfWidth: 0.115,
    pelvisPos: [0, 0.44, -0.04],
    pelvisPitchDeg: 0,
    torsoPitchDeg: -12,
    neckPitchDeg: 8,
    headPitchDeg: 4,
    arms: {
      L: {
        target: [0.32, 0.427, -0.096],
        pole: [0.35, -0.2, -0.9],
        hand: { gripAxis: [0, 0.87, 0.5], palmOutHint: [-0.95, 0.2, -0.2], fingerCurl: 1.2 },
      },
      R: {
        target: [-0.32, 0.427, -0.096],
        pole: [-0.35, -0.2, -0.9],
        hand: { gripAxis: [0, -0.87, -0.5], palmOutHint: [0.95, 0.2, -0.2], fingerCurl: 1.2 },
      },
    },
    legs: {
      L: {
        ankle: [0.28, 0.15, 0.22],
        pole: [0.55, 0.45, 0.7],
        foot: { soleNormal: [0, 1, 0], toeDir: [0.35, 0, 0.937] },
      },
      R: {
        ankle: [-0.28, 0.15, 0.22],
        pole: [-0.55, 0.45, 0.7],
        foot: { soleNormal: [0, 1, 0], toeDir: [-0.35, 0, 0.937] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -48,
      pitchDeg: 19,
      fovDeg: 30,
      target: [0, 0.54, 0.28],
      targetWidthPct: 0.88,
      targetHeightPct: 0.89,
    },
    extraFloorDecals: [{ x: 0, z: 0.22, rx: 0.28, rz: 0.55, opacity: 0.12 }],
  };
}
