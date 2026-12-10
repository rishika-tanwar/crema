/* ==========================================================================
   Crema · explore.js
   Explore page: filters and cafe cards
   ========================================================================== */

/* ---------------- Explore ---------------- */
function readExploreParams(){
  var q = (location.hash.split("?")[1] || "").split("&").reduce(function(o, kv){ var p = kv.split("="); if (p[0]) o[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ""); return o; }, {});
  var city = q.city && stateOf(q.city) ? q.city : (store.get("lastCity", null) || "Jaipur");
  if (!stateOf(city)) city = "Jaipur";
  return { city: city, kind: KINDS[q.kind] ? q.kind : "all" };
}
function filtered(){
  if (!state.city) return [];
  var q = state.q.toLowerCase();
  var list = CAFES.filter(function(c){
    if (c.city !== state.city) return false;
    if (state.kind !== "all" && c.kinds.indexOf(state.kind) < 0) return false;
    if (state.best && c.rating < 4.5) return false;
    if (state.open && openStatus(c) !== true) return false;
    if (q) {
      var com = community(c.id);
      var hay = (c.name + " " + c.area + " " + c.address + " " + c.dishes.join(" ") + " " + (com.top || "")).toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  });
  var sorters = {
    best: function(a, b){ return b.rating - a.rating || a.name.localeCompare(b.name); },
    loved: function(a, b){ var x = community(a.id), y = community(b.id); return y.count - x.count || (y.avg || 0) - (x.avg || 0) || b.rating - a.rating; },
    price: function(a, b){ return a.price - b.price || b.rating - a.rating; },
    name: function(a, b){ return a.name.localeCompare(b.name); },
    near: function(a, b){ return state.userLoc ? km(state.userLoc, a) - km(state.userLoc, b) : 0; }
  };
  return list.sort(sorters[state.sort] || sorters.best);
}
function cardHtml(c, showCity){
  var com = community(c.id), fav = isFav(c.id);
  var dist = state.userLoc && state.sort === "near" ? " · " + km(state.userLoc, c).toFixed(1) + " km" : "";
  return '<article class="cafe-card' + (c.id === state.activeId ? " hl" : "") + '" data-id="' + c.id + '" tabindex="0">' +
    '<div class="photo" style="background:' + grad(c.name) + '">' + esc(initials(c.name)) +
      photoHtml(c, 520, 325, true) +
      (c.rating >= 4.6 ? '<span class="badge">Top pick</span>' : "") +
      '<button class="wish' + (isWish(c.id) ? " on" : "") + '" data-wish="' + c.id + '" aria-label="Want to try" title="Want to try">' + ICON.bookmark + "</button>" +
      '<button class="heart' + (fav ? " on" : "") + '" data-heart="' + c.id + '" aria-label="' + (fav ? "Remove from" : "Save to") + ' favourites">' + ICON.heart + "</button></div>" +
    '<div class="cafe-info"><div class="cafe-name">' + esc(c.name) + "</div>" +
      '<div class="cafe-meta"><span class="stars-pill">' + ICON.star + c.rating.toFixed(1) + "</span>" + '<span class="g-pill" data-grating="' + c.id + '" hidden title="Google rating"></span>' + priceText(c.price) + '<span class="pp">' + PRICE_PP[c.price] + "</span>" +
        (com.count ? "<span>· " + com.count + (com.count === 1 ? " person rated" : " people rated") + "</span>" : "") + "</div>" +
      '<div class="cafe-area">' + esc((showCity ? c.city + " · " : "") + c.area) + dist + " " + openBadge(c) + "</div>" +
      '<span class="dish-tag">❤ ' + (com.top ? "People love: " + esc(com.top) : "Try: " + esc(c.dishes[0])) + "</span>" +
    "</div></article>";
}
function renderExplore(){
  var p = readExploreParams();
  state.city = p.city; state.kind = p.kind;
  var st = stateOf(state.city);
  $("#exploreEyebrow").textContent = st;
  $("#exploreTitle").textContent = "Cafes in " + state.city;
  $("#cityPick").innerHTML = allStates().map(function(st){
    return '<optgroup label="' + esc(st) + '">' + citiesIn(st).map(function(c){ return "<option>" + esc(c) + "</option>"; }).join("") + "</optgroup>";
  }).join("");
  $("#cityPick").value = state.city;
  renderKindPicker();
  renderResults();
  initMap();
}
// The most-picked kinds sit as chips; every kind is in the "Your mood?" dropdown.
var TOP_KINDS = ["all", "rooftop", "cozy", "romantic", "work"];
var TAB_NAME = {};
function renderKindPicker(){
  var KIND_ICON = { all: "cup", rooftop: "sunset", cozy: "heart", romantic: "candle", work: "laptop" };
  $("#kindTabs").innerHTML = TOP_KINDS.map(function(k){ return '<button type="button" role="tab" aria-selected="' + (k === state.kind) + '" class="' + (k === state.kind ? "active" : "") + '" data-kind="' + k + '">' + LI(KIND_ICON[k]) + esc(TAB_NAME[k] || KINDS[k]) + "</button>"; }).join("");
  var sel = $("#moodSelect");
  sel.innerHTML = '<option value="">Your mood?</option>' + Object.keys(KINDS).filter(function(k){ return k !== "all"; }).map(function(k){
    var m = MOODS.filter(function(x){ return x.kind === k; })[0];
    return '<option value="' + k + '">' + esc(m ? m.title : KINDS[k]) + "</option>";
  }).join("");
  sel.value = state.kind !== "all" ? state.kind : "";
  sel.parentNode.classList.toggle("on", state.kind !== "all" && TOP_KINDS.indexOf(state.kind) < 0);
}
function renderResults(){
  var list = filtered(), total = CAFES.filter(function(c){ return c.city === state.city; }).length;
  $("#exploreSub").textContent = list.length + " of " + total + " cafes" + (state.kind !== "all" ? " · " + (TAB_NAME[state.kind] || KINDS[state.kind]) : "") + (state.best ? " · best only" : "") + (state.open ? " · open now" : "");
  $("#results").innerHTML = list.length ? list.map(function(c){ return cardHtml(c).replace('class="cafe-card', 'class="cafe-card reveal'); }).join("")
    : '<div class="empty">' + ICON.cup + '<h3>No cafes match</h3><p>Try another kind of cafe or turn off "Best only".</p></div>';
  drawMarkers(list);
  observeReveals();
  realPhotos.hydrate($("#results"));
}
