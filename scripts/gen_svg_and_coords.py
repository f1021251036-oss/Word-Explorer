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

# 5 sections carefully tuned:
# Section 1: Forest (Pier to Island bridge landing) - length ~780px
# 10 levels spaced ~75px
s1 = [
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
    (440, 540)
]

# Section 2: Island (Landing to Rome bridge landing) - length ~540px
# 10 levels spaced ~55px
s2 = [
    (465, 530),
    (515, 510),
    (565, 485),
    (615, 475),
    (670, 475),
    (725, 475),
    (771, 450),
    (825, 460),
    (875, 480)
]

# Section 3: Rome (Rome entry around Colosseum to Mountain bridge) - length ~580px
# 10 levels spaced ~58px
s3 = [
    (895, 490),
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
    (1310, 252)
]

# Section 4: Mountain (Landing up switchback over snowy pass down to overlook) - length ~520px
# 10 levels spaced ~54px
s4 = [
    (1324, 246),
    (1335, 195),
    (1290, 155),
    (1222, 125),
    (1155, 142),
    (1094, 172),
    (1035, 188),
    (980, 185)
]

# Section 5: Cave (Across Bridge 4 to Cave island and into glowing cave) - length ~560px
# 10 levels spaced ~56px
s5 = [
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

def catmull_rom_spline(P0, P1, P2, P3, n_points=80):
    pts = []
    for i in range(n_points):
        t = i / float(n_points)
        t2 = t * t
        t3 = t2 * t
        x = 0.5 * ((2 * P1[0]) + (-P0[0] + P2[0]) * t + (2 * P0[0] - 5 * P1[0] + 4 * P2[0] - P3[0]) * t2 + (-P0[0] + 3 * P1[0] - 3 * P2[0] + P3[0]) * t3)
        y = 0.5 * ((2 * P1[1]) + (-P0[1] + P2[1]) * t + (2 * P0[1] - 5 * P1[1] + 4 * P2[1] - P3[1]) * t2 + (-P0[1] + 3 * P1[1] - 3 * P2[1] + P3[1]) * t3)
        pts.append((x, y))
    return pts

def build_curve(ctrl, density=80):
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

# Process each section
sections = [s1, s2, s3, s4, s5]
margins = [(0.02, 0.02), (0.02, 0.02), (0.02, 0.02), (0.02, 0.02), (0.02, 0.02)]

all_50_levels = []
all_curves = []

for sec_idx, (ctrl, (ms, me)) in enumerate(zip(sections, margins), 1):
    crv = build_curve(ctrl, density=100)
    all_curves.append(crv)
    samps = sample_levels(crv, n=10, m_start=ms, m_end=me)
    for l_idx, (x, y) in enumerate(samps, 1):
        # find peak road score in +/- 4px
        best_s = -999
        best_x, best_y = x, y
        for dx in range(-4, 5):
            for dy in range(-4, 5):
                s = road_score(x + dx, y + dy)
                if s > best_s:
                    best_s = s
                    best_x = x + dx
                    best_y = y + dy
        all_50_levels.append((sec_idx, l_idx, round(best_x, 1), round(best_y, 1), best_s))

# Convert full curves into SVG path data
svg_segments = []
for crv in all_curves:
    # Downsample curve to every 5th point for compact SVG path
    downsampled = crv[::4] + [crv[-1]]
    d = f"M {downsampled[0][0]:.1f} {downsampled[0][1]:.1f}"
    for pt in downsampled[1:]:
        d += f" L {pt[0]:.1f} {pt[1]:.1f}"
    svg_segments.append(d)

full_svg_path = " ".join(svg_segments)
print(f"SVG path length: {len(full_svg_path)} characters")
print(f"Generated {len(all_50_levels)} levels")
