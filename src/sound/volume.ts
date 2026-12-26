export type VolumeName = 'master' | 'music' | 'effects';
/** Steps from 0, silent, to 10, full. */
export type VolumeLevels = Record<VolumeName, number>;
export type Store = Pick<Storage, 'getItem' | 'setItem'>;

export const DEFAULT_VOLUMES: Readonly<VolumeLevels> = { master: 8, music: 6, effects: 8 };
const KEY = 'trophy-cat-sound';

const usable = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const step = (value: number) => Math.min(10, Math.max(0, Math.round(value)));

/** Ears hear squares more evenly than plain numbers, so step 5 sounds like about half. */
export const gainFor = (level: number) => (level / 10) ** 2;

/** The three volumes, kept on this computer. Works for this visit even if the browser blocks saving. */
export class Volumes {
  readonly now: VolumeLevels = { ...DEFAULT_VOLUMES };

  constructor(private readonly store: Store | null) {
    try {
      const saved: unknown = JSON.parse(store?.getItem(KEY) ?? 'null');
      if (!saved || typeof saved !== 'object') return;
      for (const name of Object.keys(this.now) as VolumeName[]) {
        const value = (saved as Record<string, unknown>)[name];
        if (usable(value)) this.now[name] = step(value);
      }
    } catch {
      // Damaged or blocked: keep the defaults.
    }
  }

  set(name: VolumeName, level: number) {
    if (!usable(level)) return;
    this.now[name] = step(level);
    try {
      this.store?.setItem(KEY, JSON.stringify(this.now));
    } catch {
      // Not saved, but it still applies until the page closes.
    }
  }
}
