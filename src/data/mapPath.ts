/**
 * Single Static Source of Truth for World Map Coordinates (1672 x 941).
 * Generated from pixel-traced golden road centerline by scripts/traceRoad.py.
 * All level nodes, centerline points, place label anchors, and island focus points
 * are stored as percentages (0..100, 3 decimal places) of picture width and height.
 */

export const MAP_DATA_VERSION = 3;

export const NATIVE_MAP_WIDTH = 1672;
export const NATIVE_MAP_HEIGHT = 941;
export const MAP_ASPECT_RATIO = NATIVE_MAP_WIDTH / NATIVE_MAP_HEIGHT; // ~1.7768

export function pctToNativeX(xPct: number): number {
  return (xPct / 100) * NATIVE_MAP_WIDTH;
}

export function pctToNativeY(yPct: number): number {
  return (yPct / 100) * NATIVE_MAP_HEIGHT;
}

/**
 * DEFAULT_ZOOM depending on viewport stage width:
 * < 400px: 1.5
 * 400 - 767px: 1.35
 * 768 - 1199px: 1.2
 * >= 1200px: 1.0
 */
export const DEFAULT_ZOOM_BY_VIEWPORT = {
  narrowMobile: 1.5,
  standardMobile: 1.35,
  tablet: 1.2,
  desktop: 1.0,
} as const;

export function getDefaultZoomForWidth(width: number): number {
  if (width < 400) return DEFAULT_ZOOM_BY_VIEWPORT.narrowMobile;
  if (width < 768) return DEFAULT_ZOOM_BY_VIEWPORT.standardMobile;
  if (width < 1200) return DEFAULT_ZOOM_BY_VIEWPORT.tablet;
  return DEFAULT_ZOOM_BY_VIEWPORT.desktop;
}

export interface IslandFocusPoint {
  stageNumber: number;
  name: string;
  x: number;
  y: number;
}

/**
 * Focus point per island (% of map width & height)
 */
export const ISLAND_FOCUS_POINTS: Record<number, IslandFocusPoint> = {
  1: { stageNumber: 1, name: 'Forest', x: 28.0, y: 68.0 },
  2: { stageNumber: 2, name: 'Island', x: 39.0, y: 48.0 },
  3: { stageNumber: 3, name: 'Rome', x: 66.0, y: 44.0 },
  4: { stageNumber: 4, name: 'Mountain', x: 71.0, y: 18.0 },
  5: { stageNumber: 5, name: 'Cave', x: 38.0, y: 21.0 },
};

export interface RegionBannerPosition {
  stageNumber: number;
  x: number;
  y: number;
}

/**
 * Place label pill positions (% of map width & height), >= 4% from nearest node
 */
export const REGION_BANNER_POSITIONS: Record<number, RegionBannerPosition> = {
  1: { stageNumber: 1, x: 13.5, y: 83.5 },
  2: { stageNumber: 2, x: 14.5, y: 39.5 },
  3: { stageNumber: 3, x: 53.5, y: 64.5 },
  4: { stageNumber: 4, x: 82.0, y: 12.0 },
  5: { stageNumber: 5, x: 22.0, y: 15.0 },
};

export interface RoadCenterlinePoint {
  x: number;
  y: number;
}

/**
 * Ordered, smoothed centerline points of the golden road in percent (0..100, 3 decimals).
 */
