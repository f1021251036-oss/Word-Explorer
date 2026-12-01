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

# Full continuous golden road
full_road = [
    # Forest Island (1-1 to 1-10)
    (785, 814),
    (674, 785),
    (580, 765),
    (480, 742),
    (400, 730),
    (332, 701),
    (250, 696),
    (224, 650),
    (209, 580),
    (225, 545),
    (270, 541),
    (355, 555),
    (440, 538),
    
    # Island (2-1 to 2-10)
    (500, 518),
    (545, 508),
    (580, 485),
    (625, 475),
    (675, 478),
    (725, 475),
    (775, 455),
    (825, 465),
    (860, 478),

    # Rome Island (3-1 to 3-10)
    (900, 495),
    (955, 515),
    (1015, 528),
    (1080, 535),
    (1160, 530),
    (1225, 485),
    (1270, 425),
    (1291, 368),
    (1285, 330),
    (1252, 283),
    (1265, 268),
    (1300, 255),

    # Mountain Island (4-1 to 4-10)
    (1324, 246),
    (1326, 195),
    (1270, 195),
    (1210, 170),
    (1150, 155),
    (1094, 172),
    (1035, 188),
    (990, 195),

    # Bridge between Mountain and Cave to Cave Island (5-1 to 5-10)
    (910, 205),
    (830, 215),
    (755, 218),
    (690, 225),
    (640, 235),
    (595, 230),
    (560, 220),
    (530, 205),
    (515, 202)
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

extended = [full_road[0]] + full_road + [full_road[-1]]
curve = []
for i in range(len(full_road) - 1):
    curve.extend(catmull_rom_spline(extended[i], extended[i+1], extended[i+2], extended[i+3], n_points=50))
curve.append(full_road[-1])

# Arc length sampling
dists = [0.0]
for i in range(1, len(curve)):
    dists.append(dists[-1] + math.hypot(curve[i][0] - curve[i-1][0], curve[i][1] - curve[i-1][1]))
total_len = dists[-1]

# 50 samples
samples = []
c_idx = 0
for s in range(50):
    target = (s / 49.0) * total_len
    while c_idx < len(dists) - 1 and dists[c_idx + 1] < target:
        c_idx += 1
    d0 = dists[c_idx]
    d1 = dists[c_idx + 1] if c_idx + 1 < len(dists) else d0 + 1e-6
    t = (target - d0) / max(d1 - d0, 1e-6)
    p0 = curve[c_idx]
    p1 = curve[c_idx + 1] if c_idx + 1 < len(curve) else p0
    samples.append((p0[0] + t * (p1[0] - p0[0]), p0[1] + t * (p1[1] - p0[1])))

# Check road score for each sample
nodes = []
for idx, (x, y) in enumerate(samples):
    stage = idx // 10 + 1
    lvl = idx % 10 + 1
    best_s = -999
    best_x, best_y = x, y
    for dx in range(-12, 13):
        for dy in range(-12, 13):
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
print(f"Threshold: {0.032*W:.1f}px (3.2%)")

for stage in range(1, 6):
    stage_nodes = [n for n in nodes if n[0] == stage]
    print(f"--- STAGE {stage} ({['Forest', 'Island', 'Rome', 'Mountain', 'Cave'][stage-1]}) ---")
    for n in stage_nodes:
        print(f"  Level {n[0]}-{n[1]:2d}: ({n[2]:6.1f}, {n[3]:6.1f}), road_score={n[4]:4.0f}")
