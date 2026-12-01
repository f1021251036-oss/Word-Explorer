/**
 * World Map Living FX Data (Steps 1 & 2)
 *
 * All positions are stored as percentages (0..100) of the native 1672x941 map
 * artwork so every decorative element stays glued to the world layer across
 * zoom levels and screen sizes.
 *
 * Sea sparkle, ripple, shore foam, foliage patch, and mountain snow positions
 * are sampled by scripts/buildMapFx.py from world-map-clean.webp and verified
 * clear of roads, nodes, region labels, roofs, bridges, and ship lanes.
 */

export const MAP_CLEAN_ARTWORK_SRC = '/assets/world-map-clean.webp';
export const MAP_ORIGINAL_ARTWORK_SRC = '/assets/world-map.png';

/**
 * Single map wind direction: +1 blows left -> right.
 * Governs foliage sway, flags, blowing leaves/petals, wind streaks, clouds, and most birds.
 */
export const WIND_DIR = 1 as const;

export const MAP_GRID_COLS = 6;
export const MAP_GRID_ROWS = 4;

export function getRegionCell(xPct: number, yPct: number): { col: number; row: number } {
  const col = Math.max(0, Math.min(MAP_GRID_COLS - 1, Math.floor(xPct / (100 / MAP_GRID_COLS))));
  const row = Math.max(0, Math.min(MAP_GRID_ROWS - 1, Math.floor(yPct / (100 / MAP_GRID_ROWS))));
  return { col, row };
}

export function regionKey(col: number, row: number): string {
  return `${col}-${row}`;
}

export interface GridTagged {
  gridCol: number;
  gridRow: number;
}

export interface WaterSparkleSpec extends GridTagged {
  xPct: number;
  yPct: number;
  sizePct: number;
  durationSec: number;
  delaySec: number;
  kind: 'diamond' | 'streak';
}

export interface WaterRippleSpec extends GridTagged {
  xPct: number;
  yPct: number;
  sizePct: number;
  durationSec: number;
  delaySec: number;
}

export interface ShoreFoamSpec extends GridTagged {
  xPct: number;
  yPct: number;
  widthPct: number;
  angleDeg: number;
  durationSec: number;
  delaySec: number;
}

export interface ShipLaneSpec {
  id: string;
  sprite: string;
  startXPct: number;
  startYPct: number;
  endXPct: number;
  endYPct: number;
  widthPct: number;
  tripSeconds: number;
  bobSeconds: number;
  delaySeconds: number;
}

export interface AmbientCloudSpec {
  id: string;
  shape: 0 | 1 | 2;
  yPct: number;
  widthPct: number;
  opacity: number;
  durationSec: number;
  delaySec: number;
  shadowOffsetXPct: number;
  shadowOffsetYPct: number;
  shadowOpacity: number;
}

export interface FoliagePatchSpec extends GridTagged {
  id: string;
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
  durationSec: number;
  delaySec: number;
}

export interface WindLeafSpec {
  id: string;
  yPct: number;
  sizePct: number;
  opacity: number;
  driftSec: number;
  wobbleSec: number;
  spinSec: number;
  delaySec: number;
  variant: 0 | 1 | 2;
}

export interface WindStreakSpec {
  id: string;
  yPct: number;
  widthPct: number;
  opacity: number;
  cycleSec: number;
  delaySec: number;
}

export interface CrossingGullSpec {
  id: string;
  yPct: number;
  widthPct: number;
  dir: 1 | -1;
  cycleSec: number;
  delaySec: number;
  flapDelaySec: number;
  yDriftPct: number;
}

export interface CirclingGullSpec extends GridTagged {
  id: string;
  centerXPct: number;
  centerYPct: number;
  radiusPct: number;
  widthPct: number;
  orbitSec: number;
  delaySec: number;
  flapDelaySec: number;
}

export interface FlockGullMember {
  id: string;
  dxPct: number;
  dyPct: number;
  widthPct: number;
  flapDelaySec: number;
}

export interface GullFlockSpec {
  id: string;
  yPct: number;
  cycleSec: number;
  delaySec: number;
  members: FlockGullMember[];
}

export type WalkerRole = 'explorer' | 'villager' | 'traveller' | 'guard';

export interface RoadWalkerSpec {
  id: string;
  sectionIndex: 0 | 1 | 2 | 3 | 4;
  minT: number;
  maxT: number;
  speedPctPerSec: number;
  pauseSec: number;
  initialT: number;
  initialDir: 1 | -1;
  role: WalkerRole;
  heightPct: number;
}

export interface SandPointPct {
  xPct: number;
  yPct: number;
}

export interface FishermanSceneSpec extends GridTagged {
  id: string;
  xPct: number;
  yPct: number;
  heightPct: number;
}

export interface SandStrollerSpec extends GridTagged {
  id: string;
  role: WalkerRole;
  speedPctPerSec: number;
  pauseSec: number;
  initialT: number;
  initialDir: 1 | -1;
  heightPct: number;
}

export interface CourtyardVisitorSpec extends GridTagged {
  id: string;
  centerXPct: number;
  centerYPct: number;
  rxPct: number;
  ryPct: number;
  periodSec: number;
  phaseRad: number;
  role: WalkerRole;
  heightPct: number;
}

export interface SnowClimberSpec extends GridTagged {
  id: string;
  startXPct: number;
  startYPct: number;
  endXPct: number;
  endYPct: number;
  speedPctPerSec: number;
  pauseSec: number;
  heightPct: number;
}

export interface WaterfallSpec extends GridTagged {
  id: string;
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
  mistYPct: number;
  rippleYPct: number | null;
  streakCount: 3 | 4;
  durationSec: number;
}

export interface MapFlagSpec extends GridTagged {
  id: string;
  sprite: string;
  xPct: number;
  yPct: number;
  widthPct: number;
  aspectRatio: number;
  durationSec: number;
  delaySec: number;
}

export interface SnowTwinkleSpec extends GridTagged {
  xPct: number;
  yPct: number;
  sizePct: number;
  durationSec: number;
  delaySec: number;
}

export interface FishJumpSpec extends GridTagged {
  id: string;
  xPct: number;
  yPct: number;
  widthPct: number;
  cycleSec: number;
  delaySec: number;
  dir: 1 | -1;
}

export const SHIP_LANES: ShipLaneSpec[] = [
  {
    id: 'ship-west',
    sprite: '/assets/map-ship-west.png',
    startXPct: 2.4,
    startYPct: 50.8,
    endXPct: 6.4,
    endYPct: 47.6,
    widthPct: 5.6,
    tripSeconds: 56,
    bobSeconds: 3.4,
    delaySeconds: -14,
  },
  {
    id: 'ship-east',
    sprite: '/assets/map-ship-east.png',
    startXPct: 70.6,
    startYPct: 78.8,
    endXPct: 82.0,
    endYPct: 76.2,
    widthPct: 5.8,
    tripSeconds: 62,
    bobSeconds: 3.8,
    delaySeconds: -31,
  },
];

