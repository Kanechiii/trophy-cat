"""The phone that turns on its side, for players who hold theirs upright. src/loading/turn.js says which picture shows when."""
import math
import numpy as np
import trophy
from landing import put
from pixelkit import Canvas, C, polygon, tidy

TAU = math.tau
SIZE = 156
WORDS = "TURN YOUR PHONE"
HALF = (29, 51)                                                          # half the phone, held upright
TURNS = 10                                                               # pictures of the turn
SPARKLES = 5                                                             # and of the trophy that shines at the end


def slab(u, v, a, b, r):
    """Distance to a rectangle with round corners."""
    x, y = np.abs(u) - a + r, np.abs(v) - b + r
    return np.hypot(np.maximum(x, 0), np.maximum(y, 0)) + np.minimum(np.maximum(x, y), 0) - r


def arrows(cv):
    """Two bent arrows round the phone, the way it turns."""
    mid, r = SIZE / 2, 68
    for side in (0, math.pi):
        a = (np.arctan2(cv.y - mid, cv.x - mid) - side + math.pi) % TAU - math.pi
        far = np.abs(np.hypot(cv.x - mid, cv.y - mid) - r)
        start, end = -1.42, -.42
        body = np.where((a > start) & (a < end), far - 2.6, 99)
        tip = lambda angle, reach: (mid + reach * math.cos(angle + side), mid + reach * math.sin(angle + side))
        head = polygon(cv.x, cv.y, [tip(end - .02, r - 8.5), tip(end - .02, r + 8.5), tip(end + .2, r)])
        d = np.minimum(body, head)
        cv.px[tidy(d < 1.7)] = C["ink"]
        cv.px[tidy(d < 0)] = C["white"]


def draw(angle, shine=None):
    """angle: how far it has turned. The trophy on its screen always stands upright, as on a real phone."""
    cv = Canvas(SIZE, SIZE)
    arrows(cv)
    x, y = cv.x - SIZE / 2, cv.y - SIZE / 2
    u, v = x * math.cos(angle) + y * math.sin(angle), y * math.cos(angle) - x * math.sin(angle)
    a, b = HALF
    body, screen = slab(u, v, a, b, 7), slab(u, v, a - 5, b - 10, 2)
    side = np.minimum(body, np.roll(body, 3, 0))                         # it is thick, and the light comes from above
    cv.px[tidy(side < 1.4)] = C["ink"]
    cv.px[tidy(side < 0)] = C["deep"]
    cv.px[tidy(body < 0)] = C["white"]
    cv.px[tidy(screen < 1.4)] = C["ink"]
    m = tidy(screen < 0)
    cv.px[m] = C["blue"]
    cv.px[m & ((np.arctan2(y - 4, x) / TAU * 12 + .25) % 1 < .5)] = C["blue_lt"]
    cv.px[(np.abs(u) < 5) & (np.abs(v + b - 5) < 1)] = C["slate"]
    cv.px[np.hypot(u, v - b + 5) < 1.6] = C["slate"]
    cup = trophy.draw(kind="gold_cup")
    for k, (sx, sy) in enumerate(((12, 16), (52, 12), (50, 42))):
        r = {0: 1, 1: 3, 2: 5, 3: 3, 4: 1}.get(shine - k) if shine is not None else None
        if r:
            trophy.star(cup, sx, sy, r)
    layer = Canvas(SIZE, SIZE)
    put(layer, cup.px, SIZE // 2 - 32, SIZE // 2 - 32)
    show = m & (layer.px > 0)
    cv.px[show] = layer.px[show]
    return cv


def frames():
    """Upright, the turn with a little too much swing, and lying down with a trophy that shines."""
    out = []
    for i in range(TURNS):
        q = i / (TURNS - 1)
        out.append(draw(math.pi / 2 * (q * q * (3 - 2 * q) + .06 * math.sin(math.pi * q) * q)))
    return out + [draw(math.pi / 2, i) for i in range(SPARKLES)]


if __name__ == "__main__":                                               # the moving picture for the README: python turn.py
    from pathlib import Path
    from PIL import Image
    import bold
    from pixelkit import PALETTE
    films = []
    for cv in frames():
        words = Canvas(SIZE, SIZE + 28)
        words.px[:SIZE] = cv.px
        bold.words(words, WORDS, (SIZE - bold.width(WORDS)) // 2, SIZE + 6, "white")
        picture = Image.new("RGBA", (328, SIZE + 40), PALETTE["blue"])
        picture.alpha_composite(words.image(), ((328 - SIZE) // 2, 6))
        films.append(picture.convert("RGB").resize((656, 2 * picture.height), Image.NEAREST).quantize(32, dither=Image.Dither.NONE))
    order = [0, *range(TURNS + SPARKLES), TURNS - 1, *range(TURNS - 2, 0, -2)]        # like ORDER in turn.js
    long = [750 if n == 0 and k == 0 else 830 if n == TURNS - 1 and k > TURNS + SPARKLES else 80 for k, n in enumerate(order)]
    films[0].save(Path(__file__).resolve().parents[2] / "docs/media/turn.gif", save_all=True, append_images=[films[n] for n in order[1:]], duration=long, loop=0)
