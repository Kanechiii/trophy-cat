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


def draw(angle=0.0, squash=0.0, rise=0.0, foot=None, flash=False, kind="cup", worn=0, gauze=False):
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
        return make(cv, u, h, ca, kind, flash, worn, gauze)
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
    wear(cv, u, h, ca, metal | hands[0] | hands[1], kind, worn, gauze)
    return cv


WORN_FROM = [1, 3, 6, 10]      # drops needed for each level of damage
UP = math.pi / 2

# Bandages fitted to each trophy. One wrap is (across, height, slant, reach, half width, bow):
# where its middle sits, which way it runs, how far it reaches (just past that part's edge), how wide it is,
# and how much it bends round the form. It only ever covers the part, so it goes out of sight behind the edge.
# Each inner list is what one more level of damage adds.
PLASTERS = {
    "cup": [[(0, 23.6, .16, 12, 2.4, 1.4)], [(0, 34.4, -.34, 15, 2.4, 1.6)], [(17.6, 31, .1, 4, 2.4, 0), (0, 29, .5, 14, 2.4, 1.4)],
            [(-17.6, 32, -.1, 4, 2.4, 0), (0, 17.6, 0, 5, 1.6, .5)]],
    "star": [[(0, 38, .18, 6, 2.4, .6)], [(6, 21.6, .63, 6, 2.4, .6)], [(-9.6, 32.6, 1.25, 6, 2.4, .6)],
             [(9.6, 32.6, -1.25, 6, 2.4, .6), (-6, 21.6, -.63, 6, 2.4, .6)]],
    "yarn": [[(-2.5, 35, .42, 15, 2.5, 2.4)], [(2.5, 23.6, -.38, 15, 2.5, -2.2)], [(5.5, 30, 1.25, 15, 2.5, 2.4)], [(0, 29, .1, 15, 2.5, .6)]],
    "fish": [[(7.2, 28.5, UP, 7, 2.4, .5)], [(-1.5, 28.5, 1.2, 12, 2.4, 1.6)], [(-1.2, 38, .5, 7, 2, .4)], [(0, 28.5, 1.95, 12, 2.4, 1.6)]],
    "winged_paw": [[(-14.2, 32, 1.45, 14, 2.4, 0)], [(0, 24, .2, 11, 2.4, 1.6)], [(14.2, 32, -1.45, 14, 2.4, 0)],
                   [(0, 36.8, -.3, 12, 2.4, 1.6), (-18.6, 35, 1.3, 11, 1.9, 0)]],
    "statue": [[(0, 42.6, -.2, 9, 2.1, -.8)], [(0, 28.4, .3, 9, 2.4, 1.2)], [(12, 21.5, .1, 3.6, 2.2, 0), (-1, 20.5, -.2, 10, 2.4, 1.4)],
               [(5.4, 46, -.35, 4, 1.9, 0), (0, 34.6, 0, 7, 1.6, .8)]],
    "cat_tree": [[(4, 43.6, 1.45, 7, 2.6, .3)], [(-7, 23, 1.4, 4, 2.5, .3), (0, 28.2, .3, 4.4, 2.4, .6)], [(8, 32.5, 1.7, 4, 2.4, .3)],
                 [(-6, 43.6, 1.6, 8, 2.4, .3), (0, 18.6, -.3, 4.4, 2, .6), (10.2, 24.3, .3, 3.6, 1.4, .4)]],
    "grand_cup": [[(0, 44.2, -.22, 9, 2.0, -.8)], [(0, 22.8, .16, 11, 2.4, 1.6)], [(-14.2, 29.5, 0, 4, 2.4, 0), (13.8, 32.5, .1, 4, 2.4, 0)],
                  [(0, 30, -.5, 13, 2.4, 1.2), (0, 17.6, 0, 6, 1.6, .5)]],
}
# One long strip of gauze that takes more turns round the trophy every time. The widest wrap comes last.
GAUZE = {
    "cup": [[(0, 25.4, .12, 13, 3.2, 1.4)], [(0, 27, .12, 14, 5.0, 1.4)], [(0, 28.6, .12, 15, 6.6, 1.5), (17.6, 31, .1, 4, 3.4, 0)],
            [(0, 28, .12, 15, 9.4, 1.5), (17.6, 31, .1, 4, 5, 0), (-17.6, 31, -.1, 4, 5, 0)]],
    "star": [[(0, 37.4, .15, 7, 3.2, .6)], [(9.4, 32.6, -1.25, 6, 3.2, .6)], [(-9.4, 32.6, 1.25, 6, 3.2, .6), (6, 21.6, .63, 6, 3.2, .6)],
             [(-6, 21.6, -.63, 6, 3.2, .6), (0, 24.4, .1, 9, 2.6, .6), (0, 36.8, .15, 8, 3.8, .6)]],
    "yarn": [[(0, 29.5, .28, 15, 3.2, 2)], [(0, 29.5, .28, 15, 5.0, 2)], [(0, 29.5, .28, 15, 6.8, 2)], [(0, 29.5, .28, 15, 9.8, 2)]],
    "fish": [[(1.6, 28.5, 1.4, 12, 3.2, 1)], [(2.4, 28.5, 1.4, 12, 5, 1)], [(3.2, 28.5, 1.4, 12, 6.6, 1)],
             [(3.2, 28.5, 1.4, 14, 8.2, 1), (12.4, 28.5, 1.5, 9, 1.8, 0)]],
    "winged_paw": [[(0, 24.2, .14, 11, 3.2, 1.4)], [(-13.8, 32, 1.45, 14, 3.4, 0)], [(13.8, 32, -1.45, 14, 3.4, 0), (0, 25, .14, 11, 4.4, 1.4)],
                   [(-15.2, 32, 1.45, 14, 5, 0), (15.2, 32, -1.45, 14, 5, 0), (0, 39.5, .14, 11, 2.6, -1.2)]],
    "statue": [[(0, 28.4, .16, 8, 3.2, 1)], [(0, 26, .16, 10, 5.4, 1.2)], [(0, 24, .16, 10, 7.6, 1.2), (0, 43, -.12, 9, 1.9, -.6)],
               [(0, 24, .16, 10, 9.4, 1.2), (12, 21, .1, 4, 4, 0), (0, 44.2, -.12, 9, 3, -.6), (0, 34.8, .1, 8, 1.8, .6)]],
    "cat_tree": [[(0, 28, .26, 4.4, 4, .5)], [(0, 28, .26, 4.4, 10, .5), (0, 38, .26, 4.4, 2, .5)], [(3.5, 43.6, 1.45, 8, 4, .3)],
                 [(-1, 43.6, 1.5, 8, 9, .3), (-7, 23, 1.4, 4, 3.2, .3), (8, 32.5, 1.7, 4, 3.2, .3)]],
    "grand_cup": [[(0, 23.6, .12, 11, 3.2, 1.4)], [(0, 25.4, .12, 12, 5, 1.4)], [(0, 26.8, .12, 12, 6.6, 1.4), (-14.2, 29.5, 0, 4, 3.4, 0)],
                  [(0, 26.8, .12, 12, 9, 1.4), (-14.2, 29.5, 0, 4, 4.6, 0), (14.2, 29.5, 0, 4, 4.6, 0), (0, 44.8, -.12, 9, 2, -.6)]],
}
DARKER = {"white": "shade", "frost": "shade", "shade": "deep", "sky": "blue_lt", "blue_lt": "blue_dk", "blue": "blue_dk", "blue_dk": "navy",
          "gold_lt": "gold", "gold": "gold_dk", "tape": "tape_dk"}


