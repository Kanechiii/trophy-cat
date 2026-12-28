import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOARD, LOGO, showsLogo, type Sight } from '../src/art/cloud9';
import { onPage } from '../src/art/sharp';
import { fitView } from '../src/game/screen';

const file = readFileSync('third-party/cloud9/C9_Stacked_Color.png');
const arena: Sight = { place: 'arena', result: false, page: false, menu: false, landing: false, fading: false, asking: false };

it("is Cloud9's own file, unchanged", () => {
  const checksum = createHash('sha256').update(file).digest('hex');
  expect(readFileSync('third-party/cloud9/README.md', 'utf8')).toContain(checksum);
  expect(checksum).toBe('76b8330e48234722f7c343cc4cbaf13e891d4b02ab15d8ad6b067967e74c191e');
});

it('keeps clear space on every side of its board', () => {
  // The guidelines ask for the height of a letter in the word below the cloud, about an eighth of the logo.
  const [w, h] = [file.readUInt32BE(16), file.readUInt32BE(20)];
  const height = (LOGO.width * h) / w;
  const space = LOGO.width / 8;
  expect(LOGO.x - BOARD.x).toBeGreaterThanOrEqual(space);
  expect(LOGO.y - BOARD.y).toBeGreaterThanOrEqual(space);
  expect(BOARD.x + BOARD.width - LOGO.x - LOGO.width).toBeGreaterThanOrEqual(space);
  expect(BOARD.y + BOARD.height - LOGO.y - height).toBeGreaterThanOrEqual(space);
});

describe('when it shows', () => {
  it('shows in the arena', () => expect(showsLogo(arena)).toBe(true));
  it('stays out of the other places', () => expect(showsLogo({ ...arena, place: 'room' })).toBe(false));
  it.each(['result', 'page', 'menu', 'landing', 'fading', 'asking'] as const)('hides for: %s', (what) => expect(showsLogo({ ...arena, [what]: true })).toBe(false));
});

it.each([[960, 540, 1], [1340, 800, 1], [1920, 1080, 1.25], [700, 900, 1]])('stays on its board in a %i by %i window', (w, h, ratio) => {
  const view = fitView(w, h, ratio);
  const spot = onPage(LOGO, view);
  expect(spot.left / view.zoom + view.left).toBeCloseTo(LOGO.x);
  expect(spot.top / view.zoom + view.top).toBeCloseTo(LOGO.y);
  expect(spot.width / view.zoom).toBeCloseTo(LOGO.width);
});
