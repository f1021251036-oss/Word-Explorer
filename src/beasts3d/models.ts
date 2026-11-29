import type * as THREE_NS from 'three';
import {
  attachInvertedHullOutline,
  createBlobShadowTexture,
  createCrystalMat,
  createResourceTracker,
  createToonGradientMap,
  createToonMat,
  type ResourceTracker,
  type ThreeLib,
} from './materials';
import { getPaletteColor, mixPaletteHex, shadeColor, tintColor } from './palette';

export interface BeastModelRig {
  root: THREE_NS.Group;
  headGroup: THREE_NS.Group;
  triangleCount: number;
  startEpisode: () => void;
  stopEpisode: () => void;
  tap: () => void;
  update: (
    elapsedSec: number,
    dtSec: number,
    tapProgress: number, // 0..1 when reacting, 0 when idle
    celebrateProgress: number, // 0..1 when equipping, 0 otherwise
    reducedMotion: boolean,
    isIdleEpisode?: boolean,
    episodeProgress?: number
  ) => void;
  dispose: () => void;
}

export function countGroupTriangles(THREE: ThreeLib, root: THREE_NS.Object3D): number {
  let tris = 0;
  root.traverse((obj) => {
    const mesh = obj as THREE_NS.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      const idx = mesh.geometry.getIndex();
      if (idx) {
        tris += Math.round(idx.count / 3);
      } else {
        const pos = mesh.geometry.getAttribute('position');
        if (pos) tris += Math.round(pos.count / 3);
      }
    }
  });
  // Suppress unused import lint if needed
  void THREE;
  return tris;
}

interface BuildContext {
  THREE: ThreeLib;
  tracker: ResourceTracker;
  gradientMap: THREE_NS.DataTexture;
  locked: boolean;
  darkPrimary: THREE_NS.Material;
  darkSecondary: THREE_NS.Material;
  inkOutlineHex: string;
  outlineHex: string;
  mat: (hex: string, opts?: { emissiveHex?: string; emissiveIntensity?: number }) => THREE_NS.Material;
  outline: (mesh: THREE_NS.Mesh, scale?: number) => THREE_NS.Mesh;
  addPart: (
    parent: THREE_NS.Object3D,
    geo: THREE_NS.BufferGeometry,
    material: THREE_NS.Material,
    pos?: [number, number, number],
    rot?: [number, number, number],
    scale?: [number, number, number],
    outlineScale?: number
  ) => THREE_NS.Mesh;
}

function createBuildContext(THREE: ThreeLib, locked: boolean): BuildContext {
  const tracker = createResourceTracker();
  const gradientMap = createToonGradientMap(THREE, tracker);
  const inkHex = getPaletteColor('ink');
  const mistHex = getPaletteColor('mist');
  const base700Hex = getPaletteColor('base-700');
  const darkPrimary = createToonMat(THREE, tracker, gradientMap, inkHex);
  const darkSecondary = createToonMat(THREE, tracker, gradientMap, mixPaletteHex(inkHex, base700Hex, 0.55));
  const outlineHex = locked ? mistHex : inkHex;

  const ctx: BuildContext = {
    THREE,
    tracker,
    gradientMap,
    locked,
    darkPrimary,
    darkSecondary,
    inkOutlineHex: inkHex,
    outlineHex,
    mat(hex, opts) {
      if (locked) {
        return opts?.emissiveIntensity ? darkSecondary : darkPrimary;
      }
      return createToonMat(THREE, tracker, gradientMap, hex, opts);
    },
    outline(mesh, scale = 1.05) {
      return attachInvertedHullOutline(THREE, tracker, mesh, scale, outlineHex);
    },
    addPart(parent, geo, material, pos, rot, scale, outlineScale = 1.05) {
      tracker.addGeo(geo);
      const mesh = new THREE.Mesh(geo, material);
      if (pos) mesh.position.set(pos[0], pos[1], pos[2]);
      if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
      if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
      if (outlineScale > 1.0) {
        ctx.outline(mesh, outlineScale);
      }
      parent.add(mesh);
      return mesh;
    },
  };
  return ctx;
}

function addVinylEyes(
  ctx: BuildContext,
  headGroup: THREE_NS.Group,
  eyePosL: [number, number, number],
  eyePosR: [number, number, number],
  radius = 0.085
): { leftLid: THREE_NS.Group; rightLid: THREE_NS.Group } {
  const { THREE, tracker } = ctx;
  const inkMat = tracker.addMat(
    new THREE.MeshPhongMaterial({
      color: getPaletteColor('ink'),
      shininess: 120,
      specular: getPaletteColor('white'),
    })
  );
  const glossMat = tracker.addMat(
    new THREE.MeshBasicMaterial({
      color: ctx.locked ? getPaletteColor('mist') : getPaletteColor('white'),
    })
  );

  const buildEye = (pos: [number, number, number]) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(pos[0], pos[1], pos[2]);

    if (!ctx.locked) {
      const eyeGeo = tracker.addGeo(new THREE.SphereGeometry(radius, 12, 10));
      const eyeMesh = new THREE.Mesh(eyeGeo, inkMat);
      eyeMesh.scale.set(1, 1.12, 0.72);
      eyePivot.add(eyeMesh);

      const glintGeo = tracker.addGeo(new THREE.SphereGeometry(radius * 0.34, 8, 8));
      const glint = new THREE.Mesh(glintGeo, glossMat);
      glint.position.set(radius * 0.28, radius * 0.34, radius * 0.56);
      eyePivot.add(glint);

      const glintSmallGeo = tracker.addGeo(new THREE.SphereGeometry(radius * 0.16, 6, 6));
      const glintSmall = new THREE.Mesh(glintSmallGeo, glossMat);
      glintSmall.position.set(-radius * 0.22, -radius * 0.25, radius * 0.58);
      eyePivot.add(glintSmall);
    }

    headGroup.add(eyePivot);
    return eyePivot;
  };

  return {
    leftLid: buildEye(eyePosL),
    rightLid: buildEye(eyePosR),
  };
}

function addStandardPedestal(
  ctx: BuildContext,
  root: THREE_NS.Group,
  topHex: string,
  sideHex: string,
  mythic: boolean
): THREE_NS.Group {
  const { THREE, tracker, gradientMap } = ctx;
  const pedGroup = new THREE.Group();
  pedGroup.position.set(0, -0.82, 0);

  const topMat = ctx.locked
    ? ctx.darkSecondary
    : createToonMat(THREE, tracker, gradientMap, topHex);
  const sideMat = ctx.locked
    ? ctx.darkPrimary
    : createToonMat(THREE, tracker, gradientMap, mythic ? getPaletteColor('honey') : sideHex);

  const baseGeo = tracker.addGeo(new THREE.CylinderGeometry(0.92, 0.98, 0.16, 24));
  const baseMesh = new THREE.Mesh(baseGeo, [sideMat, topMat, sideMat]);
  ctx.outline(baseMesh, 1.03);
  pedGroup.add(baseMesh);

  if (mythic) {
    const rimGeo = tracker.addGeo(new THREE.TorusGeometry(0.94, 0.045, 8, 28));
    const rimMat = ctx.locked
      ? ctx.darkSecondary
      : createToonMat(THREE, tracker, gradientMap, getPaletteColor('honey'), {
          emissiveHex: getPaletteColor('honey'),
          emissiveIntensity: 0.22,
        });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = 0.06;
    pedGroup.add(rimMesh);
  }

  // Soft blob shadow on pedestal top
  const shadowTex = createBlobShadowTexture(THREE, tracker);
  const shadowGeo = tracker.addGeo(new THREE.PlaneGeometry(1.45, 1.45));
  const shadowMat = tracker.addMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: ctx.locked ? 0.3 : 0.72,
      depthWrite: false,
    })
  );
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.085;
  pedGroup.add(shadowPlane);

  root.add(pedGroup);
  return pedGroup;
}

