"""The Trophy Cat: one drawing routine, posed by a handful of numbers."""
import math
from dataclasses import dataclass, replace
import numpy as np
from pixelkit import Canvas, C, ellipse, capsule, polygon, chain, blend, grow, tidy

W, H = 160, 128
CX, BASE = 80, 122  # pivot: centre of the cat, on the shelf

WHITE = ("white", "shade", "deep")
BLACK = ("slate", "coal", "coal")


@dataclass
class Pose:
    squash: float = 0.0     # + is flat and wide, - is tall and thin
    lean: float = 0.0       # sideways shift of the chest, pixels
    head_x: float = 0.0
    head_y: float = 0.0     # + is down
    tilt: float = 0.0       # head roll, radians
    ear_l: float = 0.0      # 0 up, 1 flat
    ear_r: float = 0.0
    eyes: str = "open"      # open, half, shut, stare, smug, glad, cross
    look_x: float = 0.0
    look_y: float = 0.0
    mouth: str = "calm"     # calm, smirk, flat, o
    reach: float = 0.0      # 0 paw on shelf, 1 paw touching the trophy, more is a shove
    side: int = 1           # which way it reaches
    lift: float = 0.0       # extra paw height
    tail: float = 0.0       # tail phase, radians
    tail_amp: float = 1.0
    tail_side: float = 1.0  # 1 tail on the left, -1 on the right, between is a swing
    breath: float = 0.0
    tail_lift: float = 0.0  # + raises the tail, radians at the root
    tail_curl: float = 1.0  # 1 normal S curve, 0 straight
    fluff: float = 0.0      # 0..1 fur on end
    boss: bool = False      # red eyes, a crown and a spiked collar


def eye(cv, x, y, p, dark):
    """x, y is the eye centre. Drawn by hand-set rows, not by scaling."""
    lid = "slate" if dark else "ink"
    if p.eyes in ("shut", "glad"):
        rows = {"shut": [0, 1, 2, 2, 3, 3, 3, 2, 2, 1, 0], "glad": [3, 2, 1, 0, 0, 0, 0, 0, 1, 2, 3]}[p.eyes]
        col = ("red" if p.boss else "sky") if dark else "ink"
        for i, r in enumerate(rows):
            cv.dot(x - 5 + i, y - 1 + r, col)
            cv.dot(x - 5 + i, y + r, col)
        return
    half = [3, 5, 6, 6, 7, 7, 7, 7, 7, 6, 6, 5, 3]
    top, bottom = -7, 5
    if p.eyes == "stare":
        half = [3, 5, 6, 7, 7, 7, 7, 7, 7, 7, 6, 6, 5, 3]
        top, bottom = -8, 5
    first = {"open": top, "stare": top, "half": 0, "smug": -1, "cross": -3}[p.eyes]
    lx, ly = int(round(p.look_x)), int(round(p.look_y))
    out = 1 if dark else -1  # outer side of this eye
    for j in range(top, bottom + 1):
        w = half[j - top]
        for i in range(-w, w + 1):
            cut = first
            if p.eyes == "cross":
                cut = first - round(i * out * 0.42)
            if p.eyes == "smug":
                cut = first + (1 if abs(i) > 4 else 0)
            edge = abs(i) == w or j == top or j == bottom
            if j < cut:
                continue
            if j == cut or (j == cut + 1 and p.eyes != "stare" and not edge):
                cv.dot(x + i, y + j, "ink")
                continue
            if edge:
                cv.dot(x + i, y + j, "ink")
                continue
            col = "navy" if j < -3 else "blue_dk" if j < -1 else "blue" if j < 2 else "blue_lt" if j < 4 else "sky"
            if p.boss:
                col = "red_dk" if j < -2 else "red" if j < 3 else "pink"
            pw = 1 if p.eyes == "stare" else 2.4
            ph = 4.4 if p.eyes != "stare" else 5.2
            if abs(i - lx) <= pw * math.sqrt(max(0, 1 - ((j - ly) / ph) ** 2)) + 0.45 and abs(j - ly) <= ph:
                col = "ink"
            cv.dot(x + i, y + j, col)
    # catch-lights, always upper left
    for a, b in ((-3, -3), (-2, -3), (-3, -2), (-2, -2), (-3, -4), (-2, -4)):
        if y + b > y + first + 1:
            cv.dot(x + a + lx, y + b, "white")
    cv.dot(x + 3 + lx, y + 2, "white")
    # upper lid colour on the dark side, so the eye keeps its shape
    if dark:
        for j in range(top, bottom + 1):
            w = half[j - top]
            if j >= first and j < 0:
                cv.dot(x + w + 1, y + j, lid)


