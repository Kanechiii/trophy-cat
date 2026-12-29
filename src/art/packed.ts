import type Phaser from 'phaser';
import type { SheetIndex } from './sprites';

/** What `assets/art.json` holds. `places` are the first byte and the length of each picture in `assets/art.bin`. */
export type ArtPack = { index: SheetIndex; places: Record<string, [number, number]>; data: Record<string, object> };
/** All art, ready for the browser to read: every picture has an address. */
export type Pack = { index: SheetIndex; images: Record<string, string>; data: Record<string, object> };

/** The art inside the offline file, or undefined in the normal build. `tools/offline.mjs` puts it there. */
export const packedArt = (): Pack | undefined => (window as { TROPHY_CAT_ART?: Pack }).TROPHY_CAT_ART;

/** Gives every picture in the downloaded files an address of its own. */
export function unpack({ index, places, data }: ArtPack, pictures: Uint8Array<ArrayBuffer>): Pack {
  const images = Object.fromEntries(
    Object.entries(places).map(([name, [from, length]]) => [name, URL.createObjectURL(new Blob([pictures.subarray(from, from + length)], { type: 'image/png' }))]),
  );
  return { index, images, data };
}

/** Adds the art without Phaser's loader. `more` hears how much of it is done, from 0 to 1. */
export async function addPackedArt(scene: Phaser.Scene, pack: Pack, more: (share: number) => void): Promise<void> {
  const all = Object.entries(pack.images);
  let done = 0;
  await Promise.all(
    all.map(async ([name, source]) => {
      const image = new Image();
      await new Promise<void>((ready, failed) => {
        image.onload = () => ready();
        image.onerror = () => failed(new Error(`${name} is damaged`));
        image.src = source;
      });
      if (source.startsWith('blob:')) URL.revokeObjectURL(source);
      const data = pack.data[name];
      if (data) scene.textures.addAtlas(name, image, data);
      else scene.textures.addImage(name, image);
      more(++done / all.length);
    }),
  );
}
