import mark from '../../third-party/github/mark-github-24.svg?inline';
import { isFull } from '../fullscreen';
import { SharpPicture, type Spot } from './sharp';

export const PROFILE = 'https://github.com/Kanechiii';

export const githubMark = (spot: Spot) => new SharpPicture('github', 'GitHub', mark, spot);

/**
 * Opens the profile in a new tab, so the game stays where it is. In full screen, as at a booth, or without
 * internet it opens nothing and says no. The page then shows the address instead.
 */
export function openProfile(): boolean {
  if (isFull() || !navigator.onLine) return false;
  window.open(PROFILE, '_blank', 'noopener');
  return true;
}
