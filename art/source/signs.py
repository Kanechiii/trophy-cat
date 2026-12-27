"""The signs that pop up when the cat gets tougher: tilted comic lettering on a puffy cloud.

Every frame is drawn at its real size, also while the sign grows, so nothing is ever scaled."""
import math
import numpy as np
from extras import LETTERS, rect
from pixelkit import Canvas, C, capsule, chain, ellipse, grow, tidy

TAU = math.tau
W, H = 248, 104
CX, CY = 124, 47
SIGNS = {   # sheet: (word, how much a point is worth, the short line, letter colour, its shade)
    "sign_cheeky": ("CHEEKY!", "X2", "NOW IT BLUFFS!", "blue", "navy"),
    "sign_scheming": ("SCHEMING!", "X3", "WATCH THE DARK!", "blue_dk", "navy"),
    "sign_zoomies": ("ZOOMIES!", "X4", "IT WILL NOT SIT STILL!", "pink", "rose"),
    "sign_boss": ("BOSS CAT!", "X5", "GUARD THE GOLD!", "red", "red_dk"),
    "sign_finale": ("FINALE!", "X5", "EVERYTHING FALLS!", "gold", "gold_dk"),
}
# Fat letters as strokes. Across 0 to 1, up 0 to 1. Drawn for this game.
GLYPHS = {
    "A": [[(0, 0), (.5, 1), (1, 0)], [(.22, .34), (.78, .34)]],
    "B": [[(0, 0), (0, 1), (.7, 1), (.9, .77), (.7, .54), (0, .54)], [(.7, .54), (1, .27), (.75, 0), (0, 0)]],
    "C": [[(1, .82), (.7, 1), (.3, 1), (0, .72), (0, .28), (.3, 0), (.7, 0), (1, .18)]],
    "E": [[(1, 1), (0, 1), (0, 0), (1, 0)], [(0, .5), (.82, .5)]],
    "G": [[(1, .84), (.7, 1), (.3, 1), (0, .72), (0, .28), (.3, 0), (.7, 0), (1, .16), (1, .46), (.62, .46)]],
    "H": [[(0, 0), (0, 1)], [(1, 0), (1, 1)], [(0, .5), (1, .5)]],
    "I": [[(.5, 0), (.5, 1)]],
    "K": [[(0, 0), (0, 1)], [(1, 1), (.1, .46), (1, 0)]],
    "M": [[(0, 0), (.06, 1), (.5, .36), (.94, 1), (1, 0)]],
    "N": [[(0, 0), (0, 1), (1, 0), (1, 1)]],
    "D": [[(0, 0), (0, 1), (.62, 1), (1, .7), (1, .3), (.62, 0), (0, 0)]],
    "F": [[(1, 1), (0, 1), (0, 0)], [(0, .5), (.8, .5)]],
    "L": [[(0, 1), (0, 0), (1, 0)]],
    "P": [[(0, 0), (0, 1), (.72, 1), (1, .74), (.72, .46), (0, .46)]],
    "R": [[(0, 0), (0, 1), (.72, 1), (1, .76), (.72, .5), (0, .5)], [(.5, .5), (1, 0)]],
    "V": [[(0, 1), (.5, 0), (1, 1)]],
    "O": [[(.3, 0), (0, .28), (0, .72), (.3, 1), (.7, 1), (1, .72), (1, .28), (.7, 0), (.3, 0)]],
    "S": [[(1, .84), (.72, 1), (.26, 1), (0, .76), (.24, .54), (.76, .46), (1, .24), (.74, 0), (.28, 0), (0, .16)]],
    "T": [[(0, 1), (1, 1)], [(.5, 1), (.5, 0)]],
    "X": [[(0, 0), (1, 1)], [(0, 1), (1, 0)]],
    "Y": [[(0, 1), (.5, .5), (1, 1)], [(.5, .5), (.5, 0)]],
    "Z": [[(0, 1), (1, 1), (0, 0), (1, 0)]],
    "!": [[(.5, 1), (.5, .42)], [(.5, 0), (.5, .01)]],
    "?": [[(0, .74), (.26, 1), (.74, 1), (1, .76), (.52, .48), (.5, .36)], [(.5, .02), (.5, .03)]],
    "2": [[(0, .78), (.28, 1), (.74, 1), (1, .72), (0, 0), (1, 0)]],
    "3": [[(0, 1), (1, 1), (.45, .58), (.8, .55), (1, .3), (.72, 0), (.26, 0), (0, .16)]],
    "4": [[(.76, 0), (.76, 1), (0, .3), (1, .3)]],
    "5": [[(1, 1), (.06, 1), (0, .56), (.66, .6), (1, .3), (.7, 0), (.24, 0), (0, .14)]],
    "0": [[(.3, 0), (0, .3), (0, .7), (.3, 1), (.7, 1), (1, .7), (1, .3), (.7, 0), (.3, 0)]],
    "1": [[(.12, .74), (.56, 1), (.56, 0)], [(.12, 0), (1, 0)]],
    "6": [[(.88, 1), (.36, .96), (0, .5), (0, .26), (.28, 0), (.72, 0), (1, .28), (.72, .56), (.1, .5)]],
    "7": [[(0, 1), (1, 1), (.36, 0)]],
    "8": [[(.5, .54), (.1, .74), (.3, 1), (.7, 1), (.9, .74), (.5, .54), (0, .28), (.28, 0), (.72, 0), (1, .28), (.5, .54)]],
    "9": [[(.12, 0), (.64, .04), (1, .5), (1, .74), (.72, 1), (.28, 1), (0, .72), (.28, .44), (.9, .5)]],
}
SLIM = {"I": .34, "!": .34, " ": .5, "M": 1.25}
# The cloud's puffs: across, down and radius. No two are alike, so it reads as a burst and not as a badge.
PUFFS = [(-94, 5, 11), (-82, -10, 12), (-60, -18, 15), (-33, -24, 13), (-6, -25, 16), (24, -23, 12), (48, -21, 16), (74, -14, 13), (94, -3, 12),
         (97, 11, 9), (81, 17, 13), (55, 22, 14), (29, 25, 11), (3, 26, 14), (-26, 25, 12), (-50, 21, 15), (-77, 16, 12)]
