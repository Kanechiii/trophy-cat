type Staff = {
  /** Today's players, the newest first. */
  names: { id: string; name: string }[];
  saving: boolean;
  onClear: () => void;
  onRename: (id: string) => void;
};

/** A small question for booth staff. It is HTML on top of the game, so clicks on it never start a round. */
export function askStaff({ names, saving, onClear, onRename }: Staff) {
  if (document.getElementById('staff')) return;
  const box = document.createElement('dialog');
  box.id = 'staff';
  const line = (text: string) => Object.assign(document.createElement('p'), { textContent: text });
  const button = (label: string, action?: () => void) => {
    const b = Object.assign(document.createElement('button'), { textContent: label });
    b.addEventListener('click', () => { action?.(); box.close(); });
    return b;
  };
  const count = names.length === 1 ? '1 player' : `${names.length} players`;
  // "Keep it" comes first, so it has the focus and Enter is safe.
  box.append(
    line(`Staff: clear Today's Shelf? ${count} will be removed for good.`),
    line(saving ? '' : 'This browser is blocking saved data, so the shelf will also be lost if the page is closed.'),
    button('Keep it'), button('Clear the shelf', onClear),
  );
  if (names.length) {
    const list = document.createElement('select');
    list.append(...names.map(({ id, name }) => new Option(name, id)));
    list.setAttribute('aria-label', 'Player');
    box.append(line('Or give one player a made-up name instead. The score stays.'), list, button('Change this name', () => onRename(list.value)));
  }
  box.addEventListener('close', () => box.remove());
  document.body.append(box);
  box.showModal();
}
