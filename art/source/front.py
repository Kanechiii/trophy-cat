"""The cat close up: it jumps off the desk to the player and plays with the screen.

Every frame is drawn at its own size from the same shapes, so nothing is scaled afterwards.
Positions are in the units of the small cat in cat.py, and `s` says how many pixels one unit is.
"""
import math
from dataclasses import dataclass, replace
import numpy as np
from pixelkit import Canvas, C, blend, capsule, chain, ellipse, grow, polygon, tidy

W, H = 288, 272
CX, BASE = 144, 256      # pivot: the middle of the cat, on the floor it sits on
NEAR = 2.3               # pixels to a unit when it sits at the screen
STEPS = 8                # sizes between the desk and the screen
TAU = math.tau

WHITE = ("white", "shade", "deep")
BLACK = ("slate", "coal", "coal")
COLLAR = ("blue_lt", "blue", "blue_dk")


@dataclass
class Look:
    s: float = NEAR
    sink: float = 0.0          # the body sinks this many units, + is down
    squash: float = 0.0
    head_x: float = 0.0
    head_y: float = 0.0
    tilt: float = 0.0
    close: float = 1.0         # the head grows as it comes to the glass
    look_x: float = 0.0        # -1 to 1
    look_y: float = 0.0
    lid: float = 1.0           # 1 wide open, 0 shut
    wide: float = 0.0          # 0 calm pupils, 1 round and black, ready to pounce
    glad: float = 0.0          # above 0.5 the shut eyes smile
    ear_l: float = 0.0
    ear_r: float = 0.0
    mouth: str = "calm"        # calm, open, flat
    nose: float = 0.0          # pressed flat on the glass
    left: tuple = None         # a paw on the glass: x, y, how flat it is pressed
    right: tuple = None
    tail: float = 0.0


def fill(cv, sdf, colour):
    cv.px[sdf < 0] = C[colour]


def paw(cv, x, y, s, root, at):
    """An arm that reaches to the glass, and the paw on it with its pink pads."""
    px, py, flat = at
    side = 1 if px > root[0] else -1
    mid = ((root[0] + px) / 2 + side * 2.5, (root[1] + py) / 2 + 4)
    arm = chain(x, y, [root, mid, (px, py + 3)], [6.4, 6.4, 7.0]) * s
    before = np.isin(cv.px, [C["white"], C["shade"], C["deep"]])
    m = cv.shape(arm, [WHITE], depth=8 * s, cuts=(-0.05, -0.5), line=None)
    ring = grow(m) & ~m
    cv.px[ring] = np.where(before[ring], C["deep"], C["ink"])
    r = 8.2 + 1.5 * flat
    pad = ellipse(x, y, px, py, r, r * .93)
    for i, up in ((-1.5, -4.6), (-.52, -7.0), (.52, -7.0), (1.5, -4.6)):      # four toes
        pad = blend(pad, np.hypot(x - px - i * (4.3 + flat), y - py - up - .5) - (3.3 + .5 * flat), 1.2)
    cv.shape(pad * s, [WHITE], depth=8 * s, cuts=(-0.25, -0.62))
    if flat < 0.05:
        return
    bean = blend(ellipse(x, y, px - 2.1, py + 3.0, 3.0, 2.6), ellipse(x, y, px + 2.1, py + 3.0, 3.0, 2.6), 2)
    bean = blend(bean, ellipse(x, y, px, py + .6, 2.9, 2.6), 2)
    toes = [np.hypot((x - px - i * (4.3 + flat)), (y - py - up) * .85) - 1.65 for i, up in ((-1.5, -3.9), (-.52, -6.3), (.52, -6.3), (1.5, -3.9))]
    pads = np.minimum.reduce([bean, *toes])
    fill(cv, pads, "pink")
    shade = np.maximum(pads, -(np.hypot(x + .9 - px, y + 1.2 - py - 2.2) - 4.2))
    cv.px[(shade < 0) & (y > py + 1)] = C["rose"]


