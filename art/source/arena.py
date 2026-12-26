"""The people of the arena: a crowd in which everybody is somebody, and two made-up teams of five.

Nobody here is a real person or team. Looks are put together from lists: skin, hair, clothes, and things to hold.
Everything is drawn a little darker than the shelf, so the trophies stay the brightest things on screen.
"""
import math
import numpy as np
from extras import W, rect
from pixelkit import Canvas, C, capsule, chain, ellipse, polygon, tidy

TAU = math.tau
SKIN = [("tape", "tape_dk"), ("tape_dk", "brown"), ("brown", "brown_dk"), ("brown_dk", "coal"), ("tape", "tape_dk")]
HAIR = [("coal", "slate"), ("ink", "coal"), ("brown_dk", "brown"), ("red_dk", "rose"), ("slate", "deep"), ("deep", "shade"), ("navy", "blue_dk"), ("coal", "blue_dk")]
CLOTH = [("blue_dk", "navy", "sky"), ("rose", "red_dk", "pink"), ("slate", "coal", "deep"), ("deep", "slate", "white"), ("navy", "coal", "blue_lt"), ("red_dk", "coal", "rose")]
CLIPS = {"calm": 12, "cheer": 12, "gasp": 8, "tense": 12, "finale": 12}


class Brush:
    """Paints near one spot only, so a full hall is quick to draw."""

    def __init__(self, cv, x, y, reach):
        self.cv, self.cx, self.cy = cv, x, y
        h, w = cv.px.shape
        self.rows = slice(max(0, int(y - reach)), min(h, int(y + reach)))
        lo, hi = int(x - reach), int(x + reach)
        self.cols = np.arange(lo, hi) % w
        self.u = np.arange(lo, hi)[None, :] + .5 - x
        self.v = np.arange(self.rows.start, self.rows.stop)[:, None] + .5 - y
        self.u, self.v = np.broadcast_arrays(self.u, self.v)

    def __call__(self, m, colour):
        part = self.cv.px[self.rows]
        yy, xx = np.nonzero(m)
        part[yy, self.cols[xx]] = C[colour]

    def dot(self, u, v, colour):
        self((np.abs(self.u - math.floor(u) - .5 + self.cx % 1 * 0) < .5) & (np.abs(self.v - math.floor(v) - .5) < .5), colour)

    def line(self, pts, radii, colour):
        self(chain(self.u, self.v, pts, radii) < 0, colour)


def face(b, r, skin, mood, blink, look, big):
    """Eyes and mouth in a few pixels. mood: calm, glad, shock, tense."""
    light, dark = skin
    e = .42 * r
    for a in (-1, 1):
        x = a * e + look
        if blink or mood == "glad" and big:
            b((np.abs(b.u - x) < 1.1) & (np.abs(b.v - .3) < .55), "ink")
        else:
            b((np.abs(b.u - x) < .62) & (np.abs(b.v - .4) < (1.2 if mood == "shock" else .95)), "ink")
        if big and mood in ("tense", "shock"):
            lift = -2.1 if mood == "shock" else -1.4 
            b((np.abs(b.u - x) < 1.2) & (np.abs(b.v - lift - (0 if mood == "shock" else a * (b.u - x) * -.5)) < .5), "coal")
    y = .56 * r
    if mood == "shock":
        b(np.hypot(b.u - look, b.v - y - .4) < 1.25, "ink")
    elif mood == "glad":
        b((np.abs(b.u - look) < 1.7) & (b.v > y - .7) & (b.v < y + 1.3 - np.abs(b.u - look) * .5), "red_dk")
    elif mood == "tense":
        b((np.abs(b.u - look) < 1.5) & (np.abs(b.v - y - .3) < .5), "ink")
    else:
        b((np.abs(b.u - look) < 1.1) & (np.abs(b.v - y - .2) < .5), dark)


