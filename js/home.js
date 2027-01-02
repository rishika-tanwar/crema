/* ==========================================================================
   Crema · home.js
   Cities, and what the home page shares with the rest (the page itself is ui/src/home.jsx)
   ========================================================================== */

/* ---------- What people call each city ---------- */
const CITY_NICK = {
  Jaipur: "The Pink City",
  Mumbai: "City of Dreams",
  Bengaluru: "Garden City",
  Hyderabad: "City of Pearls",
  Kolkata: "City of Joy",
  Delhi: "The Capital",
  Pune: "Oxford of the East",
  Goa: "Land of Susegad",
  Chennai: "Gateway to the South",
  Chandigarh: "The City Beautiful",
  Ahmedabad: "Heritage City"
};

const plural = (n, word) => `${n.toLocaleString("en-IN")} ${word}${n === 1 ? "" : "s"}`;
// cityCafes is cleared in js/live.js when the list changes
const cafesIn = city => {
  if (!cityCafes) {
    cityCafes = new Map();
    CAFES.forEach(c => (cityCafes.has(c.city) ? cityCafes.get(c.city).push(c) : cityCafes.set(c.city, [c])));
  }
  return (cityCafes.get(city) || []).slice();
};

/* ---------------- Home ---------------- */
const TOP_CITIES = ["Jaipur", "Delhi", "Mumbai", "Bengaluru", "Goa"]; // under the search box
const cityCount = city => `${plural(cafesIn(city).length, "cafe")} rated 4★+`;

// The city the home page is about: "open right now" and the mood trays
function setHomeCity(city) {
  store.set("lastCity", city);
  cremaUI.redraw();
}
// Every cafe has a link of its own, to send to a friend or put on the cafe's own page.
// The id at the end finds the cafe; the words before it are for people reading the link.
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "cafe";
const cafeLink = c =>
  `${location.origin}${location.pathname}#/cafe/${slug(c.city)}/${slug(c.name)}/${encodeURIComponent(c.id)}`;

// Opens Explore on a city. Pass a cafe id to land with that cafe already open.
function goExplore(city, kind, cafeId) {
  if (loginFirst(`${city}'s cafes open`, () => goExplore(city, kind, cafeId))) return;
  store.set("lastCity", city);
  location.hash =
    "#/explore?city=" +
    encodeURIComponent(city) +
    "&kind=" +
    encodeURIComponent(kind || "all") +
    (cafeId ? "&cafe=" + encodeURIComponent(cafeId) : "");
}
