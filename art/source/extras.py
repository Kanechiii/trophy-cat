"""Toy mouse, clock, effects, letters, panel and room, all on the same grid and palette."""
import math
import numpy as np
from pixelkit import Canvas, C, blend, capsule, chain, ellipse, grow, polygon, tidy
from trophy import star

TAU = math.tau


# ---------- things the cat pushes that are not trophies ----------
def turned(cv, angle):
    x, y = cv.x - cv.w / 2, cv.y - cv.h / 2
    ca, sa = math.cos(angle), math.sin(angle)
    return x * ca + y * sa, -x * sa + y * ca


def mouse(angle=0.0, wiggle=0.0):
    cv = Canvas(56, 56)
    u, v = turned(cv, angle)
    u = u + 4
    pts = [(9, 5)]
    for i in range(7):
        pts.append((pts[-1][0] + 1.9, 5 - 3.2 * math.sin(i * 0.95 + wiggle) * (i / 6)))
    cv.shape(chain(u, v, pts, [1.0] * 8), [("pink", "pink", "rose")], depth=2)
    cv.shape(ellipse(u, v, -4, -5, 4.2, 4.4), [("white", "shade", "deep")], depth=4)
    body = blend(ellipse(u, v, 1, 2, 10.5, 7), ellipse(u, v, -9, 4, 5, 4), 5)
    m = cv.shape(body, [("white", "shade", "deep")], depth=7, cuts=(0.0, -0.45))
    cv.shape(ellipse(u, v, 1, -4.5, 4.6, 4.8), [("white", "shade", "deep")], depth=4)
    cv.px[ellipse(u, v, 1.2, -4.2, 2.6, 2.9) < 0] = C["pink"]
    cv.px[np.hypot(u + 7.5, v - 1.8) < 1.1] = C["ink"]
    cv.px[np.hypot(u + 14, v - 4.2) < 1.3] = C["rose"]
    stitch = m & (np.abs(np.hypot(u - 14, v - 3) - 8) < 0.55) & ((np.floor(v * 1.0) % 3) != 0)
    cv.px[stitch] = C["blue"]
    return cv


def glass(angle=0.0):
    """A drink the cat pushes off to trick people. Clear, blue and with a red straw, so nobody takes it for a trophy."""
    cv = Canvas(48, 48)
    u, v = turned(cv, angle)
    cv.shape(capsule(u, v, 1.5, 4, 7.5, -20, 1.3, 1.3), [("pink", "red", "red_dk")], depth=2)
    cup = [(-10, -12), (10, -12), (7.5, 14), (-7.5, 14)]
    cv.shape(polygon(u, v, cup, 1.0), [("white", "frost", "sky")], depth=5, cuts=(0.3, -0.4))
    inside = polygon(u, v, cup, -1.4) < 0
    drink = inside & (v > -5.5)
    cv.px[drink] = C["blue_lt"]
    cv.px[drink & (v > 5)] = C["blue"]
    cv.px[drink & (v < -4)] = C["white"]
    for ix, iy in ((-3, 0), (3, 3)):                       # ice
        cv.px[(np.maximum(np.abs(u - ix), np.abs(v - iy)) < 2.4) & drink] = C["frost"]
    cv.px[inside & (np.abs(u + 6.3 - v * .09) < 0.9) & (v > -9) & (v < 10)] = C["white"]
    # The straw shows above the drink, behind the front of the glass.
    cv.px[(capsule(u, v, 3.4, -5, 5.2, -12, 1.0, 1.0) < 0) & inside] = C["rose"]
    return cv


