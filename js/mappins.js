/* ==========================================================================
   Crema · mappins.js
   Crema's own pins on the Google map.
   - Cafes that would sit on top of each other are poured into one cup with a
     number. Tapping the cup zooms in and they come apart.
   - Cafe names show wherever there is room for them.
   - The chosen cafe gets a small plate under the map.
   ========================================================================== */
var mapPins = (function () {
  var layer = null, // the Google overlay that holds the pins
    box = null, // its element
    shownIds = "", // which cafes the map was last fitted to
    hoverId = null,
    APART = 17; // from this zoom on, cafes are never grouped

  function wide() {
    return matchMedia("(min-width:1101px)").matches;
  }
  function small() {
    return $("#mapGoogle").clientWidth < 500;
  }
  function pos(c) {
    return new google.maps.LatLng(c.lat, c.lng);
  }
  function activeCafe() {
    return lastList.find((c) => c.id === state.activeId) || null;
  }

  /* ----- Which pins to draw ----- */
  // Goes through the cafes best first. One that lands on an earlier pin joins it.
  function group(points, zoom) {
    var groups = [];
    points.forEach(function (p) {
      var g =
        zoom < APART && p.c.id !== state.activeId
          ? groups.find((o) => !o.alone && Math.abs(o.x - p.x) < 46 && Math.abs(o.y - p.y) < 40)
          : null;
      if (g) g.cafes.push(p.c);
      else groups.push({ x: p.x, y: p.y, cafes: [p.c], alone: p.c.id === state.activeId });
    });
    return groups;
  }
  // Names go under single pins, but only where they cover nothing else.
  function placeNames(groups) {
    var taken = groups.map((g) => ({ l: g.x - 24, r: g.x + 24, t: g.y - 36, b: g.y + 4, g: g }));
    groups
      .slice()
      .sort((a, b) => b.alone - a.alone)
      .forEach(function (g) {
        if (g.cafes.length > 1) return;
        var half = Math.min(g.cafes[0].name.length * 6.8, 132) / 2 + 4,
          r = { l: g.x - half, r: g.x + half, t: g.y + 3, b: g.y + 21, g: g };
        g.named = g.alone || taken.every((o) => o.g === g || o.r < r.l || o.l > r.r || o.b < r.t || o.t > r.b);
        if (g.named) taken.push(r);
      });
  }
  function pinHtmlFor(g) {
    var at = 'style="left:' + Math.round(g.x) + "px;top:" + Math.round(g.y) + 'px"',
      c = g.cafes[0],
      n = g.cafes.length;
    if (n > 1)
      return (
        '<button type="button" class="mp-cup' +
        (n > 9 ? " big" : "") +
        '" ' +
        at +
        ' data-ids="' +
        esc(g.cafes.map((x) => x.id).join(" ")) +
        '" aria-label="' +
        n +
        ' cafes close together. Zoom in."><i>' +
        n +
        "</i></button>"
      );
    return (
      '<button type="button" class="mp-pin' +
      (isFav(c.id) ? " fav" : "") +
      (g.alone ? " on" : "") +
      (g.named ? " named" : "") +
      '" ' +
      at +
      ' data-ids="' +
      esc(c.id) +
      '" aria-label="' +
      esc(c.name + ", rated " + ratingLabel(c) + (isFav(c.id) ? ", one of your favourites" : "")) +
      '"><i>' +
      (ratingOf(c) ? "★ " : "") +
      ratingLabel(c) +
      "</i><b>" +
      esc(c.name) +
      "</b></button>"
    );
  }
  function paint() {
    var pr = layer && layer.getProjection();
    if (!box || !pr) return;
    var points = lastList
      .map(function (c) {
        var p = pr.fromLatLngToDivPixel(pos(c));
        return { x: p.x, y: p.y, c: c };
      })
      .sort((a, b) => (b.c.id === state.activeId) - (a.c.id === state.activeId) || (ratingOf(b.c) || 0) - (ratingOf(a.c) || 0));
    var groups = group(points, gmap.getZoom());
    placeNames(groups);
    var html = groups.map(pinHtmlFor).join("");
    if (state.userLoc) {
      var me = pr.fromLatLngToDivPixel(new google.maps.LatLng(state.userLoc.lat, state.userLoc.lng));
      html +=
        '<span class="mp-me" role="img" aria-label="You are here" style="left:' + me.x + "px;top:" + me.y + 'px"></span>';
    }
    // Google calls this on every small move. Leave the pins alone when nothing changed.
    if (box.dataset.was === html) return;
    var held = document.activeElement && box.contains(document.activeElement) && document.activeElement.dataset.ids;
    box.dataset.was = html;
    box.innerHTML = html;
    if (held) {
      var again = $$("[data-ids]", box).find((b) => b.dataset.ids === held);
      if (again) again.focus({ preventScroll: true });
    }
    hover(hoverId);
  }

  /* ----- Moving the map ----- */
  // A cafe or two far outside town shouldn't shrink the city to a dot, so the first
  // view fits where most cafes are. The rest are a small zoom out away.
  function fit(cafes) {
    if (!cafes.length) {
      var info = state.city && cityInfo(state.city);
      if (info) {
        gmap.setCenter({ lat: info.center[0], lng: info.center[1] });
        gmap.setZoom(12);
      }
      return;
    }
    if (cafes.length === 1) {
      gmap.setCenter(pos(cafes[0]));
      gmap.setZoom(15);
      return;
    }
    var mid = (k) => cafes.map((c) => c[k]).sort((a, b) => a - b)[cafes.length >> 1],
      centre = { lat: mid("lat"), lng: mid("lng") },
      keep = cafes
        .slice()
        .sort((a, b) => km(a, centre) - km(b, centre))
        .slice(0, cafes.length > 7 ? Math.ceil(cafes.length * (small() ? 0.7 : 0.85)) : cafes.length);
    bounds(keep);
  }
  function bounds(points) {
    var b = new google.maps.LatLngBounds();
    points.forEach((p) => b.extend({ lat: p.lat, lng: p.lng }));
    gmap.fitBounds(b, small() ? { top: 44, bottom: 24, left: 24, right: 24 } : { top: 60, bottom: 36, left: 60, right: 60 });
  }
  // Two steps in is enough to pull a cup apart without losing any of its cafes off the edge
  function openCup(ids) {
    var b = new google.maps.LatLngBounds();
    lastList.filter((c) => ids.includes(c.id)).forEach((c) => b.extend(pos(c)));
    gmap.setCenter(b.getCenter());
    gmap.setZoom(Math.min(gmap.getZoom() + 2, APART));
  }

  /* ----- Choosing a cafe ----- */
  function choose(id) {
    state.activeId = id || null;
    $$(".cafe-card").forEach((el) => el.classList.toggle("hl", el.dataset.id === state.activeId));
    if (id && wide() && !$(".map-wrap").classList.contains("full")) {
      var card = $('.cafe-card[data-id="' + id + '"]');
      if (card) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    refresh();
  }
  // Pins, plate and strip all follow the chosen cafe
  function refresh() {
    mapTitle();
    renderFindsStrip();
    plate();
    paint();
  }
  function focus(c) {
    refresh();
    gmap.panTo(pos(c));
    if (gmap.getZoom() < 15) gmap.setZoom(15);
  }
  function hover(id) {
    hoverId = id;
    if (!box) return;
    $$("[data-ids]", box).forEach((b) => b.classList.toggle("hot", !!id && b.dataset.ids.split(" ").includes(id)));
  }

  function plate() {
    var el = $("#mapPlate"),
      c = activeCafe();
    el.hidden = !c;
    $("#findsStrip").hidden = !!c;
    if (!c) return;
    var open = openStatus(c);
    el.innerHTML =
      '<div class="mp-info"><b>' +
      esc(c.name) +
      "</b><span>" +
      [
        ratingOf(c) ? "★ " + ratingLabel(c) : "New find",
        c.price ? priceText(c.price) : "",
        esc(c.area),
        open === null ? "" : open ? '<em class="yes">Open now</em>' : "<em>Closed now</em>"
      ]
        .filter(Boolean)
        .join(" · ") +
      '</span></div><a class="btn btn-ghost" target="_blank" rel="noopener" href="' +
      esc(directionsLink(c)) +
      '">Directions</a><button type="button" class="btn btn-primary" data-view="' +
      esc(c.id) +
      '">View cafe</button><button type="button" class="mp-close" aria-label="Close this cafe"><svg class="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
  }

  /* ----- The buttons on the map ----- */
  function nearMe() {
    if (!navigator.geolocation) return toast("Your browser can't share your location.");
    toast("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      function (p) {
        state.userLoc = { lat: p.coords.latitude, lng: p.coords.longitude };
        paint();
        var near = lastList.slice().sort((a, b) => km(a, state.userLoc) - km(b, state.userLoc));
        if (!near.length) return;
        var d = km(near[0], state.userLoc);
        if (d > 60) return toast("You're about " + Math.round(d) + " km from these cafes. Pick your own city to see what's close.");
        bounds([state.userLoc].concat(near.slice(0, 3)));
        toast(near[0].name + " is the closest, " + (d < 1 ? "under a kilometre" : d.toFixed(1) + " km") + " away.");
      },
      function (e) {
        toast(e.code === 1 ? "Location is switched off for Crema." : "Couldn't find you just now.");
      },
      { timeout: 12000, maximumAge: 5 * 60 * 1000, enableHighAccuracy: true }
    );
  }
  function full(on) {
    var w = $(".map-wrap"),
      b = $('#mapTools [data-map="full"]');
    if (w.classList.contains("full") === on) return;
    w.classList.toggle("full", on);
    document.documentElement.classList.toggle("map-full", on);
    b.setAttribute("aria-label", on ? "Make the map smaller" : "Make the map bigger");
    b.title = b.getAttribute("aria-label");
    b.setAttribute("aria-pressed", on);
    // With the whole screen to itself, the map can take every scroll and swipe
    if (gmap) gmap.setOptions({ gestureHandling: on ? "greedy" : "cooperative" });
  }

  function bind() {
    $("#mapTools").onclick = function (e) {
      var b = e.target.closest("[data-map]");
      if (!b) return;
      var a = b.dataset.map;
      if (a === "full") {
        if (history.state && history.state.crMap) return history.back();
        return full(!$(".map-wrap").classList.contains("full"));
      }
      if (!gmap) return;
      if (a === "near") nearMe();
      else if (a === "in") gmap.setZoom(gmap.getZoom() + 1);
      else gmap.setZoom(gmap.getZoom() - 1);
    };
    $("#mapPlate").onclick = function (e) {
      var v = e.target.closest("[data-view]");
      if (v) {
        full(false);
        openCafe(v.dataset.view);
      } else if (e.target.closest(".mp-close")) choose(null);
    };
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !$("dialog[open]")) full(false);
    });
    window.addEventListener("hashchange", () => full(false));
    // Phones open the map from a button. It gets a step in the browser's history, so Back
    // closes the map, and Back from a cafe opened on the map returns to the map.
    $("#mapOpen").onclick = function () {
      history.pushState({ crMap: 1 }, "", location.href);
      full(true);
    };
    window.addEventListener("popstate", () => full(!!(history.state && history.state.crMap)));
  }

  function makeLayer() {
    layer = new google.maps.OverlayView();
    layer.onAdd = function () {
      box = document.createElement("div");
      box.className = "mp-layer";
      google.maps.OverlayView.preventMapHitsFrom(box);
      box.addEventListener("click", function (e) {
        var b = e.target.closest("[data-ids]");
        if (!b) return;
        var ids = b.dataset.ids.split(" ");
        if (ids.length > 1) {
          choose(null);
          openCup(ids);
        } else {
          choose(ids[0]);
          gmap.panTo(pos(activeCafe()));
        }
      });
      layer.getPanes().overlayMouseTarget.appendChild(box);
    };
    layer.draw = paint;
    layer.onRemove = function () {
      box.remove();
      box = null;
    };
    layer.setMap(gmap);
  }

  return {
    bind: bind,
    hover: hover,
    focus: focus,
    refresh: refresh,
    plate: plate,
    all: function () {
      choose(null);
      if (gmap) fit(lastList);
    },
    // Called with every new list of cafes. The map only moves when the cafes really changed.
    show: function (cafes) {
      if (!layer) makeLayer();
      var ids = state.city + ":" + cafes.map((c) => c.id).sort().join(),
        c = activeCafe();
      if (ids !== shownIds) {
        shownIds = ids;
        if (c) {
          gmap.setCenter(pos(c));
          gmap.setZoom(15);
        } else fit(cafes);
      }
      plate();
      paint();
    },
    theme: function () {
      if (!gmap) return;
      gmap.setOptions({ styles: cremaMapStyle() });
      // Google only reads its paper colour once, so it's changed by hand
      $$("#mapGoogle, #mapGoogle > div").forEach((el) => (el.style.backgroundColor = mapPaper()));
    }
  };
})();

