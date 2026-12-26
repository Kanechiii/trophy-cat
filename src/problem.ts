/** A plain message in HTML, so it works even when the art or the game has failed. Tries again by itself. */
export function showProblem(message: string, retrySeconds = 15) {
  if (document.getElementById('problem')) return;
  const box = document.createElement('div');
  box.id = 'problem';
  box.setAttribute('role', 'alert');
  const text = document.createElement('p');
  text.textContent = message;
  const button = document.createElement('button');
  button.textContent = 'Try again';
  button.addEventListener('click', () => location.reload());
  box.append(text, button);
  document.body.append(box);
  setTimeout(() => location.reload(), retrySeconds * 1000);
}
