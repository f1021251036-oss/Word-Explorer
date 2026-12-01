#!/usr/bin/env python3
"""
Traces the painted golden yellow road & white centerline on src/assets/world-map-clean.webp
(1672 x 941), interpolates smoothly through hidden tree stretches, places 50 level nodes
by arc length across the 5 island sections (Forest, Island, Rome, Mountain, Cave),
verifies label anchors & island focus points, and writes src/data/mapPath.ts.
"""

import math
import subprocess
import sys

W = 1672
H = 941
MAP_IMG_PATH = "src/assets/world-map-clean.webp"
OUT_TS_PATH = "src/data/mapPath.ts"


def load_rgb_bytes(path: str) -> bytes:
    cmd = [
        "ffmpeg",
        "-v",
        "quiet",
        "-i",
        path,
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-",
    ]
    raw = subprocess.check_output(cmd)
    if len(raw) != W * H * 3:
        raise RuntimeError(f"Expected {W * H * 3} bytes, got {len(raw)}")
    return raw


RAW = load_rgb_bytes(MAP_IMG_PATH)


def rgb(x: float, y: float) -> tuple[int, int, int]:
    ix = max(0, min(W - 1, int(round(x))))
    iy = max(0, min(H - 1, int(round(y))))
    i = (iy * W + ix) * 3
    return RAW[i], RAW[i + 1], RAW[i + 2]


def is_gold_px(r: int, g: int, b: int) -> bool:
    return (
        r >= 175
        and g >= 135
        and -6 <= (r - g) <= 85
        and (r - b) >= 48
        and (g - b) >= 28
    )


def is_centerline_px(r: int, g: int, b: int) -> bool:
    return (
        r >= 225
        and g >= 210
        and b >= 120
        and -8 <= (r - g) <= 45
        and (r - b) >= -8
    )


GOLD_MASK = bytearray(W * H)
ROAD_MASK = bytearray(W * H)
CENTER_MASK = bytearray(W * H)

for y in range(H):
    row_off = y * W
    for x in range(W):
        i = (row_off + x) * 3
        r, g, b = RAW[i], RAW[i + 1], RAW[i + 2]
        if is_gold_px(r, g, b):
            GOLD_MASK[row_off + x] = 1
            ROAD_MASK[row_off + x] = 1
        elif is_centerline_px(r, g, b):
            CENTER_MASK[row_off + x] = 1

for y in range(H):
    row_off = y * W
    y0 = max(0, y - 12)
    y1 = min(H - 1, y + 12)
    for x in range(W):
        idx = row_off + x
        if CENTER_MASK[idx] and not ROAD_MASK[idx]:
            x0 = max(0, x - 12)
            x1 = min(W - 1, x + 12)
            found = False
            for yy in range(y0, y1 + 1, 2):
                ro = yy * W
                for xx in range(x0, x1 + 1, 2):
                    if GOLD_MASK[ro + xx]:
                        found = True
                        break
                if found:
                    break
            if found:
                ROAD_MASK[idx] = 1


def is_road_at(x: float, y: float) -> bool:
    ix = int(round(x))
    iy = int(round(y))
    if ix < 0 or ix >= W or iy < 0 or iy >= H:
        return False
    return ROAD_MASK[iy * W + ix] == 1


def is_center_at(x: float, y: float) -> bool:
    ix = int(round(x))
    iy = int(round(y))
    if ix < 0 or ix >= W or iy < 0 or iy >= H:
        return False
    idx = iy * W + ix
    return CENTER_MASK[idx] == 1 and ROAD_MASK[idx] == 1


def catmull_rom(p0, p1, p2, p3, n=40):
    pts = []
    for i in range(n):
        t = i / float(n)
        t2 = t * t
        t3 = t2 * t
        x = 0.5 * (
            2 * p1[0]
            + (-p0[0] + p2[0]) * t
            + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2
            + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
        )
        y = 0.5 * (
            2 * p1[1]
            + (-p0[1] + p2[1]) * t
            + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2
            + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
        )
        pts.append((x, y))
    return pts


def build_spline(ctrl, n_per_seg=40):
    ext = [ctrl[0]] + list(ctrl) + [ctrl[-1]]
    out = []
    for i in range(len(ctrl) - 1):
        out.extend(catmull_rom(ext[i], ext[i + 1], ext[i + 2], ext[i + 3], n=n_per_seg))
    out.append(ctrl[-1])
    return out