function createEquipSparkles(ctx: BuildContext, root: THREE_NS.Group): {
  points: THREE_NS.Points;
  velocities: Float32Array;
  basePositions: Float32Array;
} {
  const { THREE, tracker } = ctx;
  const count = 24;
  const positions = new Float32Array(count * 3);
  const basePositions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  const paletteChoices = [
    getPaletteColor('honey'),
    getPaletteColor('cream'),
    getPaletteColor('lagoon-light'),
    getPaletteColor('terracotta'),
  ];
  const colorObj = new THREE.Color();

  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    const radius = 0.28 + (i % 3) * 0.16;
    const x = Math.cos(angle) * radius;
    const y = -0.1 + ((i * 37) % 10) * 0.09;
    const z = Math.sin(angle) * radius;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    basePositions[i * 3] = x;
    basePositions[i * 3 + 1] = y;
    basePositions[i * 3 + 2] = z;

    velocities[i * 3] = Math.cos(angle) * (0.9 + (i % 4) * 0.2);
    velocities[i * 3 + 1] = 0.8 + ((i * 19) % 5) * 0.25;
    velocities[i * 3 + 2] = Math.sin(angle) * (0.9 + (i % 4) * 0.2);

    colorObj.set(paletteChoices[i % paletteChoices.length]);
    colors[i * 3] = colorObj.r;
    colors[i * 3 + 1] = colorObj.g;
    colors[i * 3 + 2] = colorObj.b;
  }

  const geo = tracker.addGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = tracker.addMat(
    new THREE.PointsMaterial({
      size: 0.11,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const points = new THREE.Points(geo, mat);
  points.visible = false;
  root.add(points);
  return { points, velocities, basePositions };
}

function createMythicParticles(
  ctx: BuildContext,
  root: THREE_NS.Group,
  hexA: string,
  hexB: string,
  count = 32
): {
  points: THREE_NS.Points;
  seeds: Float32Array;
  basePositions: Float32Array;
} {
  const { THREE, tracker } = ctx;
  const cappedCount = Math.min(38, count);
  const positions = new Float32Array(cappedCount * 3);
  const basePositions = new Float32Array(cappedCount * 3);
  const seeds = new Float32Array(cappedCount);
  const colors = new Float32Array(cappedCount * 3);
  const col = new THREE.Color();

  for (let i = 0; i < cappedCount; i += 1) {
    const angle = (i / cappedCount) * Math.PI * 2;
    const rad = 0.65 + ((i * 13) % 7) * 0.08;
    const x = Math.cos(angle) * rad;
    const y = -0.6 + ((i * 23) % 11) * 0.13;
    const z = Math.sin(angle) * rad;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    basePositions[i * 3] = x;
    basePositions[i * 3 + 1] = y;
    basePositions[i * 3 + 2] = z;
    seeds[i] = i * 0.73;

    col.set(i % 2 === 0 ? hexA : hexB);
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  const geo = tracker.addGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = tracker.addMat(
    new THREE.PointsMaterial({
      size: 0.075,
      vertexColors: true,
      transparent: true,
      opacity: ctx.locked ? 0 : 0.85,
      depthWrite: false,
    })
  );

  const points = new THREE.Points(geo, mat);
  points.visible = !ctx.locked;
  root.add(points);
  return { points, seeds, basePositions };
}

function updateBlink(leftLid: THREE_NS.Group, rightLid: THREE_NS.Group, elapsedSec: number, reducedMotion: boolean) {
  if (reducedMotion) {
    leftLid.scale.y = 1;
    rightLid.scale.y = 1;
    return;
  }
  const cycle = elapsedSec % 4.4;
  const blinkScale = cycle > 4.22 ? Math.max(0.15, Math.abs(Math.cos(((cycle - 4.22) / 0.18) * Math.PI))) : 1;
  leftLid.scale.y = blinkScale;
  rightLid.scale.y = blinkScale;
}

function updateSparkles(
  sparkles: { points: THREE_NS.Points; velocities: Float32Array; basePositions: Float32Array },
  celebrateProgress: number
) {
  const mat = sparkles.points.material as THREE_NS.PointsMaterial;
  if (celebrateProgress <= 0.001 || celebrateProgress >= 1) {
    sparkles.points.visible = false;
    mat.opacity = 0;
    return;
  }
  sparkles.points.visible = true;
  mat.opacity = Math.sin(celebrateProgress * Math.PI);
  const posAttr = sparkles.points.geometry.getAttribute('position') as THREE_NS.BufferAttribute;
  const arr = posAttr.array as Float32Array;
  const count = arr.length / 3;
  for (let i = 0; i < count; i += 1) {
    arr[i * 3] = sparkles.basePositions[i * 3] + sparkles.velocities[i * 3] * celebrateProgress * 0.7;
    arr[i * 3 + 1] =
      sparkles.basePositions[i * 3 + 1] + sparkles.velocities[i * 3 + 1] * celebrateProgress * 0.85;
    arr[i * 3 + 2] =
      sparkles.basePositions[i * 3 + 2] + sparkles.velocities[i * 3 + 2] * celebrateProgress * 0.7;
  }
  posAttr.needsUpdate = true;
}

/* =========================================================
   1. RUSTY THE FOREST FOX (Quality Benchmark)
   ========================================================= */
function buildFox(THREE: ThreeLib, locked: boolean): BeastModelRig {
  const ctx = createBuildContext(THREE, locked);
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const terracottaMat = ctx.mat(getPaletteColor('terracotta'));
  const honeyMat = ctx.mat(getPaletteColor('honey'));
  const creamMat = ctx.mat(getPaletteColor('cream'));
  const inkMat = ctx.mat(getPaletteColor('ink'));
  const leafMat = ctx.mat(getPaletteColor('leaf'));
  const sandMat = ctx.mat(getPaletteColor('sand'));
  const lensMat = ctx.mat(getPaletteColor('lagoon-light'), { emissiveHex: getPaletteColor('lagoon-light'), emissiveIntensity: 0.15 });
  const barkMat = ctx.mat(getPaletteColor('bark'));
  const parchmentMat = ctx.mat(getPaletteColor('parchment'));

  addStandardPedestal(ctx, root, shadeColor('leaf', 0.2), getPaletteColor('bark'), false);

  // Torso (chunky sitting upright fox body)
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.42, 18, 14), terracottaMat, [0, -0.34, 0], [0.1, 0, 0], [0.92, 1.05, 0.88]);
  // Cream chest tuft
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.28, 14, 12), creamMat, [0, -0.27, 0.24], [0, 0, 0], [0.88, 1.05, 0.52], 0);
  // Haunches (sitting)
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.24, 14, 10), terracottaMat, [-0.26, -0.56, -0.05], [0, 0, 0], [0.95, 0.82, 1.15]);
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.24, 14, 10), terracottaMat, [0.26, -0.56, -0.05], [0, 0, 0], [0.95, 0.82, 1.15]);
  // Front paws tucked slightly forward with asymmetry
  ctx.addPart(bodyGroup, new THREE.CapsuleGeometry(0.11, 0.24, 6, 10), honeyMat, [-0.19, -0.52, 0.22], [0.25, 0, 0.08]);
  ctx.addPart(bodyGroup, new THREE.CapsuleGeometry(0.11, 0.24, 6, 10), honeyMat, [0.2, -0.5, 0.25], [0.12, 0, -0.1]);
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.11, 10, 8), creamMat, [-0.21, -0.68, 0.28], [0, 0, 0], [1, 0.72, 1.18]);
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.11, 10, 8), creamMat, [0.21, -0.68, 0.3], [0, 0, 0], [1, 0.72, 1.18]);

  // Leaf-green explorer scarf + loose knot
  ctx.addPart(bodyGroup, new THREE.TorusGeometry(0.32, 0.085, 10, 20), leafMat, [0, -0.04, 0.03], [Math.PI / 2 + 0.14, 0, 0]);
  ctx.addPart(bodyGroup, new THREE.BoxGeometry(0.14, 0.24, 0.08), leafMat, [0.22, -0.17, 0.3], [0.2, 0.2, -0.3]);

  // Satchel & rolled parchment map at side
  const satchel = new THREE.Group();
  satchel.position.set(-0.37, -0.34, 0.06);
  satchel.rotation.set(0.1, 0.2, 0.15);
  ctx.addPart(satchel, new THREE.BoxGeometry(0.18, 0.24, 0.24), barkMat, [0, 0, 0]);
  ctx.addPart(satchel, new THREE.CylinderGeometry(0.055, 0.055, 0.32, 10), parchmentMat, [0, 0.14, 0.02], [0, 0, Math.PI / 2 - 0.18]);
  bodyGroup.add(satchel);

  // Curled fluffy tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0.18, -0.56, -0.26);
  ctx.addPart(tailPivot, new THREE.SphereGeometry(0.24, 14, 12), terracottaMat, [0.25, 0.05, 0.16], [0.1, -0.3, -0.2], [1.25, 0.85, 0.85]);
  ctx.addPart(tailPivot, new THREE.SphereGeometry(0.17, 12, 10), creamMat, [0.46, 0.08, 0.34], [0, 0, 0], [0.95, 0.85, 0.9]);
  bodyGroup.add(tailPivot);

  // Big Vinyl-Toy Head (~40% height)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.34, 0.04);
  headPivot.rotation.set(0.05, -0.08, 0.04); // Friendly alert tilt
  bodyGroup.add(headPivot);

  ctx.addPart(headPivot, new THREE.SphereGeometry(0.45, 20, 16), terracottaMat, [0, 0, 0], [0, 0, 0], [1.1, 0.95, 0.98]);
  // Cream cheek puffs & muzzle
  ctx.addPart(headPivot, new THREE.SphereGeometry(0.22, 14, 10), creamMat, [-0.25, -0.14, 0.2], [0, 0, 0], [1.05, 0.72, 0.8], 0);
  ctx.addPart(headPivot, new THREE.SphereGeometry(0.22, 14, 10), creamMat, [0.25, -0.14, 0.2], [0, 0, 0], [1.05, 0.72, 0.8], 0);
  ctx.addPart(headPivot, new THREE.SphereGeometry(0.17, 14, 10), creamMat, [0, -0.13, 0.38], [0, 0, 0], [1.1, 0.82, 1.05]);
  ctx.addPart(headPivot, new THREE.SphereGeometry(0.068, 10, 8), inkMat, [0, -0.08, 0.54], [0, 0, 0], [1.15, 0.85, 0.9], 0);

  const { leftLid, rightLid } = addVinylEyes(ctx, headPivot, [-0.18, 0.04, 0.39], [0.18, 0.04, 0.39], 0.078);

  // Big ears with dark ink tips
  const earL = new THREE.Group();
  earL.position.set(-0.29, 0.34, 0.02);
  earL.rotation.set(0.08, 0, 0.28);
  ctx.addPart(earL, new THREE.ConeGeometry(0.16, 0.36, 12), terracottaMat, [0, 0.14, 0]);
  ctx.addPart(earL, new THREE.ConeGeometry(0.095, 0.22, 10), creamMat, [0, 0.1, 0.05], [0, 0, 0], [1, 1, 0.6], 0);
  ctx.addPart(earL, new THREE.ConeGeometry(0.078, 0.13, 10), inkMat, [0, 0.26, 0]);
  headPivot.add(earL);

  const earR = new THREE.Group();
  earR.position.set(0.29, 0.34, 0.02);
  earR.rotation.set(0.08, 0, -0.28);
  ctx.addPart(earR, new THREE.ConeGeometry(0.16, 0.36, 12), terracottaMat, [0, 0.14, 0]);
  ctx.addPart(earR, new THREE.ConeGeometry(0.095, 0.22, 10), creamMat, [0, 0.1, 0.05], [0, 0, 0], [1, 1, 0.6], 0);
  ctx.addPart(earR, new THREE.ConeGeometry(0.078, 0.13, 10), inkMat, [0, 0.26, 0]);
  headPivot.add(earR);

  // Aviator goggles pushed up on forehead
  const goggles = new THREE.Group();
  goggles.position.set(0, 0.27, 0.34);
  goggles.rotation.x = -0.35;
  ctx.addPart(goggles, new THREE.CylinderGeometry(0.11, 0.11, 0.07, 14), sandMat, [-0.14, 0, 0], [Math.PI / 2, 0, 0]);
  ctx.addPart(goggles, new THREE.CylinderGeometry(0.11, 0.11, 0.07, 14), sandMat, [0.14, 0, 0], [Math.PI / 2, 0, 0]);
  ctx.addPart(goggles, new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12), lensMat, [-0.14, 0, 0.01], [Math.PI / 2, 0, 0], [1, 1, 1], 0);
  ctx.addPart(goggles, new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12), lensMat, [0.14, 0, 0.01], [Math.PI / 2, 0, 0], [1, 1, 1], 0);
  ctx.addPart(goggles, new THREE.BoxGeometry(0.12, 0.04, 0.04), sandMat, [0, 0, 0.01], [0, 0, 0], [1, 1, 1], 0);
  headPivot.add(goggles);

  // Barking jaw
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.16, 0.36);
  ctx.addPart(jaw, new THREE.SphereGeometry(0.08, 8, 8), terracottaMat, [0, -0.02, 0.04], [0, 0, 0], [0.9, 0.5, 0.9]);
  headPivot.add(jaw);

  // Low-poly butterfly for idle episode
  const butterfly = new THREE.Group();
  const bWingMat = ctx.mat(getPaletteColor('honey'));
  const bWingL = ctx.addPart(butterfly, new THREE.BoxGeometry(0.08, 0.01, 0.08), bWingMat, [-0.045, 0, 0]);
  const bWingR = ctx.addPart(butterfly, new THREE.BoxGeometry(0.08, 0.01, 0.08), bWingMat, [0.045, 0, 0]);
  butterfly.visible = false;
  root.add(butterfly);

  let isEpActive = false;
  const sparkles = createEquipSparkles(ctx, root);
  const triangleCount = countGroupTriangles(THREE, root);

  return {
    root,
    headGroup: headPivot,
    triangleCount,
    startEpisode() {
      isEpActive = true;
      butterfly.visible = true;
      butterfly.scale.set(1, 1, 1);
    },
    stopEpisode() {
      isEpActive = false;
      butterfly.visible = false;
      bodyGroup.position.set(0, 0, 0);
      bodyGroup.rotation.set(0, 0, 0);
      bodyGroup.scale.set(1, 1, 1);
      headPivot.position.set(0, 0.34, 0.04);
      headPivot.rotation.set(0.05, -0.08, 0.04);
      jaw.rotation.set(0, 0, 0);
      tailPivot.rotation.set(0, 0, 0);
      earL.rotation.z = 0.28;
      earR.rotation.z = -0.28;
    },
    tap() {},
    update(elapsed, _dt, tapProgress, celebrateProgress, reducedMotion, isIdleEpisode, episodeProgress = 0) {
      updateBlink(leftLid, rightLid, elapsed, reducedMotion);
      updateSparkles(sparkles, celebrateProgress);

      if (reducedMotion) {
        butterfly.visible = false;
        if (tapProgress > 0) {
          const tapArc = Math.sin(tapProgress * Math.PI);
          bodyGroup.position.y = tapArc * 0.12;
        } else {
          bodyGroup.position.set(0, 0, 0);
          bodyGroup.rotation.set(0, 0, 0);
          bodyGroup.scale.setScalar(1);
          headPivot.rotation.set(0.05, -0.08, 0.04);
          earL.rotation.z = 0.28;
          earR.rotation.z = -0.28;
          tailPivot.rotation.y = 0;
          jaw.rotation.x = 0;
        }
        return;
      }

      if (isIdleEpisode && isEpActive) {
        butterfly.visible = true;
        const epProg = Math.max(0, Math.min(1, episodeProgress));
        const bfAngle = epProg * Math.PI * 3.2;
        const bfRad = 0.58;
        butterfly.position.set(Math.cos(bfAngle) * bfRad, 0.25 + Math.sin(epProg * 14) * 0.1, Math.sin(bfAngle) * bfRad);
        bWingL.rotation.y = Math.sin(elapsed * 24) * 0.75;
        bWingR.rotation.y = -Math.sin(elapsed * 24) * 0.75;

        if (epProg < 0.8) {
          const foxAngle = bfAngle - 0.42;
          const foxRad = 0.42;
          bodyGroup.position.set(Math.cos(foxAngle) * foxRad, Math.abs(Math.sin(elapsed * 12)) * 0.05, Math.sin(foxAngle) * foxRad);
          bodyGroup.rotation.y = -foxAngle + Math.PI / 2;
          tailPivot.rotation.y = Math.sin(elapsed * 14) * 0.4;
          headPivot.rotation.y = -0.12;
        } else {
          const pounceT = (epProg - 0.8) / 0.2;
          butterfly.position.y += pounceT * 0.7;
          butterfly.scale.setScalar(Math.max(0.001, 1 - pounceT));
          const jumpArc = Math.sin(pounceT * Math.PI);
          bodyGroup.position.set(Math.sin(pounceT * Math.PI) * 0.08, jumpArc * 0.16, 0);
          bodyGroup.rotation.set(0, 0, 0);
          headPivot.rotation.z = 0.04 + Math.sin(pounceT * Math.PI) * 0.15;
          if (pounceT >= 0.95) butterfly.visible = false;
        }
        return;
      }

      butterfly.visible = false;

      if (tapProgress > 0) {
        const tapArc = Math.sin(tapProgress * Math.PI);
        bodyGroup.position.y = tapArc * 0.18;
        bodyGroup.scale.set(1 + (1 - tapArc) * 0.04, 1 + tapArc * 0.08, 1);
        tailPivot.rotation.y = Math.sin(tapProgress * Math.PI * 7) * 0.48; // fast wag 3-4 swings
        earL.rotation.z = 0.12; // ears perk up
        earR.rotation.z = -0.12;
        headPivot.rotation.x = -0.16 * tapArc;
        jaw.rotation.x = Math.abs(Math.sin(tapProgress * Math.PI * 6)) * 0.28; // barking jaw
        return;
      }

      jaw.rotation.x = 0;
      const breathe = Math.sin(elapsed * 2.1);
      const celebArc = celebrateProgress > 0 ? Math.sin(celebrateProgress * Math.PI) : 0;
      bodyGroup.position.y = breathe * 0.02 + celebArc * 0.14;
      bodyGroup.scale.set(1 + breathe * 0.015, 1 - breathe * 0.01, 1 + breathe * 0.015);
      headPivot.rotation.x = 0.05 + breathe * 0.03;
      headPivot.rotation.y = -0.08 + Math.sin(elapsed * 0.9) * 0.07;

      const flickPhase = elapsed % 3.2;
      earL.rotation.z = 0.28 + (flickPhase < 0.22 ? Math.sin((flickPhase / 0.22) * Math.PI) * 0.24 : 0);
      earR.rotation.z = -0.28 - (flickPhase > 1.6 && flickPhase < 1.82 ? Math.sin(((flickPhase - 1.6) / 0.22) * Math.PI) * 0.24 : 0);
      tailPivot.rotation.y = Math.sin(elapsed * 2.8) * 0.16;
    },
    dispose() {
      ctx.tracker.dispose();
    },
  };
}

