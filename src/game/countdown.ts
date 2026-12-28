/** The last seconds, when the clock beats harder and harder. */
export const LAST_SECONDS = 10;

/** Time is up: everything stops in the air this long, so nobody wonders where the last trophy went. Then the result comes. */
export const TIME_UP_SECONDS = 1.2;

/** How big the clock is drawn. From 10 seconds down it jumps on every second, and twice a second for the last three. */
export function clockSize(left: number): number {
  if (left <= 0 || left > LAST_SECONDS) return 1;
  const beat = left <= 3 ? 0.5 : 1;
  const since = (Math.ceil(left / beat) * beat - left) / beat;
  const strength = 0.12 + 0.33 * (1 - left / LAST_SECONDS);
  return 1 + strength * (1 - since) ** 3;
}