def hair(b, r, style, tone, cap):
    main, light = tone
    u, v = b.u, b.v
    top = np.hypot(u, v) < r + .8
    if style == 0:                                                      # short, parted
        b(top & (v < -.35 * r + u * .25), main), b(top & (v < -.7 * r) & (u < 0), light)
    elif style == 1:                                                    # long, down to the shoulders
        b((np.abs(u) < r + 1.4) & (np.abs(u) > r * .62) & (v > -r * .5) & (v < r * 1.5), main), b(top & (v < -.3 * r + np.abs(u) * .2), main), b(top & (v < -.72 * r) & (u < 1), light)
    elif style == 2:                                                    # a bun
        b(np.hypot(u, v + r * 1.28) < r * .5, main), b(top & (v < -.42 * r), main), b(np.hypot(u + 1, v + r * 1.4) < 1, light)
    elif style == 3:                                                    # curls
        for k in range(7):
            a = -math.pi * (k / 6)
            b(np.hypot(u - r * .95 * math.cos(a), v + r * .22 - r * .9 * math.sin(a)) < r * .42, main if k % 3 else light)
        b(top & (v < -.45 * r), main)
    elif style == 4:                                                    # spikes
        b(top & (v < -.35 * r), main)
        for a in (-.8, -.3, .3, .8):
            b(polygon(u, v, [((a - .28) * r, -.7 * r), (a * r * 1.25, -1.6 * r), ((a + .28) * r, -.7 * r)]) < 0, main if a > -.5 else light)
    elif style == 5:                                                    # a cap
        b(top & (v < -.3 * r), cap[0]), b((np.abs(u - r * .3) < r * 1.05) & (np.abs(v + .3 * r) < .7), cap[1]), b(np.hypot(u, v + r * .72) < 1, cap[2])
    elif style == 6:                                                    # two tails
        for a in (-1, 1):
            b(ellipse(u, v, a * r * 1.25, r * .3, r * .38, r * .8) < 0, main)
        b(top & (v < -.35 * r + np.abs(u) * .15), main), b(top & (v < -.75 * r), light)
    else:                                                               # a hat with cat ears, for fans of the cat
        b(top & (v < -.25 * r), "white")
        b(top & (v < -.25 * r) & (u > .1 * r), "slate")
        for a in (-1, 1):
            b(polygon(u, v, [(a * r * .25, -.8 * r), (a * r * .85, -1.7 * r), (a * r * 1.05, -.5 * r)]) < 0, "white" if a < 0 else "slate")


def paw_sign(b, x, y, s, tone):
    b((np.abs(b.u - x) < 5.6 * s + 1) & (np.abs(b.v - y) < 4.6 * s + 1), "ink"), b((np.abs(b.u - x) < 5.6 * s) & (np.abs(b.v - y) < 4.6 * s), tone)
    b(ellipse(b.u, b.v, x, y + 1.3, 2.1, 1.5) < 0, "ink")
    for a, c in ((-2.4, -.4), (-.9, -1.9), (.9, -1.9), (2.4, -.4)):
        b(np.hypot(b.u - x - a, b.v - y - c) < .75, "ink")


ROWS = [(9, 5.0, 15.0), (25, 5.6, 17.8), (43, 6.4, 20.0), (62, 7.2, 21.8)]                    # head height, head size, distance between seats
DIM = {0: {"brown": "slate", "brown_dk": "coal", "tape": "slate", "tape_dk": "slate", "rose": "coal", "red_dk": "coal", "deep": "slate", "shade": "slate", "white": "slate", "sky": "navy", "blue_dk": "coal", "navy": "coal", "pink": "slate", "blue_lt": "navy", "slate": "coal"},
       1: {"brown": "slate", "brown_dk": "coal", "tape": "deep", "tape_dk": "slate", "rose": "red_dk", "deep": "slate", "shade": "slate", "white": "deep", "sky": "blue_dk", "blue_dk": "navy", "pink": "rose", "blue_lt": "blue_dk", "slate": "coal"},
       2: {"white": "shade", "sky": "blue_lt", "tape": "tape_dk", "tape_dk": "brown", "brown": "brown_dk", "shade": "deep"}, 3: {}}


