"""Draws every frame, checks it, and writes the sheets. Run: python build.py"""
import json, math, sys
from concurrent.futures import ProcessPoolExecutor
from dataclasses import fields, replace
from pathlib import Path
import numpy as np
from PIL import Image
import cat, distractions, extras, places, signs, trophy
from click_check import CATCH_RADIUS, EARLY, NEAR_MISS, TRAIL
from cat import Pose
from pixelkit import C, RGBA
import arena, aura, birds, board, bold, front, landing, loading, ruins, stages, takehome

OUT = Path(__file__).resolve().parents[2] / "public" / "assets" / "sprites"
FPS = 20
TAU = math.tau
ease = lambda q: q * q * (3 - 2 * q)
NUM = [f.name for f in fields(Pose) if f.name not in ("eyes", "mouth", "side", "boss")]


def play(keys, n, **fixed):
    """keys: (frame, {pose values}). Numbers ease between keys, faces switch on the key."""
    out, state, track = [], Pose(**fixed), []
    for f, change in keys:
        state = replace(state, **change)
        track.append((f, state))
    for i in range(n):
        a = [k for k in track if k[0] <= i][-1]
        later = [k for k in track if k[0] > i]
        p = a[1]
        if later:
            q = ease((i - a[0]) / (later[0][0] - a[0]))
            p = replace(p, **{k: getattr(p, k) + (getattr(later[0][1], k) - getattr(p, k)) * q for k in NUM})
        out.append(p)
    return out


def idle():
    n, out = 48, []
    for i in range(n):
        t = i / n
        eyes = {30: "half", 31: "shut", 32: "shut", 33: "half"}.get(i, "open")
        twitch = {9: .25, 10: .5, 11: .15, 12: .4, 13: .1}.get(i, 0)
        look = ease(min(1, max(0, (i - 14) / 3))) * (1 - ease(min(1, max(0, (i - 31) / 2))))
        out.append(Pose(tail=TAU * t, breath=math.sin(TAU * t * 2), squash=0.012 * math.sin(TAU * t * 2 + 2.6),
                        head_x=0.7 * math.sin(TAU * t), ear_r=twitch, eyes=eyes, look_x=-2 * look))
    return out


def reach(s):
    return play([(0, {}), (2, dict(look_x=2 * s, head_x=s, squash=.05, tail_side=s if s > 0 else .45)),
                 (4, dict(eyes="stare", mouth="flat", look_x=2 * s, squash=.06, reach=.35, lift=5, tail_side=s, tail_amp=.6)),
                 (7, dict(reach=1.05, lift=2, lean=4 * s, squash=-.02, head_x=2 * s)),
                 (9, dict(reach=1.0, lift=0, lean=3.4 * s))], 10, side=s)


def touch(s):
    """Same pose as the last frame of reach."""
    return dict(side=s, eyes="stare", mouth="flat", look_x=2 * s, reach=1.0, lean=3.4 * s, head_x=2 * s,
                squash=-.02, tail_side=s, tail_amp=.6)


def hold(s):
    n = 24
    out = []
    for i in range(n):
        t = i / n
        look = {True: 0.0, False: 2.0 * s}[6 <= i < 20]        # it turns to stare at the player
        out.append(replace(Pose(**touch(s)), look_x=look, tail=TAU * t, reach=1 + .035 * math.sin(TAU * t * 3),
                           breath=math.sin(TAU * t), tilt=.05 * s * math.sin(math.pi * t) ** 2))
    return out


def push(s):
    return play([(0, {}), (2, dict(reach=.72, lean=-1.5 * s, squash=.05, look_x=2 * s, eyes="cross", tail_amp=.6)),
                 (4, dict(reach=1.5, lean=9 * s, squash=-.04, head_x=4 * s, tail_amp=1.6, tail=1.2)),
                 (6, dict(reach=1.42, lean=8 * s, eyes="open", look_y=2, mouth="o", ear_l=.25, ear_r=.25, tail=2.2)),
                 (11, dict(look_y=3, tail=4.0)),
                 (15, dict(reach=.3, lift=3, lean=1 * s, head_x=0, squash=.05, look_y=0, ear_l=0, ear_r=0, mouth="smirk", eyes="glad",
                           look_x=0, tail_amp=1.3, tail_side=s if s > 0 else -.3)),
                 (17, dict(reach=0, lift=0, lean=0, squash=.07, tilt=.05 * s, tail_side=1)),
                 (19, dict(squash=-.015)), (24, dict(squash=0, tilt=0, tail=TAU, tail_amp=1.0)),
                 (25, dict(mouth="calm", eyes="half"))], 26, **touch(s))


