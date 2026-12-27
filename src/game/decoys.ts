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
  /** How high it jumps first, and for which share of its time. It tempts people into an early click. */
  hop?: { height: number; share: number };
  /** How far it sways to each side. */
  sway?: number;
};

export const DECOYS: Record<DecoyKind, Decoy> = {
  yarn: { cost: 50, seconds: 1.9, from: 1, radius: 20, hop: { height: 34, share: 0.38 } },
  glass: { cost: 100, seconds: 1.5, from: 2, radius: 20 },
  cactus: { cost: 100, seconds: 1.5, from: 2, radius: 20 },
  fishbowl: { cost: 100, seconds: 1.5, from: 2, radius: 20 },
  papers: { cost: 75, seconds: 2.1, from: 3, radius: 20, sway: 14 },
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

/** Where it is, as pixels from its start and a share of the way down. `share` runs from 0 to 1. */
export function decoyPath(kind: DecoyKind, share: number): { x: number; up: number; down: number } {
  const { hop, sway = 0 } = DECOYS[kind];
  const now = Math.min(1, Math.max(0, share));
  if (hop && now < hop.share) {
    const jump = now / hop.share;
    return { x: 0, up: hop.height * 4 * jump * (1 - jump), down: 0 };
  }
  const fall = hop ? (now - hop.share) / (1 - hop.share) : now;
  // Paper sails, and everything else drops.
  return { x: sway * Math.sin(fall * Math.PI * 3), up: 0, down: sway ? fall ** 1.25 : fall ** 1.8 };
}
