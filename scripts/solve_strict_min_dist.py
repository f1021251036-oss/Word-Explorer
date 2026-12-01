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

def build_curve(ctrl, density=100):
    extended = [ctrl[0]] + ctrl + [ctrl[-1]]
    curve = []
    for i in range(len(ctrl) - 1):
        curve.extend(catmull_rom_spline(extended[i], extended[i+1], extended[i+2], extended[i+3], n_points=density))
    curve.append(ctrl[-1])
    return curve

# 5 island sections
forest_ctrl = [
    (785, 814), (710, 788), (635, 770), (566, 760), (476, 733),
    (400, 730), (325, 705), (250, 696), (224, 650), (206, 570),
    (222, 546), (290, 542), (375, 555), (440, 540)
]

island_ctrl = [
    (465, 530), (515, 510), (565, 485), (615, 475), (670, 475),
    (725, 475), (771, 450), (825, 460), (875, 480)
]

rome_ctrl = [
    (895, 490), (955, 515), (1025, 530), (1100, 538), (1170, 530),
    (1230, 488), (1280, 428), (1300, 365), (1282, 315), (1250, 275),
    (1270, 265), (1310, 252)
]

mountain_ctrl = [
    (1324, 246), (1335, 195), (1290, 155), (1222, 125),
    (1155, 142), (1094, 172), (1035, 188), (980, 185)
]

cave_ctrl = [
    (965, 185), (905, 202), (840, 215), (775, 220), (710, 222),
    (655, 232), (605, 232), (568, 222), (535, 212), (519, 208)
]

sections = [
    ("Forest", forest_ctrl),
    ("Island", island_ctrl),
    ("Rome", rome_ctrl),
    ("Mountain", mountain_ctrl),
    ("Cave", cave_ctrl)
]

TARGET_MIN_DIST = 0.032 * W # 53.504

# For each section, let's sample 10 points along the dense curve such that
# Euclidean distance between consecutive points is maximized and >= TARGET_MIN_DIST
all_final_nodes = []

for sec_idx, (sec_name, ctrl) in enumerate(sections, 1):
    crv = build_curve(ctrl, density=100)
    # calculate cumulative arc length
    dists = [0.0]
    for i in range(1, len(crv)):
        dists.append(dists[-1] + math.hypot(crv[i][0] - crv[i-1][0], crv[i][1] - crv[i-1][1]))
    total = dists[-1]

    # Equal arc-length initial placement
    # 10 points: fractions 0.02 to 0.98
    fractions = [0.02 + i * (0.96 / 9.0) for i in range(10)]
    
    # Iterative relaxation along the 1D parameter space (t in [0.01, 0.99])
    # to enforce Euclidean 2D distance >= TARGET_MIN_DIST
    for iteration in range(200):
        # Compute 2D points
        pts = []
        for frac in fractions:
            tgt = frac * total
            idx = 0
            while idx < len(dists) - 1 and dists[idx + 1] < tgt:
                idx += 1
            d0 = dists[idx]
            d1 = dists[idx+1] if idx + 1 < len(dists) else d0 + 1e-6
            t_sub = (tgt - d0) / max(d1 - d0, 1e-6)
            p0 = crv[idx]
            p1 = crv[idx+1] if idx + 1 < len(crv) else p0
            pts.append((p0[0] + t_sub * (p1[0] - p0[0]), p0[1] + t_sub * (p1[1] - p0[1])))
        
        # Check consecutive distances
        moved = False
        for i in range(9):
            d = math.hypot(pts[i+1][0] - pts[i][0], pts[i+1][1] - pts[i][1])
            if d < TARGET_MIN_DIST:
                overlap = TARGET_MIN_DIST - d
                # push fractions[i] left and fractions[i+1] right
                df = (overlap / total) * 0.55
                if i > 0:
                    fractions[i] = max(0.01, fractions[i] - df)
                if i + 1 < 9:
                    fractions[i+1] = min(0.99, fractions[i+1] + df)
                moved = True
        if not moved:
            break

    # Get final points for this section
    for l_idx, frac in enumerate(fractions, 1):
        tgt = frac * total
        idx = 0
        while idx < len(dists) - 1 and dists[idx + 1] < tgt:
            idx += 1
        d0 = dists[idx]
        d1 = dists[idx+1] if idx + 1 < len(dists) else d0 + 1e-6
        t_sub = (tgt - d0) / max(d1 - d0, 1e-6)
        p0 = crv[idx]
        p1 = crv[idx+1] if idx + 1 < len(crv) else p0
        x = p0[0] + t_sub * (p1[0] - p0[0])
        y = p0[1] + t_sub * (p1[1] - p0[1])

        # Minor snap to road center (+/- 4px)
        best_s = -999
        best_x, best_y = x, y
        for dx in range(-4, 5):
            for dy in range(-4, 5):
                s = road_score(x + dx, y + dy)
                if s > best_s:
                    best_s = s
                    best_x = x + dx
                    best_y = y + dy
        all_final_nodes.append((sec_idx, l_idx, round(best_x, 1), round(best_y, 1), best_s))

# Verify all consecutive distances across the whole 50 nodes
print(f"Total nodes: {len(all_final_nodes)}")
min_d = 9999
min_pair = None
all_ok = True
for i in range(len(all_final_nodes) - 1):
    c = all_final_nodes[i]
    n = all_final_nodes[i+1]
    d = math.hypot(n[2] - c[2], n[3] - c[3])
    if d < min_d:
        min_d = d
        min_pair = (c[0], c[1], n[0], n[1], d)
    if d < TARGET_MIN_DIST:
        print(f"WARN: distance between {c[0]}-{c[1]} and {n[0]}-{n[1]} is {d:.1f}px < {TARGET_MIN_DIST:.1f}px")
        all_ok = False

print(f"Global min adjacent distance: {min_d:.1f}px ({min_d/W*100:.2f}%) at {min_pair}")
print(f"Target threshold >= {TARGET_MIN_DIST:.1f}px (3.2%)")
if all_ok:
    print("SUCCESS: ALL 49 ADJACENT NODE PAIRS HAVE DISTANCE >= 3.2% OF WIDTH (53.5px)!")

for s in range(1, 6):
    print(f"\n// Stage {s} ({sections[s-1][0]})")
    for n in [x for x in all_final_nodes if x[0] == s]:
        r, g, b = get_rgb(n[2], n[3])
        print(f"  [{n[2]:6.1f}, {n[3]:6.1f}], // Level {n[0]}-{n[1]:2d}: ({n[2]/W*100:5.2f}%, {n[3]/H*100:5.2f}%) score={n[4]:4.0f} RGB=({r:3d},{g:3d},{b:3d})")
