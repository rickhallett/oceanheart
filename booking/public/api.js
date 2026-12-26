// The page's only link to the server.
async function ask(path, body) {
  let r;
  try {
    r = await fetch(path, body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  } catch { throw new Error('offline'); }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error ?? 'unavailable');
  return data;
}
export const availability = () => ask('api/availability');
export const book = (details) => ask('api/book', details);
export const cancel = (token) => ask('api/cancel', { token });