def head(cv, p, hx, hy):
    x, y = cv.x - CX, cv.y - BASE
    ca, sa = math.cos(p.tilt), math.sin(p.tilt)
    u = (x - hx) * ca + (y - hy) * sa
    v = -(x - hx) * sa + (y - hy) * ca

    def ear(side, flat):
        tipx, tipy = side * (22.5 + 10 * flat), -33 + 14 * flat
        pts = [(side * 6, -13), (tipx - side * 1.5, tipy), (tipx + side * 0.5, tipy), (side * 23.5, -6)]
        e = polygon(u, v, pts, 0.8)
        mat = np.ones(x.shape, int) * (1 if side > 0 else 0)
        cv.shape(e, [WHITE, BLACK], mat, depth=7, cuts=(0.05, -0.45))
        inner = polygon(u, v, [(side * 12.5, -14), (tipx - side * 1.5, tipy + 8), (side * 21, -10)], 0)
        m = inner < 0
        cv.px[m] = C["pink"]
        cv.px[m & ((u * side) < 15.5 + 3 * flat)] = C["rose"]

    ear(-1, p.ear_l)
    ear(1, p.ear_r)

    skull = blend(ellipse(u, v, 0, -3, 25.5, 17.5), ellipse(u, v, 0, 6, 28, 13), 8)
    for side in (-1, 1):   # cheek fur, two points a side
        skull = np.minimum(skull, polygon(u, v, [(side * 20, 0), (side * 31.5, 7.5), (side * 25, 10)], 0.3))
        skull = np.minimum(skull, polygon(u, v, [(side * 18, 6), (side * 29, 13.5), (side * 17, 16)], 0.3))
    patch = (ellipse(u, v, 17, -4, 14, 15) < 0) | (ellipse(u, v, 23, -17, 16, 13) < 0)
    muzzle = ellipse(u, v, 0, 9, 11.5, 8) < 0
    hm = cv.shape(skull, [WHITE, BLACK], patch & ~muzzle, depth=17, cuts=(-0.10, -0.52))

    # fur ticks on the brow
    X, Y = CX + int(round(hx)), BASE + int(round(hy))
    off = lambda i: int(round(math.sin(p.tilt) * i))
    for i, l in ((-7, 3), (-3, 5), (1, 3)):
        for j in range(l):
            if hm[Y - 19 + j + off(i), X + i]:
                cv.dot(X + i, Y - 19 + j + off(i), "shade")

    if p.boss:                                     # the crown sits between the ears, and tilts with the head
        crown = np.minimum.reduce([polygon(u, v, [(-11, -17), (-13, -31), (-5, -23), (0, -34), (5, -23), (13, -31), (11, -17)], .4)]
                                  + [np.hypot(u - a, v - b) - 1.9 for a, b in ((-13, -31), (0, -34), (13, -31))])
        m = crown < 0
        cv.px[tidy(crown < 1.3) & ~m] = C["ink"]
        cv.px[m] = C["gold"]
        cv.px[m & (u < -4)] = C["gold_lt"]
        cv.px[m & ((u > 6) | (v > -18.6))] = C["gold_dk"]
        cv.px[np.hypot(u, v + 22) < 2.6] = C["ink"]
        cv.px[np.hypot(u, v + 22) < 1.7] = C["red"]

    # ----- face -----
    lx = int(round(p.look_x * 0.4))
    fx, fy = X + lx, Y + int(round(p.look_y * 0.4))
    before = cv.px.copy()
    cv.px[:] = 0
    eye(cv, fx - 12, fy + off(-12), p, False)
    eye(cv, fx + 12, fy + off(12), p, True)
    cv.eyes = cv.px.copy()          # kept apart for the lights-off scenes
    cv.px[:] = np.where(cv.eyes > 0, cv.eyes, before)
    for i in (-1, 1):     # blush
        for k in (-1, 0, 1):
            cv.dot(fx + i * 21 + k, fy + 8 + off(i * 21), "pink")
    nose = ["ppppp", ".prp.", "..r.."]
    cv.stamp(nose, fx - 2, fy + 6, {"p": "pink", "r": "rose"})
    for i in range(-2, 3):
        cv.dot(fx + i, fy + 5, "ink")
    cv.dot(fx - 3, fy + 6, "ink"), cv.dot(fx + 3, fy + 6, "ink")
    cv.dot(fx, fy + 9, "ink")
    mouths = {
        "calm": ["i....i....i", ".i..i.i..i.", "..ii...ii.."],
        "smirk": ["..........ii", "i....i...i..", ".iiii.iii..."],
        "flat": [".....i.....", "...iiiii...", "..i.....i.."],
        "o": [".....i.....", "....iii....", "....iri....", ".....i....."],
    }[p.mouth]
    cv.stamp(mouths, fx - 5, fy + 10 - (1 if p.mouth == "smirk" else 0), {"i": "ink", "r": "rose"})
    # whiskers, two a side, stepped by hand
    droop = 2 if p.eyes in ("cross",) else 0
    for side in (-1, 1):
        for base, rise in ((8, -1), (11, 1)):
            for k in range(11):
                wy = Y + base + off(side * 24) + round((rise + droop * 0.5) * k / 5)
                wx = X + side * (24 + k)
                on_fur = 0 <= wx < W and hm[wy, wx]
                cv.dot(wx, wy, "deep" if on_fur else "ink")