def wrap(cv, u, h, ca, on, spot, gauze):
    """One bandage round one part of the trophy, lit like the form under it. It never leaves the part's outline."""
    cu, ch, a, reach, half, bow = spot
    p = (u - cu) * math.cos(a) + (h - ch) * math.sin(a)
    q = -(u - cu) * math.sin(a) + (h - ch) * math.cos(a)
    t = q + bow * (1 - (p / reach) ** 2)
    area = on & (np.abs(p) < reach)
    m = area & (np.abs(t) < half)
    sa = math.sin(cv.turn)
    along = -(p / reach) * (0.6 * (math.cos(a) * ca + math.sin(a) * sa) + 0.8 * (math.cos(a) * sa - math.sin(a) * ca))
    under = 1 if math.sin(a) * sa + math.cos(a) * ca >= 0 else -1      # which edge is the lower one on screen
    low = -t * under
    if not gauze:                                        # the crack it holds together shows on both sides
        if reach > 5 and bow >= 0:                       # never across a face, whose bandage bends the other way
            k = -1 if cu < 0 else 1                      # a zigzag that starts under the bandage and runs out of both edges
            way = [(k * 1.5, -half - 4.2), (k * -.6, -half - 1.8), (k * .8, 0), (k * -.8, half + 1.4), (k * 1.6, half + 3.8)]
            cv.px[area & ~m & (chain(p - k * reach * .3, t, way, [.56] * 5) < 0)] = C["ink"]
    old = cv.px.copy()
    for c, d in DARKER.items():                          # it presses on the surface, so there is a thin shadow under it
        cv.px[area & (low >= half) & (low < half + 1) & (old == C[c])] = C[d]
    if gauze:
        cv.px[m] = C["white"]
        cv.px[m & (along < -.42)] = C["shade"]
        turn = (t + half + .26 * p) % 3.2                # each turn of the strip overlaps the last at a slant
        cv.px[m & (turn < 1)] = C["deep"]
        cv.px[m & (low > half - 1)] = C["deep"]
        cv.px[m & (low < 1 - half)] = C["shade"]
    else:
        cv.px[m] = C["tape"]
        cv.px[m & ((along < -.62) | (low > half - 1) | (low < 1 - half) & grow(old == C["tape"]))] = C["tape_dk"]
        if reach > 7:                                    # room for the soft pad in the middle, with tape all round it
            cv.px[m & (np.abs(p) < 3.4) & (np.abs(t) < half - .9)] = C["tape_dk"]
            cv.px[m & (np.abs(p) < 2.6) & (np.abs(t) < half - .9)] = C["white"]


