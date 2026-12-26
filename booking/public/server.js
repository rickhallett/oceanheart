// The page's only link to the server. On oceanheart.ai/book the page is plain files, so it calls
// the booking project directly. That keeps the limit of 30 requests a minute per visitor.
const HOME = /(^|\.)oceanheart\.ai$/.test(location.hostname) ? 'https://oceanheart-booking.vercel.app/' : '';
async function ask(path, body) {
  let r;
  try {
    r = await fetch(HOME + path, body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  } catch { throw new Error('offline'); }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error ?? 'unavailable');
  return data;
}
export const availability = () => ask('api/availability');
export const book = (details) => ask('api/book', details);
export const cancel = (token) => ask('api/cancel', { token });
