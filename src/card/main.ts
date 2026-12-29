import { RESULT_CARD } from '../art/leaderboard';
import { readCard, type TakeHome } from '../game/takehome';
import { Art, type Pen } from './art';
import { CARD_Y, DONE, PICTURE, drawCard, drawEmpty, drawSky, sheetsFor } from './draw';

/** The page behind the QR code. The card is in the link after the #, which a browser never sends anywhere. */
const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const [canvas, sky, download] = [find<HTMLCanvasElement>('card'), find<HTMLCanvasElement>('sky'), find<HTMLAnchorElement>('download')];
const BUTTON = { width: 200, height: 32 };
const FRAME = 1000 / 20;
/** Pixels of the picture to keep for each game pixel: sharp in a chat and on a wall. */
const KEEP = 5;
const still = window.matchMedia('(prefers-reduced-motion: reduce)');

function penFor(target: HTMLCanvasElement, width: number, height: number, scale = 1): Pen {
  target.width = width * scale;
  target.height = height * scale;
  const pen = target.getContext('2d')!;
  pen.imageSmoothingEnabled = false;
  pen.scale(scale, scale);
  return pen;
}

/** Screen pixels for each game pixel. A whole number, so every pixel stays square. On a phone the width decides, and the page may scroll. */
function zoomFor(): number {
  const dense = window.devicePixelRatio || 1;
  const wide = (document.documentElement.clientWidth * dense) / PICTURE.width;
  const high = (window.innerHeight * dense) / (PICTURE.height + BUTTON.height + 8);
  return Math.max(1, Math.floor(window.innerWidth < 600 ? wide : Math.min(wide, high)));
}

let pen: Pen;
function fit(art: Art) {
  const dense = window.devicePixelRatio || 1;
  const zoom = zoomFor();
  const size = (target: HTMLCanvasElement, width: number, height: number) => {
    const made = penFor(target, width, height, zoom);
    target.style.width = `${(width * zoom) / dense}px`;
    target.style.height = `${(height * zoom) / dense}px`;
    return made;
  };
  pen = size(canvas, PICTURE.width, PICTURE.height);
  const [width, height] = [Math.ceil((window.innerWidth * dense) / zoom), Math.ceil((window.innerHeight * dense) / zoom)];
  drawSky(size(sky, width, height), art, width, height);
  const face = download.querySelector('canvas') ?? download.appendChild(document.createElement('canvas'));
  const brush = size(face, BUTTON.width, BUTTON.height);
  brush.translate(2, 1);
  art.panel(brush, 'blue', BUTTON.width - 4, BUTTON.height - 2);
  art.words(brush, 'bold_ink', 'DOWNLOAD TROPHY', BUTTON.width / 2 - 2, BUTTON.height / 2 - 2);
}

/** The finished card as a picture. */
function pictureOf(art: Art, card: TakeHome): Promise<Blob> {
  const page = document.createElement('canvas');
  const brush = penFor(page, PICTURE.width, PICTURE.height, KEEP);
  drawSky(brush, art, PICTURE.width, PICTURE.height);
  drawCard(brush, art, card, DONE);
  return new Promise((done, failed) => page.toBlob((blob) => (blob ? done(blob) : failed(new Error('no picture'))), 'image/png'));
}

async function start() {
  const card = readCard(window.location.hash.slice(1));
  canvas.setAttribute('aria-label', card
    ? `${card.name} won a trophy in Trophy Cat: ${card.award}. ${card.score.toLocaleString('en-US')} points, ${card.saved} trophies saved, best combo ${card.combo}. Skill title: ${card.title}.`
    : 'This link has no card in it. Scan the code again.');
  const art = await Art.load(sheetsFor(card));
  fit(art);
  window.addEventListener('resize', () => fit(art));

  let tapped = -Infinity;
  if (card) {
    // A plain link to a finished file. The browser saves it by itself, and no menu for sharing opens.
    download.href = URL.createObjectURL(await pictureOf(art, card));
    download.download = `trophy-cat-${card.name.toLowerCase().replaceAll(' ', '-')}.png`;
    download.setAttribute('aria-label', 'Download your trophy with its stats as a picture');
    for (const part of document.querySelectorAll<HTMLElement>('[data-with-card]')) part.hidden = false;
    canvas.addEventListener('pointerdown', (event) => {
      const box = canvas.getBoundingClientRect();
      const y = ((event.clientY - box.top) / box.height) * PICTURE.height - CARD_Y;
      if (Math.abs(y - RESULT_CARD.trophy.y) < 34) tapped = performance.now();
    });
  }

  const began = performance.now();
  let last = -Infinity;
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    if (now - last < FRAME - 2) return;
    last = now;
    const seconds = still.matches ? DONE : Math.max(0, now - began) / 1000;
    pen.clearRect(0, 0, PICTURE.width, PICTURE.height);
    if (card) drawCard(pen, art, card, seconds, (now - tapped) / 1000);
    else drawEmpty(pen, art, seconds);
  };
  requestAnimationFrame(frame);
  document.documentElement.dataset.started = card ? 'card' : 'empty';
}

// A second card in the same tab only changes what is after the #.
window.addEventListener('hashchange', () => window.location.reload());
start().catch((error) => {
  console.error(error);
  const text = document.createElement('p');
  text.id = 'problem';
  text.setAttribute('role', 'alert');
  text.textContent = 'The card did not load. Check your connection and open the link again.';
  document.querySelector('main')!.replaceChildren(text);
});
