// Booking and cancelling, against any calendar with busy, bookings, insert, get and remove.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { RULES, freeDays } from './rules.mjs';

const DAY = 86_400_000;

export class BookingError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

export function makeBooking({ calendar, secret, origin, rules = RULES, clock = Date.now }) {
  if (!secret || secret.length < 32) throw new Error('BOOKING_SECRET must be at least 32 characters');

  async function diary(now) {
    const from = now - DAY, to = now + (rules.daysAhead + 1) * DAY;
    const [busy, bookings] = await Promise.all([calendar.busy(from, to), calendar.bookings(from, to)]);
    return { now, busy, bookings };
  }

  const sign = (id) => createHmac('sha256', secret).update(`cancel:${id}`).digest('base64url');

  async function available() {
    return { zone: rules.zone, length: rules.length, days: freeDays(await diary(clock()), rules) };
  }

  async function book(input) {
    const { start, first, last, email, note, request } = clean(input);
    const state = await diary(clock());
    const open = freeDays(state, rules).some((d) => d.times.some((t) => t.start === start));

    // The id comes from the time, so Google refuses a second booking of the same slot.
    // A cancelled event keeps its id, so a rebooked slot moves on to the next one.
    const base = `ohb${(Date.parse(start) / 60_000).toString(32)}g`;
    for (let n = 0; n < 8; n++) {
      const id = base + n;
      if (open) {
        if (state.bookings.filter((b) => b.created > state.now - DAY).length >= rules.maxNewPer24h) {
          throw new BookingError(429, 'busy');
        }
        const made = await calendar.insert({
          id, request, email, note, name: `${first} ${last}`,
          start, end: new Date(Date.parse(start) + rules.length * 60_000).toISOString(),
          zone: rules.zone, cancelUrl: `${origin}/cancel.html#${id}.${sign(id)}`,
        });
        if (made) return { start };
      }
      const there = await calendar.get(id);
      if (!there) break;
      // The same visitor sending the same form again, after a lost reply.
      if (!there.cancelled) {
        if (there.request === request) return { start };
        break;
      }
    }
    throw new BookingError(409, 'taken');
  }

  async function cancel(token) {
    const [id, mac] = String(token ?? '').split('.');
    const want = Buffer.from(sign(id ?? '')), got = Buffer.from(mac ?? '');
    if (!/^ohb[0-9a-v]+$/.test(id ?? '') || want.length !== got.length || !timingSafeEqual(want, got)) {
      throw new BookingError(404, 'unknown');
    }
    const there = await calendar.get(id);
    if (there && !there.cancelled) {
      if (there.start < clock()) throw new BookingError(410, 'past');
      await calendar.remove(id);
    }
    return { cancelled: true };
  }

  return { available, book, cancel };
}

function clean(input) {
  const bad = () => { throw new BookingError(400, 'invalid'); };
  if (!input || typeof input !== 'object') bad();
  if (input.website) bad(); // hidden field that only bots fill in
  const text = (v, max) => {
    const s = typeof v === 'string' ? v.normalize('NFC').trim().replace(/\s+/g, ' ') : '';
    // Google emails the name out, so nothing that could carry a link or an advert.
    if (!s || s.length > max || /[\p{C}<>@/\\:]|www\.|\.\p{L}{2,}/iu.test(s)) bad();
    return s;
  };
  const email = typeof input.email === 'string' ? input.email.trim() : '';
  if (email.length > 200 || !/^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+\.[^\s@<>,;:"()[\]\\.]{2,}$/.test(email)) bad();
  if (typeof input.start !== 'string' || Number.isNaN(Date.parse(input.start)) || new Date(input.start).toISOString() !== input.start) bad();
  if (typeof input.request !== 'string' || !/^[\w-]{16,64}$/.test(input.request)) bad();
  return { start: input.start, first: text(input.first, 60), last: text(input.last, 60), email, note: plain(input.note), request: input.request };
}

// The note goes out in Google's invitation, so links and addresses are broken up and markup removed.
// It never stops a booking.
function plain(note) {
  if (typeof note !== 'string') return '';
  return note.normalize('NFKC').replace(/\s+/g, ' ').replace(/[\p{C}<>]/gu, '').replace(/&/g, ' and ').replace(/:\/+/g, ' ')
    .replace(/@/g, ' at ').replace(/[.。](?=\p{L}{2,})/gu, '. ').replace(/ +/g, ' ').slice(0, 300).toWellFormed().trim();
}
