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
  id: 'mac15',
  slug: 'mac15_seated_dip',
  outputFilename: 'mac15_seated_dip.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_seated_dip';
  const frame = palette.steelFrame;

  // Base spine, front & mid crossbars + 4 rubber feet
  machine.add(
    boxTube([0, 0.052, -0.68], [0, 0.052, 0.56], 0.06, 0.06, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(boxTube([-0.3, 0.052, 0.54], [0.3, 0.052, 0.54], 0.058, 0.058, frame, palette));
  machine.add(boxTube([-0.36, 0.052, -0.26], [0.36, 0.052, -0.26], 0.058, 0.058, frame, palette));
  machine.add(rubberFoot(-0.3, 0.54, palette));
  machine.add(rubberFoot(0.3, 0.54, palette));
  machine.add(rubberFoot(-0.36, -0.26, palette));
  machine.add(rubberFoot(0.36, -0.26, palette));

  // Seat post, seat pad & upright backrest
  machine.add(boxTube([0, 0.052, -0.02], [0, 0.33, -0.02], 0.058, 0.058, frame, palette));
  machine.add(
    upholsteryPad([0, 0.345, -0.02], [0, 1, 0], [0, 0, -1], 0.38, 0.34, 0.07, palette),
  );
  machine.add(
    boxTube([0, 0.052, -0.19], [0, 0.86, -0.17], 0.054, 0.054, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(
    upholsteryPad(
      [0, 0.64, -0.145],
      [0, -0.04, 0.999],
      [0, 0.999, 0.04],
      0.3,
      0.44,
      0.07,
      palette,
    ),
  );

  // Thigh hold-down roller stanchion & dual rollers
  machine.add(
    boxTube([0, 0.052, 0.44], [0, 0.54, 0.245], 0.055, 0.055, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(boxTube([-0.18, 0.53, 0.225], [0.18, 0.53, 0.225], 0.036, 0.036, frame, palette));
  machine.add(rollerPad([0.04, 0.53, 0.225], [0.18, 0.53, 0.225], 0.055, palette));
  machine.add(rollerPad([-0.04, 0.53, 0.225], [-0.18, 0.53, 0.225], 0.055, palette));

  // Rear weight stack tower & separate pulley stanchion forward of stack
  machine.add(
    weightStackTower([0, 0, -0.6], 0, palette, {
      height: 1.44,
      numPlates: 11,
      liftedCount: 5,
      liftGap: 0.07,
    }),
  );
  machine.add(
    boxTube([0, 1.41, -0.6], [0, 1.41, -0.36], 0.06, 0.06, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([0, 0.052, -0.38], [0, 1.41, -0.38], 0.054, 0.054, frame, palette, {
      capEnd: true,
    }),
  );

  // Twin low dip pivot uprights, axle, upright cable crank & side dip levers
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.34, 0.052, -0.26], [s * 0.34, 0.62, -0.26], 0.054, 0.054, frame, palette, {
        capEnd: true,
      }),
    );
  }
  machine.add(
    boxTube([-0.39, 0.58, -0.26], [0.39, 0.58, -0.26], 0.048, 0.048, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([0, 0.58, -0.26], [0, 0.72, -0.26], 0.042, 0.042, frame, palette, {
      capEnd: true,
    }),
  );

  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.38, 0.58, -0.26], [s * 0.38, 0.465, 0.11], 0.044, 0.044, frame, palette, {
        capStart: true,
        capEnd: true,
      }),
    );
    machine.add(boxTube([s * 0.38, 0.465, 0.11], [s * 0.285, 0.465, 0.11], 0.04, 0.04, frame, palette));
    machine.add(
      handleGrip([s * 0.285, 0.465, 0.11], [s * 0.285, 0.465, -0.05], 'straight', palette, {
        gripFracs: [0.5],
        sleeveLen: 0.12,
      }),
    );
  }

  // Cable routing from weight stack over top/lower guide pulleys to dip crank
  machine.add(
    pulleyAndCable(
      [
        [0, 1.31, -0.6],
        [0, 1.36, -0.58],
        [0, 1.36, -0.38],
        [0, 0.72, -0.38],
        [0, 0.72, -0.26],
      ],
      [1, 2, 3],
      palette,
      { carabinerAtEnd: true },
    ),
  );

  root.add(machine);

  // Seated character leaning slightly forward pressing side dip handles down
  rig.applyPose({
    hipHalfWidth: 0.115,
    pelvisPos: [0, 0.44, -0.02],
    pelvisPitchDeg: 0,
    pelvisYawDeg: 0,
    pelvisRollDeg: 0,
    torsoPitchDeg: 10,
    neckPitchDeg: -4,
    headPitchDeg: 2,
    arms: {
      L: {
        target: [0.285, 0.465, 0.03],
        pole: [0.3, 0.15, -1.0],
        hand: {
          gripAxis: [0, 0, 1],
          palmOutHint: [-1, 0, 0],
          fingerCurl: 1.2,
          thumbCurl: 0.65,
        },
      },
      R: {
        target: [-0.285, 0.465, 0.03],
        pole: [-0.3, 0.15, -1.0],
        hand: {
          gripAxis: [0, 0, -1],
          palmOutHint: [1, 0, 0],
          fingerCurl: 1.2,
          thumbCurl: 0.65,
        },
      },
    },
    legs: {
      L: {
        ankle: [0.115, 0.09, 0.275],
        pole: [0, 0.3, 1.0],
        foot: { soleNormal: [0, 1, 0], toeDir: [0, 0, 1] },
      },
      R: {
        ankle: [-0.115, 0.09, 0.275],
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
      pitchDeg: 16,
      fovDeg: 30,
      target: [0, 0.62, -0.1],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
      bottomMarginPct: 0.045,
    },
    extraFloorDecals: [{ x: 0, z: -0.12, rx: 0.3, rz: 0.56, opacity: 0.12 }],
  };
}
