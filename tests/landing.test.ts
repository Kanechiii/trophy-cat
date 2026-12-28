import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BANK, CREDITS, CREDIT_LINES, CURTAIN, DISCLAIMER, HELP_SHOW, LANDING_ART, MENU, MESSAGE, PAGE, SOLID, TITLE, curtainX } from '../src/art/landing';
import { moveFocus } from '../src/game/focus';
import { HEIGHT, WIDTH, fitView } from '../src/game/screen';

const read = (name: string) => JSON.parse(readFileSync(`public/assets/sprites/${name}.json`, 'utf8'));
const index = read('sheets') as { sheets: string[]; pictures: string[] };
const sheet = (name: string) => read(name) as { cell: [number, number]; clips: Record<string, { loop: boolean }> };
const box = (name: string, { x, y }: { x: number; y: number }) => {
  const [w, h] = sheet(name).cell;
  return { left: x - w / 2, right: x + w / 2, top: y - h / 2, bottom: y + h / 2 };
};
/** Width and height from the file itself. */
const size = (name: string) => {
  const file = readFileSync(`public/assets/sprites/${name}.png`);
  return [file.readUInt32BE(16), file.readUInt32BE(20)];
};

it('lists only art that exists', () => {
  expect(index.sheets).toEqual(expect.arrayContaining(LANDING_ART.sheets));
  expect(index.pictures).toEqual(expect.arrayContaining(LANDING_ART.pictures));
});

it('keeps everything inside the smallest window', () => {
  for (const b of [box('title', TITLE), box('page_help', PAGE), box('page_credits', PAGE), box('help_show', HELP_SHOW), ...Object.entries(MENU).map(([name, spot]) => box(name, spot))]) {
    expect(b.left).toBeGreaterThanOrEqual(0);
    expect(b.right).toBeLessThanOrEqual(WIDTH);
    expect(b.top).toBeGreaterThanOrEqual(0);
    expect(b.bottom).toBeLessThanOrEqual(HEIGHT);
  }
});

it('leaves room between the buttons', () => {
  const list = [box('title', TITLE), box('menu_play', MENU.menu_play), box('menu_settings', MENU.menu_settings), box('menu_credits', MENU.menu_credits)];
  for (let i = 1; i < list.length; i++) expect(list[i]!.top).toBeGreaterThanOrEqual(list[i - 1]!.bottom - 1);
  expect(box('menu_help', MENU.menu_help).left).toBeGreaterThan(list[3]!.right);
});

it('gives Play, Settings and Credits one size, and help the same height', () => {
  const [play, settings, credits, help] = ['menu_play', 'menu_settings', 'menu_credits', 'menu_help'].map((name) => sheet(name).cell);
  expect(settings).toEqual(play);
  expect(credits).toEqual(play);
  expect(help![1]).toBe(play![1]);
  expect(MENU.menu_help.y).toBe(MENU.menu_credits.y);
});

it('fits the moving help and the credits on their pages', () => {
  const show = box('help_show', { x: HELP_SHOW.x - PAGE.x, y: HELP_SHOW.y - PAGE.y });
  expect(show.left).toBeGreaterThanOrEqual(PAGE.left);
  expect(show.right).toBeLessThanOrEqual(PAGE.right);
  expect(show.top).toBeGreaterThanOrEqual(PAGE.top - 4);
  expect(show.bottom).toBeLessThanOrEqual(PAGE.bottom);
  expect(sheet('help_show').clips.loop!.loop).toBe(true);

  const [account, repository] = [box('menu_github', CREDITS.buttons.menu_github), box('menu_repo', CREDITS.buttons.menu_repo)];
  expect(account.left).toBeGreaterThanOrEqual(PAGE.left);
  expect(repository.left).toBeGreaterThan(account.right);
  expect(repository.right).toBeLessThanOrEqual(PAGE.right);
  for (const button of [account, repository]) {
    expect(button.top).toBeGreaterThan(CREDITS.first + 6);
    expect(button.bottom).toBeLessThan(CREDITS.rest - 6);
  }
  const middle = CREDITS.buttons.menu_github;
  expect(middle.x + CREDITS.icon.x - 8).toBeGreaterThan(account.left + 4);
  expect(middle.y + CREDITS.icon.y - 8).toBeGreaterThan(account.top + 2);
});