def clock(angle=0.0, hand=0.0, ring=0):
    cv = Canvas(64, 64)
    u, v = turned(cv, angle)
    steel = ("white", "frost", "shade")
    for s in (-1, 1):
        cv.shape(capsule(u, v, s * 9, 15, s * 13, 21, 2.2, 1.8), [("slate", "coal", "coal")], depth=3)
        cv.shape(np.maximum(ellipse(u, v, s * 10, -13, 7, 6), v + 0.62 * s * u + 3), [("blue_lt", "blue", "blue_dk")], depth=5)
    cv.shape(capsule(u, v, (ring % 2) * 4 - 2 if ring else 0, -20, 0, -14, 2.0, 1.2), [("slate", "coal", "coal")], depth=3)
    cv.shape(ellipse(u, v, 0, 2, 17, 17), [("blue_lt", "blue", "blue_dk")], depth=6, cuts=(0.25, -0.25))
    face = ellipse(u, v, 0, 2, 13, 13) < 0
    cv.px[face] = C["white"]
    cv.px[face & (np.hypot(u + 1.5, v - 0.5) > 12)] = C["shade"]
    # The time left is written on the face by the game, so there are no hands. A dot runs round the rim instead.
    for k in range(4):
        a = TAU * k / 4
        cv.px[(np.hypot(u - 11.5 * math.sin(a), v - 2 + 11.5 * math.cos(a)) < 0.9) & face] = C["deep"]
    a = TAU * hand
    cv.px[(np.hypot(u - 11.3 * math.sin(a), v - 2 + 11.3 * math.cos(a)) < 1.7) & face] = C["blue_dk"]
    return cv


