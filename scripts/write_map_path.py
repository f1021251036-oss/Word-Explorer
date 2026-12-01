import subprocess, math

cmd = ['ffmpeg', '-v', 'quiet', '-i', 'public/assets/world-map.png', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
raw = p.stdout.read()
p.wait()

W = 1672
H = 941

def get_rgb(x, y):
    ix = int(round(x))
    iy = int(round(y))
    if ix < 0 or ix >= W or iy < 0 or iy >= H:
        return (0, 0, 0)
    idx = (iy * W + ix) * 3
    return (raw[idx], raw[idx+1], raw[idx+2])

def road_score(x, y):
    r, g, b = get_rgb(x, y)
    return (r + g) - 1.8 * b

s1 = [
    (785, 814), (710, 788), (635, 770), (566, 760), (476, 733),
    (400, 730), (325, 705), (250, 696), (224, 650), (206, 570),
    (222, 546), (290, 542), (375, 555), (440, 540)
]

s2 = [
    (465, 530), (515, 510), (565, 485), (615, 475), (670, 475),
    (725, 475), (771, 450), (825, 460), (875, 480)
]

s3 = [
    (895, 490), (955, 515), (1025, 530), (1100, 538), (1170, 530),
    (1230, 488), (1280, 428), (1300, 365), (1282, 315), (1250, 275),
    (1270, 265), (1310, 252)
]

s4 = [
    (1324, 246), (1335, 195), (1290, 155), (1222, 125),
    (1155, 142), (1094, 172), (1035, 188), (980, 185)
]

s5 = [
    (965, 185), (905, 202), (840, 215), (775, 220), (710, 222),
    (655, 232), (605, 232), (568, 222), (535, 212), (519, 208)
]

def catmull_rom_spline(P0, P1, P2, P3, n_points=50):
    pts = []
    for i in range(n_points):
        t = i / float(n_points)
        t2 = t * t
        t3 = t2 * t
        x = 0.5 * ((2 * P1[0]) + (-P0[0] + P2[0]) * t + (2 * P0[0] - 5 * P1[0] + 4 * P2[0] - P3[0]) * t2 + (-P0[0] + 3 * P1[0] - 3 * P2[0] + P3[0]) * t3)
        y = 0.5 * ((2 * P1[1]) + (-P0[1] + P2[1]) * t + (2 * P0[1] - 5 * P1[1] + 4 * P2[1] - P3[1]) * t2 + (-P0[1] + 3 * P1[1] - 3 * P2[1] + P3[1]) * t3)
        pts.append((x, y))
    return pts

def build_curve(ctrl, density=50):
    extended = [ctrl[0]] + ctrl + [ctrl[-1]]
    curve = []
    for i in range(len(ctrl) - 1):
        curve.extend(catmull_rom_spline(extended[i], extended[i+1], extended[i+2], extended[i+3], n_points=density))
    curve.append(ctrl[-1])
    return curve

def sample_levels(curve, n=10, m_start=0.02, m_end=0.02):
    dists = [0.0]
    for i in range(1, len(curve)):
        dists.append(dists[-1] + math.hypot(curve[i][0] - curve[i-1][0], curve[i][1] - curve[i-1][1]))
    total = dists[-1]
    s_d = total * m_start
    e_d = total * (1.0 - m_end)
    step = (e_d - s_d) / (n - 1)
    
    samples = []
    c_idx = 0
    for s in range(n):
        target = s_d + s * step
        while c_idx < len(dists) - 1 and dists[c_idx + 1] < target:
            c_idx += 1
        d0 = dists[c_idx]
        d1 = dists[c_idx + 1] if c_idx + 1 < len(dists) else d0 + 1e-6
        t = (target - d0) / max(d1 - d0, 1e-6)
        p0 = curve[c_idx]
        p1 = curve[c_idx + 1] if c_idx + 1 < len(curve) else p0
        samples.append((p0[0] + t * (p1[0] - p0[0]), p0[1] + t * (p1[1] - p0[1])))
    return samples

sections = [s1, s2, s3, s4, s5]
all_levels = []
svg_paths = []

for sec_idx, ctrl in enumerate(sections, 1):
    crv = build_curve(ctrl, density=40)
    # Simplify for SVG path (sample every 2 points)
    svg_pts = crv[::2] + [crv[-1]]
    p_str = f"M {svg_pts[0][0]:.1f} {svg_pts[0][1]:.1f}"
    for pt in svg_pts[1:]:
        p_str += f" L {pt[0]:.1f} {pt[1]:.1f}"
    svg_paths.append(p_str)

    samps = sample_levels(crv, n=10, m_start=0.025, m_end=0.025)
    for l_idx, (x, y) in enumerate(samps, 1):
        best_s = -999
        best_x, best_y = x, y
        for dx in range(-4, 5):
            for dy in range(-4, 5):
                s = road_score(x + dx, y + dy)
                if s > best_s:
                    best_s = s
                    best_x = x + dx
                    best_y = y + dy
        all_levels.append((sec_idx, l_idx, round(best_x, 1), round(best_y, 1), best_s))

# Generate src/data/mapPath.ts
ts_code = '''/**
 * Calibrated Waypoints, Traced Golden Road Path, and Focus Points
 * for Golden Road Across Tropical Islands (1672 x 941).
 *
 * Generated automatically from arc-length path sampling.
 */

export const NATIVE_MAP_WIDTH = 1672;
export const NATIVE_MAP_HEIGHT = 941;
export const MAP_ASPECT_RATIO = NATIVE_MAP_WIDTH / NATIVE_MAP_HEIGHT; // ~1.7768

/**
 * Job 3: DEFAULT_ZOOM depending on viewport width:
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
  xPct: number;
  yPct: number;
  pixelX: number;
  pixelY: number;
}

/**
 * Focus point per island (Job 1.11, Job 3.4)
 */
export const ISLAND_FOCUS_POINTS: Record<number, IslandFocusPoint> = {
  1: {
    stageNumber: 1,
    name: 'Forest',
    xPct: 26.0,
    yPct: 72.0,
    pixelX: Math.round((26.0 / 100) * NATIVE_MAP_WIDTH),
    pixelY: Math.round((72.0 / 100) * NATIVE_MAP_HEIGHT),
  },
  2: {
    stageNumber: 2,
    name: 'Island',
    xPct: 36.0,
    yPct: 49.0,
    pixelX: Math.round((36.0 / 100) * NATIVE_MAP_WIDTH),
    pixelY: Math.round((49.0 / 100) * NATIVE_MAP_HEIGHT),
  },
  3: {
    stageNumber: 3,
    name: 'Rome',
    xPct: 66.0,
    yPct: 46.0,
    pixelX: Math.round((66.0 / 100) * NATIVE_MAP_WIDTH),
    pixelY: Math.round((46.0 / 100) * NATIVE_MAP_HEIGHT),
  },
  4: {
    stageNumber: 4,
    name: 'Mountain',
    xPct: 72.0,
    yPct: 18.0,
    pixelX: Math.round((72.0 / 100) * NATIVE_MAP_WIDTH),
    pixelY: Math.round((18.0 / 100) * NATIVE_MAP_HEIGHT),
  },
  5: {
    stageNumber: 5,
    name: 'Cave',
    xPct: 36.0,
    yPct: 20.0,
    pixelX: Math.round((36.0 / 100) * NATIVE_MAP_WIDTH),
    pixelY: Math.round((20.0 / 100) * NATIVE_MAP_HEIGHT),
  },
};

export interface RegionBannerPosition {
  stageNumber: number;
  bannerXPct: number;
  bannerYPct: number;
  bannerPixelX: number;
  bannerPixelY: number;
}

/**
 * Place label pill positions on empty water/land clear of road, nodes & landmarks
 */
export const REGION_BANNER_POSITIONS: Record<number, RegionBannerPosition> = {
  1: {
    stageNumber: 1,
    bannerXPct: 14.5,
    bannerYPct: 79.5,
    bannerPixelX: Math.round((14.5 / 100) * NATIVE_MAP_WIDTH),
    bannerPixelY: Math.round((79.5 / 100) * NATIVE_MAP_HEIGHT),
  },
  2: {
    stageNumber: 2,
    bannerXPct: 21.0,
    bannerYPct: 44.0,
    bannerPixelX: Math.round((21.0 / 100) * NATIVE_MAP_WIDTH),
    bannerPixelY: Math.round((44.0 / 100) * NATIVE_MAP_HEIGHT),
  },
  3: {
    stageNumber: 3,
    bannerXPct: 54.0,
    bannerYPct: 61.0,
    bannerPixelX: Math.round((54.0 / 100) * NATIVE_MAP_WIDTH),
    bannerPixelY: Math.round((61.0 / 100) * NATIVE_MAP_HEIGHT),
  },
  4: {
    stageNumber: 4,
    bannerXPct: 82.0,
    bannerYPct: 12.0,
    bannerPixelX: Math.round((82.0 / 100) * NATIVE_MAP_WIDTH),
    bannerPixelY: Math.round((12.0 / 100) * NATIVE_MAP_HEIGHT),
  },
  5: {
    stageNumber: 5,
    bannerXPct: 22.0,
    bannerYPct: 15.0,
    bannerPixelX: Math.round((22.0 / 100) * NATIVE_MAP_WIDTH),
    bannerPixelY: Math.round((15.0 / 100) * NATIVE_MAP_HEIGHT),
  },
};

/**
 * Traced SVG continuous golden road paths for locked/unlocked trail overlay & dev debug
 */
export const TRACED_ROAD_PATHS: string[] = [
'''

for idx, p in enumerate(svg_paths, 1):
    ts_code += f"  // Section {idx}\n  '{p}',\n"

ts_code += '''];

export interface LevelCoordinate {
  stageNumber: number;
  levelNumber: number;
  id: string;
  pixelX: number;
  pixelY: number;
  xPct: number;
  yPct: number;
}

/**
 * 50 Calibrated Level Nodes placed evenly by arc-length along the continuous golden road.
 */
export const CALIBRATED_LEVEL_COORDINATES: LevelCoordinate[] = [
'''

for stage, lvl, x, y, score in all_levels:
    x_pct = round((x / W) * 100, 2)
    y_pct = round((y / H) * 100, 2)
    ts_code += f"  {{ stageNumber: {stage}, levelNumber: {lvl}, id: '{stage}-{lvl}', pixelX: {x}, pixelY: {y}, xPct: {x_pct}, yPct: {y_pct} }},\n"

ts_code += '''];

/**
 * Returns [pixelX, pixelY] tuple for all 50 levels for backward compatibility
 */
export function getCalibratedLevelCoordinatesPx(): Array<[number, number]> {
  return CALIBRATED_LEVEL_COORDINATES.map((c) => [c.pixelX, c.pixelY]);
}
'''

with open('src/data/mapPath.ts', 'w') as f:
    f.write(ts_code)

print("Successfully wrote src/data/mapPath.ts")
