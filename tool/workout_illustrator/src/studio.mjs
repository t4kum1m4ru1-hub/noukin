import * as THREE from '/vendor/three/build/three.module.js';

/**
 * Generates a soft elliptical radial shadow texture for Contact AO decals.
 */
function createRadialShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(0, 0, 0, 0.24)');
  grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.11)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Sets up the pure-#FFFFFF WebGL2 studio renderer, camera-relative 3-point
 * lighting, soft ShadowMaterial floor, Contact AO decals, and vertex-projected
 * camera auto-framer.
 */
export function createStudio(canvas, width = 3072, height = 2048) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0xffffff, 1.0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xffffff);

  const camera = new THREE.PerspectiveCamera(30, width / height, 0.05, 50);

  // Lighting rig
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd8dce6, 0.92);
  scene.add(hemi);

  const ambient = new THREE.AmbientLight(0xffffff, 0.28);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xfffdf9, 1.48);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.radius = 7.5;
  keyLight.shadow.bias = -0.0003;
  keyLight.shadow.normalBias = 0.018;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const fillLight = new THREE.DirectionalLight(0xe8f0ff, 0.58);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffffff, 0.38);
  scene.add(rimLight);

  // Pure transparent floor shadow catcher kept hidden so only soft radial
  // Contact AO decals ground the subject without polygonal floor silhouettes
  const shadowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30),
    new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.0 }),
  );
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = 0;
  shadowFloor.receiveShadow = false;
  shadowFloor.visible = false;
  shadowFloor.name = 'studio_shadow_floor';
  scene.add(shadowFloor);

  const aoTexture = createRadialShadowTexture();
  const aoGroup = new THREE.Group();
  aoGroup.name = 'studio_contact_ao';
  scene.add(aoGroup);

  function clearAO() {
    while (aoGroup.children.length > 0) {
      const child = aoGroup.children.pop();
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
    }
  }

  function addAODecal(x, z, rx, rz, opacity = 0.24) {
    const mat = new THREE.MeshBasicMaterial({
      map: aoTexture,
      transparent: true,
      opacity: opacity / 0.24,
      depthWrite: false,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, 0.001, z);
    aoGroup.add(plane);
  }

  function populateAutoAO(subjectRoot, extraDecals = []) {
    clearAO();
    subjectRoot.updateMatrixWorld(true);

    // 1. Place decals under tagged rubberFoot anchors
    subjectRoot.traverse((obj) => {
      if (obj.userData && obj.userData.floorAnchor) {
        const wp = new THREE.Vector3();
        obj.getWorldPosition(wp);
        const { rx, rz, opacity } = obj.userData.floorAnchor;
        addAODecal(wp.x, wp.z, rx * 1.45, rz * 1.45, opacity ?? 0.22);
      }
      // 2. Place decals under sneakers near floor (y <= 0.03)
      if (obj.name === 'sneaker_sole') {
        const box = new THREE.Box3().setFromObject(obj);
        if (box.min.y < 0.035) {
          const c = new THREE.Vector3();
          const sz = new THREE.Vector3();
          box.getCenter(c);
          box.getSize(sz);
          addAODecal(c.x, c.z, Math.max(0.1, sz.x * 0.95), Math.max(0.14, sz.z * 0.78), 0.22);
        }
      }
    });

    // 3. Any scene-specific floor contact decals (e.g. long floor rails)
    for (const d of extraDecals) {
      addAODecal(d.x, d.z, d.rx, d.rz, d.opacity ?? 0.16);
    }
  }

  /**
   * Positions camera-relative 3-point studio lighting anchored to cameraYawDeg
   * and fits the key shadow frustum tightly around subjectBox.
   */
  function updateStudioLights(cameraYawDeg, subjectBox) {
    const deg = THREE.MathUtils.degToRad;
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    subjectBox.getCenter(center);
    subjectBox.getSize(size);
    const radius = Math.max(size.length() * 0.6, 1.0);

    const placeDir = (light, azDeg, elDeg, dist) => {
      const az = deg(azDeg);
      const el = deg(elDeg);
      light.position.set(
        center.x + dist * Math.cos(el) * Math.sin(az),
        center.y + dist * Math.sin(el),
        center.z + dist * Math.cos(el) * Math.cos(az),
      );
    };

    // Key light upper-front-left relative to camera view (elevated to avoid long floor cast)
    placeDir(keyLight, cameraYawDeg - 32, 62, 6);
    keyLight.target.position.copy(center);
    keyLight.target.updateMatrixWorld(true);

    keyLight.shadow.camera.left = -radius * 1.15;
    keyLight.shadow.camera.right = radius * 1.15;
    keyLight.shadow.camera.top = radius * 1.15;
    keyLight.shadow.camera.bottom = -radius * 1.15;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.updateProjectionMatrix();

    placeDir(fillLight, cameraYawDeg + 55, 25, 6);
    placeDir(rimLight, cameraYawDeg + 165, 40, 6);
  }

  /**
   * Collects all world-space mesh vertices inside subjectRoot (ignoring floor/AO).
   */
  function collectSubjectVertices(subjectRoot) {
    subjectRoot.updateMatrixWorld(true);
    const pts = [];
    const v = new THREE.Vector3();
    const m = new THREE.Matrix4();

    subjectRoot.traverse((obj) => {
      if (!obj.isMesh || !obj.visible) return;
      const pos = obj.geometry.attributes.position;
      if (!pos) return;

      if (obj.isInstancedMesh) {
        const instMat = new THREE.Matrix4();
        for (let i = 0; i < obj.count; i++) {
          obj.getMatrixAt(i, instMat);
          m.multiplyMatrices(obj.matrixWorld, instMat);
          for (let j = 0; j < pos.count; j++) {
            v.fromBufferAttribute(pos, j).applyMatrix4(m);
            pts.push(v.clone());
          }
        }
      } else {
        // Sample all vertices (low-poly meshes have small vertex counts)
        for (let j = 0; j < pos.count; j++) {
          v.fromBufferAttribute(pos, j).applyMatrix4(obj.matrixWorld);
          pts.push(v.clone());
        }
      }
    });
    return pts;
  }

  /**
   * Frames the camera using exact vertex projection so the foreground fits
   * within targetWidthPct (default 0.88) and targetHeightPct (default 0.89),
   * centered horizontally and with ~4.5% bottom margin for floor shadow.
   */
  function frameCameraToSubject(subjectRoot, camSpec) {
    const deg = THREE.MathUtils.degToRad;
    const yawDeg = camSpec.yawDeg ?? -42;
    const pitchDeg = camSpec.pitchDeg ?? 16;
    const fovDeg = camSpec.fovDeg ?? 30;
    const targetW = camSpec.targetWidthPct ?? 0.88;
    const targetH = camSpec.targetHeightPct ?? 0.89;
    const bottomPad = camSpec.bottomMarginPct ?? 0.045;

    camera.fov = fovDeg;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    const box = new THREE.Box3().setFromObject(subjectRoot);
    const target = new THREE.Vector3(...(camSpec.target || [0, 0.55, 0]));
    if (!camSpec.target) {
      box.getCenter(target);
    }

    const yaw = deg(yawDeg);
    const pitch = deg(pitchDeg);
    const viewDir = new THREE.Vector3(
      Math.cos(pitch) * Math.sin(yaw),
      Math.sin(pitch),
      Math.cos(pitch) * Math.cos(yaw),
    ).normalize();

    const pts = collectSubjectVertices(subjectRoot);
    let dist = camSpec.initialDistance ?? 3.6;

    for (let iter = 0; iter < 5; iter++) {
      camera.position.copy(target).addScaledVector(viewDir, dist);
      camera.lookAt(target);
      camera.updateMatrixWorld(true);

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      for (const p of pts) {
        const ndc = p.clone().project(camera);
        if (ndc.x < minX) minX = ndc.x;
        if (ndc.x > maxX) maxX = ndc.x;
        if (ndc.y < minY) minY = ndc.y;
        if (ndc.y > maxY) maxY = ndc.y;
      }

      const spanW = (maxX - minX) / 2; // normalized [0..1] of viewport width
      const spanH = (maxY - minY) / 2; // normalized [0..1] of viewport height
      const scaleFactor = Math.max(spanW / targetW, spanH / targetH);
      dist *= scaleFactor;

      // Shift target in camera right/up plane so silhouette is centered horizontally
      // and respects bottom shadow margin
      camera.position.copy(target).addScaledVector(viewDir, dist);
      camera.lookAt(target);
      camera.updateMatrixWorld(true);

      minX = Infinity;
      maxX = -Infinity;
      minY = Infinity;
      maxY = -Infinity;
      for (const p of pts) {
        const ndc = p.clone().project(camera);
        if (ndc.x < minX) minX = ndc.x;
        if (ndc.x > maxX) maxX = ndc.x;
        if (ndc.y < minY) minY = ndc.y;
        if (ndc.y > maxY) maxY = ndc.y;
      }

      const desiredCenterX = 0;
      const currentSpanH = maxY - minY;
      // Place bottom at (-1 + 2 * bottomPad) if height-limited, else center with slight downward bias
      const minAllowedBottom = -1 + 2 * bottomPad;
      const desiredCenterY =
        currentSpanH / 2 > 0.78
          ? minAllowedBottom + currentSpanH / 2
          : (minAllowedBottom + (1 - 2 * 0.035)) * 0.5 - (1 - currentSpanH / 2) * 0.02;

      const offsetNdcX = (minX + maxX) / 2 - desiredCenterX;
      const offsetNdcY = (minY + maxY) / 2 - desiredCenterY;

      const camRight = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      const camUp = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      const halfHWorld = dist * Math.tan(deg(fovDeg) / 2);
      const halfWWorld = halfHWorld * camera.aspect;

      target.addScaledVector(camRight, offsetNdcX * halfWWorld);
      target.addScaledVector(camUp, offsetNdcY * halfHWorld);
    }

    camera.position.copy(target).addScaledVector(viewDir, dist);
    camera.lookAt(target);
    camera.updateMatrixWorld(true);

    updateStudioLights(yawDeg, box);
  }

  return {
    renderer,
    scene,
    camera,
    populateAutoAO,
    frameCameraToSubject,
    render: () => renderer.render(scene, camera),
  };
}
