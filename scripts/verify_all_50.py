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

# 5 discrete continuous sections:
# Section 1: Forest (1-1 to 1-10)
# From pier ramp to Island bridge landing
s1 = [
    (785, 814),
    (700, 785),
    (610, 765),
    (520, 745),
    (435, 730),
    (350, 710),
    (265, 695),
    (222, 645),
    (208, 575),
    (225, 545),
    (290, 542),
    (375, 555),
    (450, 538)
]

# Section 2: Island (2-1 to 2-10)
# From Island landing, along beach & boardwalk, across bridge 2 to Rome landing
s2 = [
    (475, 520),
    (525, 510),
    (575, 485),
    (625, 475),
    (675, 475),
    (725, 475),
    (775, 455),
    (825, 465),
    (875, 485)
]

# Section 3: Rome (3-1 to 3-10)
# Wrapping Colosseum south, east, north onto Mountain bridge
s3 = [
    (910, 500),
    (975, 520),
    (1040, 532),
    (1110, 535),
    (1175, 528),
    (1230, 488),
    (1275, 428),
    (1292, 368),
    (1282, 320),
    (1250, 275),
    (1275, 260),
    (1315, 248)
]

# Section 4: Mountain (4-1 to 4-10)
# From landing on Mountain, climbing switchback, snowy pass, descending to Bridge 4 ramp
s4 = [
    (1324, 246),
    (1326, 205),
    (1290, 185),
    (1230, 172),
    (1165, 155),
    (1105, 168),
    (1045, 185),
    (990, 195),
    (920, 205),
    (850, 215)
]

# Section 5: Cave (5-1 to 5-10)
# Across western arches of Bridge 4 to Cave island, along cliff into glowing cave
s5 = [
    (840, 215),
    (780, 220),
    (720, 222),
    (665, 230),
    (615, 234),
    (575, 228),
    (545, 218),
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
    ("Forest", s1, 0.02, 0.02),
    ("Island", s2, 0.03, 0.03),
    ("Rome", s3, 0.02, 0.02),
    ("Mountain", s4, 0.02, 0.02),
    ("Cave", s5, 0.03, 0.02)
]

all_pts = []
for sec_idx, (sec_name, ctrl, ms, me) in enumerate(sections, 1):
    crv = build_curve(ctrl, density=50)
    samps = arc_sample(crv, n=10, margin_start=ms, margin_end=me)
    for l_idx, (x, y) in enumerate(samps, 1):
        # find peak yellow road score in tiny window (+/- 4px)
        best_s = -999
        best_x, best_y = x, y
        for dx in range(-4, 5):
            for dy in range(-4, 5):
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
