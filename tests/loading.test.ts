import { readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BANK, SOLID, curtainX } from '../src/art/landing';
import { STALL_SECONDS, WAITS, fetchPatiently } from '../src/art/fetch';
import { sheetsFor } from '../src/card/draw';
import { TROPHIES } from '../src/game/shelf';
import { fitView, type Safe } from '../src/game/screen';
import { loadingScreen, ofCard, packArt } from '../tools/art-pack';

const folder = 'public/assets/sprites/';

describe('the art in two files', () => {
  const { facts, pictures } = packArt();
  const pack = JSON.parse(facts.toString()) as { index: { sheets: string[]; pictures: string[] }; places: Record<string, [number, number]>; data: object };

  it('holds every picture and the facts of every sheet', () => {
    const { sheets, pictures: single } = pack.index;
    expect(Object.keys(pack.places).sort()).toEqual([...sheets, ...single].sort());
    expect(Object.keys(pack.data)).toEqual(sheets);
    expect(readdirSync(folder).filter((file) => file.endsWith('.png')).map((file) => file.slice(0, -4)).sort()).toEqual(Object.keys(pack.places).sort());
    for (const [name, [from, length]] of Object.entries(pack.places)) expect(pictures.subarray(from, from + length).equals(readFileSync(`${folder}${name}.png`)), name).toBe(true);
  });

  it('leaves the card page every sheet it takes one by one', () => {
    const card = { score: 10, trophy: '' };
    const cards = TROPHIES.flatMap((trophy) => [-10, 10].map((score) => ({ ...card, trophy, score })));
    for (const name of [null, ...cards].flatMap((one) => sheetsFor(one as Parameters<typeof sheetsFor>[0]))) expect(ofCard(name), name).toBe(true);
    expect(ofCard('landing_sky')).toBe(true);
    expect(pack.index.sheets.filter(ofCard).length).toBeLessThan(30);
  });
});

describe('a bad connection', () => {
  const bytes = Uint8Array.from({ length: 100 }, (_, i) => i);
  const seconds = (n: number) => vi.advanceTimersByTimeAsync(n * 1000);
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  /** One answer after the other. The last one stays. */
  const server = (...answers: ((signal: AbortSignal) => Promise<Response>)[]) => {
    const ask = vi.fn((_: string, { signal }: { signal: AbortSignal }) => (answers.length > 1 ? answers.shift()! : answers[0]!)(signal));
    vi.stubGlobal('fetch', ask);
    return ask;
  };
  const good = async () => new Response(bytes);
  const never = (signal: AbortSignal) => new Promise<Response>((_, failed) => signal.addEventListener('abort', () => failed(signal.reason)));

  it('asks once when all is well, and says how much is there', async () => {
    const ask = server(good);
    const more = vi.fn();
    expect(await fetchPatiently('a', 100, more)).toEqual(bytes);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(more).toHaveBeenLastCalledWith(100);
  });

  it('asks again after no answer, a busy server and half a file, and not from its own store', async () => {
    const ask = server(async () => { throw new TypeError('no answer'); }, async () => new Response('', { status: 503 }), async () => new Response(bytes.slice(0, 50)), good);
    const got = fetchPatiently('a', 100, () => {});
    await seconds(WAITS[0]! + WAITS[1]! + WAITS[2]! + 0.1);
    expect(await got).toEqual(bytes);
    expect(ask.mock.calls.map(([, how]) => (how as RequestInit).cache)).toEqual(['default', 'reload', 'reload', 'reload']);
  });

  it('does not wait for a connection that hangs', async () => {
    server(never, good);
    const got = fetchPatiently('a', 100, () => {});
    await seconds(STALL_SECONDS + WAITS[0]! + 0.1);
    expect(await got).toEqual(bytes);
  });

  it('gives up in the end, and says why', async () => {
    const ask = server(async () => new Response('', { status: 404 }));
    const got = expect(fetchPatiently('art.bin', 100, () => {})).rejects.toThrow('art.bin: answer 404');
    await seconds(10);
    await got;
    expect(ask).toHaveBeenCalledTimes(WAITS.length + 1);
  });
});

describe('the loading screen in the page', () => {
  const html = loadingScreen();
  const code = html.slice('<script>'.length, -'</script>'.length);

  it('is one plain script with its art inside, and small', () => {
    expect(html.startsWith('<script>\n')).toBe(true);
    expect(code).not.toContain('</script');
    expect(code).not.toMatch(/'%[A-Z]+%'/);
    expect(html.length).toBeLessThan(70_000);
  });

  // It can't import anything, so it repeats a few numbers of the game. They have to stay the same.
  it.each([[960, 540, 1], [1280, 720, 1], [1359, 602, 1], [2560, 1080, 1.5], [700, 900, 2], [390, 844, 3], [0, 0, 1]])('fits a %i by %i window at %f like the game', (w, h, ratio) => {
    const part = { getContext: () => ({}), style: {} };
    const window = { innerWidth: w, innerHeight: h, devicePixelRatio: ratio, addEventListener() {} } as { trophyLoading?: { fit(w: number, h: number, r: number, safe?: Safe): object } };
    runInNewContext(code, { window, navigator: { userAgent: '' }, location: { search: '' }, document: { getElementById: () => ({ querySelector: () => part }) }, Image: class {} });
    const { zoom, width, height, left, top } = fitView(w, h, ratio);
    expect({ ...window.trophyLoading!.fit(w, h, ratio) }).toEqual({ zoom, width, height, left, top });
    const safe = { left: 47, bottom: 21 };
    const onPhone = fitView(w, h, ratio, safe);
    expect({ ...window.trophyLoading!.fit(w, h, ratio, safe) }).toEqual({ zoom: expect.closeTo(onPhone.zoom, 9), width: onPhone.width, height: onPhone.height, left: onPhone.left, top: onPhone.top });
  });

  it('closes its clouds where those of the landing page wait', () => {
    const number = (name: string) => Number(new RegExp(`${name} = (\\d+)`).exec(code)![1]);
    expect([number('BANK'), number('SOLID')]).toEqual([BANK.width, SOLID]);
    expect(240 + number('OVERLAP') - number('SOLID')).toBe(curtainX(2, 'closed', { left: 0, right: 480 }).left);
    expect(readFileSync('src/scenes/LandingScene.ts', 'utf8')).toContain(`const BREATH = ${number('BREATH')};`);
  });
});
