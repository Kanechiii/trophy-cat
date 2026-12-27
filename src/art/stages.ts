import type { CatClip } from '../game/tricks';
import type { PlaceId } from './places';

export const BOSS_MOOD = 4;

export type CatSheet = 'cat_moods' | 'cat_right' | 'cat_left' | 'cat_tricks';
/** Boss Cat has red eyes, a crown and a spiked collar. Its sheets have the same cells, clips and events. */
export const catSheet = (sheet: CatSheet, mood: number): string => (mood >= BOSS_MOOD ? `${sheet}_boss` : sheet);
/** The clip that shows the crown for the first time. */
export const BOSS_ENTRANCE: CatClip = 'boss_rise';

/** `behind`: under the wall picture, so it only shows through the wall's holes. */
type Stage = { sheet: string; clip: string; x: number; y: number; behind: boolean };

/** The aura of Boss Cat. Keep it on the cat's own spot, one depth behind it. Its clip `rise` plays once, together with BOSS_ENTRANCE. */
export const AURA = 'boss_aura';
export function bossAura(clip: string, finale = false): string {
  if (clip === BOSS_ENTRANCE) return 'rise';
  // A leap is one long stride, so it burns the same way.
  const moving = /^(?:run|leap)_(left|right)$/.exec(clip);
  if (moving) return `run_${moving[1]}`;
  return finale ? 'surge' : 'burn';
}

/** Stones and dust when the finale begins, behind the cat and the trophies. Upper left corner of one tile, which repeats every `width` pixels. */
export function aftershock(place: PlaceId): { sheet: string; first: string; then: string; x: number; y: number; width: number; behind: boolean } {
  return { sheet: 'aftershock', first: 'burst', then: 'dust', x: 0, y: 0, width: 240, behind: place === 'arena' };
}

/** Sparks that rise behind the trophies. Upper left corner of one tile, which repeats every 480 pixels. In the arena they stay clear of the Cloud9 board. */
export function sparks(place: PlaceId, mood: number, finale = false): Stage | null {
  if (mood < BOSS_MOOD - 1) return null;
  return { sheet: 'mood_air', clip: mood < BOSS_MOOD ? 'few' : finale ? 'finale' : 'many', x: 0, y: 6, behind: place === 'arena' };
}

/** The colour of the mark on the floor under a falling trophy, or null for the dark one it is drawn with. The demo stays in the daylight look. */
export function markColour(mood: number, demo: boolean): number | null {
  if (demo || mood < 2) return null;
  return mood < BOSS_MOOD - 1 ? 0x8fe0fb : 0xff9db0;
}
