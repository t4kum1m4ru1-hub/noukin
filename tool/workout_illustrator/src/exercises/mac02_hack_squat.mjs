import * as THREE from '/vendor/three/build/three.module.js';
import {
  boxTube,
  handleGrip,
  plateHornWithDiscs,
  rubberFoot,
  upholsteryPad,
} from '../machines/machine_parts.mjs';

export const meta = {
  id: 'mac2',
  slug: 'mac02_hack_squat',
  outputFilename: 'mac02_hack_squat.png',
};

export function buildScene(rig, palette) {
  const root = new THREE.Group();
  root.name = meta.slug;

  const machine = new THREE.Group();
  machine.name = 'machine_hack_squat';
  const frame = palette.steelFrame;

  // Twin base rails & 3 crossbars with 6 stepped rubber feet
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.32, 0.052, -1.14], [s * 0.32, 0.052, 0.58], 0.062, 0.062, frame, palette, {
        capStart: true,
        capEnd: true,
      }),
    );
  }
  for (const z of [-1.12, -0.28, 0.56]) {
    machine.add(boxTube([-0.36, 0.052, z], [0.36, 0.052, z], 0.06, 0.06, frame, palette));
    machine.add(rubberFoot(-0.36, z, palette));
    machine.add(rubberFoot(0.36, z, palette));
  }
  for (const z of [0.22, 0.46]) {
    machine.add(boxTube([-0.32, 0.052, z], [0.32, 0.052, z], 0.052, 0.052, frame, palette));
  }

  // Tall rear uprights, top crossbar & diagonal gussets
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.23, 0.052, -1.12], [s * 0.23, 1.32, -1.12], 0.062, 0.062, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      boxTube([s * 0.23, 0.72, -1.12], [s * 0.32, 0.055, -0.68], 0.05, 0.05, frame, palette),
    );
    // Twin 45-degree guide rails with satin silver slide tracks
    machine.add(
      boxTube([s * 0.23, 0.08, -0.06], [s * 0.23, 1.26, -1.14], 0.058, 0.058, frame, palette, {
        silverTrack: true,
        upHint: [0, 1, 1],
        capStart: true,
        capEnd: true,
      }),
    );
  }
  machine.add(boxTube([-0.23, 1.28, -1.12], [0.23, 1.28, -1.12], 0.06, 0.06, frame, palette));

  // Angled front footplate & twin support struts
  machine.add(
    upholsteryPad(
      [0, 0.155, 0.35],
      [0, 0.883, -0.469],
      [0, 0.469, 0.883],
      0.54,
      0.4,
      0.055,
      palette,
      { isFootplate: true },
    ),
  );
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.2, 0.052, 0.46], [s * 0.2, 0.15, 0.42], 0.048, 0.048, frame, palette),
    );
    machine.add(
      boxTube([s * 0.2, 0.052, 0.22], [s * 0.2, 0.09, 0.26], 0.048, 0.048, frame, palette),
    );
  }

  // Moving sled carriage sleeves, crossbars, 42-deg backrest, shoulder pads, handles & plate horns
  for (const s of [-1, 1]) {
    machine.add(
      boxTube([s * 0.23, 0.48, -0.42], [s * 0.23, 0.7, -0.62], 0.076, 0.076, frame, palette),
    );
    // Gussets connecting backrest backing to carriage
    machine.add(
      boxTube([s * 0.16, 0.56, -0.48], [s * 0.23, 0.56, -0.49], 0.048, 0.048, frame, palette),
    );
    machine.add(
      boxTube([s * 0.16, 0.74, -0.63], [s * 0.23, 0.68, -0.60], 0.048, 0.048, frame, palette),
    );
    // Shoulder pads & mounting brackets (widened clear of head_block)
    machine.add(
      boxTube([s * 0.21, 0.78, -0.64], [s * 0.21, 0.88, -0.43], 0.046, 0.046, frame, palette),
    );
    machine.add(
      upholsteryPad(
        [s * 0.21, 0.856, -0.404],
        [0, -0.743, 0.669],
        [0, 0.669, 0.743],
        0.095,
        0.24,
        0.075,
        palette,
      ),
    );
    // Upper side handles routed forward & below sleeves/elbows from sled carriage
    machine.add(
      boxTube([s * 0.23, 0.54, -0.48], [s * 0.3, 0.58, 0.02], 0.04, 0.04, frame, palette, {
        capEnd: true,
      }),
    );
    machine.add(
      boxTube([s * 0.3, 0.58, 0.02], [s * 0.3, 0.86, 0.02], 0.04, 0.04, frame, palette),
    );
    machine.add(
      handleGrip(
        [s * 0.3, 0.86, 0.02],
        [s * 0.3, 1.04, -0.06],
        'dualStub',
        palette,
        { gripFracs: [0.68], sleeveLen: 0.12 },
      ),
    );
    // Lateral plate horns shifted lower/rearward & outboard clear of sleeves
    machine.add(
      boxTube([s * 0.23, 0.54, -0.48], [s * 0.32, 0.45, -0.56], 0.048, 0.048, frame, palette),
    );
    machine.add(
      plateHornWithDiscs(
        [s * 0.32, 0.45, -0.56],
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
  machine.add(boxTube([-0.23, 0.54, -0.48], [0.23, 0.54, -0.48], 0.054, 0.054, frame, palette));
  machine.add(boxTube([-0.26, 0.78, -0.64], [0.26, 0.78, -0.64], 0.052, 0.052, frame, palette));

  machine.add(
    upholsteryPad(
      [0, 0.574, -0.42],
      [0, 0.669, 0.743],
      [0, 0.743, -0.669],
      0.36,
      0.58,
      0.075,
      palette,
    ),
  );

  root.add(machine);

  // Standing ~90-deg hack squat pose
  rig.applyPose({
    hipHalfWidth: 0.115,
    pelvisPos: [0, 0.48, -0.12],
    pelvisPitchDeg: -42,
    torsoPitchDeg: 0,
    neckPitchDeg: 36,
    headPitchDeg: 6,
    arms: {
      L: {
        target: [0.3, 0.98, -0.03],
        pole: [0.25, -0.8, -0.35],
        hand: { gripAxis: [0, 0.91, -0.41], palmOutHint: [-0.92, 0.25, -0.3], fingerCurl: 1.2 },
      },
      R: {
        target: [-0.3, 0.98, -0.03],
        pole: [-0.25, -0.8, -0.35],
        hand: { gripAxis: [0, -0.91, 0.41], palmOutHint: [0.92, 0.25, -0.3], fingerCurl: 1.2 },
      },
    },
    legs: {
      L: {
        ankle: [0.115, 0.255, 0.295],
        pole: [0.05, 0.5, 1.0],
        foot: { soleNormal: [0, 0.883, -0.469], toeDir: [0, 0.469, 0.883] },
      },
      R: {
        ankle: [-0.115, 0.255, 0.295],
        pole: [-0.05, 0.5, 1.0],
        foot: { soleNormal: [0, 0.883, -0.469], toeDir: [0, 0.469, 0.883] },
      },
    },
  });

  root.add(rig.root);

  return {
    root,
    camera: {
      yawDeg: -56,
      pitchDeg: 16,
      fovDeg: 30,
      target: [0, 0.6, -0.3],
      targetWidthPct: 0.88,
      targetHeightPct: 0.9,
    },
    extraFloorDecals: [
      { x: 0, z: -0.7, rx: 0.34, rz: 0.42, opacity: 0.11 },
      { x: 0, z: 0.2, rx: 0.34, rz: 0.36, opacity: 0.11 },
    ],
  };
}
