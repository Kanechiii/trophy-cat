"""How every place gets tougher with the cat's mood. Five looks: the first is the place as it is, the last belongs to Boss Cat.

A look is the same drawing with its colours moved along the palette, and new things drawn on it: scratches, weather, cracks.
The clear holes of a wall never change, and the board for the Cloud9 logo keeps its own colours in every look.
"""
import math
import numpy as np
import cat, extras, places
from cat import Pose
from extras import H, W, rect
from pixelkit import Canvas, C, capsule, chain, ellipse, polygon, tidy
from places import bands, paint, wrap

TAU = math.tau
LOOKS = (2, 3, 4, 5)
SOFT = ["white", "frost", "sky", "blue_lt", "blue", "blue_dk", "navy", "slate", "coal", "ink"]

# From evening, to night, to a storm in violet and rose, to red alert. Ink stays ink.
WALL = {
    2: {"frost": "sky", "sky": "blue_lt", "blue_lt": "blue", "blue": "blue_dk", "blue_dk": "navy", "navy": "slate", "rose": "rose", "pink": "pink"},
    3: {"white": "frost", "frost": "shade", "sky": "blue", "blue_lt": "blue_dk", "blue": "navy", "blue_dk": "slate", "navy": "coal", "shade": "deep", "deep": "slate", "tape": "tape_dk",
        "rose": "red_dk", "pink": "rose", "tape_dk": "slate"},
    4: {"white": "frost", "frost": "pink", "sky": "pink", "blue_lt": "rose", "blue": "slate", "blue_dk": "coal", "navy": "ink", "shade": "deep", "deep": "slate", "slate": "coal", "coal": "ink", "tape": "tape_dk",
        "rose": "red_dk", "pink": "rose", "tape_dk": "slate"},
    5: {"white": "pink", "frost": "rose", "sky": "red", "blue_lt": "red", "blue": "red_dk", "blue_dk": "coal", "navy": "ink", "shade": "rose", "deep": "red_dk", "slate": "coal", "coal": "ink", "tape": "rose", "tape_dk": "red_dk",
        "rose": "red_dk", "pink": "red"},
}
DESK = {
    2: {"sky": "blue_lt", "blue_lt": "blue"},
    3: {"white": "frost", "shade": "deep", "deep": "slate", "blue_lt": "navy", "sky": "blue", "blue": "navy", "tape": "tape_dk", "tape_dk": "slate"},
    4: {"white": "shade", "shade": "deep", "deep": "slate", "blue_lt": "rose", "sky": "pink", "blue": "rose", "slate": "coal", "tape": "tape_dk", "tape_dk": "slate"},
    5: {"white": "slate", "shade": "coal", "deep": "red_dk", "blue_lt": "red", "sky": "red", "blue": "red_dk", "slate": "coal", "coal": "ink", "tape": "slate", "tape_dk": "coal", "rose": "red", "pink": "red"},
}


def move(px, colours):
    """Swaps palette numbers, all at once."""
    table = np.arange(len(C) + 1)
    for a, b in colours.items():
        table[C[a]] = C[b]
    return table[px].astype(px.dtype)


# ---------- marks ----------
def claws(cv, x, y, size, dark="ink", light=None, lean=.35):
    """Three slashes of one paw. They only mark what is there, so a clear hole stays clear."""
    solid = cv.px > 0
    for k in range(3):
        long = size * (1, 1.2, .9)[k]
        a, b = x + k * size * .28, y + (0, -size * .08, size * .1)[k]
        pts = [(a + long * lean, b - long * .5), (a + long * .05, b), (a - long * lean, b + long * .5)]
        d = chain(cv.x, cv.y, pts, [.3, max(.8, size * .055), .3])
        if light:
            paint(cv, (chain(cv.x - 1, cv.y - 1, pts, [.3, max(.8, size * .055), .3]) < 0) & solid, light)
        paint(cv, (d < 0) & solid, dark)


