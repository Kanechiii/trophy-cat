"""The things the cat drops to trick people, and what is left of them after a click. None of them may look like a trophy that is worth saving."""
import math
import numpy as np
from pixelkit import Canvas, C, capsule, chain, ellipse, polygon
from extras import turned

TAU = math.tau
N = 16


def yarn(angle=0.0):
    cv = Canvas(48, 48)
    u, v = turned(cv, angle)
    tail = [(8, 9), (12, 12), (15, 9), (17, 12)]
    cv.shape(chain(u, v, tail, [1.0] * 4), [("pink", "rose", "red_dk")], depth=2)
    ball = cv.shape(ellipse(u, v, 0, 0, 14, 14), [("pink", "rose", "red_dk")], depth=8, cuts=(0.15, -0.35))
    # Two layers of thread cross each other.
    a = np.abs((np.hypot(u + 16, v + 10) % 4.6) - 2.3) < 0.55
    b = np.abs((np.hypot(u - 14, v + 15) % 4.6) - 2.3) < 0.55
    upper = v < u * 0.6 + 1
    line = ball & (np.hypot(u, v) < 12.6) & np.where(upper, a, b)
    cv.px[line] = C["red_dk"]
    cv.px[ball & (np.hypot(u + 5, v + 6) < 2.2) & ~line] = C["white"]
    return cv


SPINES = [(-5, -13), (4, -14), (0, -7), (-6, -4), (6, -3), (0, 1), (-13, -7), (13, -11), (-5, 4), (5, 4)]


def cactus(angle=0.0):
    """Blue, because the palette has no green."""
    cv = Canvas(48, 48)
    u, v = turned(cv, angle)
    skin = ("sky", "blue", "blue_dk")
    for pts in ([(-6, 1), (-12, 0), (-13, -7)], [(6, -2), (12, -4), (13, -11)]):
        cv.shape(chain(u, v, pts, [3.2, 3.2, 2.8]), [skin], depth=4)
    cv.shape(capsule(u, v, 0, 5, 0, -12, 8, 6.4), [skin], depth=6)
    for x in (-3, 3):
        cv.px[(np.abs(u - x) < 0.55) & (v > -14) & (v < 5)] = C["blue_dk"]
    for x, y in SPINES:
        cv.px[np.maximum(np.abs(u - x), np.abs(v - y)) < 0.8] = C["white"]
    cv.shape(ellipse(u, v, 1, -19, 4.4, 3), [("pink", "rose", "red_dk")], depth=3)
    pot = polygon(u, v, [(-9, 7), (9, 7), (6.5, 19), (-6.5, 19)], 1.0)
    cv.shape(pot, [("tape", "tape_dk", "brown")], depth=5)
    cv.shape(polygon(u, v, [(-11, 5), (11, 5), (11, 9), (-11, 9)], 1.0), [("tape", "tape_dk", "brown")], depth=3)
    return cv


def toy_fish(cv, u, v, x, y, flip=1, size=1.0):
    """A wind-up fish with a key in its back, so it is clearly a toy."""
    p, q = (u - x) * flip / size, (v - y) / size
    body = ellipse(p, q, 0, 0, 5.2, 3.3) < 0
    cv.px[polygon(p, q, [(-3.5, 0), (-8.5, -4), (-8.5, 4)], 0.3) < 0] = C["red_dk"]
    cv.px[body] = C["red"]
    cv.px[body & (q > 1)] = C["red_dk"]
    cv.px[np.hypot(p - 3, q + 0.8) < 0.85] = C["ink"]
    cv.px[capsule(p, q, -1, -3, -1, -5.5, 0.6, 0.6) < 0] = C["slate"]
    cv.px[ellipse(p, q, -1, -6.4, 2.3, 1.2) < 0] = C["slate"]


