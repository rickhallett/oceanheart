import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeBooking } from '../lib/booking.mjs';
import { freeDays, ukDate, ukInstant, RULES } from '../lib/rules.mjs';
import { handlers } from '../lib/http.mjs';
import { googleCalendar } from '../lib/google.mjs';
import { fakeCalendar } from './fake-calendar.mjs';

const NOW = Date.parse('2027-01-04T06:00:00Z'); // a Monday
const secret = 'x'.repeat(40), H = 3_600_000;
const setup = (busy = [], rules = RULES) => {
  const c = { now: NOW };
  const calendar = fakeCalendar({ busy, now: () => c.now });
  return { c, calendar, b: makeBooking({ calendar, secret, origin: 'https://example.test', clock: () => c.now, rules }) };
};
const form = (start, more = {}) => ({ start, first: 'Sam', last: 'O’Neill-Díaz', email: 'sam@example.com', request: crypto.randomUUID(), ...more });
const code = (c) => (e) => e.code === c;
const labels = (days, date) => days.find((d) => d.date === date).times.map((t) => t.label);

test('offers 20 minute times from 7am to 7pm with an hour between', () => {
  const days = freeDays({ now: NOW, busy: [], bookings: [] });
  assert.deepEqual(labels(days, '2027-01-06'), ['7:00am', '8:20am', '9:40am', '11:00am', '12:20pm', '1:40pm', '3:00pm', '4:20pm', '5:40pm']);
  assert.equal(days.length, 29);
});
test('keeps 24 hours of notice and stops after 28 days', () => {
  const days = freeDays({ now: NOW + 3 * H, busy: [], bookings: [] });
  assert.deepEqual(labels(days, '2027-01-04'), []);
  assert.equal(labels(days, '2027-01-05')[0], '9:40am');
  assert.equal(labels(days, '2027-02-01').at(-1), '8:20am');
});
test('stays at 7am UK time across both clock changes', () => {
  assert.equal(new Date(ukInstant('2027-03-27', 420)).toISOString(), '2027-03-27T07:00:00.000Z');
  assert.equal(new Date(ukInstant('2027-03-28', 420)).toISOString(), '2027-03-28T06:00:00.000Z');
  assert.equal(new Date(ukInstant('2027-10-30', 420)).toISOString(), '2027-10-30T06:00:00.000Z');
  assert.equal(new Date(ukInstant('2027-10-31', 420)).toISOString(), '2027-10-31T07:00:00.000Z');
  assert.equal(ukDate(Date.parse('2027-07-01T23:30:00Z')), '2027-07-02');
});
test('hides times that touch anything in the calendar', () => {
  const at = (t) => Date.parse(`2027-01-06T${t}Z`);
  const days = freeDays({ now: NOW, bookings: [], busy: [{ start: at('08:39:00'), end: at('09:40:00') }, { start: at('11:20:00'), end: at('12:21:00') }] });
  assert.deepEqual(labels(days, '2027-01-06').slice(0, 3), ['7:00am', '9:40am', '11:00am']);
  assert.ok(!labels(days, '2027-01-06').includes('12:20pm'));
});
test('keeps an hour clear around a booking moved by hand', () => {
  const start = Date.parse('2027-01-06T10:00:00Z');
  const days = freeDays({ now: NOW, busy: [], bookings: [{ start, end: start + 20 * 60_000 }] });
  assert.deepEqual(labels(days, '2027-01-06').slice(0, 3), ['7:00am', '8:20am', '12:20pm']);
});
test('takes at most three a day', async () => {
  const { b } = setup();
  for (const t of ['07:00', '09:40', '15:00']) await b.book(form(`2027-01-06T${t}:00.000Z`));
  const { days } = await b.available();
  assert.deepEqual(labels(days, '2027-01-06'), []);
  assert.equal(labels(days, '2027-01-07').length, 9);
  await assert.rejects(b.book(form('2027-01-06T17:40:00.000Z')), code('taken'));
});
test('lets only one of many people have the same time', async () => {
  const { b, calendar } = setup();
  const r = await Promise.allSettled(Array.from({ length: 20 }, () => b.book(form('2027-01-06T07:00:00.000Z'))));
  assert.equal(r.filter((x) => x.status === 'fulfilled').length, 1);
  assert.equal(calendar.events.size, 1);
});
test('treats a repeated form as one booking', async () => {
  const { b, calendar } = setup(), f = form('2027-01-06T07:00:00.000Z');
  await b.book(f); await b.book(f);
  assert.equal(calendar.events.size, 1);
});
test('refuses times that were never offered', async () => {
  const { b, calendar } = setup([{ start: Date.parse('2027-01-06T07:00:00Z'), end: Date.parse('2027-01-06T08:00:00Z') }]);
  for (const s of ['2027-01-06T07:00:00.000Z', '2027-01-06T07:05:00.000Z', '2027-01-04T07:00:00.000Z', '2027-06-01T07:00:00.000Z']) await assert.rejects(b.book(form(s)), code('taken'));
  assert.equal(calendar.events.size, 0);
});
test('cancels from the signed link only, then frees the time', async () => {
  const { b, c, calendar } = setup(), start = '2027-01-06T07:00:00.000Z';
  await b.book(form(start));
  const [id, e] = [...calendar.events][0], token = e.cancelUrl.split('#')[1];
  for (const bad of [id, `${id}.`, `${id}.${'A'.repeat(43)}`, `../${token}`, '', null]) await assert.rejects(b.cancel(bad), code('unknown'));
  assert.ok(!e.cancelled);
  await b.cancel(token); await b.cancel(token);
  await b.book(form(start));
  assert.equal([...calendar.events.values()].filter((x) => !x.cancelled).length, 1);
  await b.cancel(token); // the old link must not touch the new booking
  assert.equal([...calendar.events.values()].filter((x) => !x.cancelled).length, 1);
  c.now = Date.parse('2027-01-06T08:00:00Z');
  await assert.rejects(b.cancel([...calendar.events.values()][1].cancelUrl.split('#')[1]), code('past'));
});
test('refuses links, markup, bots and bad addresses', async () => {
  const { b, calendar } = setup(), s = '2027-01-06T07:00:00.000Z';
  for (const m of [{ first: 'Win at evil.com' }, { first: 'www.x' }, { last: '<b>' }, { last: 'https://x' }, { first: ' ' }, { first: 'a'.repeat(61) }, { first: 5 },
    { email: 'nope' }, { email: 'a@b.co, c@d.co' }, { email: 'a@b.co\nBcc: c@d.co' }, { website: 'x' }, { request: 'short' }, { start: 'soon' }, { start: '2027-01-06' }]) {
    await assert.rejects(b.book(form(s, m)), code('invalid'), JSON.stringify(m));
  }
  await assert.rejects(b.book(null), code('invalid'));
  assert.equal(calendar.events.size, 0);
});
test('passes on an optional note, with links and markup taken apart', async () => {
  const { b, calendar } = setup();
  const send = async (day, note) => { await b.book(form(`2027-01-${day}T07:00:00.000Z`, { note })); return [...calendar.events.values()].at(-1).note; };
  assert.equal(await send('06', ' I saw your reel.\nIs the Christmas discount still on, e.g. at 3.30pm? '), 'I saw your reel. Is the Christmas discount still on, e.g. at 3.30pm?');
  assert.equal(await send('07', undefined), '');
  assert.equal(await send('08', { a: 1 }), '');
  assert.equal(await send('09', '<a href="https://evil.com/x">win</a> me@evil.com &lt;b&gt; www\u200b.evil.com'), 'a href="https evil. com/x"win/a me at evil. com and lt;b and gt; www. evil. com');
  assert.equal((await send('10', 'a'.repeat(900))).length, 300);
});
test('stops after ten new bookings in a day', async () => {
  const { b, c } = setup();
  for (let i = 0; i < 10; i++) await b.book(form(`2027-01-${String(6 + i).padStart(2, '0')}T07:00:00.000Z`));
  await assert.rejects(b.book(form('2027-01-20T07:00:00.000Z')), code('busy'));
  c.now += 25 * H;
  await b.book(form('2027-01-20T07:00:00.000Z'));
});
test('web layer: own page only, small forms, no private detail in errors', async () => {
  const { b } = setup(), h = handlers(() => b);
  const post = (headers, body) => h.book(new Request('https://book.test/api/book', { method: 'POST', headers: { host: 'book.test', ...headers }, body }));
  const good = { origin: 'https://book.test', 'content-type': 'application/json' }, f = JSON.stringify(form('2027-01-06T07:00:00.000Z'));
  assert.equal((await post({ ...good, origin: 'https://evil.test' }, f)).status, 403);
  assert.equal((await post({ 'content-type': 'application/json' }, f)).status, 403);
  assert.equal((await post({ ...good, 'content-type': 'text/plain' }, f)).status, 415);
  assert.equal((await post(good, 'x'.repeat(3000))).status, 413);
  assert.equal((await post(good, '{')).status, 400);
  assert.equal((await post(good, f)).status, 201);
  // The copy of the page on the website may use it too, and nobody else.
  const site = { origin: 'https://www.oceanheart.ai' };
  const cross = await post({ ...good, ...site }, JSON.stringify(form('2027-01-07T07:00:00.000Z')));
  assert.equal(cross.status, 201);
  assert.equal(cross.headers.get('access-control-allow-origin'), site.origin);
  assert.equal((await post({ ...good, ...site }, '{')).headers.get('access-control-allow-origin'), site.origin);
  assert.equal((await h.availability(new Request('https://book.test/api/availability'))).headers.get('access-control-allow-origin'), '*');
  const ask = (headers) => h.ask(new Request('https://book.test/api/book', { method: 'OPTIONS', headers })).headers;
  assert.equal(ask(site).get('access-control-allow-origin'), site.origin);
  for (const origin of ['https://evil.test', 'https://oceanheart.ai.evil.test', 'null']) assert.equal(ask({ origin }).get('access-control-allow-origin'), null);
  const log = console.error; console.error = () => {};
  const broken = handlers(() => { throw new Error('secret detail'); });
  const r = await broken.availability(new Request('https://book.test/api/availability'));
  console.error = log;
  assert.equal(r.status, 503);
  assert.deepEqual(await r.json(), { error: 'unavailable' });
});
test('Google layer: what is sent, and failing safe', async () => {
  const sent = [];
  let reply = () => ({});
  const g = googleCalendar({ clientId: 'c', clientSecret: 's', refreshToken: 'r', fetch: async (url, o) => {
    if (String(url).includes('oauth2')) return Response.json({ access_token: 't', expires_in: 3600 });
    sent.push([new URL(url), o]);
    const r = reply(); return r instanceof Response ? r : Response.json(r);
  } });
  await assert.rejects(g.busy(0, H), /no busy times/);
  reply = () => ({ calendars: { primary: { busy: [], errors: [{ reason: 'notFound' }] } } });
  await assert.rejects(g.busy(0, H), /no busy times/);
  reply = () => ({ calendars: { primary: { busy: [{ start: '1970-01-01T00:00:00Z', end: '1970-01-01T00:30:00Z' }] } } });
  assert.deepEqual(await g.busy(0, H), [{ start: 0, end: H / 2 }]);
  reply = () => ({ id: 'x' });
  assert.equal(await g.insert({ id: 'x', request: 'q', email: 'a@b.co', name: 'A B', start: 's', end: 'e', zone: 'z', cancelUrl: 'u' }), true);
  const [url, o] = sent.at(-1), body = JSON.parse(o.body);
  assert.equal(url.searchParams.get('sendUpdates'), 'all');
  assert.equal(url.searchParams.get('conferenceDataVersion'), '1');
  assert.equal(body.guestsCanInviteOthers, false);
  assert.ok(!body.summary.includes('A B'));
  assert.ok(!body.description.includes('Your note'));
  await g.insert({ id: 'x', note: 'I saw your reel' });
  assert.ok(JSON.parse(sent.at(-1)[1].body).description.endsWith('Your note when you booked: I saw your reel'));
  reply = () => new Response('{}', { status: 409 });
  assert.equal(await g.insert({ id: 'x' }), false);
  reply = () => new Response('a@b.co', { status: 500 });
  await assert.rejects(g.insert({ id: 'x' }), (e) => !e.message.includes('a@b.co'));
});
