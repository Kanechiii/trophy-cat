"""Cuts one picture of each asset out of the sheets for the tables in README.md, and lines up the six places for art/README.md.
Run after build.py: python readme.py"""
import json
from functools import lru_cache
from pathlib import Path
from PIL import Image, ImageChops

from pixelkit import PALETTE

ROOT = Path(__file__).resolve().parents[2]
SPRITES = ROOT / "public" / "assets" / "sprites"
OUT = ROOT / "docs" / "media" / "assets"
SHELF_Y, TROPHY_Y = 166, 144
SLOTS = [240 + 58 * i for i in range(-3, 4)]
# Every picture is saved at twice the size it has in the README, so it stays sharp on dense screens.
DENSE = 2
MARGIN = 8
LOWEST = 56
# The last of the TINTS in src/art/places.ts, for whatever drifts past.
RED_ALERT = "#e0606c"


def points(text):
    """The numbers for points: a dark edge, and the gold number on top of it."""
    order = json.loads((SPRITES / "points_gold.json").read_text())["order"]
    return [(f"points_{look}", f"{look}_{order.index(c)}", i * 9, 0) for look in ("edge", "gold") for i, c in enumerate(text)]


# name: (screen pixels for each game pixel, half a one for what is as wide as the game, width in the README, background, parts).
# A part is a sheet, a frame, and how far its pivot is from the pivot of the first one.
CAT, SMALL, WIDE = 160, 144, 328
ASSETS = {
    "cat-idle": (1, CAT, "frost", [("cat_right", "idle_0", 0, 0)]),
    "cat-push": (1, CAT, "frost", [("cat_right", "push_right_3", 0, 0), ("trophy_star", "wobble_3", 56, -22)]),
    "cat-bluff": (1, CAT, "frost", [("cat_right", "fake_right_12", 0, 0)]),
    "cat-tail": (1, CAT, "frost", [("cat_tricks", "tail_right_14", 0, 0)]),
    "cat-leap": (1, CAT, "frost", [("cat_tricks", "leap_right_4", 0, 0)]),
    "cat-stomp": (1, CAT, "coal", [("boss_aura", "burn_0", 0, 0), ("cat_moods_boss", "stomp_13", 0, 0)]),
    "cat-nap": (1, CAT, "frost", [("cat_moods", "nap_0", 0, 0)]),
    "cat-front": (1, CAT, "frost", [("cat_front", "come_4", 0, 0)]),
    "cat-offended": (1, CAT, "frost", [("cat_moods", "offended_12", 0, 0)]),
    "cat-eyes": (1, CAT, "ink", [("cat_right_eyes", "idle_0", 0, 0)]),
    "cat-boss": (1, CAT, "coal", [("boss_aura", "burn_0", 0, 0), ("cat_moods_boss", "boss_0", 0, 0)]),
    **{f"trophy-{kind.replace('_', '-')}": (2, SMALL, "frost", [(f"trophy_{kind}", "still_0", 0, 0)])
       for kind in ("silver_cup", "star", "yarn", "fish", "winged_paw", "statue", "grand_cup", "cat_tree")},
    "trophy-golden": (2, SMALL, "coal", [("trophy_gold_cup", "still_0", 0, 0), ("effects", "sparkle_2", 15, -17)]),
    "trophy-plasters": (2, SMALL, "frost", [("trophy_silver_cup_worn3", "still_0", 0, 0)]),
    "trophy-gauze": (2, SMALL, "frost", [("trophy_star_gauze3", "still_0", 0, 0)]),
    "clock": (2, SMALL, "frost", [("clock", "tick_0", 0, 0), ("digits", "ink_4", -4, 0), ("digits", "ink_3", 4, 0)]),
    "toy-mouse": (2, SMALL, "frost", [("toy_mouse", "still_0", 0, 0)]),
    "yarn": (2, SMALL, "frost", [("yarn", "still_0", 0, 0)]),
    "glass": (2, SMALL, "frost", [("glass", "still_0", 0, 0)]),
    "cactus": (2, SMALL, "frost", [("cactus", "still_0", 0, 0)]),
    "fishbowl": (2, SMALL, "frost", [("fishbowl", "still_0", 0, 0)]),
    "papers": (2, SMALL, "frost", [("papers", "still_0", 0, 0)]),
    "alarm": (2, SMALL, "frost", [("alarm", "tumble_0", 0, 0)]),
    "cardboard": (2, SMALL, "frost", [("cardboard", "still_0", 0, 0)]),
    "sign": (1, WIDE, "navy", [("sign_boss", "hold_0", 0, 0)]),
    "combo": (2, WIDE, "navy", [("combo", "hold_gold_0", 0, 0), ("combo_digits", "gold_2", 42, -5), ("combo_digits", "gold_7", 56, -6)]),
    "catch-ring": (2, WIDE, "navy", [("effects", "catch_ring_2", 0, 0), ("trophy_star", "tumble_2", 0, 0)]),
    "landing-mark": (2, WIDE, "blue", [("effects", "landing_mark_1", 0, 0), ("effects", "landing_mark_3", 34, 0), ("effects", "landing_mark_5", 72, 0)]),
    "splash": (1, WIDE, "blue", [("splat", "large_3", 0, 0)]),
    "prickles": (1, WIDE, "navy", [("boom", "out_3", 0, 0)]),
    "toy-fish": (2, WIDE, "blue", [("toy_fish", "flop_0", 0, 0), ("toy_fish", "flop_2", 36, 0)]),
    "feelings": (2, WIDE, "navy", [("effects", "hearts_9", 0, 0), ("effects", "huff_3", 36, 0), ("effects", "zzz_4", 68, 0)]),
    "title": (1, WIDE, "blue", [("title", "idle_0", 0, 0)]),
    "buttons": (1, WIDE, "blue", [("menu_play", "idle_0", 0, 0), ("menu_help", "idle_0", 96, 0)]),
    "corner-buttons": (2, WIDE, "blue", [("gear", "still_0", 0, 0), ("sound", "on_0", 32, 0)]),
    "birds": (2, WIDE, "blue", [("bird_blue", "fly_right_4", 0, 0), ("bird_pink", "fly_right_9", 38, 4), ("bird_pink", "flee_left_0", 84, 0)]),
    "cursor": (2, WIDE, "blue", [("click_ring", "out_3", 0, 0), ("cursor", "down_0", 0, 0)]),
    "finger": (2, WIDE, "navy", [("click_ring", "out_3", 0, 0), ("finger", "down_0", 0, 0)]),
    "card": (1, WIDE, "blue", [("card", "still_gold_0", 0, 0), ("medals", "gold_0", -56, 0)]),
    "take-home": (1, WIDE, "blue", [("take_home_phone", "loop_4", 0, 0), ("take_home_phone", "loop_17", 66, 0), ("take_home_phone", "loop_21", 132, 0)]),
    "medals": (2, WIDE, "blue", [("medals", "gold_0", 0, 0), ("medals", "silver_0", 30, 0), ("medals", "bronze_0", 60, 0)]),
    "paws": (2, WIDE, "white", [("icons", f"paw_{'on' if i < 4 else 'off'}_0", i * 17, 0) for i in range(5)]),
    "goal": (1, WIDE, "blue", [("goal_bar_small", "still_0", 0, 0)]),
    "controls": (1, WIDE, "blue", [("controls_mouse", "loop_0", 0, 0), ("controls_keys", "loop_0", 108, 0)]),
    "points": (2, WIDE, "navy", points("+2,679")),
}

