export const MOODS: readonly { name: string; from: number; points: number; fallSeconds: number }[] = [
  { name: 'Curious', from: 0, points: 1, fallSeconds: 1.5 },
  { name: 'Cheeky', from: 600, points: 2, fallSeconds: 1.2 },
  { name: 'Scheming', from: 2100, points: 3, fallSeconds: 1.05 },
  { name: 'Zoomies', from: 5600, points: 4, fallSeconds: 0.95 },
  { name: 'Boss Cat', from: 11500, points: 5, fallSeconds: 0.9 },
];

export function moodFor(score: number): number {
  let mood = 0;
  for (let i = 1; i < MOODS.length; i++) {
    const next = MOODS[i];
    if (next && score >= next.from) mood = i;
    else break;
  }
  return mood;
}

/** What a click on a trophy that is not falling costs, times what a save is worth now. The score may go below zero. */
export const EARLY_COST = 50;
/** The golden trophy pays this on top of the doubled save, and a click before it falls costs this many times more. */
export const GOLDEN = { bonus: 1500, early: 4 } as const;
/** Within this many seconds of paying, another early click costs nothing more, so one nervous moment is not a disaster. */
export const EARLY_REST = 0.5;

/** What a click on the falling glass costs, times what a save is worth now. */
export const GLASS_COST = 100;

export function savePoints(o: { fallShare: number; streak: number; mood: number; gold: boolean }): number {
  const fallRemaining = 1 - o.fallShare;
  const streakBonus = Math.min(4 * o.streak, 40);
  const moodPoints = MOODS[o.mood]!.points;
  const goldMultiplier = o.gold ? 2 : 1;
  return Math.round((50 + 100 * fallRemaining + streakBonus) * moodPoints * goldMultiplier);
}