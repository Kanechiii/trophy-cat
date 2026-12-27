import { describe, expect, it, vi } from 'vitest';
import { Speaker } from '../src/sound/Speaker';
import { Volumes } from '../src/sound/volume';

describe('a browser with no sound', () => {
  it.each([
    ['refuses to open it', () => { throw new Error('no audio device'); }],
    ['has none', () => undefined as unknown as AudioContext],
  ])('that %s never stops the game', (_, open) => {
    const speaker = new Speaker(new Volumes(null), open);
    speaker.play([{ sound: 'drop_metal' }]);
    speaker.unlock();
    expect(speaker.broken).toBe(true);
    speaker.play([{ sound: 'drop_metal' }]);
    speaker.setLevel(3);
    speaker.setVolume('master', 2);
    expect(speaker.volumes.now.master).toBe(2);
    speaker.close();
  });
});

it('tries a failed sound again at a later click, but not at every one', () => {
  const clock = vi.spyOn(performance, 'now').mockReturnValue(1000);
  const open = vi.fn(() => { throw new Error('no audio device'); });
  const speaker = new Speaker(new Volumes(null), open);
  speaker.unlock();
  speaker.unlock();
  expect(open).toHaveBeenCalledTimes(1);
  clock.mockReturnValue(1000 + 9900);
  speaker.unlock();
  expect(open).toHaveBeenCalledTimes(1);
  clock.mockReturnValue(1000 + 10000);
  speaker.unlock();
  expect(open).toHaveBeenCalledTimes(2);
  clock.mockRestore();
});
