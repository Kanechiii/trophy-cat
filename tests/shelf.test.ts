import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Recovery } from '../src/recovery';
import { GRAND_FROM, GRAND_TROPHIES, PLAIN_TROPHIES, Shelf, TROPHIES, bandageFor, makeName, trophyFor, type Entry } from '../src/game/shelf';
import { makeRandom } from '../src/game/tricks';

const DAY = '2026-12-27';
const memory = (text: string | null = null) => {
  const box = { text, getItem: () => box.text, setItem: (_key: string, value: string) => { box.text = value; } };
  return box;
};
const entry = (name: string, score = 100): Entry => ({ id: name, name, award: 'Best Dive', trophy: 'trophy_star', score, saved: 4, survived: 0, drops: 0, sample: false });
const open = (text: string | null = null, day = DAY) => new Shelf(() => memory(text), day);
const fine = (shelf: Shelf) => {
  const shown = shelf.pick(makeRandom(1));
  expect(shown).toHaveLength(7);
  return shown;
};

describe('bandages', () => {
  it('gives a trophy the same kind every time', () => {
    for (const name of ['Cosmic Waffle', 'Tiny Otter']) expect(bandageFor(name)).toBe(bandageFor(name));
  });

  it('mixes both kinds fairly over many players', () => {
    const random = makeRandom(4);
    const names = new Set<string>();
    while (names.size < 300) names.add(makeName(names, random));
    const gauze = [...names].filter((name) => bandageFor(name) === 'gauze').length;
    expect(gauze).toBeGreaterThan(110);
    expect(gauze).toBeLessThan(190);
  });

  it('shows both kinds among the damaged samples', () => {
    const damaged = open().top(8).filter((e) => e.drops > 0);
    expect(new Set(damaged.map((e) => bandageFor(e.name))).size).toBe(2);
  });
});

describe('an empty shelf', () => {
  it('shows seven different samples, all labelled', () => {
    const shown = fine(open());
    expect(new Set(shown).size).toBe(7);
    expect(shown.every((e) => e.sample && e.name.startsWith('Sample '))).toBe(true);
  });

  it('only uses trophies that exist', () => {
    for (const trophy of TROPHIES) expect(existsSync(`public/assets/sprites/${trophy}.png`)).toBe(true);
  });
});

