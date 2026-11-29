import * as THREE from '/vendor/three/build/three.module.js';
import {
  createChamferedBoxGeometry,
  createFacetedPrismGeometry,
  makeMesh,
} from '../rig/geometry_helpers.mjs';

/**
 * Helper: builds an orthonormal frame where local +Y runs from p0 to p1.
 */
function orientBetween(group, p0, p1, upHint = [0, 1, 0]) {
  const a = new THREE.Vector3(...p0);
  const b = new THREE.Vector3(...p1);
  const delta = new THREE.Vector3().subVectors(b, a);
  const len = delta.length();
  if (len < 1e-6) return 0;

  const yAxis = delta.clone().divideScalar(len);
  const hint = new THREE.Vector3(...upHint);
  let xAxis = new THREE.Vector3().crossVectors(hint, yAxis);
  if (xAxis.lengthSq() < 1e-6) {
    const alt = Math.abs(yAxis.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    xAxis = new THREE.Vector3().crossVectors(alt, yAxis);
  }
  xAxis.normalize();
  const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
  xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis).normalize();

  const m = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  group.position.copy(a.clone().add(b).multiplyScalar(0.5));
  group.quaternion.setFromRotationMatrix(m);
  return len;
}

/**
 * 1. boxTube: Straight chamfered rectangular steel tube from p0 to p1,
 * with optional dark rubber end caps and satin-silver sled guide track.
 */
export function boxTube(p0, p1, w, h, material, palette, opts = {}) {
  const group = new THREE.Group();
  group.name = opts.name || 'box_tube';

  const len = orientBetween(group, p0, p1, opts.upHint || [0, 1, 0]);
  if (len < 1e-6) return group;

  const chamfer = opts.chamfer ?? 0.005;
  const beam = makeMesh(
    createChamferedBoxGeometry(w, len, h, chamfer),
    material,
    'tube_body',
  );
  group.add(beam);

  if (opts.capStart) {
    const cap = makeMesh(
      createChamferedBoxGeometry(w + 0.008, 0.014, h + 0.008, 0.003),
      palette.rubberDark,
      'tube_cap_start',
    );
    cap.position.set(0, -len / 2 - 0.007, 0);
    group.add(cap);
  }

  if (opts.capEnd) {
    const cap = makeMesh(
      createChamferedBoxGeometry(w + 0.008, 0.014, h + 0.008, 0.003),
      palette.rubberDark,
      'tube_cap_end',
    );
    cap.position.set(0, len / 2 + 0.007, 0);
    group.add(cap);
  }

  if (opts.silverTrack) {
    const track = makeMesh(
      createChamferedBoxGeometry(w * 0.48, len - 0.02, 0.012, 0.002),
      palette.satinMetal,
      'silver_track',
    );
    track.position.set(0, 0, h / 2 + 0.004);
    group.add(track);
  }

  return group;
}

/**
 * 2. rubberFoot: Two-tier stepped dark charcoal rubber foot resting flush at y=0.
 */
export function rubberFoot(x, z, palette, yawDeg = 0, scale = 1.0) {
  const group = new THREE.Group();
  group.name = 'rubber_foot';
  group.position.set(x, 0, z);
  group.rotation.y = THREE.MathUtils.degToRad(yawDeg);
  group.userData.floorAnchor = { rx: 0.095 * scale, rz: 0.095 * scale, opacity: 0.24 };

  const baseFlange = makeMesh(
    createChamferedBoxGeometry(0.115 * scale, 0.03, 0.115 * scale, 0.004),
    palette.rubberDark,
    'foot_flange',
  );
  baseFlange.position.set(0, 0.015, 0);
  group.add(baseFlange);

  const collar = makeMesh(
    createChamferedBoxGeometry(0.084 * scale, 0.04, 0.084 * scale, 0.004),
    palette.rubberDark,
    'foot_collar',
  );
  collar.position.set(0, 0.05, 0);
  group.add(collar);

  return group;
}

/**
 * 3. upholsteryPad: Chamfered charcoal cushion + inset grey steel backing plate.
 * Local +Z points along normalTowardChar; local +Y aligns with upHint.
 */
