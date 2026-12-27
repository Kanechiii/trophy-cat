"""The things the cat drops to trick people, and what is left of them after a click. None of them may look like a trophy that is worth saving."""
import math
import numpy as np
from pixelkit import Canvas, C, capsule, chain, ellipse, grow, polygon
from extras import turned

TAU = math.tau
N = 16


def yarn(angle=0.0, wide=1.0):
    """`wide` presses it flat on what it lands on, or stretches it on the way up. The bottom stays where it is."""
    cv = Canvas(48, 48)
    cv.x, cv.y = 24 + (cv.x - 24) / wide, 38 + (cv.y - 38) * wide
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
    cv = Canvas(48, 48)
    u, v = turned(cv, angle)
    skin = ("green_lt", "green", "green_dk")
    for pts in ([(-6, 1), (-12, 0), (-13, -7)], [(6, -2), (12, -4), (13, -11)]):
        cv.shape(chain(u, v, pts, [3.2, 3.2, 2.8]), [skin], depth=4)
    cv.shape(capsule(u, v, 0, 5, 0, -12, 8, 6.4), [skin], depth=6)
    for x in (-3, 3):
        cv.px[(np.abs(u - x) < 0.55) & (v > -14) & (v < 5)] = C["green_dk"]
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


def bent_sheet(cv, x, y, roll=0.0, tip=0.0, bend=0.0, w=9.0, h=11.5, written=True):
    """One sheet of real paper: it leans by `roll`, tips towards us by `tip`, and its two sides curl up by `bend`."""
    s, t = np.meshgrid(np.linspace(-1, 1, 90), np.linspace(-1, 1, 110))
    p, q = s * w * (1 - 0.12 * abs(bend)), t * h
    z = bend * 6.5 * (s * s - 0.4) + bend * 2.2 * s * t
    slope = 2 * bend * 6.5 * s / w
    ct, st = math.cos(tip), math.sin(tip)
    q, depth = q * ct - z * st, q * st + z * ct
    cr, sr = math.cos(roll), math.sin(roll)
    px, py = (x + p * cr - q * sr).astype(int).ravel(), (y + p * sr + q * cr).astype(int).ravel()
    face = ct > 0
    tone = np.where(slope > 0.55, 1, 0) if face else np.where(slope < -0.4, 1, 2)
    if face and written:
        line = (np.abs((t * h + 7) % 3.6 - 0.8) < 0.75) & (np.abs(s) < 0.68) & (t * h < 4.6) & (t * h > -8.4)
        tone = np.where(line & (abs(ct) > 0.5), 3, tone)
        tone = np.where(np.hypot(s * w - 4.4, t * h - 7.6) < 2, 4, tone)
    colours = np.array([C["white"], C["shade"], C["frost"], C["deep"], C["blue"]])
    ok = (px >= 0) & (px < cv.w) & (py >= 0) & (py < cv.h)
    order = np.argsort(depth.ravel()[ok], kind="stable")
    layer = np.zeros(cv.px.shape, np.uint8)
    layer[py[ok][order], px[ok][order]] = colours[tone].ravel()[ok][order]
    mask = layer > 0
    cv.px[grow(mask) & ~mask] = C["ink"]
    cv.px[mask] = layer[mask]


def papers(phase=0.0, still=False):
    """A loose stack that sways: at the end of each swing it leans and curls, and in the middle it lies flat on the air."""
    cv = Canvas(64, 56)
    for dx, dy, turn, late in ((-5, 4, -0.34, 0.9), (4, 2, 0.28, 0.5), (0, -1, -0.04, 0.0)):
        a = phase - late
        swing = 0 if still else math.sin(a)
        bent_sheet(cv, 32 + dx - 3 * swing * late, 28 + dy + 2 * abs(swing) * late, turn - 0.52 * swing, 0.35 + (0 if still else 0.42 * math.cos(2 * a)), 0.12 if still else 0.75 * swing, 10, 12.5)
    return cv


def paper(phase, over=False):
    """One sheet on its way down. `over` lets it turn over as well."""
    cv = Canvas(40, 40)
    bent_sheet(cv, 20, 20, -0.6 * math.sin(phase), phase if over else 0.5 + 0.6 * math.cos(2 * phase), 0.85 * math.sin(phase + 0.4), 9, 11.5)
    return cv


def paper_flat():
    """It lies on the floor, seen from the front, with one corner still up."""
    cv = Canvas(40, 40)
    x, y = cv.x - 20, cv.y - 30
    cv.shape(polygon(x, y, [(-9, -3), (12, -3), (7, 4), (-14, 4)], 0.3), [("white", "white", "shade")], depth=3)
    for k, wide in enumerate((13, 11)):
        cv.px[(np.abs(y + 0.9 - k * 2.4) < 0.6) & (np.abs(x + 1.4 + k * 1.6) < wide / 2)] = C["deep"]
    cv.shape(polygon(x, y, [(12, -3), (6, -3), (11, -7)], 0.2), [("frost", "shade", "shade")], depth=2)
    return cv