def eye(cv, u, v, s, side, p):
    """`side` is -1 for the eye in the white fur and 1 for the one in the black patch."""
    dark = side > 0
    x, y = u - side * 12, v + .8
    rx, ry = 7.1, 6.6
    if p.lid < .12:                                         # shut: one soft line
        way = -1 if p.glad > .5 else 1
        curve = np.abs(y - way * (2.6 - (x / 3.6) ** 2 * .9) + way * .6) - .62
        cv.px[(np.maximum(curve, np.abs(x) - 5.8) < 0)] = C["sky" if dark else "ink"]
        return
    ball = ellipse(x, y, 0, 0, rx, ry)
    lid = -ry + (1 - p.lid) * 2 * ry                        # the upper lid's edge
    cut = lid + .035 * x * x * (1 - p.lid) - y
    if dark:
        cv.px[(ball < 1.7) & (y > lid - 1)] = C["slate"]
    cv.px[(ball < .75) & (cut < .75)] = C["ink"]
    inside = (ball < -.25) & (cut < -.25)
    for edge, colour in ((-9, "navy"), (-3.4, "blue_dk"), (-.8, "blue"), (2.4, "blue_lt"), (4.6, "sky")):
        cv.px[inside & (y > edge)] = C[colour]
    lx, ly = p.look_x * 2.5, p.look_y * 1.9
    pupil = ellipse(x, y, lx, ly, 2.3 + 2.3 * p.wide, 4.5 + .4 * p.wide)
    cv.px[inside & (pupil < 0)] = C["ink"]
    cv.px[inside & (ellipse(x, y, lx - 2.1, ly - 2.3, 1.75, 1.75) < 0)] = C["white"]
    cv.px[inside & (ellipse(x, y, lx + 2.4, ly + 2.4, .85, .85) < 0)] = C["white"]


