"""The last seconds: every place after an earthquake. Drawn over the look of Boss Cat.

The rows that the game repeats (the top 20 and the floor from 254) are left alone, and so is the board for the Cloud9 logo.
The desk is wrecked, but its surface and the seven places for trophies stay level.
"""
import math
import numpy as np
from extras import H, W, rect
from pixelkit import Canvas, C, chain, ellipse, polygon, tidy

FLOOR = 254


def paint(cv, m, colour):
    cv.px[m] = C[colour] if colour else 0


def jagged(points, rough, seed):
    """Breaks straight edges into splinters."""
    rng, out = np.random.default_rng(seed), []
    for (a, b), (c, d) in zip(points, points[1:] + points[:1]):
        n = max(1, int(math.hypot(c - a, d - b) / 7))
        for k in range(n):
            q = k / n
            push = rng.uniform(-rough, rough) if k else 0
            out.append((a + (c - a) * q + push, b + (d - b) * q + rng.uniform(-rough, rough) * bool(k)))
    return out


def hole(cv, points, seed, inside=None, rim="red", rough=4):
    """Something broke away. inside: None shows what is behind the wall, or a colour for a hollow."""
    d = polygon(cv.x, cv.y, jagged(points, rough, seed))
    keep = (cv.y > 21) & (cv.y < FLOOR - 1)
    solid = cv.px > 0
    paint(cv, (d < 3.4) & keep & solid, "ink"), paint(cv, (d < 2.2) & (d > 1) & keep & solid, rim)
    paint(cv, (d < 0) & keep, inside)
    return (d < 0) & keep


def bricks(cv, m, x0, y0, w, h, colour, line):
    """The bones of a wall, inside a hollow."""
    yy, xx = np.floor(cv.y - y0), np.floor(cv.x - x0)
    row = yy // h
    paint(cv, m, colour), paint(cv, m & ((yy % h == 0) | ((xx + (row % 2) * w / 2) % w == 0)), line)


def fault(cv, points, wide, core="red", seed=1):
    """A crack one can look into, with the red light of the boss at the bottom of it."""
    rng = np.random.default_rng(seed)
    pts, last = [], points[0]
    for a, b in zip(points, points[1:]):
        n = max(2, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 8))
        for k in range(n):
            pts.append((a[0] + (b[0] - a[0]) * k / n + rng.uniform(-3, 3), a[1] + (b[1] - a[1]) * k / n + rng.uniform(-2, 2)))
        last = b
    pts.append(last)
    n = len(pts)
    radii = [wide * (1 - .75 * k / (n - 1)) for k in range(n)]
    keep = (cv.px > 0) & (cv.y > 21) & (cv.y < FLOOR - 1)
    paint(cv, (chain(cv.x, cv.y, pts, [r + 1.1 for r in radii]) < 0) & keep, "ink")
    if core:
        paint(cv, (chain(cv.x, cv.y, pts, [max(.35, r - .9) for r in radii]) < 0) & keep, core)
    for k in range(2, n - 1, 3):                                        # side branches
        a = rng.uniform(-1, 1) + (0 if k % 2 else math.pi)
        far = (pts[k][0] + 11 * math.cos(a), pts[k][1] + 9 * math.sin(a) + 3)
        paint(cv, (chain(cv.x, cv.y, [pts[k], far], [1, .4]) < 0) & keep, "ink")


def stone(cv, x, y, r, tones, seed):
    rng = np.random.default_rng(seed)
    n = 6
    turn = rng.uniform(0, 1)
    pts = [(x + r * rng.uniform(.8, 1.2) * math.cos((k + turn) / n * math.tau), y + r * .8 * rng.uniform(.75, 1.15) * math.sin((k + turn) / n * math.tau)) for k in range(n)]
    d, up = polygon(cv.x, cv.y, pts), polygon(cv.x, cv.y + r * .5, pts)
    low = cv.y < FLOOR - 1
    paint(cv, (d < 1.1) & low, "ink"), paint(cv, (d < 0) & low, tones[1]), paint(cv, (d < 0) & (up < 0) & low, tones[0])