def wear(cv, u, h, ca, on, kind, level, gauze):
    """0 is never dropped and stays clean. Each level keeps the damage of the one before it."""
    on = on & (cv.px != C["ink"])                        # the lines between parts stay, so the shape still reads
    for added in (GAUZE if gauze else PLASTERS)["cup" if kind == "gold_cup" else kind][:level]:
        for spot in added:
            wrap(cv, u, h, ca, on, spot, gauze)


def figure(cv, u, h, ca, kind, flash, worn, gauze):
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
    wear(cv, u, h, ca, shape, kind, worn, gauze)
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


def grand(cv, u, h, ca, kind, flash, worn, gauze):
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
    wear(cv, u, h, ca, done, kind, worn, gauze)
    return cv


def cos_facet(i, ca, cv):
    """How much facet i of the star faces the light, using the trophy's current turn."""
    a = (i + 0.5) * math.pi / 5
    lean = 0.62 if i % 2 == 0 else -0.62           # each arm is a ridge with two sides
    nx, ny = math.sin(a + lean * 1.6), -math.cos(a + lean * 1.6)
    ax = cv.turn if hasattr(cv, "turn") else 0.0
    wx, wy = nx * math.cos(ax) - ny * math.sin(ax), nx * math.sin(ax) + ny * math.cos(ax)
    return -(0.6 * wx + 0.8 * wy)


def shatter(kind, n=12, worn=0, gauze=False):
    """Breaks the real sprite into pieces that hop and settle. Pieces only make quarter turns, so pixels stay square."""
    src = draw(kind=kind, worn=worn, gauze=gauze).px.copy()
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
