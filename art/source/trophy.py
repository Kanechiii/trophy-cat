"""One trophy: a silver cup with a paw print. Every angle is redrawn on the grid."""
import math
import numpy as np
from pixelkit import Canvas, C, blend, capsule, chain, ellipse, polygon, grow, tidy

W = H = 64
PIVOT = (32, 32)       # middle of the cup, so it can tumble
FOOT = 22              # shelf line is this far below the pivot

# half width of the cup at each height above the foot
PROFILE = [(13, 7.0), (14, 6.0), (15, 3.6), (16, 2.6), (17, 3.8), (18, 3.8), (19, 2.6), (20, 3.2), (21, 5.2),
           (23, 7.8), (26, 10.0), (30, 11.6), (35, 12.4), (39, 12.8)]


def draw(angle=0.0, squash=0.0, rise=0.0, foot=None, flash=False, kind="cup", worn=0):
    """angle in radians. foot=(side) rocks on a bottom corner instead of the middle."""
    cv = Canvas(W, H)
    x, y = cv.x - PIVOT[0], cv.y - PIVOT[1] + rise
    ca, sa = math.cos(angle), math.sin(angle)
    cv.turn = angle
    if foot:
        qx, qy = foot * 11.5, FOOT
        dx, dy = x - qx, y - qy
        u, v = dx * ca + dy * sa + qx, -dx * sa + dy * ca + qy
    else:
        u, v = x * ca + y * sa, -x * sa + y * ca
    u = u / (1 + squash * 0.7)
    h = (FOOT - v) / (1 - squash)      # height above the foot
    if kind not in ("cup", "gold_cup"):
        make = grand if kind in GRAND else figure
        return make(cv, u, h, ca, kind, flash, worn)
    hw = np.interp(h, [a for a, _ in PROFILE], [b for _, b in PROFILE], left=0, right=0)
    metal = tidy((np.abs(u) < hw) & (h >= 13) & (h < 39.5))
    lip = tidy((np.abs(u) < 14.6) & (h >= 38) & (h < 41.5))
    mouth = (ellipse(u, h, 0, 41.2, 14.6, 2.7) < 0) & (h >= 41)
    hollow = ellipse(u, h, 0, 41.6, 12.4, 1.5) < 0
    ring = [np.abs(ellipse(u, h, s * 13.2, 31.5, 5.6, 6.6)) - 1.35 for s in (-1, 1)]
    hands = [(r < 0) & (u * s > 9) for r, s in zip(ring, (-1, 1))]
    plinth = (np.abs(u) < 9.5) & (h >= 7) & (h < 13)
    base = (np.abs(u) < 12.5) & (h >= 0) & (h < 7)
    full = metal | lip | mouth | plinth | base | hands[0] | hands[1]
    cv.px[grow(full) & ~full] = C["ink"]

    turn = 1 if ca >= -0.15 else -1    # keep the bright side toward the light as it spins
    q = np.where(hw > 0, u / np.maximum(hw, 1), 0) * turn
    lit = lambda m, c: cv.px.__setitem__(m, C[c])
    for s, m in zip((-1, 1), hands):
        lit(m, "frost" if s * turn < 0 else "shade")
        lit(m & (h < 28.5), "deep")
        cv.px[m & grow(metal) & (np.abs(u) < hw + 1.2)] = C["deep"]
    # polished metal: hard bands, bright on the left, a reflected edge on the right
    lit(metal, "frost")
    lit(metal & (q < -0.80), "shade")
    lit(metal & (q > -0.60) & (q < -0.30) & (h > 21), "white")
    lit(metal & (q > 0.28), "shade")
    lit(metal & (q > 0.62), "deep")
    lit(metal & (q > 0.88) & (h > 23), "sky")
    lit(metal & (h >= 36) & (h < 38) & (q > -0.8), "deep")      # shadow under the lip
    lit(metal & (h < 24) & (h > 20) & (q > -0.2), "deep")
    ql = u / 14.6 * turn
    lit(lip | mouth, "white")
    lit(lip & (ql > 0.25), "frost")
    lit(lip & (ql > 0.7), "shade")
    lit(hollow, "coal")
    # plinth and base, dark lacquer with a blue plate
    lit(plinth | base, "coal")
    top = 1 if ca > 0 else -1
    edge = lambda m, hi, lo: lit(m & ((h >= hi - 1.2) if top > 0 else (h < lo + 1.2)), "slate")
    edge(plinth, 13, 7), edge(base, 7, 0)
    lit(plinth & (np.abs(u) < 5.5) & (h > 7.8) & (h < 11.6), "blue")
    lit(plinth & (np.abs(u) < 5.5) & (h >= 10.6) & (h < 11.6), "sky")
    seam = base & (h >= 6) & (np.abs(u) < 9.5)
    lit(seam, "ink")

    # paw print on the bowl
    def paw(du, dh):
        U, Hh = u - du, h - dh
        pad = ellipse(U, Hh, 0, 26.6, 3.9, 2.9) < 0
        toes = np.zeros(u.shape, bool)
        for a, b in ((-5.0, 30.5), (-1.9, 33.0), (1.9, 33.0), (5.0, 30.5)):
            toes |= np.hypot(U - a, Hh - b) < 1.35
        return (pad | toes) & metal
    lit(paw(0, 0), "blue_dk")
    lit(paw(0, 0) & (q < 0.05), "blue")
    if kind == "gold_cup":
        shiny = metal | lip | mouth | hands[0] | hands[1]
        swap = {"white": "gold_lt", "frost": "gold", "shade": "gold", "deep": "gold_dk", "sky": "gold_lt", "blue": "gold_dk", "blue_dk": "gold_dk"}
        old = cv.px.copy()
        for a0, b0 in swap.items():
            cv.px[shiny & (old == C[a0])] = C[b0]
        for a0, b0 in {"blue": "gold", "sky": "gold_lt"}.items():
            cv.px[plinth & (old == C[a0])] = C[b0]
    if flash:
        lit(metal | lip | mouth | hands[0] | hands[1], "white")
    wear(cv, u, h, metal, kind, worn)
    return cv