export function upholsteryPad(
  center,
  normalTowardChar,
  upHint,
  w,
  h,
  thickness,
  palette,
  opts = {},
) {
  const group = new THREE.Group();
  group.name = opts.name || 'upholstery_pad';
  group.position.set(...center);

  const zAxis = new THREE.Vector3(...normalTowardChar).normalize();
  const up = new THREE.Vector3(...upHint);
  let xAxis = new THREE.Vector3().crossVectors(up, zAxis);
  if (xAxis.lengthSq() < 1e-6) {
    const alt = Math.abs(zAxis.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    xAxis = new THREE.Vector3().crossVectors(alt, zAxis);
  }
  xAxis.normalize();
  const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
  xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis).normalize();

  const m = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  group.quaternion.setFromRotationMatrix(m);

  const bevel = opts.isFootplate ? 0.008 : 0.014;
  const pad = makeMesh(
    createChamferedBoxGeometry(w, h, thickness, bevel),
    palette.upholstery,
    'pad_cushion',
  );
  group.add(pad);

  if (!opts.noBacking) {
    const backT = opts.isFootplate ? 0.024 : 0.018;
    const back = makeMesh(
      createChamferedBoxGeometry(w - 0.03, h - 0.03, backT, 0.004),
      palette.steelFrame,
      'pad_backing',
    );
    back.position.set(0, 0, -thickness / 2 - backT / 2 + 0.004);
    group.add(back);
  }

  return group;
}

/**
 * 4. rollerPad: 12-sided chamfered upholstery cylinder from p0 to p1 + satin axle.
 */
export function rollerPad(p0, p1, radius, palette, opts = {}) {
  const group = new THREE.Group();
  group.name = opts.name || 'roller_pad';
  const len = orientBetween(group, p0, p1, opts.upHint || [0, 1, 0]);
  if (len < 1e-6) return group;

  const mainLen = Math.max(0.02, len - 0.016);
  const cyl = makeMesh(
    createFacetedPrismGeometry(radius, radius, mainLen, 12, true),
    palette.upholstery,
    'roller_body',
  );
  group.add(cyl);

  // Chamfered end caps
  for (const s of [-1, 1]) {
    const cap = makeMesh(
      createFacetedPrismGeometry(
        s > 0 ? radius * 0.84 : radius,
        s > 0 ? radius : radius * 0.84,
        0.01,
        12,
        true,
      ),
      palette.upholstery,
      `roller_cap_${s > 0 ? 'top' : 'bot'}`,
    );
    cap.position.set(0, s * (mainLen / 2 + 0.005), 0);
    group.add(cap);
  }

  // Concentric satin axle
  const axle = makeMesh(
    createFacetedPrismGeometry(0.014, 0.014, len + 0.04, 8, true),
    palette.satinMetal,
    'roller_axle',
  );
  group.add(axle);

  return group;
}

/**
 * 5. weightStackTower: Open-front steel tower with visible stacked charcoal
 * plates (bottom resting, top lifted), twin guide rods, selector stem & pin.
 */
