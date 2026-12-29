"""The landing page: sky, clouds that close and part, the title, the menu, and the messages on the waiting screen."""
import math
import numpy as np
import bold, cat, extras, signs, trophy
from cat import Pose
from extras import rect
from pixelkit import Canvas, C, capsule, ellipse, polygon, tidy

TAU = math.tau
SKY = (480, 270)
BANK = (120, 270)
TITLE = (336, 132)
SIGN = (304, 104)
PAGE = (348, 216)


def drop(d, dx, dy):
    """Moves a distance, without coming back in on the other side."""
    out = np.roll(np.roll(d, dy, 0), dx, 1)
    if dy > 0:
        out[:dy] = 99
    elif dy < 0:
        out[dy:] = 99
    if dx > 0:
        out[:, :dx] = 99
    elif dx < 0:
        out[:, dx:] = 99
    return out


def around(v, at, size):
    """Distance on a strip that repeats."""
    return (v - at + size / 2) % size - size / 2


# ---------- the sky ----------
def sky():
    w, h = SKY
    cv = Canvas(w, h)
    bands = [(0, "blue"), (52, "blue_lt"), (116, "sky"), (160, "frost")]
    for top, colour in bands:
        cv.px[top:] = C[colour]
    for top, colour in bands[1:]:                                        # a woven edge between two colours
        for k in range(6):
            row = top - 1 - k * 2
            cv.px[row, (np.arange(w) + k * 3) % (2 + k) == 0] = C[colour]
    rng = np.random.default_rng(4)
    for y0, colour, rim, r0, r1, step in ((178, "blue_lt", "sky", 9, 15, 24), (200, "sky", "frost", 12, 19, 30), (226, "white", "white", 15, 23, 40)):
        n = w // step
        d = y0 + 6 - cv.y
        for k in range(n):
            x, y, r = (k + .5) * w / n + rng.uniform(-4, 4), y0 + rng.uniform(4, 10), rng.uniform(r0, r1)
            d = np.minimum(d, np.hypot(around(cv.x, x, w), cv.y - y) - r)
        cv.px[tidy(d < 0)] = C[rim]
        cv.px[tidy(d < -2.5)] = C[colour]
    cv.px[-1] = C["white"]
    return cv


def puff(i, n, pop=0):
    """A loose cloud. Clicked, it bursts into small ones."""
    cv = Canvas(56, 40)
    x, y = cv.x - 28, cv.y - 21
    d = np.full(x.shape, 1e9)
    t = TAU * i / n
    for k, (a, b, r) in enumerate(((-13, 3, 7.5), (-4, -4, 9), (7, -2, 8), (14, 4, 6), (0, 5, 8))):
        out = 1 + pop * .75
        d = np.minimum(d, np.hypot(x - a * out, y - b * out * 1.3) - (r + .6 * math.sin(t + k * 1.9)) * (1 - pop) - (1.2 if pop and pop < .9 else 0))
    cv.px[tidy(d < 1.5)] = C["ink"]
    m = tidy(d < 0)
    cv.px[m] = C["white"]
    cv.px[m & (drop(d, 1, -4) > 0)] = C["sky"]
    return cv


# ---------- the banks of cloud ----------
LAYERS = {"back": ("blue_lt", "blue", "sky", 3), "mid": ("sky", "blue_lt", "frost", 8), "front": ("white", "sky", "frost", 5)}   # face, shade, soft lines, seed


def bank(layer, side):
    """side 0: the inside, repeats both ways. side 1: right edge of the left bank. side -1: left edge of the right bank."""
    face, shade, soft, seed = LAYERS[layer]
    w, h = BANK
    cv = Canvas(w, h)
    rng = np.random.default_rng(seed + 10 * (side + 1))
    if side == 0:
        cv.px[:] = C[face]
        for k in range(7):                                               # soft bellies inside the cloud
            x, y, r = (k * 47) % w + rng.uniform(-6, 6), (k + .5) * h / 7, rng.uniform(15, 24)
            u, v = around(cv.x, x, w), around(cv.y, y, h)
            ring = np.hypot(u, v) - r
            cv.px[(np.abs(ring) < 1.3) & (v > r * .25) & (np.abs(u) < r * .86)] = C[soft]
        return cv
    out = cv.x if side > 0 else w - cv.x                                 # counted from the solid side
    d = out - 52
    n = 9
    spots = []
    for k in range(n):
        spots.append((52 + rng.uniform(-6, 16), (k + .5) * h / n + rng.uniform(-4, 4), rng.uniform(18, 27)))
        spots.append((66 + rng.uniform(-4, 8), (k + 1) * h / n + rng.uniform(-6, 6), rng.uniform(10, 15)))
    for x, y, r in spots:
        d = np.minimum(d, np.hypot(out - x, around(cv.y, y, h)) - r)
    m = d < 0
    wrap = lambda m, a, b: np.roll(m, a, 0) | np.roll(m, b, 0) | m       # closes thin gaps between two puffs
    for _ in range(3):
        m = wrap(m, 1, -1)
    for _ in range(3):
        m = ~wrap(~m, 1, -1)
    cv.px[m] = C[face]
    low = m & ~np.roll(m, -5, 0)
    for _ in range(2):                                                   # no lone specks of shade
        beside = np.roll(low, 1, 1).astype(int) + np.roll(low, -1, 1) + np.roll(low, 1, 0) + np.roll(low, -1, 0)
        low &= beside > 1
    cv.px[low & (out > 40)] = C[shade]
    for x, y, r in spots[::2]:
        v = around(cv.y, y, h)
        ring = np.hypot(out - x + 14, v) - r * .8
        cv.px[(d < -9) & (np.abs(ring) < 1.2) & (v > r * .1) & (np.abs(out - x + 14) < r * .7)] = C[soft]
    return cv


