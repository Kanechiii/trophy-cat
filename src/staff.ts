/** A small question for booth staff. It is HTML on top of the game, so clicks on it never start a round. */
export function askToClear(players: number, saving: boolean, onClear: () => void) {
  if (document.getElementById('staff')) return;
  const box = document.createElement('dialog');
  box.id = 'staff';
  const text = document.createElement('p');
  text.textContent = `Staff: clear Today's Shelf? ${players === 1 ? '1 player' : `${players} players`} will be removed for good.`;
  const note = document.createElement('p');
  note.textContent = saving ? '' : 'This browser is blocking saved data, so the shelf will also be lost if the page is closed.';
  const button = (label: string, action?: () => void) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.addEventListener('click', () => { action?.(); box.close(); });
    return b;
  };
  // "Keep it" comes first, so it has the focus and Enter is safe.
  box.append(text, note, button('Keep it'), button('Clear the shelf', onClear));
  box.addEventListener('close', () => box.remove());
  document.body.append(box);
  box.showModal();
}