describe('players', () => {
  it('the newest is always shown, and never behind the cat', () => {
    const shelf = open();
    for (let i = 0; i < 30; i++) {
      const added = entry(`Player ${i}`);
      shelf.add(added);
      for (let seed = 0; seed < 20; seed++) {
        const shown = shelf.pick(makeRandom(seed));
        expect(shown).toHaveLength(7);
        expect(new Set(shown).size).toBe(7);
        expect(shown).toContain(added);
        expect(shown[3]).not.toBe(added);
      }
    }
    expect(fine(shelf).some((e) => e.sample)).toBe(false);
  });

  it('come back after the page reloads, with what happened to their trophies', () => {
    const box = memory();
    const shelf = new Shelf(() => box, DAY);
    const first = entry('Gentle Waffle', 900);
    shelf.add(first);
    shelf.record(first, 2, 1);
    shelf.add(entry('Brave Otter', 1200));
    const again = new Shelf(() => box, DAY);
    expect(again.count).toBe(2);
    expect(again.top(2)).toEqual([entry('Brave Otter', 1200), { ...first, survived: 2, drops: 1 }]);
  });

  it('includes the three best of today, never behind the cat', () => {
    const shelf = open();
    for (let i = 0; i < 40; i++) shelf.add(entry(`P${i}`, (i * 7) % 40));
    const best = shelf.top(3);
    for (let seed = 0; seed < 50; seed++) {
      const shown = shelf.pick(makeRandom(seed));
      expect(shown).toEqual(expect.arrayContaining(best));
      expect([...best, shelf.newest]).not.toContain(shown[3]);
    }
  });

  it('always have the newest one on the board', () => {
    const shelf = open();
    for (let i = 0; i < 9; i++) shelf.add(entry(`P${i}`, 100 + i));
    const last = entry('Last', 1);
    shelf.add(last);
    expect(shelf.board(5).map((e) => e.name)).toEqual(['P8', 'P7', 'P6', 'P5', 'Last']);
    expect(shelf.rank(last)).toBe(10);
  });

  it('are shared between two windows, and neither window loses the other one\'s', () => {
    const box = memory();
    const [one, two] = [new Shelf(() => box, DAY), new Shelf(() => box, DAY)];
    one.add(entry('One'));
    two.add(entry('Two'));
    one.refresh();
    expect(one.names()).toEqual(new Set(['One', 'Two']));
    expect(new Shelf(() => box, DAY).count).toBe(2);
    two.clear();
    one.refresh();
    expect(one.count).toBe(0);
  });

  it('from before the saves were counted still load', () => {
    const { saved: _, ...old } = entry('Old');
    expect(open(JSON.stringify({ day: DAY, players: [old] })).newest!.saved).toBeNull();
  });

  it('are listed best first, and nobody has to share the list with samples', () => {
    const shelf = open();
    expect(shelf.top(5).every((e) => e.sample)).toBe(true);
    shelf.add(entry('Low', 5));
    shelf.add(entry('High', 9000));
    expect(shelf.top(5).map((e) => e.name)).toEqual(['High', 'Low']);
    expect(shelf.board(5).map((e) => e.name)).toEqual(['High', 'Low']);
    for (let i = 0; i < 5; i++) shelf.add(entry(`P${i}`, 50));
    expect(shelf.top(5)).toHaveLength(5);
    shelf.clear();
    expect(shelf.top(5).every((e) => e.sample)).toBe(true);
  });

  it('are ranked among real players only', () => {
    const shelf = open();
    const low = entry('Low', 5);
    shelf.add(low);
    expect(shelf.rank(low)).toBe(1);
    shelf.add(entry('High', 9));
    expect(shelf.rank(low)).toBe(2);
  });

  it('leave with a new day, or when staff clear the shelf', () => {
    const box = memory();
    const shelf = new Shelf(() => box, DAY);
    shelf.add(entry('A'));
    shelf.openDay(DAY);
    expect(shelf.count).toBe(1);
    shelf.openDay('2026-12-28');
    expect(shelf.count).toBe(0);
    shelf.add(entry('B'));
    shelf.clear();
    expect(new Shelf(() => box, '2026-12-28').count).toBe(0);
    expect(fine(shelf).every((e) => e.sample)).toBe(true);
  });
});

describe('a name the player chose', () => {
  it('replaces the made-up one, is saved, and keeps the trophy and the score', () => {
    const box = memory();
    const shelf = new Shelf(() => box, DAY);
    const me = { ...entry('Cosmic Waffle', 700), id: 'me' };
    shelf.add(me);
    shelf.rename(me, 'ACE');
    expect(new Shelf(() => box, DAY).newest).toEqual({ ...me, name: 'ACE' });
    expect(shelf.count).toBe(1);
  });

  it('gets a number when somebody has it, but not from the player\'s own', () => {
    const shelf = open();
    const [one, two] = ['one', 'two'].map((id) => ({ ...entry(id), id }));
    shelf.add(one!);
    shelf.rename(one!, 'ACE');
    shelf.add(two!);
    shelf.rename(two!, 'ACE');
    expect([one!.name, two!.name]).toEqual(['ACE', 'ACE 2']);
    shelf.rename(one!, 'ACE');
    expect(one!.name).toBe('ACE');
  });

  it('survives two windows, and nobody is there twice', () => {
    const box = memory();
    const [one, two] = [new Shelf(() => box, DAY), new Shelf(() => box, DAY)];
    const me = { ...entry('Tiny Otter'), id: 'me' };
    one.add(me);
    two.refresh();
    one.rename(me, 'ACE');
    two.add({ ...entry('Jolly Yeti'), id: 'you' });
    one.rename(me, 'KING');
    expect(one.newest).toBe(me);
    two.refresh();
    expect(two.list().map((e) => e.name).sort()).toEqual(['Jolly Yeti', 'KING']);
  });

  it('is ignored for a player that is no longer there', () => {
    const shelf = open();
    const me = entry('Gone');
    shelf.add(me);
    shelf.clear();
    shelf.rename(me, 'ACE');
    expect(shelf.count).toBe(0);
  });

  it('works for players saved before names could change', () => {
    const { id: _, ...old } = entry('Old');
    const shelf = open(JSON.stringify({ day: DAY, players: [old] }));
    expect(shelf.newest!.id).toBe('Old');
    shelf.rename(shelf.newest!, 'NEW');
    expect(shelf.newest).toMatchObject({ id: 'Old', name: 'NEW' });
  });
});

