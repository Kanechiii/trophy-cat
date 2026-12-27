import type { Change } from './game/records';

export const RECORDS_KEY = 'trophy-cat.records.v1';
/** About a week of players without the database. */
const MOST_WAITING = 2000;
const TRY_AGAIN_SECONDS = 5;

type Waiting = Change & { change_id: string };
type Store = Pick<Storage, 'getItem' | 'setItem'>;
/** `refused` is for a change the database will never take. */
export type Answer = 'saved' | 'refused' | 'later';

/** Changes on their way to the booth database. They wait in the browser until it has them, so a closed booth program loses nothing. */
export class Records {
  private memory: Waiting[] = [];
  private blocked = false;
  private sending = false;

  constructor(private readonly store: () => Store, private readonly send: (change: Change) => Promise<Answer>) {}

  add(change: Change) {
    this.write([...this.read(), { ...change, change_id: `${Date.now()}-${Math.floor(Math.random() * 1e9)}` }].slice(-MOST_WAITING));
    void this.flush();
  }

  /** Oldest first, one at a time, because a new name must come after its round. */
  async flush() {
    if (this.sending) return;
    this.sending = true;
    try {
      for (let next = this.read()[0]; next; next = this.read()[0]) {
        const { change_id, ...change } = next;
        const answer = await this.send(change).catch((): Answer => 'later');
        if (answer === 'later') return;
        if (answer === 'refused') console.error('The booth database refused a change of this kind:', change.kind);
        // Read again, because a round may have ended meanwhile.
        this.write(this.read().filter((waiting) => waiting.change_id !== change_id));
      }
    } finally {
      this.sending = false;
    }
  }

  private read(): Waiting[] {
    if (this.blocked) return this.memory;
    try {
      const saved = JSON.parse(this.store().getItem(RECORDS_KEY) ?? '[]');
      return Array.isArray(saved) ? saved.filter((change) => typeof change?.change_id === 'string') : [];
    } catch {
      return this.memory;
    }
  }

  private write(waiting: Waiting[]) {
    this.memory = waiting;
    try {
      this.store().setItem(RECORDS_KEY, JSON.stringify(waiting));
      this.blocked = false;
    } catch {
      this.blocked = true;
    }
  }
}

async function post(change: Change): Promise<Answer> {
  const { status } = await fetch('/records', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(change), signal: AbortSignal.timeout(5000) });
  return status === 204 ? 'saved' : status === 400 ? 'refused' : 'later';
}

let records: Records | null = null;

/** Only the booth program puts this mark in the page. */
export const hasDatabase = () => !!document.querySelector('meta[name="trophy-cat-booth"]');

/** Without the database the game sends and keeps nothing extra. */
export function startRecords() {
  if (!hasDatabase()) return;
  records = new Records(() => window.localStorage, post);
  void records.flush();
  setInterval(() => void records!.flush(), TRY_AGAIN_SECONDS * 1000);
}

export const record = (change: Change) => records?.add(change);
