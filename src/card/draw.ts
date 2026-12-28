import { PAWS, RESULT_CARD, rankLook } from '../art/leaderboard';
import { reactionText } from '../game/report';
import { pawsFor } from '../game/shelf';
import type { TakeHome } from '../game/takehome';
import type { Art, Pen } from './art';

/** The whole picture in game pixels: the cat, the player's card as it was at the booth, the skill title and where the game is. */
export const PICTURE = { width: 212, height: 380 };
const MIDDLE = PICTURE.width / 2;
/** The cat sits on the card, with room for its ears. */
const CARD_TOP = 98;
export const CARD_Y = CARD_TOP + RESULT_CARD.height / 2;
const TITLE_Y = 325;
/** Seconds after the page is ready. */
const AT = { open: 0.3, trophy: 0.45, name: 0.6, paws: 0.7, points: 0.75, counted: 1.5, fields: 1, title: 1.6 };
const EVERY = 0.09;
/** By then everything is there. The picture to keep looks like this. */
export const DONE = 3;
/** Where and when the trophy sparkles, in a loop. */
const SPARKLES = [[-20, -14, 0], [19, 2, 0.7], [-15, 14, 1.4], [15, -18, 2.1]] as const;
const SPARKLE_LOOP = 2.8;

export const sheetsFor = (card: TakeHome | null): string[] => [
  'cat_moods', 'result_card', 'bold_ink', 'letters', 'panels',
  ...(card ? [card.trophy, 'medals', 'icons', 'effects', 'points_edge', card.score < 0 ? 'points_red' : 'points_gold', 'take_home_title'] : ['trophy_silver_cup']),
];

/** The sky of the game's first page, at the bottom of whatever it is drawn on. */
export function drawSky(pen: Pen, art: Art, width: number, height: number) {
  const { sky } = art;
  pen.fillStyle = '#00aeef';
  pen.fillRect(0, 0, width, height);
  for (let x = Math.floor((width - sky.width) / 2) % sky.width - sky.width; x < width; x += sky.width) pen.drawImage(sky, x, height - sky.height);
}

const cat = (pen: Pen, art: Art, seconds: number, clip = 'purr') => art.draw(pen, 'cat_moods', art.at('cat_moods', clip, seconds), MIDDLE, CARD_TOP + 2);
const where = (pen: Pen, art: Art) => {
  art.words(pen, 'bold_ink', 'TROPHY CAT', MIDDLE, 355);
  art.words(pen, 'letters', 'KANECHIII.GITHUB.IO/TROPHY-CAT', MIDDLE, 369);
};

/** `tapped` is how long ago somebody touched the trophy. */
export function drawCard(pen: Pen, art: Art, card: TakeHome, seconds: number, tapped = Infinity) {
  const { trophy, medal, rank, name, paws, points, word, field, award } = RESULT_CARD;
  const look = rankLook(card.rank);
  const [x, y] = [MIDDLE, CARD_Y];
  cat(pen, art, seconds);
  where(pen, art);
  const opening = seconds < AT.open;
  art.draw(pen, 'result_card', opening ? art.at('result_card', `open_${look}`, seconds * (3 / 20 / AT.open)) : `still_${look}_0`, x, y);
  if (seconds >= AT.trophy) {
    art.words(pen, 'bold_ink', card.award.toUpperCase(), x, y + award);
    const age = Math.min(tapped, seconds - AT.trophy);
    art.draw(pen, card.trophy, age < 0.9 ? art.at(card.trophy, 'saved', age) : 'still_0', x + trophy.x, y + trophy.y);
    art.draw(pen, 'medals', art.at('medals', look, seconds), x + medal.x, y + medal.y);
    art.words(pen, 'letters', String(card.rank), x + rank.x, y + rank.y);
  }
  if (seconds >= AT.counted) {
    for (const [dx, dy, from] of SPARKLES) {
      const age = (seconds - AT.counted - from + SPARKLE_LOOP) % SPARKLE_LOOP;
      if (age < 0.25) art.draw(pen, 'effects', art.at('effects', 'sparkle', age), x + trophy.x + dx, y + trophy.y + dy);
    }
  }
  if (seconds >= AT.name) art.words(pen, 'bold_ink', card.name, x, y + name);
  for (let i = 0; i < PAWS; i++) if (seconds >= AT.paws + i * EVERY) art.draw(pen, 'icons', i < pawsFor(card.score) ? 'paw_on_0' : 'paw_off_0', x + (i - (PAWS - 1) / 2) * paws.step, y + paws.y);
  if (seconds >= AT.points) {
    const share = Math.min(1, (seconds - AT.points) / (AT.counted - AT.points));
    const text = `*${Math.round(card.score * (1 - (1 - share) ** 3)).toLocaleString('en-US')}`;
    for (const layer of ['points_edge', card.score < 0 ? 'points_red' : 'points_gold']) art.words(pen, layer, text, x, y + points, { scale: 2 });
    art.words(pen, 'letters', 'POINTS', x, y + word);
  }
  const fields = [['saved', String(card.saved), 'SAVED'], ['combo', String(card.combo), 'COMBO'], ['reaction', reactionText(card.reaction === null ? null : card.reaction / 1000), 'REACTION']] as const;
  fields.forEach(([icon, value, label], i) => {
    if (seconds < AT.fields + i * EVERY) return;
    const middle = x + field.x[i]!;
    const left = Math.round(middle - (13 + value.length * 8) / 2);
    art.draw(pen, 'icons', `${icon}_0`, left + 5, y + field.number);
    art.words(pen, 'bold_ink', value, left + 14, y + field.number, { start: true });
    art.words(pen, 'letters', label, middle, y + field.word);
  });
  if (seconds >= AT.title) {
    art.draw(pen, 'take_home_title', 'still_0', x, TITLE_Y);
    art.words(pen, 'letters', 'YOUR SKILL TITLE', x, TITLE_Y - 9);
    art.words(pen, 'bold_ink', card.title.toUpperCase(), x, TITLE_Y + 5);
  }
}

/** A link without a card in it, such as one that lost its end on the way. */
export function drawEmpty(pen: Pen, art: Art, seconds: number) {
  const { trophy, award, name } = RESULT_CARD;
  cat(pen, art, seconds, 'nap');
  where(pen, art);
  art.draw(pen, 'result_card', 'still_plain_0', MIDDLE, CARD_Y);
  art.draw(pen, 'trophy_silver_cup', art.at('trophy_silver_cup', 'wobble', seconds), MIDDLE + trophy.x, CARD_Y + trophy.y);
  art.words(pen, 'bold_ink', 'NO CARD IN HERE', MIDDLE, CARD_Y + award);
  // Covers the three fields for numbers, which have nothing to show.
  pen.fillStyle = '#fff';
  pen.fillRect(MIDDLE - RESULT_CARD.width / 2 + 4, CARD_Y + 60, RESULT_CARD.width - 8, 36);
  ['SCAN THE CODE AGAIN,', 'OR WIN A TROPHY', 'OF YOUR OWN.'].forEach((line, i) => art.words(pen, 'bold_ink', line, MIDDLE, CARD_Y + name + 28 + i * 18));
}