def head(cv, x, y, s, hx, hy, p):
    s = s * p.close
    ca, sa = math.cos(p.tilt), math.sin(p.tilt)
    dx, dy = (x - hx) / p.close, (y - hy) / p.close
    u, v = dx * ca + dy * sa, -dx * sa + dy * ca
    for side, flat in ((-1, p.ear_l), (1, p.ear_r)):
        tx, ty = side * (22.5 + 10 * flat), -33 + 14 * flat
        ear = polygon(u, v, [(side * 6, -13), (tx - side * 1.2, ty), (tx + side * .4, ty), (side * 23.5, -6)], .9)
        cv.shape(ear * s, [BLACK if side > 0 else WHITE], depth=7 * s, cuts=(.05, -.45))
        inner = polygon(u, v, [(side * 12.5, -13), (tx - side * 1.6, ty + 7.5), (side * 21, -9)])
        fill(cv, inner, "pink")
        fill(cv, np.maximum(inner, u * side - 15.2 - 3 * flat), "rose")
        for k in (0, 1, 2):                                 # soft hair in the ear
            tuft = polygon(u, v, [(side * (9 + 3.4 * k), -8), (side * (13.4 + 2.4 * k), -20 + 1.5 * k), (side * (14 + 3 * k), -8)])
            fill(cv, np.maximum(tuft, inner - .4), "slate" if side > 0 else "white")
    skull = blend(ellipse(u, v, 0, -3, 25.5, 17.5), ellipse(u, v, 0, 6, 28 + 1.6 * p.nose, 13), 8)
    for side in (-1, 1):
        for tuft in ([(20, 0), (31.5, 7), (25, 9.6)], [(19, 5), (30.5, 11.4), (22, 13)], [(16, 8), (26, 16), (14, 16.5)]):
            skull = np.minimum(skull, polygon(u, v, [(side * a, b) for a, b in tuft], .25))
    ragged = .55 * np.sin(np.arctan2(v + 4, u - 17) * 13)
    patch = (ellipse(u, v, 17, -4, 14, 15) + ragged < 0) | (ellipse(u, v, 23, -17, 16, 13) + ragged < 0)
    muzzle = ellipse(u, v, 0, 9, 11.5 + 2 * p.nose, 8) < 0
    fur = cv.shape(skull * s, [WHITE, BLACK], patch & ~muzzle, depth=17 * s, cuts=(-.10, -.52))
    for a, b in ((-7.2, 3.2), (-3.2, 5), (.8, 3.4)):        # brow stripes
        cv.px[fur & ~patch & (capsule(u, v, a, -19.5, a + .5, -19.5 + b, .55, .15) < 0)] = C["shade"]
    for a, b in ((12, 4), (16, 5.4), (20, 3.4)):
        cv.px[fur & patch & (capsule(u, v, a, -19, a - .3, -19 + b, .5, .15) < 0)] = C["slate"]
    fill(cv, np.maximum(ellipse(u, v, 0, 10, 10 + 2 * p.nose, 6.6), -ellipse(u, v, 0, 8.7, 10.6 + 2 * p.nose, 6.4)), "shade")

    fu, fv = u - p.look_x * .9, v - p.look_y * .7            # the face turns a little with the eyes
    for side in (-1, 1):
        eye(cv, fu, fv, s, side, p)
        cv.px[fur & (ellipse(fu, fv, side * 21, 8.4, 2.6, 1.3) < 0)] = C["pink"]
    n = p.nose
    if p.mouth == "open":
        gape = ellipse(fu, fv, 0, 14, 3.6, 3.6)
        fill(cv, gape - .5, "ink")
        fill(cv, np.maximum(gape + .7, 14.6 - fv), "pink")
    drop = 0 if p.mouth == "flat" else 1
    for side in (-1, 1):
        curve = np.abs(fv - 12.3 - drop * 1.5 * (1 - ((fu - side * 2.9) / 2.9) ** 2)) - .5
        cv.px[(np.maximum(curve, np.abs(fu - side * 2.9) - 2.9 - .5 * n) < 0)] = C["ink"]
    fill(cv, np.maximum(np.abs(fu) - .45, np.abs(fv - 11) - 1.6), "ink")
    nose = polygon(fu, fv, [(-2.1 - 1.6 * n, 6.2 - .5 * n), (2.1 + 1.6 * n, 6.2 - .5 * n), (.5 + 1.2 * n, 9.2), (-.5 - 1.2 * n, 9.2)], .8)
    fill(cv, nose - .6, "ink")
    fill(cv, nose, "pink")
    fill(cv, np.maximum(nose, 8.1 - fv), "rose")
    for side in (-1, 1):                                    # whiskers, thin and slightly bent
        for base, rise in ((6.6, -3.2), (9.4, -.4), (12, 2.4)):
            a = (side * 15, base)
            for q in np.linspace(0, 1, 60):
                wu, wv = a[0] + side * 24 * q, a[1] + rise * q + 2.2 * q * q
                wx = hx + (wu * ca - wv * sa) * p.close
                wy = hy + (wu * sa + wv * ca) * p.close
                i, j = CX + int(round(wx * cv.s)), BASE + int(round(wy * cv.s))
                if q > .12 and 0 < i < W - 1 and 0 < j < H - 1:
                    cv.px[j, i] = C["deep" if fur[j, i] else "ink"]
    return fur


def canvas(s):
    cv = Canvas(W, H)
    cv.s = s
    return cv, (cv.x - CX) / s, (cv.y - BASE) / s


def tail(cv, x, y, s, swing, side=-1, root=(-13, -7)):
    pts, radii, a = [root], [5.4], math.pi if side < 0 else 0
    for i in range(15):
        q = i / 14
        a += -side * (.035 + .33 * math.exp(-((q - .30) / .17) ** 2) - .25 * math.exp(-((q - .86) / .17) ** 2)) + .06 * math.sin(swing - q * 3.4) * (.3 + q)
        pts.append((pts[-1][0] + math.cos(a) * 4.1, min(pts[-1][1] + math.sin(a) * 4.1, -5)))
        radii.append(5.4 - 1.2 * q)
    tx, ty = pts[-1]
    end = np.hypot(x - tx, y - ty) - 11 - 1.2 * np.sin(np.arctan2(y - ty, x - tx) * 9)
    cv.shape(chain(x, y, pts, radii) * s, [BLACK, WHITE], end < 0, depth=5.5 * s, cuts=(.42, -.2))


