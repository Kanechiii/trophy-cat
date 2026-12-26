import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity';

export const MOST_LETTERS = 10;
/** Enough for a lucky number or a year, and too few for a phone number. */
export const MOST_DIGITS = 4;

const digits = (name: string) => name.replace(/\D/g, '').length;

/** Adds one typed letter or digit. Anything else, or one too many, changes nothing. */
export function typeInto(name: string, typed: string): string {
  const letter = typed.toUpperCase();
  if (!/^[A-Z0-9]$/.test(letter) || name.length >= MOST_LETTERS) return name;
  return /\d/.test(letter) && digits(name) >= MOST_DIGITS ? name : name + letter;
}

/**
 * Words the library does not look for. ROT13, so nobody has to read them here:
 * `any` is refused anywhere in a name, and `whole` only as the full name, because it hides in harmless ones.
 */
const ANY = ['uvgyre', 'anmv', 'encvfg', 'cbea', 'gnatvan', 'chgnatvan', 'cbxcbx', 'zvreqn', 'chgnva', 'fpurvff', 'fhvpvqr', 'cnrqb', 'wvunq', 'xvyylbh', 'zbyrfg'];
const WHOLE = ['xxx', 'xvyy', 'xlf', 'fgsh', 'jgs', 'tntb', 'obob', 'chgn', 'chgb', 'cbgn', 'encr', 'flug', 'fuvg', 'nff', 'nany', 'frk', 'frkl', 'encrq', 'vfvf', 'cvff', 'gvgf', 'cravf', 'shp', 'shx', 'fcvp', 'ovpgu', '88', '1488'];
const plain = (word: string) => word.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));
const [any, whole] = [ANY.map(plain), WHOLE.map(plain)];

const matcher = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });
/** Digits that stand in for letters. A 1 can be an I or an L. */
const readings = (name: string) => ['i', 'l'].map((one) => name.toLowerCase()
  .replace(/0/g, 'o').replace(/1/g, one).replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/6/g, 'g').replace(/7/g, 't').replace(/8/g, 'b').replace(/9/g, 'g'));
const once = (word: string) => word.replace(/(.)\1+/g, '$1');

/** False for a name that should not be on a public screen. No list is complete, so staff can still clear the shelf. */
export function isKind(name: string): boolean {
  const low = name.toLowerCase();
  return ![low, ...readings(name)].some((text) =>
    matcher.hasMatch(text) || whole.includes(text) || any.some((word) => text.includes(word) || once(text).includes(once(word))));
}

/** Two players can pick the same name, so the second becomes "ACE 2". */
export function ownName(name: string, taken: ReadonlySet<string>): string {
  if (!taken.has(name)) return name;
  let n = 2;
  while (taken.has(`${name} ${n}`)) n++;
  return `${name} ${n}`;
}
