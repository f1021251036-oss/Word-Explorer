#!/usr/bin/env python3
"""
Build script for Step 1 (and future Step 2) map effects assets & coordinates.
Reads public/assets/world-map.png (never modified), extracts ship sprites,
produces clean derived world-map-clean.webp, generates working water mask in
scripts/_work/, and samples Poisson-disk sea effect coordinates.
"""

from __future__ import annotations

import json
import math
import os
import random
import re
import struct
import subprocess
import zlib
from collections import deque
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC_MAP = ROOT / "public" / "assets" / "world-map.png"
CLEAN_MAP_WEBP = ROOT / "public" / "assets" / "world-map-clean.webp"
WORK_DIR = ROOT / "scripts" / "_work"
MAP_PATH_TS = ROOT / "src" / "data" / "mapPath.ts"

W = 1672
H = 941

# Single removal list used to generate world-map-clean.webp.
# Step 2 adds the 7 painted gulls and the Colosseum temple flag to this list.
REMOVALS = [
    {
        "id": "ship-west",
        "kind": "ship",
        # Tight sprite cut box (excludes nearby island edge at x>=200)
        "sprite_bbox": (88, 408, 192, 514),
        "sprite_out": str(ROOT / "public" / "assets" / "map-ship-west.png"),
        # Removal oval covers ship + mast tip + bowsprit + full sail reflection + concentric ripples
        "erase_bbox": (56, 386, 202, 584),
        # Pure sea patches verified free of gulls/land
        "patch_src": (40, 340, 130, 410),
        "patch_src_alt": (10, 520, 100, 590),
    },
    {
        "id": "ship-east",
        "kind": "ship",
        "sprite_bbox": (1276, 660, 1384, 765),
        "sprite_out": str(ROOT / "public" / "assets" / "map-ship-east.png"),
        # Removal oval covers ship + mast tip + full sail reflection + concentric ripples
        "erase_bbox": (1236, 634, 1418, 832),
        # Pure sea patches verified free of gulls/land
        "patch_src": (1150, 640, 1260, 720),
        "patch_src_alt": (1390, 660, 1500, 740),
    },
    # Step 2: All 7 painted gulls (+ their dark water shadows)
    {
        "id": "gull-1",
        "kind": "gull",
        "erase_bbox": (288, 166, 358, 214),
        "patch_src": (205, 165, 275, 205),
        "patch_src_alt": (360, 134, 418, 178),
    },
    {
        "id": "gull-2",
        "kind": "gull",
        "erase_bbox": (56, 252, 148, 310),
        "patch_src": (14, 240, 60, 296),
        "patch_src_alt": (20, 316, 76, 368),
    },
    {
        "id": "gull-3",
        "kind": "gull",
        "erase_bbox": (114, 314, 188, 366),
        "patch_src": (48, 316, 110, 372),
        "patch_src_alt": (192, 326, 252, 382),
    },
    {
        "id": "gull-4",
        "kind": "gull",
        "erase_bbox": (834, 144, 914, 181),
        "patch_src": (760, 122, 830, 172),
        "patch_src_alt": (902, 122, 948, 158),
    },
    {
        "id": "gull-5",
        "kind": "gull",
        "erase_bbox": (1534, 394, 1620, 446),
        "patch_src": (1460, 390, 1530, 448),
        "patch_src_alt": (1460, 450, 1540, 502),
    },
    {
        "id": "gull-6",
        "kind": "gull",
        "erase_bbox": (1058, 638, 1160, 702),
        "patch_src": (1162, 636, 1234, 702),
        "patch_src_alt": (986, 655, 1056, 720),
    },
    {
        "id": "gull-7",
        "kind": "gull",
        "erase_bbox": (1200, 822, 1278, 874),
        "patch_src": (1126, 820, 1196, 875),
        "patch_src_alt": (1280, 828, 1348, 885),
    },
    # Step 2: Colosseum temple yellow flag cloth (pole stays painted on roof)
    {
        "id": "flag-rome",
        "kind": "flag",
        "sprite_bbox": (983, 332, 1000, 343),
        "sprite_out": str(ROOT / "public" / "assets" / "map-flag-rome.png"),
        "erase_bbox": (984, 329, 1004, 344),
        "patch_src": (995, 298, 1052, 328),
        "patch_src_alt": (935, 288, 982, 326),
    },
]

# Open-water sailing lanes in percentage of map width/height.
# Verified >= 6% width (~100.3 px) clear of land, bridges, nodes and labels.
SHIP_LANES = [
    {
        "id": "ship-west",
        "sprite": "/assets/map-ship-west.png",
        "startXPct": 2.4,
        "startYPct": 50.8,
        "endXPct": 6.4,
        "endYPct": 47.6,
        "widthPct": 5.6,
        "tripSeconds": 56.0,
        "bobSeconds": 3.4,
        "delaySeconds": -14.0,
        "startsFlipped": False,
    },
    {
        "id": "ship-east",
        "sprite": "/assets/map-ship-east.png",
        "startXPct": 70.6,
        "startYPct": 78.8,
        "endXPct": 82.0,
        "endYPct": 76.2,
        "widthPct": 5.8,
        "tripSeconds": 62.0,
        "bobSeconds": 3.8,
        "delaySeconds": -31.0,
        "startsFlipped": True,
    },
]