export function weightStackTower(origin, yawDeg, palette, spec = {}) {
  const cfg = {
    width: 0.5,
    depth: 0.3,
    height: 1.56,
    numPlates: 12,
    liftedCount: 5,
    liftGap: 0.07,
    ...spec,
  };

  const group = new THREE.Group();
  group.name = 'weight_stack_tower';
  group.position.set(...origin);
  group.rotation.y = THREE.MathUtils.degToRad(yawDeg);

  const hw = cfg.width / 2;
  const hd = cfg.depth / 2;
  const uX = hw - 0.01;

  // H-base floor rails & 4 rubber feet
  for (const zSign of [-1, 1]) {
    const z = zSign * (hd - 0.03);
    group.add(
      boxTube([-hw, 0.052, z], [hw, 0.052, z], 0.058, 0.058, palette.steelFrame, palette),
    );
    group.add(rubberFoot(-hw, z, palette, 0, 0.92));
    group.add(rubberFoot(hw, z, palette, 0, 0.92));
  }
  group.add(
    boxTube([0, 0.052, -hd + 0.03], [0, 0.052, hd - 0.03], 0.056, 0.056, palette.steelFrame, palette),
  );

  // Twin vertical uprights
  for (const xSign of [-1, 1]) {
    group.add(
      boxTube(
        [xSign * uX, 0.052, 0],
        [xSign * uX, cfg.height - 0.03, 0],
        0.058,
        0.058,
        palette.steelFrame,
        palette,
        { capEnd: true },
      ),
    );
  }

  // Top header beam
  group.add(
    boxTube(
      [-uX - 0.025, cfg.height - 0.03, 0],
      [uX + 0.025, cfg.height - 0.03, 0],
      0.062,
      0.062,
      palette.steelFrame,
      palette,
      { capStart: true, capEnd: true },
    ),
  );

  // Twin satin guide rods
  const rodTop = cfg.height - 0.06;
  for (const xSign of [-1, 1]) {
    const rod = makeMesh(
      createFacetedPrismGeometry(0.013, 0.013, rodTop - 0.07, 8, false),
      palette.satinMetal,
      `tower_rod_${xSign > 0 ? 'L' : 'R'}`,
    );
    rod.position.set(xSign * 0.11, rodTop, 0);
    group.add(rod);
  }

  // Visible individual stacked weight plates
  const plateH = 0.042;
  const plateStep = 0.05;
  const restingCount = cfg.numPlates - cfg.liftedCount;
  const plateGeo = createChamferedBoxGeometry(0.33, plateH, 0.17, 0.005);

  let topLiftedY = 0.13;
  let lowestLiftedY = 0.13;
  for (let i = 0; i < cfg.numPlates; i++) {
    const isLifted = i >= restingCount;
    const yCenter = 0.13 + i * plateStep + (isLifted ? cfg.liftGap : 0);
    const plate = makeMesh(plateGeo, palette.rubberDark, `stack_plate_${i}`);
    plate.position.set(0, yCenter, 0);
    group.add(plate);
    if (i === restingCount) lowestLiftedY = yCenter;
    topLiftedY = yCenter;
  }

  // Center selector stem from top lifted plate up to clevis
  const clevisY = cfg.height - 0.13;
  const stemLen = Math.max(0.08, clevisY - topLiftedY);
  const stem = makeMesh(
    createFacetedPrismGeometry(0.012, 0.012, stemLen, 8, false),
    palette.satinMetal,
    'selector_stem',
  );
  stem.position.set(0, clevisY, 0);
  group.add(stem);

  // Selector pin on lowest lifted plate (protruding front & back slightly)
  const pin = makeMesh(
    createFacetedPrismGeometry(0.009, 0.009, 0.24, 8, true),
    palette.pinAccent,
    'selector_pin',
  );
  pin.rotation.x = Math.PI / 2;
  pin.position.set(0, lowestLiftedY, 0.02);
  group.add(pin);

  return group;
}

/**
 * Builds a single 16-sided stepped-voxel charcoal weight disc (hollow outer rim,
 * visible recessed ring, raised hub) centered at origin with thickness along +Y.
 */
export function buildWeightDisc(radius, thickness, palette) {
  const disc = new THREE.Group();
  disc.name = 'weight_disc';

  // Build 16-sided hollow outer rim so the recessed middle ring is genuinely visible
  const segs = 16;
  const rIn = radius * 0.7;
  const outerShape = new THREE.Shape();
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) outerShape.moveTo(x, y);
    else outerShape.lineTo(x, y);
  }
  outerShape.closePath();

  const hole = new THREE.Path();
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = Math.cos(a) * rIn;
    const y = Math.sin(a) * rIn;
    if (i === 0) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  hole.closePath();
  outerShape.holes.push(hole);

  const rimGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: thickness - 0.006,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.003,
    bevelThickness: 0.003,
  });
  rimGeo.translate(0, 0, -(thickness - 0.006) / 2);
  rimGeo.rotateX(Math.PI / 2);
  const rimNonIdx = rimGeo.toNonIndexed();
  rimGeo.dispose();
  rimNonIdx.computeVertexNormals();

  disc.add(makeMesh(rimNonIdx, palette.rubberDark, 'disc_outer_rim'));

  // Recessed middle ring (genuinely thinner so rim stands proud on both faces)
  const mid = makeMesh(
    createFacetedPrismGeometry(
      radius * 0.72,
      radius * 0.72,
      Math.max(0.014, thickness - 0.018),
      16,
      true,
    ),
    palette.rubberDark,
    'disc_recess',
  );
  disc.add(mid);

  // Raised central hub
  const hub = makeMesh(
    createFacetedPrismGeometry(
      radius * 0.34,
      radius * 0.34,
      thickness + 0.012,
      16,
      true,
    ),
    palette.rubberDark,
    'disc_hub',
  );
  disc.add(hub);

  return disc;
}