def fake(s):
    return play([(0, {}), (2, dict(reach=.6, lift=4, lean=-2 * s, squash=.03, look_x=0)),
                 (4, dict(reach=0, lift=0, lean=0, head_x=0, squash=.07, eyes="smug", mouth="smirk", tail_side=s if s > 0 else -.2,
                          tail=1.4, tail_amp=1.4)),
                 (6, dict(squash=-.02, tilt=.09 * s, tail_side=1)), (8, dict(squash=0, tilt=.1 * s, tail=2.8)),
                 (18, dict(tail=5.4, tilt=.1 * s)), (21, dict(eyes="half", mouth="calm", tilt=0, tail=TAU, tail_amp=1.0))],
                22, **touch(s))


# ---------- moods: one sheet, faces the player ----------
ASLEEP = dict(squash=.27, head_y=6, eyes="shut", tail_curl=.75, tail_amp=.5)
DOZE = dict(squash=.10, head_y=4, eyes="shut", tail_amp=.6)


def nap():
    return [Pose(**{**ASLEEP, "squash": .27 + .022 * math.sin(TAU * i / 40), "head_y": 6 - .9 * math.sin(TAU * i / 40 - .5)},
                 tail=TAU * i / 40, ear_l={25: .4, 26: .6, 27: .2}.get(i, 0)) for i in range(40)]


def wake():
    return play([(0, {}), (3, dict(squash=.31, eyes="half")), (6, dict(squash=-.07, head_y=-2, eyes="open", mouth="o", tail_curl=1.0)),
                 (9, dict(squash=.05, head_y=0, eyes="shut", mouth="calm")), (10, dict(eyes="open")), (11, dict(squash=-.015, tail_amp=1.0)),
                 (13, dict(squash=0, tail=TAU))], 14, **ASLEEP)


def doze_off():
    return play([(0, dict(eyes="half")), (4, dict(squash=.05, head_y=2)), (6, dict(eyes="shut", head_y=5)), (8, dict(head_y=1, eyes="half")),
                 (11, dict(DOZE))], 12)


def doze():
    return [Pose(**{**DOZE, "head_y": 4 + .9 * math.sin(TAU * i / 24), "squash": .10 + .014 * math.sin(TAU * i / 24 + .6)}, tail=TAU * i / 24)
            for i in range(24)]


def offended():
    """A false click: it cannot believe you."""
    return play([(0, dict(eyes="stare", mouth="o")), (2, dict(squash=-.07, ear_l=.2, ear_r=.2, head_y=-2)),
                 (4, dict(squash=.05, head_y=1, eyes="cross", mouth="flat", ear_l=.85, ear_r=.85, tail_amp=1.6)),
                 (7, dict(squash=0, tilt=-.08, tail=2.4)), (15, dict(tail=5.0, tilt=-.08, look_x=0)),
                 (17, dict(eyes="half", look_x=-2)), (20, dict(ear_l=0, ear_r=0, tilt=0, look_x=0, head_y=0, tail=TAU, tail_amp=1.0, mouth="calm"))], 21)


def purr():
    return [Pose(eyes="glad", squash=.04 + .012 * math.sin(TAU * i / 8), head_x=1.6 * math.sin(TAU * i / 32), tilt=.09 * math.sin(TAU * i / 32),
                 tail=TAU * i / 32, tail_amp=1.4, ear_l=.12, ear_r=.12) for i in range(32)]


def boss_rise():
    return play([(0, dict(eyes="half")), (4, dict(squash=.12, eyes="shut", ear_l=.5, ear_r=.5)),
                 (7, dict(squash=-.10, eyes="stare", fluff=1, tail_lift=.55, tail_curl=.4, ear_l=.1, ear_r=.1, head_y=-2)),
                 (9, dict(squash=.05, eyes="cross", mouth="smirk", head_y=0)), (11, dict(BOSS))], 12)


BOSS = dict(eyes="cross", mouth="smirk", ear_l=.35, ear_r=.35, tail_lift=.45, tail_curl=.45, fluff=.8, tail_amp=1.3, squash=0, head_y=0)


def boss():
    return [Pose(**BOSS, tail=TAU * i / 24, breath=math.sin(TAU * i / 24), head_x=1.2 * math.sin(TAU * i / 24), look_x=round(1.6 * math.sin(TAU * i / 24)))
            for i in range(24)]


def arrive():
    return play([(0, dict(squash=-.08, ear_l=.5, ear_r=.5)), (2, dict(squash=.18, head_y=2)), (4, dict(squash=-.05, head_y=0, ear_l=0, ear_r=0)),
                 (6, dict(squash=.02)), (7, dict(squash=0))], 8)