export const ROAD_CENTERLINE_POINTS: RoadCenterlinePoint[] = [
  { x: 43.541, y: 85.016 },
  { x: 42.134, y: 83.492 },
  { x: 40.669, y: 82.153 },
  { x: 39.04, y: 81.629 },
  { x: 37.474, y: 80.752 },
  { x: 36.045, y: 79.262 },
  { x: 34.5, y: 78.202 },
  { x: 32.891, y: 77.516 },
  { x: 31.272, y: 76.888 },
  { x: 29.656, y: 76.249 },
  { x: 28.026, y: 75.758 },
  { x: 26.416, y: 75.064 },
  { x: 24.827, y: 74.439 },
  { x: 23.182, y: 74.107 },
  { x: 21.573, y: 73.405 },
  { x: 20.086, y: 72.256 },
  { x: 19.038, y: 70.007 },
  { x: 18.409, y: 67.341 },
  { x: 18.432, y: 64.417 },
  { x: 18.941, y: 61.62 },
  { x: 19.735, y: 59.043 },
  { x: 20.777, y: 56.765 },
  { x: 22.195, y: 55.584 },
  { x: 23.688, y: 54.318 },
  { x: 25.286, y: 53.8 },
  { x: 26.914, y: 53.348 },
  { x: 27.962, y: 52.761 },
  { x: 29.075, y: 52.444 },
  { x: 30.14, y: 51.792 },
  { x: 31.12, y: 52.669 },
  { x: 32.223, y: 52.986 },
  { x: 33.347, y: 53.193 },
  { x: 34.471, y: 53.161 },
  { x: 35.591, y: 53.25 },
  { x: 36.684, y: 53.668 },
  { x: 37.723, y: 53.022 },
  { x: 38.728, y: 52.7 },
  { x: 39.502, y: 51.698 },
  { x: 40.549, y: 51.076 },
  { x: 41.526, y: 51.886 },
  { x: 42.591, y: 51.745 },
  { x: 42.838, y: 49.859 },
  { x: 43.594, y: 48.605 },
  { x: 44.688, y: 48.118 },
  { x: 45.724, y: 47.541 },
  { x: 46.831, y: 47.173 },
  { x: 47.96, y: 47.172 },
  { x: 49.088, y: 47.241 },
  { x: 50.191, y: 47.641 },
  { x: 51.283, y: 48.151 },
  { x: 52.273, y: 48.884 },
  { x: 53.945, y: 49.859 },
  { x: 55.499, y: 51.347 },
  { x: 57.093, y: 52.677 },
  { x: 58.787, y: 53.566 },
  { x: 60.492, y: 54.268 },
  { x: 62.249, y: 54.578 },
  { x: 64.008, y: 54.852 },
  { x: 65.774, y: 54.888 },
  { x: 67.537, y: 54.727 },
  { x: 69.292, y: 54.378 },
  { x: 71.036, y: 53.889 },
  { x: 72.772, y: 53.307 },
  { x: 74.477, y: 52.556 },
  { x: 75.996, y: 51.242 },
  { x: 77.652, y: 50.392 },
  { x: 78.635, y: 47.877 },
  { x: 78.721, y: 44.77 },
  { x: 78.656, y: 41.91 },
  { x: 76.977, y: 41.319 },
  { x: 75.451, y: 40.093 },
  { x: 75.432, y: 37.63 },
  { x: 77.018, y: 36.285 },
  { x: 78.579, y: 34.867 },
  { x: 79.209, y: 32.09 },
  { x: 78.828, y: 29.118 },
  { x: 77.386, y: 28.612 },
  { x: 75.923, y: 27.76 },
  { x: 74.485, y: 26.777 },
  { x: 73.946, y: 24.357 },
  { x: 74.181, y: 21.643 },
  { x: 74.22, y: 18.902 },
  { x: 73.968, y: 16.195 },
  { x: 73.146, y: 14.014 },
  { x: 71.658, y: 14.655 },
  { x: 70.143, y: 15.12 },
  { x: 68.611, y: 14.98 },
  { x: 67.845, y: 14.665 },
  { x: 69.32, y: 15.462 },
  { x: 70.627, y: 16.923 },
  { x: 71.887, y: 18.362 },
  { x: 70.868, y: 19.706 },
  { x: 69.442, y: 20.664 },
  { x: 67.929, y: 21.011 },
  { x: 66.413, y: 21.381 },
  { x: 64.88, y: 21.156 },
  { x: 63.349, y: 20.773 },
  { x: 61.814, y: 20.455 },
  { x: 60.288, y: 20.032 },
  { x: 58.749, y: 19.897 },
  { x: 57.297, y: 19.235 },
  { x: 56.482, y: 20.229 },
  { x: 55.461, y: 20.413 },
  { x: 54.455, y: 20.831 },
  { x: 53.468, y: 21.372 },
  { x: 52.462, y: 21.739 },
  { x: 51.477, y: 22.264 },
  { x: 50.461, y: 22.578 },
  { x: 49.434, y: 22.668 },
  { x: 48.41, y: 22.698 },
  { x: 47.383, y: 22.506 },
  { x: 46.352, y: 22.564 },
  { x: 45.322, y: 22.624 },
  { x: 44.301, y: 22.899 },
  { x: 43.281, y: 23.165 },
  { x: 42.281, y: 23.601 },
  { x: 41.257, y: 23.803 },
  { x: 40.226, y: 23.704 },
  { x: 39.202, y: 23.464 },
  { x: 38.189, y: 23.122 },
  { x: 37.24, y: 23.266 },
  { x: 36.252, y: 23.542 },
  { x: 35.27, y: 22.977 },
  { x: 34.359, y: 22.117 },
  { x: 33.536, y: 21.008 },
  { x: 32.775, y: 19.766 },
];

