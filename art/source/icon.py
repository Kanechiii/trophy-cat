"""Makes the app's icon, and the moving one for the README: python art/source/icon.py (needs numpy and Pillow).

The cat holds its golden cup. In the README it pushes the cup away, looks innocent and gets it back.
"""
import io, math, struct
from pathlib import Path
import numpy as np
from PIL import Image
import cat, trophy
from pixelkit import PALETTE, C, Canvas, capsule, ellipse, blend, grow

ROOT = Path(__file__).resolve().parents[2]
SIZE = 80
MID = SIZE // 2
CUP = (0, 93)                                # where the middle of the cup's foot is held, x from the middle
HOLD = ((-15, 71), (15, 71))                 # the paws on the bowl
REST = ((-15, 77), (15, 77))                 # the paws with nothing to hold

yy, xx = np.mgrid[0:SIZE, 0:SIZE]
steps = [7, 5, 4, 3, 2, 1, 1]                # stepped corners, like the panels in the game
row = np.minimum(yy, SIZE - 1 - yy)
inset = np.array([steps[r] if r < len(steps) else 0 for r in range(SIZE)])
TILE = np.minimum(xx, SIZE - 1 - xx) >= inset[row]
padded = np.pad(TILE, 1)
EDGE = TILE & ~(padded[:-2, 1:-1] & padded[2:, 1:-1] & padded[1:-1, :-2] & padded[1:-1, 2:])


def put(under, over, x, y):
    """Lays one picture of palette numbers on another, with its upper left corner at x, y."""
    h, w = over.shape
    a, b = max(0, x), max(0, y)
    c, d = min(SIZE, x + w), min(SIZE, y + h)
    if a < c and b < d:
        part = over[b - y:d - y, a - x:c - x]
        under[b:d, a:c] = np.where(part > 0, part, under[b:d, a:c])


def paw(px, side, spot):
    """One arm from under the tile's edge to a paw at `spot`."""
    cv = Canvas(SIZE, SIZE)
    x, y = cv.x - MID, cv.y
    hx, hy = spot
    arm = blend(capsule(x, y, side * 24, 88, hx + side * 3, hy + 2, 6.5, 5.2), ellipse(x, y, hx, hy, 6.8, 5.8), 2)
    cv.shape(arm, [("white", "shade", "deep")], depth=6.5, cuts=(-0.05, -0.5))
    for k in (-2, 1):
        for t in (0, 1):
            cv.dot(MID + round(hx) - side * (4 - t), round(hy) + k, "deep")
    put(px, cv.px, 0, 0)


def scene(pose=None, cup=(*CUP, 0.0), paws=HOLD, sparkle=0):
    px = np.full((SIZE, SIZE), C["blue"], np.uint8)
    # A sunburst like the one behind the trophy on the result card.
    a = np.arctan2(yy - 52, xx - MID + .5) + math.pi / 12
    px[np.floor(a / (math.pi / 6)).astype(int) % 2 == 0] = C["blue_lt"]
    figure = cat.draw(pose or cat.Pose()).px.copy()
    figure[:, :cat.CX - 26][92:, :] = 0      # no tail, it would only be a stub
    put(px, figure, MID - cat.CX, 38 - (cat.BASE - 66))
    if cup:
        x, foot, angle = cup
        art = trophy.draw(angle, kind="gold_cup").px
        put(px, art, MID + round(x) - trophy.PIVOT[0], round(foot) - trophy.FOOT - trophy.PIVOT[1])
    for side, spot in zip((-1, 1), paws):
        paw(px, side, spot)
    if sparkle:
        for x, y in ((14, 44), (66, 50), (60, 14)):
            arm = sparkle if (x + sparkle) % 2 else max(1, sparkle - 1)
            for i in range(-arm, arm + 1):
                px[y, x + i] = px[y + i, x] = C["white"]
    px[EDGE] = C["ink"]
    px[~TILE] = 0
    return px


def picture(px, size=SIZE):
    from pixelkit import RGBA
    return Image.fromarray(RGBA[px], "RGBA")