export const AMBIENT_CLOUDS: AmbientCloudSpec[] = [
  {
    id: 'cloud-horizon-west',
    shape: 0,
    yPct: 8.5,
    widthPct: 16.5,
    opacity: 0.62,
    durationSec: 185,
    delaySec: -42,
    shadowOffsetXPct: 1.4,
    shadowOffsetYPct: 5.2,
    shadowOpacity: 0.12,
  },
  {
    id: 'cloud-upper-mid',
    shape: 1,
    yPct: 26.0,
    widthPct: 11.5,
    opacity: 0.5,
    durationSec: 155,
    delaySec: -98,
    shadowOffsetXPct: 1.2,
    shadowOffsetYPct: 4.8,
    shadowOpacity: 0.11,
  },
  {
    id: 'cloud-archipelago',
    shape: 2,
    yPct: 43.0,
    widthPct: 14.0,
    opacity: 0.54,
    durationSec: 215,
    delaySec: -140,
    shadowOffsetXPct: 1.4,
    shadowOffsetYPct: 5.0,
    shadowOpacity: 0.12,
  },
  {
    id: 'cloud-lower-sea',
    shape: 0,
    yPct: 63.5,
    widthPct: 9.5,
    opacity: 0.46,
    durationSec: 145,
    delaySec: -22,
    shadowOffsetXPct: 1.1,
    shadowOffsetYPct: 4.4,
    shadowOpacity: 0.11,
  },
  {
    id: 'cloud-south-sea',
    shape: 1,
    yPct: 84.5,
    widthPct: 17.5,
    opacity: 0.58,
    durationSec: 245,
    delaySec: -190,
    shadowOffsetXPct: 1.5,
    shadowOffsetYPct: 5.4,
    shadowOpacity: 0.12,
  },
];

export const WATER_SPARKLES: WaterSparkleSpec[] = [
  { xPct: 36.48, yPct: 36.13, sizePct: 0.43, durationSec: 2.75, delaySec: -4.75, kind: 'streak', gridCol: 2, gridRow: 1 },
  { xPct: 8.85, yPct: 24.02, sizePct: 0.6, durationSec: 3.5, delaySec: -0.1, kind: 'diamond', gridCol: 0, gridRow: 0 },
  { xPct: 17.82, yPct: 31.67, sizePct: 0.45, durationSec: 2.8, delaySec: -4.65, kind: 'diamond', gridCol: 1, gridRow: 1 },
  { xPct: 20.33, yPct: 25.29, sizePct: 0.58, durationSec: 2.66, delaySec: -4.06, kind: 'diamond', gridCol: 1, gridRow: 1 },
  { xPct: 23.56, yPct: 94.79, sizePct: 0.44, durationSec: 3.65, delaySec: -4.1, kind: 'streak', gridCol: 1, gridRow: 3 },
  { xPct: 13.52, yPct: 37.41, sizePct: 0.42, durationSec: 3.89, delaySec: -3.42, kind: 'diamond', gridCol: 0, gridRow: 1 },
  { xPct: 83.85, yPct: 87.14, sizePct: 0.55, durationSec: 2.72, delaySec: -1.31, kind: 'diamond', gridCol: 5, gridRow: 3 },
  { xPct: 56.94, yPct: 85.23, sizePct: 0.35, durationSec: 3.98, delaySec: -2.83, kind: 'diamond', gridCol: 3, gridRow: 3 },
  { xPct: 47.25, yPct: 42.51, sizePct: 0.63, durationSec: 4.13, delaySec: -1.93, kind: 'streak', gridCol: 2, gridRow: 1 },
  { xPct: 42.94, yPct: 34.22, sizePct: 0.47, durationSec: 3.65, delaySec: -3.21, kind: 'diamond', gridCol: 2, gridRow: 1 },
  { xPct: 55.86, yPct: 65.46, sizePct: 0.41, durationSec: 4.09, delaySec: -4.2, kind: 'diamond', gridCol: 3, gridRow: 2 },
  { xPct: 92.11, yPct: 52.07, sizePct: 0.54, durationSec: 3.21, delaySec: -2.5, kind: 'diamond', gridCol: 5, gridRow: 2 },
  { xPct: 49.4, yPct: 75.66, sizePct: 0.36, durationSec: 4.06, delaySec: -0.8, kind: 'streak', gridCol: 2, gridRow: 3 },
  { xPct: 50.48, yPct: 93.52, sizePct: 0.37, durationSec: 4.61, delaySec: -3.97, kind: 'diamond', gridCol: 3, gridRow: 3 },
  { xPct: 91.03, yPct: 73.75, sizePct: 0.49, durationSec: 3.02, delaySec: -4.02, kind: 'diamond', gridCol: 5, gridRow: 2 },
  { xPct: 7.78, yPct: 53.35, sizePct: 0.4, durationSec: 3.94, delaySec: -0.22, kind: 'diamond', gridCol: 0, gridRow: 2 },
  { xPct: 87.44, yPct: 76.94, sizePct: 0.58, durationSec: 3.94, delaySec: -1.17, kind: 'streak', gridCol: 5, gridRow: 3 },
  { xPct: 50.84, yPct: 59.09, sizePct: 0.61, durationSec: 4.17, delaySec: -2.42, kind: 'diamond', gridCol: 3, gridRow: 2 },
  { xPct: 64.11, yPct: 89.05, sizePct: 0.57, durationSec: 3.46, delaySec: -0.07, kind: 'diamond', gridCol: 3, gridRow: 3 },
  { xPct: 55.14, yPct: 94.16, sizePct: 0.44, durationSec: 4.61, delaySec: -1.14, kind: 'diamond', gridCol: 3, gridRow: 3 },
  { xPct: 72.01, yPct: 66.74, sizePct: 0.62, durationSec: 4.23, delaySec: -2.95, kind: 'streak', gridCol: 4, gridRow: 2 },
  { xPct: 67.34, yPct: 83.95, sizePct: 0.34, durationSec: 4.07, delaySec: -4.72, kind: 'diamond', gridCol: 4, gridRow: 3 },
  { xPct: 91.75, yPct: 42.51, sizePct: 0.62, durationSec: 3.43, delaySec: -0.18, kind: 'diamond', gridCol: 5, gridRow: 1 },
  { xPct: 60.89, yPct: 29.76, sizePct: 0.38, durationSec: 2.48, delaySec: -2.51, kind: 'diamond', gridCol: 3, gridRow: 1 },
  { xPct: 34.33, yPct: 93.52, sizePct: 0.47, durationSec: 3.46, delaySec: -0.85, kind: 'streak', gridCol: 2, gridRow: 3 },
  { xPct: 3.47, yPct: 35.49, sizePct: 0.55, durationSec: 3.87, delaySec: -0.57, kind: 'diamond', gridCol: 0, gridRow: 1 },
  { xPct: 85.65, yPct: 20.19, sizePct: 0.37, durationSec: 4.78, delaySec: -1.01, kind: 'diamond', gridCol: 5, gridRow: 0 },
  { xPct: 44.02, yPct: 61.64, sizePct: 0.67, durationSec: 2.59, delaySec: -2.16, kind: 'diamond', gridCol: 2, gridRow: 2 },
  { xPct: 63.04, yPct: 78.21, sizePct: 0.33, durationSec: 4.37, delaySec: -4.63, kind: 'streak', gridCol: 3, gridRow: 3 },
  { xPct: 81.34, yPct: 67.38, sizePct: 0.48, durationSec: 2.62, delaySec: -0.05, kind: 'diamond', gridCol: 4, gridRow: 2 },
  { xPct: 16.39, yPct: 19.55, sizePct: 0.64, durationSec: 4.26, delaySec: -2.43, kind: 'diamond', gridCol: 0, gridRow: 0 },
  { xPct: 96.77, yPct: 44.42, sizePct: 0.64, durationSec: 4.6, delaySec: -2.23, kind: 'diamond', gridCol: 5, gridRow: 1 },
  { xPct: 38.28, yPct: 92.88, sizePct: 0.65, durationSec: 3.13, delaySec: -3.88, kind: 'streak', gridCol: 2, gridRow: 3 },
  { xPct: 72.37, yPct: 91.6, sizePct: 0.52, durationSec: 3.41, delaySec: -0.88, kind: 'diamond', gridCol: 4, gridRow: 3 },
  { xPct: 47.97, yPct: 31.67, sizePct: 0.45, durationSec: 4.47, delaySec: -3.67, kind: 'diamond', gridCol: 2, gridRow: 1 },
  { xPct: 95.33, yPct: 28.48, sizePct: 0.47, durationSec: 2.89, delaySec: -2.36, kind: 'diamond', gridCol: 5, gridRow: 1 },
  { xPct: 97.49, yPct: 61.0, sizePct: 0.39, durationSec: 3.52, delaySec: -0.23, kind: 'streak', gridCol: 5, gridRow: 2 },
  { xPct: 8.49, yPct: 32.31, sizePct: 0.63, durationSec: 4.62, delaySec: -0.13, kind: 'diamond', gridCol: 0, gridRow: 1 },
  { xPct: 46.17, yPct: 71.2, sizePct: 0.61, durationSec: 4.19, delaySec: -1.0, kind: 'diamond', gridCol: 2, gridRow: 2 },
  { xPct: 66.99, yPct: 73.75, sizePct: 0.61, durationSec: 3.48, delaySec: -0.86, kind: 'diamond', gridCol: 4, gridRow: 2 },
  { xPct: 59.81, yPct: 71.84, sizePct: 0.47, durationSec: 4.4, delaySec: -2.79, kind: 'streak', gridCol: 3, gridRow: 2 },
  { xPct: 25.0, yPct: 29.12, sizePct: 0.47, durationSec: 3.46, delaySec: -0.81, kind: 'diamond', gridCol: 1, gridRow: 1 },
  { xPct: 3.11, yPct: 26.57, sizePct: 0.58, durationSec: 3.63, delaySec: -2.78, kind: 'diamond', gridCol: 0, gridRow: 1 },
  { xPct: 3.47, yPct: 42.51, sizePct: 0.53, durationSec: 3.54, delaySec: -3.99, kind: 'diamond', gridCol: 0, gridRow: 1 },
  { xPct: 76.32, yPct: 84.59, sizePct: 0.54, durationSec: 4.34, delaySec: -4.23, kind: 'streak', gridCol: 4, gridRow: 3 },
  { xPct: 13.52, yPct: 50.8, sizePct: 0.32, durationSec: 2.59, delaySec: -1.81, kind: 'diamond', gridCol: 0, gridRow: 2 },
  { xPct: 38.28, yPct: 61.0, sizePct: 0.63, durationSec: 4.75, delaySec: -0.77, kind: 'diamond', gridCol: 2, gridRow: 2 },
  { xPct: 51.91, yPct: 85.87, sizePct: 0.61, durationSec: 4.0, delaySec: -2.77, kind: 'diamond', gridCol: 3, gridRow: 3 },
  { xPct: 77.75, yPct: 92.88, sizePct: 0.68, durationSec: 2.63, delaySec: -2.9, kind: 'streak', gridCol: 4, gridRow: 3 },
  { xPct: 27.51, yPct: 95.43, sizePct: 0.62, durationSec: 4.69, delaySec: -2.26, kind: 'diamond', gridCol: 1, gridRow: 3 },
  { xPct: 84.93, yPct: 34.86, sizePct: 0.52, durationSec: 2.63, delaySec: -2.53, kind: 'diamond', gridCol: 5, gridRow: 1 },
  { xPct: 56.94, yPct: 29.76, sizePct: 0.54, durationSec: 4.37, delaySec: -4.11, kind: 'diamond', gridCol: 3, gridRow: 1 },
];