/* =========================================================
   2. ECHO THE JUNGLE PARROT
   ========================================================= */
function buildParrot(THREE: ThreeLib, locked: boolean): BeastModelRig {
  const ctx = createBuildContext(THREE, locked);
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const brickMat = ctx.mat(getPaletteColor('brick'));
  const honeyMat = ctx.mat(getPaletteColor('honey'));
  const sandMat = ctx.mat(getPaletteColor('sand'));
  const lagoonMat = ctx.mat(getPaletteColor('lagoon'));
  const creamMat = ctx.mat(getPaletteColor('cream'));
  const barkMat = ctx.mat(getPaletteColor('bark'));
  const noteMat = ctx.mat(getPaletteColor('honey'), { emissiveHex: getPaletteColor('honey'), emissiveIntensity: 0.2 });

  addStandardPedestal(ctx, root, shadeColor('leaf', 0.15), getPaletteColor('lagoon-dark'), false);

  // Perched body
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.4, 18, 14), brickMat, [0, -0.3, 0], [0.15, 0, 0], [0.9, 1.18, 0.92]);
  // Feet on perch
  ctx.addPart(bodyGroup, new THREE.CylinderGeometry(0.06, 0.06, 0.22, 8), sandMat, [-0.15, -0.66, 0.12]);
  ctx.addPart(bodyGroup, new THREE.CylinderGeometry(0.06, 0.06, 0.22, 8), sandMat, [0.15, -0.66, 0.12]);
  // Tail fan
  ctx.addPart(bodyGroup, new THREE.ConeGeometry(0.18, 0.56, 8), lagoonMat, [0, -0.58, -0.34], [-2.55, 0, 0], [1.2, 1, 0.35]);

  // Layered Wings (one slightly raised)
  const wingL = new THREE.Group();
  wingL.position.set(-0.34, -0.18, 0);
  wingL.rotation.set(0, 0, 0.32);
  ctx.addPart(wingL, new THREE.SphereGeometry(0.24, 12, 10), honeyMat, [-0.08, -0.04, 0], [0, 0, 0.2], [0.55, 1.25, 0.8]);
  ctx.addPart(wingL, new THREE.SphereGeometry(0.2, 12, 10), lagoonMat, [-0.1, -0.22, -0.05], [0, 0, 0.25], [0.45, 1.15, 0.72]);
  bodyGroup.add(wingL);

  const wingR = new THREE.Group();
  wingR.position.set(0.34, -0.18, 0);
  wingR.rotation.set(0, 0, -0.12);
  ctx.addPart(wingR, new THREE.SphereGeometry(0.24, 12, 10), sandMat, [0.08, -0.04, 0], [0, 0, -0.15], [0.55, 1.25, 0.8]);
  ctx.addPart(wingR, new THREE.SphereGeometry(0.2, 12, 10), lagoonMat, [0.1, -0.22, -0.05], [0, 0, -0.2], [0.45, 1.15, 0.72]);
  bodyGroup.add(wingR);

  // Big Head (tilted expressively)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.36, 0.04);
  headPivot.rotation.set(0.05, 0.12, -0.14);
  bodyGroup.add(headPivot);

  ctx.addPart(headPivot, new THREE.SphereGeometry(0.42, 18, 14), brickMat, [0, 0, 0], [0, 0, 0], [1.02, 0.98, 1.0]);
  // Crest feathers
  ctx.addPart(headPivot, new THREE.ConeGeometry(0.11, 0.32, 8), brickMat, [0, 0.44, -0.05], [-0.35, 0, 0]);
  ctx.addPart(headPivot, new THREE.ConeGeometry(0.09, 0.25, 8), honeyMat, [0, 0.4, -0.15], [-0.55, 0, 0]);
  // Cream face patches
  ctx.addPart(headPivot, new THREE.SphereGeometry(0.19, 12, 10), creamMat, [-0.18, 0.0, 0.28], [0, 0, 0], [1, 0.85, 0.6], 0);
  ctx.addPart(headPivot, new THREE.SphereGeometry(0.19, 12, 10), creamMat, [0.18, 0.0, 0.28], [0, 0, 0], [1, 0.85, 0.6], 0);

  const { leftLid, rightLid } = addVinylEyes(ctx, headPivot, [-0.18, 0.05, 0.35], [0.18, 0.05, 0.35], 0.072);

  // Big curved sand beak (upper + lower jaw)
  ctx.addPart(headPivot, new THREE.ConeGeometry(0.16, 0.3, 12), sandMat, [0, -0.05, 0.44], [Math.PI / 2 + 0.35, 0, 0], [0.95, 1.1, 0.95]);
  const lowerBeak = new THREE.Group();
  lowerBeak.position.set(0, -0.13, 0.35);
  ctx.addPart(lowerBeak, new THREE.ConeGeometry(0.11, 0.19, 10), barkMat, [0, -0.02, 0.07], [Math.PI / 2 + 0.15, 0, 0]);
  headPivot.add(lowerBeak);

  // Explorer headphones with sand ear cups
  ctx.addPart(headPivot, new THREE.TorusGeometry(0.45, 0.04, 8, 20, Math.PI), barkMat, [0, 0.05, 0], [0, 0, 0]);
  ctx.addPart(headPivot, new THREE.CylinderGeometry(0.13, 0.13, 0.08, 12), sandMat, [-0.45, 0.02, 0], [0, 0, Math.PI / 2]);
  ctx.addPart(headPivot, new THREE.CylinderGeometry(0.13, 0.13, 0.08, 12), sandMat, [0.45, 0.02, 0], [0, 0, Math.PI / 2]);

  // Floating low-poly music notes
  const notesGroup = new THREE.Group();
  const noteA = ctx.addPart(notesGroup, new THREE.OctahedronGeometry(0.075, 0), noteMat, [-0.62, 0.62, 0.1]);
  const noteB = ctx.addPart(notesGroup, new THREE.OctahedronGeometry(0.065, 0), noteMat, [0.64, 0.72, 0.05]);
  const noteC = ctx.addPart(notesGroup, new THREE.OctahedronGeometry(0.06, 0), noteMat, [-0.3, 0.85, 0.15]);
  const noteD = ctx.addPart(notesGroup, new THREE.OctahedronGeometry(0.055, 0), noteMat, [0.35, 0.88, 0.12]);
  root.add(notesGroup);

  let isEpActive = false;
  const sparkles = createEquipSparkles(ctx, root);
  return {
    root,
    headGroup: headPivot,
    triangleCount: countGroupTriangles(THREE, root),
    startEpisode() {
      isEpActive = true;
    },
    stopEpisode() {
      isEpActive = false;
      bodyGroup.position.set(0, 0, 0);
      bodyGroup.rotation.set(0, 0, 0);
      bodyGroup.scale.set(1, 1, 1);
      headPivot.rotation.set(0.05, 0.12, -0.14);
      wingL.rotation.set(0, 0, 0.32);
      wingR.rotation.set(0, 0, -0.12);
      lowerBeak.rotation.x = 0;
    },
    tap() {},
    update(elapsed, _dt, tapProgress, celebrateProgress, reducedMotion, isIdleEpisode, episodeProgress = 0) {
      updateBlink(leftLid, rightLid, elapsed, reducedMotion);
      updateSparkles(sparkles, celebrateProgress);
      if (reducedMotion) {
        notesGroup.visible = !locked;
        if (tapProgress > 0) {
          bodyGroup.position.y = Math.sin(tapProgress * Math.PI) * 0.12;
        } else {
          bodyGroup.position.set(0, 0, 0);
          bodyGroup.rotation.set(0, 0, 0);
          bodyGroup.scale.set(1, 1, 1);
          headPivot.rotation.set(0.05, 0.12, -0.14);
          wingL.rotation.set(0, 0, 0.32);
          wingR.rotation.set(0, 0, -0.12);
          lowerBeak.rotation.x = 0;
        }
        return;
      }

      if (isIdleEpisode && isEpActive) {
        const epProg = Math.max(0, Math.min(1, episodeProgress));
        bodyGroup.position.x = Math.sin(epProg * Math.PI * 4) * 0.14;
        bodyGroup.position.y = Math.abs(Math.sin(epProg * Math.PI * 4)) * 0.1;
        bodyGroup.scale.setScalar(1 + Math.sin(epProg * Math.PI) * 0.08);
        lowerBeak.rotation.x = Math.max(0, Math.sin(epProg * Math.PI * 10)) * 0.38;
        headPivot.rotation.z = -0.14 + Math.sin(epProg * Math.PI * 10) * 0.12;

        if (epProg > 0.72) {
          const flutter = Math.sin(elapsed * 25) * 0.35;
          wingL.rotation.z = 0.32 + flutter;
          wingR.rotation.z = -0.12 - flutter;
        } else {
          wingL.rotation.z = 0.32;
          wingR.rotation.z = -0.12;
        }

        if (!locked) {
          noteA.position.y = 0.5 + ((epProg * 3) % 1) * 0.6;
          noteB.position.y = 0.55 + (((epProg * 3) + 0.3) % 1) * 0.6;
          noteC.position.y = 0.6 + (((epProg * 3) + 0.6) % 1) * 0.6;
          noteD.position.y = 0.52 + (((epProg * 3) + 0.8) % 1) * 0.6;
        }
        return;
      }

      if (tapProgress > 0) {
        const tapArc = Math.sin(tapProgress * Math.PI);
        bodyGroup.position.y = tapArc * 0.16;
        lowerBeak.rotation.x = 0.45 * tapArc; // squawks wide
        headPivot.rotation.x = 0.05 - 0.2 * tapArc; // head thrown back
        wingL.rotation.z = 0.32 + tapArc * 0.55; // strong flap
        wingR.rotation.z = -0.12 - tapArc * 0.55;
        if (!locked) {
          noteA.position.y = 0.6 + tapArc * 0.4;
        }
        return;
      }

      const breathe = Math.sin(elapsed * 2.4);
      bodyGroup.position.y = breathe * 0.02;
      bodyGroup.position.x = 0;
      bodyGroup.scale.set(1, 1, 1);
      headPivot.rotation.x = 0.05;
      headPivot.rotation.z = -0.14 + Math.sin(elapsed * 1.4) * 0.08;
      lowerBeak.rotation.x = Math.max(0, Math.sin(elapsed * 5.2)) * 0.25;
      wingL.rotation.z = 0.32 + Math.sin(elapsed * 2.4) * 0.06;
      wingR.rotation.z = -0.12 - Math.sin(elapsed * 2.4) * 0.06;
      if (!locked) {
        noteA.position.y = 0.62 + Math.sin(elapsed * 2.2) * 0.09;
        noteB.position.y = 0.72 + Math.cos(elapsed * 2.5) * 0.09;
        noteA.rotation.y = elapsed * 1.5;
        noteB.rotation.y = -elapsed * 1.5;
      }
    },
    dispose() {
      ctx.tracker.dispose();
    },
  };
}

