/** Waits before each new try, in seconds. Together with the stalls this gives a bad connection over a minute. */
export const WAITS = [0.5, 1, 2, 4];
/** Nothing arrived for this long, so something is stuck and asking again helps more than waiting. */
export const STALL_SECONDS = 15;

const pause = (seconds: number) => new Promise((ready) => setTimeout(ready, seconds * 1000));

async function once(address: string, size: number, again: boolean, more: (bytes: number) => void): Promise<Uint8Array<ArrayBuffer>> {
  const stop = new AbortController();
  let stall: ReturnType<typeof setTimeout> | undefined;
  const alive = () => {
    clearTimeout(stall);
    stall = setTimeout(() => stop.abort(new Error('nothing arrives any more')), STALL_SECONDS * 1000);
  };
  alive();
  try {
    // A second try must not get the same broken answer out of the browser's own store.
    const answer = await fetch(address, { signal: stop.signal, cache: again ? 'reload' : 'default' });
    if (!answer.ok || !answer.body) throw new Error(`answer ${answer.status}`);
    const all = new Uint8Array(size);
    let got = 0;
    for (const reader = answer.body.getReader(); ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      alive();
      if (got + value.length > size) throw new Error('too long');
      all.set(value, got);
      more((got += value.length));
    }
    if (got !== size) throw new Error(`${got} of ${size} bytes`);
    return all;
  } finally {
    clearTimeout(stall);
  }
}

/** Gets a file of a known size, and tries again after a wrong answer, a cut or a stall. `more` hears how many bytes are there. */
export async function fetchPatiently(address: string, size: number, more: (bytes: number) => void): Promise<Uint8Array<ArrayBuffer>> {
  for (let i = 0; ; i++) {
    try {
      return await once(address, size, i > 0, more);
    } catch (error) {
      if (i >= WAITS.length) throw new Error(`${address}: ${error instanceof Error ? error.message : error}`);
      await pause(WAITS[i]!);
    }
  }
}