def rubble(cv, x, wide, high, tones, seed):
    """A heap against the wall. It ends above the floor that repeats."""
    rng = np.random.default_rng(seed)
    for k in range(int(wide / 5)):
        q = rng.uniform(-1, 1)
        top = high * (1 - q * q) * rng.uniform(.2, 1)
        stone(cv, x + q * wide / 2, 250 - top, rng.uniform(3, 6.5) * (1.2 - abs(q) * .5), tones, seed * 50 + k)


def plank(cv, a, b, thick, face, dark):
    d = polygon(cv.x, cv.y, [(a[0], a[1] - thick), (b[0], b[1] - thick), (b[0] + 2, b[1]), (b[0] - 1, b[1] + thick), (a[0], a[1] + thick), (a[0] - 2, a[1])])
    keep = (cv.y > 21) & (cv.y < FLOOR - 1)
    paint(cv, (d < 1.1) & keep, "ink"), paint(cv, (d < 0) & keep, face)
    slope = (b[1] - a[1]) / (b[0] - a[0] or 1)
    paint(cv, (d < 0) & (cv.y - a[1] - (cv.x - a[0]) * slope > 0) & keep, dark)


def shards(cv, cx, cy, hw, hh, tone, seed, n=9):
    """What is left of a pane: teeth of glass round its edge."""
    rng = np.random.default_rng(seed)
    clear = cv.px == 0
    for k in range(n):
        side, q, long, wide = k % 4, rng.uniform(-.9, .9), rng.uniform(.25, .7), rng.uniform(4, 9)
        x, y = ((cx + q * hw, cy - hh - 3), (cx + q * hw, cy + hh + 3), (cx - hw - 3, cy + q * hh), (cx + hw + 3, cy + q * hh))[side]
        ex, ey = x + (cx - x) * long + rng.uniform(-6, 6), y + (cy - y) * long
        a = (x - wide, y) if side < 2 else (x, y - wide)
        b = (x + wide, y) if side < 2 else (x, y + wide)
        d = polygon(cv.x, cv.y, [a, (ex, ey), b])
        paint(cv, (d < 0) & clear, tone[0]), paint(cv, (d < 0) & (d > -1.1) & clear, tone[1])


def room(cv):
    for k, x in enumerate((94, 386)):
        shards(cv, x, 87, 40, 34, ("red_dk", "pink"), 3 + k)
    hole(cv, [(196, 26), (292, 24), (278, 58), (246, 72), (214, 60)], 5, None, "rose")
    hole(cv, [(0, 78), (24, 84), (30, 128), (14, 152), (0, 148)], 6, None, "rose")
    for x, y, r in ((222, 68, 5), (270, 62, 6)):
        stone(cv, x, y, r, ("rose", "red_dk"), x)
    plank(cv, (58, 112), (136, 96), 4, "rose", "red_dk")                # a board that hangs from one nail
    m = hole(cv, [(160, 194), (232, 192), (222, 236), (178, 240)], 8, "coal", "red_dk")
    bricks(cv, m, 0, 194, 14, 7, "coal", "ink")
    fault(cv, [(452, 22), (440, 70), (458, 120), (434, 184)], 3, seed=4), fault(cv, [(320, 192), (344, 222), (330, 250)], 2.6, seed=6), fault(cv, [(150, 24), (166, 90), (152, 150), (170, 192)], 2.4, seed=9)
    for x, w, h, s in ((26, 60, 20, 2), (206, 74, 17, 3), (398, 90, 24, 4)):
        rubble(cv, x, w, h, ("red_dk", "coal"), s)