/* =========================================================
   3. SPLASH THE ISLAND OTTER
   ========================================================= */
function buildOtter(THREE: ThreeLib, locked: boolean): BeastModelRig {
  const ctx = createBuildContext(THREE, locked);
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const barkMat = ctx.mat(getPaletteColor('bark'));
  const creamMat = ctx.mat(getPaletteColor('cream'));
  const lagoonMat = ctx.mat(getPaletteColor('lagoon'));
  const lagoonLightMat = ctx.mat(getPaletteColor('lagoon-light'), { emissiveHex: getPaletteColor('lagoon-light'), emissiveIntensity: 0.1 });
  const honeyMat = ctx.mat(getPaletteColor('honey'), { emissiveHex: getPaletteColor('honey'), emissiveIntensity: 0.15 });
  const inkMat = ctx.mat(getPaletteColor('ink'));

  // Wave disc pedestal
  addStandardPedestal(ctx, root, getPaletteColor('lagoon'), getPaletteColor('lagoon-dark'), false);

  // Standing chubby body
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.41, 18, 14), barkMat, [0, -0.32, 0], [0, 0, 0], [0.95, 1.12, 0.9]);
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.28, 14, 10), creamMat, [0, -0.3, 0.22], [0, 0, 0], [0.88, 1.05, 0.55], 0);
  // Thick rudder tail
  ctx.addPart(bodyGroup, new THREE.ConeGeometry(0.18, 0.55, 10), barkMat, [-0.14, -0.58, -0.28], [-1.35, 0, 0.3], [1, 1, 0.65]);
  // Flippers / feet
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.15, 10, 8), barkMat, [-0.21, -0.68, 0.16], [0, 0.2, 0], [0.95, 0.52, 1.3]);
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.15, 10, 8), barkMat, [0.21, -0.68, 0.16], [0, -0.2, 0], [0.95, 0.52, 1.3]);

  // Left arm resting & Right arm holding golden coin high
  ctx.addPart(bodyGroup, new THREE.CapsuleGeometry(0.1, 0.22, 6, 8), barkMat, [-0.36, -0.28, 0.14], [0.2, 0, 0.35]);
  const coinArm = new THREE.Group();
  coinArm.position.set(0.36, -0.22, 0.14);
  coinArm.rotation.set(-0.35, 0, -0.45);
  ctx.addPart(coinArm, new THREE.CapsuleGeometry(0.1, 0.24, 6, 8), barkMat, [0.06, 0.12, 0]);
  const coinMesh = ctx.addPart(coinArm, new THREE.CylinderGeometry(0.16, 0.16, 0.045, 16), honeyMat, [0.12, 0.32, 0.04], [Math.PI / 2, 0, 0]);
  bodyGroup.add(coinArm);

  // Head + round ears + cream muzzle
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.32, 0.03);
  headPivot.rotation.set(-0.04, -0.06, 0.05);
  bodyGroup.add(headPivot);

  ctx.addPart(headPivot, new THREE.SphereGeometry(0.43, 18, 14), barkMat, [0, 0, 0], [0, 0, 0], [1.08, 0.94, 0.98]);
  ctx.addPart(headPivot, new THREE.SphereGeometry(0.11, 10, 8), barkMat, [-0.36, 0.28, -0.02]);
  ctx.addPart(headPivot, new THREE.SphereGeometry(0.11, 10, 8), barkMat, [0.36, 0.28, -0.02]);
  ctx.addPart(headPivot, new THREE.SphereGeometry(0.22, 14, 10), creamMat, [0, -0.1, 0.33], [0, 0, 0], [1.22, 0.78, 0.8], 0);
  ctx.addPart(headPivot, new THREE.SphereGeometry(0.068, 10, 8), inkMat, [0, -0.04, 0.48], [0, 0, 0], [1.2, 0.85, 0.8], 0);

  // Whiskers (3 each side)
  const whiskerGroup = new THREE.Group();
  for (let i = -1; i <= 1; i += 1) {
    ctx.addPart(whiskerGroup, new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), creamMat, [-0.28, -0.1 + i * 0.045, 0.35], [0, 0, Math.PI / 2 + i * 0.12], [1, 1, 1], 0);
    ctx.addPart(whiskerGroup, new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), creamMat, [0.28, -0.1 + i * 0.045, 0.35], [0, 0, Math.PI / 2 - i * 0.12], [1, 1, 1], 0);
  }
  headPivot.add(whiskerGroup);

  const { leftLid, rightLid } = addVinylEyes(ctx, headPivot, [-0.17, 0.05, 0.38], [0.17, 0.05, 0.38], 0.075);

  // Lagoon snorkel mask pushed up on forehead
  const mask = new THREE.Group();
  mask.position.set(0, 0.26, 0.34);
  mask.rotation.x = -0.35;
  ctx.addPart(mask, new THREE.BoxGeometry(0.42, 0.16, 0.08), lagoonMat, [0, 0, 0]);
  ctx.addPart(mask, new THREE.BoxGeometry(0.34, 0.1, 0.09), lagoonLightMat, [0, 0, 0.01], [0, 0, 0], [1, 1, 1], 0);
  ctx.addPart(mask, new THREE.CylinderGeometry(0.032, 0.032, 0.36, 8), lagoonMat, [-0.25, 0.06, -0.06], [0, 0, 0.15]);
  headPivot.add(mask);

  // Water droplets
  // Water droplets pool for splash
  const splashDrops: THREE_NS.Mesh[] = [];
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const drop = ctx.addPart(root, new THREE.SphereGeometry(0.045, 6, 6), lagoonLightMat, [Math.cos(angle) * 0.45, -0.65, Math.sin(angle) * 0.45]);
    splashDrops.push(drop);
  }

  let isEpActive = false;
  const sparkles = createEquipSparkles(ctx, root);
  return {
    root,
    headGroup: headPivot,
    triangleCount: countGroupTriangles(THREE, root),
    startEpisode() {
      isEpActive = true;
    },
    stopEpisode() {
      isEpActive = false;
      bodyGroup.position.set(0, 0, 0);
      bodyGroup.rotation.set(0, 0, 0);
      headPivot.rotation.set(-0.04, -0.06, 0.05);
      coinMesh.position.set(0.12, 0.32, 0.04);
      coinMesh.rotation.set(Math.PI / 2, 0, 0);
      whiskerGroup.rotation.set(0, 0, 0);
    },
    tap() {},
    update(elapsed, _dt, tapProgress, celebrateProgress, reducedMotion, isIdleEpisode, episodeProgress = 0) {
      updateBlink(leftLid, rightLid, elapsed, reducedMotion);
      updateSparkles(sparkles, celebrateProgress);

      if (reducedMotion) {
        splashDrops.forEach((d) => { d.visible = false; });
        if (tapProgress > 0) {
          bodyGroup.position.y = Math.sin(tapProgress * Math.PI) * 0.12;
        } else {
          bodyGroup.position.set(0, 0, 0);
          bodyGroup.rotation.set(0, 0, 0);
          headPivot.rotation.set(-0.04, -0.06, 0.05);
        }
        return;
      }

      if (isIdleEpisode && isEpActive) {
        const epProg = Math.max(0, Math.min(1, episodeProgress));
        // Coin toss up & 360 spin
        if (epProg < 0.6) {
          const spinT = epProg / 0.6;
          bodyGroup.rotation.y = spinT * Math.PI * 2;
          coinMesh.position.y = 0.32 + Math.sin(spinT * Math.PI) * 0.45;
          coinMesh.rotation.z = spinT * Math.PI * 4;
        } else {
          bodyGroup.rotation.y = 0;
          coinMesh.position.y = 0.32;
        }

        // Droplet burst splash
        if (epProg >= 0.55 && epProg <= 0.85) {
          const splashT = (epProg - 0.55) / 0.3;
          splashDrops.forEach((d, idx) => {
            const angle = (idx / 8) * Math.PI * 2;
            const r = 0.45 + splashT * 0.4;
            d.position.set(Math.cos(angle) * r, -0.65 + Math.sin(splashT * Math.PI) * 0.35, Math.sin(angle) * r);
            d.visible = true;
          });
        } else {
          splashDrops.forEach((d) => { d.visible = false; });
        }

        // Head shake water off
        if (epProg > 0.7) {
          headPivot.rotation.y = Math.sin(elapsed * 24) * 0.16;
          whiskerGroup.rotation.y = Math.sin(elapsed * 24) * 0.12;
        } else {
          headPivot.rotation.y = -0.06;
          whiskerGroup.rotation.y = 0;
        }
        return;
      }

      splashDrops.forEach((d) => { d.visible = false; });

      if (tapProgress > 0) {
        const tapArc = Math.sin(tapProgress * Math.PI);
        bodyGroup.position.y = tapArc * 0.16;
        headPivot.rotation.y = Math.sin(tapProgress * Math.PI * 8) * 0.12; // chitter head shake
        whiskerGroup.rotation.y = Math.sin(tapProgress * Math.PI * 8) * 0.14;
        coinMesh.position.y = 0.32 + tapArc * 0.22; // short coin toss
        return;
      }

      const breathe = Math.sin(elapsed * 2.2);
      bodyGroup.position.set(0, breathe * 0.02, 0);
      bodyGroup.rotation.set(0, 0, 0);
      coinMesh.position.set(0.12, 0.32, 0.04);
      coinMesh.rotation.z = Math.sin(elapsed * 2.5) * 0.35;
      whiskerGroup.rotation.y = Math.sin(elapsed * 6.5) * 0.04;
      headPivot.rotation.set(-0.04, -0.06, 0.05);
    },
    dispose() {
      ctx.tracker.dispose();
    },
  };
}

