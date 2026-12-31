<div align="center">

# Crema

**Hand-picked cafes worth the trip, city by city.**

[Open Crema](https://crema-eosin.vercel.app) · [Install on your phone](#install-the-app) · [Run it locally](#run-it-locally)

</div>

![Crema home page: Find the cafes worth the trip](docs/screenshots/desktop-home.jpg)

## About

Crema is a cafe guide for India. Pick a city and a mood, and it shows only cafes rated 4 stars or more,
so the right one is a click away whether you are new in town or tired of the usual.

It is a plain HTML, CSS and JavaScript web app backed by [Supabase](https://supabase.com), hosted on
[Vercel](https://vercel.com), and installable on phones and laptops like a native app.

**Live site:** https://crema-eosin.vercel.app

## Features

- **Curated cafes.** 650+ hand-picked cafes across 58 cities, plus 4★+ cafes found on Google and kept up to date automatically.
- **Mood finder.** Browse by vibe: cozy date, work and wifi, sunset rooftop, sweet tooth, romantic and more.
- **Explore.** City picker, filters and sorting (best rated, open now, nearest, price), search by name, area or dish, a map, and a "Surprise me" button.
- **Cafe details.** Ratings, address, hours, price range, menu highlights, directions and dish reviews from other people.
- **Cafe journal.** Favourites, a want-to-try list, private notes and photos (photos stay on your own device).
- **Coffee passport.** Stamps and badges for the cafes and cities you visit.
- **Saved lists.** Make lists like "Date spots" and share them by link or WhatsApp.
- **Share cards.** Four Instagram-story designs for any cafe.
- **Accounts.** Sign up with email and password; your journal follows you across devices.
- **Feedback and suggestions.** People can suggest a missing cafe; each one is checked on Google before it is listed.
- **Little touches.** Light and dark themes, an optional cafe jazz soundtrack, and an opening quote.

- **Home page for everyone.** Anyone can look at the home page; a city, mood, cafe or the journal asks for a login first, then carries on there.
- **Open right now.** Four cafes that suit the hour, in the visitor's city (with their permission) or one they pick.
- **Mood tables.** Tap a mood and its best cafes open underneath. The eight tables are drawn in `js/tables.js`.
- **Plan and compare.** Pick a time and send it on WhatsApp or add it to Google Calendar; compare up to three cafes side by side; see what's close by.
- **Cup Check.** Note a cafe's Wi-Fi, plugs, laptops and noise (`js/cupcheck.js`). Answers stay on the device; nobody else sees them yet.
- **Cafe links.** Every cafe has its own address (`#/cafe/jaipur/tapri-central/jp-tapri`).

### Two sides, one site

The login page asks "I'm here for coffee" or "I own a cafe" (`js/login.js`). The answer is kept with the account
(`side` in Supabase's user details, no table needed): owners get **Crema for Cafes** (`cafes/`), everyone else gets
Crema, and either can switch from the account menu. `#/for-cafes` opens the login with "I own a cafe" picked.

### Demos

**Brew Pass** (`js/pass.js`), **offers** (`js/offers.js`), gifting and everything in Crema for Cafes are demos: made-up
cafes, no payments, and they say so on screen. Feedback, "Would you pay?" and "I'd join" are real. They go to the
`feedback` table, which only the sender and the owner's Crema inbox can read.

### Saved versions

`phase-2` (the two sites apart), `live-coming-soon` (Brew Pass as "coming soon") and `live-before-redesign`.

## Install the app

Crema is a Progressive Web App (PWA). Installing it adds an icon to your home screen or desktop; it then
opens full screen, and pages you have already visited still open without signal.

| Device | How to install |
|---|---|
| **Android** (Chrome) | Open the live site and sign in. Tap **Install** on the "Get the Crema app" card, or use Chrome's menu → **Install app**. |
| **iPhone / iPad** (Safari) | Open the live site, tap **Share**, then **Add to Home Screen**. |
| **Laptop** (Chrome or Edge) | Open the live site and click the install icon at the right end of the address bar, or menu → **Install Crema**. |

You can also install it any time from **Install the app** in the profile menu.

## Tech stack

| Part | What it uses |
|---|---|
| Front end | HTML, CSS and vanilla JavaScript (no framework) |
| Database and accounts | Supabase (Postgres, Auth, Realtime, Edge Functions) |
| Cafe data | Hand-picked list in `js/data.js`, plus Google Places (New) |
| Maps | Google Maps embed and Leaflet |
| Hosting | Vercel, deployed automatically from the `main` branch |
| Build | `build.mjs` with esbuild (CSS) and javascript-obfuscator (JS) |
| Offline and install | Web app manifest and a service worker (`sw.js`) |
| Fonts | Playfair Display for headings, Inter for text, DM Serif Display for the wordmark and the home page headline |
| Line drawing | [Hairline](https://github.com/lucasmarkes/hairline) by Lucas Marques, MIT |

## Project structure

```
crema/
├── index.html              the page (all the HTML)
├── manifest.webmanifest    app name, colours and icons for installing
├── sw.js                   service worker: offline copy of visited pages
├── build.mjs               makes the online version in dist/
├── vercel.json             Vercel build settings and security headers
├── icons/                  app icons
├── css/                    styling, one file per part of the app
│   ├── base.css            colours, fonts, buttons, fields
│   ├── layout.css          top bar, menus, footer
│   ├── mobile.css          phone layout and bottom tab bar
│   ├── home.css  explore.css  drawer.css  journal.css  login.css ...
│   └── vendor/             Leaflet
├── js/                     code, loaded in the order listed at the bottom of index.html
│   ├── config.js           Supabase project and Google key
│   ├── data.js             hand-picked cities and cafes (add new ones here)
│   ├── cloud.js            Supabase: accounts, journal, reviews
│   ├── live.js             Google cafes and city updates
│   ├── reels.js            the four small reels on the home page
│   ├── sky.js              sun and moon by the visitor's clock, grains that gather into landmarks
│   ├── brew.js             small movements on the home page
│   ├── play.js             photos that fly into a cafe's page, the scroll line
│   ├── desk.js             under the journal book: a calendar of cafe days, and a page to write
│   ├── menu.js             the drawings and lines in Menu highlights
│   ├── swipe.js            Sip & Swipe: the ring of cafes, the mood dial, Help me choose
│   ├── tumbler.js          the glass of iced coffee on Sip & Swipe
│   ├── book.js             the journal as a book with turning pages
│   ├── coffee.js           coffee running down between pages, the city band on Explore, "Surprise me"
│   ├── home.js  finder.js  now.js  visit.js  compare.js  explore.js  drawer.js ...
│   ├── main.js             starts the app
│   └── vendor/             Leaflet and Supabase libraries
├── cafes/                  Crema for Cafes, the side cafe owners see
├── android/                wrapper for a future Play Store app
├── supabase/               database setup scripts and the cafe sync function
└── docs/screenshots/       image used in this README
```

## Run it locally

You need nothing installed to look at the app; there is no build step for development.

1. Download the repository (**Code → Download ZIP**) or clone it:
   ```bash
   git clone https://github.com/rishika-tanwar/crema.git
   ```
2. Open the `crema` folder in VS Code and start it with the **Live Server** extension
   (right-click `index.html` → **Open with Live Server**).
   Any local web server works too, for example `npx serve .`

To try the exact version that goes online:

```bash
npm install
npm run build        # writes the site to dist/
npx serve dist
```

## Deployment

The site is hosted on Vercel and connected to this repository. Every push to `main` rebuilds and
publishes the site on its own. Vercel runs `npm run build`, which merges and scrambles Crema's own
JavaScript, minifies the CSS, and publishes only the `dist/` folder. Source files, the `supabase/`
folder and this README are never online.

If an app update seems stuck on phones, change `VERSION` at the top of `sw.js`.

To deploy a copy of your own: go to [vercel.com/new](https://vercel.com/new), import the repository,
keep the default settings and click **Deploy**. Then add the Vercel address in Supabase under
**Authentication → URL Configuration → Site URL**.

## Supabase setup

The app is already connected to its Supabase project through `js/config.js`. That file holds only the
project URL and the **publishable** key, which are safe to be public. Never put the secret or
`service_role` key in this app.

### Database

1. In Supabase, open **SQL Editor → New query**.
2. Paste all of `supabase/setup.sql` and click **Run**. It is safe to run again.
3. Run the feature scripts the same way, as needed:

   | Script | What it adds |
   |---|---|
   | `social.sql` | Saved and shared cafe lists (`social-remove.sql` takes them out) |
   | `lists-unique.sql` | One list per name per person |
   | `suggestions.sql` | Feedback and "missing cafe" suggestions |
   | `inbox.sql` | The owner's inbox for feedback and suggestions |
   | `daily-updates.sql` | "Daily updates" in the inbox: cafes added and updated each day, by city |
   | `browser-lookups.sql` | Google cafe lookups shared from visitors' browsers |
   | `major-cities.sql` | Keeps the city list to the major cities of each state |
   | `schedule.sql` | Turns on the nightly Google sync (see below) |

4. Under **Authentication → Sign In / Providers**, turn off **Confirm email** so people can sign up
   straight away (Supabase's free mailer only sends a few emails an hour).

### What is stored

| Table | Contents | Who can read it |
|---|---|---|
| `auth.users` | Email and encrypted password (managed by Supabase) | Only Supabase |
| `profiles` | Name, favourites, want-to-try list, journal notes | Only that person |
| `dish_posts` | Dish reviews on each cafe | Everyone |
| `cities`, `cafes` | Cities covered and Google cafes rated 4★+ | Everyone |
| `saved_lists` | People's cafe lists | The owner, or anyone with the link |
| `sync_runs` | A log of each nightly sync | Only the project owner |

Journal photos are never uploaded; they stay on the person's own device.

### Live cafes from Google (optional)

Crema can keep its cafe list fresh from Google Places:

- **Without Google billing** (the current setup), visitors' browsers fill in cities as they browse,
  using the browser key in `js/config.js`, and save 4★+ cafes with 30+ reviews for everyone.
- **With a billed server key**, a nightly Supabase Edge Function does this instead:
  1. Deploy `supabase/functions/sync-cafes/index.ts` as an Edge Function named `sync-cafes`, with
     **Verify JWT** turned off.
  2. Under **Edge Functions → Secrets**, add `GOOGLE_PLACES_KEY` and `CREMA_SYNC_SECRET` (any long random text).
  3. Put the same secret into `supabase/schedule.sql` and run it in the SQL Editor.

  Each run is logged in **Table Editor → sync_runs**. To run a sync now:
  `select public.crema_run_cafe_sync();`

To add a city, add a row in **Table Editor → cities** (name, state, latitude, longitude). No code change is needed.

## License

Crema is open source under the [MIT License](LICENSE). Copyright © 2026 Rishika Tanwar.
