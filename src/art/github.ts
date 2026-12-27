import mark from '../../third-party/github/mark-github-24.svg?inline';
import { isFull } from '../fullscreen';
import { SharpPicture, type Spot } from './sharp';

export const PROFILE = 'https://github.com/Kanechiii';
export const REPOSITORY = `${PROFILE}/trophy-cat`;

export const githubMark = (id: string, spot: Spot) => new SharpPicture(id, 'GitHub', mark, spot);

/**
 * Opens a page on GitHub in a new tab, so the game stays where it is. In full screen, as at a booth, or without
 * internet it opens nothing and says no. The page then shows the address instead.
 */
export function openGithub(address: string): boolean {
  if (isFull() || !navigator.onLine) return false;
  window.open(address, '_blank', 'noopener');
  return true;
}