# ---------- effects, 48 x 48 ----------
def effects():
    out = {}
    puffs = [(-13, 1.0, 5), (-6, 1.5, 6.5), (2, 1.8, 7), (9, 1.3, 6), (15, .9, 4.5)]
    out["dust"] = []
    for i in range(8):
        cv, q = Canvas(48, 48), i / 7
        x, y = cv.x - 24, cv.y - 44
        d = np.full(x.shape, 1e9)
        for a, s, r in puffs:
            rr = r * (0.55 + 0.7 * q if q < .4 else 0.83 * (1 - (q - .4) / .62)) 
            if rr > 0.8:
                d = np.minimum(d, ellipse(x, y, a * (0.6 + 0.65 * q), -rr * 0.8 - 7 * q * s, rr, rr * 0.9))
        if (d < 0).any():
            cv.shape(d, [("white", "frost", "shade")], depth=5, cuts=(0.1, -0.3), line="deep")
        out["dust"].append(cv)
    out["catch_ring"] = []
    for i in range(6):
        cv = Canvas(48, 48)
        r = [7, 13, 17, 19.5, 21, 22][i]
        w = [3.2, 2.6, 1.9, 1.3, 0.9, 0.6][i]
        dist = np.abs(np.hypot(cv.x - 24, cv.y - 24) - r)
        keep = np.ones(dist.shape, bool) if i < 3 else (np.floor(np.arctan2(cv.y - 24, cv.x - 24) / TAU * 16) % 2 == 0)
        cv.px[(dist < w) & keep] = C["sky"]
        cv.px[(dist < w * 0.55) & keep] = C["white"]
        out["catch_ring"].append(cv)
    out["impact"] = []
    for i in range(6):
        cv = Canvas(48, 48)
        a0, b0 = [(0, 8), (5, 15), (11, 20), (15, 22), (19, 23), (21, 23)][i]
        for k in range(8):
            a = TAU * (k + 0.5) / 8
            s = 1 if k % 2 else 0.72
            cv.px[capsule(cv.x - 24, cv.y - 24, a0 * s * math.cos(a), a0 * s * math.sin(a), b0 * s * math.cos(a), b0 * s * math.sin(a),
                          0.6, max(0.5, 2.0 - i * 0.35)) < 0] = C["white"]
        out["impact"].append(cv)
    # the glass breaks: splinters fly, the drink splashes
    out["splash"] = []
    for i in range(8):
        cv, q = Canvas(48, 48), (i + 1) / 8
        for k in range(9):
            a = math.pi * (1.06 + 0.88 * k / 8)
            far = (9 + 11 * ((k * 5) % 4) / 3) * q ** .6
            x, y = 24 + far * 1.05 * math.cos(a), 34 + far * 1.2 * math.sin(a) + 15 * q * q
            size = (3.3 if k % 2 else 2.4) * (1 - .62 * q)
            if y > 44 or size < 1:
                continue
            if k % 2:
                cv.shape(ellipse(cv.x, cv.y, x, y, size, size), [("sky", "blue", "blue_dk")], depth=3)
            else:
                t = a + 5 * q
                pts = [(x + size * 1.7 * math.cos(t + b), y + size * 1.7 * math.sin(t + b)) for b in (0, 2.3, 4.0)]
                cv.shape(polygon(cv.x, cv.y, pts, .3), [("white", "frost", "sky")], depth=3)
        if i < 5:
            cv.px[(ellipse(cv.x, cv.y, 24, 42, 6 + 11 * q, 2.4) < 0) & (cv.px == 0)] = C["sky"]
        out["splash"].append(cv)
    out["sparkle"] = []
    for r in (1, 3, 5, 3, 1):
        cv = Canvas(48, 48)
        star(cv, 24, 24, r)
        out["sparkle"].append(cv)
    # sleeping letters rise in a loop
    Z = {5: ["zzzzz", "...z.", "..z..", ".z...", "zzzzz"], 7: ["zzzzzzz", "zzzzzzz", "....zz.", "...zz..", "..zz...", "zzzzzzz", "zzzzzzz"]}
    out["zzz"] = []
    for i in range(32):
        cv = Canvas(48, 48)
        for k in range(2):
            q = (i / 32 + k / 2) % 1
            if q > 0.92 or q < 0.04:
                continue
            art = Z[5 if q < .45 else 7]
            stamp_outlined(cv, art, round(8 + 24 * q + 3 * math.sin(q * 9)), round(38 - 32 * q), "white")
        out["zzz"].append(cv)
    heart = [".hh.hh.", "hwhhhhh", "hwhhhhh", ".hhhhr.", "..hhr..", "...r..."]
    out["hearts"] = []
    for i in range(20):
        cv = Canvas(48, 48)
        for x0, delay in ((10, 0), (28, 5), (19, 9)):
            q = (i - delay) / 10
            if 0 <= q < 1:
                stamp_outlined(cv, heart if q > .12 else [".h.h.", "hhhhh", ".hhh.", "..h.."], round(x0 + 2 * math.sin(q * 6)), round(38 - 30 * q), "pink",
                               {"w": "white", "r": "rose"})
        out["hearts"].append(cv)
    out["huff"] = []
    for i in range(8):
        cv = Canvas(48, 48)
        s = [0, 1, 2, 2, 1, 2, 1, 0][i]
        for sx in (-1, 1):
            for sy in (-1, 1):
                a = 3 + s
                pts = [(sx * a, sy * (a + 5)), (sx * a, sy * a), (sx * (a + 5), sy * a)]
                cv.shape(chain(cv.x - 24, cv.y - 24, pts, [1.2] * 3), [("rose", "rose", "rose")], depth=2)
        out["huff"].append(cv)
    # where a falling trophy will land; it widens as the trophy gets close
    out["landing_mark"] = []
    for i in range(6):
        cv = Canvas(48, 48)
        r = 7 + 2.6 * i
        cv.px[ellipse(cv.x, cv.y, 24, 24, r, 2.2 + 0.25 * i) < 0] = C["ink"]
        out["landing_mark"].append(cv)
    return out


def stamp_outlined(cv, art, x, y, colour, more=None):
    m = np.zeros(cv.px.shape, bool)
    for j, row in enumerate(art):
        for i, ch in enumerate(row):
            if ch != "." and 0 <= x + i < cv.w and 0 <= y + j < cv.h:
                m[y + j, x + i] = True
                cv.px[y + j, x + i] = C[(more or {}).get(ch, colour)]
    ring = grow(m) & ~m
    cv.px[ring] = C["ink"]


