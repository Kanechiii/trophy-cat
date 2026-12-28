import type Phaser from 'phaser';
import type { Bandage } from '../game/shelf';

export interface SheetIndex { sheets: string[]; pictures: string[] }
export interface Clip { first: number; frames: number; loop: boolean; events?: Record<string, number> }

export function loadSprites(scene: Phaser.Scene, folder: string, index: SheetIndex, version?: string): void;
export function sheetInfo(scene: Phaser.Scene, sheet: string): { fps: number; clips: Record<string, Clip>; [fact: string]: unknown };
export function createClips(scene: Phaser.Scene, index: SheetIndex): void;
export function onTrophyLeaves(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, sheet: string, clip: string, callback: () => void): () => void;
export function wornSheet(scene: Phaser.Scene, trophy: string, drops: number, bandage: Bandage): string;
export function tumbleFrame(angle: number): string;
export function createLetters(scene: Phaser.Scene, phaser: typeof Phaser): void;
