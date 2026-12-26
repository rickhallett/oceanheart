// A pretend calendar with Google's rules: ids are never reused, even after cancelling.
export function fakeCalendar({ busy = [], now = Date.now } = {}) {
  const events = new Map();
  const live = () => [...events.values()].filter((e) => !e.cancelled);
  return {
    events,
    async busy(from, to) { return [...busy, ...live()].filter((b) => b.end > from && b.start < to).map(({ start, end }) => ({ start, end })); },
    async bookings(from, to) { return live().filter((b) => b.end > from && b.start < to).map(({ start, end, created }) => ({ start, end, created })); },
    async insert(e) {
      if (events.has(e.id)) return false;
      events.set(e.id, { ...e, start: Date.parse(e.start), end: Date.parse(e.end), created: now() });
      return true;
    },
    async get(id) { return events.get(id) ?? null; },
    async remove(id) { const e = events.get(id); if (e) e.cancelled = true; },
  };
}
