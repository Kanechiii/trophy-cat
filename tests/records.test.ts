import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { request, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Database, Refused } from '../booth/database';
import { boothServer } from '../booth/server';
import { clockText, recordOf, type Change, type RoundRecord } from '../src/game/records';
import { Round } from '../src/game/round';
import { Shelf, type Entry } from '../src/game/shelf';
import { Records, type Answer } from '../src/records';

const [started, ended] = [new Date(2026, 11, 27, 9, 5, 3), new Date(2026, 11, 27, 9, 7, 13)];
const entry = (id: string, score = 0): Entry => ({ id, name: `Cosmic ${id}`, award: 'Best Dive', trophy: 'trophy_star', score, saved: 0, survived: 0, drops: 0, sample: false });
const about = { started, ended, controls: 'mouse', place: 'room' } as const;
/** A real round in which every falling trophy is saved after 0.3 seconds. */
function played(seed = 5) {
  const round = new Round(seed);
  while (!round.state.over) {
    round.step(1 / 60);
    const target = round.state.trophies.find((t) => t.phase === 'falling' && t.time > 0.3);
    if (target) round.click(target.x, target.y);
  }
  return round.state;
}
const roundRecord = (id: string, score = 0): RoundRecord => ({ ...recordOf(new Round(1).state, entry(id), about), score });
const add = (id: string, score = 0): Change => ({ kind: 'round', round: roundRecord(id, score) });

it('writes the time of the booth computer', () => {
  expect(clockText(started)).toBe('2026-12-27 09:05:03');
});

describe('the database', () => {
  const open = () => new Database(':memory:');

  it('keeps what a real round says', () => {
    const [db, state] = [open(), played()];
    const record = recordOf(state, entry('a', state.score), about);
    db.save({ kind: 'round', round: record });
    const [row] = db.all('SELECT * FROM rounds');
    expect(row).toMatchObject(record);
    expect(row).toMatchObject({ day: '2026-12-27', nickname_typed: 0, cleared_at: null });
    expect(row!.trophies_saved).toBeGreaterThan(20);
    expect(row!.accuracy_percent).toBe(Math.round((1000 * state.hits) / state.tries) / 10);
    expect(row!.fastest_ms).toBeGreaterThanOrEqual(300);
  });

  it('takes a round without a single click, and the same round only once', () => {
    const db = open();
    db.save(add('idle'));
    db.save(add('idle'));
    expect(db.all('SELECT accuracy_percent, typical_ms FROM rounds')).toEqual([{ accuracy_percent: null, typical_ms: null }]);
  });

  it('ranks like the leaderboard in the game', () => {
    const db = open();
    const shelf = new Shelf(() => ({ getItem: () => null, setItem: () => {} }), '2026-12-27');
    const players = [['a', 500], ['b', 900], ['c', 500], ['d', -50]].map(([id, score]) => entry(id as string, score as number));
    for (const player of players) {
      shelf.add(player);
      db.save(add(player.id, player.score));
    }
    const rows = db.all('SELECT player_name, place_of_day FROM leaderboard_by_day');
    for (const player of players) expect(rows).toContainEqual({ player_name: player.name, place_of_day: shelf.rank(player) });
  });

  it('follows nicknames, staff names and a cleared leaderboard', () => {
    const db = open();
    for (const id of ['a', 'b']) db.save(add(id, 100));
    db.save({ kind: 'name', round_id: 'a', name: 'ACE', typed: true });
    db.save({ kind: 'name', round_id: 'b', name: 'Lucky Yeti', typed: false });
    const names = () => db.all('SELECT player_name, nickname_typed FROM rounds ORDER BY round_id');
    expect(names()).toEqual([{ player_name: 'ACE', nickname_typed: 1 }, { player_name: 'Lucky Yeti', nickname_typed: 0 }]);

    db.save({ kind: 'clear', day: '2026-12-27', at: '2026-12-27 10:00:00' });
    expect(names()).toEqual([{ player_name: 'Cosmic a', nickname_typed: 0 }, { player_name: 'Lucky Yeti', nickname_typed: 0 }]);
    expect(db.all('SELECT * FROM leaderboard_by_day')).toEqual([]);
    expect(db.all('SELECT rounds, cleared_rounds FROM daily_summary')).toEqual([{ rounds: 2, cleared_rounds: 2 }]);
    // Sent again, it must not touch who came later.
    db.save({ kind: 'round', round: { ...roundRecord('late'), ended_at: '2026-12-27 10:30:00' } });
    db.save({ kind: 'clear', day: '2026-12-27', at: '2026-12-27 10:00:00' });
    expect(db.all('SELECT player_name FROM leaderboard_by_day')).toEqual([{ player_name: 'Cosmic late' }]);
  });

  it('refuses what cannot be true', () => {
    const db = open();
    const bad: unknown[] = [null, {}, { kind: 'round' }, { kind: 'round', round: {} }, { kind: 'other' }, { kind: 'name', round_id: {}, name: 'A', typed: true }];
    for (const wrong of [{ hits: 5, tries: 1 }, { score: 'many' }, { player_name: '' }, { ended_at: 'soon' }, { controls: 'feet' }]) bad.push({ kind: 'round', round: { ...roundRecord('x'), ...wrong } });
    for (const change of bad) expect(() => db.save(change as Change), JSON.stringify(change)).toThrow(Refused);
    expect(db.all('SELECT * FROM rounds')).toEqual([]);
  });
});

