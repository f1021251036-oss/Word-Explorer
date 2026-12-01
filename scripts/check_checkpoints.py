import subprocess
from collections import deque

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

def is_yellow_road(x, y):
    if x < 0 or x >= W or y < 0 or y >= H:
        return False
    r, g, b = get_rgb(x, y)
    # Bright golden road:
    # R and G are high, B is low, and road is distinct from water/trees
    score = (r + g) - 1.8 * b
    return score > 280 and r > 160 and g > 130

# Let's inspect known waypoints and confirm the continuity
checkpoints = [
    ("Pier Start", 785, 814),
    ("Forest Pier Ramp", 674, 785),
    ("Forest Waterfall", 566, 760),
    ("Forest Village", 476, 733),
    ("Forest Huts", 400, 730),
    ("Forest Watchtower", 250, 696),
    ("Forest West Turn", 224, 650),
    ("Forest Ridge", 209, 580),
    ("Bridge 1 Forest Ramp", 225, 545),
    ("Bridge 1 Over Water", 355, 555),
    ("Bridge 1 Island Ramp", 440, 538),
    ("Island Beach Landing", 500, 518),
    ("Island Beach Center", 580, 485),
    ("Island Boardwalk", 675, 478),
    ("Bridge 2 Island Ramp", 725, 475),
    ("Bridge 2 Arch Over Water", 775, 455),
    ("Bridge 2 Rome Ramp", 825, 465),
    ("Rome Gateway", 880, 485),
    ("Colosseum South 1", 955, 515),
    ("Colosseum South Center", 1080, 535),
    ("Colosseum South East", 1160, 530),
    ("Colosseum East Turn", 1230, 488),
    ("Colosseum East Viaduct 1", 1320, 450),
    ("Colosseum East Viaduct 2", 1315, 360),
    ("Colosseum North Viaduct", 1270, 310),
    ("Mountain Ramp Lower", 1275, 260),
    ("Mountain Switchback Climb", 1220, 215),
    ("Mountain Snowy Ridge 1", 1150, 155),
    ("Mountain Snowy Ridge 2", 1210, 130),
    ("Mountain Pass Descending", 1150, 140),
    ("Mountain Pine Overlook", 1092, 172),
    ("Mountain Waterfall Cliff", 1035, 188),
    ("Bridge 4 Mountain Ramp", 990, 195),
    ("Bridge 4 Arch 1", 910, 205),
    ("Bridge 4 Arch 2", 830, 215),
    ("Bridge 4 Arch 3", 755, 218),
    ("Bridge 4 Cave Ramp", 690, 225),
    ("Cave Island Hill Path", 630, 232),
    ("Cave Cliff Walk", 575, 225),
    ("Cave Glowing Crystal Mouth", 515, 202)
]

for name, x, y in checkpoints:
    # find local peak score within +/- 15
    best_s = -999
    best_x, best_y = x, y
    for dx in range(-15, 16):
        for dy in range(-15, 16):
            r, g, b = get_rgb(x + dx, y + dy)
            s = (r + g) - 1.8 * b
            if s > best_s:
                best_s = s
                best_x = x + dx
                best_y = y + dy
    r, g, b = get_rgb(best_x, best_y)
    print(f"{name:32s}: peak=({best_x:4d},{best_y:4d}), score={best_s:5.0f}, RGB=({r:3d},{g:3d},{b:3d})")
