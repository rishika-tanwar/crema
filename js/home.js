/* ==========================================================================
   Crema · home.js
   Home page: city tiles, search panel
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
const cafesIn = city => CAFES.filter(c => c.city === city);

/* ---------- A cafe as a tile, used by "open now" and the mood trays ---------- */
function cafeTile(cafe) {
  const dish = (cafe.dishes || [])[0];
  const hours = hoursLine(cafe);
  return `
    <button type="button" class="tile cafe-tile" data-cafe="${cafe.id}">
      <span class="photo" style="background:${grad(cafe.name)}">${photoHtml(cafe, 480, 360, true)}</span>
      <span class="cafe-tile-text">
        <b>${esc(cafe.name)}</b>
        <span>${ICON.star}${ratingLabel(cafe)} · ${esc(cafe.area)}</span>
        ${dish ? `<span>Try the ${esc(dish)}</span>` : ""}
        ${hours ? `<em class="${openStatus(cafe) ? "" : "later"}">${hours}</em>` : ""}
      </span>
    </button>`;
}

/* ---------------- Home ---------------- */
function buildHome() {
  fillCities();
  $("#kindSelect").innerHTML = Object.keys(KINDS)
    .map(k => `<option value="${k}">${k === "all" ? "What's the plan?" : esc(KINDS[k])}</option>`)
    .join("");

  buildCityTiles();
  renderHeroCount();

  $("#citySelect").addEventListener("change", () => setErr("citySelect", ""));
  $("#searchForm").addEventListener("submit", e => {
    e.preventDefault();
    submitSearch();
  });
  $("#starters").addEventListener("click", openStarter);
  $("#heroCta").addEventListener("click", e => {
    e.preventDefault();
    $("#cities").scrollIntoView({ behavior: "smooth" });
  });
  // "How it works": the first step is on this page, the other two are pages of their own
  $(".cup-steps").addEventListener("click", e => {
    if (!e.target.closest('[href="#moods"]')) return;
    e.preventDefault();
    $("#moods").scrollIntoView({ behavior: "smooth" });
  });
  $("#cityCards").addEventListener("click", e => {
    const tile = e.target.closest("[data-city]");
    if (tile) goExplore(tile.dataset.city, "all");
    else if (e.target.closest("#cityMore")) focusFinder();
  });
}

// Cities with a skyline drawing get a tile. Point at one and a small plate slides
// up with a cafe to start with. The last tile leads to all the other cities.
function buildCityTiles() {
  const drawn = CITY_LIST.filter(c => SKYLINES[c.city]);
  const tiles = drawn.map(({ city }) => {
    const first = cafesIn(city).sort((a, b) => rankOf(b) - rankOf(a))[0];
    return `
      <button type="button" class="tile city-tile city-${city.toLowerCase()}" data-city="${esc(city)}">
        <svg class="skyline" viewBox="0 0 300 130" aria-hidden="true">${SKYLINES[city]}</svg>
        <span class="ct-text">
          <small>${CITY_NICK[city] || ""}</small>
          <b>${esc(city)}</b>
          <span class="ct-count">${cityCount(city)}</span>
        </span>
        ${first ? `<span class="ct-first" aria-hidden="true"><span class="ct-cup">${ICON.cup}</span><span><small>Start with</small><b>${esc(first.name)}</b></span><svg class="ct-go" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>` : ""}
      </button>`;
  });
  tiles.push(`
      <button type="button" class="tile city-more" id="cityMore">
        <b>Somewhere else?</b>
        <span>${CITY_LIST.length - drawn.length} more cities, from Agra to Imphal. Search for yours.</span>
        ${TABLES.coffee}
      </button>`);
  $("#cityCards").innerHTML = tiles.join("");
}

const cityCount = city => `${plural(cafesIn(city).length, "cafe")} rated 4★+`;

function renderHeroCount() {
  $("#heroCount").textContent = `${plural(CAFES.length, "cafe")} in ${CITY_LIST.length} cities. Only 4★+ cafes.`;
}
// Every city in one list, with its state beside it, so typing "Rajasthan" finds Jaipur too
function fillCities() {
  const sel = $("#citySelect");
  const chosen = sel.value;
  sel.innerHTML =
    '<option value="">Choose a city</option>' +
    CITY_LIST.slice()
      .sort((a, b) => a.city.localeCompare(b.city))
      .map(c => `<option value="${esc(c.city)}">${esc(c.city === c.state ? c.city : `${c.city}, ${c.state}`)}</option>`)
      .join("");
  sel.value = chosen || (nearMe.status().how === "unknown" ? "" : lastCity());
}
function submitSearch() {
  const city = $("#citySelect").value;
  if (!city) {
    setErr("citySelect", "Please choose a city");
    $("#citySelect").focus();
    return;
  }
  setErr("citySelect", "");
  goExplore(city, $("#kindSelect").value);
}

/* ---------- Quick starts under the search box ----------
   Near you, the cafe you looked at last, and moods that suit the hour in your city.
   A new visitor sees three cities instead. */
const STARTER_MOODS = {
  romantic: ["candle", "Romantic cafes"],
  cozy: ["heart", "Cozy dates"],
  work: ["laptop", "Places to work"],
  rooftop: ["sunset", "Rooftops"],
  dessert: ["cake", "Something sweet"],
  heritage: ["columns", "Old-world cafes"],
  coffee: ["bean", "Really good coffee"],
  aesthetic: ["leaf", "Pretty cafes"],
  budget: ["coin", "Easy on the wallet"]
};
function renderStarters() {
  const here = nearMe.status();
  const starts = [];
  const add = (icon, text, data) => starts.push(`<button type="button" ${data}>${LI(icon)}<span>${esc(text)}</span></button>`);

  if (navigator.geolocation) add("pin", here.looking ? "Finding you…" : "Near me", `data-near${here.looking ? " disabled" : ""}`);
  const last = store.get("recent", []).map(cafeById).filter(Boolean)[0];
  if (last) add("cup", `Back to ${last.name}`, `data-cafe="${esc(last.id)}"`);
  if (here.how === "unknown") {
    ["Jaipur", "Delhi", "Mumbai"].forEach(city => add("map", city, `data-city="${city}" data-kind="all"`));
  } else {
    const city = lastCity();
    openNow
      .moodsNow()
      .filter(kind => cafesIn(city).some(c => c.kinds.includes(kind)))
      .forEach(kind => {
        const [icon, name] = STARTER_MOODS[kind];
        add(icon, `${name} in ${city}`, `data-city="${esc(city)}" data-kind="${kind}"`);
      });
  }
  $("#starters").innerHTML = starts.join("");
}
function openStarter(e) {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.cafe) openCafe(b.dataset.cafe);
  else if (b.dataset.city) goExplore(b.dataset.city, b.dataset.kind);
  else nearMe.locate(false, city => goExplore(city, "all"));
}

// The city the home page is about: "open right now" and the mood trays
function setHomeCity(city) {
  store.set("lastCity", city);
  closeMoods();
  renderMoodCounts();
  openNow.render();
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