# Where the damage sits on each trophy: first plaster, second plaster, crack, gauze heights. (sideways, height, slant)
SPOTS = {
    "cup": ((-6, 34, 0.6), (5.5, 25.5, -0.7), (6, 34), (25, 32)),
    "gold_cup": ((-6, 34, 0.6), (5.5, 25.5, -0.7), (6, 34), (25, 32)),
    "star": ((0.5, 37, 0.35), (6.5, 24, -0.8), (-6, 29), (24.5, 32)),
    "yarn": ((-4.5, 36, 0.6), (5, 24.5, -0.6), (5.5, 34), (24, 31.5)),
    "fish": ((3.5, 36, 0.5), (0, 24.5, -0.35), (3.5, 29), (26.5, 29.5)),
    "winged_paw": ((-14.5, 35.5, -0.55), (5.5, 24.5, 0.6), (-4, 35), (27, 34)),
    "statue": ((3, 42, -0.6), (-3, 25, 0.6), (4, 23), (21, 28)),
    "cat_tree": ((-4, 43.5, 0.4), (4.5, 21, -0.5), (6, 44), (24, 32)),
    "grand_cup": ((3.5, 41, -0.5), (-4, 23, 0.6), (5, 33), (24, 33)),
}
WORN_FROM = [1, 2, 3, 5]      # drops needed for each level of damage


def plaster(cv, u, h, spot):
    """A sticking plaster with a pad. It may stick out past the edge, so it reads at game size."""
    cu, ch, a = spot
    p, q = (u - cu) * math.cos(a) + (h - ch) * math.sin(a), -(u - cu) * math.sin(a) + (h - ch) * math.cos(a)
    m = tidy(capsule(p, q, -4.2, 0, 4.2, 0, 2.5, 2.5) < 0)
    cv.px[grow(m) & ~m] = C["ink"]
    cv.px[m] = C["tape"]
    cv.px[m & (q < -1.2)] = C["tape_dk"]
    pad = m & (np.abs(p) < 2.1)
    cv.px[pad] = C["white"]
    cv.px[pad & (q < -1.2)] = C["shade"]