def crack(cv, x, y, angle, long, colour, seed):
    """A thin broken line with two side branches."""
    rng = np.random.default_rng(seed)
    for branch in range(3):
        a, px, py = angle + (0, .8, -.7)[branch], x, y
        if branch:
            px, py = x + math.cos(angle) * long * .3 * branch, y + math.sin(angle) * long * .3 * branch
        for k in range(int(long * (1 if not branch else .4))):
            if k % 5 == 0:
                turn = a + rng.uniform(-.7, .7)
            px, py = px + math.cos(turn), py + math.sin(turn)
            if 0 <= int(py) < cv.px.shape[0] and 0 <= int(px) < cv.px.shape[1] and cv.px[int(py), int(px)]:
                cv.dot(px, py, colour)


def bolt(cv, x, y, tall, colour, seed):
    rng = np.random.default_rng(seed)
    pts = [(x, y)]
    for k in range(6):
        pts.append((pts[-1][0] + rng.uniform(3, 9) * (-1 if k % 2 else 1), y + tall * (k + 1) / 6))
    paint(cv, chain(cv.x, cv.y, pts, [1.5, 1.4, 1.2, 1, .8, .6, .4]) < 0, colour)
    a = pts[3]
    paint(cv, chain(cv.x, cv.y, [a, (a[0] + 9, a[1] + tall * .16), (a[0] + 7, a[1] + tall * .3)], [.8, .6, .3]) < 0, colour)


def clouds(cv, y, colour, rim, seed, big=1.0):
    """A ceiling of storm cloud. It joins itself sideways."""
    rng = np.random.default_rng(seed)
    d = cv.y - y
    for k in range(16):
        d = np.minimum(d, np.hypot(wrap(cv.x, k * 30 + rng.uniform(-6, 6)), (cv.y - y) * 1.3) - rng.uniform(9, 18) * big)
    paint(cv, d < 0, rim), paint(cv, d < -2.4, colour)


def moon(cv, x, y, r, face, spot):
    d = np.hypot(wrap(cv.x, x), cv.y - y)
    paint(cv, d < r, face)
    for a, b, q in ((-.35, -.3, .2), (.3, .15, .26), (-.2, .45, .15), (.4, -.45, .12)):
        paint(cv, (np.hypot(wrap(cv.x, x + a * r), cv.y - y - b * r) < q * r) & (d < r - 1), spot)


def stars(cv, y0, y1, n, seed, colours=("sky", "frost", "blue_lt")):
    rng = np.random.default_rng(seed)
    for x, y, c in zip(rng.integers(0, W, n), rng.integers(y0, y1, n), rng.integers(0, len(colours), n)):
        cv.dot(x, y, colours[c])


def streaks(cv, n, seed, colours, long, slope, y0=26, y1=130):
    """Rain, snow or speed: short slanted lines."""
    rng = np.random.default_rng(seed)
    for x, y, c in zip(rng.integers(0, W, n), rng.integers(y0, y1, n), rng.integers(0, len(colours), n)):
        for k in range(long):
            cv.dot((x - k * slope) % W, y + k, colours[c])


# ---------- what is behind the walls ----------
def sky_bands(cv, k):
    bands(cv, {2: [(0, "blue_dk"), (58, "blue"), (80, "blue_lt"), (98, "pink")], 3: [(0, "coal"), (52, "slate"), (84, "navy"), (108, "blue_dk")],
               4: [(0, "ink"), (50, "coal"), (80, "slate"), (104, "rose")], 5: [(0, "ink"), (52, "red_dk"), (100, "red")]}[k])


def room_back(k):
    cv = Canvas(W, H)
    sky_bands(cv, k)
    if k == 3:
        stars(cv, 52, 120, 90, 3), moon(cv, 104, 74, 13, "frost", "shade"), moon(cv, 398, 74, 13, "frost", "shade")
    if k == 4:
        clouds(cv, 58, "coal", "slate", 2)
        for x in (78, 372):
            bolt(cv, x, 62, 54, "frost", 5)
        streaks(cv, 150, 6, ("deep", "slate"), 6, .5, 56, 122)
    if k == 5:
        for x in (94, 386):
            moon(cv, x, 88, 26, "pink", "rose")
        clouds(cv, 56, "ink", "coal", 2)
    return cv


