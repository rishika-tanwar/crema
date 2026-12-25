# Crema for Cafes (demo)

The side of Crema that cafe owners see. People choose "I own a cafe" on Crema's login page (`#/for-cafes`
opens it with that picked), and the choice is kept in their account (`side` in Supabase's user details). They scan a guest's Crema code, see whether it's a Brew Pass
coffee or their offer, tap Confirm, and it goes in the log. Plain HTML, CSS and JavaScript, no build step.

**Everything is made up.** No cafe has joined, no money moves, and the log is kept only in this browser. Feedback and "I'd join" are real: they go to the Crema inbox.

| File | What it does |
| --- | --- |
| `js/data.js` | Demo cafes and offers, the made-up log, and the guest's code format |
| `js/account.js` | The login shared with Crema, feedback and "I'd join" |
| `js/scan.js` | Reads a QR code with the camera |
| `js/welcome.js` | The first page: how it works and how a cafe earns |
| `js/pages.js` | Counter, Log, Offers and Earnings |
| `js/app.js` | Moving between pages, checking a code, every tap |
| `js/tables.js` | The drawn tables, copied from the Crema site |
| `js/vendor/jsQR.js` | [jsQR](https://github.com/cozmo/jsQR) 1.4.0, Apache 2.0 |

Keep the code format in `js/data.js` the same as the customer site's, or its codes won't scan.

A real version needs a server that checks and uses up each code, payments, and payouts to cafes.
