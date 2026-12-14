# Crema · cafe guide

Hand-picked cafes worth the trip, city by city. Plain HTML, CSS and JavaScript with a Supabase database. There is no build step: open `index.html` in a browser, or use VS Code's Live Server.

## Put it online (Vercel)

1. Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub.
2. Pick the **crema** repository and click **Import**.
3. Leave every setting as it is (Framework: **Other**, no build command) and click **Deploy**.

Every time you push a change to GitHub, Vercel updates the live site on its own.
After the first deploy, add your Vercel address in Supabase under **Authentication → URL Configuration → Site URL** so sign-in links point to the live site.

## Install it on a phone (it's an app too)

Crema is an installable web app. Open the live site on a phone and:

- **Android (Chrome):** a small "Get the Crema app" card appears after signing in. Tap **Install**. You can also use **Install the app** in the profile menu, or Chrome's menu → **Install app**.
- **iPhone (Safari):** tap **Share**, then **Add to Home Screen**. The card shows these steps too.

It then opens full screen from its own icon, and pages already visited still open with no signal.
The files behind this: `manifest.webmanifest` (name, colours, icons), `icons/`, `sw.js` (offline copy) and
`js/install.js` + `css/install.css` (the install card). If an update ever seems stuck on phones, change
`VERSION` at the top of `sw.js`.

## How the online version is made

Vercel runs `npm run build` (see `build.mjs`) on every deploy. It merges Crema's own JavaScript into one
scrambled file and its CSS into one minified file, in `dist/`, and only `dist/` is published. The readable
source files, the `supabase` folder and this README are never online. To try the built version on your
computer: `npm install`, then `npm run build`, then open `dist/index.html` through a local server.

## Folders

```
crema/
├── index.html          the page (all the HTML)
├── css/                styling, one file per part of the app
│   ├── base.css        colours, fonts, buttons, fields, modals, animations
│   ├── layout.css      top bar, profile menu, sound button, footer
│   ├── home.css        hero, search panel, how it works, moods, photo strip, cities
│   ├── explore.css     filters, cafe cards, map
│   ├── drawer.css      cafe details panel
│   ├── journal.css     my journal and coffee passport
│   ├── share.css       share card picker
│   ├── splash.css      opening quote
│   ├── login.css       login page
│   └── vendor/         Leaflet map library
├── js/                 code, loaded in this order (see the bottom of index.html)
│   ├── config.js       ← your Supabase project and optional Google key
│   ├── data.js         ← cities and cafes (add new ones here)
│   ├── core.js         helpers and browser storage
│   ├── cloud.js        Supabase: accounts, journal, dish reviews (live)
│   ├── live.js         cities and Google cafes from the daily sync
│   ├── auth.js         sign in, favourites
│   ├── home.js  map.js  explore.js  journal.js  features.js  passport.js
│   ├── sound.js  share.js  drawer.js  router.js  photos.js  login.js
│   ├── main.js         starts the app
│   └── vendor/         Leaflet and Supabase libraries
└── supabase/
    ├── setup.sql       one-time database setup
    ├── schedule.sql    turns on the nightly Google sync
    └── functions/sync-cafes/index.ts   the sync itself
```

## The database (Supabase)

The app is already connected to your Supabase project (see `js/config.js`). It stores:

| Table        | What's in it                                                     | Who can see it      |
|--------------|------------------------------------------------------------------|---------------------|
| `auth.users` | Each person's login (email and password, handled by Supabase)    | Only Supabase       |
| `profiles`   | Name, email, joined / last visit, favourites, want-to-try, journal | Only that person    |
| `dish_posts` | Favourite-dish reviews shown on each cafe                        | Everyone (read)     |
| `cities`     | Cities Crema covers (the daily sync reads this)                 | Everyone (read)     |
| `cafes`      | 4★+ cafes found on Google by the daily sync                      | Everyone (read)     |
| `sync_runs`  | A log of each nightly sync                                       | Only you (dashboard)|

Journal photos stay private on the person's own device.

**One-time setup (2 minutes):**
1. Open your project at supabase.com and go to **SQL Editor → New query**.
2. Paste everything from `supabase/setup.sql` and click **Run**. It is safe to run again.
3. Important: under **Authentication → Sign In / Providers → Email**, turn off **Confirm email** and click **Save**. Supabase's free built-in mailer only sends to your own team's addresses (and only a few emails an hour), so with it on most people can't sign up.

To see the data later, open **Table Editor** and look at `profiles` and `dish_posts`.

Use only the **publishable / anon** key in `config.js`. Never put the secret or service_role key in this app.

## Live cafes from Google (updates itself every 24 hours)

Every night at 3 AM (India time) a Supabase job asks Google Places for cafes in the cities that were
refreshed longest ago, keeps the ones rated **4.0★ or more with at least 30 reviews**, and saves them in
the `cafes` table. Each night uses at most **90 Google requests** (setting `MAX_REQUESTS`), so the
~200 cities in the `cities` table take turns and each is refreshed every 2–3 days. Explore shows the
cafes next to the hand-picked ones in `js/data.js`. A cafe Google stops listing for a week (closed, or
below 4★) is removed. If Google or the internet fails one night, the site keeps the last good list.