def aquarium_back(k):
    cv = places.aquarium_back()
    cv.px = move(cv.px, WALL[k] | {3: {"white": "frost"}, 4: {"navy": "ink", "blue_dk": "coal", "blue": "slate", "blue_lt": "slate", "sky": "rose"}, 5: {"blue_dk": "red_dk", "blue": "red_dk", "blue_lt": "red", "navy": "ink"}}.get(k, {}))
    if k == 4:                                                          # sharks, far away
        for x, y, s in ((70, 74, 1), (170, 104, -1), (330, 66, -1), (420, 100, 1)):
            u, v = wrap(cv.x, x) * s, cv.y - y
            d = np.minimum.reduce([ellipse(u, v, 0, 0, 19, 5.4), polygon(u, v, [(-15, 0), (-26, -9), (-22, 0), (-25, 6)]), polygon(u, v, [(-3, -4), (2, -13), (6, -3)]), polygon(u, v, [(1, 3), (-5, 11), (7, 3)])])
            paint(cv, tidy(d < 0), "ink"), cv.dot((x + s * 12) % W, y - 1, "red")
    if k == 5:                                                          # something very big is awake
        for x, s, tall in ((36, 1, 84), (84, -1, 60), (164, 1, 76), (208, -1, 92), (274, 1, 80), (324, -1, 62), (404, 1, 88), (446, -1, 70)):
            pts = [(x + s * 11 * math.sin(q * 5.2) * q, 172 - tall * q * 1.25) for q in np.linspace(0, 1, 12)]
            pts += [(pts[-1][0] + s * 6, pts[-1][1] - 1), (pts[-1][0] + s * 8, pts[-1][1] + 5)]
            r = list(np.linspace(9, 2.6, 12)) + [2.2, 1.6]
            m = chain(wrap(cv.x, x) + x, cv.y, pts, r) < 0
            paint(cv, m, "ink")
            for j in range(3, 11, 2):
                paint(cv, np.hypot(cv.x - pts[j][0] - s * r[j] * .3, cv.y - pts[j][1]) < r[j] * .34, "red_dk")
        for x in (122, 362):
            d = ellipse(cv.x, cv.y, x, 88, 17, 9)
            paint(cv, d < 2.4, "ink"), paint(cv, d < 0, "pink"), paint(cv, np.hypot(cv.x - x, cv.y - 88) < 7.6, "red"), paint(cv, ellipse(cv.x, cv.y, x, 88, 1.9, 6.6) < 0, "ink")
    return cv


def rooftop_back(k):
    base = places.rooftop_back()
    if k == 2:
        base.px = move(base.px, {"white": "gold_lt"} | {"sky": "pink", "pink": "rose", "blue_lt": "rose", "blue": "navy", "blue_dk": "slate", "navy": "coal", "rose": "red_dk"})
        base.px[base.px == C["gold_lt"]] = C["frost"]
        return base
    city = np.isin(base.px, [C["rose"], C["navy"]]) & (base.y > 86) | (base.y > 124)       # keep the towers, repaint the sky
    cv = Canvas(W, H)
    sky_bands(cv, k)
    if k == 3:
        stars(cv, 4, 90, 150, 3), moon(cv, 330, 70, 20, "frost", "shade")
    if k == 4:
        clouds(cv, 34, "ink", "slate", 2, 1.4), clouds(cv, 22, "coal", "slate", 8, 1.2)
        bolt(cv, 120, 44, 64, "frost", 5), bolt(cv, 366, 42, 60, "white", 9), streaks(cv, 220, 6, ("deep", "slate"), 7, .5, 30, 120)
    if k == 5:
        moon(cv, 418, 72, 34, "pink", "rose"), clouds(cv, 20, "ink", "red_dk", 2, 1.1)
    town = move(base.px, {3: {"rose": "slate", "navy": "coal", "blue_dk": "slate", "sky": "gold_lt"}, 4: {"rose": "slate", "navy": "ink", "blue_dk": "coal", "sky": "pink"}, 5: {"rose": "red_dk", "navy": "ink", "blue_dk": "coal", "sky": "red"}}[k])
    town[town == C["gold_lt"]] = C["frost"]
    cv.px[city] = town[city]
    if k == 5:                                                          # its own tower now
        rect(cv, 86, 70, 46, 80, "ink"), paint(cv, np.minimum(polygon(cv.x, cv.y, [(86, 72), (89, 52), (104, 70)]), polygon(cv.x, cv.y, [(132, 72), (129, 52), (114, 70)])) < 0, "ink")
        for x in (99, 119):
            paint(cv, ellipse(cv.x, cv.y, x, 86, 6, 3.4) < 0, "red"), rect(cv, x - 1, 83, 2, 6, "ink")
    return cv