/* ----- The map's own colours: cream by day, dark roast by candlelight ----- */
function isCandlelit() {
  return document.documentElement.getAttribute("data-theme") === "dark";
}
function mapPaper() {
  return isCandlelit() ? "#2b1f18" : "#f1e6d5";
}
function cremaMapStyle() {
  var c = isCandlelit()
    ? { land: "#2b1f18", text: "#cbb79f", halo: "#2b1f18", water: "#2c3d3b", road: "#44342a", main: "#5e4836", park: "#354030", edge: "#6b5544" }
    : { land: "#f1e6d5", text: "#6b5546", halo: "#f9f1e5", water: "#c8cfba", road: "#fffaf3", main: "#e2cda8", park: "#d9dcc0", edge: "#c9b498" };
  var fill = (featureType, elementType, color) => ({ featureType, elementType, stylers: [{ color }] }),
    off = (featureType, elementType) => ({ featureType, elementType, stylers: [{ visibility: "off" }] });
  return [
    { elementType: "geometry", stylers: [{ color: c.land }] },
    { elementType: "labels.text.fill", stylers: [{ color: c.text }] },
    { elementType: "labels.text.stroke", stylers: [{ color: c.halo }] },
    fill("administrative", "geometry.stroke", c.edge),
    fill("water", "geometry", c.water),
    fill("road", "geometry", c.road),
    fill("road.highway", "geometry", c.main),
    off("road", "labels.icon"),
    off("poi", "all"),
    { featureType: "poi.park", elementType: "geometry", stylers: [{ visibility: "on" }, { color: c.park }] },
    off("transit", "all")
  ];
}