def decode_png_rgb(path: Path) -> bytearray:
    cmd = [
        "ffmpeg",
        "-v",
        "quiet",
        "-i",
        str(path),
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-",
    ]
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, check=True)
    expected = W * H * 3
    if len(proc.stdout) != expected:
        raise RuntimeError(f"Expected {expected} bytes from {path}, got {len(proc.stdout)}")
    return bytearray(proc.stdout)


def write_png_rgba(path: Path, width: int, height: int, rgba_bytes: bytes) -> None:
    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack("!I", len(data)) + tag + data + struct.pack("!I", crc)

    raw_rows = bytearray()
    stride = width * 4
    for y in range(height):
        raw_rows.append(0)
        raw_rows.extend(rgba_bytes[y * stride : (y + 1) * stride])

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw_rows), 9)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png)


def write_png_gray(path: Path, width: int, height: int, gray_bytes: bytes) -> None:
    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack("!I", len(data)) + tag + data + struct.pack("!I", crc)

    raw_rows = bytearray()
    for y in range(height):
        raw_rows.append(0)
        raw_rows.extend(gray_bytes[y * width : (y + 1) * width])

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 0, 0, 0, 0)
    idat = zlib.compress(bytes(raw_rows), 9)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png)


def encode_webp_rgb(rgb_bytes: bytes, out_path: Path, quality: int = 90) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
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
        "-c:v",
        "libwebp",
        "-quality",
        str(quality),
        "-compression_level",
        "6",
        str(out_path),
    ]
    subprocess.run(cmd, input=bytes(rgb_bytes), check=True)


def is_sea_pixel(r: int, g: int, b: int) -> bool:
    # Sea blue pixels: vivid blue dominates red and green
    return b >= 110 and (b - r) >= 42 and (b - g) >= 10 and r < 115


def is_foliage_or_land(r: int, g: int, b: int) -> bool:
    # Protect green palms/foliage and warm earth/rock from sea patch overfill
    return (g > b + 10 and g > 70) or (r > b + 15 and r > 80)


def extract_ship_sprite(rgb: bytearray, bbox: tuple[int, int, int, int], out_path: Path) -> tuple[int, int, int]:
    x0, y0, x1, y1 = bbox
    bw = x1 - x0
    bh = y1 - y0

    # Flood-fill sea background from all four borders of the sprite box
    sea_bg = [[False] * bw for _ in range(bh)]
    q: deque[tuple[int, int]] = deque()

    def sea_score(gx: int, gy: int) -> float:
        i = (gy * W + gx) * 3
        r, g, b = rgb[i], rgb[i + 1], rgb[i + 2]
        # Match vivid sea blues and light waterline ripples outside the hull
        if b >= 120 and (b - r) >= 38 and (b - g) >= 8 and r < 135:
            return 1.0
        return 0.0

    for x in range(bw):
        for y in (0, bh - 1):
            if sea_score(x0 + x, y0 + y) > 0.5 and not sea_bg[y][x]:
                sea_bg[y][x] = True
                q.append((x, y))
    for y in range(bh):
        for x in (0, bw - 1):
            if sea_score(x0 + x, y0 + y) > 0.5 and not sea_bg[y][x]:
                sea_bg[y][x] = True
                q.append((x, y))

    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < bw and 0 <= ny < bh and not sea_bg[ny][nx]:
                if sea_score(x0 + nx, y0 + ny) > 0.5:
                    sea_bg[ny][nx] = True
                    q.append((nx, ny))

    # Build alpha channel: 0 for sea_bg
    alpha = [[255] * bw for _ in range(bh)]
    for y in range(bh):
        for x in range(bw):
            if sea_bg[y][x]:
                alpha[y][x] = 0
                continue
            # Strip enclosed vivid sea gaps in rigging/between sails (preserve dark hull/deck)
            if y < int(bh * 0.72):
                i = ((y0 + y) * W + (x0 + x)) * 3
                r, g, b = rgb[i], rgb[i + 1], rgb[i + 2]
                in_sail_gap = 0.50 * bw <= x <= 0.72 * bw and 0.34 * bh <= y <= 0.68 * bh
                if b >= 145 and (b - r) >= 65 and (b - g) >= 18 and r < 85:
                    alpha[y][x] = 0
                elif in_sail_gap and b >= 130 and (b - r) >= 38 and (b - g) >= 10 and r < 145:
                    alpha[y][x] = 0

    # Keep only main connected ship body (drop detached water foam specks)
    visited = [[False] * bw for _ in range(bh)]
    components: list[list[tuple[int, int]]] = []
    for y in range(bh):
        for x in range(bw):
            if alpha[y][x] > 0 and not visited[y][x]:
                comp = []
                cq = deque([(x, y)])
                visited[y][x] = True
                while cq:
                    px, py = cq.popleft()
                    comp.append((px, py))
                    for dx in (-1, 0, 1):
                        for dy in (-1, 0, 1):
                            if dx == 0 and dy == 0:
                                continue
                            nx, ny = px + dx, py + dy
                            if 0 <= nx < bw and 0 <= ny < bh and not visited[ny][nx] and alpha[ny][nx] > 0:
                                visited[ny][nx] = True
                                cq.append((nx, ny))
                components.append(comp)

    components.sort(key=len, reverse=True)
    for idx, comp in enumerate(components):
        if idx > 0 and len(comp) < 40:
            for px, py in comp:
                alpha[py][px] = 0

    # Soften 1px blue-tinted fringe pixels on perimeter
    for y in range(1, bh - 1):
        for x in range(1, bw - 1):
            if alpha[y][x] == 0:
                continue
            touches_bg = any(
                alpha[y + dy][x + dx] == 0
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1))
            )
            if touches_bg:
                i = ((y0 + y) * W + (x0 + x)) * 3
                r, g, b = rgb[i], rgb[i + 1], rgb[i + 2]
                if b > r + 22 and b > g + 8:
                    alpha[y][x] = 90

    # Trim tight bounding box
    min_x, min_y, max_x, max_y = bw, bh, -1, -1
    for y in range(bh):
        for x in range(bw):
            if alpha[y][x] > 0:
                min_x = min(min_x, x)
                min_y = min(min_y, y)
                max_x = max(max_x, x)
                max_y = max(max_y, y)

    pad = 2
    tx0 = max(0, min_x - pad)
    ty0 = max(0, min_y - pad)
    tx1 = min(bw, max_x + 1 + pad)
    ty1 = min(bh, max_y + 1 + pad)
    tw = tx1 - tx0
    th = ty1 - ty0

    rgba = bytearray(tw * th * 4)
    for y in range(th):
        for x in range(tw):
            sx = x0 + tx0 + x
            sy = y0 + ty0 + y
            si = (sy * W + sx) * 3
            di = (y * tw + x) * 4
            a = alpha[ty0 + y][tx0 + x]
            r, g, b = rgb[si], rgb[si + 1], rgb[si + 2]
            if a > 0 and a < 255:
                b = min(b, max(r, g) + 10)
            rgba[di] = r
            rgba[di + 1] = g
            rgba[di + 2] = b
            rgba[di + 3] = a

    write_png_rgba(out_path, tw, th, bytes(rgba))
    return tw, th, out_path.stat().st_size


