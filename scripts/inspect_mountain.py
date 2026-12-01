import subprocess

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

# Let's scan a grid around the mountain (x: 1000 to 1400, y: 100 to 300)
# and find all yellow road pixels (score > 300)
yellow_pts = []
for y in range(120, 300, 4):
    for x in range(1000, 1360, 4):
        s = road_score(x, y)
        if s > 350:
            yellow_pts.append((x, y, s))

print(f"Found {len(yellow_pts)} yellow points on mountain")
# Group by x in slices to see the road profile
for x_slice in range(1000, 1360, 40):
    pts = [p for p in yellow_pts if x_slice <= p[0] < x_slice + 40]
    ys = [p[1] for p in pts]
    if ys:
        print(f"X: {x_slice}-{x_slice+40}: Y range {min(ys)} - {max(ys)}, count={len(pts)}")
