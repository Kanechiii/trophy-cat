/** Things that fall to trick people. A click right on one costs points, and leaving it alone costs nothing. Only one is in the air at a time. */
export const DECOY_KINDS = ['yarn', 'glass', 'cactus', 'fishbowl', 'papers', 'alarm', 'cardboard'] as const;
export type DecoyKind = (typeof DECOY_KINDS)[number];

type Decoy = {
  /** What a click costs, times what a save is worth now. */
  cost: number;
  /** From the shelf to the floor. */
  seconds: number;
  /** The first mood it falls in. The trickiest ones wait for Boss Cat. */
  from: number;
  /** How close a click has to be. Smaller than a trophy's, so only a click right on it counts. */
  radius: number;
  /** It bounces on the shelf first: how high, and for which share of its time. It tempts people into an early click. */
  hops?: { height: number; share: number }[];
  /** How far it sways to each side. */
  sway?: number;
};

export const DECOYS: Record<DecoyKind, Decoy> = {
  yarn: { cost: 50, seconds: 2.2, from: 1, radius: 20, hops: [{ height: 34, share: 0.33 }, { height: 15, share: 0.2 }] },
  glass: { cost: 100, seconds: 1.5, from: 2, radius: 20 },
  cactus: { cost: 100, seconds: 1.5, from: 2, radius: 20 },
  fishbowl: { cost: 100, seconds: 1.5, from: 2, radius: 20 },
  papers: { cost: 75, seconds: 2.4, from: 3, radius: 22, sway: 24 },
  alarm: { cost: 150, seconds: 1.4, from: 4, radius: 20 },
  cardboard: { cost: 150, seconds: 1.4, from: 4, radius: 20 },
};

export const decoysFor = (mood: number): DecoyKind[] => DECOY_KINDS.filter((kind) => DECOYS[kind].from <= mood);

/** One nobody has seen in this round comes first, the newest of the mood before the others. After that anything but the last one. */
export function nextDecoy(mood: number, seen: readonly DecoyKind[], random: () => number): DecoyKind | null {
  const open = decoysFor(mood);
  const fresh = open.filter((kind) => !seen.includes(kind));
  const newest = Math.max(...fresh.map((kind) => DECOYS[kind].from));
  const choices = fresh.length ? fresh.filter((kind) => DECOYS[kind].from === newest) : open.filter((kind) => open.length === 1 || kind !== seen.at(-1));
  return choices[Math.floor(random() * choices.length)] ?? null;
}

/** Swings of the papers on the way down, counted in half circles. */
const SWINGS = 3;
export const swingAt = (share: number) => share * Math.PI * SWINGS;

/** Where it is, as pixels from its start and a share of the way down. `share` runs from 0 to 1. `touch` says how long ago it last touched the shelf, as a share, while it still bounces there. */
export function decoyPath(kind: DecoyKind, share: number): { x: number; up: number; down: number; touch?: number } {
  const { hops = [], sway } = DECOYS[kind];
  const now = Math.min(1, Math.max(0, share));
  let from = 0;
  for (const hop of hops) {
    const jump = (now - from) / hop.share;
    if (jump < 1) return { x: 0, up: hop.height * 4 * jump * (1 - jump), down: 0, touch: Math.min(now - from, from + hop.share - now) };
    from += hop.share;
  }
  const fall = (now - from) / (1 - from);
  if (!sway) return { x: 0, up: 0, down: fall ** 1.8 };
  // Paper glides through the middle of each swing, and nearly stops in the air at its ends.
  const angle = swingAt(fall);
  return { x: sway * Math.sin(angle), up: 0, down: fall + (0.85 * Math.sin(2 * angle)) / (2 * SWINGS * Math.PI) };
}
