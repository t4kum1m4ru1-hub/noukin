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
  id: 'mac28',
  slug: 'mac28_rotary_torso',
  outputFilename: 'mac28_rotary_torso.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_rotary_torso';
  const frame = palette.steelFrame;

  const pelvisZ = -0.02;
  const pRad = THREE.MathUtils.degToRad(20);
  const sinP = Math.sin(pRad);
  const cosP = Math.cos(pRad);
  const pPt = (xp, y, zp) => [
    xp * cosP + zp * sinP,
    y,
    pelvisZ - xp * sinP + zp * cosP,
  ];

  const cRad = THREE.MathUtils.degToRad(-22);
  const sinC = Math.sin(cRad);
  const cosC = Math.cos(cRad);
  const cPt = (xc, y, zc) => [
    xc * cosC + zc * sinC,
    y,
    pelvisZ - xc * sinC + zc * cosC,
  ];

  // Base spine, mid crossbar, twin wide lateral rails & front crossbar (clear of rotated sneakers)
  machine.add(
    boxTube([0, 0.052, -0.68], [0, 0.052, -0.02], 0.06, 0.06, frame, palette),
  );
  machine.add(
    boxTube([-0.39, 0.052, -0.02], [0.39, 0.052, -0.02], 0.058, 0.058, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.37, 0.052, -0.02], [s * 0.37, 0.052, 0.56], 0.056, 0.056, frame, palette),
    );
  }
  machine.add(
    boxTube([-0.39, 0.052, 0.56], [0.39, 0.052, 0.56], 0.058, 0.058, frame, palette),
  );
  machine.add(rubberFoot(-0.37, 0.56, palette));
  machine.add(rubberFoot(0.37, 0.56, palette));

  // Swivel seat post & pad rotated +20 deg matching pelvis
  machine.add(
    boxTube([0, 0.052, pelvisZ], [0, 0.33, pelvisZ], 0.062, 0.062, frame, palette),
  );
  machine.add(
    upholsteryPad(
      [0, 0.345, pelvisZ],
      [0, 1, 0],
      [-sinP, 0, -cosP],
      0.38,
      0.34,
      0.07,
      palette,
    ),
  );

  // Fixed lower knee-restraint frame & outer knee rollers in +20 deg pelvis frame
  machine.add(
    boxTube([0, 0.24, pelvisZ], pPt(0, 0.24, 0.39), 0.048, 0.048, frame, palette),
  );
  machine.add(
    boxTube(pPt(0, 0.24, 0.39), pPt(0, 0.39, 0.39), 0.048, 0.048, frame, palette, {
      capEnd: true,
    }),
  );
  machine.add(
    boxTube(
      pPt(-0.235, 0.39, 0.39),
      pPt(0.235, 0.39, 0.39),
      0.042,
      0.042,
      frame,
      palette,
      { capStart: true, capEnd: true },
    ),
  );
  for (const s of [-1, 1]) {
    machine.add(
      boxTube(
        pPt(s * 0.228, 0.39, 0.39),
        pPt(s * 0.228, 0.39, 0.27),
        0.038,
        0.038,
        frame,
        palette,
      ),
    );
    machine.add(
      rollerPad(
        pPt(s * 0.228, 0.39, 0.18),
        pPt(s * 0.228, 0.39, 0.34),
        0.052,
        palette,
      ),
    );
  }

  // Rear weight stack tower & overhead rotary turret boom (clear above voxel hair)
  machine.add(
    weightStackTower([0, 0, -0.6], 0, palette, {
      height: 1.61,
      numPlates: 12,
      liftedCount: 5,
      liftGap: 0.07,
    }),
  );
  machine.add(
    boxTube([0, 0.052, -0.26], [0, 1.58, -0.26], 0.056, 0.056, frame, palette),
  );
  machine.add(
    boxTube([0, 1.58, -0.6], [0, 1.58, pelvisZ], 0.062, 0.062, frame, palette, {
      capStart: true,
      capEnd: true,
    }),
  );
  machine.add(
    boxTube([0, 1.58, pelvisZ], [0, 1.36, pelvisZ], 0.052, 0.052, frame, palette),
  );
  const cam = buildWeightDisc(0.13, 0.03, palette);
  cam.position.set(0, 1.51, pelvisZ);
  machine.add(cam);

  // Twisted upper chest-pad yoke & vertical handles rotated -22 deg with torso
  machine.add(
    boxTube(
      cPt(-0.29, 1.36, 0),
      cPt(0.29, 1.36, 0),
      0.048,
      0.048,
      frame,
      palette,
      { capStart: true, capEnd: true },
    ),
  );
  for (const s of [-1, 1]) {
    machine.add(
      boxTube(
        cPt(s * 0.28, 1.36, 0),
        cPt(s * 0.28, 1.36, 0.45),
        0.044,
        0.044,
        frame,
        palette,
        { capStart: true, capEnd: true },
      ),
    );
    machine.add(
      boxTube(
        cPt(s * 0.28, 1.36, 0.45),
        cPt(s * 0.28, 0.58, 0.45),
        0.044,
        0.044,
        frame,
        palette,
        { capStart: true, capEnd: true },
      ),
    );
    machine.add(
      boxTube(
        cPt(s * 0.28, 0.85, 0.45),
        cPt(s * 0.28, 0.85, 0.34),
        0.036,
        0.036,
        frame,
        palette,
        { capEnd: true },
      ),
    );
    machine.add(
      boxTube(
        cPt(s * 0.28, 0.85, 0.34),
        cPt(s * 0.17, 0.85, 0.34),
        0.036,
        0.036,
        frame,
        palette,
      ),
    );
    machine.add(
      handleGrip(
        cPt(s * 0.17, 0.65, 0.34),
        cPt(s * 0.17, 0.85, 0.34),
        'dualStub',
        palette,
        { gripFracs: [0.45], sleeveLen: 0.13 },
      ),
    );
    machine.add(
      boxTube(
        cPt(s * 0.28, 0.58, 0.45),
        cPt(s * 0.28, 0.58, 0.195),
        0.038,
        0.038,
        frame,
        palette,
      ),
    );
  }
  machine.add(
    boxTube(
      cPt(-0.28, 0.58, 0.195),
      cPt(0.28, 0.58, 0.195),
      0.038,
      0.038,
      frame,
      palette,
    ),
  );
  machine.add(
    boxTube(
      cPt(0, 0.58, 0.195),
      cPt(0, 0.73, 0.195),
      0.042,
      0.042,
      frame,
      palette,
    ),
  );

  // Upper chest cushion facing twisted torso (-chestFwd), noBacking for clean silhouette
  machine.add(
    upholsteryPad(
      cPt(0, 0.73, 0.156),
      [-sinC, 0, -cosC],
      [0, 1, 0],
      0.34,
      0.2,
      0.065,
      palette,
      { noBacking: true },
    ),
  );

  // Overhead pulley & cable to rotary cam disc
  machine.add(
    pulleyAndCable(
      [
        [0, 1.5, -0.6],
        [0, 1.55, -0.57],
        [0, 1.55, -0.12],
        [0.1, 1.51, pelvisZ],
      ],
      [1, 2],
      palette,
    ),
  );

  root.add(machine);

  // Character: hips locked +20 deg, torso twisted -42 deg against chest pad
  const lAnkle = pPt(0.115, 0.09, 0.295);
  const rAnkle = pPt(-0.115, 0.09, 0.295);
  const lTarget = cPt(0.17, 0.74, 0.34);
  const rTarget = cPt(-0.17, 0.74, 0.34);

  rig.applyPose({
    hipHalfWidth: 0.115,
    pelvisPos: [0, 0.44, pelvisZ],
    pelvisYawDeg: 20,
    torsoYawDeg: -42,
    neckYawDeg: 10,
    arms: {
      L: {
        target: lTarget,
        pole: [0.845, -0.25, -0.09],
        hand: {
          gripAxis: [0, 1, 0],
          palmOutHint: [-cosC, 0, sinC],
          fingerCurl: 1.2,
        },
      },
      R: {
        target: rTarget,
        pole: [-0.545, -0.25, -0.652],
        hand: {
          gripAxis: [0, -1, 0],
          palmOutHint: [cosC, 0, -sinC],
          fingerCurl: 1.2,
        },
      },
    },
    legs: {
      L: {
        ankle: lAnkle,
        pole: [sinP, 0.3, cosP],
        foot: { soleNormal: [0, 1, 0], toeDir: [sinP, 0, cosP] },
      },
      R: {
        ankle: rAnkle,
        pole: [sinP, 0.3, cosP],
        foot: { soleNormal: [0, 1, 0], toeDir: [sinP, 0, cosP] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -46,
      pitchDeg: 16,
      fovDeg: 30,
      target: [-0.02, 0.68, -0.02],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [{ x: 0, z: -0.08, rx: 0.28, rz: 0.56, opacity: 0.12 }],
  };
}