/**
 * 6. plateHornWithDiscs: Satin collar + sleeve shaft + stepped-voxel weight discs.
 */
export function plateHornWithDiscs(anchorPos, dirVec, hornLen, discs, palette) {
  const group = new THREE.Group();
  group.name = 'plate_horn';

  const start = new THREE.Vector3(...anchorPos);
  const dir = new THREE.Vector3(...dirVec).normalize();
  const end = start.clone().addScaledVector(dir, hornLen);

  orientBetween(group, [start.x, start.y, start.z], [end.x, end.y, end.z]);

  // Collar flange near start
  const collar = makeMesh(
    createFacetedPrismGeometry(0.042, 0.042, 0.032, 8, true),
    palette.satinMetal,
    'horn_collar',
  );
  collar.position.set(0, -hornLen / 2 + 0.016, 0);
  group.add(collar);

  // Sleeve shaft
  const shaft = makeMesh(
    createFacetedPrismGeometry(0.023, 0.023, hornLen, 8, true),
    palette.satinMetal,
    'horn_shaft',
  );
  group.add(shaft);

  // Stack discs along +Y from collar outward
  let cursor = -hornLen / 2 + 0.034;
  discs.forEach((d, idx) => {
    const r = d.radius ?? 0.2;
    const t = d.thickness ?? 0.055;
    const disc = buildWeightDisc(r, t, palette);
    disc.position.set(0, cursor + t / 2, 0);
    disc.name = `horn_disc_${idx}`;
    group.add(disc);
    cursor += t + 0.008;
  });

  return group;
}

/**
 * 7. pulleyAndCable: Pulley wheels with clevis brackets + taut steel cable path.
 */
export function pulleyAndCable(waypoints, pulleyIndices, palette, opts = {}) {
  const group = new THREE.Group();
  group.name = opts.name || 'pulley_and_cable';

  const pulleySet = new Set(pulleyIndices);
  const wheelRadius = opts.wheelRadius ?? 0.056;
  const cableRadius = opts.cableRadius ?? 0.0075;

  // Render pulleys + U-clevis brackets
  waypoints.forEach((pt, idx) => {
    if (!pulleySet.has(idx)) return;
    const pulleyGroup = new THREE.Group();
    pulleyGroup.position.set(...pt);

    const wheel = makeMesh(
      createFacetedPrismGeometry(wheelRadius, wheelRadius, 0.022, 12, true),
      palette.cableSteel,
      `pulley_wheel_${idx}`,
    );
    wheel.rotation.z = Math.PI / 2;
    pulleyGroup.add(wheel);

    // U-clevis bracket around pulley
    for (const s of [-1, 1]) {
      const cheek = makeMesh(
        createChamferedBoxGeometry(0.01, 0.09, 0.05, 0.002),
        palette.steelFrame,
        `pulley_cheek_${idx}_${s}`,
      );
      cheek.position.set(s * 0.02, 0.018, 0);
      pulleyGroup.add(cheek);
    }
    const topCap = makeMesh(
      createChamferedBoxGeometry(0.052, 0.018, 0.05, 0.002),
      palette.steelFrame,
      `pulley_cap_${idx}`,
    );
    topCap.position.set(0, 0.058, 0);
    pulleyGroup.add(topCap);

    group.add(pulleyGroup);
  });

  // Render taut cable segments
  for (let i = 0; i < waypoints.length - 1; i++) {
    const segGroup = new THREE.Group();
    const len = orientBetween(segGroup, waypoints[i], waypoints[i + 1]);
    if (len < 1e-4) continue;
    const cable = makeMesh(
      createFacetedPrismGeometry(cableRadius, cableRadius, len, 8, true),
      palette.cableSteel,
      `cable_seg_${i}`,
    );
    segGroup.add(cable);
    group.add(segGroup);
  }

  // Optional carabiner link at final waypoint
  if (opts.carabinerAtEnd && waypoints.length > 0) {
    const endPt = waypoints[waypoints.length - 1];
    const carabiner = makeMesh(
      createChamferedBoxGeometry(0.022, 0.036, 0.016, 0.003),
      palette.satinMetal,
      'cable_carabiner',
    );
    carabiner.position.set(...endPt);
    group.add(carabiner);
  }

  return group;
}