def wear(cv, u, h, on, kind, level):
    """0 is never dropped and stays clean. Each level keeps the damage of the one before it."""
    if level == 0:
        return
    first, second, (cu, ch), gauze = SPOTS[kind]
    if level >= 2:                                       # a crack, longer from level 3
        way = [(-2.2, 7), (0.6, 4), (-1.6, 1), (1.4, -2), (-0.4, -5), (1.2, -8)][: 4 if level == 2 else 6]
        line = chain(u, h, [(cu + a, ch + b) for a, b in way], [0.5] * len(way)) < 0
        cv.px[line & on] = C["ink"]
    if level == 3:                                       # parcel tape across the middle
        mid = sum(gauze) / 2
        strip = np.abs((h - mid) - 0.45 * u) < 2.4
        m = strip & on
        cv.px[m] = C["tape"]
        cv.px[grow(m) & on & ~m] = C["tape_dk"]
    if level >= 4:                                       # wrapped in gauze, with a loose end
        for k, g in enumerate(gauze):
            t = h - g - (0.22 if k else -0.22) * u
            m = on & (np.abs(t) < 3.0)
            cv.px[m] = C["white"]
            cv.px[m & (np.abs(t) < 0.5)] = C["shade"]
            cv.px[grow(m) & on & ~m] = C["deep"]
        edge = u[on & (np.abs(h - gauze[0]) < 3)]
        ex = edge.max() if edge.size else 6
        loose = tidy(chain(u, h, [(ex - 1, gauze[0] + 1), (ex + 2.4, gauze[0] - 2), (ex + 1.6, gauze[0] - 6)], [1.6, 1.5, 1.3]) < 0)
        cv.px[grow(loose) & ~loose] = C["ink"]
        cv.px[loose] = C["white"]
        cv.px[loose & (h < gauze[0] - 4)] = C["shade"]
        plaster(cv, u, h, (-6.5, 6.5, 0.45))             # even the base needed one
    if level >= 2:
        plaster(cv, u, h, second)
    plaster(cv, u, h, first)


