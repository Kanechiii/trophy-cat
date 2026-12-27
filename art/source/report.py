"""Puts the title and the sky of the landing page together as the picture above the event report. Run after build.py: python report.py"""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SPRITES = ROOT / "public" / "assets" / "sprites"
# From the blue at the top down to where the clouds are all white, so the picture ends in the white of the paper.
SKY = (0, 98, 480, 232)
TITLE_AT = (41, 4)
# Drawn larger here, because PDF readers blur small pictures when they enlarge them.
SCALE = 4


def frame(sheet, name):
    index = json.loads((SPRITES / f"{sheet}.json").read_text())
    f = next(f["frame"] for f in index["frames"] if f["filename"] == name)
    return Image.open(SPRITES / f"{sheet}.png").convert("RGBA").crop((f["x"], f["y"], f["x"] + f["w"], f["y"] + f["h"]))


picture = Image.open(SPRITES / "landing_sky.png").convert("RGBA").crop(SKY)
title = frame("title", "idle_0")
picture.alpha_composite(title, TITLE_AT)
large = picture.convert("RGB").resize((picture.width * SCALE, picture.height * SCALE), Image.NEAREST)
large.quantize(64, dither=Image.Dither.NONE).save(ROOT / "booth" / "report.png", optimize=True)