/**
 * Hidden-under-trees level IDs where pixel sampling sees canopy/trees rather than road surface.
 */
export const HIDDEN_ROAD_NODE_IDS: ReadonlySet<string> = new Set(['1-6', '1-7', '1-8', '4-3']);

/**
 * Traced SVG continuous golden road paths (1672x941 viewBox) for debug & trail overlay.
 */
export const TRACED_ROAD_PATHS: string[] = [
  // Section 1
  'M 728.0 800.0 L 704.5 785.7 L 680.0 773.1 L 652.7 768.1 L 626.6 759.9 L 602.7 745.9 L 576.8 735.9 L 549.9 729.4 L 522.9 723.5 L 495.8 717.5 L 468.6 712.9 L 441.7 706.4 L 415.1 700.5 L 387.6 697.3 L 360.7 690.7 L 335.8 679.9 L 318.3 658.8 L 307.8 633.7 L 308.2 606.2 L 316.7 579.8 L 330.0 555.6 L 347.4 534.2 L 371.1 523.0 L 396.1 511.1 L 422.8 506.3 L 450.0 502.0',
  // Section 2
  'M 450.0 502.0 L 467.5 496.5 L 486.1 493.5 L 503.9 487.4 L 520.3 495.6 L 538.8 498.6 L 557.6 500.5 L 576.4 500.2 L 595.1 501.1 L 613.4 505.0 L 630.7 498.9 L 647.5 495.9 L 660.5 486.5 L 678.0 480.6 L 694.3 488.2 L 712.1 486.9 L 716.3 469.2 L 728.9 457.4 L 747.2 452.8 L 764.5 447.4 L 783.0 443.9 L 801.9 443.9 L 820.7 444.5 L 839.2 448.3 L 857.4 453.1 L 874.0 460.0',
  // Section 3
  'M 874.0 460.0 L 902.0 469.2 L 927.9 483.2 L 954.6 495.7 L 982.9 504.1 L 1011.4 510.7 L 1040.8 513.6 L 1070.2 516.2 L 1099.7 516.5 L 1129.2 515.0 L 1158.6 511.7 L 1187.7 507.1 L 1216.7 501.6 L 1245.3 494.6 L 1270.7 482.2 L 1298.3 474.2 L 1314.8 450.5 L 1316.2 421.3 L 1315.1 394.4 L 1287.0 388.8 L 1261.5 377.3 L 1261.2 354.1 L 1287.7 341.4 L 1313.8 328.1 L 1324.4 302.0 L 1318.0 274.0',
  // Section 4
  'M 1318.0 274.0 L 1293.9 269.2 L 1269.4 261.2 L 1245.4 252.0 L 1236.4 229.2 L 1240.3 203.7 L 1241.0 177.9 L 1236.7 152.4 L 1223.0 131.9 L 1198.1 137.9 L 1172.8 142.3 L 1147.2 141.0 L 1134.4 138.0 L 1159.0 145.5 L 1180.9 159.2 L 1201.9 172.8 L 1184.9 185.4 L 1161.1 194.4 L 1135.8 197.7 L 1110.4 201.2 L 1084.8 199.1 L 1059.2 195.5 L 1033.5 192.5 L 1008.0 188.5 L 982.3 187.2 L 958.0 181.0',
  // Section 5
  'M 958.0 181.0 L 944.4 190.4 L 927.3 192.1 L 910.5 196.0 L 894.0 201.1 L 877.2 204.6 L 860.7 209.5 L 843.7 212.5 L 826.5 213.3 L 809.4 213.6 L 792.2 211.8 L 775.0 212.3 L 757.8 212.9 L 740.7 215.5 L 723.7 218.0 L 706.9 222.1 L 689.8 224.0 L 672.6 223.1 L 655.5 220.8 L 638.5 217.6 L 622.7 218.9 L 606.1 221.5 L 589.7 216.2 L 574.5 208.1 L 560.7 197.7 L 548.0 186.0',
];

