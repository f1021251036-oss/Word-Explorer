import subprocess, math

cmd = ['ffmpeg', '-v', 'quiet', '-i', 'public/assets/world-map.png', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
raw = p.stdout.read()
p.wait()

W = 1672
H = 941

# Full continuous golden road control points from start of Forest pier to inside Cave:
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
    points = []
    for i in range(n_points):
        t = i / float(n_points)
        t2 = t * t
        t3 = t2 * t
        x = 0.5 * ((2 * P1[0]) + (-P0[0] + P2[0]) * t + (2 * P0[0] - 5 * P1[0] + 4 * P2[0] - P3[0]) * t2 + (-P0[0] + 3 * P1[0] - 3 * P2[0] + P3[0]) * t3)
        y = 0.5 * ((2 * P1[1]) + (-P0[1] + P2[1]) * t + (2 * P0[1] - 5 * P1[1] + 4 * P2[1] - P3[1]) * t2 + (-P0[1] + 3 * P1[1] - 3 * P2[1] + P3[1]) * t3)
        points.append((x, y))
    return points

extended = [full_road[0]] + full_road + [full_road[-1]]
curve = []
for i in range(len(full_road) - 1):
    curve.extend(catmull_rom_spline(extended[i], extended[i+1], extended[i+2], extended[i+3], n_points=40))
curve.append(full_road[-1])

# Calculate total length
total_len = 0.0
for i in range(1, len(curve)):
    total_len += math.hypot(curve[i][0] - curve[i-1][0], curve[i][1] - curve[i-1][1])

print(f"Total road curve length: {total_len:.1f}px")
print(f"If divided into 50 levels across the whole road: avg spacing = {total_len / 49:.1f}px")
print(f"Required min spacing: 3.2% of 1672 = {0.032 * 1672:.1f}px")