def stomp():
    """One paw up and down, then the other one harder. The paws land on frames 6 and 14."""
    up = dict(eyes="stare", mouth="flat", tail_lift=.35, tail_amp=1.4)
    return play([(0, dict(side=1, **up)), (2, dict(reach=.45, lift=14, squash=.05, lean=-1)),
                 (4, dict(reach=.78, lift=26, squash=-.06, lean=-4, head_y=-2, head_x=-2, tilt=-.05, ear_l=.1, ear_r=.1)),
                 (5, dict(reach=.80, lift=29, squash=-.07)),
                 (6, dict(reach=.72, lift=-17, squash=.11, lean=2, head_y=3, head_x=1, tilt=.03, ear_l=.45, ear_r=.45)),
                 (7, dict(reach=.6, lift=-15, squash=.06, head_y=1)),
                 (8, dict(reach=0, lift=0, squash=.02, lean=0, head_y=0, head_x=0, tilt=0, ear_l=.1, ear_r=.1, side=-1, eyes="cross", mouth="smirk")),
                 (10, dict(reach=.55, lift=18, squash=-.04, lean=3)),
                 (12, dict(reach=.86, lift=30, squash=-.10, lean=5, head_y=-3, head_x=3, tilt=.07)),
                 (13, dict(reach=.88, lift=33, squash=-.10)),
                 (14, dict(reach=.80, lift=-17, squash=.17, lean=-2, head_y=5, head_x=-1, tilt=-.04, ear_l=.6, ear_r=.6, tail_lift=.1)),
                 (16, dict(reach=.6, lift=-15, squash=.05, head_y=1)),
                 (17, dict(reach=.3, lift=-4, squash=0)), (18, dict(reach=0, lift=0, squash=-.02, lean=0, head_y=0, head_x=0, tilt=0, ear_l=0, ear_r=0, eyes="glad", tail_lift=0)),
                 (19, dict(squash=0, tail_amp=1.0))], 20)


# ---------- tricks that have a side ----------
def tail_sweep(s):
    """Looks one way while the tail knocks a trophy off on side s."""
    t = -s                                             # tail_side: 1 is the left
    return play([(0, {}), (3, dict(tail_side=t, look_x=-2 * s, head_x=-2 * s, tilt=-.05 * s)),
                 (7, dict(tail_lift=.95, tail_curl=.5, squash=.05, lean=-2 * s, eyes="open")),
                 (10, dict(tail_lift=1.05, tail_curl=.5)),
                 (12, dict(tail_lift=.05, tail_curl=0, tail_amp=0, squash=-.03, lean=-4 * s)),
                 (14, dict(tail_lift=.12, tail_curl=.1, eyes="smug", mouth="smirk")),
                 (18, dict(tail_curl=.8, tail_lift=0, tail_amp=1.0, lean=0, squash=0)),
                 (22, dict(tail_side=1 if t > 0 else -.2, look_x=0, head_x=0)), (24, dict(tail_side=1, tilt=0)),
                 (25, dict(eyes="half", mouth="calm", tail_curl=1))], 26)


def nap_push(s):
    """Still asleep, says the face. The paw disagrees."""
    return play([(0, {}), (3, dict(reach=.35, lift=4)), (8, dict(reach=1.0, lift=0, lean=2 * s)), (11, dict(reach=.85)),
                 (13, dict(reach=1.5, lean=6 * s, squash=.04)), (16, dict(eyes="half", look_x=2 * s)), (18, dict(eyes="shut", look_x=0)),
                 (22, dict(reach=0, lean=0, squash=.10, tail=TAU))], 23, side=s, **DOZE)


def leap(s):
    """One long jump across the desk: down, off, stretched out in the air, and gathered up to land."""
    return [("run", phase, s) for phase in (.55, .72, .88, .95, 0.0, .02, .05, .12, .3, .5)]


def run(d):
    return [("run", i / 10, d) for i in range(10)]


# ---------- trophies and objects ----------
def trophies(kind, worn, gauze=False):
    k = dict(kind=kind, worn=worn, gauze=gauze)
    tall = kind in trophy.GRAND          # no room to hop inside the cell, the game moves them instead
    clips = {"still": [trophy.draw(**k)]}
    clips["wobble"] = []
    for i in range(12):
        a = .15 * math.sin(TAU * i / 12)
        clips["wobble"].append(trophy.draw(a, foot=1 if a > 0 else -1, **k) if abs(a) > 1e-6 else trophy.draw(**k))
    clips["tumble"] = [trophy.draw(TAU * i / 16, **k) for i in range(16)]
    clips["saved"] = []
    pop = [(.0, 0, True), (-.09, 2, True), (-.07, 4, False), (.03, 5, False), (.12, 2, False), (.05, 0, False), (-.03, 0, False), (0, 0, False),
           (0, 0, False), (0, 0, False)]
    spots = [(8, 18, 0), (55, 12, 1), (56, 41, 2), (9, 44, 3)]
    for i, (sq, up, fl) in enumerate(pop):
        cv = trophy.draw(squash=sq if sq > 0 or not tall else sq * .3, rise=0 if tall else up, flash=fl, **k)
        for x, y, d in spots:
            r = {0: 1, 1: 3, 2: 5, 3: 3, 4: 1, 5: 0}.get(i - d)
            if r is not None:
                trophy.star(cv, x, y, r)
        clips["saved"].append(cv)
    clips["broken"] = trophy.shatter(kind, worn=worn, gauze=gauze)
    return clips


