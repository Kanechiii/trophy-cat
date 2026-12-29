"""The words of the manga page that slams in when the cat gets tougher, and the lettering of the combo.

Every frame is drawn at its real size, also while the sign grows, so nothing is ever scaled."""
import math
import numpy as np
import bold
from pixelkit import Canvas, C, chain, shift, tidy

TAU = math.tau
W, H = 360, 144
WORD = 206                                                               # the longest word is this wide
SLOPE = .13                                                              # words climb to the right
SIGNS = {   # sheet: (word, how much a point is worth, the short line, letter colour, its shade)
    "sign_cheeky": ("CHEEKY!", "X2", "NOW IT BLUFFS!", "blue", "navy"),
    "sign_scheming": ("SCHEMING!", "X3", "WATCH THE DARK!", "blue_dk", "navy"),
    "sign_zoomies": ("ZOOMIES!", "X4", "IT WILL NOT SIT STILL!", "pink", "rose"),
    "sign_boss": ("BOSS CAT!", "X5", "SPOT THE FAKES!", "red", "red_dk"),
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
# The puffs of the messages in landing.py: across, down and radius. No two are alike, so it reads as a burst and not as a badge.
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


def manga(cv, t, colour, dark, size=1.0, deep=4):
    """Heavy letters for the page: a white line round a dark one, a thick side, and dots that shade the lower half."""
    side = t
    for k in range(1, deep + 1):                                         # the letters are thick, down and to the left
        side = np.minimum(side, np.roll(np.roll(t, k, 0), -(k * 2 // 3), 1))
    cv.px[tidy(side < 4.6)] = C["ink"]
    cv.px[tidy(side < 3.5)] = C["white"]
    cv.px[tidy(side < 1.7)] = C["ink"]
    cv.px[np.minimum(t, np.roll(np.roll(t, 2, 0), -1, 1)) < 0] = C[dark]
    cv.px[t < 0] = C[colour]
    low = (cv.y - H / 2 + (cv.x - W / 2) * SLOPE) / size                 # how far below the middle of the word
    col, row = cv.x.astype(int), cv.y.astype(int)
    a, b = (col + row) % 4 - 1.5, (col - row) % 4 - 1.5
    cv.px[(t < -1) & (np.hypot(a, b) < np.clip(low / 6, 0, 1.6))] = C[dark]
    shine = (t < -1.3 * size) & (np.roll(np.roll(t, 2, 0), 1, 1) > -1.3 * size) & (low < 4)
    cv.px[shine] = C["white"]


def star(x, y, rx, ry, points, turn=0.0):
    """Distance to a burst with uneven spikes, good enough for an edge of a few pixels."""
    a = (np.arctan2(y / ry, x / rx) + turn) / TAU * points
    spike = np.abs(a - np.round(a)) * 2                                  # 0 at a tip, 1 between two
    reach = 1.12 - .4 * spike + .09 * np.cos(np.round(a) * 2.4)
    return (np.hypot(x / rx, y / ry) - reach) * min(rx, ry) * .8


def draw(name, size=1.0, glint=None):
    """size: how big. glint: how far a light has run over the letters, from 0 to 1."""
    title, worth, line, colour, dark = SIGNS[name]
    cv = Canvas(W, H)
    x, y = (cv.x - W / 2) / size, (cv.y - H / 2) / size
    gap, thick = 11.4, 3.7
    wide = min(19, (WORD - 2 * thick - gap * (len(title) - 1)) / sum(SLIM.get(ch, 1) for ch in title))
    t = word(x - 8, y + 9, title, 36, wide, gap, thick, SLOPE) * size
    manga(cv, t, colour, dark, size)
    if glint is not None:
        run = cv.x + cv.y * .5 - (glint * (W + 80) - 20)
        cv.px[(t < -1) & ((np.abs(run) < 5) | (np.abs(run - 10) < 2))] = C["white"]
    # the short line, on a slanted strip under the end of the word
    long, tall = len(line) * 8 + 16, 17
    left, top = W // 2 + 126 - long, H // 2 + 22
    if size == 1:
        lean = (cv.y - top) * -.5
        inside = lambda m: (cv.x - lean > left - m) & (cv.x - lean < left + long + m) & (cv.y > top - m) & (cv.y < top + tall + m)
        cv.px[inside(3)], cv.px[inside(2)], cv.px[inside(0)] = C["ink"], C["white"], C["ink"]
        bold.words(cv, line, left + 4, top + 3, "white")
    # what a save is worth now, in a burst of its own
    bx, by = x + 114, y - 22
    b = star(bx, by, 27, 21, 11) * size
    cv.px[tidy(b < 3.4)], cv.px[tidy(b < 2.3)], cv.px[tidy(b < .8)] = C["ink"], C["white"], C["ink"]
    w = word(bx, by, worth, 16, 10, 6.6, 2.2, .1) * size
    cv.px[np.minimum(w, np.roll(np.roll(w, 2, 0), -1, 1)) < 0] = C["slate"]
    cv.px[w < 0] = C["white"]
    return cv


def cut(cv, slip, gap):
    """The finished word, sliced along the page's diagonal. The halves slip along the cut and come apart."""
    out = Canvas(W, H)
    upper = cv.y - H / 2 + (cv.x - W / 2) / 2 < 0
    for half, way in ((upper, -1), (~upper, 1)):
        part = shift(np.where(half, cv.px, 0), way * (gap - 2 * slip), way * (2 * gap + slip))
        out.px[part > 0] = part[part > 0]
    return out


def clips(name):
    still = draw(name)
    return {"pop": [draw(name, 1.22), draw(name, 1.1), draw(name, .94), draw(name, 1.03)],
            "hold": [still] + [draw(name, 1, i / 6) for i in range(1, 6)],
            "gone": [cut(still, 2, 1), cut(still, 5, 3), cut(still, 9, 7), cut(still, 14, 13)]}


# ---------- the two clouds in the corners of the page ----------
CORNER = (84, 40)
HEAP = [(2, 34, 13), (15, 27, 10), (27, 31, 8.4), (37, 36, 9), (49, 37, 6.6), (59, 41, 7.4), (71, 41, 4)]


def corner(left):
    """A heap of cloud that comes out of a corner: lower left, or upper right."""
    w, h = CORNER
    big = Canvas(w + 40, h + 40)                                          # drawn with room to spare, so the screen's edge gets no outline
    x, y = (big.x - 20, big.y - 20) if left else (w + 20 - big.x, h + 20 - big.y)
    d = np.minimum.reduce([np.hypot(x - a, y - b) - r for a, b, r in HEAP])
    big.px[tidy(np.minimum(d, np.roll(np.roll(d, 2, 0), -1, 1)) < 2)] = C["ink"]
    body = tidy(d < 0)
    big.px[body] = C["white"]
    big.px[body & (np.roll(np.roll(d, -2, 0), 1, 1) > 0)] = C["shade"]     # light from the upper left
    for a, b, r in HEAP[1:6]:                                             # a short stroke where one puff rolls over the next
        ring = np.abs(np.hypot(x - a, y - b) - r) < .7
        angle = np.arctan2(y - b, x - a)
        big.px[body & ring & (np.abs(angle + 2.75) < .5)] = C["ink"]
    cv = Canvas(w, h)
    cv.px = big.px[20:20 + h, 20:20 + w].copy()
    return cv


# ---------- the combo: loose lettering at the top left, with room for the number ----------
COMBO = (176, 72)
COMBO_LOOKS = {"blue": ("blue", "navy"), "pink": ("pink", "rose"), "red": ("red", "red_dk"), "gold": ("gold", "gold_dk")}   # letters and their shade


def combo(look, size=1.0, glint=None, fall=0.0):
    """fall: how far the letters have dropped apart, from 0 to 1."""
    w, h = COMBO
    cv = Canvas(w, h)
    x, y = (cv.x - w / 2) / size + 16, (cv.y - h / 2) / size
    if fall:
        k = np.clip(((x + 38) // 15.2), 0, 4)                             # which of the five letters
        y = y - fall * (9 + 7 * (k % 2) + 3 * (k == 2))
    t = word(x, y, "COMBO", 17, 9.6, 6.4, 2.4, .08) * size
    comic(cv, t, *COMBO_LOOKS[look], size, 1.7)
    if glint is not None:
        cv.px[(t < 0) & (np.abs(cv.x + cv.y * .5 - glint * 150) < 3)] = C["white"]
    return cv


def combo_digit(n, look):
    colour, dark = COMBO_LOOKS[look]
    cv = Canvas(36, 44)
    comic(cv, word(cv.x - 18.5, cv.y - 21, str(n), 20, 9.4, 6, 2.6, 0), colour, dark, core=1.7)
    return cv


def combo_sheets():
    w, h = COMBO
    clips = {}
    for look in COMBO_LOOKS:
        clips |= {f"pop_{look}": [combo(look, 1.4), combo(look, 1.18), combo(look, .92), combo(look, 1.05)],
                  f"hold_{look}": [combo(look)] * 6 + [combo(look, 1, i / 5) for i in range(1, 6)] + [combo(look)] * 9,
                  f"gone_{look}": [combo(look, 1, None, .3), combo(look, .85, None, .8), combo(look, .6, None, 1.2)]}
    yield "combo", w, h, 8, clips, [f"hold_{look}" for look in COMBO_LOOKS]
    yield "combo_digits", 36, 44, 10, {look: [combo_digit(n, look) for n in range(10)] for look in COMBO_LOOKS}, []