describe('the booth program', () => {
  const folder = mkdtempSync(join(tmpdir(), 'trophy-cat-'));
  let server: Server | undefined;
  afterEach(() => void server?.close());

  async function start() {
    mkdirSync(join(folder, 'dist'), { recursive: true });
    writeFileSync(join(folder, 'dist', 'index.html'), '<head></head>');
    writeFileSync(join(folder, 'secret.txt'), 'secret');
    const db = new Database(join(folder, 'data', 'test.db'));
    server = boothServer(join(folder, 'dist'), db);
    await new Promise<void>((done) => server!.listen(0, '127.0.0.1', done));
    const { port } = server.address() as AddressInfo;
    const ask = (path: string, { method = 'GET', headers = {}, body = '' }: { method?: string; headers?: Record<string, string>; body?: string } = {}) =>
      new Promise<{ status: number; text: string }>((done, fail) => {
        const sent = request({ port, host: '127.0.0.1', path, method, headers }, (answer) => {
          let text = '';
          answer.on('data', (part) => (text += part)).on('end', () => done({ status: answer.statusCode!, text }));
        });
        sent.on('error', fail).end(body);
      });
    const own = { origin: `http://127.0.0.1:${port}`, 'content-type': 'application/json' };
    return { db, ask, own };
  }

  it('marks the page, saves rounds and still has them after a restart', async () => {
    const { db, ask, own } = await start();
    expect((await ask('/')).text).toContain('trophy-cat-booth');
    expect((await ask('/records', { method: 'POST', headers: own, body: JSON.stringify(add('a', 700)) })).status).toBe(204);
    expect((await ask('/records', { method: 'POST', headers: own, body: '{' })).status).toBe(400);
    db.close();
    expect((await ask('/records', { method: 'POST', headers: own, body: JSON.stringify(add('b')) })).status).toBe(503);
    const again = new Database(join(folder, 'data', 'test.db'));
    expect(again.all('SELECT score FROM rounds')).toEqual([{ score: 700 }]);
    again.close();
    rmSync(folder, { recursive: true });
  });

  it('answers only its own page and only from the game folder', async () => {
    const { db, ask, own } = await start();
    const body = JSON.stringify(add('a'));
    expect((await ask('/records', { method: 'POST', headers: { ...own, origin: 'https://example.com' }, body })).status).toBe(403);
    expect((await ask('/records', { method: 'POST', headers: { 'content-type': 'application/json' }, body })).status).toBe(403);
    expect((await ask('/', { headers: { host: 'example.com:80' } })).status).toBe(403);
    for (const path of ['/..%2fsecret.txt', '/%2e%2e/secret.txt', '/none.js', '/%zz']) expect((await ask(path)).text).not.toContain('secret');
    expect(db.all('SELECT * FROM rounds')).toEqual([]);
    db.close();
    rmSync(folder, { recursive: true });
  });
});

describe('changes on their way', () => {
  const setup = (answers: Answer[]) => {
    let saved: string | null = null;
    const store = { getItem: () => saved, setItem: (_: string, value: string) => void (saved = value) };
    const got: string[] = [];
    const send = async (change: Change) => {
      const answer = answers.shift() ?? 'saved';
      if (answer === 'saved') got.push(change.kind);
      return answer;
    };
    return { records: () => new Records(() => store, send), store, got };
  };
  const settle = () => new Promise((done) => setTimeout(done));
  const name: Change = { kind: 'name', round_id: 'a', name: 'ACE', typed: true };

  it('wait for the database in the right order, also after the page is loaded again', async () => {
    const { records, got } = setup(['later', 'later']);
    const first = records();
    first.add(add('a'));
    await settle();
    first.add(name);
    await settle();
    expect(got).toEqual([]);
    const reloaded = records();
    await reloaded.flush();
    await reloaded.flush();
    expect(got).toEqual(['round', 'name']);
  });

  it('do not get stuck behind one that is refused', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { records, got } = setup(['refused']);
    const list = records();
    list.add(add('a'));
    list.add(name);
    await settle();
    expect(got).toEqual(['name']);
    expect(error).toHaveBeenCalledOnce();
    error.mockRestore();
  });

  it('go on from memory when the browser saves nothing, and survive damaged saves', async () => {
    const { got, store } = setup([]);
    const send = async ({ kind }: Change): Promise<Answer> => (got.push(kind), 'saved');
    const blocked = new Records(() => { throw new Error('blocked'); }, send);
    blocked.add(add('a'));
    blocked.add(name);
    await settle();
    store.setItem('', '{damaged');
    new Records(() => store, send).add(add('b'));
    await settle();
    expect(got).toEqual(['round', 'name', 'round']);
  });
});
