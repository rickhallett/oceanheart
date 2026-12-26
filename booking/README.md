# Booking

A page where people book a free first conversation, in Oceanheart's own style, using Google Calendar behind it. It has no dependencies and stands apart from the rest of the site.

| To change | Edit |
| --- | --- |
| The look | `public/style.css`, and the words in `public/*.html` |
| Hours, length, gap, notice, limits | `RULES` in `lib/rules.mjs` |
| How a booking is made or cancelled | `lib/booking.mjs` |
| Anything about Google | `lib/google.mjs` |

The page talks to three addresses only: `GET /api/availability`, `POST /api/book` and `POST /api/cancel`.

## Try it

- `npm run dev` uses a pretend calendar, at http://localhost:4185.
- `npm test` runs the checks.
- `npm run connect -- /path/to/client_secret.json` asks Google for permission in Chrome and keeps it in this Mac’s Keychain. Add `--print` to get the address instead. It needs a "Desktop app" client from a Google Cloud project whose audience is Internal.
- `npm run dev:live` uses the real calendar. Bookings made there are real and send invitations.

## On Vercel

It runs as the Vercel project `oceanheart-booking`, at https://oceanheart-booking.vercel.app, and its pages are also copied to https://www.oceanheart.ai/book by `scripts/add-booking.mjs` when the website is built. Both copies use this project’s `/api`. After changing a page, deploy both. Deploy from this folder with `vercel deploy --prod`; pushing to GitHub does not deploy it. It needs `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `BOOKING_SECRET` (32 characters or more) and `BOOKING_ORIGIN` (such as `https://book.example.com`). Without them the page says something went wrong and books nothing. Pages are marked `noindex`.

## Worth knowing

- Google permission covers events on calendars the account owns, and busy times. It does not cover mail or files.
- Visitors only ever receive free times, never what is in the calendar.
- An event's id comes from its start time, so Google refuses a second booking of the same slot. Google says it can't promise to catch every clash made at the same instant.
- Cancelling uses a signed link in the invitation. If a guest only declines in their own calendar, the time stays taken.
- At most three bookings a day, and ten new ones in 24 hours. A Vercel Firewall rule for 30 requests to `/api` a minute from one address is switched on.
- Two different times on one day booked at the same instant could take a day to four.
