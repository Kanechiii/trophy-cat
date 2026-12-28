import logo from '../../third-party/cloud9/C9_Stacked_Color.png?inline';
import type { PlaceId } from './places';
import { SharpPicture } from './sharp';

/** Where the logo hangs in the arena, in game pixels. Its board is drawn in `art/source/places.py`. */
export const LOGO = { x: 401, y: 16, width: 38 };
export const BOARD = { x: 396, y: 11, width: 48, height: 48 };

/** What the player is looking at. Everything except `place` would cover or dim the logo. */
export type Sight = { place: PlaceId; result: boolean; page: boolean; menu: boolean; landing: boolean; fading: boolean; asking: boolean };

export const showsLogo = (now: Sight): boolean => now.place === 'arena' && !now.result && !now.page && !now.menu && !now.landing && !now.fading && !now.asking;

export const cloud9Logo = () => new SharpPicture('cloud9', 'Cloud9', logo, LOGO);