def front(p):
    """Sitting at the screen, face to face."""
    s = p.s
    cv, x, y = canvas(s)
    tail(cv, x, y, s, p.tail)
    sy, sx = 1 - p.squash, 1 + p.squash * .55
    y0 = y - p.sink
    body = blend(ellipse(x, y0, 0, -16 * sy, 25 * sx, 16.5 * sy), ellipse(x, y0, p.head_x * .4, -36 * sy, 17, 20 * sy), 9)
    haunch = ellipse(x, y0, 21, -20 * sy, 13, 17 * sy) + .5 * np.sin(y0 * 1.3)
    cv.shape(np.maximum(body, y + .3) * s, [WHITE, BLACK], haunch < 0, depth=17 * s, cuts=(.06, -.42), add=np.where(haunch < 0, .22, 0))
    for side in (-1, 1):
        cv.shape(np.maximum(ellipse(x, y, side * 17 * sx, -4, 8.6, 4.4), y + .3) * s, [WHITE], depth=5 * s, cuts=(-.12, -.6))
        if (p.left if side < 0 else p.right) is None:
            leg = blend(capsule(x, y, side * 6, -26 * sy, side * 6.6, -6, 5.6, 5.0), ellipse(x, y, side * 7, -4, 7, 4.4), 2)
            low = np.maximum(leg, y + .3)
            m = cv.shape(low * s, [WHITE], depth=6 * s, cuts=(-.16, -.62), line=None, clip=y > -21 * sy + ((x - side * 6) / 5) ** 2 * 4)
            edge = grow(low < 0) & ~(low < 0)
            cv.px[edge & (y > -18 * sy)] = C["deep"]
            cv.px[edge & (y > -7)] = C["ink"]
            for a in (-2, 2):
                cv.px[(np.abs(x - side * 7 - a) < .3) & (y > -4) & (y < -.6) & m] = C["deep"]
    for a in (-6, 0, 6):                                    # chest fluff
        fluff = polygon(x, y0, [(a - 2.6, -33 * sy), (a + 2.6, -33 * sy), (a, -28.5 * sy + (1.5 if a == 0 else 0))])
        cv.px[(np.abs(fluff) < .4) & (y0 > -32.4 * sy)] = C["shade"]
    hx, hy = p.head_x, -66 * sy + p.sink + p.head_y
    band = np.maximum(polygon(x - hx * .5, y0, [(-15, -52 * sy), (15, -52 * sy), (16, -43 * sy), (-16, -43 * sy)], 1), ellipse(x - hx * .5, y0, 0, -57 * sy, 23, 14.5))
    cv.shape(band * s, [COLLAR], depth=6 * s, cuts=(.35, -.25))
    tag = np.hypot(x - hx * .55, y0 + 40.5 * sy) - 2.7
    fill(cv, tag - .5, "ink"), fill(cv, tag, "white"), fill(cv, np.maximum(tag, -(np.hypot(x - hx * .55 + .8, y0 + 41.3 * sy) - 2.5)), "shade")
    if p.nose < .3:                                         # the arms are nearer than a head that keeps its distance
        head(cv, x, y, s, hx, hy, p)
    for side, at in ((-1, p.left), (1, p.right)):
        if at is not None:
            paw(cv, x, y, s, (side * 10 + hx * .4, -36 * sy + p.sink), at)
    if p.nose >= .3:
        head(cv, x, y, s, hx, hy, p)
    return cv


def pounce(k):
    """Towards the player: k = 0 on the desk, STEPS - 1 at the glass. Paws first."""
    q = k / (STEPS - 1)
    s = NEAR ** q
    if k == 0:
        return front(Look(s=s, squash=.24, head_y=4, wide=1, look_y=.3, ear_l=.1, ear_r=.1, tail=.6))
    cv, x, y = canvas(s)
    air = math.sin(math.pi * q)
    tail(cv, x, y, s, 1.5 + 3 * q, root=(-10, -22))
    for side in (-1, 1):                                    # hind legs trail behind
        cv.shape(chain(x, y, [(side * 12, -22), (side * 18, -12 + 4 * air), (side * 15, -5)], [8, 6, 5.4]) * s, [BLACK if side > 0 else WHITE], depth=6 * s, cuts=(-.1, -.6))
    body = blend(ellipse(x, y, 0, -26, 20, 16), ellipse(x, y, 0, -42, 17, 14), 8)
    cv.shape(body * s, [WHITE, BLACK], ellipse(x, y, 18, -26, 13, 14) < 0, depth=17 * s, cuts=(.06, -.42))
    p = Look(s=s, wide=1, mouth="open", ear_l=.35, ear_r=.35, look_y=.2)
    head(cv, x, y, s, 0, -62, p)
    spread, flat = 24 + 7 * q, max(0, 2 * q - 1)
    for side in (-1, 1):
        paw(cv, x, y, s, (side * 10, -38), (side * spread, -58 - 12 * q, max(.1, flat)))
    return cv


