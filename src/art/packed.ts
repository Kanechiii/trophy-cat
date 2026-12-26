import type Phaser from 'phaser';
import type { SheetIndex } from './sprites';

type Pack = { index: SheetIndex; images: Record<string, string>; data: Record<string, object> };

/** The art inside the offline file, or undefined in the normal build. `tools/offline.mjs` puts it there. */
export const packedArt = (): Pack | undefined => (window as { TROPHY_CAT_ART?: Pack }).TROPHY_CAT_ART;

/** Adds the packed art without the loader, because browsers refuse to load files next to a double-clicked page. */
export async function addPackedArt(scene: Phaser.Scene, pack: Pack): Promise<void> {
  await Promise.all(
    Object.entries(pack.images).map(async ([name, source]) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const data = pack.data[name];
      if (data) scene.textures.addAtlas(name, image, data);
      else scene.textures.addImage(name, image);
    }),
  );
}
