"""The loading screen's art in one small file that goes into the page itself, so it is there before anything else.
It holds finished pictures from the game's own sheets. Run it alone after a change to one of them: python loading.py"""
import json
from pathlib import Path
import numpy as np
from PIL import Image
import turn

HERE = Path(__file__).resolve().parents[2]
TO = HERE / "src" / "loading"
# sheet, clip, and which frames. The names on the left are used in screen.js and turn.js.
FRAMES = {
    "run": ("cat_tricks", "run_right", range(10)),
    "leap": ("cat_tricks", "leap_right", range(10)),
    "cup": ("trophy_gold_cup", "wobble", range(12)),
    "puff": ("puff", "float", range(0, 24, 3)),
    "dust": ("effects", "dust", None),
    "sparkle": ("effects", "sparkle", None),
}
PICTURES = {"sky": "landing_sky", "cover": "cover_front", "cover_left": "cover_front_left", "cover_right": "cover_front_right"}
WORDS = "LOADING 0123456789%" + turn.WORDS


def build(folder):
    parts, order = [], []                                             # (name, picture in palette numbers, x and y from the pivot)
    palette = None

    def read(name):
        nonlocal palette
        image = Image.open(folder / f"{name}.png")
        assert image.mode == "P", f"{name} has no palette"
        palette = palette or image.getpalette()
        return np.array(image)

    for name, picture in PICTURES.items():
        parts.append((name, read(picture), 0, 0))
    for name, (sheet, clip, wanted) in FRAMES.items():
        data, px = json.loads((folder / f"{sheet}.json").read_text()), read(sheet)
        named = {f["filename"]: f for f in data["frames"]}
        for i, n in enumerate(range(data["clips"][clip]["frames"]) if wanted is None else wanted):
            f = named[f"{clip}_{n}"]
            r, at, pivot = f["frame"], f["spriteSourceSize"], data["pivot_pixels_from_top_left"]
            parts.append((f"{name}_{i}", px[r["y"]:r["y"] + r["h"], r["x"]:r["x"] + r["w"]], int(at["x"] - pivot[0]), int(at["y"] - pivot[1])))
    data, px = json.loads((folder / "bold_white.json").read_text()), read("bold_white")
    w, h = data["cell"]
    for letter in sorted(set(WORDS) - {" "}):
        n = data["order"].index(letter)
        parts.append((f"letter_{letter}", px[:h, n * w:(n + 1) * w], 0, 0))

    for i, cv in enumerate(turn.frames()):                               # for phones that are held upright, see turn.js
        parts.append((f"turn_{i}", cv.px, -(turn.SIZE // 2), -(turn.SIZE // 2)))

    # Rows from the tallest to the lowest, with one clear pixel between two pictures.
    wide, x, y, high, spots = 960, 0, 0, 0, {}
    for name, art, dx, dy in sorted(parts, key=lambda p: (-p[1].shape[0], -p[1].shape[1], p[0])):
        h, w = art.shape
        if x + w > wide:
            x, y, high = 0, y + high + 1, 0
        spots[name] = [x, y, w, h, dx, dy]
        order.append((art, x, y))
        x, high = x + w + 1, max(high, h)
    sheet = np.zeros((y + high, wide), np.uint8)
    for art, x, y in order:
        sheet[y:y + art.shape[0], x:x + art.shape[1]] = art
    out = Image.fromarray(sheet, "P")
    out.putpalette(palette)
    TO.mkdir(exist_ok=True)
    out.save(TO / "art.png", transparency=0, optimize=True)
    (TO / "art.json").write_text(json.dumps(spots, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    build(HERE / "public" / "assets" / "sprites")
