import { readFileSync } from 'node:fs';
import { crc32, inflateSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { ARROW, arrowPicture } from '../src/art/arrow';

/** Reads a PNG with a palette, and gives every pixel as red, green, blue and how solid it is. */
function read(file: Buffer) {
  const parts: Record<string, Buffer> = {};
  for (let at = 8; at < file.length; ) {
    const length = file.readUInt32BE(at);
    const body = file.subarray(at + 4, at + 8 + length);
    expect(file.readUInt32BE(at + 8 + length)).toBe(crc32(body));
    parts[body.toString('latin1', 0, 4)] = body.subarray(4);
    at += 12 + length;
  }
  const [width, height] = [parts.IHDR!.readUInt32BE(0), parts.IHDR!.readUInt32BE(4)];
  expect([...parts.IHDR!.subarray(8, 10)]).toEqual([8, 3]);
  const raw = inflateSync(parts.IDAT!);
  const lines: number[][] = [];
  for (let y = 0; y < height; y++) {
    const [kind, ...line] = raw.subarray(y * (width + 1), (y + 1) * (width + 1));
    for (let x = 0; x < width; x++) {
      const [left, up, corner] = [line[x - 1] ?? 0, lines[y - 1]?.[x] ?? 0, lines[y - 1]?.[x - 1] ?? 0];
      const guess = left + up - corner;
      const [a, b, c] = [left, up, corner].map((one) => Math.abs(guess - one)) as [number, number, number];
      const paeth = a <= b && a <= c ? left : b <= c ? up : corner;
      line[x] = (line[x]! + [0, left, up, (left + up) >> 1, paeth][kind!]!) & 255;
    }
    lines.push(line);
  }
  return lines.map((line) => line.map((i) => [...parts.PLTE!.subarray(i * 3, i * 3 + 3), parts.tRNS?.[i] ?? 255].join()));
}
const written = (...of: Parameters<typeof arrowPicture>) => read(Buffer.from(arrowPicture(...of).split(',')[1]!, 'base64'));

it('is the arrow of the art, pixel for pixel', () => {
  const sheet = JSON.parse(readFileSync('public/assets/sprites/cursor.json', 'utf8')) as { frames: { frame: { x: number; y: number; w: number; h: number } }[] };
  const art = read(readFileSync('public/assets/sprites/cursor.png'));
  for (const { frame } of sheet.frames) {
    expect([frame.w, frame.h]).toEqual([ARROW[0]!.length, ARROW.length]);
    expect(written({ width: frame.w, height: frame.h, x: 0, y: 0 }, 1)).toEqual(art.slice(frame.y, frame.y + frame.h).map((line) => line.slice(frame.x, frame.x + frame.w)));
  }
});

it('keeps its place in the picture, with every pixel as large as the next', () => {
  const small = written({ width: 20, height: 22, x: 3, y: 3 }, 1);
  expect(small[3]![2]).toBe('0,0,0,0');
  expect(small[3]![3]).toBe('4,18,28,255');
  // Large enough for more than one block of the file.
  for (const scale of [2, 13]) expect(written({ width: 20, height: 22, x: 3, y: 3 }, scale)).toEqual(small.flatMap((line) => Array(scale).fill(line.flatMap((pixel) => Array(scale).fill(pixel)))));
});