# ---------- the title ----------
def letter(x, y, ch, cx, base, high, wide, thick, lean=.12):
    wide *= signs.SLIM.get(ch, 1)
    d = np.full(x.shape, 1e9)
    for stroke in signs.GLYPHS[ch]:
        pts = [(cx + (a - .5) * wide + (b - .5) * high * lean, base - b * high) for a, b in stroke]
        d = np.minimum(d, signs.chain(x, y, pts, [thick] * len(pts)))
    return d


PLAN = [("T", 37), ("R", 69), ("O", 101), ("P", 133), ("H", 165), ("Y", 196), ("C", 238), ("A", 270), ("T", 301)]


def title(shift, pose, up=0.0, glint=-99.0):
    """shift: how far each letter is above its place. up: 0 hides the cat behind the letters, 1 shows it."""
    w, h = TITLE
    cv = Canvas(w, h)
    if up > 0:
        whole = cat.draw(pose).px                                        # only the head looks over the letters
        top, left = round(66 - 62 * up), 190
        part = whole[16:90]
        rows = min(part.shape[0], 78 - top)
        spot = cv.px[top:top + rows, left:min(w, left + part.shape[1])]
        part = part[:rows, :spot.shape[1]]
        spot[part > 0] = part[part > 0]
    t = {}
    for k, (ch, cx) in enumerate(PLAN):
        if shift[k] is not None:
            high = 42 + 5 * math.cos(k * 1.9)
            d = letter(cv.x, cv.y, ch, cx, 108 - (cx - 168) * .03 - shift[k], high, 21, 5.0)
            t[k] = d
    if not t:
        return cv
    whole = np.minimum.reduce(list(t.values()))
    deep = whole
    for k in range(1, 6):
        deep = np.minimum(deep, drop(whole, -k // 2, k))
    cv.px[tidy(deep < 5.6)] = C["ink"]
    cv.px[tidy(deep < 4.2)] = C["white"]
    cv.px[tidy(deep < 1.8)] = C["ink"]
    for k, d in t.items():
        kitty = k > 5
        face, light, dark = ("blue_lt", "white", "navy") if kitty else ("gold", "gold_lt", "gold_dk")
        thick = np.minimum.reduce([drop(d, -j // 2, j) for j in range(0, 5)])
        cv.px[(thick < 0) & (whole > 0)] = C[dark]
        cv.px[d < 0] = C[face]
        cv.px[(d < 0) & (cv.y > 88 - shift[k])] = C["blue" if kitty else "gold"]
        cv.px[(d < -1.4) & (drop(d, 1, 2) > -1.4)] = C[light]
        cv.px[(d < 0) & (drop(d, 0, -3) > 0)] = C["blue_dk" if kitty else "gold_dk"]
        cv.px[(d < 0) & (np.abs(cv.x + cv.y * .5 - glint) < 3.5)] = C["white"]
    return cv


def paws(cv, up):
    """Two paws hold on to the letters."""
    if up < .9:
        return cv
    for x in (250, 291):
        d = ellipse(cv.x, cv.y, x, 66, 8.2, 6)
        cv.px[tidy(d < 1.1)] = C["ink"]
        cv.px[d < 0] = C["white"]
        cv.px[(d < 0) & (cv.y > 69)] = C["shade"]
        for a in (-2.6, 2.6):
            rect(cv, int(x + a), 67, 1, 3, "deep")
    return cv


def title_clips():
    n = len(PLAN)
    rest = [0] * n
    bounce = [70, 34, 12, -3, 3, 6, 2, 0]
    falls = []
    for i in range(24):
        shift = []
        for k in range(n):
            j = i - k * 1.3
            shift.append(None if j < 0 else bounce[min(len(bounce) - 1, int(j))])
        up = 0 if i < 19 else (i - 18) / 5
        falls.append(paws(title([None if s is not None and s > 36 else s for s in shift], Pose(eyes="open"), up), up))
    idle = []
    for i in range(48):
        t = i / 48
        eyes = {14: "half", 15: "shut", 16: "shut", 17: "half"}.get(i, "open")
        look = -2 if 22 <= i < 32 else 2 if 36 <= i < 44 else 0
        wave = [round(1.6 * max(0, math.sin(TAU * t - k * .5))) for k in range(n)]
        idle.append(paws(title(wave, Pose(eyes=eyes, look_x=look, ear_r={6: .4, 7: .2, 8: .5}.get(i, 0), breath=math.sin(TAU * t)), 1, -40 + i * 22 if i < 22 else -99), 1))
    poke = []
    for i in range(14):
        jump = [round(7 * max(0, math.sin((i - k * .45) / 5 * math.pi))) if 0 <= i - k * .45 < 5 else 0 for k in range(n)]
        up = [.8, .45, .1, 0, 0, 0, 0, .1, .5, 1, 1, 1, 1, 1][i]
        poke.append(paws(title(jump, Pose(eyes="stare" if i < 9 else "glad", mouth="o" if i < 9 else "smirk", ear_l=.3 if i < 9 else 0, ear_r=.3 if i < 9 else 0), up), up))
    return {"drop": falls, "idle": idle, "poke": poke}


# ---------- the menu ----------
MENU = {"play": (150, 36), "settings": (150, 36), "credits": (150, 36), "help": (40, 36), "github": (126, 32), "repo": (126, 32)}
LINKS = ("github", "repo")                                              # the two buttons in Credits


def pill(cv, x, y, w, h, faces, sunk):
    """A thick button. sunk: how far it is pressed in."""
    face, light, side = faces
    r = h / 2
    d = lambda yy: capsule(cv.x, cv.y, x + r, yy + r, x + w - r, yy + r, r, r)
    base, top = d(y + 5), d(y + sunk)
    both = np.minimum(base, top)
    if sunk < 5:
        both = np.minimum(both, d(y + (5 + sunk) / 2))
    cv.px[tidy(both < 1.8)] = C["ink"]
    cv.px[both < 0] = C[side]
    cv.px[(top < 1.1) & (top >= 0) & (cv.y > y + r)] = C["ink"]
    cv.px[top < 0] = C[face]
    cv.px[(top < -1.6) & (top > -4.2) & (cv.y < y + sunk + r - 2)] = C[light]


def slab(cv, w, h, faces, sunk, deep=5):
    """A thick rectangular button with stepped corners, like the panels. It fills its cell but for one clear pixel."""
    face, light, side = faces

    def block(x, y, w, h, colour, cut):
        for k in range(cut + 1):                                         # each step cuts one pixel more off the corner
            rect(cv, x + cut - k, y + k, w - 2 * (cut - k), h - 2 * k, colour)
    top, tall = 1 + sunk, h - 2 - deep
    block(1, top, w - 2, h - 2 - sunk, "ink", 2)
    block(2, top + 1, w - 4, h - 4 - sunk, side, 1)
    block(2, top + 1, w - 4, tall - 1, "ink", 1)
    block(2, top + 1, w - 4, tall - 2, face, 1)
    rect(cv, 4, top + 2, w - 8, 2, light)


GEAR = [[".....###.......", "..##.#l#.##....", ".#ll##b##bb#...", ".#lbbbbbbbb#...", "..#bbbbbbb#....", "###bb###bb###..", "#lbb#...#bbb#..", "###bb###bb###..", "..#bbbbbbb#....",
         ".#bbbbbbbbb#...", ".#bb##b##bb#...", "..##.#b#.##....", ".....###......."],
        ["....##.##......", "...#ll#lb#.....", "..##lbbbb##....", ".#lbbbbbbbb#...", "#lbbb###bbbb#..", "#bbb#...#bbb#..", ".#b#.....#b#...", "#bbb#...#bbb#..", "#bbbb###bbbb#..",
         ".#bbbbbbbbb#...", "..##bbbbb##....", "...#bb#bb#.....", "....##.##......"]]


def icon(cv, name, x, y, t, pale):
    main, line = ("white", "ink") if pale else ("blue", "ink")
    u, v = cv.x - x, cv.y - y
    if name == "play":
        k = 1.4 * max(0, math.sin(TAU * t))
        d = polygon(u - k, v, [(-4.5, -6.5), (6.5, 0), (-4.5, 6.5)], .6)
    elif name == "settings":
        cv.stamp(GEAR[int(t * 8) % 2], int(x) - 7, int(y) - 7, {"#": "ink", "b": "blue", "l": "sky"})
        return
    else:                                                                # a heart that beats
        k = 1 + .12 * math.sin(TAU * t)
        u, v = u / k, v / k + .5
        d = np.minimum.reduce([np.hypot(u - 3.1, v + 1.8) - 3.7, np.hypot(u + 3.1, v + 1.8) - 3.7, polygon(u, v, [(-6.4, .2), (6.4, .2), (0, 6.8)])])
        main = "red"
    cv.px[tidy(d < 1.2)] = C[line]
    cv.px[d < 0] = C[main]


HANDLE = ["..####. .##..##. ##....## ##.##### ##.##.## ##.##.## ##.##### ##...... .##..... ..#####. ........",                  # the at sign is 8 wide
          "##...## ##..##. ##.##.. ####... ###.... ###.... ####... ##.##.. ##..##. ##...## ##...##", "...... ...... ...... .####. .##### ....## .##### ###### ##..## ###### .##.##",
          "...... ...... ...... ##.##. ###### ###.## ##..## ##..## ##..## ##..## ##..##", "...... ...... ...... .####. ###### ##..## ###### ###### ##.... ###### .####.",
          "...... ...... ...... .####. ###### ##..## ##.... ##.... ##..## ###### .####.", "##.... ##.... ##.... ##.##. ###### ###.## ##..## ##..## ##..## ##..## ##..##"] + [".. ## ## .. ## ## ## ## ## ## ##"] * 3


O = "...... ...... ...... .####. ###### ##..## ##..## ##..## ##..## ###### .####."
T = ".##.. .##.. .##.. ##### ##### .##.. .##.. .##.. .##.. .#### ..###"
REPO = [T, "..... ..... ..... ##.## ##### ###.. ##... ##... ##... ##... ##...", O,
        "...... ...... ...... #####. ###### ##..## ##..## ##..## ##..## ###### #####. ##.... ##....", HANDLE[6],
        "...... ...... ...... ##..## ##..## ##..## ##..## ##..## ##..## ###### .##### ....## .####.",
        ".... .... .... .... .... .... #### ####", HANDLE[5], HANDLE[2], T]


def label(cv, x, y, letters):
    """@Kanechiii or trophy-cat, in small letters as heavy as the other words."""
    for art in letters:
        rows = art.split(" ")
        cv.stamp(rows, x, y, {"#": "ink"})
        x += max(len(r) for r in rows) + 1
    return x - 1


def button(name, state="idle", i=0, blank=False):
    w, h = MENU[name]
    cv = Canvas(w, h)
    over, down = state == "over", state == "down"
    blue = name in ("play", "help")
    faces = ("blue_lt" if over else "blue", "sky", "navy") if blue else ("frost" if over else "white", "white", "deep")
    if name in LINKS:                                                    # their icons stay still, so only the thick side moves
        slab(cv, w, h, ("white", "sky" if over else "white", "blue" if over else "deep"), 2 if down else 0, 3 if down else 5)
        label(cv, 44, 8 + (2 if down else 0), HANDLE if name == "github" else REPO)                           # GitHub's own icon goes at the left, 16 wide
        return cv
    sunk = 4 if down else 0 if over else 1
    slab(cv, w, h, faces, sunk, 5)
    if down:
        cv.px[h - 1:] = 0
    mid = 1 + sunk + (h - 7) / 2
    if blank:
        return cv
    if name == "help":
        lift = round(1.4 * math.sin(TAU * i / 8)) if over else 0
        d = signs.word(cv.x - w / 2, cv.y - mid - .5 + lift, "?", 15, 9, 0, 1.7, 0)
        cv.px[tidy(d < 1.4)] = C["ink"]
        cv.px[d < 0] = C["white"]
        return cv
    text = name.upper()
    x = (w - bold.width(text) - 22) // 2
    icon(cv, name, x + 7, mid, i / 8 if over else 0, blue)
    bold.words(cv, text, x + 22, round(mid - 5.5), "white" if blue else "ink")
    return cv


def menu_clips(name):
    out = {"idle": [button(name)], "over": [button(name, "over", i) for i in range(1 if name in LINKS else 8)], "down": [button(name, "down")]}
    return out | ({"wait": [button(name, blank=True)]} if name == "play" else {})


# ---------- keys of a keyboard ----------
KEYS = {"left": 15, "right": 15, "space": 33}
ARROW_LEFT = ["..#....", ".##....", "#######", "#######", ".##....", "..#...."]


def key(cv, name, x, y, down=False):
    """One key, 14 high. x, y: its upper left corner. Pressed, it sinks and turns blue."""
    w, sunk = KEYS[name], 2 if down else 0
    rect(cv, x + 1, y + sunk, w - 2, 14 - sunk, "ink"), rect(cv, x, y + 1 + sunk, w, 12 - sunk, "ink")
    rect(cv, x + 1, y + 1 + sunk, w - 2, 12 - sunk, "navy" if down else "deep")
    rect(cv, x + 1, y + 1 + sunk, w - 2, 9, "blue" if down else "white")
    line = "white" if down else "ink"
    if name == "space":
        rect(cv, x + 8, y + 6 + sunk, w - 16, 2, line), rect(cv, x + 8, y + 4 + sunk, 2, 2, line), rect(cv, x + w - 10, y + 4 + sunk, 2, 2, line)
    else:
        cv.stamp([r if name == "left" else r[::-1] for r in ARROW_LEFT], x + 4, y + 2 + sunk, {"#": line})


# ---------- messages on the waiting screen ----------
def message(name, i=0, n=24, size=1.0, spread=1.0, text=True):
    """Like the signs for a tougher cat, only wider."""
    w, h = SIGN
    cv = Canvas(w, h)
    x, y = (cv.x - w / 2) / size, (cv.y - 47) / size
    wide = 1.24
    t = TAU * i / n
    d = ellipse(x, y, 0, 0, 90 * wide, 25)
    for k, (a, b, r) in enumerate(signs.PUFFS):
        d = np.minimum(d, np.hypot(x - a * wide, y - b) - r - 2 - 1.1 * math.sin(t + k * 2.4))
    for k, (a, b, r) in enumerate(signs.BITS):
        d = np.minimum(d, np.hypot(x - a * 1.22 * spread, y - b * spread) - r - .7 * math.sin(t + k * 1.7))
    d = d * size
    cv.px[tidy(np.minimum(d, drop(d, -2, 3)) < 2.4)] = C["ink"]
    m = tidy(d < 0)
    cv.px[m] = C["white"]
    cv.px[m & (drop(d, 2, -5) > 0)] = C["sky"]
    cv.px[m & (drop(d, 1, -2) > 0)] = C["blue_lt"]
    if not text:
        return cv
    keys, touch = name.endswith("_keys"), name.endswith("_touch")
    if name.startswith("sign_fall"):
        signs.comic(cv, signs.word(x, y + 4, "SPACE!" if keys else "TAP!" if touch else "CLICK!", 24, 15.5, 9.4, 3.4, .1) * size, "blue", "navy", size)
        if keys and size == 1:                                           # left and right choose the trophy
            key(cv, "left", 30, 40, 2 <= i < 8), key(cv, "right", w - 45, 40, 14 <= i < 20)
        line, colour = "ONLY WHEN ONE FALLS", None
    elif name == "sign_time":
        signs.comic(cv, signs.word(x, y + 4, "TIME!", 24, 17, 10.4, 3.4, .1) * size, "red", "red_dk", size)
        line, colour = "PAWS OFF!", None
    else:
        signs.comic(cv, signs.word(x + 2, y + 17, "SAVE THE TROPHIES!", 14, 7.6, 6.2, 2.1, .02) * size, "blue", "navy", size)
        line, colour = "DON'T TRUST THE CAT", "PRESS SPACE TO PLAY" if keys else ("TAP" if touch else "CLICK") + (" TO START" if name.startswith("sign_start") else " TO PLAY")
    if size != 1:
        return cv
    if not colour:
        long = bold.width(line) + 18
        left = (w - long) // 2
        rect(cv, left - 1, 74, long + 2, 21, "ink"), rect(cv, left, 75, long, 19, "coal"), rect(cv, left, 75, long, 1, "slate")
        bold.words(cv, line, left + 9, 79, "white")
        return cv
    bold.words(cv, line, (w - bold.width(line)) // 2, 49, "ink")
    lift = 1 if math.sin(t) > .3 else 0
    long = bold.width(colour) + (62 if keys else 44)
    left = (w - long) // 2
    pill(cv, left, 66, long, 21, ("blue_lt" if lift else "blue", "sky", "navy"), 1 - lift)
    bold.words(cv, colour, left + (48 if keys else 28), 72 - lift, "white")
    if keys:
        key(cv, "space", left + 9, 70 - lift, not lift)
        return cv
    if touch:
        finger(cv, left + 14, 69 - lift, 0 if lift else 99, ringed=False)
        return cv
    # a mouse whose left button lights up
    u, v = cv.x - left - 16, cv.y - 77 + lift
    body = capsule(u, v, 0, -2, 0, 2, 4.4, 4.4)
    cv.px[tidy(body < 1.2)] = C["ink"]
    cv.px[body < 0] = C["white"]
    cv.px[(body < 0) & (v < -1) & (u < 0)] = C["red" if lift else "shade"]
    cv.px[(body < 0) & (np.abs(v + .5) < .6)] = C["ink"]
    cv.px[(body < 0) & (np.abs(u) < .6) & (v < 0)] = C["ink"]
    return cv


def message_clips(name):
    return {"pop": [message(name, 0, size=.3, spread=.4, text=False), message(name, 2, size=.74, spread=.7), message(name, 4, size=1.03, spread=.98), message(name, 6, size=.98)],
            "hold": [message(name, i) for i in range(24)],
            "gone": [message(name, 0, size=.86, spread=1.05), message(name, 0, size=.5, spread=1.4, text=False), message(name, 0, size=.2, spread=2, text=False)]}


# ---------- pages ----------
def cloud_page(heading, size=1.0):
    w, h = PAGE
    cv = Canvas(w, h)
    x, y = (cv.x - w / 2) / size, (cv.y - h / 2 - 4) / size
    a, b = 150, 82
    q = np.hypot(np.maximum(np.abs(x) - a + 12, 0), np.maximum(np.abs(y) - b + 12, 0)) - 12
    d = q
    rng = np.random.default_rng(6)
    for k in range(11):
        u = -a + 6 + k * (2 * a - 12) / 10
        for s in (-1, 1):
            d = np.minimum(d, np.hypot(x - u - rng.uniform(-3, 3), y - s * (b - 4)) - rng.uniform(14, 19))
    for k in range(5):
        v = -b + 22 + k * (2 * b - 44) / 4
        for s in (-1, 1):
            d = np.minimum(d, np.hypot(x - s * (a - 3), y - v - rng.uniform(-3, 3)) - rng.uniform(14, 18))
    d = d * size
    cv.px[tidy(np.minimum(d, drop(d, -1, 2)) < 2.2)] = C["ink"]
    m = tidy(d < 0)
    cv.px[m] = C["white"]
    cv.px[m & (drop(d, 2, -6) > 0)] = C["sky"]
    if size == 1:
        signs.comic(cv, signs.word(cv.x - w / 2, cv.y - 29, heading, 20, 13, 8.4, 2.9, .05), "blue", "navy")
    return cv


def ripple(cv, x, y, since):
    """The ring that runs outwards from a click. since: frames after the click."""
    r = np.hypot(cv.x - x, cv.y - y)
    size, fat = 7 + since * 2.4, 1.7 - since * .16
    cv.px[np.abs(r - size) < fat + 1] = C["ink"]
    cv.px[np.abs(r - size) < fat] = C["gold" if since < 5 else "gold_lt"]


def arrow(cv, x, y, since=99, ringed=True):
    """The mouse pointer, the same one everywhere. since: frames after a click."""
    if since < 7 and ringed:
        ripple(cv, x, y, since)
    push = 1 if since < 3 else 0
    d = polygon(cv.x - x - push, cv.y - y - push, [(0, 0), (0, 13), (3.4, 10), (6, 15.5), (8.4, 14.2), (6, 9), (10, 8.8)])
    cv.px[tidy(d < 1.3)] = C["ink"]
    cv.px[d < 0] = C["white"]


# On a phone the player's own finger is the pointer, so a hand shows what to do. The tip of its finger is at FINGER_TIP.
FINGER_TIP = (5, 1)
FINGER = ["....##.........", "...#oo#........", "...#oo#........", "...#oo#........", "...#oo###......", "...#oo#oo###...", "...#oo#oo#oo##.", "##.#oo#oo#oo#o#",
          "#oo#oooooooo#o#", "#ooooooooooooo#", ".#oooooooooooo#", "..#ooooooooooo#", "..#sooooooooss#", "...#sssssssss#.", "...###########.", "...#lbbbbbbbb#.", "...###########."]


def finger(cv, x, y, since=99, ringed=True):
    """A hand that taps. x, y: the tip of its finger. since: frames after a tap."""
    if since < 7 and ringed:
        ripple(cv, x, y, since)
    push = 1 if since < 3 else 0
    cv.stamp(FINGER, x - FINGER_TIP[0] + push, y - FINGER_TIP[1] + push, {"#": "ink", "o": "white", "s": "shade", "b": "blue", "l": "sky"})


# The game's own cursor: the same arrow, with its tip at TIP. The ring is a picture of its own, so it can stay behind when the mouse moves on.
TIP = 3


def cursor(down):
    cv = Canvas(20, 22)
    arrow(cv, TIP, TIP, 0 if down else 99, ringed=False)
    return cv


def tap(down):
    """The hand as a picture of its own, for the demo on a phone. Its tip is at TIP, like the cursor's."""
    cv = Canvas(24, 26)
    finger(cv, TIP + 5, TIP, 0 if down else 99, ringed=False)
    return cv


def click_ring():
    out = []
    for i in range(7):
        cv = Canvas(48, 48)
        ripple(cv, 24, 24, i)
        out.append(cv)
    return out


# ---------- the two pictures of the controls ----------
CARD = (120, 96)
CARD_SHELF, CARD_STAR, CARD_CUP, CARD_LAST = 54, 34, 86, 64
HIT_STAR, HIT_CUP = 12, 42                                              # when each trophy is saved
TO_CUP, TO_STAR = 26, 56                                                # when the arrow keys move on


def big_key(cv, name, x, y, down):
    """Like key(), only larger, because here the keys are the subject."""
    w, h, sunk = 46 if name == "space" else 22, 22, 3 if down else 0
    rect(cv, x + 1, y + sunk, w - 2, h - sunk, "ink"), rect(cv, x, y + 1 + sunk, w, h - 2 - sunk, "ink")
    rect(cv, x + 1, y + 1 + sunk, w - 2, h - 2 - sunk, "navy" if down else "deep")
    rect(cv, x + 1, y + 1 + sunk, w - 2, 16, "blue" if down else "white")
    rect(cv, x + 2, y + 1 + sunk, w - 4, 1, "blue_lt" if down else "frost")
    line, top = "white" if down else "ink", y + sunk
    if name == "space":
        rect(cv, x + 12, top + 11, w - 24, 2, line), rect(cv, x + 12, top + 7, 2, 4, line), rect(cv, x + w - 14, top + 7, 2, 4, line)
        return
    for k in range(6):                                                   # a solid arrow: a head and a short tail
        u = x + 5 + k if name == "left" else x + w - 6 - k
        rect(cv, u, top + 8 - k, 1, 2 * k + 2, line)
    rect(cv, x + 11 if name == "left" else x + 5, top + 7, 6, 4, line)


def hand_mouse(cv, x, y, down):
    """A computer mouse seen from above. x, y: its middle at the top."""
    body = polygon(cv.x - x, cv.y - y, [(-5, 7), (5, 7), (5, 18), (-5, 18)], 6)
    m = tidy(body < 0)
    cv.px[tidy(body < 1.3)] = C["ink"]
    cv.px[m] = C["white"]
    cv.px[m & (body > -2) & (cv.x > x + 1) & (cv.y > y + 12)] = C["shade"]
    if down:
        cv.px[m & (cv.x < x) & (cv.y < y + 11)] = C["blue"]
    cv.px[m & (np.abs(cv.y - y - 11.5) < .6)] = C["ink"]
    rect(cv, x, y + 1, 1, 10, "ink"), rect(cv, x - 1, y + 4, 3, 5, "ink"), rect(cv, x, y + 5, 1, 3, "blue_lt")


def controls_card(keys):
    """One loop: two trophies are saved, one after the other, with the mouse or with the arrow keys."""
    w, h = CARD
    room = extras.room().px
    path = [(0, CARD_STAR + 4, 34), (HIT_STAR + 8, CARD_STAR + 4, 34), (HIT_CUP - 8, CARD_CUP + 2, 32), (HIT_CUP + 8, CARD_CUP + 2, 32), (CARD_LAST, CARD_STAR + 4, 34)]
    out = []
    for i in range(CARD_LAST):
        cv = Canvas(w, h)
        cv.px[:] = C["blue"]
        put(cv, room[40:40 + CARD_SHELF, 150:150 + w], 0, 0)
        rect(cv, 0, CARD_SHELF + 8, w, h, "blue_dk")
        rect(cv, 0, CARD_SHELF, w, 9, "ink"), rect(cv, 0, CARD_SHELF + 1, w, 7, "white"), rect(cv, 0, CARD_SHELF + 5, w, 3, "shade")
        for kind, x, hit in (("star", CARD_STAR, HIT_STAR), ("cup", CARD_CUP, HIT_CUP)):
            t = i - hit
            up = [0, 3, 6, 7, 7, 6, 3, 0][t] if 0 <= t < 8 else 0
            art = trophy.draw(kind=kind, squash=.1 if t == 8 else 0)
            for k, (a, b) in enumerate(((10, 18), (54, 14), (52, 42))):
                r = {0: 1, 1: 3, 2: 5, 3: 3, 4: 1}.get(t - 2 - k)
                if r:
                    trophy.star(art, a, b, r)
            put(cv, art.px, x - 32, CARD_SHELF - trophy.FOOT - 32 - up)
        if keys:
            x = CARD_CUP if TO_CUP <= i < TO_STAR else CARD_STAR
            ring(cv, x - 22, 6, x + 21, CARD_SHELF + 2)
            big_key(cv, "left", 9, 68, TO_STAR <= i < TO_STAR + 5), big_key(cv, "right", 34, 68, TO_CUP <= i < TO_CUP + 5)
            big_key(cv, "space", 64, 68, any(0 <= i - k < 5 for k in (HIT_STAR, HIT_CUP)))
        else:
            x, y = glide(path, i)
            since = min((i - k for k in (HIT_STAR, HIT_CUP) if i >= k), default=99)
            hand_mouse(cv, 60 + round((x - 60) * .5), 68, since < 5)
            arrow(cv, x, y, since)
        rect(cv, 0, 0, w, 1, "ink"), rect(cv, 0, h - 1, w, 1, "ink"), rect(cv, 0, 0, 1, h, "ink"), rect(cv, w - 1, 0, 1, h, "ink")
        out.append(cv)
    return out


# ---------- the moving part of the help page ----------
SHOW = (256, 140)
CAT_X, CUP_X, SHOW_SHELF = 98, 156, 105
LEAVE, CLICK, HOME = 34, 45, 54                                         # the cup leaves the shelf, the click, and it is back
BLUFF, STOP = 62, 84                                                    # the second reach, and where the paw gives up
LAST = 112
CAPTIONS = [(0, "WATCH THE PAW"), (LEAVE, "IT FALLS? CLICK!"), (CLICK + 3, "SAVED!"), (BLUFF, "ONLY A BLUFF?"), (STOP, "DON'T CLICK!")]


KEY_CAPTIONS = [(0, "ARROWS TO CHOOSE"), (LEAVE - 3, "IT FALLS? SPACE!"), (CLICK + 3, "SAVED!"), (BLUFF, "ONLY A BLUFF?"), (STOP, "DON'T PRESS!"), (LAST - 5, "ARROWS TO CHOOSE")]
TOUCH_CAPTIONS = [(f, text.replace("CLICK", "TAP")) for f, text in CAPTIONS]
RIGHT, LEFT = 12, LAST - 5                                              # when the arrow keys are pressed


def ring(cv, x0, y0, x1, y1):
    """The same corners the game draws round the trophy that the arrow keys chose."""
    for x, sx in ((x0, 1), (x1, -1)):
        for y, sy in ((y0, 1), (y1, -1)):
            for grow, colour in ((1, "ink"), (0, "white")):
                for a, b in ((7, 2), (2, 7)):
                    u, v = sorted((x - sx * grow, x + sx * (a - 1 + grow))), sorted((y - sy * grow, y + sy * (b - 1 + grow)))
                    rect(cv, u[0], v[0], u[1] - u[0] + 1, v[1] - v[0] + 1, colour)


def put(cv, art, x, y):
    """Lays one drawing on another, cut off at the edges."""
    h, w = cv.px.shape
    x0, y0, x1, y1 = max(0, x), max(0, y), min(w, x + art.shape[1]), min(h, y + art.shape[0])
    if x0 < x1 and y0 < y1:
        part, spot = art[y0 - y:y1 - y, x0 - x:x1 - x], cv.px[y0:y1, x0:x1]
        spot[part > 0] = part[part > 0]


def glide(keys, i):
    """A place at frame i, with a soft start and stop between the keys (frame, x, y)."""
    a = [k for k in keys if k[0] <= i][-1]
    b = next((k for k in keys if k[0] > i), a)
    q = (i - a[0]) / max(1, b[0] - a[0])
    q = q * q * (3 - 2 * q)
    return round(a[1] + (b[1] - a[1]) * q), round(a[2] + (b[2] - a[2]) * q)


def help_show(poses, keys=False, touch=False):
    """One loop: the cat pushes a cup and a click saves it, then it only pretends. poses: the clips of the game's own cat. keys: played with the arrow keys and Space. touch: with a finger."""
    reach, hold, push, fake = poses
    rest = [Pose(tail=TAU * k / 12) for k in range(12)]
    acts = rest[-8:] + reach + hold[:12] + push + rest[:BLUFF - 56] + reach + hold[:STOP - BLUFF - 10] + fake + rest
    room, shelf = extras.room().px, extras.shelf().px[:13]
    left, top = 240 - 128, extras.SHELF - SHOW_SHELF
    back = Canvas(*SHOW)
    back.px[:] = C["blue"]
    for art, at in ((room, (-left, -top)), (shelf, (20 - left, SHOW_SHELF))):
        put(back, art, *at)
    cup_y = SHOW_SHELF - trophy.FOOT
    fall = lambda t: (CUP_X + 1.3 * t, cup_y + .22 * t * t, .1 + .17 * t)
    pointer = [(0, 232, 122), (20, 232, 122), (CLICK - 3, 172, 110), (CLICK + 6, 172, 110), (BLUFF + 2, 212, 114), (BLUFF + 13, 180, 88), (STOP + 12, 180, 88), (LAST, 232, 122)]
    out = []
    for i in range(LAST):
        cv = Canvas(*SHOW)
        cv.px[:] = back.px
        put(cv, trophy.draw(kind="star").px, 20 - 32, cup_y - 32)
        put(cv, cat.draw(acts[i]).px, CAT_X - cat.CX, SHOW_SHELF - cat.BASE)
        words = [text for f, text in (KEY_CAPTIONS if keys else TOUCH_CAPTIONS if touch else CAPTIONS) if f <= i][-1]
        rect(cv, 6, 120, bold.width(words) + 14, 17, "ink"), rect(cv, 7, 121, bold.width(words) + 12, 15, "coal")
        bold.words(cv, words, 13, 123, "white")
        t = i - LEAVE
        if t < 0 or i > HOME + 8:                                        # it stands, and rocks a little under the paw
            held = 0 <= i - 18 < 12 or 0 <= i - BLUFF - 10 < STOP - BLUFF - 10
            rock = .1 * math.sin(TAU * i / 8) if held else .1 * (t + 4) / 4 if -4 < t < 0 else 0
            cup, x, y = trophy.draw(rock, foot=1 if rock > 0 else -1) if rock else trophy.draw(), CUP_X, cup_y
        elif i <= CLICK + 2:                                             # it falls, and hangs a moment when the click lands
            x, y, turn = fall(min(t, CLICK - LEAVE))
            cup = trophy.draw(turn, flash=CLICK <= i < CLICK + 2)
        elif i < HOME:
            q = (i - CLICK - 2) / (HOME - CLICK - 2)
            x, y, turn = fall(CLICK - LEAVE)
            x, y, turn = x + (CUP_X - x) * q, y + (cup_y - y) * q - 26 * math.sin(math.pi * q), turn * (1 - q)
            cup = trophy.draw(turn)
        else:
            sq = [.12, .05, -.03, 0][min(3, (i - HOME) // 2)]
            cup, x, y = trophy.draw(squash=sq), CUP_X, cup_y
            for k, (a, b) in enumerate(((8, 18), (55, 12), (56, 41), (9, 44))):
                r = {0: 1, 1: 3, 2: 5, 3: 3, 4: 1}.get(i - HOME - k)
                if r:
                    trophy.star(cup, a, b, r)
        put(cv, cup.px, round(x) - 32, round(y) - 32)
        if CLICK + 3 <= i < BLUFF - 1:
            points = Canvas(*SHOW)
            bold.words(points, "+100", 194, 86 - min(14, (i - CLICK - 3) * 2), "white")
            points.px[points.px == C["white"]] = C["gold_lt"]            # points are always gold
            points.px[points.px == C["sky"]] = C["gold"]
            put(cv, points.px, 0, 0)
        if keys:
            chosen = RIGHT <= i < LEFT                                   # the cup, and the corners follow it when it falls
            u, v, half = (round(x), round(y) - cup_y, 24) if chosen else (20, 0, 19)
            ring(cv, u - half, 58 + v, u + half - 1, SHOW_SHELF + 3 + v)
            key(cv, "left", 184, 121, LEFT <= i < LEFT + 4), key(cv, "right", 200, 121, RIGHT <= i < RIGHT + 5), key(cv, "space", 216, 121, CLICK <= i < CLICK + 5)
        else:
            (finger if touch else arrow)(cv, *glide(pointer, i), i - CLICK if i >= CLICK else 99)
        rect(cv, 0, 0, SHOW[0], 1, "ink"), rect(cv, 0, SHOW[1] - 1, SHOW[0], 1, "ink"), rect(cv, 0, 0, 1, SHOW[1], "ink"), rect(cv, SHOW[0] - 1, 0, 1, SHOW[1], "ink")
        out.append(cv)
    return out


def page_clips(name):
    last = cloud_page("HELP" if name == "page_help" else "CREDITS")
    return {"open": [cloud_page("", q) for q in (.3, .75, 1.02)], "still": [last], "close": [cloud_page("", q) for q in (.8, .35)]}


def sheets():
    """Name, width, height, columns, clips and the clips that loop."""
    yield "title", *TITLE, 6, title_clips(), ["idle"]
    yield "puff", 56, 40, 8, {"float": [puff(i, 24) for i in range(24)], "pop": [puff(0, 24, q) for q in (.25, .5, .7, .85)]}, ["float"]
    for name, size in MENU.items():
        yield f"menu_{name}", *size, 5, menu_clips(name), [] if name in LINKS else ["over"]
    for name in ("page_credits", "page_help"):
        yield name, *PAGE, 3, page_clips(name), []
    for name in ("sign_start", "sign_demo", "sign_fall", "sign_start_keys", "sign_fall_keys", "sign_start_touch", "sign_demo_touch", "sign_fall_touch", "sign_time"):
        yield name, *SIGN, 6, message_clips(name), ["hold"]


PICTURES = ["landing_sky"] + [f"cover_{layer}{tag}" for layer in LAYERS for tag in ("", "_left", "_right")]


def pictures():
    yield "landing_sky", sky()
    for layer in LAYERS:
        for tag, side in (("", 0), ("_left", 1), ("_right", -1)):
            yield f"cover_{layer}{tag}", bank(layer, side)
