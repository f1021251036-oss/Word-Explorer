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

# Print ASCII map of yellow road pixels (score > 350) for X in [950, 1350], Y in [100, 300]
print("ASCII map of yellow road on Mountain:")
for y in range(110, 270, 6):
    row = []
    for x in range(980, 1350, 8):
        s = road_score(x, y)
        if s > 350:
            row.append('#')
        elif s > 250:
            row.append('.')
        else:
            row.append(' ')
    line = "".join(row)
    if '#' in line or '.' in line:
        print(f"Y={y:3d}: {line}")