# ---------- letters: 5 x 7, drawn for this project; each row is one base-32 digit ----------
LETTERS = {
    "A": "ehhvhhh", "B": "uhhuhhu", "C": "ehggghe", "D": "uhhhhhu", "E": "vgguggv", "F": "vgguggg", "G": "ehgnhhf", "H": "hhhvhhh",
    "I": "e44444e", "J": "72222ic", "K": "hikokih", "L": "ggggggv", "M": "hrllhhh", "N": "hpljhhh", "O": "ehhhhhe", "P": "uhhuggg",
    "Q": "ehhhlid", "R": "uhhukih", "S": "fgge11u", "T": "v444444", "U": "hhhhhhe", "V": "hhhhha4", "W": "hhhllrh", "X": "hha4ahh",
    "Y": "hha4444", "Z": "v1248gv", "0": "ehjlphe", "1": "4c4444e", "2": "eh1248v", "3": "v2421he", "4": "26aiv22", "5": "vgu11he",
    "6": "68guhhe", "7": "v124888", "8": "ehhehhe", "9": "ehhf12c", ".": "00000cc", ",": "0000448", "'": "4480000", "!": "4444404",
    "+": "044v440", ":": "0cc0cc0", "-": "000v000", "?": "eh12404", "%": "pq248jj", "/": "1224488", "#": "aavavaa", " ": "0000000",
}


def letters(colour):
    out = []
    for rows in LETTERS.values():
        cv = Canvas(8, 10)
        for j, r in enumerate(rows):
            for i in range(5):
                if int(r, 32) >> (4 - i) & 1:
                    cv.px[1 + j, 1 + i] = C[colour]
        out.append(cv)
    return out


def panel(face, shade):
    """24 x 24 panel to stretch from its middle; the border is 8 pixels."""
    cv = Canvas(24, 24)
    cv.px[:, :] = C["ink"]
    for a, b in ((0, 0), (1, 0), (0, 1)):
        for fx in (0, 1):
            for fy in (0, 1):
                cv.px[(23 - b) if fy else b, (23 - a) if fx else a] = 0
    cv.px[2:22, 2:22] = C[face]
    cv.px[18:21, 2:22] = C[shade]
    return cv


SPEAKER = ["....#...", "...##...", "..###...", "#####...", "#####...", "#####...", "..###...", "...##...", "....#..."]
WAVES = {
    "on": ["....b.", ".b...b", "..b..b", "..b..b", "..b..b", ".b...b", "....b."],
    "off": ["......", "s...s.", ".s.s..", "..s...", ".s.s..", "s...s.", "......"],
}


def sound_button(waves):
    """The volume button: the white panel with a speaker on it."""
    cv = panel("white", "shade")
    key = {"#": "ink", "b": "blue_dk", "s": "slate"}
    cv.stamp(SPEAKER, 5, 6, key)
    cv.stamp(WAVES[waves], 12, 7, key)
    return cv


CORNERS = {
    "enter": ["###...###", "#.......#", "#.......#", ".........", ".........", ".........", "#.......#", "#.......#", "###...###"],
    "leave": ["..#...#..", "..#...#..", "###...###", ".........", ".........", ".........", "###...###", "..#...#..", "..#...#.."],
}


def fullscreen_button(which):
    """The full screen button: corners pointing out to enter, and in to leave."""
    cv = panel("white", "shade")
    cv.stamp(CORNERS[which], 7, 6, {"#": "ink"})
    return cv


COG = ["....###....", ".##.###.##.", ".#########.", "..#######..", "####...####", "####...####", "####...####", "..#######..", ".#########.", ".##.###.##.", "....###...."]


def gear_button():
    """The settings button: the white panel with a gear on it."""
    cv = panel("white", "shade")
    cv.stamp(COG, 6, 5, {"#": "ink"})
    return cv


# ---------- the time on the clock face: 7 x 11, two pixels thick ----------
DIGITS = [
    ".#####. ####### ##...## ##...## ##...## ##...## ##...## ##...## ##...## ####### .#####.",
    "...##.. ..###.. .####.. ...##.. ...##.. ...##.. ...##.. ...##.. ...##.. .###### .######",
    ".#####. ####### ##...## .....## ....### ...###. ..###.. .###... ###.... ####### #######",
    ".#####. ####### ##...## .....## ..####. ..####. .....## .....## ##...## ####### .#####.",
    "....##. ...###. ..####. .##.##. ##..##. ##..##. ####### ####### ....##. ....##. ....##.",
    "####### ####### ##..... ##..... ######. ####### .....## .....## ##...## ####### .#####.",
    ".#####. ####### ##...## ##..... ######. ####### ##...## ##...## ##...## ####### .#####.",
    "####### ####### .....## ....##. ....##. ...##.. ...##.. ..##... ..##... ..##... ..##...",
    ".#####. ####### ##...## ##...## .#####. .#####. ##...## ##...## ##...## ####### .#####.",
    ".#####. ####### ##...## ##...## ####### .###### .....## .....## ##...## ####### .#####.",
]