def fishbowl(angle=0.0, swim=0.0):
    cv = Canvas(48, 48)
    u, v = turned(cv, angle)
    bowl = np.maximum(ellipse(u, v, 0, 2, 17, 15.5), -(v + 10))
    cv.shape(np.minimum(bowl, polygon(u, v, [(-12, -13), (12, -13), (12, -9), (-12, -9)], 1.0)), [("white", "frost", "sky")], depth=5, cuts=(0.3, -0.4))
    inside = np.maximum(ellipse(u, v, 0, 2, 14.6, 13), -(v + 8.5)) < 0
    # The water stays level however the bowl turns.
    level = cv.y - 24 + 1.2 * np.sin((cv.x - 24) * 0.45 + swim)
    water = inside & (level > -5)
    cv.px[water] = C["blue_lt"]
    cv.px[water & (level < -3.4)] = C["white"]
    cv.px[water & (v > 10)] = C["shade"]
    toy_fish(cv, u, v, 1 + 2 * math.sin(swim), 3, 1 if math.cos(swim) >= 0 else -1)
    for k in range(2):
        cv.px[np.hypot(u + 7, v - 4 + k * 5) < 1.1] = C["white"]
    cv.px[inside & (np.abs(np.hypot(u, v - 2) - 12) < 0.8) & (u < -5) & (v < 2) & (v > -8)] = C["white"]
    return cv


def sheet_at(cv, x, y, angle, tilt=1.0, w=9.0, h=11.5, written=True):
    """One sheet of paper, tipped by `tilt`, with lines and a blue stamp."""
    ca, sa = math.cos(angle), math.sin(angle)
    p, q = (cv.x - x) * ca + (cv.y - y) * sa, (-(cv.x - x) * sa + (cv.y - y) * ca)
    squeeze = max(0.22, abs(tilt))
    q = q / squeeze
    cv.shape(np.maximum(np.abs(p) - w, (np.abs(q) - h) * squeeze), [("white", "white", "shade")] if tilt > 0 else [("frost", "shade", "shade")], depth=3)
    if written and tilt > 0.45:
        for k in range(4):
            cv.px[(np.abs(q - (-7 + k * 3.4)) < 0.62 / squeeze) & (np.abs(p + (1.5 if k % 2 else 0)) < 6 - (1.5 if k % 2 else 0))] = C["deep"]
        cv.px[np.hypot(p - 4, q - 7.5) < 2] = C["blue"]


def papers(angle=0.0):
    """A loose stack: three sheets that never lie quite on each other."""
    cv = Canvas(48, 48)
    for k, (dx, dy, da) in enumerate([(-4, 3, -0.38), (3, 1, 0.3), (0, -1, -0.05)]):
        a = angle * 0.5
        sheet_at(cv, 24 + dx + 2 * math.sin(angle + k * 2), 24 + dy, da + 0.32 * math.sin(a * 2 + k), 0.85 + 0.15 * math.cos(angle + k), 9, 12)
    return cv


def paper(i, n=8):
    """One sheet that sails down."""
    cv = Canvas(32, 32)
    a = TAU * i / n
    sheet_at(cv, 16, 16, 0.45 * math.sin(a), math.cos(a) if abs(math.cos(a)) > 0.2 else 0.2, 9, 12)
    return cv


def alarm(angle=0.0, ring=0):
    """Like the good clock, but red, with hands on its face and bells that shake."""
    cv = Canvas(56, 56)
    u, v = turned(cv, angle)
    j = (1 if ring % 2 else -1) if ring else 0
    for s in (-1, 1):
        cv.shape(capsule(u, v, s * 8, 14, s * 12, 19, 2.0, 1.6), [("slate", "coal", "coal")], depth=3)
        cv.shape(np.maximum(ellipse(u, v, s * 9 + j, -11.5, 6.4, 5.4), v + 0.62 * s * (u - j) + 2.6), [("red", "red", "red_dk")], depth=5)
    cv.shape(capsule(u, v, j * 3, -18, 0, -13, 2.0, 1.2), [("slate", "coal", "coal")], depth=3)
    cv.shape(ellipse(u, v, 0, 2, 15.5, 15.5), [("red", "red", "red_dk")], depth=6, cuts=(0.25, -0.25))
    face = ellipse(u, v, 0, 2, 11.6, 11.6) < 0
    cv.px[face] = C["white"]
    cv.px[face & (np.hypot(u + 1.5, v - 0.5) > 10.6)] = C["pink"]
    for x, y in ((0, -7.5), (0, 11.5), (-9.5, 2), (9.5, 2)):
        cv.px[np.hypot(u - x, v - y) < 0.9] = C["ink"]
    cv.px[capsule(u, v, -12.6, -4, -9, -10, 1.1, 0.8) < 0] = C["pink"]
    # Angry eyebrows for hands.
    cv.px[(capsule(u, v, 0, 2, -5.5, -3, 1.1, 0.9) < 0) | (capsule(u, v, 0, 2, 5.5, -3, 1.1, 0.9) < 0)] = C["ink"]
    cv.px[np.hypot(u, v - 2) < 1.7] = C["red_dk"]
    return cv


