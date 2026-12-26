// The booking page on this Mac only. Pretend calendar by default; --live uses the real one.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { handlers } from '../lib/http.mjs';
import { makeBooking } from '../lib/booking.mjs';
import { googleCalendar } from '../lib/google.mjs';
import { fakeCalendar } from '../test/fake-calendar.mjs';
import { load } from './keychain.mjs';

const live = process.argv.includes('--live');
const port = Number(process.env.PORT ?? 4185), origin = `http://localhost:${port}`;
const root = path.resolve(import.meta.dirname, '../public');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

let calendar, secret;
if (live) {
  const k = await load();
  calendar = googleCalendar(k);
  secret = k.secret;
} else {
  const base = Math.floor(Date.now() / 86_400_000) * 86_400_000;
  calendar = fakeCalendar({ busy: [2, 3, 5, 9].map((d) => ({ start: base + d * 86_400_000 + 9 * 3_600_000, end: base + d * 86_400_000 + (d === 5 ? 20 : 13) * 3_600_000 })) });
  secret = randomBytes(32).toString('hex');
}
const booking = makeBooking({ calendar, secret, origin });
const h = handlers(() => booking);
const routes = { 'GET /api/availability': h.availability, 'POST /api/book': h.book, 'POST /api/cancel': h.cancel };
const { headers } = JSON.parse(await readFile(path.resolve(root, '../vercel.json'), 'utf8'));

createServer(async (req, res) => {
  const url = new URL(req.url, origin);
  for (const { key, value } of headers[0].headers) res.setHeader(key, value);
  const route = routes[`${req.method} ${url.pathname}`];
  if (route) {
    const r = await route(new Request(url, { method: req.method, headers: req.headers, ...(req.method === 'POST' && { body: req, duplex: 'half' }) }));
    res.writeHead(r.status, Object.fromEntries(r.headers)).end(await r.text());
    return;
  }
  const file = path.join(root, url.pathname === '/' ? 'index.html' : path.normalize(url.pathname));
  try {
    if (!file.startsWith(root + path.sep)) throw 0;
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' }).end(data);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`${live ? 'REAL' : 'Pretend'} calendar at ${origin}`));
