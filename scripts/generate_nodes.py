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

# High-fidelity continuous road spline control points
road_spine = [
    # Forest (Levels 1-1 to 1-10)
    (785, 814),
    (715, 788),
    (645, 772),
    (566, 760),
    (476, 733),
    (400, 730),
    (320, 705),
    (250, 696),
    (224, 659),
    (204, 565),
    (217, 548),
    (300, 550),
    (375, 555),
    (444, 540),

    # Island (Levels 2-1 to 2-10)
    (496, 511),
    (540, 498),
    (580, 480),
    (630, 475),
    (685, 480),
    (739, 460),
    (771, 450),
    (829, 450),
    (881, 482),

    # Rome (Levels 3-1 to 3-10)
    (935, 510),
    (1015, 530),
    (1095, 535),
    (1165, 528),
    (1215, 482),
    (1310, 470),
    (1334, 420),
    (1315, 345),
    (1281, 304),
    (1260, 265),

    # Mountain (Levels 4-1 to 4-10)
    (1240, 230),
    (1205, 185),
    (1150, 160),
    (1185, 135),
    (1222, 123),
    (1163, 143),
    (1110, 165),
    (1060, 180),
    (1027, 187),
    (979, 181),

    # Cave (Levels 5-1 to 5-10)
    (925, 198),
    (865, 212),
    (805, 218),
    (751, 218),
    (690, 225),
    (637, 235),
    (585, 228),
    (550, 218),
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

extended = [road_spine[0]] + road_spine + [road_spine[-1]]
curve = []
for i in range(len(road_spine) - 1):
    curve.extend(catmull_rom_spline(extended[i], extended[i+1], extended[i+2], extended[i+3], n_points=50))
curve.append(road_spine[-1])

# Arc length sampling
dists = [0.0]
for i in range(1, len(curve)):
    dists.append(dists[-1] + math.hypot(curve[i][0] - curve[i-1][0], curve[i][1] - curve[i-1][1]))
total_len = dists[-1]
print(f"Total road curve length: {total_len:.1f}px")

# Sample 50 points evenly spaced by arc-length
# Start with small margins at the start and end (0.015 and 0.01) so 1-1 is on pier and 5-10 is inside cave
margin_s = 0.005 * total_len
margin_e = 0.005 * total_len
usable_len = total_len - margin_s - margin_e
step = usable_len / 49.0

samples = []
c_idx = 0
for s in range(50):
    target = margin_s + s * step
    while c_idx < len(dists) - 1 and dists[c_idx + 1] < target:
        c_idx += 1
    d0 = dists[c_idx]
    d1 = dists[c_idx + 1] if c_idx + 1 < len(dists) else d0 + 1e-6
    t = (target - d0) / max(d1 - d0, 1e-6)
    p0 = curve[c_idx]
    p1 = curve[c_idx + 1] if c_idx + 1 < len(curve) else p0
    samples.append((p0[0] + t * (p1[0] - p0[0]), p0[1] + t * (p1[1] - p0[1])))

# Snap each sample to peak yellow road score along normal or tiny window (+/- 5px) to stay on center of road
nodes = []
for idx, (x, y) in enumerate(samples):
    stage = idx // 10 + 1
    lvl = idx % 10 + 1
    best_s = -999
    best_x, best_y = x, y
    for dx in range(-6, 7):
        for dy in range(-6, 7):
            s = road_score(x + dx, y + dy)
            if s > best_s:
                best_s = s
                best_x = x + dx
                best_y = y + dy
    nodes.append((stage, lvl, round(best_x, 1), round(best_y, 1), best_s))

min_d = 9999
min_pair = None
for i in range(len(nodes) - 1):
    c = nodes[i]
    n = nodes[i+1]
    d = math.hypot(n[2] - c[2], n[3] - c[3])
    if d < min_d:
        min_d = d
        min_pair = (c[0], c[1], n[0], n[1], d)

print(f"Min adjacent distance: {min_d:.1f}px ({min_d/W*100:.2f}%) at {min_pair}")
print(f"Target >= 53.5px (3.2%)")

low_score = [n for n in nodes if n[4] < 200]
print(f"Low score nodes (<200): {len(low_score)}")

for stage in range(1, 6):
    print(f"\n// Stage {stage} ({['Forest', 'Island', 'Rome', 'Mountain', 'Cave'][stage-1]})")
    stg = [n for n in nodes if n[0] == stage]
    for n in stg:
        print(f"  [{n[2]:6.1f}, {n[3]:6.1f}], // Level {n[0]}-{n[1]:2d}: ({n[2]/W*100:5.2f}%, {n[3]/H*100:5.2f}%) score={n[4]:4.0f}")
