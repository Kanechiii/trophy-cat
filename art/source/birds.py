"""The birds of the landing page. Each look flies both ways and is drawn for each, so the light always comes from the upper left."""
import math
import numpy as np
from pixelkit import C, Canvas, capsule, ellipse, polygon

W, H = 40, 36
TAU = math.tau
# back and wings, belly
LOOKS = {"blue": (("blue_lt", "blue", "blue_dk"), ("white", "frost", "shade")),
         "pink": (("white", "pink", "rose"), ("white", "white", "frost"))}


def bird(look, side, wing, up=0.0, scared=False, tilt=0.0):
    """`wing`: 1 is high up, -1 is far down. `side`: 1 flies to the right."""
    back, belly = LOOKS[look]
    cv = Canvas(W, H)
    # The bird is worked out as if it flew to the right, around the middle of the cell.
    x, y = (cv.x - W / 2) * side, cv.y - H / 2 - up
    x, y = x * math.cos(tilt) + y * math.sin(tilt), y * math.cos(tilt) - x * math.sin(tilt)

    def feather(root, reach, wide, ramp):
        tip = (root[0] - 3.5 - 2.5 * abs(wing), root[1] - reach * wing)
        middle = (root[0] - 4.5, root[1] - reach * wing * .45)
        cv.shape(polygon(x, y, [(root[0] + wide, root[1]), tip, middle, (root[0] - wide, root[1] + .5)], 1.6), [ramp], depth=5)

    feather((.5, -2), 9.5, 2.2, (back[1], back[2], back[2]))                                # the wing behind
    cv.shape(polygon(x, y, [(-6, -1), (-13.5, -3.5), (-12, 0), (-13, 2.5), (-6, 2)], .6), [(back[1], back[2], back[2])], depth=4)
    body = np.minimum(ellipse(x, y, -1, .5, 7.8, 5.6), ellipse(x, y, 6.2, -3.6, 6.0, 5.6))
    cv.shape(polygon(x, y, [(11.4, -4.6), (15.2, -2.4), (11.2, -.8)], .3), [("gold", "gold_dk", "gold_dk")], depth=3)
    cv.shape(body, [back, belly], material=y > 1.2 - .22 * x, depth=6)
    feather((-2.5, -.5), 10.5, 3.0, back)
    ex, ey = 8.4, -4.6                                                                       # the eye, turned with the bird
    ex, ey = ex * math.cos(tilt) - ey * math.sin(tilt), ey * math.cos(tilt) + ex * math.sin(tilt)
    px, py = round(W / 2 + ex * side - 1), round(H / 2 + up + ey - 1)
    if scared:
        for dy in range(-1, 3):
            for dx in range(-1, 3):
                if (dx in (-1, 2)) + (dy in (-1, 2)) < 2:
                    cv.dot(px + dx, py + dy, "white")
    for dy in (0, 1):
        for dx in (0, 1):
            cv.dot(px + dx, py + dy, "ink")
    if not scared:
        cv.dot(px, py, "white")
    return cv


def clips(look):
    out = {}
    for tag, side in (("right", 1), ("left", -1)):
        # Down is quicker than up, and the body rises while the wings press down.
        beat = [math.cos(TAU * (i / 10) ** .85) for i in range(10)]
        out[f"fly_{tag}"] = [bird(look, side, w, 1.4 * math.sin(TAU * (i / 10) ** .85 + math.pi)) for i, w in enumerate(beat)]
        out[f"flee_{tag}"] = [bird(look, side, math.cos(TAU * i / 4 + .4), scared=True, tilt=-.42) for i in range(4)]
    return out


def feathers(look):
    """What a startled bird leaves behind: three small feathers that swing down."""
    light, mid, _ = LOOKS[look][0]
    out = []
    for i in range(12):
        cv = Canvas(W, H)
        for n, (x0, y0) in enumerate(((13, 9), (21, 6), (27, 11))):
            if i >= 9 + n:
                continue
            q = i / 12
            cx, cy = x0 + (n - 1) * 5 * q + 2.2 * math.sin(TAU * q * 1.5 + n), y0 + 15 * q
            a = .6 * math.cos(TAU * q * 1.5 + n)
            size = 2.4 if i < 7 else 1.6
            cv.shape(capsule(cv.x, cv.y, cx - size * math.cos(a), cy - size * math.sin(a), cx + size * math.cos(a), cy + size * math.sin(a), 1.4, .7), [(light, mid, mid)], depth=3)
        out.append(cv)
    return out


def sheets():
    for look in LOOKS:
        yield f"bird_{look}", W, H, 10, {**clips(look), "feathers": feathers(look)}, ["fly_right", "fly_left", "flee_right", "flee_left"]
