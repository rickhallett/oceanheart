// Choosing a time and booking it. The look is in style.css; the hours come from the server.
import { availability, book } from './server.js';

const $ = (id) => document.getElementById(id);
const SAY = {
  taken: 'Someone has just taken that time. Please choose another.',
  invalid: 'Please check your name and email. They can’t include links or symbols like < and >.',
  busy: 'I can’t take any more bookings online today. Please try tomorrow, or write to rick@oceanheart.ai.',
  offline: 'You seem to be offline. Your booking may not have gone through, so please try again.',
};
const TROUBLE = 'Something went wrong at my end. Please try again, or write to rick@oceanheart.ai.';
const show = (date, options) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });
const long = { weekday: 'long', day: 'numeric', month: 'long' };

let days = [], week = 0, day = 0, time = null, request = null, zone = 'Europe/London';

const free = (i) => days[i]?.times ?? [];
const shown = () => Array.from({ length: 7 }, (_, k) => week * 7 + k).filter((i) => i < days.length);
const light = (m) => m == null ? 'dusk' : m < 480 ? 'dawn' : m < 570 ? 'low' : m < 930 ? 'day' : m < 1020 ? 'low' : 'dusk';
const shine = (t) => { document.body.dataset.light = light(t?.minutes); };
const step = (name) => { for (const s of ['status', 'pick', 'details', 'done']) $(s).hidden = s !== name; };

function button(label, props = {}) {
  const b = document.createElement('button');
  b.type = 'button';
  b.append(label);
  return Object.assign(b, props);
}

function draw() {
  const range = shown(), a = days[range[0]].date, b = days[range.at(-1)].date;
  $('month').textContent = a.slice(0, 7) === b.slice(0, 7)
    ? show(a, { month: 'long', year: 'numeric' })
    : `${show(a, { month: 'long' })} to ${show(b, { month: 'long' })}`;
  $('prev').disabled = !week;
  $('next').disabled = (week + 1) * 7 >= days.length;
  $('days').replaceChildren(...range.map((i) => {
    const { date } = days[i], none = !free(i).length;
    const el = button(show(date, { weekday: 'short' }), { disabled: none, ariaPressed: String(i === day), ariaLabel: show(date, long) + (none ? ', no free times' : '') });
    const number = document.createElement('b');
    number.textContent = Number(date.slice(8));
    el.append(number);
    el.onclick = () => { day = i; draw(); $('days').children[range.indexOf(i)].focus(); };
    return el;
  }));
  const open = free(day).length;
  $('dayname').textContent = open ? show(days[day].date, long) : 'No free times this week';
  $('times').replaceChildren(...free(day).map((t) => {
    const el = button(t.label, { className: 't' });
    el.onclick = () => choose(t);
    el.onpointerenter = el.onfocus = () => shine(t);
    return el;
  }));
}

function choose(t) {
  time = t;
  request = crypto.randomUUID();
  const when = `${show(days[day].date, long)} at ${t.label}`;
  $('when').textContent = $('when2').textContent = when;
  const at = (timeZone) => new Date(t.start).toLocaleString('en-GB', { timeZone, weekday: 'long', hour: 'numeric', minute: '2-digit', hour12: true });
  $('local').hidden = at() === at(zone);
  $('local').textContent = `That’s UK time. Where you are, it’s ${at()}.`;
  $('error').hidden = true;
  shine(t);
  step('details');
  $('when').focus();
}

function turn(n) {
  week += n;
  day = shown().find((i) => free(i).length) ?? shown()[0];
  draw();
}

async function load(message) {
  let data;
  try { data = await availability(); } catch { $('status').textContent = TROUBLE; step('status'); return; }
  ({ days, zone } = data);
  time = null;
  if (!free(day).length) day = days.findIndex((d) => d.times.length);
  if (day < 0) {
    day = 0;
    $('status').textContent = 'There are no free times in the next four weeks. Please write to rick@oceanheart.ai.';
    step('status');
    return;
  }
  week = Math.floor(day / 7);
  draw();
  step('pick');
  shine(null);
  if (message) $('dayname').textContent = message;
}

$('prev').onclick = () => turn(-1);
$('next').onclick = () => turn(1);
$('times').onpointerleave = () => { if (!time) shine(null); };
$('back').onclick = () => { time = null; step('pick'); shine(null); $('times').querySelector('button')?.focus(); };

$('form').onsubmit = async (e) => {
  e.preventDefault();
  $('send').disabled = true;
  $('error').hidden = true;
  try {
    const value = (id) => $(id).value.trim();
    await book({ start: time.start, first: value('first'), last: value('last'), email: value('email'), note: value('note'), website: $('website').value, request });
    $('thanks').textContent = `Thank you, ${value('first')}`;
    $('to').textContent = value('email');
    step('done');
    $('thanks').focus();
  } catch (err) {
    if (err.message === 'taken') await load(SAY.taken);
    else {
      $('error').textContent = SAY[err.message] ?? TROUBLE;
      $('error').hidden = false;
    }
  } finally {
    $('send').disabled = false;
  }
};

shine(null);
load();