def fan(cv, k, row, x, y, r, clip, i, n):
    rng = np.random.default_rng(100 * row + k)
    skin, tone, cloth = SKIN[rng.integers(len(SKIN))], HAIR[rng.integers(len(HAIR))], CLOTH[(k * 5 + row * 2 + rng.integers(3)) % len(CLOTH)]
    style, held, own = (k * 3 + row * 5) % 8, (k * 7 + row * 3) % 9, rng.uniform(0, 1)
    t = TAU * (i / n + own)
    wave = math.sin(t)
    mood, jump, lean, look = "calm", 0, .7 * wave, round(1.1 * math.sin(TAU * own * 3))
    arms = "down"
    if clip == "cheer":
        mood, jump, arms = "glad", 4.2 * abs(math.sin(t)), ("up", "up", "clap", "hold")[k % 4]
    elif clip == "gasp":
        q = min(1, i / 2)
        mood, jump, lean, arms, look = "shock", 1.6 * math.sin(math.pi * min(1, i / 4)), 0, ("face", "point", "face", "down")[k % 4] if q > .4 else "down", 0
    elif clip == "tense":
        mood, lean, arms = "tense", .5 * math.sin(2 * t), ("face", "down", "clap", "hold")[(k + row) % 4]
        jump = .5 * abs(math.sin(2 * t))
    elif clip == "finale":
        mood, jump, lean = ("glad", "shock", "tense")[(k + row) % 3], 2.4 * abs(math.sin(t)), 1.6 * math.sin(t)
        arms = ("up", "face", "hold", "up", "point")[(k * 2 + row) % 5]
    b = Brush(cv, x + lean, y - jump, 27)
    u, v = b.u, b.v
    shoulder = r * 1.55
    # back of the seat, then the body
    b(np.maximum(np.abs(u + lean) - r * 1.25, np.abs(v - jump - r * 2.3) - r * 1.25) < 0, "coal")
    torso = np.maximum(ellipse(u, v, 0, r * 2.75, r * 1.5, r * 1.75), v - r * 4)
    b(torso < 1, "ink"), b(torso < 0, cloth[0]), b((torso < 0) & (u > r * .6), cloth[1])
    b((torso < 0) & (np.abs(u) < .6 * r) & (v < r * 1.2 + (.6 * r - np.abs(u))), skin[1])
    if (k + row) % 3 == 0:                                              # stripes, or a paw on the chest
        b((torso < 0) & (np.floor(v - r * 1.7) % 4 == 0) & (v > r * 1.7), cloth[2])
    elif (k + row) % 3 == 1:
        b((torso < 0) & (np.hypot(u, v - r * 2.4) < 1.6), cloth[2])

    def arm(a, elbow, hand, skin_hand=True):
        for colour, more in (("ink", .9), (cloth[0] if a < 0 else cloth[1], 0)):
            b.line([(a * shoulder * .82, r * 1.7), elbow, hand], [r * .36 + more, r * .32 + more, r * .28 + more], colour)
        b(np.hypot(u - hand[0], v - hand[1]) < r * .36, skin[0])
    if arms == "up":
        for a in (-1, 1):
            arm(a, (a * r * 1.75, r * .4), (a * (r * 1.7 + 1.2 * math.sin(t + a)), -r * 1.25))
    # the head
    b(np.hypot(u, v) < r + 1, "ink"), b(np.hypot(u, v) < r, skin[0]), b((np.hypot(u, v) < r) & (u > r * .55), skin[1])
    face(b, r, skin, mood, clip == "calm" and int(own * n) == i, look, row > 1)
    hair(b, r, style, tone, cloth)
    if (k * 5 + row) % 11 == 0 and row > 1:                             # glasses
        for a in (-1, 1):
            b(np.abs(np.hypot(u - a * .42 * r - look, v - .4) - 1.7) < .5, "coal")
    if arms == "clap":
        g = 1.8 * abs(math.sin(t)) + .6
        for a in (-1, 1):
            arm(a, (a * r * 1.35, r * 2.3), (a * g, r * 1.6))
    elif arms == "face":                                                # hands on the cheeks
        for a in (-1, 1):
            arm(a, (a * r * 1.6, r * 1.9), (a * r * 1.08, r * .5))
    elif arms == "point":
        arm(1, (r * 1.7, r * 1.1), (r * 2, -r * .3)), arm(-1, (-r * 1.4, r * 2.2), (-r * .7, r * 1.7))
    elif arms == "hold" and held > 5:
        for a in (-1, 1):
            arm(a, (a * r * 1.5, r * .6), (a * r * .8, -r * 1.35))
        paw_sign(b, 0, -r * 1.35 - 4.6, 1, ("sky", "pink", "white")[held % 3])
    elif arms == "hold":                                                # a light stick
        s = 3 * math.sin(t)
        arm(1, (r * 1.7, r * .5), (r * 1.6 + s * .3, -r * .9))
        b.line([(r * 1.6 + s * .3, -r), (r * 1.6 + s, -r - 9)], [1.7, 1.7], "ink")
        b.line([(r * 1.6 + s * .3, -r - 1.5), (r * 1.6 + s, -r - 9)], [.95, .95], ("sky", "pink", "white")[k % 3])