def alarm(angle=0.0, ring=0, waves=0.0):
    """Like the good clock, but red, with hands on its face and bells that shake."""
    cv = Canvas(88, 64)
    u, v = turned(cv, angle)
    if waves:                                                   # the noise it makes, running out to both sides
        for side in (-1, 1):
            for k in range(2):
                q = (waves + k / 2) % 1
                r, a = 22 + 17 * q, np.arctan2(cv.y - 26, side * (cv.x - 44))
                cv.shape(np.where(np.abs(a) < 0.62 - 0.12 * q, np.abs(np.hypot(cv.x - 44, cv.y - 26) - r) - (1.5 - 0.7 * q), 9.0), [("gold_lt", "gold", "gold_dk")], depth=2)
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
            cv.shape(polygon(cv.x, cv.y, pts, 0.4), [("tape", "tape_dk", "brown")] if k % 3 else [("green_lt", "green", "green_dk")], depth=3)
        for k in range(9):                                      # a few spines shoot straight out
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

    for name, draw in (("yarn", yarn_pop), ("cactus", cactus_pop), ("fishbowl", bowl_pop), ("alarm", alarm_pop), ("cardboard", cardboard_pop)):
        clip(name, draw)
    return out


def boom():
    """The cactus goes off: a spiky green burst, and every prickle flies."""
    out = []
    for i in range(10):
        cv, q = Canvas(128, 128), (i + 1) / 10
        x, y = cv.x - 64, cv.y - 64
        a, r = np.arctan2(y, x), np.hypot(x, y)
        if q <= 0.7:                                            # the burst opens, then only its rim is left
            size = 15 + 21 * min(1, q / 0.35) ** 0.6
            saw = np.abs(((a / TAU * 13 + 0.12 * i) % 1) - 0.5) * 2
            star = r - size * (0.66 + 0.4 * saw ** 1.4)
            hole = max(0, (q - 0.3) / 0.4) * size * 1.02
            d = np.maximum(star, hole - r) if hole > 0 else star
            if (d < -0.5).any():
                cv.shape(d, [("green_lt", "green", "green_dk")], depth=5, cuts=(0.2, -0.3))
            core = r - (size * 0.5 if q < 0.35 else 0)
            if q < 0.35:
                cv.px[core < 0] = C["white"]
        for k in range(22):
            b = TAU * k / 22 + 0.09 * ((k * 7) % 5)
            speed = 0.72 + 0.28 * ((k * 5) % 7) / 6
            near = (10 + 47 * q ** 0.5) * speed
            long = 9 * (1 - 0.55 * q)
            if near + long > 58 or q > 0.95:
                continue
            fall = 9 * q * q
            line = capsule(x, y - fall, near * math.cos(b), near * math.sin(b), (near + long) * math.cos(b), (near + long) * math.sin(b), 1.5, 0.4)
            cv.px[(line < 1) & (cv.px == 0)] = C["ink"]
            cv.px[line < 0] = C["white" if k % 3 else "green_lt"]
        for k in range(8):                                      # bits of the pot and of the plant
            px, py, b = thrown(k, 8, q, 40, 0.95, 42, 1)
            px, py = px + 32, py + 32
            size = 6.4 * (1 - 0.6 * q)
            if py < 120:
                pts = [(px + size * math.cos(b + 6 * q + c), py + size * math.sin(b + 6 * q + c)) for c in (0, 2.2, 4.1)]
                cv.shape(polygon(cv.x, cv.y, pts, 0.4), [("tape", "tape_dk", "brown")] if k % 2 else [("green_lt", "green", "green_dk")], depth=3)
        out.append(cv)
    return out


def swimmer(i, n=8):
    """The toy fish out of the water. It bends up and down, and the key in its back keeps turning."""
    cv = Canvas(40, 36)
    bend = math.sin(TAU * i / n)
    x, y = cv.x - 20, cv.y - 20
    y = y + bend * 3.2 * (np.abs(x) / 9) ** 1.6
    red = [("red", "red", "red_dk")]
    turn = math.cos(TAU * i / n)
    cv.shape(capsule(x, y, -1, -5, -1, -10, 0.8, 0.8), [("shade", "slate", "coal")], depth=2)
    wide = max(0.9, 5 * abs(turn))
    cv.shape(np.maximum(np.abs(x + 1) - wide, np.abs(y + 11) - 1.6 - 0.7 * np.abs(x + 1) / 5), [("deep", "slate", "coal")], depth=3)
    cv.shape(polygon(x, y, [(-7, 0), (-14, -6), (-12, 0), (-14, 6)], 0.6), red, depth=4)
    body = cv.shape(ellipse(x, y, 0, 0, 10, 6.4), red, depth=5, cuts=(0.2, -0.3))
    cv.px[body & (np.hypot(x + 3, y + 3) < 1.5)] = C["pink"]
    cv.px[body & (np.abs(y - 2.2) < 0.55) & (x < 5)] = C["red_dk"]                  # the seam of a tin toy
    for k in (-5, 0):
        cv.px[body & (np.hypot(x - k, y - 4) < 0.8)] = C["shade"]                   # and its rivets
    cv.px[np.hypot(x - 5.4, y + 1.2) < 2.1] = C["white"]
    cv.px[np.hypot(x - 5.8, y + 1.2) < 1.1] = C["ink"]
    return cv


