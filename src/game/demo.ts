import type { RoundState } from './round';
import { HEIGHT, WIDTH } from './screen';

/** Pixels a second. */
const HAND_SPEED = 420;
const REACTION = 0.3;

/** The pointer that plays by itself while nobody is there. It lets every third trophy fall. */
export class DemoHand {
  x = WIDTH * 0.8;
  y = HEIGHT * 0.8;
  private seen = 0;
  private wasFalling = new Set<number>();
  private missed = new Set<number>();

  /** Moves the pointer. Returns true when it clicks. */
  step(seconds: number, state: RoundState): boolean {
    const falling = state.trophies.filter((t) => t.phase === 'falling');
    for (const t of falling) {
      if (this.wasFalling.has(t.id)) continue;
      this.seen++;
      if (this.seen % 3 === 0) this.missed.add(t.id);
      else this.missed.delete(t.id);
    }
    this.wasFalling = new Set(falling.map((t) => t.id));

    const target = falling.find((t) => t.time >= REACTION && !this.missed.has(t.id));
    if (!target) return false;
    const distance = Math.hypot(target.x - this.x, target.y - this.y);
    const share = Math.min(1, (HAND_SPEED * seconds) / Math.max(distance, 1e-9));
    this.x += (target.x - this.x) * share;
    this.y += (target.y - this.y) * share;
    return share === 1;
  }
}
