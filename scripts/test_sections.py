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

def build_curve(ctrl, density=40):
    extended = [ctrl[0]] + ctrl + [ctrl[-1]]
    curve = []
    for i in range(len(ctrl) - 1):
        curve.extend(catmull_rom_spline(extended[i], extended[i+1], extended[i+2], extended[i+3], n_points=density))
    curve.append(ctrl[-1])
    return curve

def arc_sample(curve, n=10, margin_start=0.03, margin_end=0.03):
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

# Control points for the 5 island sections
forest = [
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
    (475, 520)
]

island = [
    (480, 520),
    (525, 515),
    (565, 495),
    (615, 475),
    (670, 475),
    (725, 475),
    (775, 455),
    (825, 465),
    (865, 480)
]

rome = [
    (880, 488),
    (934, 506),
    (1013, 526),
    (1080, 535),
    (1160, 530),
    (1225, 485),
    (1270, 425),
    (1291, 368),
    (1285, 330),
    (1252, 283),
    (1265, 268),
    (1305, 255)
]

mountain = [
    (1324, 246),
    (1326, 195),
    (1270, 195),
    (1210, 170),
    (1150, 155),
    (1094, 172),
    (1035, 188),
    (990, 195),
    (910, 205),
    (845, 215)
]

cave = [
    (835, 215),
    (770, 220),
    (710, 222),
    (660, 230),
    (615, 232),
    (580, 226),
    (550, 215),
    (530, 205),
    (515, 202)
]

all_pts = []
for sec_idx, (sec_name, ctrl) in enumerate([("Forest", forest), ("Island", island), ("Rome", rome), ("Mountain", mountain), ("Cave", cave)], 1):
    crv = build_curve(ctrl, density=50)
    samps = arc_sample(crv, n=10, margin_start=0.03, margin_end=0.03)
    for l_idx, (x, y) in enumerate(samps, 1):
        # Peak search for golden road
        best_s = -999
        best_x, best_y = x, y
        for dx in range(-15, 16):
            for dy in range(-15, 16):
                s = road_score(x + dx, y + dy)
                if s > best_s:
                    best_s = s
                    best_x = x + dx
                    best_y = y + dy
        all_pts.append((sec_idx, l_idx, best_x, best_y, best_s))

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
print(f"Nodes with road score < 200: {len(low_score)}")