CUP = [(-11, -14), (11, -14), (10, -2), (4, 5), (3, 10), (8, 14), (8, 18), (-8, 18), (-8, 14), (-3, 10), (-4, 5), (-10, -2)]


def cardboard(angle=0.0, turn=1.0):
    """A trophy cut out of a box. It is flat, brown and held by tape, and it turns like a card instead of tumbling like metal."""
    cv = Canvas(48, 48)
    u, v = turned(cv, angle)
    thin = max(0.16, abs(turn))
    u = u / thin
    front = ("tape", "tape_dk", "brown") if turn > 0 else ("tape_dk", "brown", "brown_dk")
    d = polygon(u, v, CUP, 0.5)
    for s in (-1, 1):
        d = np.minimum(d, np.abs(np.hypot(u - s * 12, (v + 8) * 0.95) - 5) - 1.7)
    m = cv.shape(d * thin, [front], depth=1.5, cuts=(-0.2, -0.75))
    if thin > 0.4:
        cv.px[m & (d < -1) & (np.abs((v + 40) % 4 - 2) < 0.5)] = C[front[1]]      # corrugated
        if turn > 0:
            for x, y, a in ((-8, 6, -0.5), (6, 13, 0.25)):             # tape
                p, q = (u - x) * math.cos(a) + (v - y) * math.sin(a), -(u - x) * math.sin(a) + (v - y) * math.cos(a)
                strip = (np.abs(p) < 7) & (np.abs(q) < 2.3)
                cv.px[strip & (d < 2)] = C["white"]
                cv.px[strip & (d < 2) & (q > 1.1)] = C["shade"]
            # A star drawn with a marker, not quite closed.
            pts = [(6.4 * math.sin(k * TAU * 2 / 5) - 0.5, -7 - 6.4 * math.cos(k * TAU * 2 / 5)) for k in range(6)]
            for (ax, ay), (bx, by) in zip(pts, pts[1:]):
                cv.px[(capsule(u, v, ax, ay, bx, by, 0.75, 0.75) < 0) & m] = C["ink"]
    return cv


# ---------- what a click leaves, 64 x 64 ----------
FRAMES = 8


def thrown(k, many, q, far, up=1.0, drop=26, seed=0):
    """Where piece k of a burst is. It flies out, then falls."""
    a = math.pi * (1.04 + 0.92 * k / (many - 1)) + 0.13 * ((k * 7 + seed) % 3 - 1)
    d = far * (0.55 + 0.45 * ((k * 5 + seed) % 4) / 3) * q ** .55
    return 32 + d * math.cos(a), 32 + up * d * math.sin(a) + drop * q * q, a


