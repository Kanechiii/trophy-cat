"""Today's best players, for the waiting screen: the board, the card beside a trophy, medals and small icons.

Names and numbers are written by the game, so these pictures leave room for them."""
import math
import numpy as np
from extras import LETTERS, rect
import bold
from pixelkit import Canvas, C, polygon, tidy

TAU = math.tau
RANKS = {   # face, light, dark
    "gold": ("gold", "gold_lt", "gold_dk"),
    "silver": ("shade", "white", "deep"),
    "bronze": ("tape_dk", "tape", "gold_dk"),
    "plain": ("blue_lt", "sky", "blue_dk"),
}
BOARD = (300, 84)
ROWS, ROW, TOP = 5, 13, 17
CARD = (148, 50)


def text(cv, words, x, y, colour):
    for k, ch in enumerate(words):
        for j, row in enumerate(LETTERS[ch]):
            for i in range(5):
                if int(row, 32) >> (4 - i) & 1:
                    cv.dot(x + k * 6 + i, y + j, colour)


def box(cv, x, y, w, h, face, shade):
    """The game's panel, drawn at its real size."""
    rect(cv, x, y, w, h, "ink"), rect(cv, x + 2, y + 2, w - 4, h - 4, face)
    if h > 12:
        rect(cv, x + 2, y + h - 5, w - 4, 3, shade)
    for a, b in ((0, 0), (1, 0), (0, 1)):
        for u in (x + a, x + w - 1 - a):
            for v in (y + b, y + h - 1 - b):
                cv.px[v, u] = 0


def star(x, y, cx, cy, r):
    pts = [(cx + (r if k % 2 == 0 else r * .5) * math.sin(k * TAU / 10), cy - (r if k % 2 == 0 else r * .5) * math.cos(k * TAU / 10)) for k in range(10)]
    return polygon(x, y, pts)


CUP = ["##.#######.##", "#g##lwggd##g#", "#g.#lwggd#.g#", "##.#lwggd#.##", ".####wgd####.", "....#lgd#....", ".....#g#.....", "....#####....", "...#lgggd#...", "...#######..."]
PAW = ["..#.#..", "#.#.#.#", "#.....#", "..###..", ".#####.", ".#####.", "..#.#.."]


def cup(cv, x, y):
    cv.stamp(CUP, x, y, {"#": "ink", "l": "gold_lt", "w": "white", "g": "gold", "d": "gold_dk"})


def board(open_to=1.0):
    w, h = BOARD
    cv = Canvas(w, h)
    tall = max(18, round(h * open_to))
    y = (h - tall) // 2
    box(cv, 0, y, w, tall, "white", "shade")
    rect(cv, 2, y + 2, w - 4, 13, "blue"), rect(cv, 2, y + 2, w - 4, 1, "sky"), rect(cv, 2, y + 14, w - 4, 1, "blue_dk"), rect(cv, 2, y + 15, w - 4, 1, "ink")
    for x in (6, 109):
        cup(cv, x, y + 3)
    text(cv, "TODAY'S BEST", 28, y + 5, "ink")
    if open_to == 1:
        text(cv, "SAVED", 206, y + 5, "ink"), text(cv, "POINTS", 256, y + 5, "ink")
        for k in range(ROWS):
            top = TOP - 1 + k * ROW
            rect(cv, 2, top, w - 4, ROW, "white" if k % 2 else "frost")
        rect(cv, 2, h - 3, w - 4, 1, "shade")
    return cv


def row_new():
    """Lies over the newest player's row."""
    cv = Canvas(296, ROW)
    rect(cv, 0, 0, 296, ROW, "sky"), rect(cv, 0, 0, 296, 1, "blue_lt"), rect(cv, 0, ROW - 1, 296, 1, "blue_lt")
    for k in range(4):
        rect(cv, k, 2 + k, 1, ROW - 4 - 2 * k, "blue_dk")
        rect(cv, 295 - k, 2 + k, 1, ROW - 4 - 2 * k, "blue_dk")
    return cv


