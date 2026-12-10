# Crema · cafe guide

Hand-picked cafes worth the trip, city by city. Plain HTML, CSS and JavaScript with a Supabase database. There is no build step: open `index.html` in a browser, or use VS Code's Live Server.

## Put it online (Vercel)

1. Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub.
2. Pick the **crema** repository and click **Import**.
3. Leave every setting as it is (Framework: **Other**, no build command) and click **Deploy**.

Every time you push a change to GitHub, Vercel updates the live site on its own.
After the first deploy, add your Vercel address in Supabase under **Authentication → URL Configuration → Site URL** so sign-in links point to the live site.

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
│   ├── cloud.js        Supabase: accounts, journal, dish reviews
│   ├── auth.js         sign in, favourites
│   ├── home.js  map.js  explore.js  journal.js  features.js  passport.js
│   ├── sound.js  share.js  drawer.js  router.js  photos.js  login.js
│   ├── main.js         starts the app
│   └── vendor/         Leaflet and Supabase libraries
└── supabase/setup.sql  one-time database setup
```

## The database (Supabase)

The app is already connected to your Supabase project (see `js/config.js`). It stores:

| Table        | What's in it                                                     | Who can see it      |
|--------------|------------------------------------------------------------------|---------------------|
| `auth.users` | Each person's login (email and password, handled by Supabase)    | Only Supabase       |
| `profiles`   | Name, favourites, want-to-try list, journal notes and ratings    | Only that person    |
| `dish_posts` | Favourite-dish reviews shown on each cafe                        | Everyone (read)     |

Journal photos stay private on the person's own device.

**One-time setup (2 minutes):**
1. Open your project at supabase.com and go to **SQL Editor → New query**.
2. Paste everything from `supabase/setup.sql` and click **Run**. It is safe to run again.
3. Important: under **Authentication → Sign In / Providers → Email**, turn off **Confirm email** and click **Save**. Supabase's free built-in mailer only sends to your own team's addresses (and only a few emails an hour), so with it on most people can't sign up.

To see the data later, open **Table Editor** and look at `profiles` and `dish_posts`.

Use only the **publishable / anon** key in `config.js`. Never put the secret or service_role key in this app.

## Adding a city

1. In `js/data.js`, add the city to `CITY_LIST` and its cafes to `CAFES` (copy an existing cafe as a template).
2. In `js/home.js`, add a nickname and colours in `CITY_LOOK`. A landmark drawing in `SKYLINES` is optional.
