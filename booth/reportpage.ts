import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { LEADERS, type Best, type Part, type Report } from './report.ts';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** So many days fit on the page. */
const DAYS = 7;

const safe = (text: string) => text.replace(/[&<>"']/g, (letter) => `&#${letter.charCodeAt(0)};`);
const number = (value: number) => Math.round(value).toLocaleString('en-US').replace('-', '\u2212');
const percent = (value: number | null) => (value === null ? 'None' : `${value.toFixed(value === 100 || value === 0 ? 0 : 1)}%`);
const reaction = (ms: number | null) => (ms === null ? 'None' : `${number(ms)} ms`);
const many = (count: number, one: string, more = `${one}s`) => `${number(count)} ${count === 1 ? one : more}`;
const share = (some: number, all: number) => (all ? (100 * some) / all : null);
/** From texts such as 2026-12-27 and 2026-12-27 21:05:09. */
const dateText = (text: string) => `${Number(text.slice(8, 10))} ${MONTHS[Number(text.slice(5, 7)) - 1] ?? ''} ${text.slice(0, 4)}`;
const hourText = (hour: number) => `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`;
const timeText = (text: string) => hourText(Number(text.slice(11, 13))).replace(' ', `:${text.slice(14, 16)} `);

function timePlayed(minutes: number): string {
  const whole = Math.round(minutes);
  return whole < 60 ? `${whole} min` : `${number(Math.floor(whole / 60))} h ${whole % 60} min`;
}

function people(names: string[]): string {
  const different = [...new Set(names)];
  const others = different.length - 1;
  return safe(different[0]!) + (others ? ` and ${many(others, 'other')}` : '');
}

const figure = (value: string, label: string) => `<div><dd>${value}</dd><dt>${label}</dt></div>`;

function meter(label: string, value: number | null, note: string): string {
  return `<div class="meter"><p><b>${label}</b><b>${percent(value)}</b></p><div class="track"><i style="width:${value ?? 0}%"></i></div><p>${note}</p></div>`;
}

/** Every bar has its number, so the picture needs no scale. */
function bars(caption: string, head: string, parts: Part[]): string {
  const most = Math.max(1, ...parts.map(({ rounds }) => rounds));
  const rows = parts.map(({ label, rounds }) => `<tr><th scope="row">${safe(label)}</th><td><i style="width:${(78 * rounds) / most}%"></i><b>${number(rounds)}</b></td></tr>`);
  return `<table class="bars"><caption>${caption}</caption><thead><tr><th scope="col">${head}</th><th scope="col">Rounds</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
}

function columns(hours: Report['hours']): string {
  const most = Math.max(1, ...hours.map(({ rounds }) => rounds));
  // The words of a long day would touch.
  const every = hours.length > 14 ? 3 : 1;
  return `<ol class="columns">${hours.map(({ hour, rounds }, i) => `<li><b>${number(rounds)}</b><i style="height:${(30 * rounds) / most}mm"></i><span>${i % every ? '' : hourText(hour)}</span></li>`).join('')}</ol>`;
}

function table(kind: string, heads: string[], rows: string[][]): string {
  return `<table class="list ${kind}"><thead><tr>${heads.map((head) => `<th scope="col">${head}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

const BEST: Record<Best['what'], [title: string, value: (best: number) => string]> = {
  accuracy: ['Most accurate round', percent],
  reaction: ['Fastest save', reaction],
  combo: ['Longest combo', (best) => many(best, 'save') + ' in a row'],
  saved: ['Most trophies saved', (best) => many(best, 'trophy', 'trophies')],
};

const STYLE = `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
:root { --ink: #04121c; --slate: #28475f; --navy: #005f9e; --blue: #0083c4; --frost: #cdf1fd; --mist: #eefaff; --line: #b4d9ea; }
html { background: #28475f; color: var(--ink); font: 11pt/1.5 "Segoe UI", system-ui, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1, h2, dd, .place { font-family: Bahnschrift, "Segoe UI", system-ui, sans-serif; }
nav { position: sticky; top: 0; z-index: 1; display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 10px 20px; padding: 12px; background: var(--ink); color: #fff; font-weight: 600; }
nav form { display: contents; }
nav label { display: flex; align-items: center; gap: 8px; }
nav select, nav button { font: inherit; min-height: 40px; padding: 6px 14px; border: 2px solid #fff; background: #fff; color: var(--ink); cursor: pointer; }
nav button.save { border-color: #00aeef; background: #00aeef; }
nav :focus-visible { outline: 3px solid #ffd23f; outline-offset: 2px; }
.sheet { position: relative; width: 210mm; height: 297mm; margin: 8mm auto; padding: 16mm 18mm 20mm; background: #fff; overflow: hidden; overflow-wrap: anywhere; break-after: page; }
.sheet:last-child { break-after: auto; }
.first { padding-top: 0; }
.first > img { display: block; width: 210mm; margin: 0 -18mm; }
footer { position: absolute; left: 18mm; right: 18mm; bottom: 9mm; display: flex; justify-content: space-between; color: var(--slate); font-size: 9pt; font-weight: 600; }
h1 { margin-top: 3mm; font-size: 25pt; line-height: 1.15; }
.date { color: var(--navy); font-size: 13pt; font-weight: 600; }
h2 { margin: 9mm 0 1mm; color: var(--navy); font-size: 16pt; line-height: 1.25; }
.sheet > h2:first-child { margin-top: 0; }
.lead { margin-top: 3mm; font-size: 12pt; }
.sample { margin-top: 3mm; padding: 2mm 4mm; border: 2px solid var(--ink); background: #ffd23f; font-weight: 600; }
.figures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4mm 8mm; margin-top: 5mm; }
.figures div { display: flex; flex-direction: column; }
.figures dd { font-size: 23pt; font-weight: 700; line-height: 1.15; }
.figures dt { color: var(--slate); font-weight: 600; }
table { width: 100%; border-collapse: collapse; }
.list { margin-top: 2.5mm; }
.list th { padding: 1.6mm 3mm; background: var(--ink); color: #fff; font-size: 9.5pt; font-weight: 600; text-align: right; }
.list td { height: 8mm; padding: 0 3mm; font-weight: 600; text-align: right; font-variant-numeric: tabular-nums; }
.list tbody tr:nth-child(even) { background: var(--mist); }
.list tbody tr { border-bottom: 1px solid var(--line); }
.list :is(th, td):first-child, .leaders :is(th, td):nth-child(2), .bests :is(th, td) { text-align: left; }
.leaders td:nth-child(2), .leaders td:nth-child(3) { font-weight: 700; }
.leaders :is(th, td):first-child { width: 15mm; text-align: center; }
.place { display: inline-grid; place-content: center; min-width: 6.4mm; height: 6.4mm; border-radius: 4mm; font-weight: 700; }
.p1, .p2, .p3 { border: 1.5px solid var(--ink); }
.p1 { background: #ffd23f; } .p2 { background: var(--line); } .p3 { background: #c9ad6a; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 12mm; margin-top: 4mm; }
.meter + .meter { margin-top: 4mm; }
.meter p:first-child { display: flex; justify-content: space-between; }
.meter p:last-child, .small { color: var(--slate); font-size: 10pt; }
.track { height: 4mm; margin: 1mm 0; border-radius: 1mm; background: var(--frost); }
.track i { display: block; height: 100%; border-radius: 1mm; background: var(--blue); }
table + .small { margin-top: 2mm; }
caption { padding-bottom: 1.5mm; font-weight: 700; text-align: left; }
.bars thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.bars th { width: 34%; padding-right: 3mm; font-weight: 600; text-align: left; line-height: 1.2; }
.bars.wide th { width: 50%; }
.bars td { height: 8.4mm; }
.bars i { display: inline-block; height: 4.6mm; margin-right: 2mm; border-radius: 0 1mm 1mm 0; background: var(--blue); vertical-align: middle; }
.bars b { vertical-align: middle; }
.columns { display: flex; margin-top: 4mm; list-style: none; text-align: center; }
.columns li { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; height: 44mm; }
.columns i { width: 58%; max-width: 6.3mm; border-radius: 1mm 1mm 0 0; background: var(--blue); }
.columns span { width: 100%; height: 6mm; padding-top: 1mm; border-top: 1px solid var(--slate); font-size: 9pt; font-weight: 600; white-space: nowrap; }
.about li { margin: 1mm 0 0 5mm; }
@media print { nav { display: none; } html { background: #fff; } .sheet { margin: 0; } }
`;

const SCRIPT = `document.querySelector('.save').addEventListener('click', () => print());
document.querySelector('form').addEventListener('change', (event) => event.currentTarget.submit());`;

function choices({ day, days, madeUp }: Report): string {
  const known = day === null || days.some((one) => one.day === day) ? days : [{ day, rounds: 0 }, ...days];
  const option = (value: string, text: string, chosen: boolean) => `<option value="${value}"${chosen ? ' selected' : ''}>${text}</option>`;
  return `<nav><form action="/report">
<label>Rounds from <select name="day">${known.map((one) => option(one.day, `${dateText(one.day)} (${number(one.rounds)})`, one.day === day)).join('')}${option('all', 'All days', day === null)}</select></label>
<label>Names <select name="names">${option('shown', 'As on the leaderboard', !madeUp)}${option('made-up', 'Made-up names only', madeUp)}</select></label>
</form><button class="save" type="button">Save as PDF or print</button></nav>`;
}

/** The report as one page that needs nothing else, so it can be saved, printed and sent without internet. */
export function reportPage(report: Report, made: Date): { html: string; policy: string } {
  const { day, days, total, ranked, leaders, bests, bands, hours, paws, awards, controls, madeUp } = report;
  const when = day ? dateText(day) : days.length ? (days.length === 1 ? dateText(days[0]!.day) : `${dateText(days.at(-1)!.day)} to ${dateText(days[0]!.day)}`) : 'No rounds yet';
  const nonce = randomBytes(16).toString('base64');
  const art = readFileSync(new URL('report.png', import.meta.url)).toString('base64');
  const sheets: string[] = [];

  const top = `<img src="data:image/png;base64,${art}" alt="Trophy Cat"><h1>Event report</h1><p class="date">${when}</p>`;
  if (!total.rounds) sheets.push(`${top}<p class="lead">No finished rounds are saved for this time. Play one round to the end, then open the report again.</p>`);
  else {
    const leader = leaders[0];
    const shared = new Set(leaders.filter(({ place }) => place === 1).map(({ name }) => name)).size > 1;
    const span = day ? ` between ${timeText(total.first)} and ${timeText(total.last)}` : ` on ${many(days.length, 'day')}`;
    const lead = `Players finished ${many(total.rounds, 'round')}${span} and saved ${many(total.saved, 'falling trophy', 'falling trophies')}.`
      + (leader ? ` ${shared ? `The best score is ${number(leader.score)} points, shared by ${people(leaders.filter(({ place }) => place === 1).map(({ name }) => name))}.` : `${safe(leader.name)} leads with ${number(leader.score)} points.`}` : '');
    const samples = total.samples ? `<p class="sample">${total.samples === total.rounds ? 'These are made-up practice rounds, not real visitors.' : `${many(total.samples, 'round')} in this report ${total.samples === 1 ? 'is a' : 'are'} made-up practice, not real visitors.`}</p>` : '';
    const board = leaders.length
      ? `<p class="small">${ranked > leaders.length ? `The first ${LEADERS} of ${many(ranked, 'round')}, by score.` : 'Every round on the leaderboard, by score.'}</p>`
        + table('leaders', ['Place', 'Player', 'Score', 'Saved', 'Best combo', 'Accuracy', 'Reaction'], leaders.map((one) =>
          [`<span class="place p${one.place}">${one.place}</span>`, safe(one.name), number(one.score), number(one.saved), number(one.combo), percent(one.accuracy), reaction(one.reaction)]))
      : '<p>Staff cleared the leaderboard, and nobody has played since. The totals above still count those rounds.</p>';
    sheets.push(`${top}${samples}<p class="lead">${lead}</p>
<dl class="figures">${[
      figure(number(total.rounds), 'Rounds finished'), figure(percent(total.accuracy), 'Accuracy'), figure(reaction(total.reaction), 'Average reaction'),
      figure(number(total.saved), 'Trophies saved'), figure(number(total.average), 'Average score'), figure(timePlayed(total.minutes), 'Time played'),
    ].join('')}</dl>
<h2>${day ? 'Leaderboard' : 'Leaderboard of all days'}</h2>${board}`);

    const ways = `<h2>Mouse and arrow keys</h2>${table('ways', ['Controls', 'Rounds', 'Accuracy', 'Average score'], controls.map((one) => [one.controls === 'mouse' ? 'Mouse' : 'Arrow keys', number(one.rounds), percent(one.accuracy), number(one.average)]))}`;
    const falls = total.saved + total.dropped;
    const daily = !day && days.length > 1
      ? `<h2>Day by day</h2>${days.length > DAYS ? `<p class="small">The newest ${DAYS} of ${number(days.length)} days.</p>` : ''}${table('days', ['Day', 'Rounds', 'Trophies saved', 'Accuracy', 'Average score', 'Best score'], days.slice(0, DAYS).map((one) =>
        [dateText(one.day), number(one.rounds), number(one.saved), percent(one.accuracy), number(one.average), number(one.best)]))}`
      : '';
    sheets.push(`<h2>Accuracy</h2><p>How often players hit what they aimed for, and how well they saw through the cat.</p>
<div class="two"><div>${[
      meter('On target', total.accuracy, `${number(total.hits)} of ${many(total.tries, 'click or key press', 'clicks and key presses')} caught something.`),
      meter('Falls saved', share(total.saved, falls), `${number(total.saved)} of ${many(falls, 'falling trophy was', 'falling trophies were')} saved.`),
      meter('Bluffs spotted', share(total.spotted, total.bluffs), `${number(total.spotted)} of ${many(total.bluffs, 'bluff')} did not fool the player.`),
    ].join('')}</div>
<div>${bars('Rounds by accuracy', 'Accuracy', bands)}<p class="small">Players clicked too early ${many(total.early, 'time')}, or ${(total.early / total.rounds).toFixed(1)} times a round.</p></div></div>
${bests.length ? `<h2>Best performances</h2>${table('bests', ['Record', 'Result', 'Player'], bests.map(({ what, value, names }) => [BEST[what][0], BEST[what][1](value), people(names)]))}` : ''}
${daily || ways}`);

    const peak = hours.reduce((most, one) => (one.rounds > most.rounds ? one : most));
    const names = madeUp ? 'Every name in this report was made up by the game.'
      : `Names are made up by the game, unless a player typed a nickname. ${total.nicknames ? `${many(total.nicknames, 'round')} here ${total.nicknames === 1 ? 'has' : 'have'} a typed one.` : 'Nobody here typed one.'}`;
    sheets.push(`<h2>When the booth was busy</h2><p>The busiest hour began at ${hourText(peak.hour)}, with ${many(peak.rounds, 'round')} started${day || days.length === 1 ? '' : ', all days together'}.</p>${columns(hours)}
<h2>Scores and awards</h2><div class="two">${bars('Rounds by paws, the rating for the score', 'Paws', paws)}${bars('Rounds by award', 'Award', awards).replace('class="bars"', 'class="bars wide"')}</div>
${daily && ways}
<h2>About these numbers</h2><ul class="about">
<li>One round is not one person. Somebody who plays twice counts twice.</li>
<li>Only finished rounds are saved. Demos and rounds that were left are not here.</li>
<li>Accuracy is the share of clicks and key presses that caught something.</li>
<li>Reaction runs from the start of a fall to the save, including the way to the trophy. The average is taken over each round's typical save.</li>
${total.cleared ? `<li>Staff cleared ${many(total.cleared, 'round')} from the leaderboard. Cleared rounds still count in the totals.</li>` : ''}
<li>${names} Real names are never asked for.</li>
<li>Trophy Cat is an official entry for the Cloud9 x JetBrains: Sky's The Limit Hackathon 2026, not owned or endorsed by Cloud9 or JetBrains.</li></ul>`);
  }

  const two = (n: number) => String(n).padStart(2, '0');
  const stamp = `${made.getFullYear()}-${two(made.getMonth() + 1)}-${two(made.getDate())} ${two(made.getHours())}:${two(made.getMinutes())}`;
  const body = sheets.map((sheet, i) => `<section class="sheet${i ? '' : ' first'}">${sheet}<footer><span>Trophy Cat event report, made ${dateText(stamp)}, ${timeText(stamp)}</span><span>Page ${i + 1} of ${sheets.length}</span></footer></section>`).join('');
  // The title is also the name that the browser suggests for the PDF.
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Trophy Cat report ${day ?? 'all days'}</title><style>${STYLE}</style></head><body>${choices(report)}<main>${body}</main><script nonce="${nonce}">${SCRIPT}</script></body></html>`;
  return { html, policy: `default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'` };
}