**One-time setup (2 minutes):**
1. Open your project at supabase.com and go to **SQL Editor → New query**.
2. Paste everything from `supabase/setup.sql` and click **Run**. It is safe to run again.
3. Important: under **Authentication → Sign In / Providers → Email**, turn off **Confirm email** and click **Save**. Supabase's free built-in mailer only sends to your own team's addresses (and only a few emails an hour), so with it on most people can't sign up.

To see the data later, open **Table Editor** and look at `profiles` and `dish_posts`.

Use only the **publishable / anon** key in `config.js`. Never put the secret or service_role key in this app.

## Live cafes from Google (updates itself every 24 hours)

Every night at 3 AM (India time) a Supabase job asks Google Places for the cafes in every city in the
`cities` table (about 200 cities across all 36 states and union territories), keeps the ones rated
**4.0★ or more with at least 30 reviews**, and saves them in the `cafes` table. Explore shows them next
to the hand-picked cafes in `js/data.js`. Cafes that close or drop below 4★ disappear after 3 days. If
Google or the internet fails one night, the site keeps showing the last good list.

**One-time setup (about 15 minutes):**
1. **Google key.** Use your free Maps demo key, or in [Google Cloud Console](https://console.cloud.google.com/), create a project, turn on
   billing, enable **Places API (New)**, and create an API key. Under the key's *API restrictions* allow only
   Places API (New). This key stays on the server; never put it in `config.js`.
2. **Database.** In Supabase, go to **SQL Editor**, paste all of `supabase/setup.sql` and run it (it is safe to run again).
3. **The sync function.** Go to **Edge Functions → Deploy a new function → Via editor**, name it `sync-cafes`,
   paste `supabase/functions/sync-cafes/index.ts`, and deploy. Then open the function's settings and turn
   **Verify JWT** off. The function checks its own secret instead.
4. **Secrets.** Go to **Edge Functions → Secrets** and add `GOOGLE_PLACES_KEY` (your key) and
   `CREMA_SYNC_SECRET` (any long random text, for example from a password generator).
5. **Schedule.** Open `supabase/schedule.sql`, paste the same `CREMA_SYNC_SECRET` where it says so, then run it
   in the SQL Editor. The first sync starts immediately, and cafes appear within a couple of minutes.

After that, nothing else is needed. To check on it:
- **Table Editor → sync_runs** shows each night's run: how many cafes were saved per city, and any errors.
- To run a sync right now, run `select public.crema_run_cafe_sync();` in the SQL Editor.

**Cities.** Add a city by adding a row in **Table Editor → cities** (name, state, latitude, longitude). The
next sync covers it and the site lists it, with no code change. Set `active` to false to pause a city. `pages`
(1 to 3) is how many cafes to fetch: 20, 40 or 60. Cities with a skyline drawing in `js/home.js` also
get a tile on the home page.

**Google cost.** 90 requests a night fits Google's free **Maps demo key**
(https://mapsplatform.google.com/maps-demo-key/, 100 requests a day, no card, no charges). Google says
that key is for testing only, so before a real launch create your own key with billing and replace the
`GOOGLE_PLACES_KEY` secret (nothing else changes). Keep `MAX_REQUESTS` at 90 or less and set a daily cap
on the key in Google Cloud (**APIs & Services → Places API (New) → Quotas**) to stay within the free
monthly allowance. To refresh every city every night instead, set `MAX_REQUESTS` to 250 (about 7,500
requests a month, which costs money).

### Without Google billing (demo / browser-only key)

The nightly sync needs a server key with billing. Until then Crema fills cities from visitors' browsers,
using the browser key in `js/config.js`:

- While someone browses, their browser refreshes up to 2 cities that are due (never filled, or older than
  20 hours), the city they're looking at first, and saves the 4★+ cafes for everyone
  (`supabase/browser-lookups.sql`: one browser per city at a time, and every cafe is checked).
- A city appears in the lists only once it has cafes, so nobody lands on an empty page.
- Google ratings for hand-picked cafes are looked up about once a week and shared, not per visitor.
- Pages that are open update live when another visitor's browser adds cafes.
- If Google's daily allowance runs out, browsers wait 3 hours before trying again; the cafes already
  saved stay up.
- `supabase/major-cities.sql` keeps the list to the major cities of each state (208 cities, 5–13 per state; small states and union territories have fewer).

When billing is set up, the nightly server sync takes over; set `GOOGLE_PER_CAFE_LOOKUPS = true` in
`js/config.js` to also get real cafe photos.

### Saved lists

Signed-in people can save cafes to their own lists ("Date spots", "Work cafes") from a cafe's details,
see them under their name → "My lists", and share a list by link or WhatsApp. A shared link
(`#/list/<id>`) opens for anyone. Code: `js/social.js`, `css/social.css`; database: `supabase/social.sql`
(to remove the feature: `supabase/social-remove.sql`).

## What the database keeps about people

| Where                   | What                                                                 |
|-------------------------|----------------------------------------------------------------------|
| `auth.users` (Supabase) | Email, encrypted password, sign-up date, last sign-in                |
| `profiles`              | Name, email, joined date, last visit, favourites, want-to-try, journal notes |
| `dish_posts`            | Their dish reviews (public)                                          |

A profile is created by the database itself the moment someone signs up, so no account is ever left
half-made. New dish reviews appear on every open page without a refresh.