def pops():
    out = {}
    def clip(name, draw):
        out[name] = []
        for i in range(FRAMES):
            cv = Canvas(64, 64)
            draw(cv, (i + 1) / FRAMES, i)
            out[name].append(cv)

    def yarn_pop(cv, q, i):
        r = 11 * (1 - q)
        # The thread loops outwards while the ball gets smaller.
        turns = 2.4
        pts = [(32 + (5 + 23 * q * s) * math.cos(TAU * turns * s + 4 * q), 32 + (5 + 19 * q * s) * math.sin(TAU * turns * s + 4 * q) + 6 * q * q) for s in np.linspace(0, 1, 40)]
        keep = pts[int(len(pts) * max(0, q - 0.55) * 1.9):]
        if len(keep) > 2:
            cv.shape(chain(cv.x, cv.y, keep, [1.0] * len(keep)), [("pink", "rose", "red_dk")], depth=2)
        if r > 2:
            cv.shape(ellipse(cv.x, cv.y, 32, 32, r, r), [("pink", "rose", "red_dk")], depth=5)

    def cactus_pop(cv, q, i):
        for k in range(7):
            x, y, a = thrown(k, 7, q, 25, 0.8, 24)
            s = 6.4 * (1 - 0.55 * q)
            pts = [(x + s * math.cos(a + 5 * q + b), y + s * math.sin(a + 5 * q + b)) for b in (0, 2.2, 4.1)]
            cv.shape(polygon(cv.x, cv.y, pts, 0.4), [("tape", "tape_dk", "brown")] if k % 3 else [("sky", "blue", "blue_dk")], depth=3)
        for k in range(9):                                      # spines shoot straight out
            a = TAU * k / 9 + 0.2
            near, far = 6 + 21 * q ** .5, 10 + 20 * q ** .5
            if q < 0.8:
                line = capsule(cv.x - 32, cv.y - 32, near * math.cos(a), near * math.sin(a), far * math.cos(a), far * math.sin(a), 1.1, 0.5)
                cv.px[line < 1] = C["ink"]
                cv.px[line < 0] = C["white"]

    def bowl_pop(cv, q, i):
        for k in range(6):
            x, y, a = thrown(k, 6, q, 26, 0.9, 26, 2)
            s = 6.4 * (1 - 0.55 * q)
            pts = [(x + s * math.cos(a + 4 * q + b), y + s * math.sin(a + 4 * q + b)) for b in (0, 2.4, 4.0)]
            cv.shape(polygon(cv.x, cv.y, pts, 0.3), [("white", "frost", "sky")], depth=3)
        # The toy jumps out and lands with its key still turning.
        if q < 0.95:
            toy_fish(cv, cv.x, cv.y, 32 + 9 * q, 30 - 58 * q * (1 - q) * 1.15 + 14 * q, 1 if i % 4 < 2 else -1, 1.25)

    def alarm_pop(cv, q, i):
        spring = [(32 + (3 + 2 * q) * (1 if k % 2 else -1), 38 - k * (1.2 + 3.4 * q)) for k in range(9)]
        if q < 0.8:
            cv.shape(chain(cv.x, cv.y, spring, [1.0] * 9), [("white", "slate", "coal")], depth=2)
        for k in range(7):
            x, y, a = thrown(k, 7, q, 25, 0.95, 26, 1)
            s = 6.2 * (1 - 0.5 * q)
            if k % 2:                                           # gears
                t = np.arctan2(cv.y - y, cv.x - x) + 5 * q
                cv.shape(np.hypot(cv.x - x, cv.y - y) - s - np.where(np.cos(6 * t) > 0, 1.0, 0.0), [("white", "slate", "coal")], depth=3)
                cv.px[np.hypot(cv.x - x, cv.y - y) < s * 0.36] = C["ink"]
            else:
                cv.shape(np.maximum(ellipse(cv.x, cv.y, x, y, s, s), cv.y - y - 1), [("red", "red", "red_dk")], depth=3)

    def cardboard_pop(cv, q, i):
        for k in range(6):
            x, y, a = thrown(k, 6, q, 24, 0.85, 22, 3)
            s = 8 * (1 - 0.5 * q)
            t = a + 3 * q
            box = [(x + s * math.cos(t + b) * m, y + s * math.sin(t + b) * m) for b, m in ((0.5, 1), (2.4, 0.8), (3.6, 1), (5.5, 0.9))]
            cv.shape(polygon(cv.x, cv.y, box, 0.3), [("tape", "tape_dk", "brown")] if k != 2 else [("white", "white", "shade")], depth=2, cuts=(-0.2, -0.7))
        if q < 0.6:
            r = 6 + 16 * q
            for k in range(4):
                a = TAU * (k + 0.5) / 4
                cv.px[ellipse(cv.x, cv.y, 32 + r * math.cos(a), 32 + r * 0.7 * math.sin(a), 3.5 * (1 - q), 3 * (1 - q)) < 0] = C["shade"]

    def papers_pop(cv, q, i):
        for k in range(4):
            x, y, a = thrown(k, 4, q, 21, 0.9, 8, 1)
            if q < 0.9:
                sheet_at(cv, x, y, a + 2.6 * q, math.cos(5 * q + k) or 0.3, 7.5 * (1 - 0.3 * q), 9.5 * (1 - 0.3 * q), False)

    for name, draw in (("yarn", yarn_pop), ("cactus", cactus_pop), ("fishbowl", bowl_pop), ("papers", papers_pop), ("alarm", alarm_pop), ("cardboard", cardboard_pop)):
        clip(name, draw)
    return out