def digits(colour):
    out = []
    for art in DIGITS:
        cv = Canvas(9, 13)
        cv.stamp(art.split(" "), 1, 1, {"#": colour})
        out.append(cv)
    return out


# For minutes and seconds, which are too wide for the clock's face in the big digits.
SMALL_DIGITS = [
    ".###. ##.## ##.## ##.## ##.## ##.## ##.## ##.## .###.",
    "..##. .###. ####. ..##. ..##. ..##. ..##. ..##. ..##.",
    ".###. ##.## ...## ...## ..##. .##.. ##... ##... #####",
    ".###. ##.## ...## ...## .###. ...## ...## ##.## .###.",
    "...## ..### .#### ##.## ##.## ##### ...## ...## ...##",
    "##### ##... ##... ####. ...## ...## ...## ##.## .###.",
    ".###. ##.## ##... ####. ##.## ##.## ##.## ##.## .###.",
    "##### ...## ...## ..##. ..##. .##.. .##.. .##.. .##..",
    ".###. ##.## ##.## ##.## .###. ##.## ##.## ##.## .###.",
    ".###. ##.## ##.## ##.## .#### ...## ...## ##.## .###.",
    "..... ..... ##... ##... ..... ##... ##... ..... .....",   # the colon, two pixels wide
]


def small_digits(colour):
    out = []
    for art in SMALL_DIGITS:
        cv = Canvas(7, 11)
        cv.stamp(art.split(" "), 1, 1, {"#": colour})
        out.append(cv)
    return out


# ---------- room, 480 x 270 ----------
W, H, SHELF = 480, 270, 165
PANES = (52, 344)


def rect(cv, x, y, w, h, c):
    cv.px[max(0, y):y + h, max(0, x):x + w] = C[c] if c else 0


def sky():
    cv = Canvas(W, H)
    rect(cv, 0, 0, W, 72, "blue_lt"), rect(cv, 0, 72, W, 24, "sky"), rect(cv, 0, 96, W, H - 96, "frost")
    for y, a, b in ((72, "sky", 0), (96, "frost", 5)):        # stepped edge between bands
        for x in range(0, W, 14):
            rect(cv, x + b, y - 1, 8, 1, a)
    return cv


def cloud(size):
    cv = Canvas(64, 32)
    x, y = cv.x - 32, cv.y - 22
    lumps = [(-14, 0, 9, 6), (-4, -5, 10, 9), (8, -2, 9, 7), (17, 1, 7, 5)] if size else [(-8, 0, 7, 4.5), (1, -3, 8, 6), (9, 0, 6, 4)]
    d = np.minimum.reduce([ellipse(x, y, *l) for l in lumps])
    d = np.maximum(d, y - 4)
    m = tidy(d < 0)
    cv.px[m] = C["white"]
    low = m & (np.minimum.reduce([ellipse(x + 2, y + 4, *l) for l in lumps]) > 0)
    cv.px[low] = C["frost"]
    return cv