def extract_flag_sprite(rgb: bytearray, bbox: tuple[int, int, int, int], out_path: Path) -> tuple[int, int, int]:
    x0, y0, x1, y1 = bbox
    bw = x1 - x0
    bh = y1 - y0
    rgba = bytearray(bw * bh * 4)
    for y in range(bh):
        for x in range(bw):
            i = ((y0 + y) * W + (x0 + x)) * 3
            r, g, b = rgb[i], rgb[i + 1], rgb[i + 2]
            di = (y * bw + x) * 4
            # Keep warm yellow/gold/dark-outline pennant cloth, strip blue sea & fringe
            if b > r + 6 or b >= 120:
                rgba[di] = 0
                rgba[di + 1] = 0
                rgba[di + 2] = 0
                rgba[di + 3] = 0
            else:
                rgba[di] = r
                rgba[di + 1] = g
                rgba[di + 2] = b
                rgba[di + 3] = 255
    write_png_rgba(out_path, bw, bh, bytes(rgba))
    return bw, bh, out_path.stat().st_size


def erase_region_with_sea(
    clean_rgb: bytearray,
    orig_rgb: bytearray,
    erase_bbox: tuple[int, int, int, int],
    patch_src: tuple[int, int, int, int],
    patch_src_alt: tuple[int, int, int, int],
    protect_land: bool = True,
) -> None:
    ex0, ey0, ex1, ey1 = erase_bbox
    sx0, sy0, sx1, sy1 = patch_src
    ax0, ay0, ax1, ay1 = patch_src_alt
    ew = ex1 - ex0
    eh = ey1 - ey0
    sw = sx1 - sx0
    sh = sy1 - sy0
    aw = ax1 - ax0
    ah = ay1 - ay0

    cx = ew / 2.0
    cy = eh / 2.0
    rx = ew / 2.0
    ry = eh / 2.0

    def sample_wrapped(x0: int, y0: int, w: int, h: int, u: int, v: int) -> tuple[int, int, int]:
        uu = u % w
        vv = v % h
        i1 = ((y0 + vv) * W + (x0 + uu)) * 3
        r1, g1, b1 = orig_rgb[i1], orig_rgb[i1 + 1], orig_rgb[i1 + 2]
        uu2 = (u + w // 2) % w
        vv2 = (v + h // 2) % h
        i2 = ((y0 + vv2) * W + (x0 + uu2)) * 3
        r2, g2, b2 = orig_rgb[i2], orig_rgb[i2 + 1], orig_rgb[i2 + 2]
        wx = 0.5 - 0.5 * math.cos(2.0 * math.pi * (uu / w))
        wy = 0.5 - 0.5 * math.cos(2.0 * math.pi * (vv / h))
        t = wx * wy
        return (
            int(r1 * t + r2 * (1.0 - t)),
            int(g1 * t + g2 * (1.0 - t)),
            int(b1 * t + b2 * (1.0 - t)),
        )

    for dy in range(eh):
        for dx in range(ew):
            gx = ex0 + dx
            gy = ey0 + dy
            di = (gy * W + gx) * 3
            if protect_land and is_foliage_or_land(orig_rgb[di], orig_rgb[di + 1], orig_rgb[di + 2]) and dy > eh * 0.65:
                continue

            nx = (dx - cx) / max(1.0, rx)
            ny = (dy - cy) / max(1.0, ry)
            dist = math.hypot(nx, ny)
            if dist >= 1.0:
                continue

            if dist <= 0.84:
                blend = 1.0
            else:
                t = (dist - 0.84) / 0.16
                blend = 0.5 * (1.0 + math.cos(math.pi * t))

            r1, g1, b1 = sample_wrapped(sx0, sy0, sw, sh, dx + 17, dy + 9)
            r2, g2, b2 = sample_wrapped(ax0, ay0, aw, ah, dx + 31, dy + 23)
            sr = r1 * 0.65 + r2 * 0.35
            sg = g1 * 0.65 + g2 * 0.35
            sb = b1 * 0.65 + b2 * 0.35

            clean_rgb[di] = int(round(orig_rgb[di] * (1.0 - blend) + sr * blend))
            clean_rgb[di + 1] = int(round(orig_rgb[di + 1] * (1.0 - blend) + sg * blend))
            clean_rgb[di + 2] = int(round(orig_rgb[di + 2] * (1.0 - blend) + sb * blend))


def parse_map_path_exclusions() -> tuple[list[tuple[float, float]], list[tuple[float, float]], list[tuple[float, float]]]:
    text = MAP_PATH_TS.read_text(encoding="utf-8")

    # Nodes
    nodes: list[tuple[float, float]] = []
    for m in re.finditer(r"pixelX:\s*([\d.]+),\s*pixelY:\s*([\d.]+)", text):
        nodes.append((float(m.group(1)), float(m.group(2))))

    # Labels
    labels: list[tuple[float, float]] = []
    for m in re.finditer(r"bannerXPct:\s*([\d.]+),\s*bannerYPct:\s*([\d.]+)", text):
        labels.append((float(m.group(1)) / 100.0 * W, float(m.group(2)) / 100.0 * H))

    # Traced road points
    road_pts: list[tuple[float, float]] = []
    for path_str in re.findall(r"'M\s+[^']+'", text):
        for m in re.finditer(r"([\d.]+)\s+([\d.]+)", path_str):
            road_pts.append((float(m.group(1)), float(m.group(2))))

    return nodes, labels, road_pts


def point_to_segment_dist(px: float, py: float, ax: float, ay: float, bx: float, by: float) -> float:
    vx, vy = bx - ax, by - ay
    wx, wy = px - ax, py - ay
    c1 = wx * vx + wy * vy
    if c1 <= 0:
        return math.hypot(px - ax, py - ay)
    c2 = vx * vx + vy * vy
    if c2 <= c1:
        return math.hypot(px - bx, py - by)
    t = c1 / c2
    return math.hypot(px - (ax + t * vx), py - (ay + t * vy))


def build_water_mask(rgb: bytearray) -> bytearray:
    mask = bytearray(W * H)
    for y in range(H):
        if y < 148:
            # Sky / horizon / clouds above sea line
            continue
        for x in range(W):
            i = (y * W + x) * 3
            r, g, b = rgb[i], rgb[i + 1], rgb[i + 2]
            # Exclude bright corner clouds (near white/pale cyan)
            is_cloud = r > 185 and g > 195 and b > 205 and (b - r) < 42
            if not is_cloud and is_sea_pixel(r, g, b):
                mask[y * W + x] = 255

    # Simple 3x3 majority cleanup to remove 1px holes/specks
    cleaned = bytearray(mask)
    for y in range(1, H - 1):
        row = y * W
        for x in range(1, W - 1):
            cnt = 0
            for dy in (-1, 0, 1):
                rbase = (y + dy) * W
                for dx in (-1, 0, 1):
                    if mask[rbase + x + dx] > 0:
                        cnt += 1
            if mask[row + x] > 0 and cnt <= 2:
                cleaned[row + x] = 0
            elif mask[row + x] == 0 and cnt >= 7:
                cleaned[row + x] = 255
    return cleaned


def compute_dist_from_non_water(mask: bytearray, max_radius: int = 120) -> list[int]:
    """Multi-source BFS from all non-water pixels (land, islets, clouds) capped at max_radius."""
    INF = 9999
    dist = [INF] * (W * H)
    q: deque[tuple[int, int]] = deque()
    for y in range(H):
        row = y * W
        for x in range(W):
            if mask[row + x] == 0:
                # Only seed boundary non-water pixels adjacent to water
                has_water_nb = False
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < W and 0 <= ny < H and mask[ny * W + nx] > 0:
                        has_water_nb = True
                        break
                if has_water_nb:
                    dist[row + x] = 0
                    q.append((x, y))
                else:
                    dist[row + x] = 0

    while q:
        cx, cy = q.popleft()
        cd = dist[cy * W + cx]
        if cd >= max_radius:
            continue
        nd = cd + 1
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            nx, ny = cx + dx, cy + dy
            if 0 <= nx < W and 0 <= ny < H:
                idx = ny * W + nx
                if dist[idx] > nd:
                    dist[idx] = nd
                    q.append((nx, ny))
    return dist


def grid_cell_for_pct(x_pct: float, y_pct: float) -> tuple[int, int]:
    col = max(0, min(5, int(x_pct / (100.0 / 6.0))))
    row = max(0, min(3, int(y_pct / (100.0 / 4.0))))
    return col, row


def build_foliage_mask_and_patches(
    clean_rgb: bytearray,
    water_mask: bytearray,
    nodes: list[tuple[float, float]],
    labels: list[tuple[float, float]],
    road_pts: list[tuple[float, float]],
    rng: random.Random,
) -> list[dict]:
    """
    Build leaf-green foliage mask excluding road (+1.5% width = 25px), bridges,
    orange/brown building roofs, rocks, water, nodes and labels.
    Sample <= 64 elliptical sway patches (8 per big island + 1 per treed islet).
    """
    foliage = bytearray(W * H)
    non_green_hard = bytearray(W * H)

    for y in range(H):
        row = y * W
        for x in range(W):
            if water_mask[row + x] > 0:
                non_green_hard[row + x] = 1
                continue
            i = (row + x) * 3
            r, g, b = clean_rgb[i], clean_rgb[i + 1], clean_rgb[i + 2]
            # Bright snow/white stone/foam, warm roofs/bridges/road, or light grey/tan ruins
            if (
                (r >= 205 and g >= 205 and b >= 195)
                or (r >= 135 and (r - g) >= 18)
                or (r >= 155 and g >= 135 and b >= 110 and (g - b) < 28)
            ):
                non_green_hard[row + x] = 1
            elif g >= 72 and (g - b) >= 26 and g >= r - 4:
                foliage[row + x] = 255

    # Keep small 3px buffer away from hard water/roofs/road pixels
    eroded = bytearray(foliage)
    for y in range(3, H - 3):
        row = y * W
        for x in range(3, W - 3):
            if foliage[row + x] == 0:
                continue
            if (
                non_green_hard[(y - 3) * W + x]
                or non_green_hard[(y + 3) * W + x]
                or non_green_hard[row + x - 3]
                or non_green_hard[row + x + 3]
            ):
                eroded[row + x] = 0

    # Subtract road grown by 1.8% width (30.1 px), plus nodes (26 px) & labels (34 px)
    road_grow_px = 0.018 * W
    road_grow_sq = road_grow_px * road_grow_px
    for y in range(H):
        row = y * W
        for x in range(W):
            if eroded[row + x] == 0:
                continue
            clear = True
            for nx, ny in nodes:
                if (x - nx) * (x - nx) + (y - ny) * (y - ny) < 24 * 24:
                    clear = False
                    break
            if clear:
                for lx, ly in labels:
                    if (x - lx) * (x - lx) + (y - ly) * (y - ly) < 32 * 32:
                        clear = False
                        break
            if clear:
                for rx, ry in road_pts:
                    if abs(x - rx) <= road_grow_px and abs(y - ry) <= road_grow_px:
                        if (x - rx) * (x - rx) + (y - ry) * (y - ry) < road_grow_sq:
                            clear = False
                            break
            if not clear:
                eroded[row + x] = 0

    write_png_gray(WORK_DIR / "foliage_mask.png", W, H, bytes(eroded))

    def region_scores(cx: int, cy: int) -> tuple[float, float]:
        rx = 22
        ry = 16
        green_hits = 0
        hard_hits = 0
        total = 0
        for dy in range(-ry, ry + 1, 3):
            yy = cy + dy
            if not (0 <= yy < H):
                continue
            row = yy * W
            for dx in range(-rx, rx + 1, 3):
                xx = cx + dx
                if not (0 <= xx < W):
                    continue
                if (dx / rx) ** 2 + (dy / ry) ** 2 <= 1.0:
                    total += 1
                    if eroded[row + xx] > 0:
                        green_hits += 1
                    if non_green_hard[row + xx] > 0:
                        hard_hits += 1
        return green_hits / max(1, total), hard_hits / max(1, total)

    min_spacing_px = 0.035 * W  # 58.52 px

    island_zones = [
        ("forest",   8,  60, 480, 680, 880),
        ("island",   8, 250, 290, 720, 485),
        ("rome",     8, 935, 330, 1440, 600),
        ("mountain", 8, 990,  60, 1410, 300),
        ("cave",     8, 410,  40,  770, 290),
    ]

    patches: list[dict] = []

    for zone_name, target_cnt, x0, y0, x1, y1 in island_zones:
        cands: list[tuple[float, int, int]] = []
        for y in range(y0, y1, 8):
            for x in range(x0, x1, 8):
                if eroded[y * W + x] > 0:
                    g_sc, h_sc = region_scores(x, y)
                    # Favor lush greenery and avoid patches mostly over roofs/water
                    if g_sc >= 0.16 and h_sc <= 0.16:
                        cands.append((g_sc - h_sc * 0.6, x, y))
        cands.sort(key=lambda t: t[0], reverse=True)
        picked = 0
        for sc, x, y in cands:
            if picked >= target_cnt:
                break
            if any(math.hypot(x - p["px"], y - p["py"]) < min_spacing_px for p in patches):
                continue
            w_pct = round(rng.uniform(4.2, 5.8), 2)
            h_pct = round(rng.uniform(4.0, 5.4), 2)
            x_pct = round(x / W * 100, 2)
            y_pct = round(y / H * 100, 2)
            dur = round(rng.uniform(4.5, 6.5), 2)
            delay = round(-6.5 + (x_pct / 100.0) * 3.0 - rng.uniform(0.0, 0.35), 2)
            col, row_idx = grid_cell_for_pct(x_pct, y_pct)
            patches.append(
                {
                    "id": f"foliage-{zone_name}-{picked + 1}",
                    "px": x,
                    "py": y,
                    "xPct": x_pct,
                    "yPct": y_pct,
                    "widthPct": w_pct,
                    "heightPct": h_pct,
                    "durationSec": dur,
                    "delaySec": delay,
                    "gridCol": col,
                    "gridRow": row_idx,
                }
            )
            picked += 1
        print(f"Foliage zone {zone_name}: picked {picked}/{target_cnt} (cands={len(cands)})")

    islet_boxes = [
        ("islet-nw",   190, 200, 310, 300),
        ("islet-mid",  850, 270, 960, 360),
        ("islet-ne",  1440, 175, 1600, 270),
        ("islet-e1",  1430, 300, 1580, 415),
        ("islet-e2",  1440, 550, 1600, 665),
        ("islet-sw",   740, 550, 860, 645),
        ("islet-s1",   910, 710, 1040, 815),
        ("islet-s2",   980, 845, 1090, 920),
    ]
    for iname, x0, y0, x1, y1 in islet_boxes:
        best_pt = None
        best_sc = 0.0
        for y in range(y0, y1, 5):
            for x in range(x0, x1, 5):
                if eroded[y * W + x] > 0:
                    g_sc, _ = region_scores(x, y)
                    if g_sc > best_sc:
                        best_sc = g_sc
                        best_pt = (x, y)
        if best_pt and best_sc >= 0.06:
            x, y = best_pt
            if any(math.hypot(x - p["px"], y - p["py"]) < min_spacing_px for p in patches):
                continue
            x_pct = round(x / W * 100, 2)
            y_pct = round(y / H * 100, 2)
            dur = round(rng.uniform(4.6, 6.4), 2)
            delay = round(-6.4 + (x_pct / 100.0) * 3.0, 2)
            col, row_idx = grid_cell_for_pct(x_pct, y_pct)
            patches.append(
                {
                    "id": f"foliage-{iname}",
                    "px": x,
                    "py": y,
                    "xPct": x_pct,
                    "yPct": y_pct,
                    "widthPct": 4.2,
                    "heightPct": 4.0,
                    "durationSec": dur,
                    "delaySec": delay,
                    "gridCol": col,
                    "gridRow": row_idx,
                }
            )

    return patches


def sample_mountain_snow_twinkles(
    clean_rgb: bytearray,
    nodes: list[tuple[float, float]],
    road_pts: list[tuple[float, float]],
    rng: random.Random,
) -> list[dict]:
    cands: list[tuple[int, int]] = []
    for y in range(24, 195, 4):
        for x in range(1060, 1365, 4):
            i = (y * W + x) * 3
            r, g, b = clean_rgb[i], clean_rgb[i + 1], clean_rgb[i + 2]
            if r >= 228 and g >= 230 and b >= 232:
                # Keep clear of level node circles (>= 22px)
                if any(math.hypot(x - nx, y - ny) < 22 for nx, ny in nodes):
                    continue
                cands.append((x, y))
    rng.shuffle(cands)
    twinkles: list[dict] = []
    for x, y in cands:
        if len(twinkles) >= 10:
            break
        if any(math.hypot(x - t["px"], y - t["py"]) < 26 for t in twinkles):
            continue
        x_pct = round(x / W * 100, 2)
        y_pct = round(y / H * 100, 2)
        col, row_idx = grid_cell_for_pct(x_pct, y_pct)
        dur = round(rng.uniform(2.8, 5.2), 2)
        twinkles.append(
            {
                "px": x,
                "py": y,
                "xPct": x_pct,
                "yPct": y_pct,
                "sizePct": round(rng.uniform(0.36, 0.56), 2),
                "durationSec": dur,
                "delaySec": round(-rng.uniform(0.0, dur), 2),
                "gridCol": col,
                "gridRow": row_idx,
            }
        )
    return twinkles


def main() -> None:
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    orig_rgb = decode_png_rgb(SRC_MAP)
    clean_rgb = bytearray(orig_rgb)

    print(f"Original map size: {SRC_MAP.stat().st_size:,} bytes ({W}x{H})")

    # 1. Extract sprites & clean ships + gulls + Rome flag from map
    for item in REMOVALS:
        kind = item["kind"]
        if kind == "ship":
            tw, th, sz = extract_ship_sprite(orig_rgb, item["sprite_bbox"], Path(item["sprite_out"]))
            print(f"Extracted {item['id']}: {tw}x{th} px, {sz:,} bytes -> {item['sprite_out']}")
        elif kind == "flag":
            tw, th, sz = extract_flag_sprite(orig_rgb, item["sprite_bbox"], Path(item["sprite_out"]))
            print(f"Extracted {item['id']}: {tw}x{th} px, {sz:,} bytes -> {item['sprite_out']}")

        erase_region_with_sea(
            clean_rgb,
            orig_rgb,
            item["erase_bbox"],
            item["patch_src"],
            item["patch_src_alt"],
            protect_land=(kind == "ship"),
        )

    encode_webp_rgb(clean_rgb, CLEAN_MAP_WEBP, quality=90)
    print(f"Clean map size: {CLEAN_MAP_WEBP.stat().st_size:,} bytes -> {CLEAN_MAP_WEBP}")

    # Save before/after crops for verification
    for item in REMOVALS:
        ex0, ey0, ex1, ey1 = item["erase_bbox"]
        pad = 24
        cx0 = max(0, ex0 - pad)
        cy0 = max(0, ey0 - pad)
        cw = min(W - cx0, (ex1 - ex0) + 2 * pad)
        ch = min(H - cy0, (ey1 - ey0) + 2 * pad)
        subprocess.run(
            [
                "convert",
                str(SRC_MAP),
                "-crop",
                f"{cw}x{ch}+{cx0}+{cy0}",
                "+repage",
                str(WORK_DIR / f"before_{item['id']}.png"),
            ],
            check=True,
        )
        subprocess.run(
            [
                "convert",
                str(CLEAN_MAP_WEBP),
                "-crop",
                f"{cw}x{ch}+{cx0}+{cy0}",
                "+repage",
                str(WORK_DIR / f"after_{item['id']}.png"),
            ],
            check=True,
        )

    # 2. Decode clean map back (so mask matches exact final pixels) & build water mask
    clean_decoded = decode_png_rgb(CLEAN_MAP_WEBP)
    water_mask = build_water_mask(clean_decoded)
    write_png_gray(WORK_DIR / "water_mask.png", W, H, bytes(water_mask))

    land_dist = compute_dist_from_non_water(water_mask, max_radius=120)

    nodes, labels, road_pts = parse_map_path_exclusions()
    lane_segs = [
        (
            l["startXPct"] / 100.0 * W,
            l["startYPct"] / 100.0 * H,
            l["endXPct"] / 100.0 * W,
            l["endYPct"] / 100.0 * H,
        )
        for l in SHIP_LANES
    ]

    # Verify ship lane clearances (>= 6% of map width = 100.32 px from land, nodes, labels)
    min_lane_clear_req = 0.06 * W
    for idx, lane in enumerate(SHIP_LANES):
        ax, ay, bx, by = lane_segs[idx]
        min_land = 9999.0
        min_node = 9999.0
        min_label = 9999.0
        for s in range(41):
            t = s / 40.0
            px = ax + (bx - ax) * t
            py = ay + (by - ay) * t
            ix, iy = int(round(px)), int(round(py))
            min_land = min(min_land, float(land_dist[iy * W + ix]))
            for nx, ny in nodes:
                min_node = min(min_node, math.hypot(px - nx, py - ny))
            for lx, ly in labels:
                min_label = min(min_label, math.hypot(px - lx, py - ly))
        print(
            f"Lane {lane['id']} min clearance: land={min_land:.1f}px ({min_land/W*100:.1f}%), "
            f"node={min_node:.1f}px ({min_node/W*100:.1f}%), label={min_label:.1f}px ({min_label/W*100:.1f}%) "
            f"[req >= {min_lane_clear_req:.1f}px]"
        )

    # Precompute exclusion check (>= 3% of map width = 50.16 px from road, nodes, labels, lanes)
    excl_px = 0.03 * W

    def is_clear_of_ui_and_lanes(px: float, py: float) -> bool:
        for nx, ny in nodes:
            if math.hypot(px - nx, py - ny) < excl_px:
                return False
        for lx, ly in labels:
            if math.hypot(px - lx, py - ly) < excl_px:
                return False
        for rx, ry in road_pts:
            if math.hypot(px - rx, py - ry) < excl_px:
                return False
        for ax, ay, bx, by in lane_segs:
            if point_to_segment_dist(px, py, ax, ay, bx, by) < excl_px:
                return False
        return True

    rng = random.Random(20261201)

    # 3. Sample ~76 open-water sparkles (min spacing 72px, >=20px from land/clouds)
    sparkle_candidates = [
        (x, y)
        for y in range(160, H - 40, 6)
        for x in range(40, W - 40, 6)
        if water_mask[y * W + x] > 0 and land_dist[y * W + x] >= 22
    ]
    rng.shuffle(sparkle_candidates)
    sparkles: list[dict] = []
    min_sp_dist = 66.0
    for x, y in sparkle_candidates:
        if len(sparkles) >= 52:
            break
        if not is_clear_of_ui_and_lanes(x, y):
            continue
        if any(math.hypot(x - s["px"], y - s["py"]) < min_sp_dist for s in sparkles):
            continue
        sparkles.append(
            {
                "px": x,
                "py": y,
                "xPct": round(x / W * 100, 2),
                "yPct": round(y / H * 100, 2),
                "sizePct": round(rng.uniform(0.32, 0.68), 2),
                "durationSec": round(rng.uniform(2.4, 4.8), 2),
                "delaySec": round(-rng.uniform(0.0, 4.8), 2),
                "kind": "streak" if len(sparkles) % 4 == 0 else "diamond",
            }
        )

    # 4. Sample 14 shoreline/islet ripples (10-22px out from land/islets, avoiding top sky edge)
    ripple_candidates = [
        (x, y)
        for y in range(175, H - 50, 4)
        for x in range(60, W - 60, 4)
        if water_mask[y * W + x] > 0 and 10 <= land_dist[y * W + x] <= 22
    ]
    rng.shuffle(ripple_candidates)
    ripples: list[dict] = []
    min_rp_dist = 140.0
    for x, y in ripple_candidates:
        if len(ripples) >= 14:
            break
        if not is_clear_of_ui_and_lanes(x, y):
            continue
        if any(math.hypot(x - r["px"], y - r["py"]) < min_rp_dist for r in ripples):
            continue
        ripples.append(
            {
                "px": x,
                "py": y,
                "xPct": round(x / W * 100, 2),
                "yPct": round(y / H * 100, 2),
                "sizePct": round(rng.uniform(1.6, 2.5), 2),
                "durationSec": round(rng.uniform(3.5, 6.0), 2),
                "delaySec": round(-rng.uniform(0.0, 6.0), 2),
            }
        )

    # 5. Sample 16 shoreline foam strokes (3-9px out from shore, excluding top corner clouds)
    foam_candidates = [
        (x, y)
        for y in range(185, H - 55, 4)
        for x in range(70, W - 70, 4)
        if water_mask[y * W + x] > 0 and 3 <= land_dist[y * W + x] <= 9
    ]
    rng.shuffle(foam_candidates)
    foams: list[dict] = []
    min_fm_dist = 125.0
    for x, y in foam_candidates:
        if len(foams) >= 16:
            break
        if not is_clear_of_ui_and_lanes(x, y):
            continue
        if any(math.hypot(x - f["px"], y - f["py"]) < min_fm_dist for f in foams):
            continue
        # Estimate shoreline tangent perpendicular to land_dist gradient
        gx = land_dist[y * W + min(W - 1, x + 3)] - land_dist[y * W + max(0, x - 3)]
        gy = land_dist[min(H - 1, y + 3) * W + x] - land_dist[max(0, y - 3) * W + x]
        angle_deg = round(math.degrees(math.atan2(gy, gx)) + 90.0, 1)
        foams.append(
            {
                "px": x,
                "py": y,
                "xPct": round(x / W * 100, 2),
                "yPct": round(y / H * 100, 2),
                "widthPct": round(rng.uniform(1.5, 2.3), 2),
                "angleDeg": angle_deg,
                "durationSec": round(rng.uniform(4.0, 7.0), 2),
                "delaySec": round(-rng.uniform(0.0, 7.0), 2),
            }
        )

    # 6. Step 2: Foliage sway patches (<= 64) & mountain snow twinkles
    foliage_patches = build_foliage_mask_and_patches(
        clean_decoded, water_mask, nodes, labels, road_pts, rng
    )
    snow_twinkles = sample_mountain_snow_twinkles(clean_decoded, nodes, road_pts, rng)

    # 7. Save visual preview of foliage ellipses & snow twinkles on clean map
    preview_rgb = bytearray(clean_decoded)
    for p in foliage_patches:
        cx_p = int(round(p["px"]))
        cy_p = int(round(p["py"]))
        rx_p = max(6, int(round((p["widthPct"] / 100.0) * W * 0.5)))
        ry_p = max(6, int(round((p["heightPct"] / 100.0) * H * 0.5)))
        for yy in range(max(0, cy_p - ry_p - 2), min(H, cy_p + ry_p + 3)):
            for xx in range(max(0, cx_p - rx_p - 2), min(W, cx_p + rx_p + 3)):
                d = ((xx - cx_p) / rx_p) ** 2 + ((yy - cy_p) / ry_p) ** 2
                if 0.82 <= d <= 1.12:
                    idx = (yy * W + xx) * 3
                    preview_rgb[idx] = 40
                    preview_rgb[idx + 1] = 255
                    preview_rgb[idx + 2] = 90
    for st in snow_twinkles:
        cx_s, cy_s = int(st["px"]), int(st["py"])
        for dy in range(-3, 4):
            for dx in range(-3, 4):
                if abs(dx) + abs(dy) <= 3 and 0 <= cx_s + dx < W and 0 <= cy_s + dy < H:
                    idx = ((cy_s + dy) * W + (cx_s + dx)) * 3
                    preview_rgb[idx] = 255
                    preview_rgb[idx + 1] = 230
                    preview_rgb[idx + 2] = 40
    subprocess.run(
        [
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
            str(WORK_DIR / "foliage_preview.png"),
        ],
        input=bytes(preview_rgb),
        check=True,
    )

    out_summary = {
        "sparkles": [{k: v for k, v in s.items() if k not in ("px", "py")} for s in sparkles],
        "ripples": [{k: v for k, v in r.items() if k not in ("px", "py")} for r in ripples],
        "foams": [{k: v for k, v in f.items() if k not in ("px", "py")} for f in foams],
        "foliagePatches": [{k: v for k, v in p.items() if k not in ("px", "py")} for p in foliage_patches],
        "snowTwinkles": [{k: v for k, v in t.items() if k not in ("px", "py")} for t in snow_twinkles],
    }
    (WORK_DIR / "sampled_sea_fx.json").write_text(json.dumps(out_summary, indent=2), encoding="utf-8")
    print(
        f"Sampled sparkles={len(sparkles)}, ripples={len(ripples)}, foams={len(foams)}, "
        f"foliage={len(foliage_patches)}, snow={len(snow_twinkles)}"
    )


if __name__ == "__main__":
    main()