WAVE = (176, 40)


def wave():
    """The water of the fishbowl runs along the desk to both sides, and drips from the edge."""
    out = []
    for i in range(12):
        cv, q = Canvas(*WAVE), (i + 1) / 12
        half = 82 * (1 - (1 - q) ** 2.4)
        gone = max(0, (q - 0.55) / 0.45)
        x, y = cv.x - 88, cv.y - 24
        crest = 9 * (1 - q) ** 1.2 * np.exp(-((np.abs(x) - half * 0.86) / 11) ** 2) + 2.6 * (1 - gone)
        rows = np.abs(x) < half * (1 - 0.35 * gone)
        flat = rows & (y < 2) & (y > -crest + 0.7 * np.sin(x * 0.4 + i))
        if gone > 0:                                            # it breaks into puddles
            flat &= np.sin(x * 0.21 + 1.3) > 1.9 * gone - 1.1
        cv.px[flat] = C["blue_lt"]
        top = flat & ~np.roll(flat, 1, axis=0)
        cv.px[top] = C["white"]
        cv.px[np.roll(top, 1, axis=0) & flat & ~top] = C["sky"]
        low = flat & ~np.roll(flat, -1, axis=0)
        cv.px[low] = C["blue"]
        for k in range(14):                                     # drops above, and drips below the edge
            side = (k - 6.5) / 6.5
            dx, dy = side * half * 0.95, -4 - 16 * math.sin(math.pi * min(1, q * 1.5)) * (0.5 + 0.5 * ((k * 5) % 3) / 2)
            if q < 0.6:
                cv.shape(ellipse(x, y, dx, dy, 1.9, 2.1), [("sky", "blue", "blue_dk")], depth=2)
            elif k % 3 == 0:
                cv.px[ellipse(x, y, dx * 0.7, 3 + 11 * gone, 0.9, 1.9 * (1 - 0.6 * gone)) < 0] = C["blue_lt"]
        out.append(cv)
    return out


def sheets():
    """Name, clips, width, height, columns and extras of every sheet here."""
    turn = lambda draw: [draw(TAU * i / N) for i in range(N)]
    yield "yarn", {"still": [yarn()], "tumble": turn(yarn)}, 48, 48, 9
    yield "cactus", {"still": [cactus()], "tumble": turn(cactus)}, 48, 48, 9
    yield "fishbowl", {"still": [fishbowl()], "tumble": [fishbowl(0.42 * math.sin(TAU * i / N), TAU * i / N) for i in range(N)]}, 48, 48, 9
    yield "papers", {"still": [papers()], "tumble": turn(papers)}, 48, 48, 9
    yield "alarm", {"still": [alarm()], "tumble": [alarm(TAU * i / N, i + 1) for i in range(N)]}, 56, 56, 9
    yield "cardboard", {"still": [cardboard()], "tumble": [cardboard(0.3 * math.sin(TAU * i / N), math.cos(TAU * i / N) or 0.2) for i in range(N)]}, 48, 48, 9