/**
 * 8. handleGrip: Satin bar shaft + dark rubber grip sleeves.
 * Variants: 'straight', 'angledLat', 'ezBar', 'dualStub'
 */
export function handleGrip(p0, p1, variant, palette, opts = {}) {
  const group = new THREE.Group();
  group.name = opts.name || `handle_grip_${variant}`;

  if (variant === 'angledLat') {
    // Expects opts: centerPoint [0, y, z], innerHalfSpan, wingLength, wingDropDeg, gripCenters
    const [cx, cy, cz] = opts.center || [0, 1.21, 0.13];
    const innerHW = opts.innerHalfSpan ?? 0.28;
    const wingLen = opts.wingLength ?? 0.22;
    const dropRad = THREE.MathUtils.degToRad(opts.wingDropDeg ?? 22);

    // Center swivel eyelet
    const swivel = makeMesh(
      createChamferedBoxGeometry(0.036, 0.044, 0.036, 0.004),
      palette.satinMetal,
      'lat_swivel',
    );
    swivel.position.set(cx, cy + 0.02, cz);
    group.add(swivel);

    // Flat center bar
    group.add(
      boxTube(
        [cx - innerHW, cy, cz],
        [cx + innerHW, cy, cz],
        0.024,
        0.024,
        palette.satinMetal,
        palette,
        { chamfer: 0.004 },
      ),
    );

    // Angled outer wings + rubber grip sleeves
    for (const s of [-1, 1]) {
      const start = [cx + s * innerHW, cy, cz];
      const end = [
        cx + s * (innerHW + wingLen * Math.cos(dropRad)),
        cy - wingLen * Math.sin(dropRad),
        cz,
      ];
      const wingGrp = new THREE.Group();
      const len = orientBetween(wingGrp, start, end);
      wingGrp.add(
        makeMesh(
          createFacetedPrismGeometry(0.014, 0.014, len, 8, true),
          palette.satinMetal,
          `lat_wing_${s}`,
        ),
      );
      const grip = makeMesh(
        createFacetedPrismGeometry(0.02, 0.02, 0.145, 8, true),
        palette.rubberDark,
        `lat_grip_${s}`,
      );
      grip.position.set(0, -0.015, 0);
      wingGrp.add(grip);
      group.add(wingGrp);
    }
    return group;
  }

  // Standard straight / ezBar / dualStub tube between p0 and p1
  const barGrp = new THREE.Group();
  const len = orientBetween(barGrp, p0, p1);
  if (len < 1e-5) return group;

  const bar = makeMesh(
    createFacetedPrismGeometry(0.014, 0.014, len, 8, true),
    palette.satinMetal,
    'grip_shaft',
  );
  barGrp.add(bar);

  const gripPositions = opts.gripFracs || [0.5];
  const sleeveLen = opts.sleeveLen ?? Math.min(0.14, len * 0.85);
  gripPositions.forEach((frac, idx) => {
    const sleeve = makeMesh(
      createFacetedPrismGeometry(0.02, 0.02, sleeveLen, 8, true),
      palette.rubberDark,
      `grip_sleeve_${idx}`,
    );
    sleeve.position.set(0, (frac - 0.5) * len, 0);
    barGrp.add(sleeve);
  });

  group.add(barGrp);
  return group;
}