def goal_panel(open_to=1.0):
    """The same size as the board: a title and a long empty bar."""
    w, h = BOARD
    cv = Canvas(w, h)
    tall = max(18, round(h * open_to))
    y = (h - tall) // 2
    box(cv, 0, y, w, tall, "white", "shade")
    rect(cv, 2, y + 2, w - 4, 18, "gold"), rect(cv, 2, y + 2, w - 4, 2, "gold_lt"), rect(cv, 2, y + 18, w - 4, 2, "gold_dk"), rect(cv, 2, y + 20, w - 4, 1, "ink")
    title = "TODAY'S BOOTH GOAL"
    for x in (w // 2 - bold.width(title) // 2 - 22, w // 2 + bold.width(title) // 2 + 9):
        cup(cv, x, y + 5)
    bold.words(cv, title, w // 2 - bold.width(title) // 2, y + 5, "ink")
    if open_to == 1:
        track(cv, 11, 43, w - 22, 14)
    return cv


def track(cv, x, y, w, h):
    rect(cv, x, y, w, h, "ink"), rect(cv, x + 1, y + 1, w - 2, h - 2, "frost"), rect(cv, x + 1, y + 1, w - 2, 2, "shade")


def goal_bar(w, left, right, words):
    """One line with a cup, a label, an empty bar and room for a number."""
    cv = Canvas(w, 20)
    box(cv, 0, 0, w, 20, "white", "shade")
    cup(cv, 6, 4)
    bold.words(cv, words, 23, 4, "ink")
    track(cv, left, 4, right - left, 11)
    return cv


def goal_full(w):
    cv = Canvas(w, 20)
    box(cv, 0, 0, w, 20, "gold", "gold_dk")
    rect(cv, 2, 2, w - 4, 2, "gold_lt")
    for x in (8, w - 21):
        cup(cv, x, 4)
    return cv


def goal_fill(face, light, dark):
    """A slice of the bar, which the game stretches."""
    cv = Canvas(4, 12)
    rect(cv, 0, 0, 4, 12, face), rect(cv, 0, 0, 4, 3, light), rect(cv, 0, 10, 4, 2, dark)
    return cv


def card(rank, open_to=1.0):
    face, light, dark = RANKS[rank]
    w, h = CARD
    cv = Canvas(w, h)
    wide, tall = round(w * open_to), round(h * (.55 + .45 * open_to))
    x, y = (w - wide) // 2, h - tall
    box(cv, x, y, wide, tall, "white", "shade")
    side = min(30, wide - 6)                                             # the coloured end, behind the medal
    m = (cv.x > x + 2) & (cv.x < x + side) & (cv.y > y + 2) & (cv.y < y + tall - 2)
    cv.px[m] = C[face]
    cv.px[m & ((cv.x + cv.y - x - y) % 14 < 5)] = C[light]
    cv.px[m & (cv.y > y + tall - 5)] = C[dark]
    rect(cv, x + side, y + 2, 1, tall - 4, "ink")
    if open_to == 1:
        rect(cv, side + 5, 17, w - side - 11, 1, "shade")                # under the name
    return cv


def tail():
    """Points down at the trophy. Its top rows cover the card's lower edge."""
    cv = Canvas(15, 10)
    for k in range(9):
        half = 7 - k if k > 1 else 6
        if half >= 0:
            rect(cv, 7 - half, k, half * 2 + 1, 1, "ink")
        if half - 2 >= 0:
            rect(cv, 7 - half + 2, k, half * 2 - 3, 1, "shade")
    return cv


def medal(rank, i, n=24):
    face, light, dark = RANKS[rank]
    cv = Canvas(26, 36)
    for a in (-1, 1):
        d = polygon(cv.x, cv.y, [(13 + a * 1, 18), (13 + a * 8, 16), (13 + a * 9, 33), (13 + a * 5.5, 30), (13 + a * 2, 33)])
        cv.px[tidy(d < 1.1)] = C["ink"]
        cv.px[d < 0] = C["blue" if a < 0 else "blue_dk"]
    x, y = cv.x - 13, cv.y - 13
    a = np.arctan2(y, x)
    d = np.hypot(x, y) - 10.4 - .7 * np.cos(a * 12)
    cv.px[tidy(d < 1.2)] = C["ink"]
    cv.px[d < 0] = C[dark]
    cv.px[(d < 0) & (x * .5 + y * .66 < 2)] = C[face]
    inner = np.hypot(x, y)
    cv.px[inner < 8.2] = C[dark]
    cv.px[inner < 7.8] = C["gold_lt" if rank == "gold" else "white" if rank == "silver" else "tape" if rank == "bronze" else "frost"]
    cv.px[(inner > 7.8) & (inner < 9) & (x + y > 2)] = C[light]
    s = -16 + 40 * i / (n * .5)                                          # a glint crosses once, then rests
    if s < 18:
        cv.px[(d < 0) & (np.abs(x + y * .5 - s) < 1.6)] = C["white"]
    return cv


def small(rank):
    face, light, dark = RANKS[rank]
    cv = Canvas(15, 13)
    d = np.hypot(cv.x - 7.5, cv.y - 6.5)
    cv.px[d < 6.4] = C["ink"]
    cv.px[d < 5.4] = C[face]
    cv.px[(d < 5.4) & (d > 4.3) & (cv.x + cv.y < 14)] = C[light]
    return cv


def icons():
    out = {}
    cv = Canvas(15, 13)
    d = star(cv.x, cv.y, 7.5, 6.8, 5.6)
    cv.px[tidy(d < 1)] = C["ink"]
    cv.px[d < 0] = C["gold"]
    cv.px[(d < 0) & (cv.x + cv.y < 13)] = C["gold_lt"]
    out["points"] = [cv]
    cv = Canvas(15, 13)
    cup(cv, 1, 1)
    out["saved"] = [cv]
    cv = Canvas(15, 13)                                                  # two trophies' worth of stars, one after the other
    for cx, cy, r in ((4.6, 8.2, 3.6), (9.6, 5.4, 4.6)):
        d = star(cv.x, cv.y, cx, cy, r)
        cv.px[tidy(d < 1.1)] = C["ink"]
        cv.px[d < 0] = C["red" if r < 4 else "gold"]
    out["combo"] = [cv]
    cv = Canvas(15, 13)                                                  # a stopwatch
    d = np.hypot(cv.x - 7.5, cv.y - 7.5)
    rect(cv, 6, 0, 3, 3, "ink"), rect(cv, 11, 2, 2, 2, "ink")
    cv.px[d < 5.4] = C["ink"]
    cv.px[d < 4.2] = C["white"]
    rect(cv, 7, 5, 1, 3, "red"), rect(cv, 8, 7, 2, 1, "red")
    out["reaction"] = [cv]
    for name, colour in (("paw_on", "blue"), ("paw_off", "shade")):
        cv = Canvas(15, 13)
        cv.stamp(PAW, 4, 3, {"#": colour})
        out[name] = [cv]
    return out


# ---------- after a round: the player's own card, and today's best beside it ----------
RESULT_CARD, RESULT_BOARD = (196, 204), (232, 204)
RESULT_ROWS, RESULT_ROW, RESULT_TOP = 6, 29, 27


def header(cv, y, w):
    rect(cv, 2, y + 2, w - 4, 23, "blue"), rect(cv, 2, y + 2, w - 4, 2, "sky"), rect(cv, 2, y + 23, w - 4, 2, "blue_dk"), rect(cv, 2, y + 25, w - 4, 1, "ink")


def result_card(rank, open_to=1.0):
    face, light, dark = RANKS[rank]
    w, h = RESULT_CARD
    cv = Canvas(w, h)
    tall = max(40, round(h * open_to))
    y = (h - tall) // 2
    box(cv, 0, y, w, tall, "white", "shade")
    header(cv, y, w)
    if open_to < 1:
        return cv
    m = (cv.x > 2) & (cv.x < w - 2) & (cv.y > 26) & (cv.y < 94)          # the stage for the trophy, in the colour of the rank
    a = np.arctan2(cv.y - 66, cv.x - w / 2)
    cv.px[m] = C[face]
    cv.px[m & ((a / TAU * 16) % 1 < .5)] = C[light]
    rect(cv, 2, 87, w - 4, 7, "ink"), rect(cv, 2, 88, w - 4, 5, "white"), rect(cv, 2, 91, w - 4, 2, "shade")
    for k in range(3):                                                   # three numbers, each in its own field
        rect(cv, 5 + k * 63, 168, 60, 29, "shade"), rect(cv, 6 + k * 63, 169, 58, 27, "frost")
    return cv


def result_report():
    """The other side of the player's card: four rows with room for a bar, and a gold field for the title."""
    w, h = RESULT_CARD
    cv = Canvas(w, h)
    box(cv, 0, 0, w, h, "white", "shade")
    header(cv, 0, w)
    for k in range(4):
        rect(cv, 2, 26 + k * 29, w - 4, 29, "white" if k % 2 else "frost")
        rect(cv, 6, 47 + k * 29, w - 12, 6, "ink"), rect(cv, 7, 48 + k * 29, w - 14, 4, "white" if k % 2 == 0 else "frost")
    m = (cv.x > 2) & (cv.x < w - 2) & (cv.y > 143) & (cv.y < h - 2)
    a = np.arctan2(cv.y - 230, cv.x - w / 2)
    cv.px[m] = C["gold"]
    cv.px[m & ((a / TAU * 32) % 1 < .5)] = C["gold_lt"]
    rect(cv, 2, 142, w - 4, 1, "ink"), rect(cv, 2, h - 5, w - 4, 3, "gold_dk")
    return cv


def result_board(open_to=1.0):
    w, h = RESULT_BOARD
    cv = Canvas(w, h)
    tall = max(40, round(h * open_to))
    y = (h - tall) // 2
    box(cv, 0, y, w, tall, "white", "shade")
    header(cv, y, w)
    for x in (44, 175):
        cup(cv, x, y + 9)
    bold.words(cv, "TODAY'S BEST", w // 2 - bold.width("TODAY'S BEST") // 2, y + 6, "ink")
    if open_to == 1:
        for k in range(RESULT_ROWS):
            rect(cv, 2, RESULT_TOP - 1 + k * RESULT_ROW, w - 4, RESULT_ROW, "white" if k % 2 else "frost")
        rect(cv, 2, h - 3, w - 4, 1, "shade")
    return cv


def result_goal():
    """A gold ribbon over the heading: how far it is to the next place."""
    w = RESULT_BOARD[0] - 4
    cv = Canvas(w, 23)
    rect(cv, 0, 0, w, 23, "gold"), rect(cv, 0, 0, w, 2, "gold_lt"), rect(cv, 0, 21, w, 2, "gold_dk")
    return cv


def result_row():
    """Lies over the player's own row."""
    w = RESULT_BOARD[0] - 4
    cv = Canvas(w, RESULT_ROW)
    rect(cv, 0, 0, w, RESULT_ROW, "ink"), rect(cv, 0, 1, w, RESULT_ROW - 2, "blue_lt"), rect(cv, 0, 1, w, 2, "sky"), rect(cv, 0, RESULT_ROW - 4, w, 3, "blue")
    return cv


# ---------- the second screen, read from the queue: a longer list, and the newest player ----------
CROWD_BOARD, CROWD_CARD = (312, 232), (150, 90)
CROWD_ROWS, CROWD_ROW = 8, 25


def crowd_board(open_to=1.0):
    w, h = CROWD_BOARD
    cv = Canvas(w, h)
    tall = max(40, round(h * open_to))
    y = (h - tall) // 2
    box(cv, 0, y, w, tall, "white", "shade")
    header(cv, y, w)
    for x in (84, 215):
        cup(cv, x, y + 9)
    bold.words(cv, "TODAY'S BEST", w // 2 - bold.width("TODAY'S BEST") // 2, y + 6, "ink")
    if open_to == 1:
        for k in range(CROWD_ROWS):
            rect(cv, 2, 27 + k * CROWD_ROW, w - 4, CROWD_ROW, "white" if k % 2 else "frost")
        rect(cv, 2, h - 5, w - 4, 3, "shade")
    return cv


def crowd_row():
    """Lies over the newest player's row."""
    w = CROWD_BOARD[0] - 4
    cv = Canvas(w, CROWD_ROW)
    rect(cv, 0, 0, w, CROWD_ROW, "ink"), rect(cv, 0, 1, w, CROWD_ROW - 2, "blue_lt"), rect(cv, 0, 1, w, 2, "sky"), rect(cv, 0, CROWD_ROW - 4, w, 3, "blue")
    return cv


def crowd_card(rank):
    face, light, dark = RANKS[rank]
    w, h = CROWD_CARD
    cv = Canvas(w, h)
    box(cv, 0, 0, w, h, "white", "shade")
    m = (cv.x > 2) & (cv.x < 58) & (cv.y > 2) & (cv.y < h - 2)           # rays behind the trophy
    a = np.arctan2(cv.y - 44, cv.x - 30)
    cv.px[m] = C[face]
    cv.px[m & ((a / TAU * 16) % 1 < .5)] = C[light]
    cv.px[m & (cv.y > h - 7)] = C[dark]
    rect(cv, 58, 2, 1, h - 4, "ink"), rect(cv, 59, 2, w - 61, 16, "blue"), rect(cv, 59, 2, w - 61, 1, "sky"), rect(cv, 59, 18, w - 61, 1, "ink")
    return cv


def sheets():
    """Name, width, height, columns, clips and the clips that loop."""
    w, h = BOARD
    yield "board", w, h, 6, {"open": [board(q) for q in (.25, .6, .9)], "still": [board()], "close": [board(q) for q in (.7, .3)]}, []
    yield "goal", w, h, 6, {"open": [goal_panel(q) for q in (.3, .6, .9)], "still": [goal_panel()], "close": [goal_panel(q) for q in (.7, .3)]}, []
    yield "goal_bar", 432, 20, 1, {"still": [goal_bar(432, 110, 310, "BOOTH GOAL")], "full": [goal_full(432)]}, []
    yield "goal_bar_small", 312, 20, 1, {"still": [goal_bar(312, 60, 200, "GOAL")], "full": [goal_full(312)]}, []
    yield "goal_fill", 4, 12, 1, {"blue": [goal_fill("blue", "sky", "blue_dk")], "gold": [goal_fill("gold", "gold_lt", "gold_dk")]}, []
    yield "board_new", 296, ROW, 1, {"still": [row_new()]}, []
    w, h = CARD
    clips = {}
    for rank in RANKS:
        clips |= {f"open_{rank}": [card(rank, q) for q in (.3, .7, .94)], f"still_{rank}": [card(rank)], f"close_{rank}": [card(rank, q) for q in (.75, .35)]}
    yield "card", w, h, 6, clips, []
    w, h = RESULT_CARD
    clips = {}
    for rank in RANKS:
        clips |= {f"open_{rank}": [result_card(rank, q) for q in (.2, .6, .92)], f"still_{rank}": [result_card(rank)]}
    yield "result_card", w, h, 6, clips, []
    yield "result_goal", RESULT_BOARD[0] - 4, 23, 1, {"still": [result_goal()]}, []
    yield "result_report", *RESULT_CARD, 1, {"still": [result_report()]}, []
    w, h = RESULT_BOARD
    yield "result_board", w, h, 4, {"open": [result_board(q) for q in (.2, .6, .92)], "still": [result_board()]}, []
    yield "result_row", w - 4, RESULT_ROW, 1, {"still": [result_row()]}, []
    yield "crowd_board", *CROWD_BOARD, 4, {"open": [crowd_board(q) for q in (.2, .6, .92)], "still": [crowd_board()]}, []
    yield "crowd_row", CROWD_BOARD[0] - 4, CROWD_ROW, 1, {"still": [crowd_row()]}, []
    yield "crowd_card", *CROWD_CARD, 2, {rank: [crowd_card(rank)] for rank in RANKS}, []
    yield "card_tail", 15, 10, 1, {"still": [tail()]}, []
    yield "medals", 26, 36, 24, {rank: [medal(rank, i) for i in range(24)] for rank in RANKS}, list(RANKS)
    yield "medals_small", 15, 13, 4, {rank: [small(rank)] for rank in RANKS}, []
    yield "icons", 15, 13, 4, icons(), []