def figure(cv, u, h, ca, kind, flash, worn):
    """The other trophies share the cup's base, plate, light and outline."""
    lit = lambda m, c: cv.px.__setitem__(m, C[c])
    mid = 29.5
    v = -(h - mid)
    if kind == "star":
        pts = [((14.6 if i % 2 == 0 else 6.6) * math.sin(i * math.pi / 5), -(14.6 if i % 2 == 0 else 6.6) * math.cos(i * math.pi / 5))
               for i in range(10)]
        top = polygon(u, v, pts, 0.5)
    elif kind == "yarn":
        top = ellipse(u, v, 0, 0, 12.6, 12.2)
    elif kind == "fish":
        body = ellipse(u, v, -2.5, 1, 12.0, 8.2)
        tail = polygon(u, v, [(6, 1), (15, -7), (13, 1), (15, 9)], 0.8)
        fin = polygon(u, v, [(-7, -6), (1, -13), (4, -5)], 0.6)
        top = np.minimum(blend(body, tail, 3), fin)
    else:
        raise ValueError(kind)
    shape = tidy(top < 0) & (h > 13)
    stem = (np.abs(u) < np.where(h < 15, 6.0, 3.0)) & (h >= 13) & (h < 21) & ~shape
    plinth = (np.abs(u) < 9.5) & (h >= 7) & (h < 13)
    base = (np.abs(u) < 12.5) & (h >= 0) & (h < 7)
    full = shape | stem | plinth | base
    cv.px[grow(full) & ~full] = C["ink"]
    # stem, plinth and base as on the cup
    lit(stem, "frost"), lit(stem & (u > 0.5), "shade"), lit(stem & (u > 2), "deep")
    lit(stem & grow(shape), "deep")
    lit(plinth | base, "coal")
    for m, hi, lo in ((plinth, 13, 7), (base, 7, 0)):
        lit(m & ((h >= hi - 1.2) if ca > 0 else (h < lo + 1.2)), "slate")
    lit(base & (h >= 6) & (np.abs(u) < 9.5), "ink")
    lit(plinth & (np.abs(u) < 5.5) & (h > 7.8) & (h < 11.6), "blue")
    lit(plinth & (np.abs(u) < 5.5) & (h >= 10.6) & (h < 11.6), "sky")

    if kind == "star":
        # ten flat facets, each lit by the way it really faces after turning
        ang = np.arctan2(u, -v) % math.tau
        k = np.floor(ang / (math.pi / 5)).astype(int) % 10
        edge = np.array([cos_facet(i, ca, cv) for i in range(10)])
        t = edge[k]
        lit(shape, "frost"), lit(shape & (t > 0.35), "white"), lit(shape & (t < -0.1), "shade"), lit(shape & (t < -0.55), "deep")
        gem = ellipse(u, v, 0, 0.6, 4.0, 4.0) < 0
        lit(grow(gem) & ~gem, "navy")
        lit(gem, "blue"), lit(gem & (cv.x - PIVOT[0] < 0) & (np.hypot(u + 1.2 * ca, v + 1) < 2), "sky")
    elif kind == "yarn":
        tone = np.where(cv.light(top, 13) > 0.25, 0, np.where(cv.light(top, 13) > -0.30, 1, 2))
        ramp = np.array([C["blue_lt"], C["blue"], C["blue_dk"]])
        cv.px[shape] = ramp[tone][shape]
        # strands wrap in three directions
        strand = np.zeros(u.shape, bool)
        for cx, cy, r0, side in ((-12, -10, 9, 0), (-12, -10, 13, 0), (-12, -10, 17, 0), (13, 9, 9, 1), (13, 9, 13, 1), (-9, 13, 7, 2), (-9, 13, 10.5, 2)):
            arc = np.abs(np.hypot(u - cx, v - cy) - r0) < 0.62
            zone = {0: (u - v * 0.4 < 4) & (v < 5), 1: (u - v * 0.4 >= 4), 2: (v >= 5) & (u - v * 0.4 < 4)}[side]
            strand |= arc & zone
        dark = np.array([C["blue_dk"], C["blue_dk"], C["navy"]])
        cv.px[strand & shape] = dark[tone][strand & shape]
        shine = shape & (cv.light(top, 13) > 0.80) & ~strand
        lit(shine, "sky")
    else:
        L = cv.light(top, 9)
        lit(shape, "sky"), lit(shape & (L > 0.66), "frost"), lit(shape & (L < 0.05), "blue_lt"), lit(shape & (L < -0.40), "blue_dk")
        gill = shape & (np.abs(np.hypot(u + 11.5, v - 1) - 6.2) < 0.55) & (u > -9) & (np.abs(v - 1) < 5)
        lit(gill, "navy")
        for a0, b0 in ((-1.5, -1.5), (3, -1.5), (0.8, 2.2), (5, 2.2)):      # four scales, no more
            lit(shape & (np.abs(np.hypot(u - a0, v - b0) - 1.9) < 0.5) & (u > a0 + 0.3), "blue_dk")
        for off in (-3, 1, 5):
            lit(shape & (u > 10) & (np.abs(v - off - (u - 10) * 0.2 * np.sign(off - 1)) < 0.5), "blue_dk")
        lit(shape & (np.abs(u + 3 - (v + 9) * 0.5) < 0.5) & (v < -7.5), "blue_dk")
        lit(np.hypot(u + 9.6, v + 0.8) < 2.1, "white"), lit(np.hypot(u + 10.0, v + 0.7) < 1.15, "ink")
        lit(shape & (np.abs(v - 4.2) < 0.55) & (u < -10.2), "navy")
    if flash:
        lit(shape | stem, "white")
    wear(cv, u, h, shape, kind, worn)
    return cv


