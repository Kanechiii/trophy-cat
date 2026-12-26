/** One picture on the clock's face: a frame of `digits`, or of `digits_small`, and where its middle goes, counted from the middle of the face. */
export type Mark = { sheet: 'digits' | 'digits_small'; mark: number; x: number };

/** The colon comes after the ten digits in `digits_small`. */
const COLON = 10;

/** Minutes and seconds in small digits, then big ones for the last minute. Both sit in the middle of the face. */
export function clockFace(left: number): Mark[] {
  const seconds = Math.max(0, Math.ceil(left - 1e-9));
  if (seconds < 60) {
    const text = String(seconds);
    return [...text].map((digit, i) => ({ sheet: 'digits', mark: Number(digit), x: (i - (text.length - 1) / 2) * 8 }));
  }
  const rest = seconds % 60;
  // Five pixels for a digit and two for the colon, one apart: 20 in all.
  return [Math.floor(seconds / 60), COLON, Math.floor(rest / 10), rest % 10].map((mark, i) => ({ sheet: 'digits_small', mark, x: -7.5 + [0, 6, 9, 15][i]! }));
}
