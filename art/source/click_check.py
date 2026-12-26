"""Compares click areas with pretend players. The players are assumptions, not measurements of real people."""
import math
import sys
import numpy as np
import trophy

CATCH_RADIUS, TRAIL, EARLY = 36, 0.10, 0.10     # pixels, seconds, seconds
NEAR_MISS = 60          # a miss this close to a falling trophy is never a false click
KINDS = ["cup", "star", "yarn", "fish", "gold_cup", *trophy.GRAND]


def main(n=4000):
    art = {k: [trophy.draw(math.tau * i / 16, kind=k).px > 0 for i in range(16)] for k in KINDS}
    reach = {}
    for k, frames in art.items():
        reach[k] = max(np.hypot(*(np.argwhere(f).T + 0.5 - 32)).max() for f in frames)
    print("furthest art pixel from the middle:", {k: round(float(r), 1) for k, r in reach.items()})
    ok = max(reach.values()) + 4 <= CATCH_RADIUS
    rng = np.random.default_rng(9)
    for who, wait, spread, aim in (("steady", .50, .08, 9), ("first-timer", .68, .12, 17)):
        for fall in (1.5, 1.05, 0.9):
            g = (96 + 70 * fall) * 2 / fall ** 2                 # reaches the floor in exactly `fall` seconds
            pos = lambda t: (62 * t, -70 * t + g * t * t / 2)
            t = rng.normal(wait, spread, n)
            seen = np.maximum(0, t - 0.10)                       # aims where the trophy was a tenth of a second ago
            cx, cy = pos(seen)[0] + rng.normal(0, aim, n), pos(seen)[1] + rng.normal(0, aim, n)
            live = (t > 0) & (t < fall)
            x, y = pos(t)
            dx, dy = cx - x, cy - y
            circle = live & (np.hypot(dx, dy) <= CATCH_RADIUS)
            trail = np.zeros(n, bool)
            for back in np.linspace(0, TRAIL, 7):
                px, py = pos(np.maximum(0, t - back))
                trail |= live & (np.hypot(cx - px, cy - py) <= CATCH_RADIUS)
            turn = np.round(7 * t / (math.pi / 8)).astype(int) % 16
            col, row = np.floor(dx + 32).astype(int), np.floor(dy + 32).astype(int)
            inside = live & (col >= 0) & (col < 64) & (row >= 0) & (row < 64)
            exact = []
            for k in KINDS:
                stack = np.array(art[k])
                exact.append((inside & stack[turn, np.clip(row, 0, 63), np.clip(col, 0, 63)]).mean())
            print(f"{who:12} fall {fall:.2f}s  art only {min(exact):.0%} to {max(exact):.0%}  circle {circle.mean():.0%}  circle and trail {trail.mean():.0%}  too late {(~live).mean():.0%}")
    return ok


if __name__ == "__main__":
    sys.exit(0 if main() else 1)