export const WATER_RIPPLES: WaterRippleSpec[] = [
  { xPct: 70.57, yPct: 65.78, sizePct: 2.43, durationSec: 5.31, delaySec: -0.83, gridCol: 4, gridRow: 2 },
  { xPct: 49.76, yPct: 83.63, sizePct: 1.81, durationSec: 3.85, delaySec: -4.7, gridCol: 2, gridRow: 3 },
  { xPct: 50.48, yPct: 37.3, sizePct: 2.0, durationSec: 3.64, delaySec: -0.55, gridCol: 3, gridRow: 1 },
  { xPct: 42.34, yPct: 91.71, sizePct: 1.97, durationSec: 4.54, delaySec: -5.65, gridCol: 2, gridRow: 3 },
  { xPct: 9.33, yPct: 87.46, sizePct: 2.5, durationSec: 4.79, delaySec: -1.27, gridCol: 0, gridRow: 3 },
  { xPct: 15.79, yPct: 21.15, sizePct: 2.24, durationSec: 4.61, delaySec: -1.02, gridCol: 0, gridRow: 0 },
  { xPct: 28.47, yPct: 33.48, sizePct: 1.64, durationSec: 4.66, delaySec: -0.11, gridCol: 1, gridRow: 1 },
  { xPct: 81.34, yPct: 90.44, sizePct: 1.98, durationSec: 4.31, delaySec: -5.95, gridCol: 4, gridRow: 3 },
  { xPct: 85.17, yPct: 44.1, sizePct: 2.29, durationSec: 5.01, delaySec: -2.91, gridCol: 5, gridRow: 1 },
  { xPct: 19.14, yPct: 36.45, sizePct: 2.02, durationSec: 5.11, delaySec: -4.54, gridCol: 1, gridRow: 1 },
  { xPct: 87.32, yPct: 66.63, sizePct: 1.75, durationSec: 4.47, delaySec: -3.33, gridCol: 5, gridRow: 2 },
  { xPct: 34.21, yPct: 58.55, sizePct: 2.25, durationSec: 4.49, delaySec: -5.68, gridCol: 2, gridRow: 2 },
  { xPct: 41.87, yPct: 31.35, sizePct: 2.39, durationSec: 3.56, delaySec: -3.19, gridCol: 2, gridRow: 1 },
  { xPct: 4.07, yPct: 21.15, sizePct: 1.81, durationSec: 5.79, delaySec: -0.57, gridCol: 0, gridRow: 0 },
];