def leave(k):
    """Back to the desk, seen from behind: k = STEPS - 1 at the glass, 0 on the desk."""
    q = k / (STEPS - 1)
    s = NEAR ** q
    cv, x, y = canvas(s)
    crouch = k == STEPS - 1
    push = k == STEPS - 2
    lift = 0 if crouch else -4 if push else -10 * math.sin(math.pi * min(1, q + .15))
    top = -34 if crouch else -58 if push else -50
    for side in (-1, 1):                                    # front paws reach ahead, past the ears
        if not crouch:
            cv.shape(capsule(x, y, side * 9, top + 10, side * 14, top - 17, 6, 5) * s, [WHITE], depth=6 * s, cuts=(-.1, -.6))
    hy = top + (-4 if crouch else 0)
    # hind legs: folded, then stretched out behind, then drawn in
    reach = 0 if crouch else 1 if push else max(0, math.sin(math.pi * q)) * .8
    hip = -14 if crouch else -26
    for side in (-1, 1):
        foot = (side * (17 + 1 * reach), min(-4, hip + 10 + 12 * reach))
        cv.shape(chain(x, y, [(side * 13, hip), (side * 19, (hip + foot[1]) / 2), foot], [9, 7, 5.6]) * s, [WHITE if side > 0 else BLACK], depth=7 * s, cuts=(-.05, -.55))
        sole = np.minimum(ellipse(x, y, foot[0], foot[1] + .6, 2.6, 2), np.minimum.reduce([np.hypot(x - foot[0] - a, y - foot[1] + 2.6) - 1.05 for a in (-2.6, 0, 2.6)]))
        if reach > .3:
            fill(cv, sole, "pink")
    back = blend(ellipse(x, y, 0, hip - 2, 23, 14.5), ellipse(x, y, 0, (hip + top) / 2 + 3, 17, 16), 9)
    cv.shape(back * s, [WHITE, BLACK], ellipse(x, y, -17, hip - 6, 15, 15) + .6 * np.sin(y * 1.2) < 0, depth=17 * s, cuts=(.02, -.42))
    cv.shape(ellipse(x, y, 0, hy + 8, 18.5, 9) * s, [COLLAR], depth=6 * s, cuts=(.35, -.25))
    for side in (-1, 1):                                    # the black ear is on the other side from here
        ear = polygon(x, y, [(side * 6, hy - 11), (side * 23, hy - 30), (side * 24, hy - 30), (side * 23.5, hy - 5)], .9)
        cv.shape(ear * s, [BLACK if side < 0 else WHITE], depth=7 * s, cuts=(.05, -.45))
    skull = blend(ellipse(x, y, 0, hy - 3, 25.5, 17.5), ellipse(x, y, 0, hy + 5, 27, 12), 8)
    for side in (-1, 1):
        skull = np.minimum(skull, polygon(x, y, [(side * 20, hy), (side * 31, hy + 8), (side * 23, hy + 11)], .3))
    cap = (ellipse(x, y, -18, hy - 8, 15, 17) < 0)
    cv.shape(skull * s, [WHITE, BLACK], cap, depth=17 * s, cuts=(-.1, -.52))
    tail(cv, x, y, s, 2 + 4 * q, side=1, root=(3, hip - 1))
    return cv