/* =========================================================
   4. ZEPHYR THE DESERT FENNEC
   ========================================================= */
function buildFennec(THREE: ThreeLib, locked: boolean): BeastModelRig {
  const ctx = createBuildContext(THREE, locked);
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const sandMat = ctx.mat(getPaletteColor('sand'));
  const parchmentMat = ctx.mat(getPaletteColor('parchment'));
  const earInsideMat = ctx.mat(getPaletteColor('terracotta-light'));
  const honeyMat = ctx.mat(getPaletteColor('honey'));
  const barkMat = ctx.mat(getPaletteColor('bark'));
  const lensMat = ctx.mat(getPaletteColor('lagoon-light'));
  const inkMat = ctx.mat(getPaletteColor('ink'));
  const ringMat = ctx.mat(getPaletteColor('lagoon-light'), { emissiveHex: getPaletteColor('lagoon-light'), emissiveIntensity: 0.2 });

  addStandardPedestal(ctx, root, getPaletteColor('sand'), getPaletteColor('bark'), false);

  // Leaning-forward alert body
  bodyGroup.rotation.x = 0.08;
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.36, 16, 12), sandMat, [0, -0.35, 0], [0.15, 0, 0], [0.88, 1.05, 0.92]);
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.24, 12, 10), parchmentMat, [0, -0.32, 0.2], [0, 0, 0], [0.85, 1.0, 0.55], 0);
  // Desert wrap scarf in honey
  ctx.addPart(bodyGroup, new THREE.TorusGeometry(0.3, 0.08, 10, 18), honeyMat, [0, -0.05, 0.04], [Math.PI / 2 + 0.2, 0, 0]);
  // Tail
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.18, 12, 10), sandMat, [0.24, -0.54, -0.22], [0, -0.4, 0], [1.4, 0.85, 0.85]);
  // Paws
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.12, 10, 8), parchmentMat, [-0.18, -0.66, 0.22], [0, 0, 0], [0.9, 0.75, 1.25]);
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.12, 10, 8), parchmentMat, [0.18, -0.66, 0.22], [0, 0, 0], [0.9, 0.75, 1.25]);

  // Head
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.3, 0.1);
  bodyGroup.add(headPivot);

  ctx.addPart(headPivot, new THREE.SphereGeometry(0.4, 18, 14), parchmentMat, [0, 0, 0], [0, 0, 0], [1.08, 0.94, 0.95]);
  ctx.addPart(headPivot, new THREE.SphereGeometry(0.14, 12, 10), parchmentMat, [0, -0.11, 0.34], [0, 0, 0], [1.05, 0.78, 1.15]);
  ctx.addPart(headPivot, new THREE.SphereGeometry(0.055, 8, 8), inkMat, [0, -0.07, 0.49], [0, 0, 0], [1, 1, 1], 0);

  const { leftLid, rightLid } = addVinylEyes(ctx, headPivot, [-0.16, 0.03, 0.35], [0.16, 0.03, 0.35], 0.072);

  // Huge signature Fennec ears
  const earL = new THREE.Group();
  earL.position.set(-0.28, 0.24, -0.02);
  earL.rotation.set(0.05, 0.2, 0.45);
  ctx.addPart(earL, new THREE.ConeGeometry(0.22, 0.62, 12), sandMat, [0, 0.28, 0]);
  ctx.addPart(earL, new THREE.ConeGeometry(0.14, 0.46, 10), earInsideMat, [0, 0.24, 0.07], [0, 0, 0], [1, 1, 0.55], 0);
  headPivot.add(earL);

  const earR = new THREE.Group();
  earR.position.set(0.28, 0.24, -0.02);
  earR.rotation.set(0.05, -0.2, -0.45);
  ctx.addPart(earR, new THREE.ConeGeometry(0.22, 0.62, 12), sandMat, [0, 0.28, 0]);
  ctx.addPart(earR, new THREE.ConeGeometry(0.14, 0.46, 10), earInsideMat, [0, 0.24, 0.07], [0, 0, 0], [1, 1, 0.55], 0);
  headPivot.add(earR);

  // Round goggles on forehead
  ctx.addPart(headPivot, new THREE.TorusGeometry(0.09, 0.025, 8, 14), barkMat, [-0.14, 0.25, 0.31], [-0.35, 0, 0]);
  ctx.addPart(headPivot, new THREE.TorusGeometry(0.09, 0.025, 8, 14), barkMat, [0.14, 0.25, 0.31], [-0.35, 0, 0]);
  ctx.addPart(headPivot, new THREE.CircleGeometry(0.08, 12), lensMat, [-0.14, 0.25, 0.32], [-0.35, 0, 0], [1, 1, 1], 0);
  ctx.addPart(headPivot, new THREE.CircleGeometry(0.08, 12), lensMat, [0.14, 0.25, 0.32], [-0.35, 0, 0], [1, 1, 1], 0);

  // Faint acoustic wave rings near ears
  const waveRingL = ctx.addPart(root, new THREE.TorusGeometry(0.16, 0.018, 6, 16), ringMat, [-0.72, 0.72, 0.06], [0, Math.PI / 2, 0], [1, 1, 1], 0);
  const waveRingR = ctx.addPart(root, new THREE.TorusGeometry(0.16, 0.018, 6, 16), ringMat, [0.72, 0.72, 0.06], [0, -Math.PI / 2, 0], [1, 1, 1], 0);

  // Sand puffs pool for digging episode
  const sandPuffs: THREE_NS.Mesh[] = [];
  for (let i = 0; i < 6; i += 1) {
    const puff = ctx.addPart(root, new THREE.SphereGeometry(0.045, 6, 6), sandMat, [0, -0.65, 0.25]);
    puff.visible = false;
    sandPuffs.push(puff);
  }

  let isEpActive = false;
  const sparkles = createEquipSparkles(ctx, root);
  return {
    root,
    headGroup: headPivot,
    triangleCount: countGroupTriangles(THREE, root),
    startEpisode() {
      isEpActive = true;
    },
    stopEpisode() {
      isEpActive = false;
      sandPuffs.forEach((p) => { p.visible = false; });
      bodyGroup.position.set(0, 0, 0);
      bodyGroup.rotation.set(0.08, 0, 0);
      headPivot.position.set(0, 0.3, 0.1);
      headPivot.rotation.set(0, 0, 0);
      earL.rotation.set(0.05, 0.2, 0.45);
      earR.rotation.set(0.05, -0.2, -0.45);
    },
    tap() {},
    update(elapsed, _dt, tapProgress, celebrateProgress, reducedMotion, isIdleEpisode, episodeProgress = 0) {
      updateBlink(leftLid, rightLid, elapsed, reducedMotion);
      updateSparkles(sparkles, celebrateProgress);

      if (reducedMotion) {
        waveRingL.visible = !locked;
        waveRingR.visible = !locked;
        sandPuffs.forEach((p) => { p.visible = false; });
        if (tapProgress > 0) {
          bodyGroup.position.y = Math.sin(tapProgress * Math.PI) * 0.12;
        } else {
          bodyGroup.position.set(0, 0, 0);
          bodyGroup.rotation.set(0.08, 0, 0);
        }
        return;
      }

      if (isIdleEpisode && isEpActive) {
        const epProg = Math.max(0, Math.min(1, episodeProgress));
        if (epProg < 0.6) {
          // Crouches & digs paws
          bodyGroup.position.y = -0.06;
          bodyGroup.rotation.x = 0.22;
          headPivot.rotation.x = 0.15;
          // Digging alternate paws
          const digPhase = elapsed * 18;
          earL.rotation.z = 0.45 + Math.sin(digPhase) * 0.08;
          earR.rotation.z = -0.45 - Math.sin(digPhase) * 0.08;
          sandPuffs.forEach((p, idx) => {
            const t = (digPhase * 0.2 + idx * 0.35) % 1;
            p.position.set((idx % 2 === 0 ? -0.1 : 0.1), -0.65 + t * 0.35, 0.25 - t * 0.25);
            p.scale.setScalar(Math.max(0.01, (1 - t) * 0.8));
            p.visible = true;
          });
        } else {
          sandPuffs.forEach((p) => { p.visible = false; });
          // Pops head up, ears snap upright & swivel
          bodyGroup.position.y = 0;
          bodyGroup.rotation.x = 0.08;
          headPivot.rotation.x = -0.12;
          earL.rotation.set(0, 0.4, 0.25);
          earR.rotation.set(0, -0.4, -0.25);
          // Happy hop
          if (epProg > 0.8) {
            const hopT = (epProg - 0.8) / 0.2;
            bodyGroup.position.y = Math.sin(hopT * Math.PI) * 0.14;
          }
        }
        return;
      }

      sandPuffs.forEach((p) => { p.visible = false; });

      if (tapProgress > 0) {
        const tapArc = Math.sin(tapProgress * Math.PI);
        bodyGroup.position.y = tapArc * 0.15;
        // Ears point straight forward & tremble
        earL.rotation.set(0.35, 0.1, 0.15 + Math.sin(tapProgress * Math.PI * 10) * 0.08);
        earR.rotation.set(0.35, -0.1, -0.15 - Math.sin(tapProgress * Math.PI * 10) * 0.08);
        // Nose twitches
        headPivot.position.z = 0.1 + Math.sin(tapProgress * Math.PI * 8) * 0.04;
        waveRingL.scale.setScalar(1 + tapArc * 1.4);
        waveRingR.scale.setScalar(1 + tapArc * 1.4);
        return;
      }

      const breathe = Math.sin(elapsed * 2.3);
      bodyGroup.position.set(0, breathe * 0.018, 0);
      bodyGroup.rotation.set(0.08, 0, 0);
      headPivot.position.set(0, 0.3, 0.1);
      headPivot.rotation.set(0, 0, 0);
      earL.rotation.y = 0.2 + Math.sin(elapsed * 1.9) * 0.24;
      earR.rotation.y = -0.2 + Math.cos(elapsed * 2.3) * 0.24;
      earL.rotation.z = 0.45;
      earR.rotation.z = -0.45;
      if (!locked) {
        const s1 = 0.8 + ((elapsed * 0.7) % 0.65);
        const s2 = 0.8 + (((elapsed + 0.32) * 0.7) % 0.65);
        waveRingL.scale.setScalar(s1);
        waveRingR.scale.setScalar(s2);
      }
    },
    dispose() {
      ctx.tracker.dispose();
    },
  };
}

