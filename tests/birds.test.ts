import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { FLEE, OUTSIDE, SWAY, fly, isAway, startBirds, startle, type Bird } from '../src/game/birds';
import { TITLE } from '../src/art/landing';

const [LEFT, RIGHT] = [-20, 500];
const after = (bird: Bird, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) bird = fly(bird, 1 / 60, LEFT, RIGHT);
  return bird;
};

it('shows birds of both looks at once, flying both ways, and none of them on the title', () => {
  const birds = startBirds();
  expect(new Set(birds.map(({ look }) => look)).size).toBe(2);
  expect(new Set(birds.map(({ side }) => side)).size).toBe(2);
  expect(birds.filter(({ x }) => x > 0 && x < 480).length).toBeGreaterThanOrEqual(3);
  for (const { x } of birds) expect(Math.abs(x - TITLE.x)).toBeGreaterThan(110);
});

it('keeps every bird in the sky, and brings it back on the other side', () => {
  for (let bird of startBirds()) {
    let turns = 0;
    for (let i = 0; i < 60 * 60; i++) {
      const next = fly(bird, 1 / 60, LEFT, RIGHT);
      if (Math.abs(next.x - bird.x) > 100) turns++;
      bird = next;
      expect(Math.abs(bird.y - bird.height)).toBeLessThanOrEqual(SWAY.height);
      expect(bird.x).toBeGreaterThanOrEqual(LEFT - OUTSIDE);
      expect(bird.x).toBeLessThanOrEqual(RIGHT + OUTSIDE);
    }
    expect(turns).toBeGreaterThan(0);
  }
});

it.each(startBirds())('lets the $look one to the $side flee up and away, and return from outside', (bird) => {
  const away = after(startle(bird), FLEE.seconds + 0.05);
  expect(isAway(away)).toBe(true);
  expect(away.y).toBeLessThan(-18);
  expect(Math.sign(away.x - bird.x)).toBe(bird.side === 'right' ? 1 : -1);
  const back = after(startle(bird), FLEE.backAfter + 0.05);
  expect(back.fleeing).toBeNull();
  expect(back.x < LEFT || back.x > RIGHT).toBe(true);
});

it('startles a bird only once', () => {
  const once = after(startle(startBirds()[0]!), 0.5);
  expect(startle(once)).toBe(once);
});

it('has every clip the birds play', () => {
  for (const look of ['blue', 'pink']) {
    const { clips } = JSON.parse(readFileSync(`public/assets/sprites/bird_${look}.json`, 'utf8')) as { clips: Record<string, { loop: boolean }> };
    expect(Object.entries(clips).filter(([, { loop }]) => loop).map(([name]) => name).sort()).toEqual(['flee_left', 'flee_right', 'fly_left', 'fly_right']);
    expect(clips.feathers!.loop).toBe(false);
  }
});
