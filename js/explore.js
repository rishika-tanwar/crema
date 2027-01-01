/* ==========================================================================
   Crema · explore.js
   Explore page: filters and cafe cards
   ========================================================================== */

/* ---------------- Explore ---------------- */
function readExploreParams() {
  // A cafe's own link: #/cafe/<city>/<name>/<id>
  var link = location.hash.match(/^#\/cafe\/([^/?]+)\/[^/?]+\/([^/?]+)/);
  if (link) {
    var id = decodeURIComponent(link[2]),
      known = cafeById(id),
      place = CITY_LIST.filter(function (c) {
        return slug(c.city) === link[1];
      })[0];
    return { city: known ? known.city : place ? place.city : lastCity(), kind: "all", cafe: id };
  }
  var q = (location.hash.split("?")[1] || "").split("&").reduce(function (o, kv) {
    var p = kv.split("=");
    if (p[0]) o[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || "");
    return o;
  }, {});
  var city = q.city && stateOf(q.city) ? q.city : lastCity();
  if (!stateOf(city)) city = "Jaipur";
  return { city: city, kind: KINDS[q.kind] ? q.kind : "all", cafe: q.cafe || "" };
}
function filtered() {
  if (!state.city) return [];
  var q = state.q.toLowerCase();
  var list = CAFES.filter(function (c) {
    if (c.city !== state.city) return false;
    if (state.kind !== "all" && c.kinds.indexOf(state.kind) < 0) return false;
    if (state.best && ratingOf(c) < 4.5) return false;
    if (state.open && openStatus(c) !== true) return false;
    if (q) {
      var com = community(c.id);
      var hay = (
        c.name +
        " " +
        c.area +
        " " +
        c.address +
        " " +
        c.dishes.join(" ") +
        " " +
        (com.top || "")
      ).toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  });
  var sorters = {
    best: function (a, b) {
      return rankOf(b) - rankOf(a) || a.name.localeCompare(b.name);
    },
    loved: function (a, b) {
      var x = community(a.id),
        y = community(b.id);
      return y.count - x.count || (y.avg || 0) - (x.avg || 0) || ratingOf(b) - ratingOf(a);
    },
    price: function (a, b) {
      return (a.price || 9) - (b.price || 9) || ratingOf(b) - ratingOf(a);
    },
    name: function (a, b) {
      return a.name.localeCompare(b.name);
    },
    near: function (a, b) {
      return state.userLoc ? km(state.userLoc, a) - km(state.userLoc, b) : 0;
    }
  };
  return list.sort(sorters[state.sort] || sorters.best);
}
function cardHtml(c, showCity) {
  var com = community(c.id),
    fav = isFav(c.id);
  var dist = state.userLoc && state.sort === "near" ? ", " + km(state.userLoc, c).toFixed(1) + " km away" : "";
  return (
    '<article class="tile cafe-card' +
    (c.id === state.activeId ? " hl" : "") +
    '" data-id="' +
    c.id +
    '" tabindex="0">' +
    '<div class="photo" style="background:' +
    grad(c.name) +
    '">' +
    esc(initials(c.name)) +
    photoHtml(c, 520, 325, true) +
    (isTopPick(c) ? '<span class="badge">Top pick</span>' : "") +
    '<button class="wish' +
    (isWish(c.id) ? " on" : "") +
    '" data-wish="' +
    c.id +
    '" aria-label="Want to try" title="Want to try">' +
    ICON.bookmark +
    "</button>" +
    '<button class="heart' +
    (fav ? " on" : "") +
    '" data-heart="' +
    c.id +
    '" aria-label="' +
    (fav ? "Remove from" : "Save to") +
    ' favourites">' +
    ICON.heart +
    "</button></div>" +
    '<div class="cafe-info">' +
    (ratingOf(c) ? '<span class="cc-stamp" aria-label="Rated ' + ratingLabel(c) + '">' + COFFEE_RING + ratingLabel(c) + "<small>of 5</small></span>" : "") +
    '<div class="cafe-name">' +
    esc(c.name) +
    "</div>" +
    '<div class="cafe-area">' +
    esc(c.area + (showCity ? ", " + c.city : "")) +
    dist +
    "</div>" +
    '<div class="cafe-meta">' +
    (ratingOf(c)
      ? ""
      : '<span class="stars-pill new-find">New find</span>') +
    '<span class="g-pill" data-grating="' +
    c.id +
    '" hidden title="Google rating"></span>' +
    priceText(c.price) +
    '<span class="pp">' +
    PRICE_PP[c.price] +
    "</span>" +
    (com.count
      ? "<span>" + com.count + (com.count === 1 ? " person rated" : " people rated") + "</span>"
      : "") +
    openBadge(c) +
    "</div>" +
    (com.top || c.dishes[0]
      ? '<span class="dish-tag">' +
        "<small>" + (com.top ? "People love" : "Try") + "</small> <b>" + esc(com.top || c.dishes[0]) + "</b>" +
        "</span>"
      : '<span class="dish-tag via-google">' +
        (c.ratingCount ? c.ratingCount.toLocaleString("en-IN") + " Google reviews" : "Found on Google Maps") +
        "</span>") +
    "</div></article>"
  );
}
function renderExplore() {
  var p = readExploreParams();
  state.city = p.city;
  state.kind = p.kind;
  $("#exploreTitle").textContent = "Cafes in " + state.city;
  coffee.cityBand();
  // Just the cities, A to Z (no state headings).
  $("#cityPick").innerHTML = CITY_LIST.map(function (c) {
    return c.city;
  })
    .sort(function (a, b) {
      return a.localeCompare(b);
    })
    .map(function (c) {
      return "<option>" + esc(c) + "</option>";
    })
    .join("");
  $("#cityPick").value = state.city;
  renderKindPicker();
  renderResults();
  initMap();
}
// The most-picked kinds sit as chips; every kind is in the "Your mood?" dropdown.
var TOP_KINDS = ["all", "rooftop", "cozy", "romantic", "work"];
var TAB_NAME = {};
function renderKindPicker() {
  var KIND_ICON = { all: "cup", rooftop: "sunset", cozy: "heart", romantic: "candle", work: "laptop" };
  $("#kindTabs").innerHTML = TOP_KINDS.map(function (k) {
    return (
      '<button type="button" role="tab" aria-selected="' +
      (k === state.kind) +
      '" class="' +
      (k === state.kind ? "active" : "") +
      '" data-kind="' +
      k +
      '">' +
      LI(KIND_ICON[k]) +
      esc(TAB_NAME[k] || KINDS[k]) +
      "</button>"
    );
  }).join("");
  var sel = $("#moodSelect");
  // One entry per mood name: "romantic" is also called "Cozy date" on the home page, so the
  // list keeps only the kind whose own name matches (cozy) and Romantic stays a tab above.
  var moods = Object.keys(KINDS)
    .filter(function (k) {
      return k !== "all";
    })
    .map(function (k) {
      var m = MOODS.filter(function (x) {
        return x.kind === k;
      })[0];
      return { kind: k, title: m ? m.title : KINDS[k] };
    });
  moods = moods.filter(function (x) {
    return !moods.some(function (y) {
      return y !== x && y.title === x.title && KINDS[y.kind] === y.title && KINDS[x.kind] !== x.title;
    });
  });
  sel.innerHTML =
    '<option value="">Your mood?</option>' +
    moods
      .map(function (x) {
        return '<option value="' + x.kind + '">' + esc(x.title) + "</option>";
      })
      .join("");
  sel.value = state.kind !== "all" ? state.kind : "";
  if (sel.selectedIndex < 0) sel.value = ""; // a tab-only mood (e.g. Romantic) isn't in this menu
  sel.parentNode.classList.toggle("on", state.kind !== "all" && TOP_KINDS.indexOf(state.kind) < 0);
}
// One line for each mood, shown under "Cafes in <city>" when that mood is chosen.
var MOOD_LINES = {
  rooftop:   "Open sky, city lights, golden hour",
  cozy:      "Warm lamps and unhurried evenings",
  romantic:  "Soft light and quiet corners for two",
  work:      "Calm tables for a long sit",
  aesthetic: "Beautiful rooms, made for your camera roll",
  heritage:  "Old walls, long stories, timeless cups",
  dessert:   "Cakes, bakes and something sweet to share",
  coffee:    "Single origins, pour-overs and serious roasters",
  budget:    "Big flavour, small bill"
};
// The name people picked a mood by: the tab name, or the "Your mood" menu name.
function moodName(k) {
  var m = MOODS.filter(function (x) {
    return x.kind === k;
  })[0];
  return TOP_KINDS.indexOf(k) > -1 ? TAB_NAME[k] || KINDS[k] : m ? m.title : KINDS[k];
}
function renderMoodNote() {
  var el = $("#moodNote");
  if (!el) return;
  var k = state.kind,
    line = MOOD_LINES[k];
  if (!line) {
    el.hidden = true;
    el.innerHTML = "";
    return;
  }
  var html = "<span>" + esc(line) + "</span>";
  if (el.innerHTML !== html) {
    el.innerHTML = html;
    el.classList.remove("in");
    void el.offsetWidth;
    el.classList.add("in");
  }
  el.hidden = false;
}
// "Clear filters" shows only when something is hiding cafes
function clearFilters() {
  state.best = state.open = false;
  state.q = "";
  $("#bestOnly").checked = $("#openNow").checked = false;
  $("#filterInput").value = "";
  if (state.kind !== "all") goExplore(state.city, "all");
  else renderResults();
}
function noCafes(title, text, button) {
  return '<div class="empty">' + emptyTray.html() + "<h3>" + esc(title) + "</h3><p>" + esc(text) + "</p>" + button + "</div>";
}
function renderResults() {
  renderMoodNote();
  $("#clearFilters").hidden = !(state.best || state.open || state.q || state.kind !== "all");
  var list = filtered(),
    here = CAFES.filter(function (c) {
      return c.city === state.city;
    }),
    total = here.length;
  // Fade the mood tabs that have no cafes in this city yet.
  Array.prototype.forEach.call(document.querySelectorAll("#kindTabs button"), function (b) {
    var k = b.dataset.kind,
      none =
        k !== "all" &&
        total > 0 &&
        !here.some(function (c) {
          return c.kinds.indexOf(k) > -1;
        });
    b.classList.toggle("none", none);
    b.title = none
      ? "No " + (TAB_NAME[k] || KINDS[k]).toLowerCase() + " cafes in " + state.city + " yet"
      : "";
  });
  $("#exploreSub").textContent =
    (list.length === total ? plural(total, "cafe") : list.length + " of " + plural(total, "cafe")) +
    (state.kind !== "all" ? " for “" + moodName(state.kind).toLowerCase() + "”" : "") +
    (state.best ? ", best only" : "") +
    (state.open ? ", open now" : "") +
    (live.busyCity() === state.city ? ". Checking Google for more…" : "");
  $("#results").innerHTML = list.length
    ? list
        .map(function (c) {
          return cardHtml(c).replace("cafe-card", "cafe-card reveal");
        })
        .join("")
    : total === 0
      ? // A city whose cafes haven't been gathered yet (the daily Google sync fills it in).
        noCafes(
          "We're gathering the best cafes in " + state.city,
          "They'll appear here soon, all rated 4★ and above. Meanwhile, see what's nearby on the map.",
          '<a class="btn btn-ghost" target="_blank" rel="noopener" href="' +
            mapsSearchLink("cafes in " + state.city + ", " + stateOf(state.city)) +
            '">Open cafes in Google Maps</a>'
        )
      : state.kind !== "all" && !state.best && !state.open && !(state.q || "").trim()
        ? noCafes(
            "No " + moodName(state.kind).toLowerCase() + " cafes in " + state.city + " yet",
            "We haven't found one we'd recommend here. Try another kind of cafe, or see them all.",
            '<button type="button" class="btn btn-ghost" data-clear>See all ' + plural(total, "cafe") + "</button>"
          )
        : noCafes(
            "No cafes match",
            state.q ? "Nothing here matches “" + state.q + "” with these filters." : "Nothing in " + state.city + " fits all of these filters at once.",
            '<button type="button" class="btn btn-ghost" data-clear>Clear filters</button>'
          );
  if (!list.length) emptyTray.wake($("#results"));
  drawMarkers(list);
  observeReveals();
  realPhotos.hydrate($("#results"));
}
