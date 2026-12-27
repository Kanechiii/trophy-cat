"""Makes the app's icon from the finished cat: python art/source/icon.py (needs Pillow)."""
import io, json, struct
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SPRITES = ROOT / 'public/assets/sprites'
SIZE = 64
BLUE, INK = (0, 174, 239, 255), (4, 18, 28, 255)

frame = json.loads((SPRITES / 'cat_left.json').read_text())['frames']
frame = (frame['reach_left_0'] if isinstance(frame, dict) else next(f for f in frame if f['filename'] == 'reach_left_0'))['frame']
sheet = Image.open(SPRITES / 'cat_left.png').convert('RGBA')
# The head and the collar, without the tail.
left, top = frame['x'] + 33, frame['y']
head = sheet.crop((left, top, left + SIZE, top + 60))

icon = Image.new('RGBA', (SIZE, SIZE), BLUE)
icon.alpha_composite(head, (0, 4))
# An ink outline with stepped corners, like the panels in the game.
steps = [6, 4, 3, 2, 1, 1]
def outside(x, y):
    row = min(y, SIZE - 1 - y)
    return min(x, SIZE - 1 - x) < (steps[row] if row < len(steps) else 0)
for y in range(SIZE):
    for x in range(SIZE):
        if outside(x, y):
            icon.putpixel((x, y), (0, 0, 0, 0))
edge = [(x, y) for y in range(SIZE) for x in range(SIZE) if not outside(x, y)
        and any(not (0 <= a < SIZE and 0 <= b < SIZE) or outside(a, b) for a, b in ((x-1, y), (x+1, y), (x, y-1), (x, y+1)))]
for spot in edge:
    icon.putpixel(spot, INK)

def png(size):
    # Whole blocks when it grows. Only the small Windows sizes have to be averaged.
    out = io.BytesIO()
    icon.resize((size, size), Image.NEAREST if size % SIZE == 0 else Image.BOX).save(out, 'PNG')
    return out.getvalue()

(ROOT / 'public/icon.png').write_bytes(png(256))
sizes = [16, 24, 32, 48, 64, 128, 256]
pictures = [png(size) for size in sizes]
head_bytes, offset = struct.pack('<HHH', 0, 1, len(sizes)), 6 + 16 * len(sizes)
for size, data in zip(sizes, pictures):
    head_bytes += struct.pack('<BBBBHHII', size % 256, size % 256, 0, 0, 1, 32, len(data), offset)
    offset += len(data)
(ROOT / 'booth/trophy-cat.ico').write_bytes(head_bytes + b''.join(pictures))