def room():
    cv = Canvas(W, H)
    rect(cv, 0, 0, W, H, "blue")
    # wallpaper: quiet fish-bone sprigs on wide stripes, low contrast so the cat leads
    for x in range(0, W, 48):
        rect(cv, x, 0, 1, 186, "blue_lt"), rect(cv, x + 24, 0, 1, 186, "blue_dk")
    bone = ["b..bbb...", ".b.b.b.b.", "bbbbbbbbb", ".b.b.b.b.", "b..bbb..."]
    for r, y in enumerate(range(30, 176, 30)):
        for x in range(8 + (r % 2) * 24, W, 48):
            cv.stamp(bone, x, y, {"b": "blue_lt"})
    # wainscot
    rect(cv, 0, 186, W, 60, "blue_dk")
    rect(cv, 0, 185, W, 1, "ink"), rect(cv, 0, 186, W, 3, "sky"), rect(cv, 0, 189, W, 2, "navy")
    for x in range(13, 460, 58):
        rect(cv, x, 198, 48, 40, "navy"), rect(cv, x + 1, 199, 47, 39, "blue"), rect(cv, x + 2, 200, 45, 37, "blue_dk")
        rect(cv, x + 2, 200, 45, 1, "navy"), rect(cv, x + 2, 200, 1, 37, "navy")
    rect(cv, 0, 245, W, 1, "ink"), rect(cv, 0, 246, W, 4, "sky"), rect(cv, 0, 250, W, 1, "blue_lt"), rect(cv, 0, 251, W, 1, "ink")
    # floorboards run toward the viewer
    rect(cv, 0, 252, W, 18, "navy")
    for k in range(-14, 15):
        for y in range(252, H):
            x = 240 + k * 26 * (1 + (y - 252) * 0.045)
            if 0 <= x < W:
                cv.dot(x, y, "blue_dk")
    # windows: frame, sill, and clear panes that show the sky layer
    for x in PANES:
        rect(cv, x - 1, 51, 86, 74, "ink"), rect(cv, x, 52, 84, 72, "white"), rect(cv, x + 82, 53, 2, 71, "shade"), rect(cv, x, 121, 84, 3, "shade")
        for a, b, w, h in ((4, 4, 36, 29), (44, 4, 36, 29), (4, 37, 36, 30), (44, 37, 36, 30)):
            rect(cv, x + a, 52 + b, w, h, None)
            rect(cv, x + a, 52 + b, w, 1, "deep"), rect(cv, x + a, 52 + b, 1, h, "deep")
            for t in range(9):                        # one glass glint
                cv.dot(x + a + 6 + t, 52 + b + 12 - t, "white"), cv.dot(x + a + 7 + t, 52 + b + 12 - t, "white")
        rect(cv, x - 5, 124, 94, 6, "ink"), rect(cv, x - 4, 125, 92, 3, "white"), rect(cv, x - 4, 128, 92, 1, "shade")
        rect(cv, x - 4, 130, 92, 1, "blue_dk")
    return cv


def shelf():
    """440 x 36. The surface trophies stand on is row 0."""
    cv = Canvas(440, 36)
    for cx in (48, 220, 392):
        b = polygon(cv.x, cv.y, [(cx - 8, 10), (cx + 8, 10), (cx + 5, 20), (cx + 2, 30), (cx - 2, 30), (cx - 5, 20)], 0.5)
        cv.shape(b, [("white", "shade", "deep")], depth=6, cuts=(0.1, -0.4))
    rect(cv, 0, 0, 440, 13, "ink"), rect(cv, 1, 1, 438, 11, "white"), rect(cv, 1, 6, 438, 6, "shade"), rect(cv, 1, 10, 438, 2, "deep")
    return cv


def bunting(i, n):
    cv = Canvas(W, 32)
    t = TAU * i / n
    rope = lambda x: 5 + 8 * math.sin((x % 120) / 120 * math.pi) + 0.9 * math.sin(t + x * TAU / 240)
    ramps = [("white", "shade", "deep"), ("slate", "coal", "coal"), ("blue_lt", "blue_dk", "navy")]
    for x in range(W):
        cv.dot(x, rope(x), "ink")
    for k in range(20):
        x = k * 24 + 4
        s = 2.2 * math.sin(t + k * 0.8)
        a, b, c = (x, rope(x) + 1), (x + 16, rope(x + 16) + 1), (x + 8 + s, rope(x + 8) + 15)
        m = tidy(polygon(cv.x, cv.y, [a, b, c]) < 0)
        cv.px[grow(m) & ~m] = C["ink"]
        r = ramps[k % 3]
        cv.px[m] = C[r[0]]
        cv.px[m & (cv.x > x + 8 + s * (cv.y - a[1]) / 15)] = C[r[1]]
    return cv