export const SHORE_FOAMS: ShoreFoamSpec[] = [
  { xPct: 25.72, yPct: 26.89, widthPct: 2.14, angleDeg: 189.5, durationSec: 5.17, delaySec: -0.89, gridCol: 1, gridRow: 1 },
  { xPct: 82.89, yPct: 65.57, widthPct: 2.19, angleDeg: -56.3, durationSec: 6.54, delaySec: -2.85, gridCol: 4, gridRow: 2 },
  { xPct: 85.29, yPct: 45.16, widthPct: 1.92, angleDeg: 45.0, durationSec: 6.47, delaySec: -2.87, gridCol: 5, gridRow: 1 },
  { xPct: 36.24, yPct: 61.32, widthPct: 2.05, angleDeg: 50.2, durationSec: 5.95, delaySec: -3.43, gridCol: 2, gridRow: 2 },
  { xPct: 19.02, yPct: 86.82, widthPct: 1.95, angleDeg: -45.0, durationSec: 6.58, delaySec: -0.82, gridCol: 1, gridRow: 3 },
  { xPct: 42.7, yPct: 70.24, widthPct: 2.2, angleDeg: 63.4, durationSec: 4.68, delaySec: -6.38, gridCol: 2, gridRow: 2 },
  { xPct: 31.94, yPct: 44.74, widthPct: 1.63, angleDeg: 90.0, durationSec: 5.1, delaySec: -1.86, gridCol: 1, gridRow: 1 },
  { xPct: 93.66, yPct: 26.46, widthPct: 1.77, angleDeg: 231.3, durationSec: 4.72, delaySec: -6.04, gridCol: 5, gridRow: 1 },
  { xPct: 86.96, yPct: 87.25, widthPct: 1.85, angleDeg: -18.4, durationSec: 6.23, delaySec: -4.02, gridCol: 5, gridRow: 3 },
  { xPct: 14.95, yPct: 29.44, widthPct: 2.19, angleDeg: 180.0, durationSec: 6.73, delaySec: -5.16, gridCol: 0, gridRow: 1 },
  { xPct: 85.53, yPct: 28.59, widthPct: 2.16, angleDeg: 143.1, durationSec: 5.53, delaySec: -0.58, gridCol: 5, gridRow: 1 },
  { xPct: 5.86, yPct: 91.92, widthPct: 1.86, angleDeg: 153.4, durationSec: 5.75, delaySec: -0.78, gridCol: 0, gridRow: 3 },
  { xPct: 62.08, yPct: 64.29, widthPct: 2.22, angleDeg: 146.3, durationSec: 5.35, delaySec: -1.39, gridCol: 3, gridRow: 2 },
  { xPct: 50.36, yPct: 87.67, widthPct: 2.19, angleDeg: -26.6, durationSec: 4.24, delaySec: -0.32, gridCol: 3, gridRow: 3 },
  { xPct: 15.19, yPct: 48.57, widthPct: 1.55, angleDeg: 170.5, durationSec: 6.97, delaySec: -1.4, gridCol: 0, gridRow: 1 },
  { xPct: 62.08, yPct: 28.59, widthPct: 2.1, angleDeg: 198.4, durationSec: 4.55, delaySec: -0.33, gridCol: 3, gridRow: 1 },
];

export const FOLIAGE_PATCHES: FoliagePatchSpec[] = [
  { id: 'foliage-forest-1', xPct: 20.81, yPct: 64.61, widthPct: 4.53, heightPct: 4.58, durationSec: 6.01, delaySec: -5.93, gridCol: 1, gridRow: 2 },
  { id: 'foliage-forest-2', xPct: 27.03, yPct: 62.91, widthPct: 5.39, heightPct: 4.54, durationSec: 5.31, delaySec: -5.7, gridCol: 1, gridRow: 2 },
  { id: 'foliage-forest-3', xPct: 32.78, yPct: 64.61, widthPct: 4.48, heightPct: 4.07, durationSec: 4.76, delaySec: -5.83, gridCol: 1, gridRow: 2 },
  { id: 'foliage-forest-4', xPct: 10.29, yPct: 72.26, widthPct: 4.56, heightPct: 4.93, durationSec: 4.73, delaySec: -6.54, gridCol: 0, gridRow: 2 },
  { id: 'foliage-forest-5', xPct: 29.43, yPct: 83.32, widthPct: 4.22, heightPct: 4.22, durationSec: 5.13, delaySec: -5.75, gridCol: 1, gridRow: 3 },
  { id: 'foliage-forest-6', xPct: 35.65, yPct: 71.41, widthPct: 4.64, heightPct: 5.27, durationSec: 4.64, delaySec: -5.62, gridCol: 2, gridRow: 2 },
  { id: 'foliage-forest-7', xPct: 27.51, yPct: 69.71, widthPct: 5.12, heightPct: 5.34, durationSec: 6.06, delaySec: -5.86, gridCol: 1, gridRow: 2 },
  { id: 'foliage-forest-8', xPct: 7.89, yPct: 67.16, widthPct: 4.67, heightPct: 4.23, durationSec: 6.35, delaySec: -6.27, gridCol: 0, gridRow: 2 },
  { id: 'foliage-island-1', xPct: 31.7, yPct: 39.32, widthPct: 5.48, heightPct: 4.93, durationSec: 5.42, delaySec: -5.86, gridCol: 1, gridRow: 1 },
  { id: 'foliage-island-2', xPct: 22.61, yPct: 38.47, widthPct: 4.89, heightPct: 5.38, durationSec: 5.25, delaySec: -6.15, gridCol: 1, gridRow: 1 },
  { id: 'foliage-island-3', xPct: 38.88, yPct: 44.42, widthPct: 5.3, heightPct: 4.87, durationSec: 4.65, delaySec: -5.68, gridCol: 2, gridRow: 1 },
  { id: 'foliage-island-4', xPct: 25.96, yPct: 41.87, widthPct: 4.38, heightPct: 5.29, durationSec: 5.3, delaySec: -5.9, gridCol: 1, gridRow: 1 },
  { id: 'foliage-rome-1', xPct: 66.45, yPct: 52.07, widthPct: 5.64, heightPct: 4.43, durationSec: 5.07, delaySec: -4.75, gridCol: 3, gridRow: 2 },
  { id: 'foliage-rome-2', xPct: 79.37, yPct: 52.92, widthPct: 5.66, heightPct: 5.3, durationSec: 6.0, delaySec: -4.47, gridCol: 4, gridRow: 2 },
  { id: 'foliage-rome-3', xPct: 57.36, yPct: 49.52, widthPct: 4.96, heightPct: 4.47, durationSec: 5.08, delaySec: -4.88, gridCol: 3, gridRow: 1 },
  { id: 'foliage-rome-4', xPct: 62.62, yPct: 52.07, widthPct: 4.24, heightPct: 5.29, durationSec: 4.65, delaySec: -4.63, gridCol: 3, gridRow: 2 },
  { id: 'foliage-mountain-1', xPct: 62.56, yPct: 13.18, widthPct: 5.29, heightPct: 5.17, durationSec: 5.56, delaySec: -4.64, gridCol: 3, gridRow: 0 },
  { id: 'foliage-mountain-2', xPct: 82.66, yPct: 21.68, widthPct: 5.37, heightPct: 4.24, durationSec: 5.27, delaySec: -4.2, gridCol: 4, gridRow: 0 },
  { id: 'foliage-mountain-3', xPct: 77.39, yPct: 20.83, widthPct: 4.73, heightPct: 4.45, durationSec: 6.34, delaySec: -4.5, gridCol: 4, gridRow: 0 },
  { id: 'foliage-mountain-4', xPct: 78.83, yPct: 13.18, widthPct: 5.35, heightPct: 4.29, durationSec: 5.51, delaySec: -4.27, gridCol: 4, gridRow: 0 },
  { id: 'foliage-cave-1', xPct: 28.35, yPct: 20.4, widthPct: 4.29, heightPct: 5.27, durationSec: 5.27, delaySec: -5.85, gridCol: 1, gridRow: 0 },
  { id: 'foliage-cave-2', xPct: 33.61, yPct: 10.2, widthPct: 5.48, heightPct: 4.24, durationSec: 5.41, delaySec: -5.49, gridCol: 2, gridRow: 0 },
  { id: 'foliage-cave-3', xPct: 41.27, yPct: 14.45, widthPct: 5.22, heightPct: 4.96, durationSec: 4.52, delaySec: -5.45, gridCol: 2, gridRow: 0 },
  { id: 'foliage-cave-4', xPct: 30.74, yPct: 14.45, widthPct: 5.07, heightPct: 4.99, durationSec: 6.38, delaySec: -5.62, gridCol: 1, gridRow: 0 },
  { id: 'foliage-cave-5', xPct: 36.96, yPct: 7.65, widthPct: 5.51, heightPct: 4.22, durationSec: 4.59, delaySec: -5.6, gridCol: 2, gridRow: 0 },
  { id: 'foliage-islet-nw', xPct: 14.35, yPct: 23.91, widthPct: 4.2, heightPct: 4.0, durationSec: 4.8, delaySec: -5.97, gridCol: 0, gridRow: 0 },
  { id: 'foliage-islet-mid', xPct: 54.13, yPct: 32.41, widthPct: 4.2, heightPct: 4.0, durationSec: 6.33, delaySec: -4.78, gridCol: 3, gridRow: 1 },
  { id: 'foliage-islet-ne', xPct: 92.11, yPct: 21.79, widthPct: 4.2, heightPct: 4.0, durationSec: 6.06, delaySec: -3.64, gridCol: 5, gridRow: 0 },
  { id: 'foliage-islet-e1', xPct: 88.82, yPct: 35.07, widthPct: 4.2, heightPct: 4.0, durationSec: 5.81, delaySec: -3.74, gridCol: 5, gridRow: 1 },
  { id: 'foliage-islet-e2', xPct: 90.91, yPct: 62.17, widthPct: 4.2, heightPct: 4.0, durationSec: 5.04, delaySec: -3.67, gridCol: 5, gridRow: 2 },
  { id: 'foliage-islet-sw', xPct: 47.55, yPct: 61.64, widthPct: 4.2, heightPct: 4.0, durationSec: 4.77, delaySec: -4.97, gridCol: 2, gridRow: 2 },
  { id: 'foliage-islet-s1', xPct: 58.01, yPct: 76.51, widthPct: 4.2, heightPct: 4.0, durationSec: 5.91, delaySec: -4.66, gridCol: 3, gridRow: 3 },
  { id: 'foliage-islet-s2', xPct: 61.0, yPct: 91.39, widthPct: 4.2, heightPct: 4.0, durationSec: 4.85, delaySec: -4.57, gridCol: 3, gridRow: 3 },
];

