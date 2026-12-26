"""The aura of Boss Cat: tongues of raw instinct that rise from its outline. Drawn behind the cat, round the same pivot."""
import math
import numpy as np
import cat
from pixelkit import Canvas, C, blend, chain, ellipse, polygon, tidy

TAU = math.tau
W, H = 176, 160
PIVOT = (88, 154)


def body(x, y, run):
    """A soft hull that fits every pose, a little larger than the cat."""
    if run:
        return blend(ellipse(x, y, -8 * run, -28, 36, 17), ellipse(x, y, 27 * run, -44, 27, 24), 12)
    d = blend(ellipse(x, y, 0, -20, 27, 19), ellipse(x, y, 0, -66, 29, 23), 16)
    for a in (-1, 1):
        d = np.minimum(d, polygon(x, y, [(a * 8, -82), (a * 22, -100), (a * 26, -72)], 1))
    return d


def tongues(run, many):
    """Where each one starts, which way it leans and how long it is. Fixed numbers, so the loop closes."""
    rng = np.random.default_rng(17)
    out = []
    for k in range(many):
        q = (k + .5) / many
        if run:
            x, y = (-44 + 96 * q) * run, -36 - 24 * q
            out.append((x, y, -run * rng.uniform(16, 30), -rng.uniform(8, 20), rng.uniform(.8, 1.2), k * .382 % 1))
        else:
            a = -math.pi * (1.16 - 1.32 * q)                             # from one hip, over the head, to the other
            x, y = 30 * math.cos(a), -46 + 40 * math.sin(a)
            out.append((x, y, 9 * math.cos(a) + rng.uniform(-3, 3), -rng.uniform(26, 40), rng.uniform(.8, 1.2), k * .382 % 1))
    return out


def aura(i, n, power, run=0):
    """power: 0 nothing, 1 the boss, 1.5 the last seconds."""
    cv = Canvas(W, H)
    x, y = cv.x - PIVOT[0], cv.y - PIVOT[1]
    t = TAU * i / n
    d = body(x, y, run) - 7 * power - .8 * math.sin(2 * t)
    d += 1.3 * np.sin(np.arctan2(y + 46, x) * 9 + t) * power
    embers = []
    for bx, by, ax, ay, fat, off in tongues(run, 15 if power < 1.2 else 19):
        q = (i / n + off) % 1
        long = math.sin(math.pi * q ** .8) * power
        lift = 6 * q
        s = 4 * math.sin(TAU * q + off * 9)
        pts = [(bx + ax * long * p + s * p * p, by - lift + ay * long * p) for p in (0, .3, .6, .85, 1)]
        d = np.minimum(d, chain(x, y, pts, [r * fat * min(1.15, power + .1) for r in (9.5, 7.6, 4.8, 2.4, .6)]))
        if q > .55:                                                      # a spark leaves the tip
            embers.append((bx + ax * power * 1.05 + s, by - 6 + ay * power * (.7 + q * .62), q))
    floor = y < 0
    for depth, colour in ((0, "ink"), (2.6, "red_dk"), (4.6, "red"), (8, "pink"), (11.2, "white" if power > 1.2 else "frost")):
        m = tidy(d < -depth) & floor
        cv.px[m] = C[colour]
    for ex, ey, q in embers:
        for a in range(2 if q < .8 else 1):
            for b in range(2 if q < .8 else 1):
                cv.dot(ex + PIVOT[0] + a, ey + PIVOT[1] + b, "pink" if q < .8 else "red")
    if power > 1.2:                                                      # short arcs that crawl over it, never a flash
        for k in range(3):
            j = (i + k * 5) % 16
            if j < 5:
                a = -math.pi * (.12 + .38 * k) + j * .05
                r = np.array([32, 40, 43, 50])
                pts = [(p * math.cos(a + e) * .95, -50 + p * math.sin(a + e)) for p, e in zip(r, (0, .1, -.06, .05))]
                line = chain(x, y, pts, [.9, .9, .7, .4])
                cv.px[(line < 1.1) & floor] = C["ink"]
                cv.px[(line < 0) & floor] = C["frost"]
    return cv


def sheets():
    rise = [aura(i, 16, p) for i, p in enumerate((.3, .5, .8, 1.15, 1.5, 1.62, 1.5, 1.35, 1.2, 1.12))]
    clips = {"rise": rise, "burn": [aura((i + 10) % 16, 16, 1.1) for i in range(16)], "surge": [aura(i, 16, 1.55) for i in range(16)],
             "run_right": [aura(i, 10, 1, 1) for i in range(10)], "run_left": [aura(i, 10, 1, -1) for i in range(10)]}
    yield "boss_aura", W, H, 11, clips, ["burn", "surge", "run_right", "run_left"], PIVOT