def crowd(clip, i, n):
    """Four rows, the farthest first and the dimmest. They fill 480 x 80 and join themselves sideways."""
    cv = Canvas(W, 80)
    for row, (y, r, step) in enumerate(ROWS):
        layer = Canvas(W, 80)
        many = round(W / step)
        for k in range(many):
            fan(layer, k, row, (k + .5 * (row % 2) + .25) * W / many, y + (k * 5 % 3) - 1, r, clip, i, n)
        table = np.arange(len(C) + 1)
        for a, b in DIM[row].items():
            table[C[a]] = C[b]
        cv.px[layer.px > 0] = table[layer.px][layer.px > 0]
    return cv


# ---------- the teams ----------
# skin, hair, style, glasses
PLAYERS = [(0, 0, 0, 0), (1, 1, 1, 0), (4, 3, 4, 1), (3, 1, 3, 0), (0, 6, 5, 0), (1, 0, 2, 0), (4, 2, 0, 0), (2, 1, 6, 1), (0, 4, 4, 0), (3, 7, 1, 0)]
TEAM = [dict(shirt="white", shade="shade", trim="blue", glow="sky", dark="blue_dk"), dict(shirt="rose", shade="red_dk", trim="pink", glow="pink", dark="red_dk")]
PEOPLE_H = 72


def crest(b, x, y, team):
    if team == 0:
        b(ellipse(b.u, b.v, x, y + .9, 1.7, 1.2) < 0, "blue_dk")
        for a in (-1.6, 0, 1.6):
            b(np.hypot(b.u - x - a, b.v - y + 1.1 - abs(a) * .3) < .6, "blue_dk")
    else:
        b(ellipse(b.u, b.v, x, y, 2.1, 1.3) < 0, "white"), b(polygon(b.u, b.v, [(x + 1.4, y), (x + 3.6, y - 1.6), (x + 3.6, y + 1.6)]) < 0, "white")


def player(cv, k, clip, i, n):
    team = k // 5
    look = TEAM[team]
    s, h, style, glasses = PLAYERS[k]
    skin, tone = SKIN[s], HAIR[h]
    x = 24 + (k % 5) * 38 + team * 280
    t = TAU * (i / n + k * .37)
    mood, up, lean, arms = "calm", 0, .6 * math.sin(t), "play"
    if clip == "calm":
        up = .5 * math.sin(t)
    elif clip == "tense":
        mood, up, lean = "tense", -1.2 + .4 * math.sin(2 * t), .4 * math.sin(2 * t)
    elif clip == "cheer":
        mood, up = "glad", 3 * abs(math.sin(t))
        arms = "fist" if k % 2 == 0 else "both"
    elif clip == "gasp":
        mood, up, lean, arms = "shock", 2 * math.sin(math.pi * min(1, i / 4)), 0, "head" if k % 2 and i > 0 else "play"
    elif clip == "finale":
        mood, up, lean = ("tense", "shock")[k % 3 == 1], .9 * math.sin(3 * t), .9 * math.sin(2 * t + 1)
        arms = "head" if k % 5 == 3 else "play"
    r = 7.2
    b = Brush(cv, x + lean, 21 - up, 34)
    u, v = b.u, b.v
    # chair: a tall padded back with wings
    cu, cv_ = u + lean, v - up
    for more, colour in ((1, "ink"), (0, "coal")):
        b(np.minimum(np.maximum(np.abs(cu) - 11, np.abs(cv_ - 12) - 17), np.maximum(np.abs(cu) - 13.5, np.abs(cv_ - 9) - 7)) < more, colour)
    for a in (-1, 1):
        b((np.abs(cu - a * 9.2) < 1.2) & (cv_ > -3) & (cv_ < 28), look["dark"])
    # shirt with a collar, sleeves and a crest
    torso = np.maximum(ellipse(u, v, 0, 21, 11.6, 13), v - 34)
    b(torso < 1, "ink"), b(torso < 0, look["shirt"]), b((torso < 0) & (u > 5), look["shade"])
    b((torso < 0) & (np.abs(np.abs(u) - 6.6 + (v - 9) * .14) < 1), look["trim"])
    b((torso < 0) & (np.abs(u) < 3.4) & (v < 12.6 - np.abs(u) * .9), skin[1]), b((torso < 0) & (np.abs(np.abs(u) * .9 + v - 13) < .7) & (np.abs(u) < 4.2), look["trim"])
    crest(b, 3.4, 16.6, team)

    def arm(a, elbow, hand):
        for colour, more in (("ink", 1), (look["shirt"] if a < 0 else look["shade"], 0)):
            b.line([(a * 9.4, 13.5), elbow], [3 + more, 2.7 + more], colour)
        for colour, more in (("ink", 1), (skin[0] if a < 0 else skin[1], 0)):
            b.line([elbow, hand], [2.2 + more, 1.9 + more], colour)
        b(np.hypot(u - hand[0], v - hand[1]) < 2.4, skin[0])
    typing = [.8 * math.sin(4 * t + a) for a in (0, 2)]
    if arms in ("fist", "both"):
        for a in (-1, 1) if arms == "both" else (1,):
            arm(a, (a * 14.4, 7), (a * (13 + math.sin(t)), -6))
    # head, ears, headset
    b(np.hypot(u, v * .94) < r + 1, "ink"), b(np.hypot(u, v * .94) < r, skin[0]), b((np.hypot(u, v * .94) < r) & (u > r * .52), skin[1])
    face(b, r, skin, mood, clip == "calm" and (i + k * 5) % n == 0, 0, True)
    hair(b, r, style, tone, (look["trim"], look["dark"], "white"))
    if glasses:
        for a in (-1, 1):
            b(np.abs(np.hypot(u - a * 3, v - .4) - 2.2) < .5, "ink")
    band = np.abs(np.hypot(u, v + .4) - r - 1.5)
    b((band < 1.7) & (v < -1), "ink"), b((band < .8) & (v < -1), "slate")
    for a in (-1, 1):
        b(ellipse(u, v, a * (r + .8), .6, 2.4, 3.6) < 0, "ink"), b(ellipse(u, v, a * (r + .8), .6, 1.5, 2.6) < 0, look["glow"])
    b.line([(-r - .4, 3), (-r * .72, 6), (-2.6, 6.2)], [.5, .5, .8], "ink")                   # microphone
    if arms == "head":
        for a in (-1, 1):
            arm(a, (a * 14, 8), (a * 8, -4))
    if clip == "finale" and (i + k * 4) % 12 < 7:                        # a drop of sweat
        q = (i + k * 4) % 12
        b(ellipse(u, v, 9.6, -5 + q * 1.3, .9, 1.5) < 0, "sky")
    if arms in ("play", "fist", "head"):
        for j, a in enumerate((-1, 1)):
            if arms == "head" or arms == "fist" and a > 0:
                continue
            arm(a, (a * 12.6, 21), (a * (6.4 if a < 0 else 8.6), 27 + typing[j] * .6))


