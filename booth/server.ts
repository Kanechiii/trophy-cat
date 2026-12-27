import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import { extname, join, sep } from 'node:path';
import type { Change } from '../src/game/records.ts';
import { Refused } from './check.ts';
import type { Database } from './database.ts';
import { readReport, scopeOf } from './report.ts';
import { reportPage } from './reportpage.ts';

const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
export const MARK = '<meta name="trophy-cat-booth" />';
/** Every open page keeps this connection, and makes it again by itself. So the program knows that somebody still needs it. */
const STAY = '<script>new EventSource("/open")</script>';
const MOST_BYTES = 10_000;
const SAFE = { 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cross-origin-resource-policy': 'same-origin' };

/** The page may run the scripts that came with it and talk to this program, and nothing else. So text from a player can never become code. */
function policyFor(page: string) {
  const own = [...page.matchAll(/<script>([^]*?)<\/script>/g)].map(([, code]) => `'sha256-${createHash('sha256').update(code!).digest('base64')}'`);
  return [
    "default-src 'none'", `script-src 'self' ${own.join(' ')}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "connect-src 'self'",
    "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
  ].join('; ');
}

/** Another website, also one on another port of this computer. Following a link to the game is fine. Programs that are no browser say nothing here. */
const fromElsewhere = ({ headers }: IncomingMessage) => ['cross-site', 'same-site'].includes(String(headers['sec-fetch-site'])) && headers['sec-fetch-mode'] !== 'navigate';

async function bodyOf(request: IncomingMessage): Promise<Change> {
  let text = '';
  for await (const part of request.setEncoding('utf8')) {
    text += part;
    if (text.length > MOST_BYTES) throw new Refused('too long');
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Refused('not JSON');
  }
}

/** Serves the built game and writes what it sends into the database. Listen on 127.0.0.1 only. `pages` holds the pages that are open. */
export function boothServer(folder: string, database: Database, pages = new Set<object>()): Server {
  return createServer(async (request, response) => {
    const answer = (status: number, body?: string | Buffer, type = 'text/plain', more = {}) => response.writeHead(status, { ...SAFE, 'content-type': type, ...more }).end(body);
    try {
      const host = request.headers.host ?? '';
      // Another website open in the browser must not reach the scores.
      if (!/^(localhost|127\.0\.0\.1):\d+$/.test(host) || fromElsewhere(request)) return answer(403);
      const url = new URL(request.url ?? '/', 'http://booth');
      const path = decodeURIComponent(url.pathname);

      if (path === '/records') {
        if (request.method !== 'POST') return answer(405);
        if (request.headers.origin !== `http://${host}` || request.headers['content-type'] !== 'application/json') return answer(403);
        database.save(await bodyOf(request));
        return answer(204);
      }

      if (request.method !== 'GET') return answer(405);
      if (path === '/open') {
        pages.add(response);
        response.once('close', () => pages.delete(response));
        response.writeHead(200, { ...SAFE, 'content-type': 'text/event-stream' }).write('retry: 1000\n\n');
        return;
      }
      if (path === '/report') {
        const { html, policy } = reportPage(readReport(database, scopeOf(url.searchParams, database)), new Date());
        // Its own policy, because the report runs one script and has a form.
        return answer(200, html, TYPES['.html'], { 'content-security-policy': policy });
      }
      const file = join(folder, path === '/' ? 'index.html' : path);
      if (!file.startsWith(folder + sep)) return answer(404);
      const content = await readFile(file).catch(() => null);
      if (!content) return answer(404);
      const type = TYPES[extname(file)] ?? 'application/octet-stream';
      if (path !== '/' && path !== '/index.html') return answer(200, content, type);
      // Browsers read a Windows line end as one character, and the policy has to count the same way.
      const page = content.toString().replaceAll('\r\n', '\n').replace('</head>', () => `${MARK}${STAY}</head>`);
      return answer(200, page, type, { 'content-security-policy': policyFor(page) });
    } catch (error) {
      if (error instanceof Refused || error instanceof URIError) return answer(400, error.message);
      console.error('Not saved yet, the game will try again:', (error as Error).message);
      return answer(503);
    }
  });
}
