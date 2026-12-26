import { cancel } from './server.js';

const $ = (id) => document.getElementById(id);
const token = location.hash.slice(1);
const say = (heading, message) => { $('heading').textContent = heading; $('message').textContent = message; $('cancel').hidden = true; $('heading').focus(); };
const WRONG = ['I can’t find that booking', 'Please open the cancel link from your invitation again.'];

if (!token) say(...WRONG);
$('cancel').onclick = async () => {
  $('cancel').disabled = true;
  try {
    await cancel(token);
    say('That’s cancelled', 'Thank you for letting me know. You’re welcome to book another time whenever you like.');
  } catch (e) {
    if (e.message === 'unknown') say(...WRONG);
    else if (e.message === 'past') say('That time has passed', 'There’s nothing to cancel.');
    else {
      $('message').textContent = 'That didn’t work. Please try again in a moment.';
      $('cancel').disabled = false;
    }
  }
};