SPLAT = (160, 72)
FLOOR = 56


def splat(size):
    """Water hits the floor: a crown jumps up, drops fly in arcs, and the puddle spreads and dries."""
    out = []
    n = 16
    for i in range(n):
        cv, q = Canvas(*SPLAT), (i + 1) / n
        x, y = cv.x - 80, cv.y - FLOOR
        wide = size * (1 - (1 - min(1, q * 1.9)) ** 2.2) * (1 if q < 0.62 else 1 - ((q - 0.62) / 0.38) ** 1.6)
        if wide > 2:                                            # the puddle lies flat, with a wobbly edge
            a = np.arctan2(y * 5, x)
            edge = 1 + 0.09 * np.sin(a * 5 + 1) + 0.05 * np.sin(a * 9 + i * 0.5)
            pool = ellipse(x, y - 2, 0, 0, wide, max(1.8, wide * 0.105)) - (edge - 1) * 4
            cv.shape(pool, [("sky", "blue_lt", "blue")], depth=4, cuts=(0.1, -0.5), line="navy")
            cv.px[(np.abs(y - 1) < 0.6) & (np.abs(np.abs(x + wide * 0.2) - wide * 0.2) < wide * 0.13)] = C["white"]
        if q < 0.5:                                             # the crown
            s = q / 0.5
            up = size * 0.78 * math.sin(math.pi * min(1, s * 0.9 + 0.12))
            half = size * (0.34 + 0.42 * s)
            b = np.clip(x / half, -1.2, 1.2) + 0.05 * np.sin(y * 0.35 + i)
            tongues = 0.5 + 0.5 * np.cos(b * math.pi * 3) ** 2          # tongues of water round a hollow middle
            rim = up * (0.5 + 0.5 * np.abs(b) ** 1.3) * tongues * np.clip((1 - np.abs(b)) * 7, 0, 1)
            wall = (y < 1) & (y > -rim) & (np.abs(b) < 1)
            wall = grow(wall) & (y < 1)
            thin = 0.25 + 0.5 * s                                       # it tears open from below as it falls back
            hole = (y > -rim * thin) & (np.abs(b) < 0.86) & (s > 0.42)
            wall &= ~hole
            cv.px[grow(wall) & ~wall & (y < 1) & (cv.px == 0)] = C["navy"]
            cv.px[wall] = C["sky"]
            cv.px[wall & (y > -rim * 0.55)] = C["blue_lt"]
            cv.px[wall & (y < -rim + 2.4)] = C["white"]
        for k in range(12):                                     # drops
            b = (k - 5.5) / 5.5
            t = q * 1.7 - 0.05 * (k % 3)
            if not 0 < t < 1:
                continue
            dx = b * size * (0.3 + 0.95 * t)
            dy = -size * (0.75 + 0.35 * ((k * 5) % 4) / 3) * (1 - 0.35 * abs(b)) * 4 * t * (1 - t)
            if -dy > 1.5 and abs(dx) < 77 and dy > -FLOOR + 4:
                cv.shape(ellipse(x, y, dx, dy, 2.1, 2.4 + 0.7 * abs(1 - 2 * t)), [("white", "sky", "blue")], depth=2, line="navy")
        out.append(cv)
    return out


def drops():
    """Water on its way from the glass to the floor."""
    out = []
    for size, long in ((1.6, 1.0), (2.1, 2.0), (2.5, 3.2)):
        cv = Canvas(16, 16)
        cv.shape(np.minimum(ellipse(cv.x, cv.y, 8, 9, size, size), capsule(cv.x, cv.y, 8, 9, 8, 9 - long * 1.6, size * 0.8, 0.4)), [("white", "sky", "blue")], depth=2, line="navy")
        out.append(cv)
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
    yield "yarn", {"still": [yarn()], "tumble": turn(yarn), "squash": [yarn(0.4, 1.14), yarn(0.5, 1.3), yarn(0.6, 1.14)], "stretch": [yarn(0.8, 0.9)]}, 48, 48, 9
    yield "cactus", {"still": [cactus()], "tumble": turn(cactus)}, 48, 48, 9
    yield "fishbowl", {"still": [fishbowl()], "tumble": [fishbowl(0.42 * math.sin(TAU * i / N), TAU * i / N) for i in range(N)]}, 48, 48, 9
    yield "papers", {"still": [papers(still=True)], "tumble": turn(papers)}, 64, 56, 9
    yield "alarm", {"still": [alarm()], "tumble": [alarm((0.24 if i % 2 else -0.24) * (1 if i % 4 < 2 else 0.6), i + 1, (i + 1) / 8) for i in range(N)]}, 88, 64, 9
    yield "cardboard", {"still": [cardboard()], "tumble": [cardboard(0.3 * math.sin(TAU * i / N), math.cos(TAU * i / N) or 0.2) for i in range(N)]}, 48, 48, 9