def teams(clip, i, n):
    """Ten players at two long desks. 480 x 72, its bottom row is y 122 in the room."""
    cv = Canvas(W, PEOPLE_H)
    for k in range(10):
        player(cv, k, clip, i, n)
    for team, x0 in ((0, 2), (1, 282)):
        look = TEAM[team]
        rect(cv, x0, 50, 196, 22, "ink"), rect(cv, x0 + 1, 51, 194, 3, "deep"), rect(cv, x0 + 1, 51, 194, 1, "shade"), rect(cv, x0 + 1, 55, 194, 16, "coal")
        rect(cv, x0 + 1, 54, 194, 1, "ink"), rect(cv, x0 + 1, 68, 194, 2, look["dark"])
        for k in range(5):
            x = 24 + k * 38 + team * 280
            # a low screen seen from behind, so the face and the hands stay free
            rect(cv, x - 8, 57, 16, 9, "slate"), rect(cv, x - 8, 57, 16, 1, "deep"), rect(cv, x - 7, 58, 14, 7, "coal")
            on = clip == "finale" and (i + k * 3) % 12 < 2                # it flickers softly
            rect(cv, x - 2, 60, 4, 3, "slate" if on else look["glow"])
            glow = (i + k * 2) % n < n // 2
            for j in range(4):                                          # lights along the desk
                rect(cv, x - 15 + j * 9 + (j > 1) * 3, 52, 4, 1, look["glow"] if glow == (j % 2 == 0) else look["dark"])
            if k % 2:                                                   # a drink
                rect(cv, x + 17, 44, 4, 7, "ink"), rect(cv, x + 18, 45, 2, 5, look["glow"]), rect(cv, x + 18, 47, 2, 1, "white")
    return cv


def sheets():
    yield "place_arena_crowd", W, 80, 4, {c: [crowd(c, i, n) for i in range(n)] for c, n in CLIPS.items()}
    yield "place_arena_teams", W, PEOPLE_H, 4, {"play" if c == "calm" else c: [teams(c, i, n) for i in range(n)] for c, n in CLIPS.items()}