# From the back to the front, with what drifts past where src/art/places.ts starts it.
PLACES = {
    "room": (["room_1_sky"], [("clouds", "large_0", 74, 70), ("clouds", "small_0", 124, 100), ("clouds", "large_0", 366, 70), ("clouds", "small_0", 416, 100)], "room_2_wall", ("bunting", "sway_0"), "room_3_shelf"),
    "aquarium": (["place_aquarium_back"], [("place_aquarium_sea", "whale_0", 90, 82), ("place_aquarium_sea", "school_0", 330, 58), ("place_aquarium_sea", "jelly_0", 410, 96)], "place_aquarium_wall", ("place_aquarium_top", "sway_0"), "place_aquarium_shelf"),
    "rooftop": (["place_rooftop_back"], [("place_rooftop_sky", "cloud_0", 70, 62), ("place_rooftop_sky", "cloud_0", 380, 74), ("place_rooftop_sky", "balloon_0", 160, 74), ("place_rooftop_sky", "birds_0", 290, 60)], "place_rooftop_wall", ("place_rooftop_top", "sway_0"), "place_rooftop_shelf"),
    "space": (["place_space_back"], [("place_space_sky", "satellite_0", 190, 56), ("place_space_sky", "rocket_0", 290, 96), ("place_space_sky", "rock_0", 50, 92)], "place_space_wall", ("place_space_top", "sway_0"), "place_space_shelf"),
    "train": (["place_train_back", "place_train_near"], [], "place_train_wall", ("place_train_top", "sway_0"), "place_train_shelf"),
    "arena": (["place_arena_back"], [], "place_arena_wall", ("place_arena_top", "sway_0"), "place_arena_shelf"),
}


