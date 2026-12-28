export type Edges = { left: number; right: number; top: number; bottom: number };
/** One of the nine pieces: where it is in the picture, and where it goes on the panel. */
export type Slice = { from: { x: number; y: number; width: number; height: number }; to: { x: number; y: number; width: number; height: number } };

/** Cuts one side of the picture in three. The corners keep their size, and the middle fills what is left. */
const cut = (drawn: number, wanted: number, first: number, last: number) => [
  { from: 0, size: first, to: 0, fills: first },
  { from: first, size: drawn - first - last, to: first, fills: wanted - first - last },
  { from: drawn - last, size: last, to: wanted - last, fills: last },
];

/** The nine pieces of a panel, without the ones that have no size. */
export function slices(picture: { width: number; height: number }, panel: { width: number; height: number }, { left, right, top, bottom }: Edges): Slice[] {
  return cut(picture.height, panel.height, top, bottom).flatMap((row) => cut(picture.width, panel.width, left, right).map((column) => ({
    from: { x: column.from, y: row.from, width: column.size, height: row.size },
    to: { x: column.to, y: row.to, width: column.fills, height: row.fills },
  }))).filter(({ from, to }) => from.width > 0 && from.height > 0 && to.width > 0 && to.height > 0);
}