def space_back(k):
    cv = places.space_back()
    if k == 2:
        cv.px = move(cv.px, {"blue_lt": "pink", "blue": "rose", "blue_dk": "red_dk", "coal": "slate"})
    elif k == 3:
        cv.px = move(cv.px, {"blue_lt": "blue_dk", "blue": "navy", "blue_dk": "slate", "coal": "navy", "pink": "deep", "rose": "slate"})
    else:
        cv.px = move(cv.px, {"blue_lt": "rose", "blue": "red_dk", "blue_dk": "coal", "coal": "red_dk", "sky": "pink", "frost": "pink"})
    if k in (3, 4):                                                     # a storm of rocks, with tails later on
        rng = np.random.default_rng(12)
        for n in range(16 if k == 3 else 12):
            x, y, r = rng.uniform(0, W), rng.uniform(34, 112), rng.uniform(2, 6)
            if k == 4:
                for j in range(3):
                    paint(cv, capsule(wrap(cv.x, x), cv.y - y, 0, 0, 20 + r * 4 - j * 8, -10 - r * 2 + j * 4, r * (1 - j * .28), .5) < 0, ("red_dk", "red", "pink")[j])
            d = np.hypot(wrap(cv.x, x), cv.y - y) + 1.1 * np.sin(4 * np.arctan2(cv.y - y, wrap(cv.x, x)) + n)
            paint(cv, d < r, "deep" if k == 3 else "ink"), paint(cv, np.hypot(wrap(cv.x, x + 1), cv.y - y - 1) + .8 < r * .8, "slate" if k == 3 else "slate")
    if k == 5:                                                          # a black hole in each window
        cv.px[:] = C["ink"]
        stars(cv, 28, 124, 130, 3, ("red", "pink", "red_dk", "red_dk"))
        for x in (120, 360):
            u, v = wrap(cv.x, x), cv.y - 74
            r, a = np.hypot(u, v * 2.1), np.arctan2(v * 2.1, u)
            swirl = (a / TAU * 3 + r / 26) % 1
            paint(cv, (r < 92) & (swirl < .5 - (r - 30) / 190), "red_dk"), paint(cv, (r < 72) & (swirl < .36 - (r - 24) / 200), "red"), paint(cv, (r < 46), "red"), paint(cv, r < 39, "pink"), paint(cv, np.hypot(u, v * 1.25) < 19, "ink")
    return cv


def train_back(k):
    base = places.train_back()
    cv = Canvas(W, H)
    sky_bands(cv, k)
    x = np.floor(cv.x)
    far = 98 - places.ridge(x, 1, ((4, 34), (9, 13), (24, 3)))
    if k == 3:
        stars(cv, 36, 90, 130, 3), moon(cv, 210, 56, 13, "frost", "shade")
    if k == 4:
        clouds(cv, 40, "coal", "slate", 2, 1.2)
    if k == 5:
        moon(cv, 240, 62, 26, "pink", "rose")
    land = move(base.px, {2: {"blue_lt": "blue_dk", "white": "pink", "shade": "navy", "deep": "slate", "frost": "blue_lt"}, 3: {"blue_lt": "slate", "white": "deep", "shade": "coal", "deep": "ink", "frost": "slate"},
                          4: {"blue_lt": "slate", "white": "deep", "shade": "coal", "deep": "ink", "frost": "slate"}, 5: {"blue_lt": "coal", "white": "red", "shade": "ink", "deep": "ink", "frost": "red_dk"}}[k])
    solid = cv.y > far
    cv.px[solid] = land[solid]
    if k == 5:                                                          # the snow has turned to lava
        for n, (a, b) in enumerate(((58, 78), (176, 74), (300, 80), (420, 76))):
            pts = [(a + 5 * math.sin(q * 3 + n), b + q * 9) for q in range(6)]
            paint(cv, (chain(wrap(cv.x, a) + a, cv.y, pts, [1, 1.6, 1.4, 2, 1.6, 2.6]) < 0) & solid, "red")
    return cv