it('puts the disclaimer below the credits, with every line on the page', () => {
  const lastCredit = CREDITS.rest + (CREDIT_LINES.length - 2) * CREDITS.step;
  expect(CREDITS.disclaimer - lastCredit).toBeGreaterThan(CREDITS.step);
  expect(CREDITS.disclaimer + DISCLAIMER.length * CREDITS.step + 6).toBeLessThanOrEqual(PAGE.bottom);
  // Bold letters are 8 pixels apart.
  for (const line of [...CREDIT_LINES, ...DISCLAIMER]) expect(line.length * 8).toBeLessThanOrEqual(PAGE.right - PAGE.left);
  expect(DISCLAIMER.join(' ')).toMatch(/UNOFFICIAL.*NOT OWNED OR ENDORSED BY CLOUD9 OR JETBRAINS/);
});

it('reaches both buttons in Credits with the arrow keys', () => {
  const { menu_github, menu_repo } = CREDITS.buttons;
  const [close, account, repository] = [0, 1, 2];
  const spots = [{ x: 0, y: PAGE.bottom + 34 }, menu_github, menu_repo];
  expect([moveFocus(spots, close, 'up'), moveFocus(spots, account, 'right'), moveFocus(spots, repository, 'left'), moveFocus(spots, repository, 'down')]).toEqual([account, repository, account, close]);
});

it('has every clip the page and the messages play', () => {
  expect(Object.keys(sheet('title').clips)).toEqual(['drop', 'idle', 'poke']);
  expect(Object.keys(sheet('puff').clips)).toEqual(['float', 'pop']);
  for (const name of [...Object.keys(MENU), ...Object.keys(CREDITS.buttons)]) expect(Object.keys(sheet(name).clips)).toEqual(expect.arrayContaining(['idle', 'over', 'down']));
  expect(Object.keys(sheet('menu_play').clips)).toContain('wait');
  for (const name of ['page_credits', 'page_help']) expect(Object.keys(sheet(name).clips)).toEqual(['open', 'still', 'close']);
  for (const name of ['sign_start', 'sign_demo', 'sign_fall', 'sign_start_keys', 'sign_fall_keys', 'sign_time']) {
    expect(Object.entries(sheet(name).clips).map(([clip, { loop }]) => [clip, loop])).toEqual([['pop', false], ['hold', true], ['gone', false]]);
  }
});

it('has the same signs and help for the arrow keys, and a gear like the other corner buttons', () => {
  const shape = (name: string) => {
    const { cell, pivot_pixels_from_top_left, clips } = read(name);
    return { cell, pivot_pixels_from_top_left, clips };
  };
  for (const name of ['sign_start', 'sign_fall', 'help_show']) {
    expect(index.sheets).toContain(`${name}_keys`);
    expect(shape(`${name}_keys`)).toEqual(shape(name));
  }
  expect(index.sheets).toContain('gear');
  expect(shape('gear')).toMatchObject({ cell: shape('sound').cell, pivot_pixels_from_top_left: shape('sound').pivot_pixels_from_top_left });
  expect(Object.keys(read('gear').clips)).toEqual(['still']);
});

it('shows the messages below the shelf, clear of the corner buttons', () => {
  const b = box('sign_start', MESSAGE);
  expect(b.top).toBeGreaterThanOrEqual(166);
  expect(b.right).toBeLessThan(WIDTH - 60);
});

describe.each([[960, 540], [2560, 1080], [700, 900]])('the clouds in a %i by %i window', (w, h) => {
  const view = fitView(w, h);

  it.each(CURTAIN.map(({ layer }, i) => [layer, i] as const))('%s: cover everything when closed and leave completely', (layer, i) => {
    expect(size(`cover_${layer}`)).toEqual([BANK.width, BANK.height]);
    const closed = curtainX(i, 'closed', view);
    expect(closed.left + SOLID).toBeGreaterThan(closed.right + BANK.width - SOLID);
    const gone = curtainX(i, 'gone', view);
    expect(gone.left + BANK.width).toBeLessThanOrEqual(view.left);
    expect(gone.right).toBeGreaterThanOrEqual(view.right);
  });

  it('leave the title and the buttons free while the page waits', () => {
    const { left, right } = curtainX(2, 'peek', view);
    expect(left + BANK.width).toBeLessThanOrEqual(box('title', TITLE).left);
    expect(right).toBeGreaterThanOrEqual(box('title', TITLE).right);
  });
});