def draw(p: Pose) -> Canvas:
    cv = Canvas(W, H)
    x, y = cv.x - CX, cv.y - BASE
    sx, sy = 1 + p.squash * 0.55, 1 - p.squash
    up = lambda v: -v * sy                         # height above the shelf
    s = p.side
    lean = lambda v: p.lean * (v / 50.0) ** 1.4     # the chest leans, the seat stays
    yy = np.clip(-y / sy, 0, 60)
    bx = (x - p.lean * (yy / 50.0) ** 1.4) / sx

    # ----- tail: each joint follows the one before it, a little late -----
    ts = p.tail_side
    pts, radii, a = [(-ts * 13 * sx, up(6))], [5.4], -math.pi / 2 - ts * math.pi / 2 + ts * p.tail_lift
    n = 15
    for i in range(n):
        q = i / (n - 1)
        bend = 0.02 + 0.30 * math.exp(-((q - 0.36) / 0.17) ** 2) - 0.27 * math.exp(-((q - 0.86) / 0.17) ** 2)
        wave = 0.060 * p.tail_amp * math.sin(p.tail - q * 3.4) * (0.3 + q)
        a += ts * bend * p.tail_curl + wave
        px, py = pts[-1]
        pts.append((px + math.cos(a) * 4.1, min(py + math.sin(a) * 4.1, -5.0)))
        radii.append(5.4 - 1.2 * q + p.fluff * 3.2 * math.sin(math.pi * min(1, q * 1.1)) * (1 + 0.35 * (i % 2)))
    tail = chain(x, y, pts, radii)
    tx, ty = pts[-1]
    tip = np.hypot(x - tx, y - ty) < 11 + np.where(((x + y).astype(int) % 5) < 2, 1.5, 0)
    cv.shape(tail, [BLACK, WHITE], tip, depth=5.5, cuts=(0.42, -0.2))

    # ----- body: one pear, no seams -----
    br = p.breath
    body = blend(ellipse(bx, y, 0, up(16), 25, 16.5 * sy), ellipse(bx, y, 0, up(36), 16.5 + br * 0.5, 20 * sy), 9)
    haunch = ellipse(bx, y, 21, up(20), 13, 17 * sy)   # black patch on one haunch
    bm = cv.shape(body, [WHITE, BLACK], haunch < 0, depth=17, cuts=(0.06, -0.42), clip=y < 0,
                  add=np.where(haunch < 0, 0.22, 0))
    # fold of the haunches
    for side in (-1, 1):
        f = np.abs(ellipse(bx, y, side * 17, up(12), 10.5, 11.5 * sy)) < 0.55
        f &= (bx * side < 13) & (y < up(6)) & (y > up(13)) & bm
        cv.px[f] = C["shade" if side < 0 else "deep"]
    # hind feet
    for side in (-1, 1):
        foot = ellipse(x, y, side * 17 * sx, up(4), 8.6, 4.4)
        m = cv.shape(foot, [WHITE], depth=5, cuts=(-0.12, -0.6))
        for k in (-2, 2):
            cv.dot(CX + round(side * 17 * sx) + k + side, BASE - 3, "deep")
            cv.dot(CX + round(side * 17 * sx) + k + side, BASE - 2, "deep")

    # ----- front legs -----
    def leg(side):
        l = capsule(x, y, side * 6 + lean(26), up(26), side * 6.4 * sx, up(6), 5.6, 5.0)
        l = blend(l, ellipse(x, y, side * 6.8 * sx, up(4), 7.0, 4.4), 2)
        m = l < 0
        keep = (y > up(21))
        ring = grow(m) & ~m & keep & (cv.px != 0)
        cv.px[ring & (y < up(9)) & (y > up(17))] = C["shade"]
        m2 = cv.shape(l, [WHITE], depth=6, cuts=(-0.16, -0.62), line=None, clip=keep & ((y > up(17)) | (cv.px == C["white"])))
        low = grow(m2) & ~m2 & (y > up(9))
        cv.px[low] = C["ink"]
        for k in (-2, 2):
            cv.dot(CX + round(side * 6.8 * sx) + k, BASE - 3, "deep")
            cv.dot(CX + round(side * 6.8 * sx) + k, BASE - 2, "deep")

    leg(-s)
    if p.reach < 0.12:
        leg(s)

    # chest fluff: three hand-set tufts
    fx, fy = CX + round(lean(38)), BASE + round(up(30))
    for a0, b0 in ((-6, 0), (0, 3), (6, 0)):
        for a1, b1 in ((-2, 0), (-1, 1), (0, 2), (1, 1), (2, 0)):
            cv.dot(fx + a0 + a1, fy + b0 + b1, "shade")

    # ----- head -----
    hx = p.lean * 1.15 + p.head_x
    hy = up(66) + p.head_y - br * 0.5
    # collar, tucked under the chin
    col = polygon(x - lean(48), y, [(-15, up(52)), (15, up(52)), (16, up(43)), (-16, up(43))], 1.0)
    col = np.maximum(col, ellipse(x - lean(48), y, 0, up(57), 23, 14.5))
    cv.shape(col, [("red", "red_dk", "red_dk") if p.boss else ("blue_lt", "blue", "blue_dk")], depth=6, cuts=(0.35, -0.25))

    head(cv, p, hx, hy)

    if p.boss:                                     # spikes on the collar
        for a in (-13, -7, 7, 13):
            cx, cy = lean(46) + a, up(42.5) - abs(a) * .3
            spike = polygon(x, y, [(cx - 2.6, cy - 1.5), (cx + 2.6, cy - 1.5), (cx + a * .12, cy + 5)])
            cv.px[(spike < 1.1) & (spike >= 0)] = C["ink"]
            cv.px[spike < 0] = C["white"]

    # name tag on the collar
    tagx, tagy = CX + round(lean(46) + p.head_x * 0.15), BASE + round(up(41))
    if tagy - 2 > BASE + hy + 17:
        cv.stamp([".iii.", "iwwwi", "iwwsi", "iwssi", ".iii."], tagx - 2, tagy - 2, {"i": "ink", "w": "gold" if p.boss else "white", "s": "gold_dk" if p.boss else "shade"})

    # ----- reaching arm, in front of everything -----
    if p.reach >= 0.12:
        r = p.reach
        sxp, syp = s * 9 + lean(34), up(33)
        hxp = s * (8 + 22 * r) + p.lean * 0.5
        hyp = up(6 + 21 * min(1, r * 1.25)) - p.lift
        ex, ey = (sxp + hxp) / 2 + s * 1.0, (syp + hyp) / 2 - 2.5 * (1 - min(1, r)) + 2.0
        arm = chain(x, y, [(sxp, syp), (ex, ey), (hxp, hyp)], [6.2, 5.4, 4.9])
        arm = blend(arm, ellipse(x, y, hxp + s * 1.5, hyp + 0.4, 6.4, 5.7), 2)
        inside = np.hypot(x - sxp, y - syp) < 7.5     # shoulder melts into the chest
        ring = grow(arm < 0) & ~(arm < 0)
        m = cv.shape(arm, [WHITE], depth=6.5, cuts=(-0.05, -0.5), line=None)
        on_fur = np.isin(cv.px, [C["white"], C["shade"], C["deep"]])
        cv.px[ring & ~inside] = C["ink"]
        cv.px[ring & ~inside & on_fur] = C["deep"]
        cv.px[ring & inside & (y > syp + 2) & (cv.px != C["ink"])] = C["shade"]
        tx, ty = CX + int(round(hxp + s * 4)), BASE + int(round(hyp))
        for k in (-2, 1):
            for t in (0, 1):
                cv.dot(tx + s * t, ty + k, "deep")
    return cv


