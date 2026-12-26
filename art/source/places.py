"""The other places the cat plays in. Same grid, palette and measurements as the first room.

Every place is four layers: _back (furthest away), _wall (with clear holes), _shelf, and _top (a small loop that hangs
from the top edge). All of them repeat sideways every 480 pixels. The game repeats the top 20 rows upwards and
the last 16 rows downwards, so those rows must join themselves.
Things in the background have no dark outline. That is kept for what the player should look at.
"""
import math
import numpy as np
from extras import H, W, rect
from pixelkit import Canvas, C, blend, capsule, chain, ellipse, grow, polygon, tidy

TAU = math.tau
NAMES = ("aquarium", "rooftop", "space", "train", "arena")
FLOOR = 254


def wrap(x, centre):
    """Sideways distance from centre, the short way round the 480 pixel picture."""
    return (x - centre + W / 2) % W - W / 2


def paint(cv, m, colour):
    cv.px[m] = C[colour] if colour else 0


def bands(cv, steps, x0=0, x1=W):
    """Flat colours that change through three rows of ordered dots instead of a blur. steps: (from y, colour)."""
    for (y, c), (_, before) in zip(steps, [(0, steps[0][1])] + steps[:-1]):
        paint(cv, (cv.y > y) & (cv.x > x0) & (cv.x < x1), c)
        xx, yy = np.floor(cv.x), np.floor(cv.y)
        for k, every in ((0, 2), (1, 2), (2, 4), (3, 4)):
            paint(cv, (yy == y + k) & ((xx + 2 * (k // 2) * (k % 2) + k % 2) % every == 0) & (xx >= x0) & (xx < x1), before)


def plate(cv, x, y, w, h, face, light, dark):
    rect(cv, x, y, w, h, face), rect(cv, x, y, w, 1, light), rect(cv, x, y, 1, h, light)
    rect(cv, x, y + h - 1, w, 1, dark), rect(cv, x + w - 1, y, 1, h, dark)


def rounded(cv, cx, cy, hw, hh, r):
    dx, dy = np.abs(wrap(cv.x, cx)) - hw + r, np.abs(cv.y - cy) - hh + r
    return np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - r


def frame(cv, d, face, light, dark, wide=5):
    """A window frame round a clear hole, lit from the upper left. d is the distance to the hole's edge."""
    gy, gx = np.gradient(d)
    lit = -(gx * .6 + gy * .8)
    paint(cv, d < wide + 1, "ink")
    paint(cv, d < wide, face), paint(cv, (d < wide) & (d > wide - 1.6) & (lit > .3), light), paint(cv, (d < wide) & (lit < -.35), dark)
    paint(cv, d < 1, "ink")
    paint(cv, d < 0, None)


SPOTS = [46 + k * 58 for k in range(7)]      # the seven places on the shelf


def ledge(face, side, low, brackets, mat, trim=None):
    """440 x 36. The surface trophies stand on is row 0, the same on every shelf."""
    cv = Canvas(440, 36)
    for cx in (48, 220, 392):
        brackets(cv, cx)
    rect(cv, 0, 0, 440, 13, "ink"), rect(cv, 1, 1, 438, 11, face), rect(cv, 1, 6, 438, 6, side), rect(cv, 1, 10, 438, 2, low)
    if trim:
        trim(cv)
    for x in SPOTS:                                                     # a mat under each trophy, so it belongs to this desk
        rect(cv, x - 15, 1, 30, 2, mat), rect(cv, x - 14, 3, 28, 1, low)
    return cv


# ---------- aquarium: a big window into the sea ----------
def weed(cv, x, base, tall, colour, lean):
    for k in range(int(tall)):
        cx = x + lean * math.sin(k / 7) * (k / tall) * 4
        wide = 2.4 * (1 - k / tall) + .8
        paint(cv, (np.floor(cv.y) == base - k) & (np.abs(wrap(cv.x, cx)) < wide), colour)


def aquarium_back():
    cv = Canvas(W, H)
    bands(cv, [(0, "blue_lt"), (58, "blue"), (98, "blue_dk")])
    for x, wide in ((40, 13), (118, 8), (205, 15), (300, 9), (372, 14), (452, 7)):      # light falls in from the surface
        ray = (np.abs(wrap(cv.x, x - (cv.y - 30) * .38)) < wide * (.6 + cv.y / 260)) & (cv.y < 128)
        for a, b in (("blue_dk", "blue"), ("blue", "blue_lt"), ("blue_lt", "sky")):
            paint(cv, ray & (cv.px == C[a]) & (cv.y < 114 - wide), b) if a != "blue_lt" else paint(cv, ray & (cv.px == C[a]) & (cv.y < 58), b)
    ground = 158 - 9 * np.sin(cv.x / W * TAU * 2 + 1) - 5 * np.sin(cv.x / W * TAU * 5)
    paint(cv, cv.y > ground, "navy")
    for x, y, r in ((30, 158, 15), (52, 164, 12), (262, 160, 17), (286, 166, 12), (420, 162, 14)):
        paint(cv, np.hypot(wrap(cv.x, x), (cv.y - y) * 1.25) < r, "navy")
    for x, tall, lean in ((80, 46, 1), (87, 32, -1), (150, 26, 1), (178, 52, -1), (186, 36, 1), (318, 40, 1), (326, 54, -1), (382, 28, 1), (448, 44, -1), (456, 30, 1)):
        weed(cv, x, 172, tall, "navy", lean)
    for x, y in ((112, 150), (228, 154), (350, 152), (470, 156)):      # branching coral
        for a in (-1.0, -.45, .1, .6, 1.1):
            paint(cv, capsule(wrap(cv.x, x), cv.y, 0, y + 16, 15 * math.sin(a), y + 2 - 9 * math.cos(a), 2.0, 1.4) < 0, "navy")
    return cv


def aquarium_wall():
    cv = Canvas(W, H)
    rect(cv, 0, 0, W, H, "blue_dk")
    for x in range(0, W, 24):
        rect(cv, x, 0, 1, 190, "blue")
    rect(cv, 0, 184, W, 70, "blue")
    for r, y in enumerate(range(184, 246, 10)):                         # small wall tiles
        rect(cv, 0, y, W, 1, "blue_dk")
        for x in range((r % 2) * 10, W, 20):
            rect(cv, x, y, 1, 10, "blue_dk")
    wave = 190 + 2.4 * np.sin(cv.x / 480 * TAU * 20)
    paint(cv, np.abs(cv.y - wave) < 4.6, "ink"), paint(cv, np.abs(cv.y - wave) < 3.6, "white"), paint(cv, (cv.y - wave < 3.6) & (cv.y - wave > 1), "sky")
    for c in (120, 360):
        d = rounded(cv, c, 101, 104, 73, 24)
        frame(cv, d, "white", "white", "shade", 6)
        for a in (-1, 1):                                               # glints on the glass
            g = np.abs(wrap(cv.x, c + a * 70) + (cv.y - 60) * .8)
            paint(cv, (d < -6) & (np.abs(cv.y - 60) < 13) & (g < .7), "sky")
            paint(cv, (d < -6) & (np.abs(cv.y - 64) < 8) & (np.abs(g - 5) < .7) & (wrap(cv.x, c + a * 70) + (cv.y - 60) * .8 > 0), "sky")
    rect(cv, 0, 245, W, 1, "ink"), rect(cv, 0, 246, W, 4, "white"), rect(cv, 0, 250, W, 1, "shade"), rect(cv, 0, 251, W, 1, "ink")
    rect(cv, 0, 252, W, 18, "navy")
    for x in range(0, W, 48):                                           # wet floor tiles
        rect(cv, x, 252, 1, 18, "blue_dk"), rect(cv, x + 24, 262, 1, 8, "blue_dk"), rect(cv, x + 24, 252, 1, 2, "blue_dk")
        rect(cv, x + 8, 258, 9, 1, "blue_dk"), rect(cv, x + 34, 266, 7, 1, "blue_dk")
    rect(cv, 0, 254, W, 1, "blue_dk"), rect(cv, 0, 262, W, 1, "blue_dk")
    return cv


def aquarium_shelf():
    def shell(cv, cx):
        d = np.maximum(np.hypot(cv.x - cx, cv.y - 10) - 13, 9 - cv.y)
        m = tidy(d < 0)
        paint(cv, grow(m) & ~m, "ink"), paint(cv, m, "white")
        a = np.arctan2(cv.x - cx, cv.y - 6)
        paint(cv, m & (np.abs((a / .42) % 1 - .5) > .36), "deep"), paint(cv, m & (cv.x > cx + 4) & (cv.px == C["white"]), "shade")
    return ledge("white", "shade", "deep", shell, "blue_lt")


def swimmer(kind, i, n):
    """Quiet shapes far behind the glass."""
    cv = Canvas(64, 32)
    t = TAU * i / n
    if kind == "school":
        for x, y in ((12, 9), (26, 5), (24, 16), (39, 11), (38, 22), (52, 16), (12, 22)):
            y += .8 * math.sin(t + x)
            paint(cv, ellipse(cv.x, cv.y, x, y, 4.2, 2.1) < 0, "sky")
            s = math.sin(t * 2 + x) * .8
            paint(cv, polygon(cv.x, cv.y, [(x - 3, y), (x - 6.4, y - 2.4 + s), (x - 6.4, y + 2.4 + s)]) < 0, "sky")
    elif kind == "whale":
        s = 2.2 * math.sin(t)
        body = blend(ellipse(cv.x, cv.y, 38, 16, 19, 7.6), chain(cv.x, cv.y, [(24, 16), (13, 15 + s * .5), (7, 13 + s)], [5, 2.6, 1.6]), 4)
        fluke = np.minimum(capsule(cv.x, cv.y, 7, 13 + s, 3.4, 8 + s * 1.4, 1.6, 1), capsule(cv.x, cv.y, 7, 13 + s, 3, 16 + s * 1.4, 1.6, 1))
        m = tidy(np.minimum(body, fluke) < 0)
        paint(cv, m, "blue_lt"), paint(cv, m & (cv.y > 18.5) & (cv.x > 24), "sky")
        paint(cv, capsule(cv.x, cv.y, 38, 20, 32, 26 - s * .6, 2.2, 1.2) < 0, "blue_lt")
        paint(cv, np.hypot(cv.x - 50, cv.y - 15) < .9, "navy")
    else:                                                               # jelly
        s = math.sin(t)
        y = 11 + 1.6 * math.cos(t)
        bell = np.maximum(ellipse(cv.x, cv.y, 32, y, 8.4 + s, 7.4 - s), cv.y - y - 1)
        for k in range(-2, 3):
            for d in range(12):
                x = 32 + k * 2.8 + 1.2 * math.sin(t - d * .6 + k)
                cv.dot(x, y + 1 + d, "sky") if d < 11 - abs(k) * 2 else None
        paint(cv, tidy(bell < 0), "sky"), paint(cv, (bell < 0) & (np.hypot(cv.x - 29, cv.y - y + 3) < 1.8), "frost")
    return cv


def garland(i, n):
    """Paper fish on a string."""
    cv = Canvas(W, 32)
    t = TAU * i / n
    rope = lambda x: 5 + 8 * math.sin((x % 120) / 120 * math.pi) + .9 * math.sin(t + x * TAU / 240)
    for x in range(W):
        cv.dot(x, rope(x), "ink")
    ramps = [("white", "shade"), ("pink", "rose"), ("blue_lt", "blue_dk"), ("tape", "tape_dk")]
    for k in range(16):
        x, s = k * 30 + 15, 1.5 * math.sin(t + k * .9)
        y = rope(x) + 7
        body = ellipse(cv.x, cv.y, x + s, y, 6.4, 4.4)
        tail = polygon(cv.x, cv.y, [(x + s - 4.5, y), (x + s - 10.5, y - 4), (x + s - 9, y), (x + s - 10.5, y + 4)])
        m = tidy(np.minimum(body, tail) < 0)
        a, b = ramps[k % 4]
        paint(cv, grow(m) & ~m, "ink"), paint(cv, m, a), paint(cv, m & (cv.y > y + 1.2), b)
        cv.dot(x + s + 3.4, y - 1, "ink")
        cv.dot(x, rope(x) + 1, "ink")
    return cv


# ---------- rooftop at sunset ----------
def rooftop_back():
    cv = Canvas(W, H)
    bands(cv, [(0, "navy"), (34, "blue_dk"), (56, "blue"), (74, "blue_lt"), (88, "sky"), (99, "pink")])
    for x, y in ((25, 24), (90, 30), (150, 23), (214, 28), (262, 22), (331, 31), (398, 25), (455, 29)):
        cv.dot(x, y, "sky")
    sun = np.hypot(wrap(cv.x, 330), cv.y - 104)                         # it sets behind the towers
    paint(cv, (sun < 24), "white")
    paint(cv, (sun < 24) & (np.floor(cv.y) % 6 < (np.floor(cv.y) - 92) / 6), "pink")
    far = [(0, 34, 108), (34, 22, 98), (60, 30, 112), (92, 20, 90), (118, 36, 106), (160, 24, 100), (188, 38, 113), (232, 22, 94), (258, 30, 108),
           (292, 24, 116), (346, 26, 102), (378, 34, 112), (418, 22, 95), (444, 36, 109)]
    for x, w, y in far:
        rect(cv, x, y, w, H, "rose")
    rect(cv, 0, 124, W, H, "rose")
    near = [(0, 26, 122), (26, 38, 131), (64, 30, 117), (94, 44, 128), (138, 26, 120), (164, 40, 133), (204, 30, 124), (234, 46, 130), (280, 28, 118),
            (308, 42, 134), (350, 30, 125), (380, 36, 131), (416, 28, 119), (444, 36, 129)]
    for k, (x, w, y) in enumerate(near):
        rect(cv, x, y, w, H, "navy"), rect(cv, x, y, 1, 60, "blue_dk"), rect(cv, x, y, w, 1, "blue_dk")
        if k % 3 == 0:
            rect(cv, x + w // 2, y - 9, 1, 9, "navy")                   # aerial
        if k % 4 == 2:                                                  # water tower
            rect(cv, x + 8, y - 10, 12, 8, "navy"), rect(cv, x + 9, y - 12, 10, 2, "navy"), rect(cv, x + 9, y - 2, 1, 2, "navy"), rect(cv, x + 18, y - 2, 1, 2, "navy")
        for r in range(6):
            for c in range(3, w - 4, 6):
                if (k * 7 + r * 5 + c * 3) % 11 < 3:
                    rect(cv, x + c, y + 5 + r * 8, 2, 3, "blue_dk" if (k + r + c) % 7 else "sky")
    return cv


def rooftop_wall():
    cv = Canvas(W, H)
    rect(cv, 0, 184, W, 62, "blue_dk")                                  # the parapet
    for r, y in enumerate(range(191, 246, 9)):
        rect(cv, 0, y, W, 1, "navy")
        for x in range((r % 2) * 12, W, 24):
            rect(cv, x, y, 1, 9, "navy")
    for x, y in ((37, 192), (109, 210), (145, 228), (229, 201), (277, 219), (373, 192), (421, 237), (325, 210)):
        rect(cv, x, y, 23, 8, "blue")
    rect(cv, 0, 181, W, 11, "ink"), rect(cv, 0, 182, W, 9, "shade"), rect(cv, 0, 182, W, 3, "white"), rect(cv, 0, 189, W, 2, "deep")
    for x in range(20, W, 60):
        rect(cv, x, 182, 1, 9, "deep")
    rect(cv, 0, 245, W, 1, "ink"), rect(cv, 0, 246, W, 5, "navy"), rect(cv, 0, 251, W, 1, "ink")
    rect(cv, 0, 252, W, 18, "navy")                                     # decking
    for y in (253, 261, 269):
        rect(cv, 0, y, W, 1, "blue_dk")
    for r, y in enumerate((254, 262)):
        for x in range(20 + r * 44, W + 60, 96):
            rect(cv, x % W, y, 1, 7, "blue_dk")
    return cv


def rooftop_shelf():
    def crate(cv, cx):
        rect(cv, cx - 17, 9, 34, 26, "ink"), rect(cv, cx - 16, 10, 32, 24, "tape")
        for y in (18, 26):
            rect(cv, cx - 16, y, 32, 1, "ink"), rect(cv, cx - 16, y - 2, 32, 2, "tape_dk")
        rect(cv, cx - 16, 32, 32, 2, "tape_dk"), rect(cv, cx - 11, 10, 1, 24, "tape_dk"), rect(cv, cx + 10, 10, 1, 24, "tape_dk")
    def grain(cv):
        for x in (110, 236, 331):
            rect(cv, x, 1, 1, 11, "tape_dk")
        for x, y in ((20, 3), (72, 4), (140, 3), (190, 4), (270, 3), (352, 4), (402, 3)):
            rect(cv, x, y, 18, 1, "tape_dk")
    return ledge("tape", "tape", "tape_dk", crate, "rose", grain)


def pink_cloud():
    cv = Canvas(64, 32)
    d = np.minimum.reduce([ellipse(cv.x, cv.y, *l) for l in ((16, 20, 10, 3.4), (28, 17, 13, 5), (42, 19, 12, 3.8))])
    m = tidy(np.maximum(d, cv.y - 21) < 0)
    paint(cv, m, "white"), paint(cv, m & (cv.y > 17.4), "pink")
    return cv


def balloon(i, n):
    cv = Canvas(64, 64)
    y = 24 + 1.4 * math.sin(TAU * i / n)
    d = blend(np.hypot(cv.x - 32, cv.y - y) - 13, capsule(cv.x, cv.y, 32, y + 8, 32, y + 16, 7, 2.4), 4)
    m = tidy(d < 0)
    paint(cv, m, "white")
    q = (cv.x - 32) / np.maximum(1, np.sqrt(np.maximum(0, 169 - (cv.y - y) ** 2)))
    paint(cv, m & (np.floor((q + 1) * 2.5) % 2 == 1), "blue")
    paint(cv, m & (cv.x > 32 + 6) & (cv.px == C["white"]), "shade"), paint(cv, m & (cv.x > 38) & (cv.px == C["blue"]), "blue_dk")
    for a in (-3, 3):
        paint(cv, (np.abs(cv.x - 32 - a) < .6) & (cv.y > y + 17) & (cv.y < y + 22), "navy")
    paint(cv, (np.abs(cv.x - 32) < 4) & (cv.y > y + 21) & (cv.y < y + 27), "tape"), paint(cv, (np.abs(cv.x - 32) < 4) & (cv.y > y + 25) & (cv.y < y + 27), "tape_dk")
    return cv


def birds(i, n):
    cv = Canvas(64, 32)
    for k, (x, y) in enumerate(((44, 8), (32, 13), (22, 19), (54, 14))):
        s = 2.6 * math.sin(TAU * i / n * 2 + k * 1.3)
        for a in (-1, 1):
            paint(cv, chain(cv.x, cv.y, [(x, y), (x + a * 2.6, y - 1.2 - s * .4), (x + a * 5, y - s)], [.8, .7, .5]) < 0, "white")
    return cv


def bulbs(i, n):
    """Warm lights on two crossing strings."""
    cv = Canvas(W, 32)
    t = TAU * i / n
    rope = lambda x: 4 + 11 * math.sin((x % 160) / 160 * math.pi) + .8 * math.sin(t + x * TAU / 240)
    for x in range(W):
        cv.dot(x, rope(x), "ink")
    for k in range(24):
        x = k * 20 + 10
        y = rope(x) + 5
        on = math.sin(t + k * 2.4) > -.55
        m = tidy(ellipse(cv.x, cv.y, x + .5, y + .6, 3.2, 3.7) < 0)
        paint(cv, grow(m) & ~m, "ink")
        paint(cv, m, "white" if on else "tape_dk")
        paint(cv, m & (cv.y > y + 1.4), "tape" if on else "tape_dk")
        rect(cv, int(x - 1), int(y - 5), 3, 3, "ink")
    return cv


# ---------- space ship ----------
def space_back():
    cv = Canvas(W, H)
    rect(cv, 0, 0, W, H, "ink")
    rng = np.random.default_rng(9)
    haze = 74 + 14 * np.sin(cv.x / W * TAU + .6) + 6 * np.sin(cv.x / W * TAU * 3)
    dust = np.abs(cv.y - haze)
    paint(cv, dust < 19, "coal")
    paint(cv, (dust >= 19) & (dust < 22) & ((np.floor(cv.x) + np.floor(cv.y)) % 2 == 0), "coal")
    for x, y, c in zip(rng.integers(0, W, 130), rng.integers(26, 124, 130), rng.integers(0, 6, 130)):
        cv.dot(x, y, ("white", "sky", "slate", "slate", "blue_lt", "slate")[c])
    for x, y in ((66, 44), (188, 98), (300, 40), (452, 88)):
        rect(cv, x - 2, y, 5, 1, "sky"), rect(cv, x, y - 2, 1, 5, "sky"), cv.dot(x, y, "white")
    px, py = wrap(cv.x, 372), cv.y - 82                                 # a ringed planet
    ring = np.hypot(px, (py + px * .22) * 3.4)
    back, front = (ring > 40) & (ring < 54) & (py + px * .22 < 0), (ring > 40) & (ring < 54) & (py + px * .22 >= 0)
    paint(cv, back, "deep"), paint(cv, back & (ring > 46) & (ring < 48), "slate")
    ball = np.hypot(px, py)
    shade = np.hypot(px + 9, py + 10)
    paint(cv, ball < 27, "blue_dk"), paint(cv, (ball < 27) & (shade < 28), "blue"), paint(cv, (ball < 27) & (shade < 17), "blue_lt")
    stripe = np.abs((py + px * .22 + 40) % 13 - 6) < 1.6
    for a, b in (("blue_dk", "navy"), ("blue", "blue_dk"), ("blue_lt", "blue")):
        old = cv.px == C[a]
        paint(cv, (ball < 27) & stripe & old & (np.abs(py) < 18), b) if a == "blue_dk" else None
    paint(cv, front, "frost"), paint(cv, front & (ring > 46) & (ring < 48), "deep")
    mx, my = wrap(cv.x, 112), cv.y - 62                                 # a small pink moon
    moon = np.hypot(mx, my)
    paint(cv, moon < 13, "rose"), paint(cv, (moon < 13) & (np.hypot(mx + 4, my + 4) < 13), "pink")
    for x, y, r in ((-4, -3, 2.6), (4, 3, 3.1), (-3, 6, 1.7), (5, -6, 1.6)):
        paint(cv, (np.hypot(mx - x, my - y) < r) & (moon < 12), "rose")
    return cv


def space_wall():
    cv = Canvas(W, H)
    rect(cv, 0, 0, W, H, "blue_dk")
    for x in range(0, W, 60):                                           # hull plates
        rect(cv, x, 0, 1, 186, "navy"), rect(cv, x + 1, 0, 1, 186, "blue")
    rect(cv, 0, 138, W, 1, "navy"), rect(cv, 0, 139, W, 1, "blue")
    for x in range(0, W, 60):
        for y in (134, 143, 180):
            rect(cv, x + 5, y, 2, 2, "navy"), rect(cv, x + 55, y, 2, 2, "navy")
    for c in (120, 360):
        d = np.maximum(rounded(cv, c, 72, 98, 40, 8), (np.abs(wrap(cv.x, c)) * .6 + np.abs(cv.y - 72) * .8 - 77))
        frame(cv, d, "shade", "white", "deep", 6)
        for a in (-1, 1):
            g = wrap(cv.x, c + a * 50) + (cv.y - 60) * .8
            paint(cv, (d < -6) & (np.abs(cv.y - 60) < 12) & (np.abs(g) < .7), "slate"), paint(cv, (d < -6) & (np.abs(cv.y - 64) < 7) & (np.abs(g - 5) < .7), "slate")
    rect(cv, 0, 185, W, 1, "ink"), rect(cv, 0, 186, W, 60, "navy")       # lower deck: vents and light strips
    rect(cv, 0, 186, W, 4, "deep"), rect(cv, 0, 186, W, 1, "shade"), rect(cv, 0, 190, W, 1, "ink")
    for x in range(0, W, 120):
        plate(cv, x + 6, 198, 48, 40, "blue_dk", "blue", "ink")
        for y in range(205, 232, 6):
            rect(cv, x + 14, y, 32, 3, "navy"), rect(cv, x + 14, y, 32, 1, "ink")
        plate(cv, x + 66, 198, 48, 40, "blue_dk", "blue", "ink")
        rect(cv, x + 74, 206, 32, 12, "ink"), rect(cv, x + 75, 207, 30, 10, "navy")
        for k in range(28):
            cv.dot(x + 76 + k, 212 - 3 * math.sin(k / 28 * TAU * 2), "sky")
        for k, c in enumerate(("pink", "sky", "sky", "white")):
            rect(cv, x + 75 + k * 8, 224, 5, 5, "ink"), rect(cv, x + 76 + k * 8, 225, 3, 3, c)
    rect(cv, 0, 245, W, 1, "ink"), rect(cv, 0, 246, W, 4, "sky"), rect(cv, 0, 246, W, 1, "white"), rect(cv, 0, 250, W, 1, "blue_lt"), rect(cv, 0, 251, W, 1, "ink")
    rect(cv, 0, 252, W, 18, "navy")
    for y in (254, 262):                                                # grated floor
        for x in range(0 if y == 254 else 8, W, 16):
            rect(cv, x + 2, y + 2, 11, 3, "blue_dk"), rect(cv, x + 2, y + 2, 11, 1, "coal")
    return cv


def space_shelf():
    def arm(cv, cx):
        for k, (r, c) in enumerate(((9, "deep"), (7, "shade"))):
            d = polygon(cv.x, cv.y, [(cx - r, 10), (cx + r, 10), (cx + r, 17), (cx + 4, 28), (cx - 4, 28), (cx - r, 17)], .4)
            if k == 0:
                paint(cv, d < 1.4, "ink")
            paint(cv, d < 0, c)
        rect(cv, cx - 3, 17, 6, 5, "ink"), rect(cv, cx - 2, 18, 4, 3, "pink")
    def lights(cv):
        for x in range(12, 430, 26):
            rect(cv, x, 7, 14, 2, "blue"), rect(cv, x, 7, 14, 1, "sky")
    return ledge("white", "shade", "deep", arm, "slate", lights)


def flyer(kind, i, n):
    cv = Canvas(64, 32)
    t = TAU * i / n
    if kind == "satellite":
        y = 15 + math.sin(t)
        for a in (-1, 1):
            rect(cv, int(32 + (a * 12) - 7), int(y - 4), 14, 8, "blue_dk")
            for k in range(3):
                rect(cv, int(32 + a * 12 - 6 + k * 4 + (k > 1)), int(y - 3), 3, 6, "blue_lt")
        rect(cv, 27, int(y) - 5, 10, 10, "shade"), rect(cv, 27, int(y) - 5, 10, 3, "white"), rect(cv, 34, int(y) - 5, 3, 10, "deep")
        rect(cv, 31, int(y) - 10, 1, 5, "deep"), rect(cv, 30, int(y) - 11, 3, 2, "pink" if i % 24 < 6 else "rose")
    elif kind == "rocket":
        y = 16
        body = ellipse(cv.x, cv.y, 38, y, 11, 5.4)
        fins = np.minimum(polygon(cv.x, cv.y, [(31, y - 2), (25, y - 8), (27, y)]), polygon(cv.x, cv.y, [(31, y + 2), (25, y + 8), (27, y)]))
        paint(cv, tidy(fins < 0), "rose"), paint(cv, tidy(body < 0), "white"), paint(cv, (body < 0) & (cv.y > y + 1.5), "shade"), paint(cv, (body < 0) & (cv.x > 43.6), "pink")
        paint(cv, np.hypot(cv.x - 38, cv.y - y + .5) < 2.2, "blue")
        flame = ellipse(cv.x, cv.y, 25 - 2 * abs(math.sin(t * 3)), y, 4 + 2 * abs(math.sin(t * 3)), 2.2)
        paint(cv, (flame < 0) & (cv.x < 27.5), "sky"), paint(cv, (flame < -1) & (cv.x < 27.5), "white")
    else:                                                               # rock
        r = np.hypot(cv.x - 32, (cv.y - 16) * 1.15) + 1.3 * np.sin(3 * np.arctan2(cv.y - 16, cv.x - 32)) + .8 * np.sin(5 * np.arctan2(cv.y - 16, cv.x - 32) + 1)
        m = tidy(r < 8)
        paint(cv, m, "slate"), paint(cv, m & (np.hypot(cv.x - 29.5, cv.y - 13) < 6), "deep"), paint(cv, np.hypot(cv.x - 35, cv.y - 18) < 1.8, "coal")
    return cv


def beam(i, n):
    """A ceiling rail whose lamps light up one after another."""
    cv = Canvas(W, 32)
    rect(cv, 0, 5, W, 9, "ink"), rect(cv, 0, 6, W, 7, "shade"), rect(cv, 0, 6, W, 2, "white"), rect(cv, 0, 11, W, 2, "deep")
    for k in range(16):
        x = k * 30 + 9
        away = min((k * 30 - i * 5) % 120, (i * 5 - k * 30) % 120)
        rect(cv, x - 1, 12, 14, 7, "ink"), rect(cv, x, 13, 12, 5, "white" if away < 16 else "sky" if away < 32 else "blue")
        rect(cv, x + 1, 17, 10, 1, "sky" if away < 16 else "blue_lt" if away < 32 else "blue_dk")
    for x in range(0, W, 60):
        rect(cv, x, 0, 6, 6, "ink"), rect(cv, x + 1, 0, 4, 6, "deep")
    return cv


# ---------- snow train ----------
def ridge(x, seed, waves):
    out = np.zeros_like(x)
    for k, (n, a) in enumerate(waves):
        out += a * np.abs(((x / W * n + seed * .37 * (k + 1)) % 1) - .5) * 2
    return out


def train_back():
    cv = Canvas(W, H)
    bands(cv, [(0, "blue"), (52, "blue_lt"), (72, "sky")])
    x = np.floor(cv.x)
    far = 98 - ridge(x, 1, ((4, 34), (9, 13), (24, 3)))
    paint(cv, cv.y > far, "blue_lt"), paint(cv, (cv.y > far) & (cv.y < far + 7 + 4 * np.sin(x * .9)) & (far < 78), "white")
    mid = 112 - ridge(x, 2, ((5, 24), (12, 10), (32, 3)))
    slope = np.roll(mid, -2, 1) - mid
    paint(cv, cv.y > mid, "shade"), paint(cv, (cv.y > mid) & (slope > 0), "deep"), paint(cv, (cv.y > mid) & (cv.y < mid + 6 + 3 * np.sin(x * .7)), "white")
    paint(cv, cv.y > 108 + 3 * np.sin(x / W * TAU * 3), "frost")
    return cv


def pine(cv, cx, base, tall, dark, snow):
    for k in range(4):
        top, wide = base - tall + k * tall * .2, (k + 1.6) * tall * .085
        low = top + tall * .36
        m = (cv.y > top) & (cv.y < low) & (np.abs(wrap(cv.x, cx)) < (cv.y - top) / (low - top) * wide + .5)
        paint(cv, m, dark)
        paint(cv, m & (cv.y < top + tall * .13) | m & (wrap(cv.x, cx) < -wide * .3) & (cv.y > low - 2.2), snow)
    paint(cv, (np.abs(wrap(cv.x, cx)) < 1) & (cv.y >= base - tall * .06) & (cv.y < base + 3), dark)


def train_near():
    cv = Canvas(W, H)
    hill = 116 + 4 * np.sin(cv.x / W * TAU * 2) + 2 * np.sin(cv.x / W * TAU * 5)
    for x, tall in ((18, 44), (44, 32), (70, 50), (128, 30), (150, 46), (222, 36), (246, 54), (268, 34), (338, 48), (362, 30), (420, 40), (446, 56)):
        pine(cv, x, 120, tall, "navy", "white")
    paint(cv, cv.y > hill, "white"), paint(cv, cv.y > hill + 7, "frost")
    rng = np.random.default_rng(4)
    for x, y in zip(rng.integers(0, W, 60), rng.integers(38, 112, 60)):
        rect(cv, x, y, 2 if x % 3 else 1, 1 if x % 3 else 1, "white")
    return cv


def train_wall():
    cv = Canvas(W, H)
    rect(cv, 0, 0, W, 186, "rose")
    for x in range(0, W, 40):                                           # padded velvet, in one quiet pattern
        for y in range(132, 184, 20):
            for dx, dy in ((0, 0), (20, 10)):
                rect(cv, x + dx, y + dy, 2, 1, "pink")
    for x in range(0, W, 160):                                          # posts between the windows
        rect(cv, x - 3 if x else 0, 0, 7 if x else 4, 186, "tape"), rect(cv, x + 2, 0, 2, 186, "tape_dk")
        rect(cv, x - 4 if x else W - 4, 0, 1, 186, "ink"), rect(cv, x + 4, 0, 1, 186, "ink")
        if not x:
            rect(cv, W - 3, 0, 3, 186, "tape")
    for c in (80, 240, 400):
        d = rounded(cv, c, 78, 58, 38, 10)
        frame(cv, d, "tape", "white", "tape_dk", 5)
        rect(cv, c - 58, 58, 116, 3, "ink"), rect(cv, c - 58, 59, 116, 1, "tape")      # sliding top pane
        for a in (-1, 1):                                               # curtains tied back
            wide = 9 + 5 * np.cos((np.clip(cv.y, 40, 118) - 40) / 78 * TAU * .72)
            m = (d < 0) & (a * (cv.x - c) > 58 - wide)
            paint(cv, grow(m) & ~m & (d < 0), "ink"), paint(cv, m, "frost"), paint(cv, m & (np.floor(cv.x) % 5 == 0), "deep")
            paint(cv, m & (np.abs(cv.y - 86) < 2.2), "rose")
    rect(cv, 0, 185, W, 1, "ink"), rect(cv, 0, 186, W, 60, "navy"), rect(cv, 0, 186, W, 5, "tape"), rect(cv, 0, 189, W, 2, "tape_dk"), rect(cv, 0, 191, W, 1, "ink")
    for x in range(10, W, 80):
        rect(cv, x, 200, 60, 36, "ink"), rect(cv, x + 1, 201, 58, 34, "blue_dk"), rect(cv, x + 3, 203, 54, 30, "navy"), rect(cv, x + 4, 204, 53, 29, "blue_dk")
    rect(cv, 0, 245, W, 1, "ink"), rect(cv, 0, 246, W, 4, "tape"), rect(cv, 0, 249, W, 2, "tape_dk"), rect(cv, 0, 251, W, 1, "ink")
    rect(cv, 0, 252, W, 18, "navy")
    for y in range(254, H, 8):                                          # carpet
        for x in range(0 if y % 16 == 14 else 12, W, 24):
            for k in range(-3, 4):
                rect(cv, (x + k) % W, y + 4 - (3 - abs(k)), 1, 2 * (3 - abs(k)) + 1, "blue_dk")
    return cv


def train_shelf():
    def bracket(cv, cx):
        for a in (-1, 1):                                               # brass-look scrolls
            r = np.hypot(cv.x - cx - a * 7, cv.y - 18)
            paint(cv, (np.abs(r - 6) < 2.4) & (cv.y > 9), "ink")
        for a in (-1, 1):
            r = np.hypot(cv.x - cx - a * 7, cv.y - 18)
            paint(cv, (np.abs(r - 6) < 1.4) & (cv.y > 9), "tape"), paint(cv, (np.abs(r - 6) < 1.4) & (cv.y > 20), "tape_dk")
        rect(cv, cx - 3, 10, 6, 21, "ink"), rect(cv, cx - 2, 10, 4, 20, "tape"), rect(cv, cx + 1, 10, 1, 20, "tape_dk")
    return ledge("white", "tape", "tape_dk", bracket, "rose")


def straps(i, n):
    """Hand straps on a rail. They swing together, the way a train really moves them."""
    cv = Canvas(W, 32)
    t = TAU * i / n
    rect(cv, 0, 3, W, 5, "ink"), rect(cv, 0, 4, W, 3, "tape"), rect(cv, 0, 6, W, 1, "tape_dk")
    for k in range(12):
        x, s = k * 40 + 20, 2.4 * math.sin(t + k * .12)
        band = capsule(cv.x, cv.y, x, 6, x + s, 16, 1.6, 1.6)
        ring = np.abs(np.hypot(cv.x - x - s * 1.4, cv.y - 22) - 4.6)
        paint(cv, (band < 1) | (ring < 2.1), "ink"), paint(cv, band < 0, "frost"), paint(cv, ring < 1.1, "white"), paint(cv, (ring < 1.1) & (cv.y > 23), "shade")
        rect(cv, x - 3, 2, 7, 7, "ink"), rect(cv, x - 2, 3, 5, 5, "tape")
    return cv


# ---------- arena: two made-up teams of five, a big screen and a crowd ----------
def arena_back():
    cv = Canvas(W, H)
    rect(cv, 0, 0, W, H, "coal")
    return cv


def crowd(i, n, cheer):
    """Four rows of fans. Quiet, they sway. In a cheer they jump, wave and hold up light sticks."""
    cv = Canvas(W, 64)
    t = TAU * i / n
    for row, (y, cloth, head) in enumerate(((17, "slate", "navy"), (29, "navy", "slate"), (41, "slate", "blue_dk"), (53, "navy", "blue_dk"))):
        for k in range(40 if row < 2 else 32):
            step = W / (40 if row < 2 else 32)
            x = (k + .5 * (row % 2)) * step + 3
            own = (k * 7 + row * 11) % 13 / 13 * TAU
            jump = max(0, math.sin(2 * t + own)) * 4 if cheer else 0
            sway = .8 * math.sin(t + own * .3 + row)
            dx, dy = wrap(cv.x, x + sway), cv.y - y + jump
            if cheer and (k + row) % 3:
                w = 1.6 * math.sin(2 * t + own)
                for a in (-1, 1):
                    paint(cv, capsule(dx, dy, a * 4.2, 6, a * 5 + w, -4, 1.3, 1.2) < 0, cloth)
                    if (k * 5 + row * 3) % 7 == 0 and a > 0:
                        paint(cv, capsule(dx, dy, 5 + w, -5, 5 + w * 2.2, -10, .8, .8) < 0, "pink" if k % 2 else "sky")
            paint(cv, (np.abs(dx) < 5 - np.maximum(0, 7 - dy) * .8) & (dy > 3.4) & (dy < 14), cloth)
            paint(cv, np.hypot(dx, dy) < 3.7, head)
    return cv


def screen(cv, cx, cy, hw, hh):
    d = rounded(cv, cx, cy, hw, hh, 4)
    paint(cv, d < 3.2, "ink"), paint(cv, d < 2.2, "deep"), paint(cv, (d < 2.2) & (cv.y < cy - hh), "shade"), paint(cv, d < .4, "ink")
    paint(cv, d < -.6, "navy")


def arena_stage(teams):
    cv = Canvas(W, H)
    rect(cv, 0, 118, W, 68, "navy")                                     # the back of the stage stays plain, behind the trophies
    rect(cv, 0, 118, W, 1, "ink"), rect(cv, 0, 119, W, 3, "blue"), rect(cv, 0, 119, W, 1, "sky"), rect(cv, 0, 122, W, 1, "ink")
    for x in range(0, W, 40):
        rect(cv, x, 123, 1, 62, "blue_dk")
    if teams:
        screen(cv, 240, 39, 96, 25)
        for a, c, light in ((-1, "blue", "sky"), (1, "rose", "pink")):  # made-up emblems: a paw and a fish
            cx = 240 + a * 66
            m = (np.abs(cv.x - 240) > 34) & (np.abs(cv.x - cx) < 28) & (np.abs(cv.y - 37) < 19)
            paint(cv, m, c), paint(cv, m & (cv.y < 20), light)
            if a < 0:
                pad = ellipse(cv.x, cv.y, cx, 42, 6.2, 4.6) < 0
                for u, v in ((-7.6, -4), (-2.8, -9), (2.8, -9), (7.6, -4)):
                    pad |= np.hypot(cv.x - cx - u, cv.y - 41 - v) < 2.2
                paint(cv, pad, "white")
            else:
                fish = np.minimum(ellipse(cv.x, cv.y, cx - 2, 38, 9.5, 5.6), polygon(cv.x, cv.y, [(cx + 5, 38), (cx + 13, 31), (cx + 11, 38), (cx + 13, 45)]))
                paint(cv, tidy(fish < 0), "white"), paint(cv, np.hypot(cv.x - cx + 7, cv.y - 37) < 1.2, c)
            for k in range(3):                                          # rounds won
                rect(cv, int(cx - 11 + k * 8), 58, 6, 3, light if k < 2 else "coal")
        screen(cv, 420, 35, 24, 24)                                     # a plain board. The game hangs the Cloud9 logo on it, unchanged
        paint(cv, rounded(cv, 420, 35, 24, 24, 4) < -.6, "coal")
        for x in (150, 330):
            rect(cv, x - 1, 0, 3, 12, "ink"), rect(cv, x, 0, 1, 12, "deep")
    rect(cv, 0, 184, W, 62, "blue_dk")                                  # stage front
    for x in range(0, W, 60):
        plate(cv, x + 3, 196, 54, 42, "blue_dk", "blue", "navy")
        rect(cv, x + 10, 230, 40, 2, "blue")
    rect(cv, 0, 184, W, 1, "ink"), rect(cv, 0, 185, W, 5, "slate"), rect(cv, 0, 185, W, 1, "deep"), rect(cv, 0, 190, W, 1, "ink")
    rect(cv, 0, 245, W, 1, "ink"), rect(cv, 0, 246, W, 4, "blue"), rect(cv, 0, 246, W, 1, "sky"), rect(cv, 0, 250, W, 1, "blue_dk"), rect(cv, 0, 251, W, 1, "ink")
    rect(cv, 0, 252, W, 18, "navy")
    for x in range(0, W, 60):
        rect(cv, x, 254, 1, 16, "blue_dk")
    rect(cv, 0, 254, W, 1, "blue_dk"), rect(cv, 0, 262, W, 1, "blue_dk")
    return cv


PLAYERS = [("tape", "coal", 0), ("tape_dk", "ink", 1), ("tape", "tape_dk", 2), ("tape_dk", "rose", 0), ("tape", "navy", 3),
           ("tape_dk", "coal", 2), ("tape", "white", 0), ("tape", "ink", 1), ("tape_dk", "ink", 3), ("tape", "rose", 2)]


def teams(i, n):
    """Ten players at two long desks, facing us over their monitors. 480 x 64, its bottom row is y 122 in the room."""
    cv = Canvas(W, 64)
    t = TAU * i / n
    for k, (skin, hair, style) in enumerate(PLAYERS):
        side = k // 5
        x = 27 + (k % 5) * 38 + side * 274
        shirt, trim = (("white", "blue") if side == 0 else ("rose", "pink"))
        y = 24 + .9 * math.sin(t * (1 + k % 2) + k * 1.9)
        lean = .8 * math.sin(t + k * 2.3)
        dx, dy = cv.x - x - lean, cv.y - y
        chair = np.maximum(np.abs(cv.x - x) - 9, np.abs(cv.y - 33) - 13)
        paint(cv, tidy(chair < 0), "slate"), paint(cv, (chair < 0) & (np.abs(cv.x - x) > 7), "deep")
        body = np.maximum(ellipse(dx, dy, 0, 17, 9.4, 11), dy - 22)
        paint(cv, body < 0, shirt), paint(cv, (body < 0) & (np.abs(dx) > 6.4) & (dy < 11), trim)
        paint(cv, np.hypot(dx, dy) < 6.2, skin)
        cap = (np.hypot(dx, dy) < 6.8) & (dy < -1.4)
        paint(cv, cap, hair)
        if style == 1:                                                  # long hair
            paint(cv, (np.abs(np.abs(dx) - 6) < 1.8) & (dy > -3) & (dy < 8), hair)
        elif style == 2:                                                # a bun
            paint(cv, np.hypot(dx, dy + 8) < 2.9, hair)
        elif style == 3:                                                # a cap with a peak
            paint(cv, (np.abs(dx) < 7.6) & (np.abs(dy + 2) < 1), trim)
        for a in (-1, 1):
            cv.dot(x + lean + a * 2.4 - .5, y + 1, "ink")
        paint(cv, (np.abs(np.hypot(dx, dy) - 7.2) < .8) & (dy < 0), "ink")                 # headset
        paint(cv, (np.abs(np.abs(dx) - 7) < 1.6) & (np.abs(dy - .5) < 2.6), trim)
        rect(cv, x - 10, 34, 21, 14, "ink"), rect(cv, x - 9, 35, 19, 12, "coal"), rect(cv, x - 9, 35, 19, 1, "slate"), rect(cv, x - 1, 40, 3, 2, trim)
        rect(cv, x - 2, 48, 5, 3, "ink")
    for x0, light in ((4, "sky"), (278, "pink")):
        rect(cv, x0, 50, 198, 14, "ink"), rect(cv, x0 + 1, 51, 196, 3, "deep"), rect(cv, x0 + 1, 51, 196, 1, "shade"), rect(cv, x0 + 1, 54, 196, 9, "slate")
        rect(cv, x0 + 6, 58, 186, 2, light)
    return cv


def rig(i, n):
    """A lighting rig. The lamps turn slowly."""
    cv = Canvas(W, 32)
    t = TAU * i / n
    rect(cv, 0, 1, W, 2, "deep"), rect(cv, 0, 8, W, 2, "deep"), rect(cv, 0, 0, W, 1, "ink"), rect(cv, 0, 3, W, 1, "ink"), rect(cv, 0, 7, W, 1, "ink"), rect(cv, 0, 10, W, 1, "ink")
    for x in range(W):
        cv.dot(x, 3 + abs((x % 10) - 5), "deep")
    for k in range(8):
        x, a = k * 60 + 30 + {6: -8, 7: 8}.get(k, 0), .45 * math.sin(t + k * 2.1)
        p, q = (cv.x - x) * math.cos(a) - (cv.y - 12) * math.sin(a), (cv.x - x) * math.sin(a) + (cv.y - 12) * math.cos(a)
        lamp = np.maximum(np.abs(p) - 4 - q * .12, np.abs(q - 4.5) - 5)
        paint(cv, lamp < 1, "ink"), paint(cv, lamp < 0, "slate"), paint(cv, (lamp < 0) & (q > 7), "white" if k % 2 else "sky")
    return cv


def arena_shelf():
    def leg(cv, cx):                                                    # a presenter's desk on metal legs
        d = polygon(cv.x, cv.y, [(cx - 13, 10), (cx + 13, 10), (cx + 9, 32), (cx - 9, 32)], .4)
        paint(cv, d < 1.2, "ink"), paint(cv, d < 0, "slate"), paint(cv, (d < 0) & (cv.x < cx - 7), "deep")
        rect(cv, cx - 4, 17, 8, 8, "ink"), rect(cv, cx - 3, 18, 6, 6, "blue"), rect(cv, cx - 3, 18, 6, 1, "sky")
    def strip(cv):
        rect(cv, 6, 7, 428, 2, "blue"), rect(cv, 6, 7, 428, 1, "sky"), rect(cv, 220, 7, 214, 2, "rose"), rect(cv, 220, 7, 214, 1, "pink")
    return ledge("white", "slate", "coal", leg, "deep", strip)


PICTURES = {"place_aquarium_back": aquarium_back, "place_aquarium_wall": aquarium_wall, "place_aquarium_shelf": aquarium_shelf,
            "place_rooftop_back": rooftop_back, "place_rooftop_wall": rooftop_wall, "place_rooftop_shelf": rooftop_shelf,
            "place_space_back": space_back, "place_space_wall": space_wall, "place_space_shelf": space_shelf,
            "place_train_back": train_back, "place_train_near": train_near, "place_train_wall": train_wall, "place_train_shelf": train_shelf,
            "place_arena_back": arena_back, "place_arena_wall": lambda: arena_stage(True), "place_arena_side": lambda: arena_stage(False), "place_arena_shelf": arena_shelf}
TOPS = {"place_aquarium_top": garland, "place_rooftop_top": bulbs, "place_space_top": beam, "place_train_top": straps, "place_arena_top": rig}

# Things that live in the background: sheet -> (cell width, cell height, clips)
def living():
    n = range(24)
    yield "place_aquarium_sea", 64, 32, {k: [swimmer(k, i, 24) for i in n] for k in ("school", "whale", "jelly")}
    yield "place_rooftop_sky", 64, 64, {"balloon": [balloon(i, 24) for i in n], "birds": [low(birds(i, 24)) for i in n], "cloud": [low(pink_cloud())]}
    yield "place_space_sky", 64, 32, {k: [flyer(k, i, 24) for i in n] for k in ("satellite", "rocket", "rock")}
    yield "place_arena_crowd", W, 64, {"calm": [crowd(i, 24, False) for i in n], "cheer": [crowd(i, 24, True) for i in n]}
    yield "place_arena_teams", W, 64, {"play": [teams(i, 24) for i in n]}
    for name, draw in TOPS.items():
        yield name, W, 32, {"sway": [draw(i, 24) for i in n]}


def low(cv):
    """The same drawing in the middle of a 64 x 64 cell."""
    out = Canvas(64, 64)
    out.px[16:48] = cv.px
    return out
