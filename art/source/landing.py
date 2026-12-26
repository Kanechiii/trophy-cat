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
MENU = {"play": (156, 40), "settings": (136, 32), "credits": (136, 32), "help": (38, 38)}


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


def button(name, state="idle", i=0, blank=False):
    w, h = MENU[name]
    cv = Canvas(w, h)
    over, down = state == "over", state == "down"
    blue = name in ("play", "help")
    faces = ("blue_lt" if over else "blue", "sky", "navy") if blue else ("frost" if over else "white", "white", "deep")
    sunk = 4 if down else 0 if over else 1
    pill(cv, 3, 3, w - 6, h - 12, faces, sunk)
    mid = 3 + sunk + (h - 12) / 2
    if blank:
        return cv
    if name == "help":
        lift = round(1.4 * math.sin(TAU * i / 8)) if over else 0
        d = signs.word(cv.x - w / 2, cv.y - mid - .5 + lift, "?", 15, 9, 0, 1.7, 0)
        cv.px[tidy(d < 1.4)] = C["ink"]
        cv.px[d < 0] = C["white"]
        return cv
    text = name.upper()
    size = bold.width(text) + 22
    x = (w - size) // 2
    icon(cv, name, x + 7, mid, i / 8 if over else 0, blue)
    bold.words(cv, text, x + 22, round(mid - 5.5), "white" if blue else "ink")
    return cv


def menu_clips(name):
    out = {"idle": [button(name)], "over": [button(name, "over", i) for i in range(8)], "down": [button(name, "down")]}
    return out | ({"wait": [button(name, blank=True)]} if name == "play" else {})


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
    if name == "sign_fall":
        signs.comic(cv, signs.word(x, y + 4, "CLICK!", 24, 15.5, 9.4, 3.4, .1) * size, "blue", "navy", size)
        line, colour = "ONLY WHEN ONE FALLS", None
    else:
        signs.comic(cv, signs.word(x + 2, y + 17, "SAVE THE TROPHIES!", 14, 7.6, 6.2, 2.1, .02) * size, "blue", "navy", size)
        line, colour = "DON'T TRUST THE CAT", "CLICK TO START" if name == "sign_start" else "CLICK TO PLAY"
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
    long = bold.width(colour) + 44
    left = (w - long) // 2
    pill(cv, left, 66, long, 21, ("blue_lt" if lift else "blue", "sky", "navy"), 1 - lift)
    bold.words(cv, colour, left + 28, 72 - lift, "white")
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


def arrow(cv, x, y, down):
    """The mouse pointer, with rings when it clicks."""
    d = polygon(cv.x - x, cv.y - y, [(0, 0), (0, 13), (3.4, 10), (6, 15.5), (8.4, 14.2), (6, 9), (10, 8.8)])
    if down:
        ring = np.hypot(cv.x - x, cv.y - y)
        cv.px[np.abs(ring - 11) < 1.9] = C["ink"]
        cv.px[np.abs(ring - 11) < .9] = C["gold"]
    cv.px[tidy(d < 1.3)] = C["ink"]
    cv.px[d < 0] = C["white"]


def step(k):
    """Three pictures: the cat pushes, a click saves, a bluff needs no click."""
    w, h = 96, 90
    cv = Canvas(w, h)
    rect(cv, 0, 0, w, h, "ink"), rect(cv, 1, 1, w - 2, h - 2, "blue"), rect(cv, 1, 60, w - 2, h - 61, "blue_dk")

    def put(art, x, y):
        for j in range(max(1, y), min(h - 1, y + art.shape[0])):
            for i in range(max(1, x), min(w - 1, x + art.shape[1])):
                if art[j - y, i - x]:
                    cv.px[j, i] = art[j - y, i - x]
    shelf = 78 if k != 1 else 20
    rect(cv, 1, shelf, w - 2, 7, "white"), rect(cv, 1, shelf - 1, w - 2, 1, "ink"), rect(cv, 1, shelf + 5, w - 2, 2, "shade"), rect(cv, 1, shelf + 7, w - 2, 1, "ink")
    if k == 1:
        for a in (22, 32, 42):
            rect(cv, a, 32, 1, 10, "sky"), rect(cv, a + 34, 30, 1, 8, "sky")
        put(trophy.draw(.9, kind="star").px, 14, 28)
        arrow(cv, 56, 62, True)
    else:
        pose = Pose(side=1, eyes="stare", mouth="flat", look_x=2, reach=1.3, lean=6, head_x=2, squash=-.02, tail_side=1) if k == 0 else Pose(side=1, eyes="smug", mouth="smirk", tilt=.08, tail_side=1)
        put(cat.draw(pose).px, -54, 78 - cat.BASE)
        tilt = .3 if k == 0 else 0
        put(trophy.draw(tilt, foot=1 if k == 0 else None, kind="cup").px, 40, 78 - 54)
        if k == 2:
            arrow(cv, 78, 60, False)
    return cv


HELP = [("THE CAT", "PUSHES ONE"), ("IT FALLS?", "CLICK IT!"), ("A BLUFF?", "DON'T CLICK")]


def help_page():
    cv = cloud_page("HELP")
    for k, lines in enumerate(HELP):
        x = 21 + k * 105
        art = step(k).px
        cv.px[52:52 + art.shape[0], x:x + art.shape[1]] = art
        for j, line in enumerate(lines):
            bold.words(cv, line, x + (97 - bold.width(line)) // 2, 148 + j * 15, "ink")
    return cv


def page_clips(name):
    last = help_page() if name == "page_help" else cloud_page("CREDITS")
    return {"open": [cloud_page("", q) for q in (.3, .75, 1.02)], "still": [last], "close": [cloud_page("", q) for q in (.8, .35)]}


def sheets():
    """Name, width, height, columns, clips and the clips that loop."""
    yield "title", *TITLE, 6, title_clips(), ["idle"]
    yield "puff", 56, 40, 8, {"float": [puff(i, 24) for i in range(24)], "pop": [puff(0, 24, q) for q in (.25, .5, .7, .85)]}, ["float"]
    for name, size in MENU.items():
        yield f"menu_{name}", *size, 5, menu_clips(name), ["over"]
    for name in ("page_credits", "page_help"):
        yield name, *PAGE, 3, page_clips(name), []
    for name in ("sign_start", "sign_demo", "sign_fall"):
        yield name, *SIGN, 6, message_clips(name), ["hold"]


PICTURES = ["landing_sky"] + [f"cover_{layer}{tag}" for layer in LAYERS for tag in ("", "_left", "_right")]


def pictures():
    yield "landing_sky", sky()
    for layer in LAYERS:
        for tag, side in (("", 0), ("_left", 1), ("_right", -1)):
            yield f"cover_{layer}{tag}", bank(layer, side)