def draw_run(phase, d, boss=False):
    """Zoomies. phase 0..1 is one full bound, d is the direction (1 right, -1 left)."""
    cv = Canvas(W, H)
    x, y = cv.x - CX, cv.y - BASE
    f = x * d                                   # forward
    w = math.tau * phase
    ext = math.cos(w)                           # 1 stretched out, -1 gathered up
    bob = -4.5 * max(0, math.cos(w - 0.5)) - 1  # off the ground while stretched
    rump = (-19 - 4 * ext, -25 + bob - 2 * math.sin(w))
    chest = (13 + 4 * ext, -26 + bob + 2 * math.sin(w))

    # tail streams out behind
    a, pts, radii = math.pi - 0.15, [(rump[0] - 7, rump[1] - 4)], [5.2]
    for i in range(13):
        q = i / 12
        a += 0.075 + 0.10 * math.sin(w - q * 3.6)
        px, py = pts[-1]
        pts.append((px + math.cos(a) * 3.3, py + math.sin(a) * 3.3))
        radii.append(5.2 - 1.2 * q)
    tx, ty = pts[-1]
    tip = np.hypot(f - tx, y - ty) < 10 + np.where(((x + y).astype(int) % 5) < 2, 1.5, 0)
    cv.shape(chain(f, y, pts, radii), [BLACK, WHITE], tip, depth=5.5, cuts=(0.42, -0.2))

    def leg(root, ph, front, far, black=False):
        s, c = math.sin(w + ph), math.cos(w + ph)
        fx = root[0] + (4 if front else -3) + 17 * c
        fy = min(-4, -4 - 8 * max(0, -s) + bob * 0.35)
        bend = 5 if front else -5
        kx, ky = (root[0] + fx) / 2 - bend, (root[1] + fy) / 2 + 1
        limb = chain(f, y, [root, (kx, ky), (fx, fy)], [6.5 if front else 7.5, 5.0, 4.4])
        limb = blend(limb, ellipse(f, y, fx + 2, fy + 0.4, 5.6, 4.0), 2)
        ramp = ("shade", "shade", "deep") if far else WHITE
        paw = np.hypot(f - fx, y - fy) < 8
        soft = np.isin(cv.px, [C["white"], C["shade"]]) & (not far)
        dark = np.isin(cv.px, [C["slate"], C["coal"]]) & (not far)
        m = cv.shape(limb, [BLACK if black else ramp, ramp], paw, depth=6, cuts=(0.0, -0.5))
        ring = grow(m) & ~m & (y < root[1] + 9)
        cv.px[ring & soft] = C["deep"]
        cv.px[ring & dark] = C["coal"]

    black_side = d < 0                           # its left flank carries the patch
    leg((chest[0] + 1, chest[1] + 6), 0.55, True, True)
    leg((rump[0] + 2, rump[1] + 5), math.pi + 0.45, False, True)
    body = blend(ellipse(f, y, rump[0], rump[1], 15, 13.5), ellipse(f, y, chest[0], chest[1], 15, 12.5), 14)
    body = blend(body, capsule(f, y, *rump, *chest, 11, 11), 5)
    spot = (ellipse(f, y, rump[0] + 1, rump[1] - 1, 17, 15) if black_side else ellipse(f, y, rump[0] - 7, rump[1] - 9, 13, 9)) < 0
    cv.shape(body, [WHITE, BLACK], spot, depth=13, cuts=(0.02, -0.42), add=np.where(spot, 0.2, 0))
    leg((chest[0] + 2, chest[1] + 6), 0.0, True, False)
    leg((rump[0] + 1, rump[1] + 5), math.pi, False, False, black_side)
    # collar peeks out behind the cheek
    hx, hy = d * (chest[0] + 13), chest[1] - 17 + 1.5 * math.sin(w + 0.8)
    neck = capsule(x, y, d * (chest[0] + 1), chest[1] - 8, d * (chest[0] + 10), chest[1] - 2, 5.0, 5.0)
    cv.shape(neck, [("red", "red_dk", "red_dk") if boss else ("blue_lt", "blue", "blue_dk")], depth=6, cuts=(0.35, -0.25))
    p = Pose(eyes="open", look_x=2 * d, mouth="o" if ext > 0 else "calm", ear_l=0.45 + 0.12 * ext, ear_r=0.45 + 0.12 * ext,
             tilt=0.06 * d * math.sin(w), boss=boss)
    head(cv, p, hx, hy)
    return cv