export const WIND_LEAVES: WindLeafSpec[] = [
  { id: 'leaf-1', yPct: 12.0, sizePct: 0.58, opacity: 0.72, driftSec: 22, wobbleSec: 3.4, spinSec: 5.2, delaySec: -4.2, variant: 0 },
  { id: 'leaf-2', yPct: 18.5, sizePct: 0.66, opacity: 0.8, driftSec: 26, wobbleSec: 4.1, spinSec: 6.1, delaySec: -14.8, variant: 1 },
  { id: 'leaf-3', yPct: 24.0, sizePct: 0.54, opacity: 0.68, driftSec: 19, wobbleSec: 3.2, spinSec: 4.8, delaySec: -9.5, variant: 2 },
  { id: 'leaf-4', yPct: 37.5, sizePct: 0.7, opacity: 0.78, driftSec: 28, wobbleSec: 4.5, spinSec: 6.4, delaySec: -21.0, variant: 0 },
  { id: 'leaf-5', yPct: 42.5, sizePct: 0.62, opacity: 0.75, driftSec: 24, wobbleSec: 3.8, spinSec: 5.5, delaySec: -6.1, variant: 1 },
  { id: 'leaf-6', yPct: 47.0, sizePct: 0.74, opacity: 0.82, driftSec: 30, wobbleSec: 4.8, spinSec: 6.9, delaySec: -17.3, variant: 2 },
  { id: 'leaf-7', yPct: 52.5, sizePct: 0.56, opacity: 0.66, driftSec: 21, wobbleSec: 3.5, spinSec: 5.0, delaySec: -2.7, variant: 0 },
  { id: 'leaf-8', yPct: 58.0, sizePct: 0.68, opacity: 0.76, driftSec: 25, wobbleSec: 4.2, spinSec: 5.8, delaySec: -12.4, variant: 1 },
  { id: 'leaf-9', yPct: 64.0, sizePct: 0.76, opacity: 0.85, driftSec: 29, wobbleSec: 4.6, spinSec: 6.6, delaySec: -24.1, variant: 2 },
  { id: 'leaf-10', yPct: 69.5, sizePct: 0.6, opacity: 0.74, driftSec: 20, wobbleSec: 3.6, spinSec: 4.9, delaySec: -8.3, variant: 0 },
  { id: 'leaf-11', yPct: 74.5, sizePct: 0.72, opacity: 0.84, driftSec: 27, wobbleSec: 4.3, spinSec: 6.2, delaySec: -19.6, variant: 1 },
  { id: 'leaf-12', yPct: 79.0, sizePct: 0.64, opacity: 0.7, driftSec: 23, wobbleSec: 3.9, spinSec: 5.4, delaySec: -11.2, variant: 2 },
  { id: 'leaf-13', yPct: 83.5, sizePct: 0.58, opacity: 0.72, driftSec: 18.5, wobbleSec: 3.3, spinSec: 4.6, delaySec: -5.4, variant: 0 },
  { id: 'leaf-14', yPct: 88.0, sizePct: 0.68, opacity: 0.78, driftSec: 31, wobbleSec: 4.7, spinSec: 6.8, delaySec: -26.5, variant: 1 },
];

export const WIND_STREAKS: WindStreakSpec[] = [
  { id: 'streak-1', yPct: 11.5, widthPct: 9.5, opacity: 0.22, cycleSec: 13.5, delaySec: -2.0 },
  { id: 'streak-2', yPct: 27.5, widthPct: 11.0, opacity: 0.19, cycleSec: 16.0, delaySec: -8.4 },
  { id: 'streak-3', yPct: 40.5, widthPct: 8.8, opacity: 0.21, cycleSec: 14.8, delaySec: -5.2 },
  { id: 'streak-4', yPct: 57.5, widthPct: 10.5, opacity: 0.18, cycleSec: 18.2, delaySec: -12.6 },
  { id: 'streak-5', yPct: 71.0, widthPct: 9.2, opacity: 0.23, cycleSec: 15.4, delaySec: -1.1 },
  { id: 'streak-6', yPct: 87.5, widthPct: 11.4, opacity: 0.2, cycleSec: 19.0, delaySec: -10.8 },
];

