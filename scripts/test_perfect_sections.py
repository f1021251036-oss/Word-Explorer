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

# Control points for the 5 continuous sections:
# Section 1: Forest (1-1 to 1-10)
# From pier ramp (785, 814) to Bridge 1 over water (380, 555)
forest_ctrl = [
    (785, 814),
    (710, 788),
    (635, 770),
    (566, 760),
    (476, 733),
    (400, 730),
    (325, 705),
    (250, 696),
    (224, 650),
    (206, 570),
    (222, 546),
    (290, 542),
    (375, 555),
    (435, 540)
]

# Section 2: Island (2-1 to 2-10)
# From Bridge 1 landing on Island (455, 535) across beach and boardwalk and across Bridge 2 into Rome (860, 475)
island_ctrl = [
    (465, 530),
    (515, 510),
    (565, 485),
    (615, 475),
    (670, 475),
    (725, 475),
    (771, 450),
    (825, 460),
    (865, 475)
]

# Section 3: Rome (3-1 to 3-10)
# From Rome entrance (890, 490) around Colosseum south, east, north across Bridge 3 to Mountain ramp (1290, 260)
rome_ctrl = [
    (890, 490),
    (955, 515),
    (1025, 530),
    (1100, 538),
    (1170, 530),
    (1230, 488),
    (1280, 428),
    (1300, 365),
    (1282, 315),
    (1250, 275),
    (1270, 265),
    (1305, 255)
]

# Section 4: Mountain (4-1 to 4-10)
# From landing on Mountain (1320, 246) climbing switchback to snowy peak pass, descending down to Bridge 4 ramp (980, 185)
mountain_ctrl = [
    (1324, 246),
    (1335, 195),
    (1290, 160),
    (1222, 125),
    (1155, 142),
    (1094, 172),
    (1035, 188),
    (985, 185)
]

# Section 5: Cave (5-1 to 5-10)
# Across Bridge 4 (975, 185) to (710, 222), along cave cliff path into glowing cavern (519, 208)
cave_ctrl = [
    (965, 185),
    (905, 202),
    (840, 215),
    (775, 220),
    (710, 222),
    (655, 232),
    (605, 232),
    (568, 222),
    (535, 212),
    (519, 208)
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

def arc_sample(curve, n=10, margin_start=0.02, margin_end=0.02):
    dists = [0.0]
    for i in range(1, len(curve)):
        dists.append(dists[-1] + math.hypot(curve[i][0] - curve[i-1][0], curve[i][1] - curve[i-1][1]))
    total = dists[-1]
    s_d = total * margin_start
    e_d = total * (1.0 - margin_end)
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

sections = [
    ("Forest", forest_ctrl, 0.015, 0.02),
    ("Island", island_ctrl, 0.02, 0.02),
    ("Rome", rome_ctrl, 0.02, 0.02),
    ("Mountain", mountain_ctrl, 0.02, 0.02),
    ("Cave", cave_ctrl, 0.02, 0.01)
]

all_pts = []
for sec_idx, (sec_name, ctrl, ms, me) in enumerate(sections, 1):
    crv = build_curve(ctrl, density=60)
    samps = arc_sample(crv, n=10, margin_start=ms, margin_end=me)
    for l_idx, (x, y) in enumerate(samps, 1):
        best_s = -999
        best_x, best_y = x, y
        for dx in range(-6, 7):
            for dy in range(-6, 7):
                s = road_score(x + dx, y + dy)
                if s > best_s:
                    best_s = s
                    best_x = x + dx
                    best_y = y + dy
        all_pts.append((sec_idx, l_idx, round(best_x, 1), round(best_y, 1), best_s))

min_d = 9999
min_pair = None
for i in range(len(all_pts) - 1):
    c = all_pts[i]
    n = all_pts[i+1]
    d = math.hypot(n[2] - c[2], n[3] - c[3])
    if d < min_d:
        min_d = d
        min_pair = (c[0], c[1], n[0], n[1], d)

print(f"Total: {len(all_pts)} nodes")
print(f"Min adjacent distance: {min_d:.1f}px ({min_d/W*100:.2f}%) at {min_pair}")
print(f"Target: >= {0.032*W:.1f}px (3.2%)")

low_score = [p for p in all_pts if p[4] < 200]
print(f"Low score nodes (<200): {len(low_score)}")

for sec_idx, (sec_name, _, _, _) in enumerate(sections, 1):
    print(f"\n// Stage {sec_idx}: {sec_name}")
    stg = [p for p in all_pts if p[0] == sec_idx]
    for p in stg:
        r, g, b = get_rgb(p[2], p[3])
        print(f"  [{p[2]:6.1f}, {p[3]:6.1f}], // Level {p[0]}-{p[1]:2d}: ({p[2]/W*100:5.2f}%, {p[3]/H*100:5.2f}%) road_score={p[4]:4.0f} RGB=({r:3d},{g:3d},{b:3d})")