def aquarium(cv):
    for k, x in enumerate((120, 360)):
        shards(cv, x, 101, 98, 66, ("pink", "white") if k else ("rose", "pink"), 13 + k, 14)
    fault(cv, [(16, 24), (30, 60), (12, 110), (26, 180)], 2.6, seed=3), fault(cv, [(240, 24), (232, 80), (246, 130), (236, 184)], 3, seed=5)
    for x, wide, seed in ((74, 11, 1), (196, 6, 2), (312, 8, 3), (420, 13, 4)):                              # the sea comes in
        rng = np.random.default_rng(seed)
        lean = 2.4 * np.sin(cv.y * .09 + seed)
        m = (np.abs(cv.x - x - lean) < wide * (.6 + (cv.y - 160) / 170)) & (cv.y > 170) & (cv.y < FLOOR - 1)
        paint(cv, m, "rose"), paint(cv, m & (np.abs(cv.x - x - lean) < wide * .55), "red")
        for k in range(3):
            paint(cv, m & (np.abs(cv.x - x - lean - rng.uniform(-.6, .6) * wide) < .7), "pink")
        paint(cv, (ellipse(cv.x, cv.y, x, 249, wide * 2.4, 4.4) < 0) & (cv.y < FLOOR - 1), "pink"), paint(cv, (ellipse(cv.x, cv.y, x, 250, wide * 2, 2.8) < 0) & (cv.y < FLOOR - 1), "white")
    m = hole(cv, [(226, 200), (278, 196), (284, 232), (240, 240)], 8, "coal", "rose")
    bricks(cv, m, 0, 200, 12, 6, "coal", "ink")
    fault(cv, [(120, 198), (138, 220), (126, 250)], 2.4, "ink", 6), fault(cv, [(352, 198), (366, 222), (350, 250)], 2.4, "ink", 7)
    for x, w, h, s in ((256, 60, 16, 3), (150, 44, 12, 5), (376, 50, 14, 6)):
        rubble(cv, x, w, h, ("rose", "red_dk"), s)


def rooftop(cv):
    hole(cv, [(58, 178), (128, 178), (118, 214), (98, 226), (72, 206)], 5, None, "red", 5)                   # gaps in the parapet
    hole(cv, [(356, 178), (412, 178), (400, 206), (376, 212)], 6, None, "red", 5)
    fault(cv, [(206, 194), (222, 222), (208, 252)], 3, seed=4), fault(cv, [(300, 194), (288, 224), (304, 252)], 2.6, seed=6), fault(cv, [(452, 194), (440, 224), (456, 250)], 2.4, seed=8)
    for x, w, h, s in ((92, 92, 24, 2), (254, 60, 14, 3), (384, 76, 20, 4), (470, 24, 10, 7)):
        rubble(cv, x, w, h, ("slate", "coal"), s)
    for a, b in (((84, 238), (96, 196)), ((100, 240), (104, 202)), ((378, 240), (372, 200))):                # bent iron
        paint(cv, (chain(cv.x, cv.y, [a, b, (b[0] + 8, b[1] - 6)], [1.6, 1.4, 1]) < 0) & (cv.y < FLOOR - 1), "ink")
        paint(cv, (chain(cv.x, cv.y, [a, b, (b[0] + 8, b[1] - 6)], [.7, .6, .4]) < 0) & (cv.y < FLOOR - 1), "rose")


def rooftop_sky(cv):
    """Two towers have come down, and smoke stands over the city."""
    rng = np.random.default_rng(3)
    for x, base in ((186, 132), (300, 128), (30, 126)):
        for k in range(9):
            q = k / 8
            cx, cy = x + 26 * q * q + 3 * math.sin(k * 2.1), base - 84 * q
            m = np.hypot((cv.x - cx + W / 2) % W - W / 2, cv.y - cy) < 5 + 11 * q
            paint(cv, m & (cv.y > 30), "coal"), paint(cv, m & (cv.y > 30) & (np.hypot((cv.x - cx - 3 + W / 2) % W - W / 2, cv.y - cy - 3) > 4 + 10 * q), "red_dk")
    for a, b, wide in (((214, 150), (262, 92), 15), ((452, 150), (422, 96), 11)):                             # they lean on each other
        dx, dy = b[0] - a[0], b[1] - a[1]
        n = math.hypot(dx, dy)
        px, py = -dy / n * wide, dx / n * wide
        d = polygon(cv.x, cv.y, [(a[0] - px, a[1] - py), (b[0] - px, b[1] - py), (b[0] - px * .3 + 5, b[1] - py * .3 - 9), (b[0] + px * .4 - 2, b[1] + py * .4 + 3), (b[0] + px, b[1] + py - 6), (a[0] + px, a[1] + py)])
        paint(cv, d < 1.2, "red"), paint(cv, d < 0, "ink")
        for i in range(3):
            for j in range(7):
                u, v = (i - 1) * .55, .12 + j * .12
                if rng.random() < .6:
                    rect(cv, int(a[0] + dx * v + px * u), int(a[1] + dy * v + py * u), 2, 2, "red" if rng.random() < .5 else "coal")