export const CROSSING_GULLS: CrossingGullSpec[] = [
  // First 4 gulls kept in LITE tier
  { id: 'gull-cross-1', yPct: 19.5, widthPct: 1.12, dir: 1, cycleSec: 26, delaySec: -5.5, flapDelaySec: -0.4, yDriftPct: -1.4 },
  { id: 'gull-cross-2', yPct: 33.5, widthPct: 1.24, dir: 1, cycleSec: 31, delaySec: -16.2, flapDelaySec: -2.1, yDriftPct: 1.1 },
  { id: 'gull-cross-3', yPct: 58.5, widthPct: 1.05, dir: -1, cycleSec: 29, delaySec: -9.8, flapDelaySec: -3.7, yDriftPct: -0.9 },
  { id: 'gull-cross-4', yPct: 75.0, widthPct: 1.28, dir: 1, cycleSec: 34, delaySec: -21.4, flapDelaySec: -1.3, yDriftPct: 1.3 },
  // Additional 2 gulls in FULL tier
  { id: 'gull-cross-5', yPct: 27.0, widthPct: 0.96, dir: -1, cycleSec: 24, delaySec: -13.0, flapDelaySec: -4.5, yDriftPct: 0.8 },
  { id: 'gull-cross-6', yPct: 86.5, widthPct: 1.18, dir: 1, cycleSec: 36, delaySec: -28.0, flapDelaySec: -2.9, yDriftPct: -1.2 },
];

export const CIRCLING_GULLS: CirclingGullSpec[] = [
  {
    id: 'gull-circle-island',
    centerXPct: 35.5,
    centerYPct: 46.8,
    radiusPct: 2.8,
    widthPct: 1.08,
    orbitSec: 16,
    delaySec: -3.5,
    flapDelaySec: -1.2,
    gridCol: 2,
    gridRow: 1,
  },
  {
    id: 'gull-circle-rome',
    centerXPct: 66.5,
    centerYPct: 43.0,
    radiusPct: 3.4,
    widthPct: 1.16,
    orbitSec: 19,
    delaySec: -11.0,
    flapDelaySec: -3.1,
    gridCol: 3,
    gridRow: 1,
  },
  {
    id: 'gull-circle-cave',
    centerXPct: 35.8,
    centerYPct: 17.5,
    radiusPct: 3.1,
    widthPct: 1.02,
    orbitSec: 21,
    delaySec: -7.2,
    flapDelaySec: -4.8,
    gridCol: 2,
    gridRow: 0,
  },
];

export const FLOCK_GULLS: GullFlockSpec = {
  id: 'gull-flock-main',
  yPct: 40.5,
  cycleSec: 48,
  delaySec: -14,
  members: [
    { id: 'flock-1', dxPct: 0, dyPct: 0, widthPct: 1.04, flapDelaySec: -0.2 },
    { id: 'flock-2', dxPct: -1.25, dyPct: -0.95, widthPct: 0.94, flapDelaySec: -1.9 },
    { id: 'flock-3', dxPct: -1.15, dyPct: 1.05, widthPct: 0.98, flapDelaySec: -3.4 },
  ],
};

/**
 * 15 walkers across the 5 traced road sections (3 per place).
 * Ordered so the first 6 (used in LITE tier) span all 5 regions.
 */
export const ROAD_WALKERS: RoadWalkerSpec[] = [
  // First 6 (LITE + FULL): 1 per region + 1 extra in Rome
  { id: 'walker-forest-1', sectionIndex: 0, minT: 0.06, maxT: 0.34, speedPctPerSec: 0.48, pauseSec: 1.8, initialT: 0.14, initialDir: 1, role: 'explorer', heightPct: 1.12 },
  { id: 'walker-island-1', sectionIndex: 1, minT: 0.05, maxT: 0.32, speedPctPerSec: 0.44, pauseSec: 2.1, initialT: 0.18, initialDir: 1, role: 'villager', heightPct: 1.1 },
  { id: 'walker-rome-1', sectionIndex: 2, minT: 0.04, maxT: 0.28, speedPctPerSec: 0.52, pauseSec: 1.6, initialT: 0.12, initialDir: 1, role: 'guard', heightPct: 1.14 },
  { id: 'walker-mountain-1', sectionIndex: 3, minT: 0.06, maxT: 0.34, speedPctPerSec: 0.4, pauseSec: 2.4, initialT: 0.21, initialDir: -1, role: 'traveller', heightPct: 1.12 },
  { id: 'walker-cave-1', sectionIndex: 4, minT: 0.06, maxT: 0.34, speedPctPerSec: 0.46, pauseSec: 1.9, initialT: 0.15, initialDir: 1, role: 'explorer', heightPct: 1.1 },
  { id: 'walker-rome-2', sectionIndex: 2, minT: 0.33, maxT: 0.62, speedPctPerSec: 0.56, pauseSec: 1.4, initialT: 0.49, initialDir: -1, role: 'villager', heightPct: 1.08 },
  // Remaining 9 (FULL)
  { id: 'walker-forest-2', sectionIndex: 0, minT: 0.38, maxT: 0.68, speedPctPerSec: 0.54, pauseSec: 1.5, initialT: 0.52, initialDir: -1, role: 'villager', heightPct: 1.08 },
  { id: 'walker-forest-3', sectionIndex: 0, minT: 0.7, maxT: 0.96, speedPctPerSec: 0.42, pauseSec: 2.3, initialT: 0.83, initialDir: 1, role: 'guard', heightPct: 1.12 },
  { id: 'walker-island-2', sectionIndex: 1, minT: 0.36, maxT: 0.66, speedPctPerSec: 0.58, pauseSec: 1.3, initialT: 0.46, initialDir: 1, role: 'explorer', heightPct: 1.12 },
  { id: 'walker-island-3', sectionIndex: 1, minT: 0.68, maxT: 0.95, speedPctPerSec: 0.49, pauseSec: 2.0, initialT: 0.82, initialDir: -1, role: 'traveller', heightPct: 1.1 },
  { id: 'walker-rome-3', sectionIndex: 2, minT: 0.66, maxT: 0.94, speedPctPerSec: 0.47, pauseSec: 2.2, initialT: 0.77, initialDir: 1, role: 'guard', heightPct: 1.14 },
  { id: 'walker-mountain-2', sectionIndex: 3, minT: 0.36, maxT: 0.66, speedPctPerSec: 0.38, pauseSec: 2.7, initialT: 0.5, initialDir: 1, role: 'explorer', heightPct: 1.1 },
  { id: 'walker-mountain-3', sectionIndex: 3, minT: 0.68, maxT: 0.95, speedPctPerSec: 0.43, pauseSec: 1.8, initialT: 0.79, initialDir: -1, role: 'traveller', heightPct: 1.12 },
  { id: 'walker-cave-2', sectionIndex: 4, minT: 0.36, maxT: 0.66, speedPctPerSec: 0.51, pauseSec: 1.7, initialT: 0.55, initialDir: -1, role: 'villager', heightPct: 1.08 },
  { id: 'walker-cave-3', sectionIndex: 4, minT: 0.68, maxT: 0.95, speedPctPerSec: 0.41, pauseSec: 2.5, initialT: 0.81, initialDir: 1, role: 'traveller', heightPct: 1.12 },
];