def train_near(k):
    cv = places.train_near()
    cv.px = move(cv.px, {2: {"white": "sky", "frost": "blue_lt", "navy": "slate"}, 3: {"white": "deep", "frost": "slate", "navy": "ink"}, 4: {"white": "frost", "frost": "deep", "navy": "ink"}, 5: {"white": "red", "frost": "red_dk", "navy": "ink"}}[k])
    if k >= 4:
        streaks(cv, 260 if k == 4 else 90, 6, ("white", "frost", "shade") if k == 4 else ("pink", "red"), 2 if k == 4 else 3, 3 if k == 4 else -1, 38, 118)
    return cv


# ---------- walls ----------
SLASHES = {2: [(26, 150, 15)], 3: [(26, 150, 17), (452, 146, 20), (170, 222, 15)], 4: [(26, 148, 21), (452, 144, 24), (170, 220, 20), (318, 226, 18), (238, 148, 18)],
           5: [(24, 146, 27), (452, 142, 29), (150, 218, 24), (330, 222, 25), (92, 224, 19), (404, 214, 20)]}


def wall(name, k):
    draw = {"room": extras.room, "aquarium": places.aquarium_wall, "rooftop": places.rooftop_wall, "space": places.space_wall, "train": places.train_wall}[name]
    cv = draw()
    if name == "train":
        cv.px = move(cv.px, {2: {"rose": "red_dk", "pink": "rose", "blue_dk": "navy", "navy": "slate"}}.get(k, WALL[k] | {3: {"rose": "slate", "pink": "deep"}, 4: {"rose": "coal", "pink": "rose", "frost": "deep"}, 5: {"rose": "red_dk", "pink": "red"}}[max(k, 3)]))
    else:
        cv.px = move(cv.px, WALL[k])
    if name == "space" and k >= 4:                                      # red alert
        for x in range(30, W, 60):
            rect(cv, x - 9, 146, 18, 7, "ink"), rect(cv, x - 8, 147, 16, 5, "red" if k == 5 else "rose"), rect(cv, x - 8, 147, 16, 1, "pink")
    if name == "aquarium" and k >= 3:
        for j, (x, y, a) in enumerate(((18, 136, -.6), (222, 132, -2.4), (462, 134, -2.5), (258, 62, 2.8), (232, 164, -.4))[:k]):
            crack(cv, x, y, a, 18 + k * 4, "ink" if k < 5 else "pink", j)
    marks = [m for m in SLASHES[k] if name != "rooftop" or m[1] > 190]
    for x, y, size in marks:
        claws(cv, x, y, size, "ink" if k < 5 else "ink", {2: "blue_lt", 3: "blue", 4: "rose", 5: "red"}[k])
    if k >= 4:                                                          # the lower wall splits
        for j, (x, a) in enumerate(((60, 1.2), (286, 1.8), (428, 1.4), (212, 1.7))[:k - 1]):
            crack(cv, x, 193, a, 40, "ink" if k == 4 else "red", 20 + j)
    return cv


def cat_face(cv, x, y, s, face, eyes, nose):
    d = np.minimum.reduce([ellipse(cv.x, cv.y, x, y + 2 * s, 17 * s, 12 * s), polygon(cv.x, cv.y, [(x - 16 * s, y), (x - 15 * s, y - 18 * s), (x - 3 * s, y - 8 * s)]), polygon(cv.x, cv.y, [(x + 16 * s, y), (x + 15 * s, y - 18 * s), (x + 3 * s, y - 8 * s)])])
    paint(cv, tidy(d < 0), face)
    for a in (-1, 1):
        e = np.maximum(ellipse(cv.x, cv.y, x + a * 7 * s, y + s, 5 * s, 4 * s), y - 1.5 * s + (cv.x - x) * -a * .45 + 2.2 * s - cv.y)
        paint(cv, e < 0, eyes), rect(cv, int(x + a * 7 * s) - 1, int(y - s), 2, int(4 * s), "ink")
    rect(cv, int(x) - 1, int(y + 6 * s), 3, 2, nose)