# ---------- clips at 20 frames a second ----------
ease = lambda q: q * q * (3 - 2 * q)
NUM = ("sink", "squash", "head_x", "head_y", "tilt", "close", "look_x", "look_y", "lid", "wide", "glad", "ear_l", "ear_r", "nose", "tail")


def play(keys, n, base):
    """keys: (frame, {values}). Numbers and paws ease from one key to the next, the mouth switches on it."""
    track, now = [], base
    for f, change in keys:
        now = replace(now, **change)
        track.append((f, now))
    out = []
    for i in range(n):
        a = [k for k in track if k[0] <= i][-1]
        later = [k for k in track if k[0] > i]
        p = a[1]
        if later:
            f, b = later[0]
            q = ease((i - a[0]) / (f - a[0]))
            mix = lambda m, n: m + (n - m) * q
            p = replace(p, **{k: mix(getattr(p, k), getattr(b, k)) for k in NUM})
            for hand in ("left", "right"):
                m, n2 = getattr(a[1], hand), getattr(b, hand)
                if m and n2:
                    p = replace(p, **{hand: tuple(mix(v, w) for v, w in zip(m, n2))})
        out.append(p)
    return out


REST = Look(wide=.55, lid=.92)
LOOKS = 5


def watch(k):
    """It follows something with its eyes. k = 0 far left, 4 far right. The same breath in all five, so they can change at any frame."""
    way = (k - 2) / 2
    n = 12
    return [replace(REST, look_x=way, look_y=.15, head_x=5 * way + .5 * math.sin(TAU * i / n), head_y=.9 * math.sin(TAU * i / n), tilt=.05 * way,
                    lid={8: .45, 9: 0}.get(i, .92), ear_r={3: .4, 4: .2}.get(i, 0), tail=TAU * i / n) for i in range(n)]


def hand(side, x, y, flat):
    return {"left" if side < 0 else "right": (side * x, y, flat)}


def tap(side):
    """Knocks on the screen, twice, and looks whether somebody is there."""
    down, up = hand(side, 27, -62, 1.0), hand(side, 25, -57, .1)
    start = hand(side, 14, -26, 0)
    return play([(0, dict(look_x=side * .5, **start)), (3, dict(squash=-.02, head_x=-3 * side, tilt=-.05 * side, look_x=side, wide=.9, lid=1, **up)),
                 (5, down), (7, down), (9, up), (11, down), (13, down), (15, dict(look_x=0, look_y=.1, tilt=.08 * side, **up)), (17, dict(ear_l=0, **up)),
                 (21, dict(head_x=0, tilt=0, squash=0, wide=.55, lid=.92, tail=TAU, **start))], 22, REST)


def swat(side):
    """A fast slap across the glass at whatever moves there."""
    return play([(0, dict(look_x=side, **hand(side, 14, -26, 0))),
                 (3, dict(squash=.08, head_y=2, wide=1, lid=1, ear_l=.3, ear_r=.3, look_x=side, **hand(side, 36, -52, .1))),
                 (5, dict(squash=-.03, head_x=4 * side, tilt=.08 * side, mouth="open", **hand(side, 38, -78, 1))),
                 (7, dict(look_x=-.2 * side, head_x=1 * side, **hand(side, 8, -50, 1))),
                 (9, dict(mouth="calm", squash=.04, look_x=-.6 * side, **hand(side, 13, -34, .4))),
                 (13, dict(look_x=0, squash=0, head_x=0, head_y=0, tilt=0, wide=.55, lid=.92, ear_l=0, ear_r=0, tail=TAU, **hand(side, 14, -26, 0)))], 14, REST)


def sniff():
    """Its nose lands flat on the screen, and it looks right at the player."""
    return play([(0, {}), (6, dict(close=1.16, head_y=5, nose=1, wide=1, lid=1, look_y=.2)), (10, dict(close=1.13)), (13, dict(close=1.16, look_x=-.6)),
                 (17, dict(look_x=-.6)), (20, dict(look_x=.6)), (25, dict(look_x=.6)), (28, dict(look_x=0, lid=1)), (30, dict(lid=0, glad=1)), (35, dict(lid=0, tilt=.06)),
                 (37, dict(lid=1, glad=0, tilt=0)), (43, dict(close=1, head_y=0, nose=0, wide=.55, lid=.92, look_y=0, tail=TAU))], 44, REST)