export const ISLAND_SAND_POLYLINE: SandPointPct[] = [
  { xPct: 38.8, yPct: 41.5 },
  { xPct: 40.5, yPct: 42.1 },
  { xPct: 42.3, yPct: 42.6 },
  { xPct: 43.8, yPct: 43.2 },
];

export const FISHERMAN_SCENE: FishermanSceneSpec = {
  id: 'idle-forest-fisherman',
  xPct: 48.2,
  yPct: 90.4,
  heightPct: 1.15,
  gridCol: 2,
  gridRow: 3,
};

export const SAND_STROLLERS: SandStrollerSpec[] = [
  { id: 'idle-sand-1', role: 'villager', speedPctPerSec: 0.32, pauseSec: 1.6, initialT: 0.2, initialDir: 1, heightPct: 1.08, gridCol: 2, gridRow: 1 },
  { id: 'idle-sand-2', role: 'explorer', speedPctPerSec: 0.3, pauseSec: 2.0, initialT: 0.78, initialDir: -1, heightPct: 1.1, gridCol: 2, gridRow: 1 },
];

export const COURTYARD_VISITORS: CourtyardVisitorSpec[] = [
  { id: 'idle-rome-1', centerXPct: 62.6, centerYPct: 47.9, rxPct: 0.62, ryPct: 0.42, periodSec: 9.0, phaseRad: 0.0, role: 'villager', heightPct: 1.06, gridCol: 3, gridRow: 1 },
  { id: 'idle-rome-2', centerXPct: 63.3, centerYPct: 48.3, rxPct: 0.54, ryPct: 0.36, periodSec: 10.6, phaseRad: 2.1, role: 'explorer', heightPct: 1.08, gridCol: 3, gridRow: 1 },
  { id: 'idle-rome-3', centerXPct: 62.2, centerYPct: 48.4, rxPct: 0.5, ryPct: 0.34, periodSec: 11.4, phaseRad: 4.3, role: 'guard', heightPct: 1.1, gridCol: 3, gridRow: 1 },
];

export const SNOW_CLIMBER: SnowClimberSpec = {
  id: 'idle-mtn-climber',
  startXPct: 70.2,
  startYPct: 9.2,
  endXPct: 71.5,
  endYPct: 8.2,
  speedPctPerSec: 0.22,
  pauseSec: 2.2,
  heightPct: 1.1,
  gridCol: 4,
  gridRow: 0,
};

export const WATERFALLS: WaterfallSpec[] = [
  { id: 'wf-forest-1', xPct: 22.4, yPct: 78.1, widthPct: 2.0, heightPct: 6.7, mistYPct: 84.8, rippleYPct: 86.3, streakCount: 4, durationSec: 1.1, gridCol: 1, gridRow: 3 },
  { id: 'wf-forest-2', xPct: 37.8, yPct: 81.0, widthPct: 1.5, heightPct: 5.0, mistYPct: 86.0, rippleYPct: 87.3, streakCount: 3, durationSec: 1.25, gridCol: 2, gridRow: 3 },
  { id: 'wf-rome-1', xPct: 58.8, yPct: 54.2, widthPct: 2.0, heightPct: 6.2, mistYPct: 60.4, rippleYPct: 62.0, streakCount: 4, durationSec: 1.05, gridCol: 3, gridRow: 2 },
  { id: 'wf-rome-2', xPct: 82.4, yPct: 52.5, widthPct: 1.65, heightPct: 5.1, mistYPct: 57.6, rippleYPct: 59.0, streakCount: 3, durationSec: 1.2, gridCol: 4, gridRow: 2 },
  { id: 'wf-mtn-low', xPct: 67.8, yPct: 24.6, widthPct: 1.9, heightPct: 5.3, mistYPct: 29.9, rippleYPct: 31.3, streakCount: 4, durationSec: 1.0, gridCol: 4, gridRow: 0 },
  { id: 'wf-mtn-up', xPct: 71.3, yPct: 21.4, widthPct: 1.6, heightPct: 4.1, mistYPct: 25.5, rippleYPct: null, streakCount: 3, durationSec: 0.95, gridCol: 4, gridRow: 0 },
  { id: 'wf-cave-1', xPct: 42.3, yPct: 25.3, widthPct: 1.6, heightPct: 3.2, mistYPct: 28.5, rippleYPct: 29.9, streakCount: 3, durationSec: 1.3, gridCol: 2, gridRow: 1 },
];

export const MAP_FLAGS: MapFlagSpec[] = [
  {
    id: 'flag-rome',
    sprite: '/assets/map-flag-rome.png',
    xPct: 58.79,
    yPct: 35.49,
    widthPct: 1.02,
    aspectRatio: 17 / 11,
    durationSec: 0.74,
    delaySec: -0.2,
    gridCol: 3,
    gridRow: 1,
  },
];

export const CAVE_CRYSTAL_GLOW = {
  xPct: 35.6,
  yPct: 18.81,
  sizePct: 5.4,
  durationSec: 2.8,
  gridCol: 2,
  gridRow: 0,
  sparkles: [
    { id: 'crystal-sp-1', dxPct: -0.5, dyPct: -0.4, durationSec: 2.2, delaySec: -0.3 },
    { id: 'crystal-sp-2', dxPct: 0.45, dyPct: -0.8, durationSec: 2.6, delaySec: -1.4 },
    { id: 'crystal-sp-3', dxPct: 0.0, dyPct: -1.1, durationSec: 2.4, delaySec: -2.0 },
  ],
};

export const SNOW_TWINKLES: SnowTwinkleSpec[] = [
  { xPct: 72.25, yPct: 8.93, sizePct: 0.43, durationSec: 4.39, delaySec: -1.17, gridCol: 4, gridRow: 0 },
  { xPct: 71.29, yPct: 18.28, sizePct: 0.49, durationSec: 4.08, delaySec: -0.02, gridCol: 4, gridRow: 0 },
  { xPct: 71.77, yPct: 3.83, sizePct: 0.49, durationSec: 4.85, delaySec: -2.8, gridCol: 4, gridRow: 0 },
  { xPct: 81.58, yPct: 19.13, sizePct: 0.51, durationSec: 4.24, delaySec: -0.06, gridCol: 4, gridRow: 0 },
  { xPct: 73.44, yPct: 11.05, sizePct: 0.39, durationSec: 4.22, delaySec: -3.2, gridCol: 4, gridRow: 0 },
  { xPct: 77.51, yPct: 11.9, sizePct: 0.46, durationSec: 2.84, delaySec: -1.42, gridCol: 4, gridRow: 0 },
  { xPct: 76.08, yPct: 17.43, sizePct: 0.48, durationSec: 4.83, delaySec: -2.13, gridCol: 4, gridRow: 0 },
  { xPct: 73.44, yPct: 17.85, sizePct: 0.36, durationSec: 3.99, delaySec: -2.17, gridCol: 4, gridRow: 0 },
  { xPct: 68.66, yPct: 8.93, sizePct: 0.45, durationSec: 4.4, delaySec: -4.02, gridCol: 4, gridRow: 0 },
  { xPct: 72.97, yPct: 6.38, sizePct: 0.54, durationSec: 3.63, delaySec: -1.74, gridCol: 4, gridRow: 0 },
];

