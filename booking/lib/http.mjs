// Turns web requests into booking calls. The page only ever sees this.
import { BookingError, makeBooking } from './booking.mjs';
import { googleCalendar } from './google.mjs';

// The website, where the page also lives at /book.
const SITE = 'https://www.oceanheart.ai';

let live;
function fromEnv() {
  const e = process.env;
  for (const k of ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REFRESH_TOKEN', 'BOOKING_SECRET', 'BOOKING_ORIGIN']) {
    if (!e[k]) throw new Error(`${k} is not set`);
  }
  return makeBooking({
    calendar: googleCalendar({ clientId: e.GOOGLE_CLIENT_ID, clientSecret: e.GOOGLE_CLIENT_SECRET, refreshToken: e.GOOGLE_REFRESH_TOKEN }),
    secret: e.BOOKING_SECRET, origin: e.BOOKING_ORIGIN,
  });
}

const json = (status, body, cache = 'no-store') => Response.json(body, { status, headers: { 'cache-control': cache } });

export function handlers(booking = () => (live ??= fromEnv())) {
  const share = (request, response) => {
    if (request.headers.get('origin') === SITE && !response.headers.has('access-control-allow-origin')) response.headers.set('access-control-allow-origin', SITE);
    return response;
  };
  const run = (work) => async (request) => {
    try {
      return share(request, await work(request));
    } catch (e) {
      if (e instanceof BookingError) return share(request, json(e.status, { error: e.code }));
      console.error('booking:', e.message);
      return share(request, json(503, { error: 'unavailable' }));
    }
  };
  const body = async (request) => {
    // Only our own pages may post, and only a small form.
    const origin = request.headers.get('origin');
    const host = request.headers.get('host') ?? new URL(request.url).host;
    if (origin !== SITE && (!origin || !URL.canParse(origin) || new URL(origin).host !== host)) throw new BookingError(403, 'forbidden');
    if (!request.headers.get('content-type')?.startsWith('application/json')) throw new BookingError(415, 'invalid');
    const text = await request.text();
    if (text.length > 2000) throw new BookingError(413, 'invalid');
    try { return JSON.parse(text); } catch { throw new BookingError(400, 'invalid'); }
  };
  return {
    // The browser asks this first when the page on the website sends a form.
    ask: (request) => {
      const r = share(request, new Response(null, { status: 204 }));
      if (r.headers.has('access-control-allow-origin')) {
        r.headers.set('access-control-allow-methods', 'POST');
        r.headers.set('access-control-allow-headers', 'content-type');
        r.headers.set('access-control-max-age', '86400');
      }
      return r;
    },
    // Free times are the same for everyone and kept briefly by the CDN, so any page may read them.
    availability: run(async () => {
      const r = json(200, await booking().available(), 'public, max-age=0, s-maxage=15');
      r.headers.set('access-control-allow-origin', '*');
      return r;
    }),
    book: run(async (r) => { const b = await body(r); return json(201, await booking().book(b)); }),
    cancel: run(async (r) => { const b = await body(r); return json(200, await booking().cancel(b?.token)); }),
  };
}