@lru_cache
def sheet(name):
    index = json.loads((SPRITES / f"{name}.json").read_text())
    return index, Image.open(SPRITES / f"{name}.png").convert("RGBA")


def picture(name):
    return Image.open(SPRITES / f"{name}.png").convert("RGBA")


def put(canvas, name, frame, x, y):
    """Draws a frame with its pivot at x, y."""
    index, image = sheet(name)
    f = next(f for f in index["frames"] if f["filename"] == frame)
    box, inset, pivot = f["frame"], f["spriteSourceSize"], index["pivot_pixels_from_top_left"]
    cut = image.crop((box["x"], box["y"], box["x"] + box["w"], box["y"] + box["h"]))
    canvas.alpha_composite(cut, (round(x - pivot[0] + inset["x"]), round(y - pivot[1] + inset["y"])))


def tile(scale, width, background, parts):
    canvas = Image.new("RGBA", (800, 400))
    for name, frame, x, y in parts:
        put(canvas, name, frame, 300 + x, 200 + y)
    drawing = canvas.crop(canvas.getbbox())
    w, h = int(width / scale), int(max(LOWEST, drawing.height * scale + 2 * MARGIN) / scale)
    if drawing.width > w:
        raise SystemExit(f"{parts[0]} is {drawing.width} wide, and the tile only {w}")
    result = Image.new("RGBA", (w, h), PALETTE[background])
    result.alpha_composite(drawing, ((w - drawing.width) // 2, (h - drawing.height) // 2))
    # The corners are cut like the panels in the game.
    for x in (0, w - 1):
        for y in (0, h - 1):
            result.putpixel((x, y), (0, 0, 0, 0))
    return enlarge(result, int(scale * DENSE))


def save(image, path):
    image.quantize(64, dither=Image.Dither.NONE).save(path, optimize=True)


def enlarge(image, times):
    return image.resize((image.width * times, image.height * times), Image.NEAREST)


def place(name, ruined=False):
    """A place as a round begins, or with Boss Cat in what the finale leaves of it."""
    backs, drifters, wall, top, shelf = PLACES[name]
    last = "_m6" if ruined else ""
    scene = Image.new("RGBA", (480, 270))
    for back in backs:
        scene.alpha_composite(picture(back + last))
    drifting = Image.new("RGBA", scene.size)
    for part in drifters:
        put(drifting, *part)
    scene.alpha_composite(ImageChops.multiply(drifting, Image.new("RGBA", scene.size, RED_ALERT)) if ruined else drifting)
    if name == "arena":
        put_strip(scene, "place_arena_crowd", "cheer_3", 14)
    scene.alpha_composite(picture(wall + last))
    if name == "arena":
        put_strip(scene, "place_arena_teams", "cheer_3", 51)
    put_strip(scene, *top, 0)
    scene.alpha_composite(picture(shelf + last), (20, SHELF_Y - 1))
    for x, kind in zip(SLOTS, ("silver_cup", "winged_paw", "star", None, "statue", "yarn", "fish")):
        if kind:
            put(scene, f"trophy_{kind}", "still_0", x, TROPHY_Y)
    if ruined:
        put(scene, "boss_aura", "surge_0", SLOTS[3], SHELF_Y)
    put(scene, *(("cat_moods_boss", "boss_0") if ruined else ("cat_right", "idle_0")), SLOTS[3], SHELF_Y)
    return scene


def put_strip(scene, name, frame, y):
    pivot = sheet(name)[0]["pivot_pixels_from_top_left"]
    put(scene, name, frame, pivot[0], y + pivot[1])


OUT.mkdir(parents=True, exist_ok=True)
for name, spec in ASSETS.items():
    save(tile(*spec), OUT / f"{name}.png")
together = Image.new("RGBA", (960, 810))
for i, name in enumerate(PLACES):
    scene = place(name)
    together.paste(scene, (i % 2 * 480, i // 2 * 270))
    save(scene.convert("RGB"), OUT / f"place-{name}.png")
save(place("rooftop", ruined=True).convert("RGB"), OUT / "place-ruins.png")
save(together.convert("RGB"), ROOT / "art" / "places.png")