def arena(k, teams):
    cv = places.arena_stage(teams)
    old = cv.px.copy()
    cv.px = move(cv.px, {"rose": "rose", "pink": "pink"} | ({2: {"blue_dk": "navy", "navy": "slate", "blue": "blue_dk", "sky": "blue_lt"}, 3: {"blue_dk": "slate", "navy": "coal", "blue": "navy", "sky": "blue"},
                                4: {"blue_dk": "coal", "navy": "ink", "blue": "rose", "sky": "pink"}, 5: {"blue_dk": "coal", "navy": "ink", "blue": "red_dk", "sky": "red", "slate": "red_dk", "deep": "red"}}[k]))
    if teams:
        show = (np.abs(cv.x - 240) < 95) & (np.abs(cv.y - 39) < 24)     # the big screen has its own light
        cv.px[show] = old[show]
        if k >= 4:                                                      # it takes over the broadcast
            paint(cv, show, "coal" if k == 4 else "red_dk")
            paint(cv, show & (np.floor(cv.y) % 4 == 0), "slate" if k == 4 else "coal")
            cat_face(cv, 240, 42, 1.4, "ink", "rose" if k == 4 else "red", "rose")
            for a in (-1, 1):
                for j in range(3):
                    paint(cv, (np.abs(np.abs(cv.x - 240 - a * (52 + j * 13)) - (22 - np.abs(cv.y - 39)) * .4 * a * 0 - 0) < 3.4) & (np.abs(cv.y - 39) < 13 - j * 2) & show, "rose" if k == 4 else "red")
        board = (np.abs(cv.x - 420) < 29) & (np.abs(cv.y - 35) < 29)    # the Cloud9 logo hangs here: never changed
        cv.px[board] = old[board]
    for x, y, size in [m for m in SLASHES[k] if m[1] > 190]:
        claws(cv, x, y, size, "ink", {2: "blue", 3: "blue", 4: "rose", 5: "red"}[k])
    if k >= 4:
        for j, x in enumerate((60, 286, 428)):
            crack(cv, x, 193, 1.4, 40, "ink" if k == 4 else "red", 20 + j)
    return cv


# ---------- desks ----------
def desk(draw, k):
    """440 x 36, and row 0 stays the surface. Scratches first, then cracks, then the desk of a boss."""
    cv = draw()
    cv.px = move(cv.px, DESK[k])
    rng = np.random.default_rng(40)
    for n in range({2: 4, 3: 8, 4: 13, 5: 16}[k]):
        x = 14 + (n * 97) % 412
        for j in range(3 if k > 2 else 2):
            for q in range(6):
                cv.dot(x + j * 4 - q * .7, 2 + q + j % 2, "deep" if k == 2 else "ink")
    if k >= 4:
        for n, x in enumerate((74, 190, 252, 366, 306)[:3 if k == 4 else 5]):     # chips in the lower edge
            wide = 5 + n % 3
            paint(cv, polygon(cv.x, cv.y, [(x - wide, 13.5), (x, 6), (x + wide, 13.5)]) < 0, "ink")
    if k == 5:                                                          # spikes under the front edge and a red line of light
        rect(cv, 4, 8, 432, 1, "red_dk"), rect(cv, 4, 7, 432, 1, "red")
        for n in range(27):
            x = 14 + n * 16
            if min(abs(x - c) for c in (48, 220, 392)) < 22:
                continue
            d = polygon(cv.x, cv.y, [(x - 5, 12), (x + 5, 12), (x, 22)])
            paint(cv, d < .9, "ink"), paint(cv, d < -.6, "slate"), paint(cv, (d < -.6) & (cv.x < x), "deep")
    return cv


def pictures():
    for k in LOOKS:
        yield f"room_1_sky_m{k}", room_back(k)
        yield f"room_2_wall_m{k}", wall("room", k)
        yield f"room_3_shelf_m{k}", desk(extras.shelf, k)
        for name, back in (("aquarium", aquarium_back), ("rooftop", rooftop_back), ("space", space_back), ("train", train_back)):
            yield f"place_{name}_back_m{k}", back(k)
            yield f"place_{name}_wall_m{k}", wall(name, k)
            yield f"place_{name}_shelf_m{k}", desk(getattr(places, f"{name}_shelf"), k)
        yield f"place_train_near_m{k}", train_near(k)
        cv = Canvas(W, H)
        rect(cv, 0, 0, W, H, {2: "coal", 3: "ink", 4: "ink", 5: "ink"}[k])
        yield f"place_arena_back_m{k}", cv
        yield f"place_arena_wall_m{k}", arena(k, True)
        yield f"place_arena_side_m{k}", arena(k, False)
        yield f"place_arena_shelf_m{k}", desk(places.arena_shelf, k)