def space(cv):
    for k, x in enumerate((120, 360)):
        shards(cv, x, 72, 92, 34, ("coal", "rose"), 21 + k, 12)
    m = hole(cv, [(212, 114), (270, 118), (262, 160), (236, 172), (206, 150)], 7, "ink", "red")              # torn hull, with its wires out
    for k, (x, long) in enumerate(((216, 20), (228, 32), (244, 26), (256, 36))):
        pts = [(x, 120), (x + 4 * (-1) ** k, 120 + long * .6), (x - 3 * (-1) ** k, 120 + long)]
        paint(cv, chain(cv.x, cv.y, pts, [1.7, 1.7, 1.7]) < 0, "ink"), paint(cv, chain(cv.x, cv.y, pts, [.8, .8, .8]) < 0, ("rose", "deep", "red", "slate")[k])
        paint(cv, np.hypot(cv.x - pts[-1][0], cv.y - pts[-1][1]) < 1.6, "pink")
    fault(cv, [(14, 122), (30, 150), (18, 184)], 2.8, seed=3), fault(cv, [(468, 24), (456, 70), (470, 118), (452, 182)], 3, seed=5), fault(cv, [(238, 24), (246, 60), (236, 112)], 2.6, seed=6)
    for x in (72, 312):                                                 # a console hangs open
        rect(cv, x, 200, 46, 36, "ink")
        for k in range(5):
            paint(cv, (np.abs(cv.y - 206 - k * 6 - 2 * np.sin(cv.x * .3 + k)) < .7) & (cv.x > x + 3) & (cv.x < x + 43), ("rose", "slate", "red")[k % 3])
        plank(cv, (x + 4, 226), (x + 48, 244), 4, "slate", "coal")
    for x, w, h, s in ((30, 56, 14, 2), (206, 80, 18, 3), (430, 70, 18, 4)):
        rubble(cv, x, w, h, ("slate", "coal"), s)


def train(cv):
    for k, x in enumerate((80, 240, 400)):
        shards(cv, x, 78, 54, 34, ("red_dk", "pink"), 31 + k, 10)
    hole(cv, [(142, 28), (182, 24), (178, 90), (166, 128), (150, 84)], 5, None, "rose")
    hole(cv, [(458, 120), (480, 112), (480, 172), (462, 176)], 6, None, "rose")
    plank(cv, (302, 32), (336, 128), 4, "rose", "red_dk")               # a post that came loose
    fault(cv, [(20, 126), (34, 154), (16, 184)], 2.6, seed=3), fault(cv, [(260, 124), (246, 150), (266, 184)], 2.6, seed=5)
    m = hole(cv, [(176, 198), (250, 194), (240, 236), (190, 240)], 8, "ink", "red")
    paint(cv, m & (np.abs(cv.y - 228) < 2), "slate"), paint(cv, m & (np.floor(cv.x) % 16 < 5) & (cv.y > 230), "coal")      # the rails below
    fault(cv, [(92, 194), (108, 222), (94, 250)], 2.6, seed=7), fault(cv, [(376, 194), (360, 222), (380, 250)], 2.8, seed=8)
    for x, w, h, s in ((58, 60, 15, 2), (300, 70, 18, 3), (440, 66, 22, 4)):
        rubble(cv, x, w, h, ("red_dk", "coal"), s)


