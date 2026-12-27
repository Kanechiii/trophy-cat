import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import { extname, join, sep } from 'node:path';
import type { Change } from '../src/game/records.ts';
import { Refused, type Database } from './database.ts';
import { readReport, scopeOf } from './report.ts';
import { reportPage } from './reportpage.ts';

const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
export const MARK = '<meta name="trophy-cat-booth" />';
/** Every open page keeps this connection, and makes it again by itself. So the program knows that somebody still needs it. */
const STAY = '<script>new EventSource("/open")</script>';
const MOST_BYTES = 10_000;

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
    const answer = (status: number, body?: string | Buffer, type = 'text/plain') => response.writeHead(status, { 'content-type': type, 'cache-control': 'no-cache' }).end(body);
    try {
      const host = request.headers.host ?? '';
      // Another website open in the browser must not reach the scores.
      if (!/^(localhost|127\.0\.0\.1):\d+$/.test(host)) return answer(403);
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
        response.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' }).write('retry: 1000\n\n');
        return;
      }
      if (path === '/report') {
        const { html, policy } = reportPage(readReport(database, scopeOf(url.searchParams, database)), new Date());
        response.setHeader('content-security-policy', policy);
        return answer(200, html, TYPES['.html']);
      }
      const file = join(folder, path === '/' ? 'index.html' : path);
      if (!file.startsWith(folder + sep)) return answer(404);
      const content = await readFile(file).catch(() => null);
      if (!content) return answer(404);
      const type = TYPES[extname(file)] ?? 'application/octet-stream';
      return answer(200, path === '/' || path === '/index.html' ? content.toString().replace('</head>', () => `${MARK}${STAY}</head>`) : content, type);
    } catch (error) {
      if (error instanceof Refused || error instanceof URIError) return answer(400, error.message);
      console.error('Not saved yet, the game will try again:', (error as Error).message);
      return answer(503);
    }
  });
}
