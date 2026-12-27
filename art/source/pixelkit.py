"""Small pixel-art renderer for Trophy Cat.

Shapes are described as distance fields and drawn straight onto the final pixel
grid, so every frame is redrawn at its true size. Nothing is scaled, rotated or
blurred after drawing. Colours are palette numbers, never blended.
"""
import numpy as np
from PIL import Image

PALETTE = {
    "ink": "#04121c", "coal": "#12293d", "slate": "#28475f",
    "white": "#ffffff", "frost": "#cdf1fd", "shade": "#b4d9ea", "deep": "#7fb4d0",
    "navy": "#005f9e", "blue_dk": "#0083c4", "blue": "#00aeef", "blue_lt": "#3cc6f7", "sky": "#8fe0fb",
    "pink": "#ff9db0", "rose": "#d9627f",
    "gold_lt": "#fff1a8", "gold": "#ffd23f", "gold_dk": "#d98a16",
    "tape": "#f0dfae", "tape_dk": "#c9ad6a",
    "red": "#e5394e", "red_dk": "#a82238",
    "brown": "#9c6b45", "brown_dk": "#6b4530",
    "green_lt": "#a5e06a", "green": "#4fb354", "green_dk": "#26784a",   # only for the cactus
}
NAMES = list(PALETTE)
C = {n: i + 1 for i, n in enumerate(NAMES)}  # 0 is transparent
RGBA = np.zeros((len(NAMES) + 1, 4), np.uint8)
for _n, _i in C.items():
    _h = PALETTE[_n]
    RGBA[_i] = [int(_h[1:3], 16), int(_h[3:5], 16), int(_h[5:7], 16), 255]

LIGHT = np.array([-0.50, -0.66, 0.56])  # one light, upper left


# ---------- distance fields: negative inside ----------
def ellipse(x, y, cx, cy, rx, ry):
    px, py = (x - cx) / rx, (y - cy) / ry
    k0 = np.hypot(px, py)
    k1 = np.hypot(px / rx, py / ry) + 1e-9
    return k0 * (k0 - 1) / k1


def capsule(x, y, ax, ay, bx, by, ra, rb):
    vx, vy = bx - ax, by - ay
    t = np.clip(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy + 1e-9), 0, 1)
    return np.hypot(x - ax - t * vx, y - ay - t * vy) - (ra + (rb - ra) * t)


def polygon(x, y, pts, r=0.0):
    d = np.full(x.shape, 1e9)
    inside = np.zeros(x.shape, bool)
    for (ax, ay), (bx, by) in zip(pts, pts[1:] + pts[:1]):
        d = np.minimum(d, capsule(x, y, ax, ay, bx, by, 0, 0))
        hit = (ay > y) != (by > y)
        inside ^= hit & (x < (bx - ax) * (y - ay) / ((by - ay) or 1e-9) + ax)
    return np.where(inside, -d, d) - r


def chain(x, y, pts, radii):
    d = np.full(x.shape, 1e9)
    for a, b, ra, rb in zip(pts, pts[1:], radii, radii[1:]):
        d = np.minimum(d, capsule(x, y, *a, *b, ra, rb))
    return d


def blend(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


# ---------- drawing ----------
class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.px = np.zeros((h, w), np.uint8)
        yy, xx = np.mgrid[0:h, 0:w]
        self.x, self.y = xx + 0.5, yy + 0.5

    def light(self, sdf, depth):
        """Brightness 0..1 of a soft rounded form."""
        gy, gx = np.gradient(sdf)
        n = np.hypot(gx, gy) + 1e-9
        e = np.clip(1 + sdf / depth, 0, 1)
        return (gx / n * e) * LIGHT[0] + (gy / n * e) * LIGHT[1] + np.sqrt(1 - e * e) * LIGHT[2]

    def shape(self, sdf, ramps, material=None, depth=12.0, cuts=(0.02, -0.38), line="ink", clip=None, add=None):
        """Draw one form. ramps is a list of (light, mid, dark) colours chosen by material."""
        mask = tidy(sdf < 0)
        if clip is not None:
            mask &= clip
        lum = self.light(sdf, depth)
        if add is not None:
            lum = lum + add
        tone = np.where(lum > cuts[0], 0, np.where(lum > cuts[1], 1, 2))
        tone = smooth_tones(tone, mask)
        material = np.zeros(mask.shape, int) if material is None else material.astype(int)
        table = np.array([[C[c] for c in r] for r in ramps])
        if line:
            ring = grow(mask) & ~mask
            self.px[ring] = C[line]
        self.px[mask] = table[material, tone][mask]
        return mask

    def seam(self, mask, colour, inside):
        """A soft inner line, used where two parts of the same fur meet."""
        ring = grow(mask) & ~mask & inside
        self.px[ring] = C[colour]

    def dot(self, x, y, colour):
        x, y = int(x), int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[y, x] = C[colour]

    def stamp(self, art, x, y, key):
        for j, row in enumerate(art):
            for i, ch in enumerate(row):
                if ch != "." and ch != " ":
                    self.dot(x + i, y + j, key[ch])

    def image(self):
        return Image.fromarray(RGBA[self.px], "RGBA")


def shift(m, dx, dy):
    out = np.zeros_like(m)
    h, w = m.shape
    out[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = m[max(0, -dy):h + min(0, -dy), max(0, -dx):w + min(0, -dx)]
    return out


def grow(m):
    return m | shift(m, 1, 0) | shift(m, -1, 0) | shift(m, 0, 1) | shift(m, 0, -1)


def around(m):
    return sum(shift(m, a, b).astype(int) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))


def tidy(m):
    """Remove single-pixel bumps and fill single-pixel nicks in an edge."""
    m = m & (around(m) >= 2)
    return m | (around(m) >= 4)


def smooth_tones(tone, mask):
    """Remove lone shading pixels so tones form clean clusters."""
    for _ in range(2):
        for v in (0, 1, 2):
            same = (tone == v) & mask
            lone = same & (around(same) <= 1)
            if not lone.any():
                continue
            best, score = tone.copy(), np.zeros(tone.shape, int)
            for o in (0, 1, 2):
                n = around((tone == o) & mask)
                if o != v:
                    better = n > score
                    best[better], score[better] = o, n[better]
            tone = np.where(lone & (score > 0), best, tone)
    return tone