def arena(cv, teams):
    old = cv.px.copy()
    if teams:                                                           # the big screen has lost a cable
        paint(cv, (np.abs(cv.x - 240) < 102) & (cv.y < 68), None)
        a = .085
        u, v = (cv.x - 143) * math.cos(a) + (cv.y - 14) * math.sin(a), -(cv.x - 143) * math.sin(a) + (cv.y - 14) * math.cos(a)
        box = lambda m: (u > m) & (u < 194 - m) & (v > m) & (v < 50 - m)
        paint(cv, box(-3), "ink"), paint(cv, box(-2), "red"), paint(cv, box(0), "ink"), paint(cv, box(1), "red_dk")
        paint(cv, box(1) & (np.floor(v) % 4 == 0), "coal"), paint(cv, box(1) & (np.abs(u - 60 - v * .7) < 13), "coal"), paint(cv, box(1) & (u > 150) & (np.floor(u) % 5 < 2), "ink")
        for k, b in enumerate((.3, 1.2, 2.2, 3.4, 4.6, 5.5)):           # shattered from one point
            pts = [(138, 28), (138 + 22 * math.cos(b), 28 + 12 * math.sin(b)), (138 + 60 * math.cos(b + .16), 28 + 30 * math.sin(b + .16))]
            line = chain(u, v, pts, [1.4, 1, .6])
            paint(cv, (line < .8) & box(1), "ink"), paint(cv, (line < -.2) & box(1), "pink")
        paint(cv, (chain(cv.x, cv.y, [(150, 0), (150, 13)], [1.4, 1.4]) < 0), "ink")
        for x0, y0, x1 in ((330, 0, 344), (330, 0, 330)):               # its other cable swings free
            paint(cv, chain(cv.x, cv.y, [(x0, y0), (x1 - 4, 9), (x1, 20)], [1, .9, .7]) < 0, "ink")
        board = (np.abs(cv.x - 420) < 29) & (np.abs(cv.y - 35) < 29)
        cv.px[board] = old[board]
    fault(cv, [(18, 124), (34, 150), (20, 182)], 2.6, seed=3), fault(cv, [(212, 124), (228, 152), (214, 183)], 3, seed=4), fault(cv, [(452, 124), (438, 154), (456, 183)], 2.8, seed=5)
    m = hole(cv, [(84, 196), (150, 194), (142, 236), (96, 240)], 8, "ink", "red")
    paint(cv, m & ((np.abs((cv.x + cv.y) % 22 - 11) < 1.2) | (np.abs((cv.x - cv.y) % 22 - 11) < 1.2)), "slate")             # the frame under the stage
    m = hole(cv, [(332, 198), (392, 194), (386, 234), (346, 238)], 9, "ink", "red")
    paint(cv, m & ((np.abs((cv.x + cv.y) % 22 - 11) < 1.2) | (np.abs((cv.x - cv.y) % 22 - 11) < 1.2)), "slate")
    fault(cv, [(232, 194), (250, 222), (236, 250)], 2.8, seed=7)
    for x, w, h, s in ((36, 50, 14, 2), (118, 70, 14, 5), (290, 56, 15, 3), (440, 70, 20, 4)):
        rubble(cv, x, w, h, ("slate", "coal"), s)


