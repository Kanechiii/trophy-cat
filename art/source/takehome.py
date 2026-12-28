"""Take it home: the panel with room for a QR code, the phone that shows how it works, and the parts of the card page for phones.

The QR code itself is drawn by the game, because every player gets another one."""
import math
import numpy as np
import bold
from board import RESULT_BOARD, box, cup, header
from extras import rect
from pixelkit import Canvas, C

TAU = math.tau
FIELD = (4, 28, 147, 147)                    # left, top, width and height of the white field for the code
STRIP = 176                                  # the gold strip with the words starts here
PHONE = (58, 108)
SCREEN = (5, 9, 48, 88)                      # the phone's screen, inside its picture
TITLE = (196, 38)


def rays(cv, m, cx, cy, parts, face, light):
    a = np.arctan2(cv.y - cy, cv.x - cx)
    cv.px[m] = C[face]
    cv.px[m & ((a / TAU * parts) % 1 < .5)] = C[light]


def panel(open_to=1.0):
    w, h = RESULT_BOARD
    cv = Canvas(w, h)
    tall = max(40, round(h * open_to))
    y = (h - tall) // 2
    box(cv, 0, y, w, tall, "white", "shade")
    header(cv, y, w)
    words = "TAKE IT HOME"
    bold.words(cv, words, w // 2 - bold.width(words) // 2, y + 6, "ink")
    if open_to < 1:
        return cv
    left = FIELD[0] + FIELD[2]
    rays(cv, (cv.x > left + 1) & (cv.x < w - 2) & (cv.y > 26) & (cv.y < STRIP), left + 40, 102, 16, "blue_lt", "sky")
    rect(cv, left, 26, 1, STRIP - 26, "ink")
    rect(cv, 2, STRIP, w - 4, 1, "ink"), rect(cv, 2, STRIP + 1, w - 4, h - STRIP - 3, "gold")
    rect(cv, 2, STRIP + 1, w - 4, 2, "gold_lt"), rect(cv, 2, h - 5, w - 4, 3, "gold_dk")
    return cv


# Its corners are not those of a real code, so no camera ever tries to read this one.
CODE = ["#####.#.##..#.##.#####", "#...#..#.#.##..#.#...#", "#.#.#.##..#.#.##.#.#.#", "#...#.#..##.#..#.#...#", "#####..##.#..#.#.#####", ".......#.##.#.##......", "##.#.##.#..##.#..##.#.",
        ".##.#..##.#.#.##.#..##", "#..##.#.#.##..#.##.#..", ".#.#.##..#..##.#..##.#", "##..#.#.##.#..##.#.#..", "..##.#.#..##.#..##..##", "#.#..##.##..#.##..#.#.", ".##.#..#..##.#.#.##..#",
        "#..#.##.#.#..##.#..##.", ".#.##..#.##.#..#.##.#.", ".......##..#.##.#..#.#", "#####.#..##.#..#.##.#.", "#...#..#.#.##.##..#..#", "#.#.#.##.#..#..#.#.##.", "#...#.#..#.##.#.##..#.", "#####..#.##..#.#..##.#"]


def small_card(cv, x, y, shine=None):
    """The player's card, small enough for the phone."""
    w, h = 40, 62
    clip = np.zeros(cv.px.shape, bool)
    sx, sy, sw, sh = SCREEN
    clip[sy:sy + sh, sx:sx + sw] = True
    keep = cv.px.copy()
    rect(cv, x, y, w, h, "ink"), rect(cv, x + 1, y + 1, w - 2, h - 2, "white")
    rect(cv, x + 1, y + 1, w - 2, 7, "blue"), rect(cv, x + 1, y + 1, w - 2, 1, "sky"), rect(cv, x + 1, y + 8, w - 2, 1, "ink")
    for k in range(5):
        rect(cv, x + 7 + k * 5 + (k > 2) * 2, y + 4, 4, 2, "ink")
    rays(cv, (cv.x > x + 1) & (cv.x < x + w - 1) & (cv.y > y + 9) & (cv.y < y + 32), x + w / 2, y + 21, 12, "shade", "white")
    cup(cv, x + 14, y + 15)
    rect(cv, x + 1, y + 32, w - 2, 1, "ink")
    for k in range(5):
        rect(cv, x + 8 + k * 5, y + 36, 3, 2, "blue" if k < 4 else "shade")
    rect(cv, x + 6, y + 41, 28, 8, "ink"), rect(cv, x + 7, y + 42, 26, 6, "gold"), rect(cv, x + 7, y + 42, 26, 2, "gold_lt"), rect(cv, x + 7, y + 47, 26, 1, "gold_dk")
    for k in range(3):
        rect(cv, x + 4 + k * 11, y + 52, 10, 6, "frost"), rect(cv, x + 6 + k * 11, y + 54, 6, 2, "deep")
    if shine is not None:                                                # a small star beside the cup
        px, py = x + 30, y + 14
        for d in range(-shine, shine + 1):
            for a, b in ((d, 0), (0, d)):
                cv.dot(px + a, py + b, "gold" if abs(d) == shine else "white")
    cv.px[~clip] = keep[~clip]


def phone(kind, i=0):
    """scan: a line runs over the code. slide: the card comes up. shown: it stays, with a star. back: the card leaves."""
    w, h = PHONE
    cv = Canvas(w, h)
    rect(cv, 3, 0, w - 6, h, "ink"), rect(cv, 0, 3, w, h - 6, "ink"), rect(cv, 1, 1, w - 2, h - 2, "ink")
    rect(cv, 3, 2, w - 6, h - 4, "white"), rect(cv, 2, 3, w - 4, h - 6, "white"), rect(cv, 3, h - 4, w - 6, 2, "shade")
    x, y, sw, sh = SCREEN
    rect(cv, x - 1, y - 1, sw + 2, sh + 2, "ink")
    rect(cv, w // 2 - 6, 4, 12, 2, "slate"), rect(cv, w // 2 - 6, h - 7, 12, 2, "deep")
    rect(cv, x, y, sw, sh, "coal")
    cx, cy = x + 13, y + 31                                              # what the camera sees
    rect(cv, cx - 3, cy - 3, 28, 28, "white")
    for j, row in enumerate(CODE):
        for k, dot in enumerate(row):
            if dot == "#":
                cv.dot(cx + k, cy + j, "ink")
    for a in (0, 1):
        for b in (0, 1):
            u, v = cx - 8 + a * 37, cy - 8 + b * 37
            rect(cv, u - a * 6, v, 7, 1, "gold"), rect(cv, u, v - b * 6, 1, 7, "gold")
    if kind == "scan":
        rect(cv, cx - 6, cy - 5 + round(31 * (.5 - .5 * math.cos(TAU * i / 16))), 34, 1, "red")
        return cv
    up = {"slide": (.45, .85, 1.04), "shown": (1,) * 8, "back": (.7, .3)}[kind][i]
    top = y + sh - round(sh * min(1, up))
    rect(cv, x, top, sw, y + sh - top, "blue_lt")
    rect(cv, x, max(top, y + sh - 12), sw, min(12, y + sh - top), "sky")
    small_card(cv, x + 4, y + sh - round((sh - 13) * up), {2: 1, 3: 2, 4: 3, 5: 2, 6: 1}.get(i) if kind == "shown" else None)
    return cv


def title():
    """A gold field under the card on a phone, for the skill title."""
    w, h = TITLE
    cv = Canvas(w, h)
    box(cv, 0, 0, w, h, "gold", "gold_dk")
    rays(cv, (cv.x > 2) & (cv.x < w - 2) & (cv.y > 2) & (cv.y < h - 5), w / 2, 90, 48, "gold", "gold_lt")
    return cv


def mark():
    """A phone for the button."""
    cv = Canvas(11, 15)
    rect(cv, 1, 0, 9, 15, "ink"), rect(cv, 0, 1, 11, 13, "ink")
    rect(cv, 2, 2, 7, 9, "blue"), rect(cv, 2, 2, 7, 2, "sky"), rect(cv, 4, 12, 3, 1, "white")
    return cv


def sheets():
    """Name, width, height, columns, clips and the clips that loop."""
    yield "take_home", *RESULT_BOARD, 4, {"open": [panel(q) for q in (.2, .6, .92)], "still": [panel()]}, []
    loop = [phone("scan", i) for i in range(16)] + [phone("slide", i) for i in range(3)] + [phone("shown", i) for i in range(8)] * 3 + [phone("back", i) for i in range(2)]
    yield "take_home_phone", *PHONE, 12, {"loop": loop}, ["loop"]
    yield "take_home_title", *TITLE, 1, {"still": [title()]}, []
    yield "take_home_mark", 11, 15, 1, {"still": [mark()]}, []