def sized(px, size):
    """Whole blocks where they nearly fill the size. The other Windows sizes are averaged from them."""
    image = picture(px)
    grown = SIZE * (size // SIZE)
    if grown < size * .9:
        big = image.resize((SIZE * 8, SIZE * 8), Image.NEAREST).convert("RGBa")
        return big.resize((size, size), Image.BOX).convert("RGBA")
    out = Image.new("RGBA", (size, size))
    out.paste(image.resize((grown, grown), Image.NEAREST), ((size - grown) // 2,) * 2)
    return out


def png(image):
    out = io.BytesIO()
    image.save(out, "PNG")
    return out.getvalue()


def mix(a, b, t):
    return tuple(p + (q - p) * t for p, q in zip(a, b))


def story():
    """The moving icon, 20 frames a second. It ends where it begins."""
    P = cat.Pose
    out = []
    add = lambda n=1, **kw: out.extend([scene(**kw)] * n)
    add(16)
    add(3, pose=P(eyes="shut"))
    add(10)
    for i in range(12):                      # an idea
        t = min(1, i / 6)
        add(pose=P(eyes="smug", mouth="smirk", look_x=3 * t, tilt=.06 * t))
    for i in range(12):                      # the push, slow at first
        t = (i / 11) ** 2
        spot = (17 * t, CUP[1] - 14 * t, .32 * t)
        add(pose=P(eyes="smug", mouth="smirk", look_x=3, tilt=.06 + .05 * t), cup=spot, paws=(mix(HOLD[0], (5, 66), t), mix(HOLD[1], REST[1], min(1, t * 1.6))))
    for i in range(13):                      # over it goes
        t = i / 12
        add(pose=P(eyes="stare", mouth="o", look_x=3, look_y=2 * t), cup=(17 + 22 * t, CUP[1] - 14 - 14 * t + 74 * t * t, .32 + 2.6 * t), paws=(mix((5, 66), REST[0], max(0, t * 2 - 1)), REST[1]))
    add(10, pose=P(eyes="stare", mouth="flat", look_y=2), cup=None, paws=REST)
    for i in range(18):                      # nobody saw that
        add(pose=P(look_x=-3 if i < 9 else 3, look_y=-3, mouth="o" if i % 6 < 4 else "flat", head_y=-(i // 3 % 2)), cup=None, paws=REST)
    add(7, pose=P(eyes="half", mouth="calm"), cup=None, paws=REST)
    for i in range(16):                      # it comes back
        t = i / 15
        foot = 125 - 32 * t - 175 * t * (1 - t)      # thrown up from below, and down into the paws
        add(pose=P(eyes="stare", mouth="o", look_y=-3 if .2 < t < .8 else 1), cup=(-30 * (1 - t), foot, -2 * math.pi * (1 - t)),
            paws=tuple(mix(r, (h[0] * 1.3, h[1] - 4), min(1, t * 1.5)) for r, h in zip(REST, HOLD)))
    for i, dip in enumerate((2, 3, 2, 1, 0, 0)):
        add(pose=P(eyes="glad", squash=.02 * dip, head_y=dip), cup=(0, CUP[1] + dip, 0), paws=tuple((x, y + dip) for x, y in HOLD), sparkle=(0, 1, 2, 3, 3, 2)[i])
    for i in range(20):
        sway = math.sin(math.tau * i / 10)
        add(pose=P(eyes="glad", tilt=.05 * sway), cup=(1.5 * sway, CUP[1], .06 * sway), paws=tuple((x + 1.5 * sway, y) for x, y in HOLD), sparkle=(3, 2, 1, 0, 0, 0, 1, 2, 3, 2)[i % 10])
    return out


def gif(frames, file, scale=6):
    """Exact palette colours, and number 0 stays clear."""
    from pixelkit import RGBA
    colours = [255, 0, 255] + [int(v) for c in RGBA[1:] for v in c[:3]]
    kept = []
    for px in frames:
        if kept and np.array_equal(kept[-1][0], px):
            kept[-1][1] += 50
        else:
            kept.append([px, 50])
    images = []
    for px, _ in kept:
        im = Image.fromarray(px.repeat(scale, 0).repeat(scale, 1), "P")
        im.putpalette(colours)
        images.append(im)
    images[0].save(file, save_all=True, append_images=images[1:], duration=[d for _, d in kept], loop=0, transparency=0, disposal=2, optimize=False)


if __name__ == "__main__":
    icon = scene()
    (ROOT / "public/icon.png").write_bytes(png(sized(icon, 320)))
    home = Image.new("RGBA", (180, 180), PALETTE["blue"])                 # an iPhone cuts the corners itself, and turns clear ones black
    home.alpha_composite(sized(np.where((icon == 0) | EDGE, C["blue"], icon), 180))
    (ROOT / "public/icon-phone.png").write_bytes(png(home.convert("RGB")))
    sizes = [16, 24, 32, 48, 64, 128, 256]
    pictures = [png(sized(icon, size)) for size in sizes]
    top, offset = struct.pack("<HHH", 0, 1, len(sizes)), 6 + 16 * len(sizes)
    for size, data in zip(sizes, pictures):
        top += struct.pack("<BBBBHHII", size % 256, size % 256, 0, 0, 1, 32, len(data), offset)
        offset += len(data)
    (ROOT / "booth/trophy-cat.ico").write_bytes(top + b"".join(pictures))
    (ROOT / "booth/trophy-cat.png").write_bytes(pictures[-1])
    # A Mac wants its own container, and each size has a fixed name in it.
    parts = b""
    for name, size in (("ic11", 32), ("ic12", 64), ("ic07", 128), ("ic08", 256), ("ic09", 512), ("ic10", 1024)):
        data = png(sized(icon, size))
        parts += name.encode() + struct.pack(">I", len(data) + 8) + data
    (ROOT / "booth/trophy-cat.icns").write_bytes(b"icns" + struct.pack(">I", len(parts) + 8) + parts)
    gif(story(), ROOT / "docs/media/icon.gif")