describe('saves that go wrong', () => {
  it('damaged text gives the samples', () => {
    for (const text of ['', '{', 'null', '5', '[]', '{"day":"2026-12-27"}', '{"day":"2026-12-27","players":7}']) {
      const shelf = open(text);
      expect(shelf.count).toBe(0);
      expect(fine(shelf).every((e) => e.sample)).toBe(true);
    }
  });

  it('keeps the good players and leaves out the damaged ones', () => {
    const good = entry('Good');
    const players = [good, null, 'x', {}, { ...good, score: 1.5 }, { ...good, score: 'many' }, { ...good, trophy: '../secret' }, { ...good, name: 'x'.repeat(500) }, { ...good, drops: 1.5 }];
    expect(open(JSON.stringify({ day: DAY, players })).count).toBe(1);
  });

  it('a browser that blocks or fills its storage still plays from memory', () => {
    const blocked = () => { throw new Error('blocked'); };
    for (const store of [blocked, () => ({ getItem: blocked, setItem: blocked }), () => ({ getItem: () => null, setItem: blocked })]) {
      const shelf = new Shelf(store, DAY);
      shelf.add(entry('A'));
      expect(shelf.saving).toBe(false);
      shelf.refresh();
      expect(shelf.count).toBe(1);
      fine(shelf);
    }
  });

  it('never grows without end', () => {
    const shelf = open();
    for (let i = 0; i < 1100; i++) shelf.add(entry(`P${i}`));
    expect(shelf.count).toBe(1000);
  });
});

describe('trophyFor', () => {
  it('keeps the grand trophies for high scores, samples included', () => {
    const random = makeRandom(1);
    for (let i = 0; i < 50; i++) {
      expect(PLAIN_TROPHIES).toContain(trophyFor(GRAND_FROM - 1, random));
      expect(GRAND_TROPHIES).toContain(trophyFor(GRAND_FROM, random));
    }
    for (const e of open().top(8)) expect(GRAND_TROPHIES.includes(e.trophy)).toBe(e.score >= GRAND_FROM);
  });
});

describe('makeName', () => {
  it('fits the board and avoids names from today', () => {
    const random = makeRandom(1);
    const taken = new Set<string>();
    for (let i = 0; i < 150; i++) {
      const name = makeName(taken, random);
      expect(name.length).toBeLessThanOrEqual(17);
      expect(taken.has(name)).toBe(false);
      taken.add(name);
    }
  });

  it('still answers when every name is taken', () => {
    expect(makeName({ has: () => true } as unknown as Set<string>, makeRandom(1))).toMatch(/^\w+ \w+$/);
  });
});

describe('Recovery', () => {
  it('naps after a crash and reloads after three in a minute', () => {
    const recovery = new Recovery();
    expect(recovery.crashed(0)).toBe('nap');
    expect(recovery.crashed(100)).toBe('nap');
    expect(recovery.crashed(110)).toBe('nap');
    expect(recovery.crashed(120)).toBe('reload');
  });

  it('lets a round go on after single faults, but not when every picture fails', () => {
    const recovery = new Recovery();
    for (const at of [10, 20, 30, 40, 50, 60]) expect(recovery.crashed(at, true)).toBe('play on');
    const frames = Array.from({ length: 4 }, (_, i) => recovery.crashed(70 + i / 60, true));
    expect(frames).toEqual(['play on', 'play on', 'play on', 'nap']);
    expect(recovery.crashed(71)).toBe('nap');
    expect(recovery.crashed(72)).toBe('reload');
  });
});

describe('names from an earlier day', () => {
  const saved = (day: string) => JSON.stringify({ day, players: [entry('ACE')] });

  it('are removed from the browser when the game opens on a new day', () => {
    const box = memory(saved('2026-12-26'));
    new Shelf(() => box, DAY);
    expect(box.text).not.toContain('ACE');
  });

  it('are removed when the day changes while the game is open', () => {
    const box = memory(saved(DAY));
    new Shelf(() => box, DAY).openDay('2026-12-28');
    expect(box.text).not.toContain('ACE');
  });

  it('stay when another window is a day ahead', () => {
    const box = memory(saved('2026-12-28'));
    new Shelf(() => box, DAY);
    expect(box.text).toContain('ACE');
  });
});
