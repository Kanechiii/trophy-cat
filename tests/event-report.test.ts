import { afterEach, describe, expect, it } from 'vitest';
import { request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Database } from '../booth/database';
import { readReport, scopeOf } from '../booth/report';
import { reportPage } from '../booth/reportpage';
import { boothServer } from '../booth/server';
import { recordOf, type RoundRecord } from '../src/game/records';
import { Round } from '../src/game/round';

const times = { started: new Date(2026, 11, 27, 10, 5), ended: new Date(2026, 11, 27, 10, 7) };
const blank = recordOf(new Round(1).state, { id: 'x', name: 'Cosmic Yeti', award: 'Best Dive', trophy: 'trophy_star', score: 0, saved: 0, survived: 0, drops: 0, sample: false }, { ...times, controls: 'mouse', place: 'room' });
function filled(...rounds: Partial<RoundRecord>[]) {
  const db = new Database(':memory:');
  rounds.forEach((round, i) => db.save({ kind: 'round', round: { ...blank, round_id: `r${i}`, ...round } }));
  return db;
}
const all = { day: null, madeUp: false };
const made = new Date(2026, 11, 28, 17, 30);
const page = (db: Database, scope = all) => reportPage(readReport(db, scope), made).html;

describe('the numbers of the event report', () => {
  it('are the same as in the views for DataGrip', () => {
    const db = filled(
      { score: 9000, tries: 10, hits: 9, trophies_saved: 9, trophies_dropped: 2, fastest_ms: 300, typical_ms: 500 },
      { score: 4000, tries: 30, hits: 15, trophies_saved: 12, trophies_dropped: 4, fastest_ms: 250, typical_ms: 700 },
      { score: 0 },
    );
    const { total, leaders } = readReport(db, { day: '2026-12-27', madeUp: false });
    const [day] = db.all('SELECT * FROM daily_summary');
    expect(total).toMatchObject({ rounds: day!.rounds, accuracy: day!.accuracy_percent, average: day!.average_score, reaction: day!.average_reaction_ms, saved: day!.trophies_saved, dropped: day!.trophies_dropped });
    // 24 of 40, and not the middle of 90% and 50%.
    expect(total.accuracy).toBe(60);
    expect(leaders.map(({ place, score }) => [place, score])).toEqual(db.all('SELECT place_of_day, score FROM leaderboard_by_day').map((row) => [row.place_of_day, row.score]));
  });

  it('share a place for equal scores and stop at ten rows', () => {
    const report = readReport(filled(...Array.from({ length: 12 }, (_, i) => ({ score: i > 9 ? 5000 : i }))), all);
    expect(report.leaders.map(({ place }) => place)).toEqual([1, 1, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(report.ranked).toBe(12);
  });

  it('put every round in one accuracy band and show quiet hours', () => {
    const { bands, hours } = readReport(filled(
      { tries: 100, hits: 100, started_at: '2026-12-27 09:59:00' }, { tries: 1000, hits: 949 }, { tries: 100, hits: 70 }, { tries: 100, hits: 0, started_at: '2026-12-27 12:00:00' }, {},
    ), all);
    expect(bands.map(({ rounds }) => rounds)).toEqual([1, 1, 1, 0, 1]);
    expect(hours).toEqual([{ hour: 9, rounds: 1 }, { hour: 10, rounds: 3 }, { hour: 11, rounds: 0 }, { hour: 12, rounds: 1 }]);
  });

  it('do not call one lucky click the most accurate round', () => {
    const { bests } = readReport(filled({ tries: 1, hits: 1 }, { tries: 20, hits: 18, player_name: 'Lucky Yeti' }), all);
    expect(bests.find(({ what }) => what === 'accuracy')).toEqual({ what: 'accuracy', value: 90, names: ['Lucky Yeti'] });
  });

  it('keep cleared rounds in the totals but off the leaderboard', () => {
    const db = filled({ score: 100 });
    db.save({ kind: 'clear', day: '2026-12-27', at: '2026-12-27 11:00:00' });
    const report = readReport(db, all);
    expect([report.total.rounds, report.total.cleared, report.leaders, report.bests]).toEqual([1, 1, [], []]);
    expect(page(db)).toContain('Staff cleared the leaderboard');
  });

  it('are for the newest day unless the address says otherwise', () => {
    const db = filled({ day: '2026-12-26' }, {});
    const scope = (search: string) => scopeOf(new URLSearchParams(search), db);
    expect(scope('')).toEqual({ day: '2026-12-27', madeUp: false });
    expect(scope('day=all&names=made-up')).toEqual({ day: null, madeUp: true });
    expect(scope('day=2026-12-26').day).toBe('2026-12-26');
    expect(scope("day='; DROP TABLE rounds").day).toBe('2026-12-27');
    expect(readReport(db, scope('day=2026-12-26')).total.rounds).toBe(1);
  });
});

describe('the page of the event report', () => {
  it('can leave out every nickname a player typed', () => {
    const db = filled({ score: 100, tries: 20, hits: 20, trophies_saved: 5, best_combo: 5, fastest_ms: 300, typical_ms: 400 });
    db.save({ kind: 'name', round_id: 'r0', name: 'JUANCRUZ', typed: true });
    expect(page(db)).toContain('JUANCRUZ leads with 100 points');
    const without = page(db, { day: null, madeUp: true });
    expect(without).not.toContain('JUANCRUZ');
    expect(without).toContain('Cosmic Yeti leads');
  });

  it('shows a name as text and never runs it', () => {
    // The database takes no such name today, but an older file or another program may hold one.
    const report = readReport(filled({}), all);
    report.leaders[0]!.name = '<img src=x onerror=a()>';
    const { html } = reportPage(report, made);
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&#60;img src=x onerror=a()&#62;');
  });

  it('says what to do when nothing was played', () => {
    expect(page(filled())).toContain('Play one round to the end');
  });

  it('marks practice rounds', () => {
    expect(page(filled({ round_id: 'sample-1' }))).toContain('These are made-up practice rounds, not real visitors.');
    expect(page(filled({}))).not.toContain('practice');
  });
});

describe('the booth program', () => {
  let server: Server | undefined;
  afterEach(() => void server?.close());

  it('answers with a report that loads nothing from anywhere, and only to its own computer', async () => {
    server = boothServer('nowhere', filled({}));
    await new Promise<void>((done) => server!.listen(0, '127.0.0.1', done));
    const { port } = server.address() as AddressInfo;
    const answer = await fetch(`http://127.0.0.1:${port}/report`);
    expect([answer.status, answer.headers.get('content-type')]).toEqual([200, 'text/html; charset=utf-8']);
    expect(answer.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(await answer.text()).not.toMatch(/(src|href)="(?!data:)/);
    const other = await new Promise((done, fail) => request({ port, host: '127.0.0.1', path: '/report', headers: { host: 'example.com:80' } }, (got) => done(got.resume().statusCode)).on('error', fail).end());
    expect(other).toBe(403);
  });
});