def desk(cv):
    """440 x 36. Broken off at both ends, split between the trophies, and one leg has gone."""
    spots = [46 + k * 58 for k in range(7)]
    left = polygon(cv.x, cv.y, [(-9, -2), (13, -2), (8, 3), (14, 6), (6, 9), (11, 15), (-9, 15)])
    right = polygon(cv.x, cv.y, [(449, -2), (428, -2), (432, 3), (425, 6), (434, 9), (428, 15), (449, 15)])
    for d in (left, right):
        paint(cv, d < 1.1, "ink"), paint(cv, (d < 0), None)
    paint(cv, (np.abs(cv.x - 220) < 24) & (cv.y > 13), None)            # the middle leg
    for x, y, long in ((214, 13, 9), (221, 13, 14), (227, 13, 7)):      # only splinters of it are left
        d = polygon(cv.x, cv.y, [(x - 3, y - 1), (x + 3, y - 1), (x + 1, y + long)])
        paint(cv, d < .9, "ink"), paint(cv, d < -.4, "slate")
    for k, (a, b) in enumerate(zip(spots, spots[1:])):                  # splits, always between two trophies
        x = (a + b) / 2 + (-3, 4, -2, 3, -4, 2)[k]
        s = -1 if k % 2 else 1
        pts = [(x, -1), (x + 3 * s, 4), (x - 2 * s, 8), (x + 2 * s, 14)]
        paint(cv, (chain(cv.x, cv.y, pts, [2.2, 1.9, 1.7, 2.6]) < 0) & (cv.px > 0), "ink"), paint(cv, (chain(cv.x, cv.y, pts, [.9, .8, .6, .9]) < 0) & (cv.px > 0), "red")
        if k in (0, 3, 5):                                              # and a bite out of the edge
            bite = polygon(cv.x, cv.y, [(x - 12, 14), (x - 7, 8), (x - 1, 10), (x + 5, 6), (x + 13, 14)])
            paint(cv, (bite < 1) & (cv.px > 0), "ink"), paint(cv, (bite < 0), None)
    paint(cv, (chain(cv.x, cv.y, [(48, 14), (43, 22), (50, 30)], [1.4, 1, .6]) < 0) & (cv.px > 0), "red")
    return cv


# ---------- the shock itself ----------
AIR = (240, 200)


def shock(i, n):
    """Stones and dust come down in front of the wall."""
    cv = Canvas(*AIR)
    rng = np.random.default_rng(8)
    q = i / (n - 1)
    near = lambda x: (cv.x - x + AIR[0] / 2) % AIR[0] - AIR[0] / 2      # joins itself sideways
    puffs = np.full(cv.x.shape, 99.)
    for k in range(18):
        x, start, big = k * 13.4, rng.uniform(0, .25), rng.uniform(9, 17)
        p = np.clip((q - start) / (1 - start), 0, 1)
        size = big * math.sin(math.pi * min(1, p * 1.05) ** .7) if p > 0 else 0
        puffs = np.minimum(puffs, np.hypot(near(x + 5 * math.sin(k)), (cv.y - (14 + (k * 53 % 150) + 34 * p)) * 1.1) - size) if size > .5 else puffs
    m = tidy(puffs < 0)
    paint(cv, m, "red_dk"), paint(cv, m & (puffs < -2.6), "rose"), paint(cv, m & (puffs < -7), "pink")
    for k in range(15):
        x, start, r = rng.uniform(0, AIR[0]), rng.uniform(0, .45), rng.uniform(2, 5)
        p = (q - start) * 1.7
        y = -8 + 210 * p * p + 60 * p
        if p > 0 and y < AIR[1] + 8:
            turn = p * 5 + k
            pts = [(r * rng.uniform(.8, 1.2) * math.cos(turn + a * 1.257), r * rng.uniform(.7, 1.1) * math.sin(turn + a * 1.257)) for a in range(5)]
            d = polygon(near(x), cv.y - y, pts)
            paint(cv, d < 1, "ink"), paint(cv, d < 0, "slate"), paint(cv, (d < 0) & (near(x) + cv.y - y < -r * .3), "deep")
    return cv


def crumbs(i, n):
    """After it: thin threads of dust that never stop."""
    cv = Canvas(*AIR)
    for k in range(9):
        x, off = (k * 71 + 20) % AIR[0], k * .37
        for j in range(5):
            p = (i / n + off + j / 5) % 1
            y = 4 + 192 * ((p + j) % 5) / 5 if False else 4 + 192 * p ** 1.4
            rect(cv, int(x + 2 * math.sin(k + j)), int(y), 1 + (j == 0), 1 + (j < 2), ("rose", "red_dk", "pink")[(k + j) % 3])
    return cv


def sheets():
    yield "aftershock", *AIR, 8, {"burst": [shock(i, 16) for i in range(16)], "dust": [crumbs(i, 16) for i in range(16)]}, ["dust"]