# ---------- behind Boss Cat ----------
SHADOW = (264, 160)


def shadow(i, n, finale=False):
    """A shadow far bigger than the cat, with its eyes lit. It breathes, and blinks once. In the finale it grins."""
    w, h = SHADOW
    cv = Canvas(w, h)
    up = (2.4 if finale else 1.6) * math.sin(TAU * i / n)
    x, y = cv.x - w / 2, cv.y
    d = np.minimum.reduce([ellipse(x, y, 0, 62 - up, 80, 42), ellipse(x, y, 0, 176, 104 + up, 76),
                           polygon(x, y, [(-76, 54 - up), (-70, 5 - up), (-24, 28 - up)], 2), polygon(x, y, [(76, 54 - up), (70, 5 - up), (24, 28 - up)], 2)])
    for a in (-1, 1):
        d = np.minimum(d, polygon(x, y, [(a * 70, 60 - up), (a * 96, 78 - up), (a * 66, 86 - up)], .5))
    edge = d + 1.4 * np.sin(np.arctan2(y - 90, x) * 40)                 # ruffled fur
    paint(cv, tidy(edge < 1.8) & (y < h - 1), "red"), paint(cv, tidy(edge < 0), "ink")
    shut = 1 if finale else {30: .6, 31: .2, 32: .2, 33: .6}.get(i, 1)
    for a in (-1, 1):
        u, v = (x - a * 44) * a, y - 50 + up                            # u grows outwards
        e = np.maximum(ellipse(u, v, 0, 0, 21, (15 if finale else 13) * shut), -5 * shut - u * .42 - v)
        paint(cv, e < 0, "red_dk"), paint(cv, e < -1.6, "red"), paint(cv, (e < -1.6) & (v > 5 * shut), "pink")
        paint(cv, (ellipse(u, v, -1, 2, 3, 12) < 0) & (e < 0), "ink")
    if finale:                                                          # wide enough to show past the cat's own head
        curve = 84 - up - (x / 60) ** 2 * 16
        tall = 11 * np.sqrt(np.clip(1 - (x / 62) ** 2, 0, 1))
        gap = np.abs(y - curve)
        paint(cv, (np.abs(x) < 62) & (gap < tall + 1.4), "red_dk"), paint(cv, (np.abs(x) < 62) & (gap < tall), "ink")
        paint(cv, (np.abs(x) < 60) & (gap < tall) & (gap > tall * np.abs((x + 6) % 12 - 6) / 6 + .6), "pink")
    return cv


AIR = (480, 160)


def air(i, n, paths):
    """Sparks rise slowly, four after one another on each path. Small and few, so nothing hides a trophy."""
    cv = Canvas(*AIR)
    rng = np.random.default_rng(31)
    for k in range(paths):
        x0, start, sway = (k + rng.uniform(.1, .9)) * W / paths, rng.uniform(0, 1), rng.uniform(8, 20)
        for j in range(4):
            q = (start + (j + i / n) / 4) % 1
            x, big = (x0 + sway * math.sin(TAU * q * 1.5 + k)) % (W - 4) + 1, k % 3 == 0 and q < .6
            rect(cv, int(x), int(158 - q * 156), 1 + big, 1 + big, ("pink", "red" if paths > 7 else "rose", "red_dk")[min(2, int(q * 3))])
    return cv


def sheets():
    yield "boss_shadow", *SHADOW, 7, {"loom": [shadow(i, 48) for i in range(48)], "finale": [shadow(i, 24, True) for i in range(24)]}, ["loom", "finale"]
    yield "mood_air", *AIR, 4, {clip: [air(i, 16, paths) for i in range(16)] for clip, paths in (("few", 6), ("many", 11), ("finale", 20))}, ["few", "many", "finale"]


PLAIN = ["room_1_sky", "room_2_wall", "room_3_shelf", *places.PICTURES]
PICTURES = [f"{name}_m{k}" for name in PLAIN for k in LOOKS]