def save(name, numbers):
    """Palette numbers instead of full colours: the same pixels in a much smaller file. Colour 0 is clear."""
    small = Image.fromarray(numbers, "P")
    small.putpalette(RGBA[:, :3].tobytes())
    small.save(OUT / f"{name}.png", transparency=0, optimize=True)


def pack(pictures, longest=2048):
    """Finds a place for every picture without its empty edges. The same picture is stored once. Memory at the booth is what counts, not only the file."""
    boxes, places, seen = [], [], {}
    for px in pictures:
        ys, xs = np.nonzero(px.any(1))[0], np.nonzero(px.any(0))[0]
        x, y, w, h = (xs[0], ys[0], xs[-1] - xs[0] + 1, ys[-1] - ys[0] + 1) if len(xs) else (0, 0, 1, 1)
        boxes.append(tuple(int(v) for v in (x, y, w, h)))
    order = sorted(range(len(boxes)), key=lambda n: (-boxes[n][3], -boxes[n][2], n))
    widest = max(b[2] for b in boxes)
    best = None
    for width in range(max(64, -(-widest // 16) * 16), longest + 1, 16):      # try every width and keep the smallest sheet
        at, x, y, high, seen = [None] * len(boxes), 0, 0, 0, {}
        for n in order:
            bx, by, w, h = boxes[n]
            key = (w, h, pictures[n][by:by + h, bx:bx + w].tobytes())
            if key in seen:
                at[n] = seen[key]
                continue
            if x + w > width:
                x, y, high = 0, y + high + 1, 0                                # one clear pixel between neighbours, so none shows up in another
            at[n] = seen[key] = (x, y)
            x, high = x + w + 1, max(high, h)
        size = (width, y + high)
        if size[1] <= longest and (best is None or size[0] * size[1] < best[0][0] * best[0][1]):
            best = (size, at)
    return best and (best[0], boxes, best[1])


def sheet(name, clips, w, h, cols, pivot, extra):
    frames = [(k, i, cv) for k, v in clips.items() for i, cv in enumerate(v)]
    grid = "order" in extra or "nine_slice_border" in extra          # letters and panels are read by their cells
    rows = -(-len(frames) // cols)
    meta = {"image": f"{name}.png", "cell": [w, h], "fps": extra.get("fps", FPS),
            "pivot_pixels_from_top_left": pivot, "clips": {}}
    if "trophy_x" in extra:
        meta["trophy_pivot_offset_x"] = extra["trophy_x"]   # where the pushed trophy should stand, from the cat pivot
    bad = []
    for n, (k, i, cv) in enumerate(frames):
        edge = cv.px[0].any() or cv.px[-1].any() or cv.px[:, 0].any() or cv.px[:, -1].any()
        if edge and not extra.get("to_edge"):
            bad.append(f"{name}: {k} {i} touches the cell edge")
        c = meta["clips"].setdefault(k, {"first": n, "frames": 0, "loop": k in extra["loops"]})
        c["frames"] += 1
        if k in extra.get("events", {}):
            c["events"] = extra["events"][k]
    for key in ("same_frames_as", "order", "nine_slice_border", "click_area", "worn_level", "worn_from_drops"):
        if key in extra:
            meta[key] = extra[key]
    for k in extra["loops"]:                        # a loop's last step must be no bigger than its other steps
        px = [c.px for c in clips[k]]
        steps = [int((p != q).sum()) for p, q in zip(px, px[1:] + px[:1])]
        if steps[-1] > 1.35 * max(steps[:-1]) + 12:
            bad.append(f"{name}: {k} jumps when it loops ({steps[-1]} against {max(steps[:-1])})")
    packed = None if grid else pack([cv.px for _, _, cv in frames])
    if packed:
        size, boxes, at = packed
    else:                                           # full pictures already fill their cells, so there is nothing to gain
        size, boxes, at = (cols * w, rows * h), [(0, 0, w, h)] * len(frames), [(n % cols * w, n // cols * h) for n in range(len(frames))]
    if max(size) > 2048:
        bad.append(f"{name}: larger than 2048")
    numbers = np.zeros((size[1], size[0]), np.uint8)
    for (_, _, cv), (bx, by, bw, bh), (x, y) in zip(frames, boxes, at):
        numbers[y:y + bh, x:x + bw] = cv.px[by:by + bh, bx:bx + bw]
    used = np.unique(numbers)
    if used.max() >= len(RGBA):
        bad.append(f"{name}: colours that are not in the palette")
    save(name, numbers)
    # Phaser atlas: named frames with positions, durations and pivots. The clip data travels in the same file.
    atlas = []
    for (k, i, _), (bx, by, bw, bh), (x, y) in zip(frames, boxes, at):
        f = {"filename": f"{k}_{i}", "frame": {"x": x, "y": y, "w": bw, "h": bh}, "rotated": False, "trimmed": (bw, bh) != (w, h),
             "sourceSize": {"w": w, "h": h}, "spriteSourceSize": {"x": bx, "y": by, "w": bw, "h": bh},
             "duration": 1000 // meta["fps"], "pivot": {"x": pivot[0] / w, "y": pivot[1] / h}}
        if "nine_slice_border" in extra:
            b = extra["nine_slice_border"]
            f["scale9Borders"] = {"x": b, "y": b, "w": w - 2 * b, "h": h - 2 * b}
        atlas.append(f)
    tags = [{"name": k, "from": c["first"], "to": c["first"] + c["frames"] - 1, "direction": "forward"} for k, c in meta["clips"].items()]
    head = json.dumps({**meta, "meta": {"image": f"{name}.png", "size": {"w": size[0], "h": size[1]}, "scale": "1", "frameTags": tags}}, indent=1)
    rows_text = ",\n  ".join(json.dumps(f, separators=(",", ":")) for f in atlas)
    (OUT / f"{name}.json").write_text(head[:-2] + ',\n "frames": [\n  ' + rows_text + "\n ]\n}\n")
    print(name, size, len(frames), "frames,", len(used) - 1, "colours,", "OK" if not bad else bad)
    return bad


def pose_frame(p, boss):
    return cat.draw_run(p[1], p[2], boss) if isinstance(p, tuple) else cat.draw(replace(p, boss=boss))


def cat_sheet(name, poses, loops, events=None, **more):
    boss = name.endswith("_boss")
    frames = {k: [pose_frame(p, boss) for p in v] for k, v in poses.items()}
    extra = {"loops": loops, "events": events or {}, **more}
    bad = sheet(name, frames, cat.W, cat.H, 12, [cat.CX, cat.BASE], extra)
    for cv in (c for v in frames.values() for c in v):
        cv.px = cv.eyes
        if not np.isin(cv.px, [C["blue"], C["red_dk"]]).any():          # closed eyes: both lids glow the same
            cv.px[cv.px > 0] = C["red" if boss else "sky"]
    return bad + sheet(name + "_eyes", frames, cat.W, cat.H, 12, [cat.CX, cat.BASE], {**extra, "same_frames_as": name})


def job(which):
    kind = which.removesuffix("_boss")                  # Boss Cat does everything the cat does, in its own look
    if kind in ("cat_right", "cat_left"):
        tag, s = kind[4:], 1 if kind == "cat_right" else -1
        poses = {"idle": idle()} if s > 0 else {}
        for fn in (reach, hold, push, fake):
            poses[f"{fn.__name__}_{tag}"] = fn(s)
        return cat_sheet(which, poses, (["idle"] if s > 0 else []) + [f"hold_{tag}"], {f"push_{tag}": {"trophy_leaves_shelf": 4}}, trophy_x=58 * s)
    if kind == "cat_moods":
        poses = {f.__name__: f() for f in (nap, wake, doze_off, doze, offended, purr, boss_rise, boss, arrive, stomp)}
        return cat_sheet(which, poses, ["nap", "doze", "purr", "boss"], {"stomp": {"first_paw": 6, "second_paw": 14}})
    if kind == "cat_tricks":
        poses, ev = {}, {}
        for tag, s in (("right", 1), ("left", -1)):
            poses[f"tail_{tag}"], ev[f"tail_{tag}"] = tail_sweep(s), {"trophy_leaves_shelf": 12}
            poses[f"nap_push_{tag}"], ev[f"nap_push_{tag}"] = nap_push(s), {"trophy_leaves_shelf": 13}
        for tag, s in (("right", 1), ("left", -1)):
            poses[f"run_{tag}"] = run(s)
        for tag, s in (("right", 1), ("left", -1)):
            poses[f"leap_{tag}"] = leap(s)
        return cat_sheet(which, poses, ["run_right", "run_left"], ev)
    if which.startswith("trophy_"):
        gauze = "_gauze" in which
        base, _, level = which.partition("_gauze" if gauze else "_worn")
        kind, worn = KINDS[base], int(level or 0)
        clips, bad = trophies(kind, worn, gauze), []
        if worn:                                        # a bandage may never change the outline, or it looks stuck on
            for k, clean in trophies(kind, 0).items():
                if k != "broken":
                    bad += [f"{which}: {k} {i} is not the shape of the clean trophy" for i, (p, q) in enumerate(zip(clips[k], clean)) if ((p.px > 0) != (q.px > 0)).any()]
        return bad + sheet(which, clips, 64, 64, 10, list(trophy.PIVOT),
                     {"loops": ["wobble", "tumble"], "click_area": CLICK, "worn_level": worn, "worn_from_drops": trophy.WORN_FROM})
    if which == "objects":
        bad = []
        for name, w, h, cols, clips, loops in board.sheets():
            bad += sheet(name, clips, w, h, cols, [w / 2, h / 2], {"loops": loops, "to_edge": True})
        for look in ("edge", *bold.POINT_LOOKS):
            bad += sheet(f"points_{look}", {look: bold.points(look)}, *bold.POINT_CELL, len(bold.POINT_CHARS), [0, 0], {"loops": [], "order": bold.POINT_CHARS, "to_edge": True})
        for name, w, h, cols, clips, loops in signs.combo_sheets():
            bad += sheet(name, clips, w, h, cols, [w / 2, h / 2], {"loops": loops})
        bad += sheet("page_clouds", {"left": [signs.corner(True)], "right": [signs.corner(False)]}, *signs.CORNER, 2, [0, 0], {"loops": [], "to_edge": True})
        bad += sheet("toy_mouse", {"still": [extras.mouse()], "wiggle": [extras.mouse(0, TAU * i / 8) for i in range(8)],
                                  "tumble": [extras.mouse(TAU * i / 16) for i in range(16)]}, 56, 56, 10, [28, 28], {"loops": ["wiggle", "tumble"], "click_area": {"catch_circle_radius": 28}})
        bad += sheet("glass", {"still": [extras.glass()], "tumble": [extras.glass(TAU * i / 16) for i in range(16)]}, 48, 48, 9, [24, 24], {"loops": ["tumble"], "click_area": {"catch_circle_radius": 20}})
        for name, clips, w, h, cols in distractions.sheets():
            bad += sheet(name, clips, w, h, cols, [w / 2, h / 2], {"loops": ["tumble"], "click_area": {"catch_circle_radius": 20}})
        bad += sheet("pops", distractions.pops(), 64, 64, 8, [32, 32], {"loops": []})
        bad += sheet("paper", {"sail": [distractions.paper(TAU * i / 16) for i in range(16)], "turn": [distractions.paper(TAU * i / 16, True) for i in range(16)], "flat": [distractions.paper_flat()]}, 40, 40, 11, [20, 20], {"loops": ["sail", "turn"], "fps": 14})
        bad += sheet("boom", {"out": distractions.boom()}, 128, 128, 5, [64, 64], {"loops": [], "fps": 20})
        bad += sheet("toy_fish", {"flop": [distractions.swimmer(i) for i in range(8)]}, 40, 36, 8, [20, 20], {"loops": ["flop"], "fps": 16})
        bad += sheet("splat", {"small": distractions.splat(38), "large": distractions.splat(62)}, *distractions.SPLAT, 4, [distractions.SPLAT[0] / 2, distractions.FLOOR], {"loops": [], "fps": 16})
        bad += sheet("drops", {"fall": distractions.drops()}, 16, 16, 3, [8, 8], {"loops": []})
        bad += sheet("wave", {"out": distractions.wave()}, *distractions.WAVE, 4, [distractions.WAVE[0] / 2, 24], {"loops": [], "to_edge": True, "fps": 18})
        bad += sheet("clock", {"tick": [extras.clock(0, i / 12) for i in range(12)], "ring": [extras.clock(.07 * (-1) ** i, i / 4, i + 1) for i in range(4)],
                               "tumble": [extras.clock(TAU * i / 16) for i in range(16)]}, 64, 64, 10, [32, 32], {"loops": ["tick", "ring", "tumble"], "click_area": {"catch_circle_radius": CATCH_RADIUS}})
        bad += sheet("effects", extras.effects(), 48, 48, 12, [24, 24], {"loops": ["zzz", "huff"]})
        bad += sheet("letters", {"ink": extras.letters("ink"), "white": extras.letters("white")}, 8, 10, len(extras.LETTERS), [0, 10],
                     {"loops": [], "order": "".join(extras.LETTERS)})
        bad += sheet("panels", {"white": [extras.panel("white", "shade")], "blue": [extras.panel("blue", "blue_dk")], "dark": [extras.panel("coal", "ink")], "red": [extras.panel("red", "red_dk")]},
                     24, 24, 4, [12, 12], {"loops": [], "nine_slice_border": 8, "to_edge": True})
        bad += sheet("sound", {w: [extras.sound_button(w)] for w in ("on", "off")}, 24, 24, 2, [12, 12], {"loops": [], "to_edge": True})
        bad += sheet("gear", {"still": [extras.gear_button()]}, 24, 24, 1, [12, 12], {"loops": [], "to_edge": True})
        bad += sheet("digits", {c: extras.digits(c) for c in ("ink", "red")}, 9, 13, 10, [4.5, 6.5], {"loops": []})
        bad += sheet("digits_small", {"ink": extras.small_digits("ink")}, 7, 11, 11, [3.5, 5.5], {"loops": []})
        return bad
    if which == "birds":
        return [b for name, w, h, cols, clips, loops in birds.sheets() for b in sheet(name, clips, w, h, cols, [w / 2, h / 2], {"loops": loops})]
    if which == "takehome":
        return [b for name, w, h, cols, clips, loops in takehome.sheets() for b in sheet(name, clips, w, h, cols, [w / 2, h / 2], {"loops": loops, "to_edge": True, "fps": 12 if loops else FPS})]
    if which in signs.SIGNS:
        return sheet(which, signs.clips(which), signs.W, signs.H, 4, [signs.W // 2, signs.H // 2], {"loops": ["hold"], "to_edge": True})
    if which == "landing":
        bad = []
        for look in bold.LOOKS:
            bad += sheet(f"bold_{look}", {look: bold.letters(look)}, 10, 15, len(extras.LETTERS), [0, 15], {"loops": [], "order": "".join(extras.LETTERS), "to_edge": True})
        for name, w, h, cols, clips, loops in landing.sheets():
            bad += sheet(name, clips, w, h, cols, [w / 2, h / 2], {"loops": loops})
        poses = [fn(1) for fn in (reach, hold, push, fake)]
        for name in ("help_show", "help_show_keys", "help_show_touch"):
            bad += sheet(name, {"loop": landing.help_show(poses, name.endswith("_keys"), name.endswith("_touch"))}, *landing.SHOW, 2048 // landing.SHOW[0], [landing.SHOW[0] / 2, landing.SHOW[1] / 2], {"loops": ["loop"], "to_edge": True, "fps": 15})
        bad += sheet("cursor", {"up": [landing.cursor(False)], "down": [landing.cursor(True)]}, 20, 22, 2, [landing.TIP, landing.TIP], {"loops": []})
        bad += sheet("finger", {"up": [landing.tap(False)], "down": [landing.tap(True)]}, 24, 26, 2, [landing.TIP + 5, landing.TIP], {"loops": []})
        bad += sheet("click_ring", {"out": landing.click_ring()}, 48, 48, 7, [24, 24], {"loops": [], "fps": 24})
        for name, keys in (("controls_mouse", False), ("controls_keys", True)):
            bad += sheet(name, {"loop": landing.controls_card(keys)}, *landing.CARD, 16, [landing.CARD[0] / 2, landing.CARD[1] / 2], {"loops": ["loop"], "to_edge": True, "fps": 15})
        for name, cv in landing.pictures():
            save(name, cv.px)
            solid = cv.px[:, :48] if name.endswith("_left") else cv.px[:, -48:] if name.endswith("_right") else cv.px
            if not solid.all():
                bad.append(f"{name}: has a hole")
        return bad
    if which == "stages":
        bad = []
        for name, cv in stages.pictures():
            save(name, cv.px)
            plain = np.array(Image.open(OUT / f"{name[:-3]}.png").convert("RGBA"))[..., 3] > 0
            if name.endswith("_m6"):                       # the ruins may open more of a wall, but not where the game repeats it
                if "_shelf" in name and not (cv.px[0, 31:410] > 0).all():
                    bad.append(f"{name}: a trophy has nothing to stand on")
                if "_wall" in name and ((((cv.px > 0) != plain)[:20].any() and "arena" not in name) or ((cv.px > 0) != plain)[254:].any()):
                    bad.append(f"{name}: broken where it repeats")
            elif "_shelf" not in name and ((cv.px > 0) != plain).any() and "_near" not in name:
                bad.append(f"{name}: its holes are not those of the plain picture")
            if name.startswith(("place_rooftop_back", "place_arena_back")) and (cv.px[:20] != cv.px[0, 0]).any():
                bad.append(f"{name}: its top rows repeat upwards, so they must be plain")
            if name.startswith("place_arena_wall") and (cv.px[6:64, 391:449] != places.PICTURES["place_arena_wall"]().px[6:64, 391:449]).any():
                bad.append(f"{name}: the board for the Cloud9 logo has changed")
        for name, w, h, cols, clips, loops in stages.sheets():
            bad += sheet(name, clips, w, h, cols, [0, 0], {"loops": loops, "to_edge": True})
        return bad
    if which in front.SHEETS:                          # the game picks the frames of `come` and `back` by how near the cat is
        clips = front.SHEETS[which]()
        return sheet(which, clips, front.W, front.H, 12, [front.CX, front.BASE], {"loops": [k for k in clips if k.startswith("watch_")]})
    if which == "marks":
        return [b for name, clips, w, h in front.marks() for b in sheet(name, clips, w, h, 12, [w / 2, h / 2], {"loops": [], "fps": 10})]
    if which == "final":
        (name, w, h, cols, clips, loops, pivot), = aura.sheets()
        bad = sheet(name, clips, w, h, cols, list(pivot), {"loops": loops, "to_edge": True})
        for name, w, h, cols, clips in arena.sheets():
            bad += sheet(name, clips, w, h, cols, [0, 0], {"loops": [k for k in clips if k != "gasp"], "to_edge": True})
        for name, w, h, cols, clips, loops in ruins.sheets():
            bad += sheet(name, clips, w, h, cols, [0, 0], {"loops": loops, "to_edge": True})
        return bad
    if which == "places":
        bad = []
        for name, draw in places.PICTURES.items():
            cv = draw()
            save(name, cv.px)
            if name.endswith("_back") and not cv.px.all():
                bad.append(f"{name}: has a hole")
            if name.endswith(("_wall", "_side")) and not cv.px[places.FLOOR:].all():
                bad.append(f"{name}: has a hole in the floor")
        for name, w, h, clips in places.living():
            bad += sheet(name, clips, w, h, 2048 // w if w > 64 else 12, [w // 2, h // 2] if w == 64 else [0, 0], {"loops": [k for k, v in clips.items() if len(v) > 1], "to_edge": True})
        return bad
    if which == "room":
        for n, cv in (("room_1_sky", extras.sky()), ("room_2_wall", extras.room()), ("room_3_shelf", extras.shelf())):
            cv.image().save(OUT / f"{n}.png")
        bad = sheet("clouds", {"small": [extras.cloud(0)], "large": [extras.cloud(1)]}, 64, 32, 2, [32, 16], {"loops": []})
        return bad + sheet("bunting", {"sway": [extras.bunting(i, 24) for i in range(24)]}, 480, 32, 4, [0, 0], {"loops": ["sway"], "to_edge": True})


# The same for every trophy, so no award is harder to save than another. Pixels, measured from the pivot.
CLICK = {"catch_circle_radius": CATCH_RADIUS, "catch_trail_seconds": TRAIL, "early_click_ignored_seconds": EARLY,
         "near_miss_forgiven_radius": NEAR_MISS,
         "standing_box": {"left": -16, "right": 16, "top": -22, "bottom": 22}}
KINDS = {"trophy_silver_cup": "cup", "trophy_star": "star", "trophy_yarn": "yarn", "trophy_fish": "fish", "trophy_gold_cup": "gold_cup",
         "trophy_winged_paw": "winged_paw", "trophy_statue": "statue", "trophy_cat_tree": "cat_tree", "trophy_grand_cup": "grand_cup"}
CATS = ["cat_moods", "cat_right", "cat_tricks", "cat_left"]
JOBS = CATS + [f"{name}_boss" for name in CATS] + [k + t for k in KINDS for t in [""] + [f"_{w}{n}" for w in ("worn", "gauze") for n in (1, 2, 3, 4)]] + ["objects", "room", "places", "final", *front.SHEETS, "marks", "landing", "birds", "takehome", *signs.SIGNS]

if __name__ == "__main__":
    with ProcessPoolExecutor() as pool:
        problems = [b for r in pool.map(job, JOBS) for b in r] + job("stages")      # last, as it compares with the plain places
    names = sorted(p.stem for p in OUT.glob("*.json") if p.stem != "sheets")
    (OUT / "sheets.json").write_text(json.dumps({"sheets": names, "pictures": ["room_1_sky", "room_2_wall", "room_3_shelf", *places.PICTURES, *landing.PICTURES, *stages.PICTURES]}, indent=1) + "\n")
    loading.build(OUT)                                 # last, as it is made of finished sheets
    print(f"{len(problems)} problems", *problems, sep="\n  ")
    sys.exit(1 if problems else 0)