GRAND = ("winged_paw", "statue", "cat_tree", "grand_cup")
SILVER = ("white", "shade", "deep")
STEEL = ("frost", "shade", "deep")
ENAMEL = ("blue_lt", "blue", "blue_dk")


def stand(cv, u, h, ca, stem_to):
    """The shared foot. The grand trophies get a second silver step so they look taller."""
    lit = lambda m, c: cv.px.__setitem__(m, C[c])
    stem = (np.abs(u) < 3.0) & (h >= 13) & (h < stem_to)
    step = (np.abs(u) < 7.5) & (h >= 13) & (h < 15.5)
    plinth = (np.abs(u) < 9.5) & (h >= 7) & (h < 13)
    base = (np.abs(u) < 12.5) & (h >= 0) & (h < 7)
    full = stem | step | plinth | base
    cv.px[grow(full) & ~full] = C["ink"]
    lit(stem, "frost"), lit(stem & (u > 0.5), "shade"), lit(stem & (u > 2), "deep")
    lit(step, "white"), lit(step & (u > 1), "shade"), lit(step & (u > 5), "deep")
    lit(plinth | base, "coal")
    for m, hi, lo in ((plinth, 13, 7), (base, 7, 0)):
        lit(m & ((h >= hi - 1.2) if ca > 0 else (h < lo + 1.2)), "slate")
    lit(base & (h >= 6) & (np.abs(u) < 9.5), "ink")
    lit(plinth & (np.abs(u) < 5.5) & (h > 7.8) & (h < 11.6), "blue")
    lit(plinth & (np.abs(u) < 5.5) & (h >= 10.6) & (h < 11.6), "sky")


