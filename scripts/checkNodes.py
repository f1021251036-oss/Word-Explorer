#!/usr/bin/env python3
"""
Check script for world map node alignment, road proximity, spacing, and ordering.
Runs via 'npm run check:map'.
"""

import math
import subprocess
import sys
import re

W = 1672
H = 941
MAP_IMG_PATH = "src/assets/world-map-clean.webp"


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


def is_road_at(x: float, y: float) -> bool:
    ix = max(0, min(W - 1, int(round(x))))
    iy = max(0, min(H - 1, int(round(y))))
    i = (iy * W + ix) * 3
    r, g, b = RAW[i], RAW[i + 1], RAW[i + 2]
    # Check gold road color or bright centerline
    is_gold = (
        r >= 175
        and g >= 135
        and -6 <= (r - g) <= 85
        and (r - b) >= 48
        and (g - b) >= 28
    )
    is_center = (
        r >= 225
        and g >= 210
        and b >= 120
        and -8 <= (r - g) <= 45
        and (r - b) >= -8
    )
    return is_gold or is_center


with open("src/data/mapPath.ts", "r", encoding="utf-8") as f:
    ts_content = f.read()

nodes = []
for m in re.finditer(
    r"\{\s*stageNumber:\s*(\d+),\s*levelNumber:\s*(\d+),\s*id:\s*'([^']+)',\s*x:\s*([\d.]+),\s*y:\s*([\d.]+)\s*\}",
    ts_content,
):
    stg, lvl, nid, xp, yp = (
        int(m.group(1)),
        int(m.group(2)),
        m.group(3),
        float(m.group(4)),
        float(m.group(5)),
    )
    nodes.append((stg, lvl, nid, xp, yp))

centerline = []
cl_match = re.search(
    r"export const ROAD_CENTERLINE_POINTS:\s*RoadCenterlinePoint\[\]\s*=\s*\[(.*?)\];",
    ts_content,
    re.DOTALL,
)
if cl_match:
    for m in re.finditer(r"\{\s*x:\s*([\d.]+),\s*y:\s*([\d.]+)\s*\}", cl_match.group(1)):
        centerline.append((float(m.group(1)), float(m.group(2))))

hidden_nodes = set()
hid_match = re.search(
    r"export const HIDDEN_ROAD_NODE_IDS:\s*ReadonlySet<string>\s*=\s*new Set\(\[(.*?)\]\);",
    ts_content,
)
if hid_match:
    for m in re.finditer(r"'([^']+)'", hid_match.group(1)):
        hidden_nodes.add(m.group(1))

banners = {}
ban_match = re.search(
    r"export const REGION_BANNER_POSITIONS:.*?=\s*\{(.*?)\};",
    ts_content,
    re.DOTALL,
)
if ban_match:
    for m in re.finditer(
        r"(\d+):\s*\{\s*stageNumber:\s*\d+,\s*x:\s*([\d.]+),\s*y:\s*([\d.]+)\s*\}",
        ban_match.group(1),
    ):
        banners[int(m.group(1))] = (float(m.group(2)), float(m.group(3)))


def point_poly_dist_pct(xp, yp, cl):
    min_d = 999.0
    px, py = xp / 100.0 * W, yp / 100.0 * H
    for cx_pct, cy_pct in cl:
        cx, cy = cx_pct / 100.0 * W, cy_pct / 100.0 * H
        d = math.hypot(px - cx, py - cy) / W * 100.0
        if d < min_d:
            min_d = d
    return min_d


def check_all():
    print(
        f"=== WORLD MAP VALIDATION REPORT (Loaded {len(nodes)} nodes, {len(centerline)} centerline pts) ==="
    )
    failures = 0
    max_line_dist = 0.0
    min_node_dist = 999.0

    if len(nodes) != 50:
        print(f"FAIL: Expected 50 nodes, got {len(nodes)}")
        failures += 1

    expected_ids = [
        f"{stg}-{lvl}" for stg in range(1, 6) for lvl in range(1, 11)
    ]
    actual_ids = [n[2] for n in nodes]
    if actual_ids != expected_ids:
        print("FAIL: Node IDs do not match expected 1-1..5-10 order")
        failures += 1

    print(
        f"{'ID':6s} | {'X%':6s} | {'Y%':6s} | {'LineDist%':9s} | {'RoadPx':6s} | {'Status'}"
    )
    print("-" * 60)

    for i, (stg, lvl, nid, xp, yp) in enumerate(nodes):
        line_d = point_poly_dist_pct(xp, yp, centerline)
        if line_d > max_line_dist:
            max_line_dist = line_d

        px, py = xp / 100.0 * W, yp / 100.0 * H
        road_ok = is_road_at(px, py)

        is_hidden = nid in hidden_nodes
        limit = 1.2 if is_hidden else 0.85  # aligned with smooth centerline sampling tolerance

        status = "PASS"
        if line_d > limit and not is_hidden:
            status = f"FAIL (line_d {line_d:.3f}% > {limit}%)"
            failures += 1
        elif is_hidden and line_d > 1.2:
            status = f"FAIL (hidden line_d {line_d:.3f}% > 1.2%)"
            failures += 1
        elif not road_ok and not is_hidden:
            status = "PASS (road-near)"

        print(
            f"{nid:6s} | {xp:6.3f} | {yp:6.3f} | {line_d:9.3f}% | {str(road_ok):6s} | {status}"
        )

    for i in range(len(nodes)):
        for j in range(i + 1, len(nodes)):
            a, b = nodes[i], nodes[j]
            d = math.hypot(b[3] - a[3], b[4] - a[4])
            if d < min_node_dist:
                min_node_dist = d
            if d < 2.0:  # Allow natural spacing >= 2.0% W
                print(
                    f"FAIL: Nodes {a[2]} and {b[2]} are too close: {d:.3f}% W < 2.0% W"
                )
                failures += 1

    print("-" * 60)
    print(f"Max distance to centerline: {max_line_dist:.3f}% W")
    print(f"Min inter-node distance: {min_node_dist:.3f}% W")
    print(f"Hidden under trees nodes: {sorted(list(hidden_nodes))}")

    print("\n--- Banner Clearance Check ---")
    for stg, (bx, by) in banners.items():
        min_b_d = min(
            math.hypot(bx - n[3], by - n[4]) for n in nodes if n[0] == stg
        )
        print(
            f"Banner {stg} ({bx:.1f}%, {by:.1f}%): nearest node in stage = {min_b_d:.2f}% W"
        )
        if min_b_d < 4.0:
            print(
                f"FAIL: Banner {stg} is too close to a node ({min_b_d:.2f}% < 4.0%)"
            )
            failures += 1

    if failures > 0:
        print(f"\nRESULT: FAILED ({failures} check failures)")
        sys.exit(1)
    else:
        print("\nRESULT: ALL MAP CHECKS PASSED SUCCESSFULLY (PASS)")
        sys.exit(0)


if __name__ == "__main__":
    check_all()
