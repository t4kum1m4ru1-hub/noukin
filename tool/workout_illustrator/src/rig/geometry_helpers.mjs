import * as THREE from '/vendor/three/build/three.module.js';

/**
 * Builds a flat-shaded box with crisp 45-degree chamfered edges whose outer
 * bounding box matches (w, h, d) exactly.
 */
export function createChamferedBoxGeometry(w, h, d, bevel = 0.008) {
  const b = Math.min(bevel, w * 0.24, h * 0.24, d * 0.24);
  if (b <= 0.0005) {
    const box = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    box.computeVertexNormals();
    return box;
  }

  const iw = Math.max(0.001, w - 2 * b);
  const ih = Math.max(0.001, h - 2 * b);
  const id = Math.max(0.001, d - 2 * b);
  const hw = iw / 2;
  const hh = ih / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: id,
    bevelEnabled: true,
    bevelSegments: 1,
    steps: 1,
    bevelSize: b,
    bevelThickness: b,
  });
  geo.translate(0, 0, -id / 2);
  const nonIndexed = geo.toNonIndexed();
  geo.dispose();
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

/**
 * Creates a flat-shaded 8-sided (or N-sided) tapered limb/tube prism oriented
 * along -Y from y=0 down to y=-length (or centered if centered=true).
 */
