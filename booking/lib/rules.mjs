// When a first conversation can be booked. No Google, no HTTP, no page: change the hours here.
export const RULES = {
  zone: 'Europe/London',
  opens: 7 * 60, // minutes after midnight
  closes: 19 * 60,
  length: 20,
  gap: 60,
  noticeHours: 24,
  daysAhead: 28,
  maxPerDay: 3,
  maxNewPer24h: 10, // slows anyone filling the diary with junk
};

const MIN = 60_000;
const parts = new Intl.DateTimeFormat('en-CA', {
  timeZone: RULES.zone, hourCycle: 'h23',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
});
const wall = (ms) => Object.fromEntries(parts.formatToParts(ms).map((p) => [p.type, p.value]));

/** The UK calendar date of an instant, as YYYY-MM-DD. */
export const ukDate = (ms) => { const p = wall(ms); return `${p.year}-${p.month}-${p.day}`; };

const offset = (ms) => {
  const p = wall(ms);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
};

/** The instant of a UK wall-clock time, right on both sides of a clock change. */
export function ukInstant(date, minutes) {
  const [y, m, d] = date.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d, 0, minutes);
  return guess - offset(guess - offset(guess));
}

export function clock(minutes) {
  const h = Math.floor(minutes / 60);
  return `${h % 12 || 12}:${String(minutes % 60).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`;
}

const addDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/**
 * Every day in the booking window, with its free times.
 * busy and bookings are lists of { start, end } in milliseconds. Bookings also keep the gap around them.
 */
export function freeDays({ now, busy, bookings }, rules = RULES) {
  const earliest = now + rules.noticeHours * 60 * MIN;
  const latest = now + rules.daysAhead * 86_400_000;
  const perDay = Map.groupBy(bookings, (b) => ukDate(b.start));
  const today = ukDate(now);
  return Array.from({ length: rules.daysAhead + 1 }, (_, i) => {
    const date = addDays(today, i);
    const times = [];
    if ((perDay.get(date)?.length ?? 0) < rules.maxPerDay) {
      for (let m = rules.opens; m + rules.length <= rules.closes; m += rules.length + rules.gap) {
        const start = ukInstant(date, m), end = start + rules.length * MIN;
        if (start < earliest || start > latest) continue;
        if (busy.some((b) => b.start < end && b.end > start)) continue;
        if (bookings.some((b) => b.start < end + rules.gap * MIN && b.end + rules.gap * MIN > start)) continue;
        times.push({ start: new Date(start).toISOString(), label: clock(m), minutes: m });
      }
    }
    return { date, times };
  });
}