export const LAGOON_RIPPLES: WaterRippleSpec[] = [
  { xPct: 32.8, yPct: 47.4, sizePct: 2.6, durationSec: 5.4, delaySec: -1.2, gridCol: 1, gridRow: 1 },
  { xPct: 34.5, yPct: 48.2, sizePct: 2.9, durationSec: 6.2, delaySec: -3.8, gridCol: 2, gridRow: 1 },
  { xPct: 36.6, yPct: 47.6, sizePct: 2.5, durationSec: 5.8, delaySec: -2.4, gridCol: 2, gridRow: 1 },
  { xPct: 38.0, yPct: 48.5, sizePct: 2.7, durationSec: 6.5, delaySec: -5.1, gridCol: 2, gridRow: 1 },
];

export const FISH_JUMPS: FishJumpSpec[] = [
  { id: 'fish-west', xPct: 16.5, yPct: 42.5, widthPct: 1.4, cycleSec: 21, delaySec: -6.5, dir: 1, gridCol: 0, gridRow: 1 },
  { id: 'fish-south', xPct: 56.5, yPct: 86.0, widthPct: 1.4, cycleSec: 26, delaySec: -14.0, dir: -1, gridCol: 3, gridRow: 3 },
];

export interface IslandMistSpec extends GridTagged {
  id: string;
  stageNumber: number; // 1 to 5
  xPct: number;
  yPct: number;
  widthPct: number;
  opacity: number;
  swaySec: number;
  delaySec: number;
}

export const ISLAND_MIST_CLOUDS: IslandMistSpec[] = [
  // Stage 1: Forest (stages 1-10 around x: 15..35, y: 70..90)
  { id: 'mist-forest-1', stageNumber: 1, xPct: 18.5, yPct: 78.5, widthPct: 18.0, opacity: 0.75, swaySec: 24, delaySec: -3.2, gridCol: 0, gridRow: 3 },
  { id: 'mist-forest-2', stageNumber: 1, xPct: 26.0, yPct: 82.0, widthPct: 20.0, opacity: 0.7, swaySec: 28, delaySec: -11.5, gridCol: 1, gridRow: 3 },
  { id: 'mist-forest-3', stageNumber: 1, xPct: 22.0, yPct: 86.5, widthPct: 16.5, opacity: 0.65, swaySec: 22, delaySec: -7.0, gridCol: 1, gridRow: 3 },
  { id: 'mist-forest-4', stageNumber: 1, xPct: 31.5, yPct: 76.0, widthPct: 17.0, opacity: 0.72, swaySec: 26, delaySec: -18.4, gridCol: 1, gridRow: 3 },

  // Stage 2: Island (stages 11-20 around x: 25..45, y: 40..60)
  { id: 'mist-island-1', stageNumber: 2, xPct: 28.0, yPct: 44.0, widthPct: 19.0, opacity: 0.75, swaySec: 25, delaySec: -2.1, gridCol: 1, gridRow: 1 },
  { id: 'mist-island-2', stageNumber: 2, xPct: 35.5, yPct: 41.5, widthPct: 21.0, opacity: 0.7, swaySec: 29, delaySec: -14.2, gridCol: 2, gridRow: 1 },
  { id: 'mist-island-3', stageNumber: 2, xPct: 40.0, yPct: 46.5, widthPct: 18.5, opacity: 0.68, swaySec: 23, delaySec: -8.6, gridCol: 2, gridRow: 1 },
  { id: 'mist-island-4', stageNumber: 2, xPct: 33.0, yPct: 51.0, widthPct: 17.5, opacity: 0.72, swaySec: 27, delaySec: -5.5, gridCol: 1, gridRow: 2 },

  // Stage 3: Rome (stages 21-30 around x: 50..75, y: 35..65)
  { id: 'mist-rome-1', stageNumber: 3, xPct: 53.0, yPct: 42.0, widthPct: 20.0, opacity: 0.75, swaySec: 26, delaySec: -4.3, gridCol: 3, gridRow: 1 },
  { id: 'mist-rome-2', stageNumber: 3, xPct: 62.0, yPct: 45.5, widthPct: 22.0, opacity: 0.7, swaySec: 30, delaySec: -12.8, gridCol: 3, gridRow: 1 },
  { id: 'mist-rome-3', stageNumber: 3, xPct: 68.5, yPct: 40.0, widthPct: 19.0, opacity: 0.68, swaySec: 24, delaySec: -9.1, gridCol: 4, gridRow: 1 },
  { id: 'mist-rome-4', stageNumber: 3, xPct: 58.0, yPct: 50.0, widthPct: 18.0, opacity: 0.72, swaySec: 28, delaySec: -16.5, gridCol: 3, gridRow: 2 },

  // Stage 4: Mountain (stages 31-40 around x: 60..85, y: 15..35)
  { id: 'mist-mountain-1', stageNumber: 4, xPct: 65.0, yPct: 18.0, widthPct: 19.0, opacity: 0.75, swaySec: 25, delaySec: -1.5, gridCol: 3, gridRow: 0 },
  { id: 'mist-mountain-2', stageNumber: 4, xPct: 73.0, yPct: 15.5, widthPct: 21.0, opacity: 0.7, swaySec: 29, delaySec: -10.4, gridCol: 4, gridRow: 0 },
  { id: 'mist-mountain-3', stageNumber: 4, xPct: 78.5, yPct: 21.0, widthPct: 18.5, opacity: 0.68, swaySec: 22, delaySec: -6.8, gridCol: 4, gridRow: 0 },
  { id: 'mist-mountain-4', stageNumber: 4, xPct: 70.0, yPct: 25.0, widthPct: 17.5, opacity: 0.72, swaySec: 27, delaySec: -13.2, gridCol: 4, gridRow: 1 },

  // Stage 5: Cave (stages 41-50 around x: 25..45, y: 10..30)
  { id: 'mist-cave-1', stageNumber: 5, xPct: 28.0, yPct: 16.0, widthPct: 18.5, opacity: 0.75, swaySec: 24, delaySec: -3.8, gridCol: 1, gridRow: 0 },
  { id: 'mist-cave-2', stageNumber: 5, xPct: 36.0, yPct: 13.5, widthPct: 20.0, opacity: 0.7, swaySec: 28, delaySec: -15.1, gridCol: 2, gridRow: 0 },
  { id: 'mist-cave-3', stageNumber: 5, xPct: 41.5, yPct: 18.5, widthPct: 17.5, opacity: 0.68, swaySec: 23, delaySec: -7.5, gridCol: 2, gridRow: 0 },
  { id: 'mist-cave-4', stageNumber: 5, xPct: 32.5, yPct: 22.0, widthPct: 16.5, opacity: 0.72, swaySec: 26, delaySec: -11.0, gridCol: 1, gridRow: 0 },
];