BITS = [(-110, -16, 5), (-105, 29, 4), (-78, -36, 4), (107, 28, 5), (74, -37, 4)]


def word(x, y, text, high, wide, gap, thick, slope):
    """Distance to a word whose middle is 0, 0. It climbs to the right and its letters stand up straight and lean."""
    widths = [wide * SLIM.get(ch, 1) for ch in text]
    at, d = -(sum(widths) + gap * (len(text) - 1)) / 2, np.full(x.shape, 1e9)
    whole = -at
    for k, (ch, w) in enumerate(zip(text, widths)):
        mid = at + w / 2
        tall = high * (1 + .16 * math.cos(mid / whole * 1.5) + (.05 if k % 2 else -.03))      # bigger in the middle, a bit uneven
        base = -mid * slope + (1.2 if k % 2 else -.8)
        for stroke in GLYPHS.get(ch, []):
            pts = [(at + a * w + (b - .5) * tall * .16, base - (b - .5) * tall) for a, b in stroke]
            d = np.minimum(d, chain(x, y, pts, [thick] * len(pts)))
        at += w + gap
    return d


def small(cv, text, x, y, colour):
    for k, ch in enumerate(text):
        for j, row in enumerate(LETTERS[ch]):
            for i in range(5):
                if int(row, 32) >> (4 - i) & 1:
                    cv.dot(x + k * 6 + i, y + j, colour)


def comic(cv, t, colour, dark, size=1.0, core=1.2):
    """Thick letters with a dark edge, from the distance to their strokes."""
    deep = t
    for k in range(1, 5):                                                # the letters are thick, down and to the left
        deep = np.minimum(deep, np.roll(np.roll(t, k, 0), -k if k < 4 else -3, 1))
    cv.px[deep < 1.7] = C["ink"]
    cv.px[np.minimum(t, np.roll(np.roll(t, 2, 0), -1, 1)) < 0] = C[dark]
    cv.px[t < 0] = C[colour]
    shine = (t < -core * size) & (np.roll(np.roll(t, 2, 0), 1, 1) > -core * size)
    cv.px[shine] = C["white"]


def draw(name, size=1.0, puff=0.0, spread=1.0, text=True):
    """size: how big. puff: breathing, as an angle. spread: how far the loose bits have flown."""
    title, worth, line, colour, dark = SIGNS[name]
    cv = Canvas(W, H)
    x, y = (cv.x - CX) / size, (cv.y - CY) / size
    d = ellipse(x, y, 0, 0, 90, 25)
    for k, (a, b, r) in enumerate(PUFFS):
        d = np.minimum(d, np.hypot(x - a, y - b) - r - 1.1 * math.sin(puff + k * 2.4))
    for k, (a, b, r) in enumerate(BITS):
        d = np.minimum(d, np.hypot(x - a * spread, y - b * spread) - r - .7 * math.sin(puff + k * 1.7))
    d = d * size
    edge = np.minimum(d, np.roll(np.roll(d, 3, 0), -2, 1))               # a heavier line below and to the left
    cv.px[tidy(edge < 2.4)] = C["ink"]
    body = tidy(d < 0)
    cv.px[body] = C["white"]
    lift = np.roll(np.roll(d, -5, 0), 2, 1)                              # the light comes from the upper left
    cv.px[body & (lift > 0)] = C["sky"]
    cv.px[body & (np.roll(np.roll(d, -2, 0), 1, 1) > 0)] = C["blue_lt"]
    if not text:
        return cv
    n = len(title)
    wide, gap, thick = (11.4, 8.4, 2.7) if n > 8 else (12.6, 8.8, 2.9) if n > 7 else (14.6, 9.2, 3.2)
    t = word(x + 6, y + 1, title, 21, wide, gap, thick, .1) * size
    comic(cv, t, colour, dark, size)
    # what a save is worth now, on its own small puff
    bx, by = x - 95, y + 22
    b = np.minimum.reduce([np.hypot(bx - 13 * math.cos(a), (by - 9 * math.sin(a)) * 1.05) - 6.4 for a in np.arange(9) / 9 * TAU] + [ellipse(bx, by, 0, 0, 14, 10)]) * size
    cv.px[tidy(np.minimum(b, np.roll(np.roll(b, 2, 0), -1, 1)) < 2)] = C["ink"]
    cv.px[tidy(b < 0)] = C["coal"]
    w = word(bx, by, worth, 13, 8.4, 4.6, 1.6, .1) * size
    cv.px[w < 0] = C["white"]
    if size == 1:                                                        # the short line, on a straight caption
        long = len(line) * 6 + 13
        left = CX - long // 2
        rect(cv, left - 1, 77, long + 2, 17, "ink"), rect(cv, left, 78, long, 15, "coal"), rect(cv, left, 78, long, 1, "slate")
        small(cv, line, left + 7, 82, "white")
    return cv


