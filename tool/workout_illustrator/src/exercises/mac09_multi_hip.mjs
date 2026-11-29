import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  buildWeightDisc,
  handleGrip,
  pulleyAndCable,
  rollerPad,
  rubberFoot,
  upholsteryPad,
  weightStackTower,
} from '../machines/machine_parts.mjs';

export const meta = {
  id: 'mac9',
  slug: 'mac09_multi_hip',
  outputFilename: 'mac09_multi_hip.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_multi_hip';
  const frame = palette.steelFrame;

  // Center spine rail & rear crossbar with 2 rubber feet
  machine.add(
    boxTube([0, 0.052, -0.34], [0, 0.052, 0.62], 0.06, 0.06, frame, palette, { capStart: true }),
  );
  machine.add(boxTube([-0.28, 0.052, -0.32], [0.28, 0.052, -0.32], 0.058, 0.058, frame, palette));
  machine.add(rubberFoot(-0.28, -0.32, palette));
  machine.add(rubberFoot(0.28, -0.32, palette));

  // Low standing step platform
  machine.add(boxTube([-0.18, 0.052, 0], [0.18, 0.052, 0], 0.05, 0.05, frame, palette));
  machine.add(
    upholsteryPad([0, 0.085, 0], [0, 1, 0], [0, 0, 1], 0.44, 0.4, 0.05, palette, {
      isFootplate: true,
    }),
  );

  // Tall weight stack tower (+Z) & short top boom
  machine.add(
    weightStackTower([0, 0, 0.58], 0, palette, {
      width: 0.48,
      depth: 0.28,
      height: 1.72,
      numPlates: 12,
      liftedCount: 5,
      liftGap: 0.07,
    }),
  );
  machine.add(boxTube([0, 1.69, 0.58], [0, 1.69, 0.36], 0.056, 0.056, frame, palette, { capEnd: true }));

  // Front chest/torso support pad & twin vertical grip handles
  machine.add(boxTube([0, 0.052, 0.34], [0, 1.22, 0.34], 0.054, 0.054, frame, palette, { capEnd: true }));
  machine.add(boxTube([0, 1.18, 0.34], [0, 1.18, 0.58], 0.05, 0.05, frame, palette));
  machine.add(boxTube([0, 1.04, 0.28], [0, 1.04, 0.34], 0.044, 0.044, frame, palette));
  machine.add(
    upholsteryPad(
      [0, 1.04, 0.26],
      [0, 0.342, -0.94],
      [0, 0.94, 0.342],
      0.26,
      0.24,
      0.065,
      palette,
    ),
  );
  for (const s of [-1, 1]) {
    // Horizontal brackets attached to top & bottom ends of vertical grips, clear of hands
    machine.add(boxTube([0, 1.16, 0.34], [s * 0.22, 1.16, 0.36], 0.036, 0.036, frame, palette));
    machine.add(boxTube([0, 0.94, 0.34], [s * 0.22, 0.94, 0.36], 0.036, 0.036, frame, palette));
    machine.add(
      handleGrip([s * 0.22, 0.94, 0.36], [s * 0.22, 1.16, 0.36], 'dualStub', palette, {
        gripFracs: [0.5],
        sleeveLen: 0.14,
      }),
    );
  }

  // Hip-height cam pivot stanchion, cam disc & swinging rear kickback roller arm (-X side)
  machine.add(
    boxTube([-0.26, 0.052, 0.26], [-0.26, 0.84, 0.26], 0.052, 0.052, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(boxTube([-0.26, 0.052, 0.26], [0, 0.052, 0.26], 0.052, 0.052, frame, palette));
  machine.add(
    boxTube([-0.24, 0.82, 0.58], [-0.26, 0.82, 0.02], 0.048, 0.048, frame, palette, {
      capEnd: true,
    }),
  );
  // Diagonal brace routed below hand height
  machine.add(boxTube([-0.24, 0.9, 0.58], [-0.26, 0.82, 0.26], 0.044, 0.044, frame, palette));

  const camDisc = buildWeightDisc(0.095, 0.028, palette);
  camDisc.rotation.z = Math.PI / 2;
  camDisc.position.set(-0.26, 0.82, 0.02);
  machine.add(camDisc);

  machine.add(
    boxTube([-0.26, 0.82, 0.02], [-0.26, 0.468, -0.408], 0.042, 0.042, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(rollerPad([-0.26, 0.468, -0.408], [-0.02, 0.468, -0.408], 0.055, palette));

  // Lower pulley post at z=0.43 (|0.43 - 0.58| = 0.15m > 0.12m) & cable routing
  machine.add(boxTube([-0.24, 0.052, 0.43], [-0.24, 0.76, 0.43], 0.04, 0.04, frame, palette));
  machine.add(boxTube([-0.24, 0.052, 0.43], [0, 0.052, 0.43], 0.04, 0.04, frame, palette));
  machine.add(
    pulleyAndCable(
      [
        [-0.26, 0.74, 0.02],
        [-0.24, 0.74, 0.43],
        [0, 1.65, 0.43],
        [0, 1.66, 0.56],
        [0, 1.59, 0.58],
      ],
      [1, 2, 3],
      palette,
      { cableRadius: 0.008 },
    ),
  );

  root.add(machine);

  // Standing left leg + rear kickback right leg pressing roller pad
  rig.applyPose({
    pelvisPos: [0, 0.79, -0.04],
    pelvisPitchDeg: 14,
    torsoPitchDeg: 10,
    neckPitchDeg: -14,
    headPitchDeg: -6,
    arms: {
      L: {
        target: [0.22, 1.04, 0.36],
        pole: [0.25, -0.8, -0.5],
        hand: { gripAxis: [0, 1, 0], palmOutHint: [-1, 0, 0], fingerCurl: 1.2 },
      },
      R: {
        target: [-0.22, 1.04, 0.36],
        pole: [-0.25, -0.8, -0.5],
        hand: { gripAxis: [0, -1, 0], palmOutHint: [1, 0, 0], fingerCurl: 1.2 },
      },
    },
    legs: {
      L: {
        ankle: [0.105, 0.2, -0.02],
        pole: [0, 0.2, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
      R: {
        ankle: [-0.115, 0.35, -0.4],
        pole: [0, 0.2, 1.0],
        foot: { soleNormal: [0, 0.8, -0.6], toeDir: [0, 0.6, 0.8] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -62,
      pitchDeg: 15,
      fovDeg: 30,
      target: [-0.04, 0.84, 0.08],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [{ x: 0, z: 0.06, rx: 0.26, rz: 0.45, opacity: 0.14 }],
  };
}
