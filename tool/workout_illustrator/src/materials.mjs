import * as THREE from '/vendor/three/build/three.module.js';

/**
 * Creates the shared flat-shaded material palette used across the character
 * rig and all modular gym machine primitives.
 */
export function createPalette() {
  const mat = (hex, roughness, metalness = 0.0, extra = {}) =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex),
      roughness,
      metalness,
      flatShading: true,
      ...extra,
    });

  return {
    // Character hair (3 subtle stepped-voxel brown tones + dark seam core)
    hairDark: mat(0x4b2a14, 0.91, 0.0),
    hairMid: mat(0x5a351c, 0.90, 0.0),
    hairLight: mat(0x673f24, 0.89, 0.0),
    hairCore: mat(0x3a1f0e, 0.95, 0.0),

    // Character skin & facial features
    skin: mat(0xfdc692, 0.84, 0.0),
    skinShadow: mat(0xdfad82, 0.86, 0.0),
    mouth: mat(0xc98c62, 0.90, 0.0),
    darkFeature: mat(0x1a1512, 0.85, 0.0),

    // Character apparel & footwear
    shirtBlue: mat(0x047aeb, 0.82, 0.0),
    shirtCollarInner: mat(0x0357b8, 0.88, 0.0),
    shortsCharcoal: mat(0x322e30, 0.88, 0.0),
    whiteTrim: mat(0xf2f2f4, 0.80, 0.0),
    sneakerBlue: mat(0x047aeb, 0.80, 0.0),

    // Gym machine materials
    steelFrame: mat(0xa4a6ac, 0.72, 0.08),
    satinMetal: mat(0xc8cacf, 0.45, 0.25),
    upholstery: mat(0x333134, 0.84, 0.04),
    rubberDark: mat(0x272629, 0.90, 0.0),
    cableSteel: mat(0x36383e, 0.55, 0.20),
    pinAccent: mat(0xd8dce2, 0.45, 0.20),
  };
}
