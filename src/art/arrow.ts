/**
 * The arrow of `cursor.png`, one letter for each pixel: o is ink, # is white and a dot is clear. The browser's cursor is written
 * from this as a file, because Safari can freeze for 15 seconds when it has to give a drawn picture back.
 */
export const ARROW = [
  'oo..........',
  'o#oo........',
  'o##oo.......',
  'o###oo......',
  'o####oo.....',
  'o#####oo....',
  'o######oo...',
  'o#######oo..',
  'o#########o.',
  'o##########o',
  'o######ooooo',
  'o###o###o...',
  'o##oo###oo..',
  'o#oooo###o..',
  'oo...o###oo.',
  '.....oo##oo.',
  '......oooo..',
  '......oo....',
];
const COLOURS = { '.': [0, 0, 0, 0], o: [4, 18, 28, 255], '#': [255, 255, 255, 255] };
const LETTERS = Object.keys(COLOURS);

/** The two sums that a PNG file carries. A wrong one makes the browser refuse the picture. */
function crc(bytes: number[]) {
  let sum = -1;
  for (const byte of bytes) {
    sum ^= byte;
    for (let bit = 0; bit < 8; bit++) sum = (sum >>> 1) ^ (sum & 1 ? 0xedb88320 : 0);
  }
  return ~sum;
}
function adler(bytes: number[]) {
  let [a, b] = [1, 0];
  for (const byte of bytes) b = (b + (a = (a + byte) % 65521)) % 65521;
  return b * 65536 + a;
}

const four = (n: number) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const two = (n: number) => [n & 255, n >> 8];
function chunk(name: string, data: number[]) {
  const body = [...Array.from(name, (letter) => letter.charCodeAt(0)), ...data];
  return four(data.length).concat(body, four(crc(body)));
}

type Cell = { width: number; height: number; x: number; y: number };

/** The arrow as a PNG file in an address. `cell` is the whole picture and where the arrow lies in it, in pixels of the art. */
export function arrowPicture({ width, height, x, y }: Cell, scale: number): string {
  const lines: number[] = [];
  for (let row = 0; row < height; row++) {
    // Every line of a PNG starts with a zero here: it is stored as it is.
    const line = [0];
    for (let column = 0; column < width; column++) line.push(...Array<number>(scale).fill(LETTERS.indexOf(ARROW[row - y]?.[column - x] ?? '.')));
    for (let i = 0; i < scale; i++) for (const value of line) lines.push(value);
  }
  // Not squeezed, in blocks of at most 65535 bytes.
  const stored = [0x78, 0x01];
  for (let from = 0; from < lines.length; from += 65535) {
    const block = lines.slice(from, from + 65535);
    stored.push(Number(from + 65535 >= lines.length), ...two(block.length), ...two(~block.length & 65535));
    for (const byte of block) stored.push(byte);
  }
  const colours = Object.values(COLOURS);
  const file = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].concat(
    chunk('IHDR', [...four(width * scale), ...four(height * scale), 8, 3, 0, 0, 0]),
    chunk('PLTE', colours.flatMap((colour) => colour.slice(0, 3))),
    chunk('tRNS', colours.map((colour) => colour[3]!)),
    chunk('IDAT', stored.concat(four(adler(lines)))),
    chunk('IEND', []),
  );
  let text = '';
  for (const byte of file) text += String.fromCharCode(byte);
  return `data:image/png;base64,${btoa(text)}`;
}
