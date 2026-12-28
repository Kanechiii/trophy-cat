// Loads the Trophy Cat art into a Phaser 4 scene.
//
//   preload() { loadSprites(this, 'assets/sprites', this.cache.json.get('sheets')); }
//   create()  { createClips(this, this.cache.json.get('sheets'));
//               this.add.sprite(240, 166, 'cat_right').play('cat_right/idle'); }
//
// Load sheets.json first (for example in a small boot scene): this.load.json('sheets', 'assets/sprites/sheets.json').
// Every pivot is in the sheet data, so a sprite's x and y are the cat's spot on the shelf or a trophy's middle.

// `version` ends every address, so a browser that kept older art asks for the new one.
export function loadSprites(scene, folder, index, version = '') {
  for (const name of index.sheets) scene.load.atlas(name, `${folder}/${name}.png${version}`, `${folder}/${name}.json${version}`);
  for (const name of index.pictures) scene.load.image(name, `${folder}/${name}.png${version}`);
}

// Sheet facts such as click_area, trophy_pivot_offset_x and each clip's events.
export function sheetInfo(scene, sheet) {
  return scene.textures.get(sheet).customData;
}

// Animations are named 'sheet/clip', because every trophy has clips with the same names.
export function createClips(scene, index) {
  for (const sheet of index.sheets) {
    const { clips, fps } = sheetInfo(scene, sheet);
    for (const [clip, { frames, loop }] of Object.entries(clips)) {
      const key = `${sheet}/${clip}`;
      if (scene.anims.exists(key)) continue;
      scene.anims.create({
        key,
        frames: Array.from({ length: frames }, (_, i) => ({ key: sheet, frame: `${clip}_${i}` })),
        frameRate: fps,
        repeat: loop ? -1 : 0,
      });
    }
  }
}

// Calls back once on the frame where a pushed trophy really leaves the shelf.
export function onTrophyLeaves(scene, sprite, sheet, clip, callback) {
  const at = sheetInfo(scene, sheet).clips[clip].events.trophy_leaves_shelf;
  const check = (animation, frame) => {
    if (animation.key !== `${sheet}/${clip}`) return stop();
    if (frame.index - 1 >= at) { stop(); callback(); }
  };
  const stop = () => sprite.off('animationupdate', check);
  sprite.on('animationupdate', check);
  return stop;
}

// The sheet for a trophy that has hit the floor this many times. Never dropped means the clean sheet.
// `bandage` is 'worn' for plasters or 'gauze' for one long strip.
export function wornSheet(scene, trophy, drops, bandage) {
  const level = sheetInfo(scene, trophy).worn_from_drops.filter((from) => drops >= from).length;
  return level ? `${trophy}_${bandage}${level}` : trophy;
}

// The tumble picture for an angle in radians. Never rotate the sprite itself, that breaks the pixel grid.
export function tumbleFrame(angle) {
  return `tumble_${((Math.round(angle / (Math.PI / 8)) % 16) + 16) % 16}`;
}

// Adds the pixel letters as the bitmap fonts 'letters_ink', 'letters_white' and the heavy 'bold_ink', 'bold_white' and 'bold_blue'. Capitals only.
// Only for the sheets that are loaded by now, so it can run once for the landing page and once for the rest.
export function createLetters(scene, Phaser) {
  const add = (key, image, y, width, height) => {
    if (!scene.textures.exists(image) || scene.cache.bitmapFont.exists(key)) return;
    const { order } = sheetInfo(scene, image);
    const font = Phaser.GameObjects.RetroFont.Parse(scene, { image, width, height, chars: order, charsPerRow: order.length, spacing: { x: 0, y: 0 }, offset: { x: 0, y } });
    scene.cache.bitmapFont.add(key, font);
  };
  add('letters_ink', 'letters', 0, 8, 10);
  add('letters_white', 'letters', 10, 8, 10);
  for (const key of ['bold_ink', 'bold_white', 'bold_blue']) add(key, key, 0, 10, 15);
  // The chunky numbers for points: a dark edge, and the number itself on top of it.
  for (const key of ['points_edge', 'points_gold', 'points_red', 'points_blue']) add(key, key, 0, 15, 20);
}