def clips(name):
    pop = [draw(name, .30, 0, .4, False), draw(name, .74, .5, .7), draw(name, 1.04, 1, .98), draw(name, 1.02, 1.4), draw(name, .97, 1.8)]
    hold = [draw(name, 1, 2 + TAU * i / 20) for i in range(20)]
    gone = [draw(name, .86, 3, 1.1), draw(name, .5, 3.4, 1.5, False), draw(name, .2, 3.8, 2.2, False)]
    return {"pop": pop, "hold": hold, "gone": gone}


# ---------- the combo: a small cloud at the top left, with room for the number ----------
COMBO = (156, 66)
COMBO_LOOKS = {   # letters, their shade, and the light and dark underside of the cloud
    "blue": ("blue", "navy", "blue_lt", "sky"),
    "pink": ("pink", "rose", "rose", "pink"),
    "red": ("red", "red_dk", "red", "pink"),
    "gold": ("gold", "gold_dk", "gold_dk", "gold"),
}
COMBO_PUFFS = [(-52, 3, 9), (-42, -8, 10), (-24, -12, 11), (-4, -13, 9), (16, -13, 12), (36, -10, 11), (52, -2, 10), (47, 8, 9), (30, 12, 10), (10, 13, 9), (-10, 12, 11), (-30, 11, 9), (-45, 9, 8)]
COMBO_BITS = [(-66, -12, 3.4), (-62, 17, 3), (66, 15, 3.6), (62, -19, 3)]


def combo(look, size=1.0, puff=0.0, spread=1.0, words=True):
    colour, dark, under, lit = COMBO_LOOKS[look]
    w, h = COMBO
    cv = Canvas(w, h)
    x, y = (cv.x - w / 2) / size, (cv.y - h / 2) / size
    d = ellipse(x, y, 0, 0, 52, 14)
    for k, (a, b, r) in enumerate(COMBO_PUFFS):
        d = np.minimum(d, np.hypot(x - a, y - b) - r - .9 * math.sin(puff + k * 2.4))
    for k, (a, b, r) in enumerate(COMBO_BITS):
        d = np.minimum(d, np.hypot(x - a * spread, y - b * spread) - r - .6 * math.sin(puff + k * 1.7))
    d = d * size
    cv.px[tidy(np.minimum(d, np.roll(np.roll(d, 2, 0), -1, 1)) < 1.9)] = C["ink"]
    body = tidy(d < 0)
    cv.px[body] = C["white"]
    cv.px[body & (np.roll(np.roll(d, -4, 0), 1, 1) > 0)] = C[lit]
    cv.px[body & (np.roll(np.roll(d, -1, 0), 1, 1) > 0)] = C[under]
    if words:
        comic(cv, word(x + 16, y, "COMBO", 13, 8.6, 6, 2, .08) * size, colour, dark, size, 1.6)
    return cv


def combo_digit(n, look):
    colour, dark, *_ = COMBO_LOOKS[look]
    cv = Canvas(30, 36)
    comic(cv, word(cv.x - 15.5, cv.y - 17, str(n), 16, 8.6, 6, 2.2, 0), colour, dark, core=1.7)
    return cv


def combo_sheets():
    w, h = COMBO
    clips = {}
    for look in COMBO_LOOKS:
        clips |= {f"pop_{look}": [combo(look, .4, 0, .5, False), combo(look, .8, .5, .8), combo(look, 1.04, 1)],
                  f"hold_{look}": [combo(look, 1, TAU * i / 12) for i in range(12)],
                  f"gone_{look}": [combo(look, .8, 3, 1.15, False), combo(look, .4, 3.4, 1.6, False)]}
    yield "combo", w, h, 8, clips, [f"hold_{look}" for look in COMBO_LOOKS]
    yield "combo_digits", 30, 36, 10, {look: [combo_digit(n, look) for n in range(10)] for look in COMBO_LOOKS}, []
