/** Fewer saves than this in a row are not a combo yet. */
export const COMBO_FROM = 3;
export type ComboLook = 'blue' | 'pink' | 'red' | 'gold';

/** The colour of the cloud. It gets hotter as the combo grows. */
export function comboLook(saves: number): ComboLook | null {
  if (saves < COMBO_FROM) return null;
  return saves >= 25 ? 'gold' : saves >= 15 ? 'red' : saves >= 8 ? 'pink' : 'blue';
}
