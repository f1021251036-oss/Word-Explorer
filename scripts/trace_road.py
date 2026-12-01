import subprocess

cmd = ['ffmpeg', '-v', 'quiet', '-i', 'public/assets/world-map.png', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
raw = p.stdout.read()
p.wait()

W = 1672
H = 941

def get_rgb(x, y):
    if x < 0 or x >= W or y < 0 or y >= H:
        return (0, 0, 0)
    idx = (y * W + x) * 3
    return (raw[idx], raw[idx+1], raw[idx+2])

def road_score(x, y):
    if x < 0 or x >= W or y < 0 or y >= H:
        return -999
    r, g, b = get_rgb(x, y)
    return (r + g) - 1.8 * b

candidates = [
    # Forest Island
    ("Pier start", 760, 835),
    ("Pier ramp", 680, 800),
    ("Forest lower 1", 580, 770),
    ("Forest lower 2", 480, 748),
    ("Forest village", 390, 735),
    ("Forest hut curve", 310, 725),
    ("Tower south", 250, 705),
    ("Tower west curve", 215, 650),
    ("Forest ridge turn", 222, 580),
    ("Bridge 1 start", 260, 545),
    ("Bridge 1 middle", 370, 540),
    ("Bridge 1 landing", 470, 520),

    # Island 2
    ("Island beach 1", 520, 515),
    ("Island beach 2", 580, 500),
    ("Island beach 3", 640, 485),
    ("Bridge 2 ramp", 710, 465),
    ("Bridge 2 arch", 765, 465),
    ("Bridge 2 landing", 825, 475),

    # Rome
    ("Rome entry", 870, 490),
    ("Rome south 1", 930, 515),
    ("Rome south 2", 1000, 535),
    ("Rome south 3", 1080, 545),
    ("Rome south-east", 1160, 538),
    ("Rome east curve", 1240, 500),
    ("Rome east turn", 1295, 435),
    ("Rome north-east", 1305, 375),
    ("Rome north loop", 1275, 325),
    ("Rome north descent", 1238, 298),
    ("Rome north turn to ramp", 1255, 275),
    ("Bridge 3 start", 1290, 268),

    # Mountain
    ("Mountain lower ramp", 1320, 255),
    ("Mountain switchback turn", 1310, 215),
    ("Mountain ridge", 1260, 185),
    ("Mountain snowy peak pass", 1165, 138),
    ("Mountain snowy slope", 1090, 168),
    ("Mountain waterfall cliff", 1025, 202),
    ("Bridge 4 start", 990, 208),
    ("Bridge 4 middle", 880, 215),
    ("Bridge 4 west", 770, 222),
    ("Bridge 4 landing", 715, 220),

    # Cave
    ("Cave approach 1", 660, 218),
    ("Cave approach 2", 605, 210),
    ("Cave entrance", 555, 202),
    ("Cave glowing blue inside", 535, 195)
]

for name, x, y in candidates:
    best_s = -999
    best_x, best_y = x, y
    for dx in range(-25, 26):
        for dy in range(-25, 26):
            s = road_score(x + dx, y + dy)
            if s > best_s:
                best_s = s
                best_x = x + dx
                best_y = y + dy
    r, g, b = get_rgb(best_x, best_y)
    print(f"{name:30s}: init=({x:4d},{y:4d}) -> peak=({best_x:4d},{best_y:4d}), score={best_s:5.0f}, RGB=({r:3d},{g:3d},{b:3d})")
