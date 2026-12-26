/** Something that drifts behind the wall. It comes round again every 480 pixels. */
type Drifter = { sheet: string; clip: string; x: number; y: number; speed: number };
type Loop = { sheet: string; clip: string; y: number; pace: number };
type Picture = { name: string; speed: number };

type Layers = {
  /** Farthest first. A speed makes the picture slide past, like the view from a train. */
  back: Picture[];
  drifters: Drifter[];
  /** Clips: calm, cheer, gasp, tense, finale. */
  crowd?: { sheet: string; y: number };
  wall: string;
  /** Used beside the wall in a wide window, and for the strips above and below, when the wall itself must not repeat. */
  side?: string;
  /** People in front of the wall. They do not repeat either. Clips: play, cheer, gasp, tense, finale. */
  people?: Loop;
  top: Loop;
  shelf: string;
  /** A tint for whatever hangs, drifts or cheers, once the cat gets tougher. */
  tint?: number;
  /** A very pale colour for the cat and trophies, so they share the light of the place. */
  light: number;
};

const still = (name: string): Picture => ({ name, speed: 0 });
const top = (place: string, pace: number): Loop => ({ sheet: `place_${place}_top`, clip: 'sway', y: 0, pace });

const LAYERS = {
  room: {
    back: [still('room_1_sky')],
    drifters: [
      { sheet: 'clouds', clip: 'large', x: 74, y: 70, speed: 3 },
      { sheet: 'clouds', clip: 'small', x: 124, y: 100, speed: 5 },
      { sheet: 'clouds', clip: 'large', x: 366, y: 70, speed: 4 },
      { sheet: 'clouds', clip: 'small', x: 416, y: 100, speed: 6 },
    ],
    wall: 'room_2_wall',
    top: { sheet: 'bunting', clip: 'sway', y: 0, pace: 1 },
    shelf: 'room_3_shelf',
    light: 0xffffff,
  },
  aquarium: {
    back: [still('place_aquarium_back')],
    drifters: [
      { sheet: 'place_aquarium_sea', clip: 'whale', x: 90, y: 82, speed: 6 },
      { sheet: 'place_aquarium_sea', clip: 'school', x: 330, y: 58, speed: 11 },
      { sheet: 'place_aquarium_sea', clip: 'jelly', x: 410, y: 96, speed: 2 },
      { sheet: 'place_aquarium_sea', clip: 'jelly', x: 180, y: 58, speed: 3 },
    ],
    wall: 'place_aquarium_wall',
    top: top('aquarium', 0.6),
    shelf: 'place_aquarium_shelf',
    light: 0xe0f4ff,
  },
  rooftop: {
    back: [still('place_rooftop_back')],
    drifters: [
      { sheet: 'place_rooftop_sky', clip: 'cloud', x: 70, y: 62, speed: 2 },
      { sheet: 'place_rooftop_sky', clip: 'cloud', x: 380, y: 74, speed: 3 },
      { sheet: 'place_rooftop_sky', clip: 'balloon', x: 160, y: 74, speed: 4 },
      { sheet: 'place_rooftop_sky', clip: 'birds', x: 290, y: 60, speed: 9 },
    ],
    wall: 'place_rooftop_wall',
    top: top('rooftop', 0.35),
    shelf: 'place_rooftop_shelf',
    light: 0xffece4,
  },
  space: {
    back: [still('place_space_back')],
    drifters: [
      { sheet: 'place_space_sky', clip: 'satellite', x: 190, y: 56, speed: 4 },
      { sheet: 'place_space_sky', clip: 'rocket', x: 290, y: 96, speed: 12 },
      { sheet: 'place_space_sky', clip: 'rock', x: 50, y: 92, speed: 2 },
    ],
    wall: 'place_space_wall',
    top: top('space', 0.5),
    shelf: 'place_space_shelf',
    light: 0xe8f0ff,
  },
  train: {
    back: [{ name: 'place_train_back', speed: 5 }, { name: 'place_train_near', speed: 38 }],
    drifters: [],
    wall: 'place_train_wall',
    top: top('train', 0.7),
    shelf: 'place_train_shelf',
    light: 0xfff0e8,
  },
  arena: {
    back: [still('place_arena_back')],
    drifters: [],
    crowd: { sheet: 'place_arena_crowd', y: 14 },
    wall: 'place_arena_wall',
    side: 'place_arena_side',
    people: { sheet: 'place_arena_teams', clip: 'play', y: 51, pace: 0.5 },
    top: top('arena', 0.2),
    shelf: 'place_arena_shelf',
    light: 0xecf0ff,
  },
} satisfies Record<string, Layers>;

export type PlaceId = keyof typeof LAYERS;
export const PLACES = Object.keys(LAYERS) as PlaceId[];

export const layersOf = (place: PlaceId): Layers => LAYERS[place];

/** From evening to night, to a storm, to red alert. The first mood changes nothing. */
const TINTS = [0xffffff, 0xd8dcf4, 0x9aa8d8, 0xc890b0, 0xe0606c];
/** Lighter for the arena, so its people keep their faces. */
const CROWD_TINTS = [0xffffff, 0xe4e8fa, 0xb4bee4, 0xd8b4cc, 0xf09aa0];
/** The backs that fall apart too. The others are seen through what is left of the wall. */
const RUINED_BACKS = ['place_rooftop_back'];

/** The same place in the look of a mood, 0 to 4, and in ruins for the finale. Every picture keeps its size, and the desk its surface. */
export function layersAt(place: PlaceId, mood: number, finale = false): Layers {
  const plain: Layers = LAYERS[place];
  if (mood <= 0) return plain;
  const look = (name: string) => `${name}_m${mood + 1}`;
  const wrecked = (name: string) => (finale ? `${name}_m6` : look(name));
  return {
    ...plain,
    back: plain.back.map(({ name, speed }) => ({ name: RUINED_BACKS.includes(name) ? wrecked(name) : look(name), speed })),
    wall: wrecked(plain.wall),
    ...(plain.side && { side: wrecked(plain.side) }),
    shelf: wrecked(plain.shelf),
    tint: (plain.crowd ? CROWD_TINTS : TINTS)[mood],
  };
}
export const lightOf = (place: PlaceId): number => LAYERS[place].light;

/** Reads `?place=aquarium` from the address, for looking at one place. */
export function placeInAddress(search: string): PlaceId {
  const wanted = new URLSearchParams(search).get('place');
  return PLACES.find((place) => place === wanted) ?? 'room';
}