export interface LevelCoordinate {
  stageNumber: number;
  levelNumber: number;
  id: string;
  x: number;
  y: number;
}

/**
 * 50 Level Nodes placed evenly by arc-length along the continuous golden road in journey order:
 * Forest (1-1..1-10), Island (2-1..2-10), Rome (3-1..3-10), Mountain (4-1..4-10), Cave (5-1..5-10).
 * Values are plain numbers in percent of picture width and height (3 decimal places).
 */
export const CALIBRATED_LEVEL_COORDINATES: LevelCoordinate[] = [
  { stageNumber: 1, levelNumber: 1, id: '1-1', x: 42.134, y: 83.492 },
  { stageNumber: 1, levelNumber: 2, id: '1-2', x: 38.139, y: 81.302 },
  { stageNumber: 1, levelNumber: 3, id: '1-3', x: 34.325, y: 78.1 },
  { stageNumber: 1, levelNumber: 4, id: '1-4', x: 30.197, y: 76.44 },
  { stageNumber: 1, levelNumber: 5, id: '1-5', x: 26.067, y: 74.858 },
  { stageNumber: 1, levelNumber: 6, id: '1-6', x: 21.932, y: 73.554 },
  { stageNumber: 1, levelNumber: 7, id: '1-7', x: 18.726, y: 69.218 },
  { stageNumber: 1, levelNumber: 8, id: '1-8', x: 18.871, y: 61.923 },
  { stageNumber: 1, levelNumber: 9, id: '1-9', x: 21.311, y: 56.031 },
  { stageNumber: 1, levelNumber: 10, id: '1-10', x: 25.286, y: 53.8 },
  { stageNumber: 2, levelNumber: 1, id: '2-1', x: 28.244, y: 52.746 },
  { stageNumber: 2, levelNumber: 2, id: '2-2', x: 30.908, y: 52.339 },
  { stageNumber: 2, levelNumber: 3, id: '2-3', x: 33.629, y: 53.218 },
  { stageNumber: 2, levelNumber: 4, id: '2-4', x: 36.411, y: 53.556 },
  { stageNumber: 2, levelNumber: 5, id: '2-5', x: 38.998, y: 52.816 },
  { stageNumber: 2, levelNumber: 6, id: '2-6', x: 41.291, y: 51.607 },
  { stageNumber: 2, levelNumber: 7, id: '2-7', x: 42.902, y: 49.373 },
  { stageNumber: 2, levelNumber: 8, id: '2-8', x: 45.467, y: 47.748 },
  { stageNumber: 2, levelNumber: 9, id: '2-9', x: 48.241, y: 47.219 },
  { stageNumber: 2, levelNumber: 10, id: '2-10', x: 51.014, y: 48.001 },
  { stageNumber: 3, levelNumber: 1, id: '3-1', x: 53.945, y: 49.859 },
  { stageNumber: 3, levelNumber: 2, id: '3-2', x: 58.038, y: 53.147 },
  { stageNumber: 3, levelNumber: 3, id: '3-3', x: 62.444, y: 54.624 },
  { stageNumber: 3, levelNumber: 4, id: '3-4', x: 66.95, y: 54.805 },
  { stageNumber: 3, levelNumber: 5, id: '3-5', x: 71.421, y: 53.749 },
  { stageNumber: 3, levelNumber: 6, id: '3-6', x: 75.604, y: 51.257 },
  { stageNumber: 3, levelNumber: 7, id: '3-7', x: 78.724, y: 46.846 },
  { stageNumber: 3, levelNumber: 8, id: '3-8', x: 77.171, y: 41.267 },
  { stageNumber: 3, levelNumber: 9, id: '3-9', x: 76.104, y: 36.917 },
  { stageNumber: 3, levelNumber: 10, id: '3-10', x: 79.209, y: 32.09 },
  { stageNumber: 4, levelNumber: 1, id: '4-1', x: 75.183, y: 27.363 },
  { stageNumber: 4, levelNumber: 2, id: '4-2', x: 74.112, y: 22.397 },
  { stageNumber: 4, levelNumber: 3, id: '4-3', x: 73.99, y: 16.342 },
  { stageNumber: 4, levelNumber: 4, id: '4-4', x: 71.41, y: 14.782 },
  { stageNumber: 4, levelNumber: 5, id: '4-5', x: 68.025, y: 14.75 },
  { stageNumber: 4, levelNumber: 6, id: '4-6', x: 70.139, y: 16.298 },
  { stageNumber: 4, levelNumber: 7, id: '4-7', x: 71.058, y: 19.396 },
  { stageNumber: 4, levelNumber: 8, id: '4-8', x: 67.844, y: 20.988 },
  { stageNumber: 4, levelNumber: 9, id: '4-9', x: 64.454, y: 21.065 },
  { stageNumber: 4, levelNumber: 10, id: '4-10', x: 61.053, y: 20.224 },
  { stageNumber: 5, levelNumber: 1, id: '5-1', x: 56.096, y: 20.219 },
  { stageNumber: 5, levelNumber: 2, id: '5-2', x: 53.563, y: 21.315 },
  { stageNumber: 5, levelNumber: 3, id: '5-3', x: 51.045, y: 22.448 },
  { stageNumber: 5, levelNumber: 4, id: '5-4', x: 48.453, y: 22.704 },
  { stageNumber: 5, levelNumber: 5, id: '5-5', x: 45.853, y: 22.604 },
  { stageNumber: 5, levelNumber: 6, id: '5-6', x: 43.267, y: 23.166 },
  { stageNumber: 5, levelNumber: 7, id: '5-7', x: 40.698, y: 23.773 },
  { stageNumber: 5, levelNumber: 8, id: '5-8', x: 38.12, y: 23.086 },
  { stageNumber: 5, levelNumber: 9, id: '5-9', x: 35.658, y: 23.244 },
  { stageNumber: 5, levelNumber: 10, id: '5-10', x: 33.438, y: 20.858 },
];

export const MAP_LEVEL_NODE_BY_ID: Readonly<Record<string, LevelCoordinate>> = Object.fromEntries(
  CALIBRATED_LEVEL_COORDINATES.map((coord) => [coord.id, coord])
);

export function getLevelNodeCoordPct(levelId: string): LevelCoordinate | null {
  return MAP_LEVEL_NODE_BY_ID[levelId] ?? null;
}