export function createFacetedPrismGeometry(
  rTop,
  rBot,
  length,
  radialSegments = 8,
  centered = false,
) {
  const geo = new THREE.CylinderGeometry(
    rTop,
    rBot,
    length,
    radialSegments,
    1,
    false,
  );
  geo.rotateY(Math.PI / radialSegments);
  if (!centered) {
    geo.translate(0, -length / 2, 0);
  }
  const nonIndexed = geo.toNonIndexed();
  geo.dispose();
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

/**
 * Creates a low-poly sphere cap aligned with an 8-sided limb prism.
 */
export function createLowPolyJointCapGeometry(radius) {
  const geo = new THREE.SphereGeometry(radius, 8, 6);
  geo.rotateY(Math.PI / 8);
  const nonIndexed = geo.toNonIndexed();
  geo.dispose();
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

/**
 * Helper to create a shadow-casting & shadow-receiving mesh.
 */
export function makeMesh(geometry, material, name = '') {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (name) mesh.name = name;
  return mesh;
}

/**
 * Builds the 11x9x10 stepped voxel hair cluster around the head origin.
 * Uses a dark inner core plus individual slightly-inset outer voxels across
 * 3 warm brown shades so every voxel step catches clean highlights & crevices.
 */
export function buildSteppedVoxelHair(palette, voxel = 0.032) {
  const group = new THREE.Group();
  group.name = 'hair_voxels';

  // Grid dimensions: ix in [0..10] (11 wide), iy in [0..9] (10 tall), iz in [0..9] (10 deep)
  // Head block is 0.294 W x 0.256 H x 0.274 D centered at (0,0,0) (top at y=+0.128).
  const nx = 11;
  const ny = 10;
  const nz = 10;

  // iy=7 sits at y=+0.134 (spanning +0.118..+0.150), completely covering the +0.128 head top.
  const originX = -((nx - 1) / 2) * voxel;
  const originY = -0.09;
  const originZ = -((nz - 1) / 2) * voxel - 0.008;

  // Compact dark inner core inside head/hair bounds + rear/crown backing
  const core = makeMesh(
    new THREE.BoxGeometry(0.286, 0.17, 0.256),
    palette.hairCore,
    'hair_core',
  );
  core.position.set(0, 0.048, -0.02);
  group.add(core);

  const occupied = new Set();
  const key = (x, y, z) => `${x},${y},${z}`;

  // Define silhouette occupancy
  for (let ix = 0; ix < nx; ix++) {
    for (let iy = 0; iy < ny; iy++) {
      for (let iz = 0; iz < nz; iz++) {
        // Skip interior face cavity (head region below crown iy < 7)
        const inFaceX = ix >= 1 && ix <= 9;
        const inFaceY = iy >= 0 && iy <= 6;
        const inFaceZ = iz >= 2 && iz <= 9;
        if (inFaceX && inFaceY && inFaceZ && iz >= 4) {
          continue;
        }

        let solid = false;

        // Base crown layer covering top of head cleanly (iy = 7, y=+0.118..+0.150)
        if (iy === 7) {
          const cornerCut =
            (ix === 0 || ix === 10) && (iz === 0 || iz === 9);
          if (!cornerCut) solid = true;
        } else if (iy === 8) {
          // Stepped middle crown layer
          const marginX = ix >= 1 && ix <= 9;
          const marginZ = iz >= 1 && iz <= 8;
          const corner =
            (ix === 1 || ix === 9) && (iz === 1 || iz === 8);
          if (marginX && marginZ && !corner) solid = true;
          // Asymmetric bang ridge above forehead
          if (ix >= 2 && ix <= 7 && iz === 9) solid = true;
        } else if (iy === 9) {
          // Sculpted stepped top crest (varied voxel tufts matching references)
          if (ix >= 2 && ix <= 8 && iz >= 2 && iz <= 7) {
            const crestCut =
              (ix === 2 && iz >= 6) ||
              (ix === 8 && iz <= 3) ||
              (ix === 8 && iz >= 6) ||
              (ix === 4 && iz === 7) ||
              (ix === 5 && iz === 2);
            if (!crestCut) solid = true;
          }
        }

        // Upper forehead hairline connecting seamlessly to crown (iy = 6, iz = 8..9)
        if (iy === 6 && (iz === 8 || iz === 9)) {
          if (ix >= 1 && ix <= 9) solid = true;
        }

        // Front asymmetric bangs (iy = 5, iz = 9; swept right-to-left)
        if (iy === 5 && (iz === 8 || iz === 9)) {
          if (ix >= 1 && ix <= 9) {
            if (!(iz === 9 && (ix === 2 || ix === 3 || ix === 7))) solid = true;
          }
        }
        // Lower bang tips at temples & center lock
        if (iy === 4 && iz === 9) {
          if (ix === 1 || ix === 5 || ix === 9) solid = true;
        }

        // Sideburns stepping down in front of ears (ix = 0 or 10)
        if (ix === 0 || ix === 10) {
          if (iy >= 3 && iy <= 6 && iz >= 1 && iz <= 7) solid = true;
          if (iy === 2 && iz >= 5 && iz <= 7) solid = true;
          if (iy === 2 && iz >= 1 && iz <= 3) solid = true;
        }

        // Rear coverage down to nape (iz = 0..1)
        if (iz === 0 || iz === 1) {
          if (ix >= 1 && ix <= 9 && iy >= 1 && iy <= 6) solid = true;
        }

        if (solid) {
          occupied.add(key(ix, iy, iz));
        }
      }
    }
  }

  // Emit only exposed surface voxels (slight 1.002 overlap seals all hairline seams)
  const vGeo = new THREE.BoxGeometry(voxel * 1.002, voxel * 1.002, voxel * 1.002);
  const buckets = {
    dark: [],
    mid: [],
    light: [],
  };

  for (const k of occupied) {
    const [ix, iy, iz] = k.split(',').map(Number);
    const exposed =
      !occupied.has(key(ix + 1, iy, iz)) ||
      !occupied.has(key(ix - 1, iy, iz)) ||
      !occupied.has(key(ix, iy + 1, iz)) ||
      !occupied.has(key(ix, iy - 1, iz)) ||
      !occupied.has(key(ix, iy, iz + 1)) ||
      !occupied.has(key(ix, iy, iz - 1));
    if (!exposed) continue;

    // Deterministic voxel shade pattern for subtle texture
    const h = (ix * 7 + iy * 13 + iz * 19) % 5;
    const pos = [
      originX + ix * voxel,
      originY + iy * voxel,
      originZ + iz * voxel,
    ];
    if (h === 0) buckets.dark.push(pos);
    else if (h === 4) buckets.light.push(pos);
    else buckets.mid.push(pos);
  }

  const addInstancedBucket = (positions, material, name) => {
    if (positions.length === 0) return;
    const inst = new THREE.InstancedMesh(vGeo, material, positions.length);
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.name = name;
    const dummy = new THREE.Object3D();
    positions.forEach((p, idx) => {
      dummy.position.set(p[0], p[1], p[2]);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  };

  addInstancedBucket(buckets.dark, palette.hairDark, 'hair_voxels_dark');
  addInstancedBucket(buckets.mid, palette.hairMid, 'hair_voxels_mid');
  addInstancedBucket(buckets.light, palette.hairLight, 'hair_voxels_light');

  return group;
}