/* =========================================================
   5. SOL THE MOUNTAIN HAWK
   ========================================================= */
function buildHawk(THREE: ThreeLib, locked: boolean): BeastModelRig {
  const ctx = createBuildContext(THREE, locked);
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const barkMat = ctx.mat(getPaletteColor('bark'));
  const honeyMat = ctx.mat(getPaletteColor('honey'));
  const sandMat = ctx.mat(getPaletteColor('sand'));
  const creamMat = ctx.mat(getPaletteColor('cream'));
  const terracottaMat = ctx.mat(getPaletteColor('terracotta'));
  const parchmentMat = ctx.mat(getPaletteColor('parchment'));

  // Snowy rock pedestal
  addStandardPedestal(ctx, root, getPaletteColor('cream'), getPaletteColor('mist-dark'), false);

  // Hawk body
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.38, 16, 14), barkMat, [0, -0.28, 0], [0.1, 0, 0], [0.92, 1.15, 0.9]);
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.25, 12, 10), creamMat, [0, -0.26, 0.22], [0, 0, 0], [0.88, 1.0, 0.55], 0);
  // Talons
  ctx.addPart(bodyGroup, new THREE.CylinderGeometry(0.055, 0.055, 0.22, 8), honeyMat, [-0.14, -0.64, 0.1]);
  ctx.addPart(bodyGroup, new THREE.CylinderGeometry(0.055, 0.055, 0.22, 8), honeyMat, [0.14, -0.64, 0.1]);

  // Map tube strapped across chest
  ctx.addPart(bodyGroup, new THREE.CylinderGeometry(0.065, 0.065, 0.58, 10), parchmentMat, [0.02, -0.24, 0.28], [0, 0, -0.65]);

  // Half-spread layered wings
  const wingL = new THREE.Group();
  wingL.position.set(-0.34, -0.14, -0.02);
  wingL.rotation.set(0.1, 0.2, 0.52);
  ctx.addPart(wingL, new THREE.BoxGeometry(0.46, 0.22, 0.12), barkMat, [-0.22, 0, 0]);
  ctx.addPart(wingL, new THREE.BoxGeometry(0.32, 0.16, 0.1), sandMat, [-0.28, -0.1, -0.02]);
  bodyGroup.add(wingL);

  const wingR = new THREE.Group();
  wingR.position.set(0.34, -0.14, -0.02);
  wingR.rotation.set(0.1, -0.2, -0.52);
  ctx.addPart(wingR, new THREE.BoxGeometry(0.46, 0.22, 0.12), barkMat, [0.22, 0, 0]);
  ctx.addPart(wingR, new THREE.BoxGeometry(0.32, 0.16, 0.1), sandMat, [0.28, -0.1, -0.02]);
  bodyGroup.add(wingR);

  // Head + pilot cap + feather + strong beak
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.34, 0.04);
  bodyGroup.add(headPivot);

  ctx.addPart(headPivot, new THREE.SphereGeometry(0.4, 18, 14), honeyMat, [0, 0, 0], [0, 0, 0], [1.02, 0.96, 1.0]);
  // Pilot cap
  ctx.addPart(headPivot, new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), barkMat, [0, 0.04, -0.02]);
  ctx.addPart(headPivot, new THREE.ConeGeometry(0.07, 0.28, 8), terracottaMat, [-0.24, 0.38, -0.1], [-0.3, 0, 0.55]);

  const { leftLid, rightLid } = addVinylEyes(ctx, headPivot, [-0.16, 0.03, 0.35], [0.16, 0.03, 0.35], 0.07);
  // Strong curved golden beak
  ctx.addPart(headPivot, new THREE.ConeGeometry(0.12, 0.28, 10), sandMat, [0, -0.06, 0.42], [Math.PI / 2 + 0.32, 0, 0]);

  let isEpActive = false;
  const sparkles = createEquipSparkles(ctx, root);
  return {
    root,
    headGroup: headPivot,
    triangleCount: countGroupTriangles(THREE, root),
    startEpisode() {
      isEpActive = true;
    },
    stopEpisode() {
      isEpActive = false;
      bodyGroup.position.set(0, 0, 0);
      bodyGroup.rotation.set(0, 0, 0);
      headPivot.position.set(0, 0.34, 0.04);
      headPivot.rotation.set(0, 0, 0);
      wingL.rotation.set(0.1, 0.2, 0.52);
      wingR.rotation.set(0.1, -0.2, -0.52);
    },
    tap() {},
    update(elapsed, _dt, tapProgress, celebrateProgress, reducedMotion, isIdleEpisode, episodeProgress = 0) {
      updateBlink(leftLid, rightLid, elapsed, reducedMotion);
      updateSparkles(sparkles, celebrateProgress);

      if (reducedMotion) {
        if (tapProgress > 0) {
          bodyGroup.position.y = Math.sin(tapProgress * Math.PI) * 0.12;
        } else {
          bodyGroup.position.set(0, 0, 0);
          bodyGroup.rotation.set(0, 0, 0);
        }
        return;
      }

      if (isIdleEpisode && isEpActive) {
        const epProg = Math.max(0, Math.min(1, episodeProgress));
        const flap = Math.sin(elapsed * 12) * 0.35;
        // Lift off rock ~0.3 units & hover with half circle turn
        bodyGroup.position.y = Math.sin(epProg * Math.PI) * 0.32;
        bodyGroup.rotation.y = Math.sin(epProg * Math.PI) * (Math.PI * 0.45);
        wingL.rotation.z = 0.52 + flap;
        wingR.rotation.z = -0.52 - flap;
        headPivot.rotation.x = -0.12;
        return;
      }

      if (tapProgress > 0) {
        const tapArc = Math.sin(tapProgress * Math.PI);
        bodyGroup.position.y = tapArc * 0.16;
        wingL.rotation.z = 0.52 + tapArc * 0.5; // wings spread wide
        wingR.rotation.z = -0.52 - tapArc * 0.5;
        headPivot.rotation.x = -0.22 * tapArc; // head snaps up
        return;
      }

      const breathe = Math.sin(elapsed * 2.0);
      bodyGroup.position.set(0, breathe * 0.02, 0);
      bodyGroup.rotation.set(0, 0, 0);
      headPivot.rotation.x = 0;
      headPivot.rotation.y = Math.sin(elapsed * 1.15) * 0.24;
      wingL.rotation.z = 0.52 + Math.sin(elapsed * 1.9) * 0.07;
      wingR.rotation.z = -0.52 - Math.sin(elapsed * 1.9) * 0.07;
    },
    dispose() {
      ctx.tracker.dispose();
    },
  };
}

/* =========================================================
   6. AURELIUS THE CELESTIAL GRIFFIN (MYTHIC)
   ========================================================= */
function buildGriffin(THREE: ThreeLib, locked: boolean): BeastModelRig {
  const ctx = createBuildContext(THREE, locked);
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const sandMat = ctx.mat(getPaletteColor('sand'));
  const honeyMat = ctx.mat(getPaletteColor('honey'), { emissiveHex: getPaletteColor('honey'), emissiveIntensity: 0.16 });
  const creamMat = ctx.mat(getPaletteColor('cream'));
  const plumLightMat = ctx.mat(getPaletteColor('plum-light'));
  const leafMat = ctx.mat(getPaletteColor('leaf'));

  // Marble column pedestal with gold rim
  addStandardPedestal(ctx, root, getPaletteColor('parchment'), getPaletteColor('bark-light'), true);

  // Proud Lion Body
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.41, 18, 14), sandMat, [0, -0.32, 0], [0.05, 0, 0], [0.95, 1.08, 1.05]);
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.28, 12, 10), honeyMat, [0, -0.26, 0.22], [0, 0, 0], [0.95, 1.0, 0.65], 0);
  // Lion paws
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.14, 10, 8), honeyMat, [-0.21, -0.66, 0.24], [0, 0, 0], [1, 0.72, 1.25]);
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.14, 10, 8), honeyMat, [0.21, -0.66, 0.24], [0, 0, 0], [1, 0.72, 1.25]);
  // Lion tail
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.14, 10, 8), honeyMat, [0.35, -0.52, -0.25]);

  // Lifted Wings (cream + plum-light + honey tips)
  const wingL = new THREE.Group();
  wingL.position.set(-0.34, -0.1, -0.08);
  wingL.rotation.set(0.15, 0.32, 0.48);
  ctx.addPart(wingL, new THREE.SphereGeometry(0.26, 12, 10), creamMat, [-0.18, 0.12, 0], [0, 0, 0.3], [1.25, 0.65, 0.35]);
  ctx.addPart(wingL, new THREE.SphereGeometry(0.2, 10, 8), plumLightMat, [-0.36, 0.18, -0.02], [0, 0, 0.35], [1.1, 0.52, 0.28]);
  ctx.addPart(wingL, new THREE.ConeGeometry(0.08, 0.22, 8), honeyMat, [-0.52, 0.26, -0.02], [0, 0, Math.PI / 2 - 0.35]);
  bodyGroup.add(wingL);

  const wingR = new THREE.Group();
  wingR.position.set(0.34, -0.1, -0.08);
  wingR.rotation.set(0.15, -0.32, -0.48);
  ctx.addPart(wingR, new THREE.SphereGeometry(0.26, 12, 10), creamMat, [0.18, 0.12, 0], [0, 0, -0.3], [1.25, 0.65, 0.35]);
  ctx.addPart(wingR, new THREE.SphereGeometry(0.2, 10, 8), plumLightMat, [0.36, 0.18, -0.02], [0, 0, -0.35], [1.1, 0.52, 0.28]);
  ctx.addPart(wingR, new THREE.ConeGeometry(0.08, 0.22, 8), honeyMat, [0.52, 0.26, -0.02], [0, 0, -Math.PI / 2 + 0.35]);
  bodyGroup.add(wingR);

  // Eagle Head + Laurel Wreath
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.36, 0.04);
  bodyGroup.add(headPivot);

  ctx.addPart(headPivot, new THREE.SphereGeometry(0.42, 18, 14), creamMat, [0, 0, 0], [0, 0, 0], [1.05, 0.96, 1.0]);
  const { leftLid, rightLid } = addVinylEyes(ctx, headPivot, [-0.17, 0.05, 0.37], [0.17, 0.05, 0.37], 0.072);
  ctx.addPart(headPivot, new THREE.ConeGeometry(0.12, 0.27, 10), honeyMat, [0, -0.06, 0.44], [Math.PI / 2 + 0.3, 0, 0]);

  // Leaf laurel wreath crown
  const wreath = ctx.addPart(headPivot, new THREE.TorusGeometry(0.34, 0.055, 8, 18), leafMat, [0, 0.28, 0], [Math.PI / 2 - 0.18, 0, 0]);

  const shimmer = createMythicParticles(ctx, root, getPaletteColor('honey'), getPaletteColor('cream'), 32);
  const sparkles = createEquipSparkles(ctx, root);

  let isEpActive = false;
  return {
    root,
    headGroup: headPivot,
    triangleCount: countGroupTriangles(THREE, root),
    startEpisode() {
      isEpActive = true;
    },
    stopEpisode() {
      isEpActive = false;
      bodyGroup.position.set(0, 0, 0);
      bodyGroup.rotation.set(0.05, 0, 0);
      headPivot.position.set(0, 0.36, 0.04);
      headPivot.rotation.set(0, 0, 0);
      wingL.rotation.set(0.15, 0.32, 0.48);
      wingR.rotation.set(0.15, -0.32, -0.48);
      wreath.rotation.set(Math.PI / 2 - 0.18, 0, 0);
    },
    tap() {},
    update(elapsed, _dt, tapProgress, celebrateProgress, reducedMotion, isIdleEpisode, episodeProgress = 0) {
      updateBlink(leftLid, rightLid, elapsed, reducedMotion);
      updateSparkles(sparkles, celebrateProgress);
      if (reducedMotion) {
        if (tapProgress > 0) {
          bodyGroup.position.y = Math.sin(tapProgress * Math.PI) * 0.12;
        } else {
          bodyGroup.position.set(0, 0, 0);
          bodyGroup.rotation.set(0.05, 0, 0);
        }
        return;
      }

      if (isIdleEpisode && isEpActive) {
        const epProg = Math.max(0, Math.min(1, episodeProgress));
        const rear = Math.sin(epProg * Math.PI);
        bodyGroup.position.y = rear * 0.22;
        bodyGroup.rotation.x = 0.05 - rear * (20 * Math.PI / 180);
        wingL.rotation.z = 0.48 + rear * 0.55;
        wingR.rotation.z = -0.48 - rear * 0.55;
        headPivot.rotation.x = -rear * 0.25;
        wreath.rotation.z = elapsed * 2.5;

        const posAttr = shimmer.points.geometry.getAttribute('position') as THREE_NS.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < shimmer.seeds.length; i += 1) {
          arr[i * 3 + 1] = shimmer.basePositions[i * 3 + 1] + rear * 0.4 + Math.sin(elapsed * 3 + shimmer.seeds[i]) * 0.15;
        }
        posAttr.needsUpdate = true;
        return;
      }

      if (tapProgress > 0) {
        const tapArc = Math.sin(tapProgress * Math.PI);
        bodyGroup.position.y = tapArc * 0.18;
        wingL.rotation.z = 0.48 + tapArc * 0.45;
        wingR.rotation.z = -0.48 - tapArc * 0.45;
        headPivot.rotation.x = -0.2 * tapArc;
        wreath.rotation.z = Math.sin(tapProgress * Math.PI * 6) * 0.15;
        return;
      }

      const breathe = Math.sin(elapsed * 1.8);
      bodyGroup.position.y = breathe * 0.022;
      bodyGroup.rotation.set(0.05, 0, 0);
      headPivot.rotation.set(0, 0, 0);
      wingL.rotation.z = 0.48 + breathe * 0.08;
      wingR.rotation.z = -0.48 - breathe * 0.08;
      wreath.rotation.z = Math.sin(elapsed * 1.4) * 0.05;

      const posAttr = shimmer.points.geometry.getAttribute('position') as THREE_NS.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < shimmer.seeds.length; i += 1) {
        arr[i * 3 + 1] = shimmer.basePositions[i * 3 + 1] + Math.sin(elapsed * 1.8 + shimmer.seeds[i]) * 0.12;
      }
      posAttr.needsUpdate = true;
    },
    dispose() {
      ctx.tracker.dispose();
    },
  };
}

