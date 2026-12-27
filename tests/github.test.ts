import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { PROFILE, REPOSITORY } from '../src/art/github';

it("is GitHub's own file, unchanged", () => {
  const checksum = createHash('sha256').update(readFileSync('third-party/github/mark-github-24.svg')).digest('hex');
  expect(readFileSync('third-party/github/README.md', 'utf8')).toContain(checksum);
});

it('links to the right account and repository', () => {
  expect(PROFILE).toBe('https://github.com/Kanechiii');
  expect(REPOSITORY).toBe('https://github.com/Kanechiii/trophy-cat');
});
