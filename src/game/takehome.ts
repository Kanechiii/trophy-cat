import { FIRST, SECOND } from './shelf';
import { MOST_DIGITS, MOST_LETTERS, isKind } from './nickname';

/** The page that shows a card on a phone. It is online with the game, see `src/card/main.ts`. */
export const CARD_PAGE = 'https://kanechiii.github.io/trophy-cat/card/';

/** What a player takes home. */
export type TakeHome = {
  /** In capitals, as on every screen. */
  name: string;
  award: string;
  trophy: string;
  title: string;
  rank: number;
  score: number;
  saved: number;
  combo: number;
  /** The typical one, in thousandths of a second. Null when nothing was saved. */
  reaction: number | null;
};

// A link holds places in these lists. Only ever add at the end, or cards that people took home change.
const TROPHY = ['trophy_silver_cup', 'trophy_star', 'trophy_yarn', 'trophy_fish', 'trophy_winged_paw', 'trophy_statue', 'trophy_grand_cup', 'trophy_cat_tree'];
const AWARD = ['Emotional Support Human', 'Most Fooled by a Cat', 'Perfect Patience', 'Fastest Paws', 'Cat Whisperer', 'Best Dive'];
const TITLE = ['Curious Kitten', 'Playful Paws', 'Velvet Claws', 'Cool Cat', 'Ice Cold Paws', 'Lightning Paws', 'Laser Pointer Pro', 'Midnight Hunter', 'Nine Lives Legend'];

const VERSION = 1;
const SHAPE = /^1\.(\d{1,2})\.(\d{1,2})\.(\d{1,2})\.([1-9]\d{0,3})\.(-?\d{1,6})\.(\d{1,3})\.(\d{1,3})\.(\d{0,5})\.([A-Z0-9-]{1,40})$/;

/** The whole card as text. Nothing about it is kept anywhere, so the link is the card. */
export function cardCode({ trophy, award, title, rank, score, saved, combo, reaction, name }: TakeHome): string {
  return [VERSION, TROPHY.indexOf(trophy), AWARD.indexOf(award), TITLE.indexOf(title), rank, score, saved, combo, reaction ?? '', name.toUpperCase().replaceAll(' ', '-')].join('.');
}

/** A browser keeps everything after the # to itself, so no website gets to see it. */
export const cardLink = (card: TakeHome): string => `${CARD_PAGE}#${cardCode(card)}`;

const [first, second] = [FIRST, SECOND].map((words) => new Set(words.map((word) => word.toUpperCase())));

/** Only a name that the game itself makes or takes. Anybody can write a link, and nobody should write a message on a card. */
function readName(text: string): string | null {
  const words = text.split('-');
  if (words.length === 2 && first!.has(words[0]!) && second!.has(words[1]!)) return words.join(' ');
  const [name, number, ...more] = words;
  if (!name || name.length > MOST_LETTERS || name.replace(/\D/g, '').length > MOST_DIGITS || more.length) return null;
  if (number !== undefined && !/^([2-9]|[1-9]\d{1,3})$/.test(number)) return null;
  return isKind(name) ? words.join(' ') : null;
}

/** The card in a link, or null for anything the game did not make. */
export function readCard(code: string): TakeHome | null {
  const parts = SHAPE.exec(code);
  if (!parts) return null;
  const [trophy, award, title] = [TROPHY[+parts[1]!], AWARD[+parts[2]!], TITLE[+parts[3]!]];
  const name = readName(parts[9]!);
  if (!trophy || !award || !title || !name) return null;
  const [rank, score, saved, combo] = parts.slice(4, 8).map(Number) as [number, number, number, number];
  return { name, award, trophy, title, rank, score, saved, combo, reaction: parts[8] ? Number(parts[8]) : null };
}
