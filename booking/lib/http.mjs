// Turns web requests into booking calls. The page only ever sees this.
import { BookingError, makeBooking } from './booking.mjs';
import { googleCalendar } from './google.mjs';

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
  const run = (work) => async (request) => {
    try {
      return await work(request);
    } catch (e) {
      if (e instanceof BookingError) return json(e.status, { error: e.code });
      console.error('booking:', e.message);
      return json(503, { error: 'unavailable' });
    }
  };
  const body = async (request) => {
    // Only our own page may post, and only a small form.
    const origin = request.headers.get('origin');
    const host = request.headers.get('host') ?? new URL(request.url).host;
    if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) throw new BookingError(403, 'forbidden');
    if (!request.headers.get('content-type')?.startsWith('application/json')) throw new BookingError(415, 'invalid');
    const text = await request.text();
    if (text.length > 2000) throw new BookingError(413, 'invalid');
    try { return JSON.parse(text); } catch { throw new BookingError(400, 'invalid'); }
  };
  return {
    availability: run(async () => json(200, await booking().available(), 'public, max-age=0, s-maxage=15')),
    book: run(async (r) => { const b = await body(r); return json(201, await booking().book(b)); }),
    cancel: run(async (r) => { const b = await body(r); return json(200, await booking().cancel(b?.token)); }),
  };
}