def grand(cv, u, h, ca, kind, flash, worn):
    """Championship-size trophies. All four are cat ideas made up for this game, not real event trophies."""
    v = -(h - 29.5)
    stand(cv, u, h, ca, 21 if kind == "winged_paw" else 15)
    below = cv.px.copy()
    done = np.zeros(u.shape, bool)

    def part(sdf, ramp, depth=5.0, cuts=(0.12, -0.32)):
        m = cv.shape(sdf, [ramp], depth=depth, cuts=cuts)
        done[m] = True
        return m

    if kind == "winged_paw":
        for s in (-1, 1):
            for tip, mid, root in (((17.5, 4.5), (12, 5), (6, 4)), ((20.5, -3), (14, 0), (6, 1)), ((20, -11.5), (14, -6.5), (5, -3))):
                part(chain(u, v, [(s * root[0], root[1]), (s * mid[0], mid[1]), (s * tip[0], tip[1])], [3.6, 3.3, 1.3]), SILVER, 4)
        part(ellipse(u, v, 0, -1.5, 10.5, 10.5), SILVER, 6)
        face = ellipse(u, v, 0, -1.5, 7.9, 7.9) < 0
        tone = cv.light(ellipse(u, v, 0, -1.5, 7.9, 7.9), 8)
        cv.px[face] = C["blue_dk"]
        cv.px[face & (tone > -0.1)] = C["blue"]
        pad = ellipse(u, v, 0, 1.2, 3.7, 2.7) < 0
        for a, b in ((-4.6, -2.4), (-1.7, -5.2), (1.7, -5.2), (4.6, -2.4)):
            pad |= np.hypot(u - a, v - b) < 1.35
        cv.px[pad & face] = C["white"]
    elif kind == "statue":
        part(chain(u, v, [(5, 13), (11, 12.5), (12.5, 7), (9.5, 3.5)], [2.4, 2.3, 2.0, 1.6]), STEEL, 3)
        body = blend(ellipse(u, v, 0, 8.5, 8.6, 7.8), ellipse(u, v, 0, -1, 5.0, 9), 5)
        part(np.maximum(body, v - 14.6), SILVER, 8, (0.10, -0.30))
        for s in (-1, 1):                                       # front legs and paws
            cv.px[(np.abs(u - s * 4.0) < 0.51) & (v > 5) & (v < 13.5)] = C["shade" if s < 0 else "deep"]
        cv.px[(np.abs(u) < 0.51) & (v > 6) & (v < 14)] = C["deep"]
        for s in (-1, 1):
            part(polygon(u, v, [(s * 1.5, -13), (s * 5.8, -19.5), (s * 7.0, -9)], 0.4), SILVER, 4)
        part(ellipse(u, v, 0, -9.3, 7.4, 5.7), SILVER, 7, (0.0, -0.45))
        neck = done & (np.abs(v + 2.2 - 0.02 * u * u) < 1.4)
        cv.px[neck] = C["blue"]
        cv.px[neck & (u > 2)] = C["blue_dk"]
        for s in (-1, 1):
            eye = (np.abs(u - s * 3.1) + 1.6 * np.abs(v + 9.6 + 0.25 * s * (u - s * 3.1))) < 2.3
            cv.px[eye] = C["navy"]
            cv.px[eye & (v < -9.4)] = C["blue"]
        cv.px[(np.abs(u) < 1.1) & (np.abs(v + 6.9) < 0.6)] = C["deep"]
    elif kind == "cat_tree":
        m = part(np.maximum(np.abs(u) - 3.3, np.abs(v - 1) - 13.6), ENAMEL, 4)
        cv.px[m & (np.floor((v + 0.45 * u + 60) / 1.5) % 3 == 0)] = C["navy"]
        part(capsule(u, v, 10.2, -2, 10.2, 3, 0.55, 0.55), STEEL, 2)
        part(ellipse(u, v, 10.2, 5.2, 2.7, 2.7), ENAMEL, 3)
        for cx, cy, wide in ((-5.5, 6.5, 7.5), (5.8, -3.0, 7.5)):
            part(capsule(u, v, cx - wide + 2, cy, cx + wide - 2, cy, 2.0, 2.0), SILVER, 3, (0.2, -0.2))
        part(polygon(u, v, [(-9.5, -11), (-9.8, -20), (-4.2, -15.4), (4.2, -15.4), (9.8, -20), (9.5, -11)], 0.6), SILVER, 5)
        cv.px[(np.abs(v + 12.4) < 0.9) & (np.abs(u) < 8.6)] = C["blue"]
        cv.px[(np.abs(v + 12.4) < 0.9) & (np.abs(u) < 8.6) & (u > 3)] = C["blue_dk"]
    elif kind == "grand_cup":
        for s in (-1, 1):                                       # handles are two cat tails, tips curling away
            part(chain(u, v, [(s * 6, 7.5), (s * 11.5, 5.5), (s * 14.2, 0), (s * 12.8, -5), (s * 14.6, -10), (s * 17.6, -11.8)],
                       [2.0, 2.2, 2.2, 2.0, 1.8, 1.4]), STEEL, 3)
            cv.px[done & (np.hypot(u - s * 17, v + 11.4) < 3.4)] = C["blue"]
        vase = blend(ellipse(u, v, 0, 0.5, 9.6, 9.0), capsule(u, v, 0, 8, 0, 14, 3.0, 4.6), 3)
        part(np.maximum(np.minimum(vase, np.maximum(np.abs(u) - 7.6, np.abs(v + 6) - 3.0)), v - 14.6), SILVER, 9, (0.12, -0.30))
        band = done & (np.abs(v - 1.0) < 3.6) & (np.abs(u) < 9.4)
        cv.px[band] = C["blue_dk"]
        cv.px[band & (u < 3.5)] = C["blue"]
        for a in (-5.0, 1.0):                                   # two fish swim round the band
            fish = (((u - a) / 2.7) ** 2 + ((v - 1.0) / 1.7) ** 2 < 1) | ((np.abs(v - 1.0) < (u - a - 1.6) * 0.95) & (u - a < 4.0) & (u > a))
            cv.px[fish & band] = C["white"]
        part(capsule(u, v, -8.2, -8.6, 8.2, -8.6, 1.5, 1.5), SILVER, 3, (0.2, -0.2))
        for s in (-1, 1):                                       # the lid is a sleeping cat's head
            part(polygon(u, v, [(s * 1.2, -14.5), (s * 5.2, -20.2), (s * 6.8, -11)], 0.4), SILVER, 4)
        part(np.maximum(ellipse(u, v, 0, -10.8, 7.2, 5.6), v + 10.0), SILVER, 7, (0.05, -0.4))
        for s in (-1, 1):
            cv.px[(np.abs(np.hypot(u - s * 3.2, v + 13.2) - 1.5) < 0.6) & (v > -13.0)] = C["navy"]
    lift = done | (h > 13) & (below > 0) & (below != C["ink"])
    if flash:
        cv.px[lift & (cv.px != C["ink"])] = C["white"]
    wear(cv, u, h, done, kind, worn)
    return cv