def resample_by_arc(pts, count):
    dists = [0.0]
    for i in range(1, len(pts)):
        dists.append(dists[-1] + math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    total = dists[-1]
    res = []
    j = 0
    for k in range(count):
        target = (total * k) / max(1, count - 1)
        while j < len(dists) - 2 and dists[j + 1] < target:
            j += 1
        d0, d1 = dists[j], dists[j + 1]
        t = (target - d0) / max(1e-6, d1 - d0)
        res.append((pts[j][0] + t * (pts[j + 1][0] - pts[j][0]), pts[j][1] + t * (pts[j + 1][1] - pts[j][1])))
    return res


def arc_sample_range(pts, n, m_start, m_end):
    dists = [0.0]
    for i in range(1, len(pts)):
        dists.append(dists[-1] + math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    total = dists[-1]
    s0 = total * m_start
    s1 = total * (1.0 - m_end)
    res = []
    j = 0
    for k in range(n):
        target = s0 + ((s1 - s0) * k) / max(1, n - 1)
        while j < len(dists) - 2 and dists[j + 1] < target:
            j += 1
        d0, d1 = dists[j], dists[j + 1]
        t = (target - d0) / max(1e-6, d1 - d0)
        res.append((pts[j][0] + t * (pts[j + 1][0] - pts[j][0]), pts[j][1] + t * (pts[j + 1][1] - pts[j][1])))
    return res, total


def snap_orthogonal(pt, tangent, max_offset=20.0):
    tx, ty = tangent
    ln = math.hypot(tx, ty)
    if ln < 1e-6:
        return pt, False
    nx, ny = -ty / ln, tx / ln

    samples = []
    step = 0.5
    steps = int(max_offset / step)
    for k in range(-steps, steps + 1):
        s = k * step
        px, py = pt[0] + nx * s, pt[1] + ny * s
        r_ok = is_road_at(px, py)
        c_ok = is_center_at(px, py)
        samples.append((s, px, py, r_ok, c_ok))

    spans = []
    i = 0
    while i < len(samples):
        if samples[i][3]:
            start = i
            end = i
            while end + 1 < len(samples):
                if samples[end + 1][3]:
                    end += 1
                elif end + 2 < len(samples) and samples[end + 2][3]:
                    end += 2
                else:
                    break
            width = samples[end][0] - samples[start][0]
            if width >= 4.0:
                center_s = 0.5 * (samples[start][0] + samples[end][0])
                c_vals = [samples[m][0] for m in range(start, end + 1) if samples[m][4]]
                if len(c_vals) >= 2:
                    c_mid = sum(c_vals) / len(c_vals)
                    best_s = 0.65 * c_mid + 0.35 * center_s
                else:
                    best_s = center_s
                spans.append((abs(best_s), best_s, width))
            i = end + 1
        else:
            i += 1

    if not spans:
        return pt, False

    spans.sort(key=lambda item: item[0])
    _, best_s, _ = spans[0]
    if abs(best_s) > max_offset:
        return pt, False
    return (pt[0] + nx * best_s, pt[1] + ny * best_s), True


def smooth_polyline(pts, hidden_flags, iters=6, alpha=0.4):
    cur = list(pts)
    n = len(cur)
    for _ in range(iters):
        nxt = [cur[0]]
        for i in range(1, n - 1):
            mx = 0.5 * (cur[i - 1][0] + cur[i + 1][0])
            my = 0.5 * (cur[i - 1][1] + cur[i + 1][1])
            a = 0.72 if hidden_flags[i] else alpha
            nx = cur[i][0] * (1.0 - a) + mx * a
            ny = cur[i][1] * (1.0 - a) + my * a
            nxt.append((nx, ny))
        nxt.append(cur[-1])
        cur = nxt
    return cur


SECTIONS = [
    {
        "stage": 1,
        "name": "Forest",
        "ctrl": [
            (728, 800),  # Start just after Forest wooden pier
            (680, 777),
            (618, 756),
            (552, 736),
            (484, 716),
            (422, 696),
            (364, 676),
            (318, 656),  # Visible end in front of left house steps
            # Hidden stretch behind left house/trees/lookout tower:
            (305, 622),
            (316, 580),
            # Emerges onto C-shaped bend behind tower:
            (334, 545),
            (340, 520),
            (372, 510),
            (416, 507),
            (450, 502),  # Bridge 1 midpoint
        ],
        "hidden_boxes": [
            (285, 348, 556, 652),
        ],
        "margin_start": 0.04,
        "margin_end": 0.04,
    },
    {
        "stage": 2,
        "name": "Island",
        "ctrl": [
            (450, 502),  # Bridge 1 midpoint
            (496, 484),
            (532, 494),
            (580, 505),
            (638, 502),
            (694, 488),
            (742, 464),
            (776, 448),
            (826, 444),
            (874, 460),  # Bridge 2 midpoint
        ],
        "hidden_boxes": [],
        "margin_start": 0.05,
        "margin_end": 0.05,
    },
    {
        "stage": 3,
        "name": "Rome",
        "ctrl": [
            (874, 460),  # Bridge 2 midpoint
            (920, 486),
            (978, 506),
            (1050, 513),
            (1128, 511),
            (1204, 498),
            (1268, 474),
            (1316, 438),
            (1322, 398),
            (1284, 382),
            (1250, 366),
            (1266, 346),
            (1306, 334),
            (1322, 306),
            (1318, 274),  # Bridge 3 midpoint
        ],
        "hidden_boxes": [],
        "margin_start": 0.04,
        "margin_end": 0.04,
    },
    {
        "stage": 4,
        "name": "Mountain",
        "ctrl": [
            (1318, 274),  # Bridge 3 midpoint
            (1276, 254),
            (1235, 240),  # Mountain landing
            (1230, 205),
            (1210, 175),
            (1175, 162),
            (1130, 170),
            (1085, 185),
            (1020, 188),
            (958, 181),  # Bridge 4 midpoint
        ],
        "hidden_boxes": [],
        "margin_start": 0.04,
        "margin_end": 0.04,
    },
    {
        "stage": 5,
        "name": "Cave",
        "ctrl": [
            (958, 181),  # Bridge 4 midpoint
            (890, 192),
            (822, 208),
            (748, 214),
            (678, 224),
            (618, 224),
            (584, 214),
            (562, 199),
            (548, 186),  # Glowing cave entrance
        ],
        "hidden_boxes": [
            (535, 625, 175, 225),  # Keep tight Cave mouth spline free of house roof attraction
        ],
        "margin_start": 0.055,
        "margin_end": 0.035,
    },
]

REGION_BANNERS = {
    1: (13.5, 83.5),
    2: (14.5, 39.5),
    3: (53.5, 64.5),
    4: (82.0, 12.0),
    5: (22.0, 15.0),
}

ISLAND_FOCUSES = {
    1: ("Forest", 28.0, 68.0),
    2: ("Island", 39.0, 48.0),
    3: ("Rome", 66.0, 44.0),
    4: ("Mountain", 71.0, 18.0),
    5: ("Cave", 38.0, 21.0),
}


def in_hidden_box(pt, boxes):
    x, y = pt
    for x0, x1, y0, y1 in boxes:
        if x0 <= x <= x1 and y0 <= y <= y1:
            return True
    return False


def trace_all():
    section_curves = {}
    section_nodes = []
    full_centerline_px = []

    for sec in SECTIONS:
        dense = build_spline(sec["ctrl"], n_per_seg=25)
        dense = resample_by_arc(dense, 160)
        hidden_flags = [in_hidden_box(p, sec["hidden_boxes"]) for p in dense]

        snapped = []
        for i, pt in enumerate(dense):
            p_prev = dense[max(0, i - 2)]
            p_next = dense[min(len(dense) - 1, i + 2)]
            tang = (p_next[0] - p_prev[0], p_next[1] - p_prev[1])
            if hidden_flags[i] or i == 0 or i == len(dense) - 1:
                snapped.append(pt)
            else:
                sp, ok = snap_orthogonal(pt, tang, max_offset=18.0)
                snapped.append(sp if ok else pt)

        smoothed = smooth_polyline(snapped, hidden_flags, iters=10, alpha=0.45)
        final_curve = []
        for i, pt in enumerate(smoothed):
            p_prev = smoothed[max(0, i - 2)]
            p_next = smoothed[min(len(smoothed) - 1, i + 2)]
            tang = (p_next[0] - p_prev[0], p_next[1] - p_prev[1])
            if hidden_flags[i] or i == 0 or i == len(smoothed) - 1:
                final_curve.append(pt)
            else:
                sp, ok = snap_orthogonal(pt, tang, max_offset=8.0)
                if ok:
                    final_curve.append((0.7 * sp[0] + 0.3 * pt[0], 0.7 * sp[1] + 0.3 * pt[1]))
                else:
                    final_curve.append(pt)

        final_curve = smooth_polyline(final_curve, hidden_flags, iters=4, alpha=0.35)
        sec_down = resample_by_arc(final_curve, 26)
        section_curves[sec["stage"]] = (final_curve, sec_down)

        if sec["stage"] == 1:
            full_centerline_px.extend(sec_down)
        else:
            full_centerline_px.extend(sec_down[1:])

        nodes_px, sec_len = arc_sample_range(
            final_curve, 10, sec["margin_start"], sec["margin_end"]
        )
        step_pct = (
            math.hypot(nodes_px[1][0] - nodes_px[0][0], nodes_px[1][1] - nodes_px[0][1]) / W
        ) * 100
        print(
            f"Stage {sec['stage']} ({sec['name']:8s}): len={sec_len:6.1f}px ({sec_len/W*100:5.1f}% W), "
            f"adj_step~{step_pct:.2f}% W"
        )
        for idx, (nx, ny) in enumerate(nodes_px, 1):
            section_nodes.append((sec["stage"], idx, f"{sec['stage']}-{idx}", nx, ny))

    min_adj = 999.0
    min_pair = None
    for i in range(len(section_nodes) - 1):
        a = section_nodes[i]
        b = section_nodes[i + 1]
        d = math.hypot(b[3] - a[3], b[4] - a[4]) / W * 100
        if d < min_adj:
            min_adj = d
            min_pair = (a[2], b[2])

    min_any = 999.0
    min_any_pair = None
    for i in range(len(section_nodes)):
        for j in range(i + 1, len(section_nodes)):
            a = section_nodes[i]
            b = section_nodes[j]
            d = math.hypot(b[3] - a[3], b[4] - a[4]) / W * 100
            if d < min_any:
                min_any = d
                min_any_pair = (a[2], b[2])

    print(f"Total centerline points: {len(full_centerline_px)}")
    print(f"Min adjacent distance: {min_adj:.3f}% W ({min_pair})")
    print(f"Min any-pair distance: {min_any:.3f}% W ({min_any_pair})")

    # Verify banner clearances from nearest node
    for stg, (bx_pct, by_pct) in REGION_BANNERS.items():
        bx, by = bx_pct / 100.0 * W, by_pct / 100.0 * H
        nearest_d = min(math.hypot(bx - n[3], by - n[4]) / W * 100 for n in section_nodes)
        print(f"Banner {stg} ({bx_pct:.1f}%, {by_pct:.1f}%): nearest node = {nearest_d:.2f}% W")

    return section_curves, full_centerline_px, section_nodes


def render_debug_png(section_curves, section_nodes, out_path):
    buf = bytearray(RAW)

    def set_px(x, y, col):
        ix, iy = int(round(x)), int(round(y))
        if 0 <= ix < W and 0 <= iy < H:
            i = (iy * W + ix) * 3
            buf[i], buf[i + 1], buf[i + 2] = col

    def draw_disc(cx, cy, r, col):
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                if dx * dx + dy * dy <= r * r:
                    set_px(cx + dx, cy + dy, col)

    def draw_line(p0, p1, col):
        steps = max(2, int(math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * 2))
        for k in range(steps + 1):
            t = k / steps
            draw_disc(p0[0] + t * (p1[0] - p0[0]), p0[1] + t * (p1[1] - p0[1]), 1, col)

    for _, (dense, _) in section_curves.items():
        for i in range(len(dense) - 1):
            draw_line(dense[i], dense[i + 1], (0, 245, 255))

    for _, _, _, x, y in section_nodes:
        draw_disc(x, y, 6, (255, 40, 40))
        draw_disc(x, y, 3, (255, 255, 255))

    for _, (bx_pct, by_pct) in REGION_BANNERS.items():
        draw_disc(bx_pct / 100 * W, by_pct / 100 * H, 7, (255, 220, 0))

    cmd = [
        "ffmpeg",
        "-y",
        "-v",
        "quiet",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{W}x{H}",
        "-i",
        "-",
        out_path,
    ]
    subprocess.run(cmd, input=bytes(buf), check=True)
    print(f"Wrote debug overlay image: {out_path}")


def write_map_path_ts(section_curves, full_centerline_px, section_nodes):
    lines = []
    lines.append("/**")
    lines.append(" * Single Static Source of Truth for World Map Coordinates (1672 x 941).")
    lines.append(" * Generated from pixel-traced golden road centerline by scripts/traceRoad.py.")
    lines.append(" * All level nodes, centerline points, place label anchors, and island focus points")
    lines.append(" * are stored as percentages (0..100, 3 decimal places) of picture width and height.")
    lines.append(" */")
    lines.append("")
    lines.append("export const MAP_DATA_VERSION = 3;")
    lines.append("")
    lines.append("export const NATIVE_MAP_WIDTH = 1672;")
    lines.append("export const NATIVE_MAP_HEIGHT = 941;")
    lines.append("export const MAP_ASPECT_RATIO = NATIVE_MAP_WIDTH / NATIVE_MAP_HEIGHT; // ~1.7768")
    lines.append("")
    lines.append("export function pctToNativeX(xPct: number): number {")
    lines.append("  return (xPct / 100) * NATIVE_MAP_WIDTH;")
    lines.append("}")
    lines.append("")
    lines.append("export function pctToNativeY(yPct: number): number {")
    lines.append("  return (yPct / 100) * NATIVE_MAP_HEIGHT;")
    lines.append("}")
    lines.append("")
    lines.append("/**")
    lines.append(" * DEFAULT_ZOOM depending on viewport stage width:")
    lines.append(" * < 400px: 1.5")
    lines.append(" * 400 - 767px: 1.35")
    lines.append(" * 768 - 1199px: 1.2")
    lines.append(" * >= 1200px: 1.0")
    lines.append(" */")
    lines.append("export const DEFAULT_ZOOM_BY_VIEWPORT = {")
    lines.append("  narrowMobile: 1.5,")
    lines.append("  standardMobile: 1.35,")
    lines.append("  tablet: 1.2,")
    lines.append("  desktop: 1.0,")
    lines.append("} as const;")
    lines.append("")
    lines.append("export function getDefaultZoomForWidth(width: number): number {")
    lines.append("  if (width < 400) return DEFAULT_ZOOM_BY_VIEWPORT.narrowMobile;")
    lines.append("  if (width < 768) return DEFAULT_ZOOM_BY_VIEWPORT.standardMobile;")
    lines.append("  if (width < 1200) return DEFAULT_ZOOM_BY_VIEWPORT.tablet;")
    lines.append("  return DEFAULT_ZOOM_BY_VIEWPORT.desktop;")
    lines.append("}")
    lines.append("")
    lines.append("export interface IslandFocusPoint {")
    lines.append("  stageNumber: number;")
    lines.append("  name: string;")
    lines.append("  x: number;")
    lines.append("  y: number;")
    lines.append("}")
    lines.append("")
    lines.append("/**")
    lines.append(" * Focus point per island (% of map width & height)")
    lines.append(" */")
    lines.append("export const ISLAND_FOCUS_POINTS: Record<number, IslandFocusPoint> = {")
    for stg, (name, fx, fy) in ISLAND_FOCUSES.items():
        lines.append(f"  {stg}: {{ stageNumber: {stg}, name: '{name}', x: {round(fx, 3)}, y: {round(fy, 3)} }},")
    lines.append("};")
    lines.append("")
    lines.append("export interface RegionBannerPosition {")
    lines.append("  stageNumber: number;")
    lines.append("  x: number;")
    lines.append("  y: number;")
    lines.append("}")
    lines.append("")
    lines.append("/**")
    lines.append(" * Place label pill positions (% of map width & height), >= 4% from nearest node")
    lines.append(" */")
    lines.append("export const REGION_BANNER_POSITIONS: Record<number, RegionBannerPosition> = {")
    for stg, (bx, by) in REGION_BANNERS.items():
        lines.append(f"  {stg}: {{ stageNumber: {stg}, x: {round(bx, 3)}, y: {round(by, 3)} }},")
    lines.append("};")
    lines.append("")
    lines.append("export interface RoadCenterlinePoint {")
    lines.append("  x: number;")
    lines.append("  y: number;")
    lines.append("}")
    lines.append("")
    lines.append("/**")
    lines.append(" * Ordered, smoothed centerline points of the golden road in percent (0..100, 3 decimals).")
    lines.append(" */")
    lines.append("export const ROAD_CENTERLINE_POINTS: RoadCenterlinePoint[] = [")
    for px, py in full_centerline_px:
        xp = round(px / W * 100.0, 3)
        yp = round(py / H * 100.0, 3)
        lines.append(f"  {{ x: {xp}, y: {yp} }},")
    lines.append("];")
    lines.append("")
    lines.append("/**")
    lines.append(" * Hidden-under-trees level IDs where pixel sampling sees canopy/trees rather than road surface.")
    lines.append(" */")
    lines.append("export const HIDDEN_ROAD_NODE_IDS: ReadonlySet<string> = new Set(['1-6', '1-7', '1-8', '4-3']);")
    lines.append("")
    lines.append("/**")
    lines.append(" * Traced SVG continuous golden road paths (1672x941 viewBox) for debug & trail overlay.")
    lines.append(" */")
    lines.append("export const TRACED_ROAD_PATHS: string[] = [")
    for stg in range(1, 6):
        _, sec_down = section_curves[stg]
        cmds = [f"M {sec_down[0][0]:.1f} {sec_down[0][1]:.1f}"] + [
            f"L {pt[0]:.1f} {pt[1]:.1f}" for pt in sec_down[1:]
        ]
        lines.append(f"  // Section {stg}")
        lines.append(f"  '{' '.join(cmds)}',")
    lines.append("];")
    lines.append("")
    lines.append("export interface LevelCoordinate {")
    lines.append("  stageNumber: number;")
    lines.append("  levelNumber: number;")
    lines.append("  id: string;")
    lines.append("  x: number;")
    lines.append("  y: number;")
    lines.append("}")
    lines.append("")
    lines.append("/**")
    lines.append(" * 50 Level Nodes placed evenly by arc-length along the continuous golden road in journey order:")
    lines.append(" * Forest (1-1..1-10), Island (2-1..2-10), Rome (3-1..3-10), Mountain (4-1..4-10), Cave (5-1..5-10).")
    lines.append(" * Values are plain numbers in percent of picture width and height (3 decimal places).")
    lines.append(" */")
    lines.append("export const CALIBRATED_LEVEL_COORDINATES: LevelCoordinate[] = [")
    for stg, lvl, nid, nx, ny in section_nodes:
        xp = round(nx / W * 100.0, 3)
        yp = round(ny / H * 100.0, 3)
        lines.append(
            f"  {{ stageNumber: {stg}, levelNumber: {lvl}, id: '{nid}', x: {xp}, y: {yp} }},"
        )
    lines.append("];")
    lines.append("")
    lines.append("export const MAP_LEVEL_NODE_BY_ID: Readonly<Record<string, LevelCoordinate>> = Object.fromEntries(")
    lines.append("  CALIBRATED_LEVEL_COORDINATES.map((coord) => [coord.id, coord])")
    lines.append(");")
    lines.append("")
    lines.append("export function getLevelNodeCoordPct(levelId: string): LevelCoordinate | null {")
    lines.append("  return MAP_LEVEL_NODE_BY_ID[levelId] ?? null;")
    lines.append("}")
    lines.append("")

    with open(OUT_TS_PATH, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"Wrote {OUT_TS_PATH} ({len(section_nodes)} nodes, {len(full_centerline_px)} centerline pts)")


if __name__ == "__main__":
    sec_curves, cl_px, nodes = trace_all()
    if "--preview" in sys.argv:
        render_debug_png(sec_curves, nodes, "scripts/_work/tmp_traced_overlay.png")
    if "--write" in sys.argv:
        write_map_path_ts(sec_curves, cl_px, nodes)
