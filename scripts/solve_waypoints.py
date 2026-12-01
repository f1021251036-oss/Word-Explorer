import subprocess
import math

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

# Catmull-Rom spline interpolation
def catmull_rom_spline(P0, P1, P2, P3, n_points=100):
    points = []
    for i in range(n_points):
        t = i / float(n_points)
        t2 = t * t
        t3 = t2 * t
        
        x = 0.5 * ((2 * P1[0]) +
                   (-P0[0] + P2[0]) * t +
                   (2 * P0[0] - 5 * P1[0] + 4 * P2[0] - P3[0]) * t2 +
                   (-P0[0] + 3 * P1[0] - 3 * P2[0] + P3[0]) * t3)
        y = 0.5 * ((2 * P1[1]) +
                   (-P0[1] + P2[1]) * t +
                   (2 * P0[1] - 5 * P1[1] + 4 * P2[1] - P3[1]) * t2 +
                   (-P0[1] + 3 * P1[1] - 3 * P2[1] + P3[1]) * t3)
        points.append((x, y))
    return points

def sample_spline_path(control_points, density=20):
    # Repeat start and end for Catmull-Rom clamping
    extended = [control_points[0]] + control_points + [control_points[-1]]
    curve = []
    for i in range(len(control_points) - 1):
        segment = catmull_rom_spline(extended[i], extended[i+1], extended[i+2], extended[i+3], n_points=density)
        curve.extend(segment)
    curve.append(control_points[-1])
    return curve

def arc_length_samples(curve, n_samples=10, margin_start=0.04, margin_end=0.04):
    # Calculate cumulative distance
    dists = [0.0]
    for i in range(1, len(curve)):
        dx = curve[i][0] - curve[i-1][0]
        dy = curve[i][1] - curve[i-1][1]
        dists.append(dists[-1] + math.hypot(dx, dy))
    total_dist = dists[-1]
    
    start_d = total_dist * margin_start
    end_d = total_dist * (1.0 - margin_end)
    step = (end_d - start_d) / (n_samples - 1)
    
    samples = []
    current_idx = 0
    for s in range(n_samples):
        target_d = start_d + s * step
        while current_idx < len(dists) - 1 and dists[current_idx + 1] < target_d:
            current_idx += 1
        # Linear interpolate between current_idx and current_idx+1
        d0 = dists[current_idx]
        d1 = dists[current_idx + 1] if current_idx + 1 < len(dists) else d0 + 1e-6
        t = (target_d - d0) / max(d1 - d0, 1e-6)
        p0 = curve[current_idx]
        p1 = curve[current_idx + 1] if current_idx + 1 < len(curve) else p0
        x = p0[0] + t * (p1[0] - p0[0])
        y = p0[1] + t * (p1[1] - p0[1])
        samples.append((x, y))
    return samples

# Let's define the 5 sections
# Section 1: Forest (1-1 to 1-10)
# From pier bottom right up to bridge landing at Island
forest_ctrl = [
    (785, 814),
    (658, 776),
    (566, 760),
    (476, 733),
    (400, 730),
    (332, 701),
    (250, 696),
    (224, 659),
    (209, 580),
    (222, 550),
    (270, 541),
    (348, 555),
    (420, 545),
    (465, 528)
]

# Section 2: Island (2-1 to 2-10)
# From beach path through bridge 2 into Rome entrance
island_ctrl = [
    (490, 520),
    (535, 510),
    (575, 485),
    (615, 475),
    (660, 475),
    (705, 482),
    (765, 458),
    (815, 460),
    (850, 470)
]

# Section 3: Rome (3-1 to 3-10)
# Wrapping Colosseum south, east, north to Bridge 3 ramp
rome_ctrl = [
    (885, 485),
    (934, 506),
    (1013, 526),
    (1070, 533),
    (1165, 528),
    (1225, 485),
    (1270, 425),
    (1291, 368),
    (1285, 330),
    (1252, 283),
    (1265, 268),
    (1300, 255)
]

# Section 4: Mountain (4-1 to 4-10)
# Climbing switchback, snowy peak, descending waterfall cliff to bridge 4
mountain_ctrl = [
    (1324, 246),
    (1326, 195),
    (1270, 195),
    (1210, 170),
    (1150, 155),
    (1094, 172),
    (1035, 188),
    (990, 195),
    (910, 205),
    (830, 215),
    (755, 218),
    (725, 215)
]

# Section 5: Cave (5-1 to 5-10)
# Landing on cave island, along path into glowing cave
cave_ctrl = [
    (710, 220),
    (670, 235),
    (635, 235),
    (600, 230),
    (575, 225),
    (550, 215),
    (530, 205),
    (515, 202)
]

sections = [
    ("Forest", forest_ctrl, 10, 0.03, 0.04),
    ("Island", island_ctrl, 10, 0.04, 0.04),
    ("Rome", rome_ctrl, 10, 0.03, 0.03),
    ("Mountain", mountain_ctrl, 10, 0.03, 0.03),
    ("Cave", cave_ctrl, 10, 0.04, 0.04)
]

all_levels = []
stage_idx = 1
for name, ctrl, count, ms, me in sections:
    curve = sample_spline_path(ctrl, density=50)
    samples = arc_length_samples(curve, n_samples=count, margin_start=ms, margin_end=me)
    for lvl_idx, (x, y) in enumerate(samples, 1):
        # find peak yellow within 10px
        best_s = -999
        best_x, best_y = x, y
        for dx in range(-12, 13):
            for dy in range(-12, 13):
                s = road_score(x + dx, y + dy)
                if s > best_s:
                    best_s = s
                    best_x = x + dx
                    best_y = y + dy
        all_levels.append((stage_idx, lvl_idx, best_x, best_y, best_s))
    stage_idx += 1

min_dist = 9999
min_pair = None
for i in range(len(all_levels) - 1):
    curr = all_levels[i]
    nxt = all_levels[i+1]
    d = math.hypot(nxt[2] - curr[2], nxt[3] - curr[3])
    pct = (d / W) * 100.0
    if d < min_dist:
        min_dist = d
        min_pair = (curr[0], curr[1], nxt[0], nxt[1], d, pct)

print(f"Total levels generated: {len(all_levels)}")
print(f"Min adjacent distance: {min_dist:.1f}px ({min_dist/W*100:.2f}%) at {min_pair}")
threshold = 0.032 * W
print(f"Target threshold >= {threshold:.1f}px (3.2%)")

low_score_count = 0
for s, l, x, y, score in all_levels:
    r, g, b = get_rgb(x, y)
    if score < 150:
        print(f"WARNING: Level {s}-{l} low road score: ({x},{y}) score={score} RGB={r,g,b}")
        low_score_count += 1
if low_score_count == 0:
    print("ALL 50 NODES HAVE STRONG YELLOW ROAD SCORES!")