/* =========================================================
   7. IGNIS THE SOLAR PHOENIX (MYTHIC)
   ========================================================= */
function buildPhoenix(THREE: ThreeLib, locked: boolean): BeastModelRig {
  const ctx = createBuildContext(THREE, locked);
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const honeyMat = ctx.mat(getPaletteColor('honey'), { emissiveHex: getPaletteColor('honey'), emissiveIntensity: 0.22 });
  const terracottaMat = ctx.mat(getPaletteColor('terracotta'), { emissiveHex: getPaletteColor('terracotta'), emissiveIntensity: 0.18 });
  const brickMat = ctx.mat(getPaletteColor('brick'));
  const sandMat = ctx.mat(getPaletteColor('sand'), { emissiveHex: getPaletteColor('cream'), emissiveIntensity: 0.2 });
  const creamMat = ctx.mat(getPaletteColor('cream'), { emissiveHex: getPaletteColor('cream'), emissiveIntensity: 0.25 });

  addStandardPedestal(ctx, root, getPaletteColor('terracotta'), getPaletteColor('honey'), true);

  // Body
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.36, 18, 14), brickMat, [0, -0.28, 0], [0.1, 0, 0], [0.9, 1.15, 0.92]);
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.24, 12, 10), honeyMat, [0, -0.26, 0.2], [0, 0, 0], [0.85, 0.95, 0.55], 0);
  // Claws
  ctx.addPart(bodyGroup, new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8), sandMat, [-0.13, -0.64, 0.08]);
  ctx.addPart(bodyGroup, new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8), sandMat, [0.13, -0.64, 0.08]);

  // Fanned layered flame tail feathers
  const tailPlumes: THREE_NS.Mesh[] = [];
  for (let i = -2; i <= 2; i += 1) {
    const plume = ctx.addPart(
      bodyGroup,
      new THREE.ConeGeometry(0.11, 0.55, 8),
      i === 0 ? creamMat : Math.abs(i) === 1 ? sandMat : terracottaMat,
      [i * 0.16, -0.52, -0.32],
      [-2.35, i * 0.15, i * 0.22],
      [1, 1, 0.4]
    );
    tailPlumes.push(plume);
  }

  // Wings
  const wingL = ctx.addPart(bodyGroup, new THREE.ConeGeometry(0.22, 0.54, 8), terracottaMat, [-0.42, -0.18, -0.02], [0, 0, 1.15], [1, 1, 0.4]);
  const wingR = ctx.addPart(bodyGroup, new THREE.ConeGeometry(0.22, 0.54, 8), terracottaMat, [0.42, -0.18, -0.02], [0, 0, -1.15], [1, 1, 0.4]);

  // Head + Crest + Sun-disc Halo behind head
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.35, 0.05);
  bodyGroup.add(headPivot);

  ctx.addPart(headPivot, new THREE.SphereGeometry(0.4, 18, 14), honeyMat, [0, 0, 0], [0, 0, 0], [1.02, 0.96, 0.98]);
  // Flame crest
  ctx.addPart(headPivot, new THREE.ConeGeometry(0.11, 0.38, 8), terracottaMat, [0, 0.46, -0.04], [-0.25, 0, 0]);
  ctx.addPart(headPivot, new THREE.ConeGeometry(0.08, 0.3, 8), creamMat, [-0.12, 0.4, -0.08], [-0.35, 0, 0.28]);
  ctx.addPart(headPivot, new THREE.ConeGeometry(0.08, 0.3, 8), creamMat, [0.12, 0.4, -0.08], [-0.35, 0, -0.28]);

  const { leftLid, rightLid } = addVinylEyes(ctx, headPivot, [-0.16, 0.04, 0.36], [0.16, 0.04, 0.36], 0.07);
  ctx.addPart(headPivot, new THREE.ConeGeometry(0.1, 0.24, 10), sandMat, [0, -0.05, 0.42], [Math.PI / 2 + 0.28, 0, 0]);

  // Sun-disc halo
  const halo = ctx.addPart(headPivot, new THREE.TorusGeometry(0.56, 0.04, 8, 28), honeyMat, [0, 0.06, -0.22]);

  const embers = createMythicParticles(ctx, root, getPaletteColor('cream'), getPaletteColor('terracotta'), 36);
  const sparkles = createEquipSparkles(ctx, root);

  let isEpActive = false;
  return {
    root,
    headGroup: headPivot,
    triangleCount: countGroupTriangles(THREE, root),
    startEpisode() {
      isEpActive = true;
    },
    stopEpisode() {
      isEpActive = false;
      bodyGroup.position.set(0, 0, 0);
      bodyGroup.rotation.set(0.1, 0, 0);
      headPivot.position.set(0, 0.35, 0.05);
      headPivot.rotation.set(0, 0, 0);
      wingL.rotation.set(0, 0, 1.15);
      wingR.rotation.set(0, 0, -1.15);
      halo.rotation.set(0, 0, 0);
      halo.scale.setScalar(1);
      tailPlumes.forEach((p) => { p.scale.set(1, 1, 0.4); });
    },
    tap() {},
    update(elapsed, _dt, tapProgress, celebrateProgress, reducedMotion, isIdleEpisode, episodeProgress = 0) {
      updateBlink(leftLid, rightLid, elapsed, reducedMotion);
      updateSparkles(sparkles, celebrateProgress);
      if (reducedMotion) {
        if (tapProgress > 0) {
          bodyGroup.position.y = Math.sin(tapProgress * Math.PI) * 0.12;
        } else {
          bodyGroup.position.set(0, 0, 0);
          bodyGroup.rotation.set(0.1, 0, 0);
        }
        return;
      }

      if (isIdleEpisode && isEpActive) {
        const epProg = Math.max(0, Math.min(1, episodeProgress));
        const rise = Math.sin(epProg * Math.PI);
        bodyGroup.position.y = rise * 0.18;
        wingL.rotation.z = 1.15 + rise * 0.5;
        wingR.rotation.z = -1.15 - rise * 0.5;
        tailPlumes.forEach((p, idx) => {
          const s = 1 + rise * 0.28 + Math.sin(elapsed * 6 + idx) * 0.08;
          p.scale.set(s, s, 0.4 * s);
        });
        halo.rotation.z = elapsed * 2.2;
        halo.scale.setScalar(1 + rise * 0.15);

        const posAttr = embers.points.geometry.getAttribute('position') as THREE_NS.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < embers.seeds.length; i += 1) {
          const cycle = (elapsed * 1.2 + embers.seeds[i]) % 1.6;
          arr[i * 3 + 1] = -0.5 + cycle * 1.5;
          arr[i * 3] = embers.basePositions[i * 3] * (1 + rise * 0.8) + Math.sin(elapsed * 4 + embers.seeds[i]) * 0.08;
        }
        posAttr.needsUpdate = true;
        return;
      }

      if (tapProgress > 0) {
        const tapArc = Math.sin(tapProgress * Math.PI);
        bodyGroup.position.y = tapArc * 0.18;
        wingL.rotation.z = 1.15 + tapArc * 0.4;
        wingR.rotation.z = -1.15 - tapArc * 0.4;
        halo.rotation.z = elapsed * 0.45 + tapArc * 2.0;
        tailPlumes.forEach((p) => {
          p.scale.set(1 + tapArc * 0.18, 1 + tapArc * 0.2, 0.4 * (1 + tapArc * 0.18));
        });
        return;
      }

      const breathe = Math.sin(elapsed * 2.5);
      bodyGroup.position.set(0, breathe * 0.024, 0);
      bodyGroup.rotation.set(0.1, 0, 0);
      headPivot.position.set(0, 0.35, 0.05);
      headPivot.rotation.set(0, 0, 0);
      halo.rotation.z = elapsed * 0.45;
      halo.scale.setScalar(1);
      wingL.rotation.z = 1.15 + Math.sin(elapsed * 3.1) * 0.1;
      wingR.rotation.z = -1.15 - Math.sin(elapsed * 3.1) * 0.1;

      tailPlumes.forEach((p, idx) => {
        const flick = Math.sin(elapsed * 5.2 + idx * 0.9);
        p.scale.set(1, 1 + flick * 0.09, 0.4);
      });

      const posAttr = embers.points.geometry.getAttribute('position') as THREE_NS.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < embers.seeds.length; i += 1) {
        const cycle = (elapsed * 0.55 + embers.seeds[i]) % 1.4;
        arr[i * 3 + 1] = -0.6 + cycle * 1.15;
        arr[i * 3] = embers.basePositions[i * 3] + Math.sin(elapsed * 2 + embers.seeds[i]) * 0.06;
      }
      posAttr.needsUpdate = true;
    },
    dispose() {
      ctx.tracker.dispose();
    },
  };
}

