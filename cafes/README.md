# Crema for Cafes (demo)

A separate, small app for cafe owners. They scan a guest's Crema code, see whether it's a Brew Pass
coffee or their offer, tap Confirm, and it goes in the log. Plain HTML, CSS and JavaScript, no build step.

**Everything is made up.** No cafe has joined, no money moves, and the log is kept only in this browser.

| File | What it does |
| --- | --- |
| `js/data.js` | Demo cafes and offers, the made-up log, and the guest's code format |
| `js/scan.js` | Reads a QR code with the camera |
| `js/welcome.js` | The first page: how it works and how a cafe earns |
| `js/pages.js` | Counter, Log, Offers and Earnings |
| `js/app.js` | Moving between pages, checking a code, every tap |
| `js/tables.js` | The drawn tables, copied from the Crema site |
| `js/vendor/jsQR.js` | [jsQR](https://github.com/cozmo/jsQR) 1.4.0, Apache 2.0 |

Keep the code format in `js/data.js` the same as the customer site's, or its codes won't scan.

A real version needs sign-in for each cafe, a server that checks and uses up each code, payments, and payouts to cafes.