def land():
    return play([(0, dict(squash=.16, head_y=3, wide=1, lid=1, ear_l=.3, ear_r=.3)), (3, dict(squash=-.04, head_y=-1)), (5, dict(squash=.02)),
                 (7, dict(squash=0, head_y=0, ear_l=0, ear_r=0, wide=.55, lid=.92))], 8, REST)


def slide():
    """Both paws on the glass, cheek first, and it slowly slips down."""
    paws = lambda x, y, f: dict(left=(-x, y, f), right=(x, y, f))
    return play([(0, paws(14, -26, 0)), (4, dict(sink=-3, squash=-.05, mouth="open", wide=1, lid=1, look_y=-.4, **paws(29, -84, .3))),
                 (6, dict(close=1.08, nose=.25, mouth="flat", **paws(30, -82, 1))), (12, paws(30, -82, 1)),
                 (28, dict(sink=8, squash=.04, look_y=.5, lid=.55, ear_l=.5, ear_r=.5, **paws(33, -52, 1))),
                 (32, dict(look_x=0, look_y=0, lid=.55, **paws(33, -50, 1))),
                 (37, dict(sink=0, squash=0, close=1, nose=0, mouth="calm", lid=.92, wide=.55, ear_l=0, ear_r=0, tail=TAU, **paws(14, -26, 0)))], 38, REST)


def drawn(poses):
    """Draws a clip. A step too small to see keeps the picture before it, so the sheet stores it once."""
    out = []
    for p in poses:
        cv = front(p)
        out.append(out[-1] if out and (cv.px != out[-1].px).sum() < SMALL else cv)
    return out


SMALL = 160
SHEETS = {
    "cat_front": lambda: {**{f"watch_{k}": [front(p) for p in watch(k)] for k in range(LOOKS)}, "land": drawn(land()),
                          "come": [pounce(k) for k in range(STEPS)], "back": [leave(k) for k in range(STEPS)]},
    "cat_front_paws": lambda: {f"{fn.__name__}_{tag}": drawn(fn(side)) for fn in (tap, swat) for tag, side in (("left", -1), ("right", 1))},
    "cat_front_glass": lambda: {"sniff": drawn(sniff()), "slide": drawn(slide())},
}


# ---------- what it leaves on the glass ----------
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16


def marks():
    """A paw print and the breath of its nose. Both fade by losing pixels, as the palette has no half-clear colours."""
    def print_(left):
        cv = Canvas(48, 48)
        x, y = (cv.x - 24) / NEAR, (cv.y - 26) / NEAR
        pads = blend(ellipse(x, y, -2.1, 3, 3, 2.6), ellipse(x, y, 2.1, 3, 3, 2.6), 2)
        pads = np.minimum.reduce([blend(pads, ellipse(x, y, 0, .6, 2.9, 2.6), 2)] + [np.hypot(x - i * 5.3, (y - up) * .85) - 1.65 for i, up in ((-1.5, -3.9), (-.52, -6.3), (.52, -6.3), (1.5, -3.9))])
        cv.px[(pads < 0) & (np.tile(BAYER, (12, 12)) < left)] = C["frost"]
        return cv

    def fog(size, left):
        cv = Canvas(96, 64)
        d = np.minimum(ellipse(cv.x, cv.y, 36, 32, 30 * size, 19 * size), ellipse(cv.x, cv.y, 60, 32, 30 * size, 19 * size))
        thick = np.clip(-d / 9, 0, 1) * left
        cv.px[np.tile(BAYER, (16, 24)) < thick - .02] = C["frost"]
        return cv
    return [("glass_print", {"fade": [print_(v) for v in (1, 1, 1, 1, 1, 1, .85, .7, .55, .4, .25, .12)]}, 48, 48),
            ("glass_breath", {"puff": [fog(*v) for v in ((.45, .6), (.7, .8), (.9, .85), (1, .85), (1, .8), (1, .7), (.98, .6), (.94, .5), (.9, .4), (.84, .3), (.78, .2), (.7, .12))]}, 96, 64)]