/* =========================================================
   8. AZURE THE CRYSTAL DRAGON (MYTHIC)
   ========================================================= */
function buildDragon(THREE: ThreeLib, locked: boolean): BeastModelRig {
  const ctx = createBuildContext(THREE, locked);
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const lagoonHex = getPaletteColor('lagoon');
  const plumLightHex = getPaletteColor('plum-light');
  const lagoonMat = ctx.locked
    ? ctx.darkPrimary
    : createCrystalMat(THREE, ctx.tracker, lagoonHex, lagoonHex, 0.2);
  const plumCrystalMat = ctx.locked
    ? ctx.darkSecondary
    : createCrystalMat(THREE, ctx.tracker, plumLightHex, plumLightHex, 0.28);
  const bellyMat = ctx.mat(tintColor('lagoon', 0.42));
  const lanternMat = ctx.mat(getPaletteColor('honey'), { emissiveHex: getPaletteColor('honey'), emissiveIntensity: 0.35 });
  const barkMat = ctx.mat(getPaletteColor('bark'));

  // Crystal cluster pedestal with gold rim
  addStandardPedestal(ctx, root, getPaletteColor('lagoon-dark'), getPaletteColor('honey'), true);
  ctx.addPart(root, new THREE.OctahedronGeometry(0.18, 0), plumCrystalMat, [-0.66, -0.62, 0.28], [0.2, 0.4, 0.1]);
  ctx.addPart(root, new THREE.OctahedronGeometry(0.15, 0), lagoonMat, [0.68, -0.64, -0.2], [-0.1, 0.2, 0.3]);

  // Faceted Crystal Body
  ctx.addPart(bodyGroup, new THREE.IcosahedronGeometry(0.42, 0), lagoonMat, [0, -0.32, 0], [0, 0.3, 0], [0.95, 1.05, 0.95]);
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.25, 12, 10), bellyMat, [0, -0.32, 0.22], [0, 0, 0], [0.9, 1.0, 0.55], 0);
  // Short strong legs
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.14, 10, 8), lagoonMat, [-0.22, -0.64, 0.2], [0, 0, 0], [1, 0.78, 1.2]);
  ctx.addPart(bodyGroup, new THREE.SphereGeometry(0.14, 10, 8), lagoonMat, [0.22, -0.64, 0.2], [0, 0, 0], [1, 0.78, 1.2]);

  // Curled tail with crystal tip
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0.18, -0.56, -0.26);
  ctx.addPart(tailPivot, new THREE.ConeGeometry(0.15, 0.45, 7), lagoonMat, [0.22, 0.02, 0.12], [0.2, 0, -1.2]);
  ctx.addPart(tailPivot, new THREE.OctahedronGeometry(0.13, 0), plumCrystalMat, [0.46, 0.08, 0.22]);
  bodyGroup.add(tailPivot);

  // Small crystal wings
  const wingL = ctx.addPart(bodyGroup, new THREE.OctahedronGeometry(0.26, 0), plumCrystalMat, [-0.42, -0.14, -0.14], [0.2, 0.3, 0.6], [1.2, 0.7, 0.25]);
  const wingR = ctx.addPart(bodyGroup, new THREE.OctahedronGeometry(0.26, 0), plumCrystalMat, [0.42, -0.14, -0.14], [0.2, -0.3, -0.6], [1.2, 0.7, 0.25]);

  // Lantern charm on neck
  ctx.addPart(bodyGroup, new THREE.TorusGeometry(0.28, 0.04, 8, 16), barkMat, [0, -0.02, 0.04], [Math.PI / 2 + 0.15, 0, 0]);
  ctx.addPart(bodyGroup, new THREE.CylinderGeometry(0.08, 0.08, 0.14, 8), lanternMat, [0, -0.14, 0.36]);

  // Chubby Friendly Dragon Head + Crystal Horns
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.36, 0.06);
  headPivot.rotation.set(0.04, -0.08, 0.03);
  bodyGroup.add(headPivot);

  ctx.addPart(headPivot, new THREE.IcosahedronGeometry(0.44, 1), lagoonMat, [0, 0, 0], [0, 0, 0], [1.08, 0.94, 0.98]);
  ctx.addPart(headPivot, new THREE.SphereGeometry(0.2, 12, 10), bellyMat, [0, -0.12, 0.34], [0, 0, 0], [1.18, 0.75, 0.95]);
  // Crystal horns
  ctx.addPart(headPivot, new THREE.ConeGeometry(0.09, 0.32, 6), plumCrystalMat, [-0.22, 0.42, -0.04], [-0.2, 0, 0.32]);
  ctx.addPart(headPivot, new THREE.ConeGeometry(0.09, 0.32, 6), plumCrystalMat, [0.22, 0.42, -0.04], [-0.2, 0, -0.32]);

  const { leftLid, rightLid } = addVinylEyes(ctx, headPivot, [-0.17, 0.04, 0.38], [0.17, 0.04, 0.38], 0.075);

  const shimmer = createMythicParticles(ctx, root, lagoonHex, plumLightHex, 36);
  const sparkles = createEquipSparkles(ctx, root);

  // Pooled crystal-mist sparkles for episode
  const mistSparkles: THREE_NS.Mesh[] = [];
  for (let i = 0; i < 8; i += 1) {
    const sp = ctx.addPart(root, new THREE.OctahedronGeometry(0.045, 0), plumCrystalMat, [0, 0.26, 0.45]);
    sp.visible = false;
    mistSparkles.push(sp);
  }

  let isEpActive = false;
  return {
    root,
    headGroup: headPivot,
    triangleCount: countGroupTriangles(THREE, root),
    startEpisode() {
      isEpActive = true;
    },
    stopEpisode() {
      isEpActive = false;
      mistSparkles.forEach((s) => { s.visible = false; });
      bodyGroup.position.set(0, 0, 0);
      bodyGroup.scale.set(1, 1, 1);
      headPivot.position.set(0, 0.36, 0.06);
      headPivot.rotation.set(0.04, -0.08, 0.03);
      tailPivot.rotation.set(0, 0, 0);
      wingL.rotation.set(0.2, 0.3, 0.6);
      wingR.rotation.set(0.2, -0.3, -0.6);
    },
    tap() {},
    update(elapsed, _dt, tapProgress, celebrateProgress, reducedMotion, isIdleEpisode, episodeProgress = 0) {
      updateBlink(leftLid, rightLid, elapsed, reducedMotion);
      updateSparkles(sparkles, celebrateProgress);
      if (reducedMotion) {
        mistSparkles.forEach((s) => { s.visible = false; });
        if (tapProgress > 0) {
          bodyGroup.position.y = Math.sin(tapProgress * Math.PI) * 0.12;
        } else {
          bodyGroup.position.set(0, 0, 0);
          bodyGroup.scale.set(1, 1, 1);
        }
        return;
      }

      if (isIdleEpisode && isEpActive) {
        const epProg = Math.max(0, Math.min(1, episodeProgress));
        if (epProg < 0.3) {
          // Stands tall, takes deep breath (chest grows)
          const p = epProg / 0.3;
          bodyGroup.scale.set(1 + p * 0.12, 1 + p * 0.15, 1 + p * 0.12);
          headPivot.rotation.x = 0.04 - p * 0.15;
          mistSparkles.forEach((s) => { s.visible = false; });
        } else if (epProg < 0.8) {
          // Exhales glittering mist, crystals light up in wave
          const p = (epProg - 0.3) / 0.5;
          bodyGroup.scale.set(1.12 - p * 0.12, 1.15 - p * 0.15, 1.12 - p * 0.12);
          tailPivot.rotation.y = Math.sin(p * Math.PI * 4) * 0.35;
          bodyGroup.rotation.z = Math.sin(p * Math.PI * 6) * 0.06; // lantern swing
          if (!locked && 'emissiveIntensity' in lagoonMat) {
            (lagoonMat as THREE_NS.MeshPhongMaterial).emissiveIntensity = 0.45 + Math.sin(p * Math.PI * 8) * 0.25;
          }
          mistSparkles.forEach((s, idx) => {
            const t = (p * 2 + idx * 0.25) % 1;
            s.position.set(
              Math.sin(idx * 1.5) * 0.2 * t,
              0.26 + Math.sin(t * Math.PI) * 0.18 - t * 0.1,
              0.45 + t * 0.55
            );
            s.scale.setScalar(Math.max(0.01, (1 - t) * 0.9));
            s.visible = true;
          });
        } else {
          mistSparkles.forEach((s) => { s.visible = false; });
          bodyGroup.scale.set(1, 1, 1);
          const p = (epProg - 0.8) / 0.2;
          headPivot.rotation.x = 0.04 + Math.sin(p * Math.PI) * 0.12; // satisfied nod
        }
        return;
      }

      mistSparkles.forEach((s) => { s.visible = false; });

      if (tapProgress > 0) {
        const tapArc = Math.sin(tapProgress * Math.PI);
        bodyGroup.position.y = tapArc * 0.17;
        tailPivot.rotation.y = tapArc * 0.45;
        wingL.rotation.z = 0.6 + tapArc * 0.35;
        wingR.rotation.z = -0.6 - tapArc * 0.35;
        bodyGroup.scale.set(1 + tapArc * 0.08, 1 + tapArc * 0.1, 1 + tapArc * 0.08); // chest puffs
        bodyGroup.rotation.z = Math.sin(tapProgress * Math.PI * 4) * 0.08; // lantern swings
        if (!locked && 'emissiveIntensity' in lagoonMat) {
          (lagoonMat as THREE_NS.MeshPhongMaterial).emissiveIntensity = 0.2 + tapArc * 0.5; // crystals flash
        }
        return;
      }

      const breathe = Math.sin(elapsed * 1.9);
      bodyGroup.position.set(0, breathe * 0.02, 0);
      bodyGroup.scale.set(1, 1, 1);
      bodyGroup.rotation.z = 0;
      tailPivot.rotation.y = Math.sin(elapsed * 2.4) * 0.16;
      wingL.rotation.z = 0.6 + Math.sin(elapsed * 2.1) * 0.08;
      wingR.rotation.z = -0.6 - Math.sin(elapsed * 2.1) * 0.08;

      if (!locked && 'emissiveIntensity' in lagoonMat) {
        (lagoonMat as THREE_NS.MeshPhongMaterial).emissiveIntensity = 0.18 + Math.sin(elapsed * 2.6) * 0.1;
      }

      const posAttr = shimmer.points.geometry.getAttribute('position') as THREE_NS.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < shimmer.seeds.length; i += 1) {
        arr[i * 3 + 1] = shimmer.basePositions[i * 3 + 1] + Math.sin(elapsed * 2.0 + shimmer.seeds[i]) * 0.11;
      }
      posAttr.needsUpdate = true;
    },
    dispose() {
      ctx.tracker.dispose();
    },
  };
}

export function buildBeastModel(THREE: ThreeLib, beastId: string, locked = false): BeastModelRig {
  switch (beastId) {
    case 'parrot':
      return buildParrot(THREE, locked);
    case 'otter':
      return buildOtter(THREE, locked);
    case 'fennec':
      return buildFennec(THREE, locked);
    case 'hawk':
      return buildHawk(THREE, locked);
    case 'griffin':
      return buildGriffin(THREE, locked);
    case 'phoenix':
      return buildPhoenix(THREE, locked);
    case 'dragon':
      return buildDragon(THREE, locked);
    default:
      return buildFox(THREE, locked);
  }
}