def cos_facet(i, ca, cv):
    """How much facet i of the star faces the light, using the trophy's current turn."""
    a = (i + 0.5) * math.pi / 5
    lean = 0.62 if i % 2 == 0 else -0.62           # each arm is a ridge with two sides
    nx, ny = math.sin(a + lean * 1.6), -math.cos(a + lean * 1.6)
    ax = cv.turn if hasattr(cv, "turn") else 0.0
    wx, wy = nx * math.cos(ax) - ny * math.sin(ax), nx * math.sin(ax) + ny * math.cos(ax)
    return -(0.6 * wx + 0.8 * wy)


def shatter(kind, n=12, worn=0):
    """Breaks the real sprite into pieces that hop and settle. Pieces only make quarter turns, so pixels stay square."""
    src = draw(kind=kind, worn=worn).px.copy()
    src[(src == C["ink"]) & grow(src == 0)] = 0        # each piece gets its own outline below
    yy, xx = np.mgrid[0:H, 0:W]
    seeds = [(21, 20, -15, -13, 1), (41, 18, 14, -15, -1), (31, 27, -4, -19, 2), (44, 28, 18, -8, 1), (22, 32, -19, -7, -1), (32, 49, 0, -3, 0)]
    near = np.argmin([np.hypot(xx - a, yy - b) + (6 if b > 45 else 0) for a, b, *_ in seeds], axis=0)
    near[yy >= 41] = 5
    floor, out = PIVOT[1] + FOOT, []
    pieces = []
    for i, (_, _, dx, vy, turn) in enumerate(seeds):
        m = (near == i) & (src > 0)
        ys, xs = np.where(m)
        if len(ys) == 0:
            continue
        box = np.where(m, src, 0)[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        edge = np.pad(box > 0, 1)
        pad = np.pad(box, 1)
        pad = np.where((pad == 0) & grow(edge), C["ink"], pad)     # every piece gets the full outline
        pieces.append((pad, (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2, dx, vy, turn))
    for k in range(n):
        t = min(1, k / 8)
        cv = Canvas(W, H)
        for pad, cx, cy, dx, vy, turn in pieces:
            q = int(round(turn * min(1, t * 1.4)))
            art = np.rot90(pad, -q)
            hh, ww = art.shape
            rest = floor - hh / 2 + 1
            air = max(0.0, 1 - t)
            py = rest - (rest - cy) * air + vy * 4 * t * (1 - t) * 0.75
            px = cx + dx * (1 - (1 - t) ** 2) * 0.72
            x0 = int(np.clip(round(px - ww / 2), 1, W - 1 - ww))
            y0 = int(np.clip(round(py - hh / 2), 1, H - 1 - hh))
            view = cv.px[y0:y0 + hh, x0:x0 + ww]
            view[art > 0] = art[art > 0]
        out.append(cv)
    return out


def star(cv, x, y, r, colour="white"):
    """Four-point sparkle, whole pixels only."""
    for k in range(-r, r + 1):
        cv.dot(x + k, y, colour)
        cv.dot(x, y + k, colour)
    if r >= 3:
        for a, b in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
            cv.dot(x + a, y + b, "sky")
