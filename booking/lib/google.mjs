// Google Calendar, reached with one stored permission. Nothing outside this file knows about Google.
const API = 'https://www.googleapis.com/calendar/v3';
export const SCOPES = [
  'https://www.googleapis.com/auth/calendar.events.owned',
  'https://www.googleapis.com/auth/calendar.events.freebusy',
];
const TAG = 'oceanheartBooking=1';

export function googleCalendar({ clientId, clientSecret, refreshToken, fetch = globalThis.fetch }) {
  let token = null, until = 0;

  async function access() {
    if (token && Date.now() < until) return token;
    const r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST', signal: AbortSignal.timeout(8000),
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: 'refresh_token' }),
    });
    if (!r.ok) throw new Error(`Google sign-in failed (${r.status})`);
    const j = await r.json();
    token = j.access_token;
    until = Date.now() + (j.expires_in - 60) * 1000;
    return token;
  }

  async function call(method, path, { query = {}, body, allow = [] } = {}) {
    const r = await fetch(`${API}${path}?${new URLSearchParams(query)}`, {
      method, signal: AbortSignal.timeout(8000),
      headers: { authorization: `Bearer ${await access()}`, ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    if (allow.includes(r.status)) return { status: r.status };
    // The status only: Google's reply can repeat names and addresses.
    if (!r.ok) throw new Error(`Google Calendar ${method} failed (${r.status})`);
    return { status: r.status, data: r.status === 204 ? null : await r.json() };
  }

  const iso = (ms) => new Date(ms).toISOString();

  return {
    async busy(from, to) {
      const { data } = await call('POST', '/freeBusy', { body: { timeMin: iso(from), timeMax: iso(to), items: [{ id: 'primary' }] } });
      const mine = Object.values(data.calendars ?? {})[0];
      // Without a clear answer, offer nothing rather than everything.
      if (!mine?.busy || mine.errors?.length) throw new Error('Google Calendar gave no busy times');
      return mine.busy.map((b) => ({ start: Date.parse(b.start), end: Date.parse(b.end) }));
    },

    async bookings(from, to) {
      const found = [];
      let pageToken;
      do {
        const { data } = await call('GET', '/calendars/primary/events', { query: {
          timeMin: iso(from), timeMax: iso(to), privateExtendedProperty: TAG, singleEvents: 'true', maxResults: '250',
          fields: 'nextPageToken,items(start,end,created)', ...(pageToken && { pageToken }),
        } });
        found.push(...data.items ?? []);
        pageToken = data.nextPageToken;
      } while (pageToken);
      return found.filter((e) => e.start?.dateTime).map((e) => ({
        start: Date.parse(e.start.dateTime), end: Date.parse(e.end.dateTime), created: Date.parse(e.created),
      }));
    },

    /** Returns false when that id is already used. */
    async insert({ id, request, email, name, note, start, end, zone, cancelUrl }) {
      const { status } = await call('POST', '/calendars/primary/events', {
        query: { conferenceDataVersion: '1', sendUpdates: 'all', fields: 'id' },
        allow: [409],
        body: {
          id,
          summary: 'First conversation with Rick',
          description: `Our first conversation is free and takes about 20 minutes. There’s no need to prepare anything.\n\nIf you change your mind, you can cancel here: ${cancelUrl}${note ? `\n\nYour note when you booked: ${note}` : ''}`,
          start: { dateTime: start, timeZone: zone }, end: { dateTime: end, timeZone: zone },
          attendees: [{ email, displayName: name }],
          guestsCanInviteOthers: false, guestsCanModify: false,
          conferenceData: { createRequest: { requestId: id, conferenceSolutionKey: { type: 'hangoutsMeet' } } },
          extendedProperties: { private: { oceanheartBooking: '1', request } },
        },
      });
      return status !== 409;
    },

    async get(id) {
      const { status, data } = await call('GET', `/calendars/primary/events/${id}`, {
        query: { fields: 'status,start,extendedProperties/private' }, allow: [404, 410],
      });
      if (status === 410) return { cancelled: true };
      if (!data) return null;
      return { cancelled: data.status === 'cancelled', start: Date.parse(data.start?.dateTime), request: data.extendedProperties?.private?.request };
    },

    async remove(id) {
      await call('DELETE', `/calendars/primary/events/${id}`, { query: { sendUpdates: 'all' }, allow: [404, 410] });
    },
  };
}
