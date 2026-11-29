import type * as THREE_NS from 'three';
import { getPaletteColor } from './palette';

export type ThreeLib = typeof THREE_NS;

export interface ResourceTracker {
  geometries: THREE_NS.BufferGeometry[];
  materials: THREE_NS.Material[];
  textures: THREE_NS.Texture[];
  addGeo: <T extends THREE_NS.BufferGeometry>(g: T) => T;
  addMat: <T extends THREE_NS.Material>(m: T) => T;
  addTex: <T extends THREE_NS.Texture>(t: T) => T;
  dispose: () => void;
}

export function createResourceTracker(): ResourceTracker {
  const geometries: THREE_NS.BufferGeometry[] = [];
  const materials: THREE_NS.Material[] = [];
  const textures: THREE_NS.Texture[] = [];
  return {
    geometries,
    materials,
    textures,
    addGeo<T extends THREE_NS.BufferGeometry>(g: T): T {
      geometries.push(g);
      return g;
    },
    addMat<T extends THREE_NS.Material>(m: T): T {
      materials.push(m);
      return m;
    },
    addTex<T extends THREE_NS.Texture>(t: T): T {
      textures.push(t);
      return t;
    },
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
      geometries.length = 0;
      materials.length = 0;
      textures.length = 0;
    },
  };
}

/**
 * Generates a 4-step grayscale DataTexture gradient map for crisp designer-vinyl toon shading.
 */
export function createToonGradientMap(THREE: ThreeLib, tracker: ResourceTracker): THREE_NS.DataTexture {
  const steps = new Uint8Array([92, 148, 212, 255]);
  const data = new Uint8Array(steps.length * 4);
  for (let i = 0; i < steps.length; i += 1) {
    const v = steps[i];
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tracker.addTex(tex);
}

/**
 * Creates a soft radial blob shadow CanvasTexture using the ink palette color.
 */
export function createBlobShadowTexture(THREE: ThreeLib, tracker: ResourceTracker): THREE_NS.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const inkHex = getPaletteColor('ink');
    const r = parseInt(inkHex.slice(1, 3), 16);
    const g = parseInt(inkHex.slice(3, 5), 16);
    const b = parseInt(inkHex.slice(5, 7), 16);
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.42)`);
    grad.addColorStop(0.6, `rgba(${r}, ${g}, ${b}, 0.16)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tracker.addTex(tex);
}

export function createToonMat(
  THREE: ThreeLib,
  tracker: ResourceTracker,
  gradientMap: THREE_NS.DataTexture,
  hexColor: string,
  opts?: {
    emissiveHex?: string;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    side?: THREE_NS.Side;
  }
): THREE_NS.MeshToonMaterial {
  const mat = new THREE.MeshToonMaterial({
    color: hexColor,
    gradientMap,
    emissive: opts?.emissiveHex ?? '#000000',
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
    transparent: opts?.transparent ?? false,
    opacity: opts?.opacity ?? 1,
    side: opts?.side ?? THREE.FrontSide,
  });
  return tracker.addMat(mat);
}

export function createCrystalMat(
  THREE: ThreeLib,
  tracker: ResourceTracker,
  hexColor: string,
  emissiveHex: string,
  emissiveIntensity = 0.25
): THREE_NS.MeshPhongMaterial {
  const mat = new THREE.MeshPhongMaterial({
    color: hexColor,
    emissive: emissiveHex,
    emissiveIntensity,
    shininess: 85,
    flatShading: true,
    specular: getPaletteColor('cream'),
  });
  return tracker.addMat(mat);
}

/**
 * Adds a thin inverted-hull outline around a source mesh without cloning bloat.
 */
export function attachInvertedHullOutline(
  THREE: ThreeLib,
  tracker: ResourceTracker,
  mesh: THREE_NS.Mesh,
  thicknessScale = 1.045,
  outlineColorHex?: string
): THREE_NS.Mesh {
  const mat = tracker.addMat(
    new THREE.MeshBasicMaterial({
      color: outlineColorHex ?? getPaletteColor('ink'),
      side: THREE.BackSide,
    })
  );
  const outlineMesh = new THREE.Mesh(mesh.geometry, mat);
  outlineMesh.scale.setScalar(thicknessScale);
  outlineMesh.renderOrder = -1;
  mesh.add(outlineMesh);
  return outlineMesh;
}
