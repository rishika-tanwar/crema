/* ==========================================================================
   Crema · home.js
   Home page: city tiles, search panel
   ========================================================================== */

/* The tile colours, dealt out in turn so no two neighbours match (see .city-tile in home.css) */
const TILE_TONES = ["crema", "bean", "sand", "leaf", "mocha", "crema", "sand", "bean", "leaf"];

const plural = (n, word) => `${n.toLocaleString("en-IN")} ${word}${n === 1 ? "" : "s"}`;
const cafesIn = city => CAFES.filter(c => c.city === city);

/* ---------------- Home ---------------- */
function buildHome() {
  $("#stateSelect").insertAdjacentHTML(
    "beforeend",
    allStates().map(s => `<option>${esc(s)}</option>`).join("")
  );
  $("#kindSelect").innerHTML = Object.keys(KINDS)
    .map(k => `<option value="${k}">${k === "all" ? "Any kind of cafe" : esc(KINDS[k])}</option>`)
    .join("");

  buildCityTiles();
  renderHeroCount();

  $("#stateSelect").addEventListener("change", () => {
    fillCities();
    setErr("stateSelect", "");
    setErr("citySelect", "");
  });
  $("#citySelect").addEventListener("change", () => setErr("citySelect", ""));
  $("#searchForm").addEventListener("submit", e => {
    e.preventDefault();
    submitSearch();
  });
  $("#cityCards").addEventListener("click", e => {
    const tile = e.target.closest("[data-city]");
    if (tile) goExplore(tile.dataset.city, "all");
    else if (e.target.closest("#cityMore")) focusFinder();
  });
}

// Cities with a skyline drawing get a tile. The last tile leads to all the others.
function buildCityTiles() {
  const drawn = CITY_LIST.filter(c => SKYLINES[c.city]);
  const tiles = drawn.map(
    (c, i) => `
      <button type="button" class="city-tile tone-${TILE_TONES[i % TILE_TONES.length]}" data-city="${esc(c.city)}">
        <svg class="skyline" viewBox="0 0 300 130" aria-hidden="true">${SKYLINES[c.city]}</svg>
        <span class="ct-text"><b>${esc(c.city)}</b><span>${plural(cafesIn(c.city).length, "cafe")}</span></span>
      </button>`
  );
  tiles.push(`
      <button type="button" class="city-more" id="cityMore">
        <b>Somewhere else?</b>
        <span>We cover ${CITY_LIST.length - drawn.length} more cities, from Agra to Imphal. Search for yours.</span>
      </button>`);
  $("#cityCards").innerHTML = tiles.join("");
}

function renderHeroCount() {
  $("#heroCount").textContent =
    `${plural(CAFES.length, "cafe")} in ${CITY_LIST.length} cities. Nothing under 4 stars.`;
}
function fillCities() {
  var s = $("#stateSelect").value,
    sel = $("#citySelect");
  if (!s) {
    sel.innerHTML = '<option value="">Pick a state first</option>';
    sel.disabled = true;
    return;
  }
  var list = citiesIn(s);
  sel.innerHTML =
    '<option value="">Choose a city</option>' +
    list
      .map(function (c) {
        return "<option>" + esc(c) + "</option>";
      })
      .join("");
  sel.disabled = false;
  if (list.length === 1) sel.value = list[0]; // only one city in this state, so pick it
}
function submitSearch() {
  var s = $("#stateSelect").value,
    c = $("#citySelect").value,
    ok = true;
  if (!s || !citiesIn(s).length) {
    setErr("stateSelect", "Choose a state first");
    ok = false;
  } else setErr("stateSelect", "");
  if (!c) {
    setErr("citySelect", s ? "Now choose a city" : "Pick the state first, then the city");
    ok = false;
  } else if (citiesIn(s).indexOf(c) < 0) {
    setErr("citySelect", c + " isn't in " + s);
    ok = false;
  } else setErr("citySelect", "");
  if (!ok) {
    var bad = $("#searchForm .field.invalid select");
    if (bad) bad.focus();
    return;
  }
  goExplore(c, $("#kindSelect").value);
}
// Opens Explore on a city. Pass a cafe id to land with that cafe already open.
function goExplore(city, kind, cafeId) {
  store.set("lastCity", city);
  location.hash =
    "#/explore?city=" +
    encodeURIComponent(city) +
    "&kind=" +
    encodeURIComponent(kind || "all") +
    (cafeId ? "&cafe=" + encodeURIComponent(cafeId) : "");
}
