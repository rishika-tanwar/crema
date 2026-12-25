/* ==========================================================================
   Crema · map.js
   Maps: Google embed, Google with a key, Leaflet fallback
   ========================================================================== */

/* ---------------- Map ----------------
   Three ways to show the map:
   1. "Google Maps" tab, no key needed: an embedded Google map searching the city's cafes.
   2. "Google Maps" tab with your own key (Map settings): Google map with Crema's rating pins.
   3. "Crema pins" tab: free map (Leaflet) with Crema's rating pins. */
var mapMode = "google";
var lmap = null,
  lLayer = null,
  lMarkers = {},
  meMarker = null;
var gmap = null,
  gMarkers = {},
  gInfo = null,
  gState = "none"; // none | loading | ready | failed
var lastList = [];

function googleKey() {
  return store.get("googleKey", "") || GOOGLE_MAPS_KEY;
}
function embedUrl(q, zoom) {
  return "https://maps.google.com/maps?q=" + encodeURIComponent(q) + "&z=" + (zoom || 13) + "&output=embed";
}
function setFrame(frame, url) {
  if (frame.getAttribute("src") !== url) frame.setAttribute("src", url);
}

function initMap() {
  drawMarkers(lastList);
}

function showLayer(which) {
  $("#gEmbed").hidden = which !== "embed";
  $("#mapGoogle").hidden = which !== "gjs";
  $("#mapLeaflet").hidden = which !== "leaflet";
  $$(".map-bar [data-mode]").forEach(function (b) {
    b.classList.toggle("active", b.dataset.mode === mapMode);
  });
}

function mapsSearchLink(q) {
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
}
function renderFindsStrip() {
  var el = $("#findsStrip");
  if (!el) return;
  el.innerHTML =
    '<button type="button" data-find="" class="' +
    (state.activeId ? "" : "active") +
    '">All cafes</button>' +
    lastList
      .map(function (c) {
        return (
          '<button type="button" data-find="' +
          c.id +
          '" class="' +
          (c.id === state.activeId ? "active" : "") +
          '">' +
          esc(c.name) +
          "<i>★" +
          ratingLabel(c) +
          "</i></button>"
        );
      })
      .join("");
  var a = el.querySelector(".active");
  if (a && a.dataset.find) a.scrollIntoView({ block: "nearest", inline: "center" });
}
function drawMarkers(list) {
  lastList = list || [];
  if (currentPage() !== "explore") return;
  mapMode = "google";
  var active = state.activeId && cafeById(state.activeId);
  if (active && active.city !== state.city) active = null;
  var q = active
    ? active.name + ", " + active.address + ", " + active.city
    : (state.kind !== "all" ? KINDS[state.kind] + " cafes" : "cafes") +
      " in " +
      state.city +
      ", " +
      stateOf(state.city);
  $("#findsWhere").textContent = active
    ? active.name + ", " + active.area
    : (state.kind !== "all" ? KINDS[state.kind] + " cafes" : "Cafes") + " in " + state.city;
  $("#findsOpen").href = mapsSearchLink(q);
  renderFindsStrip();
  if (googleKey() && gState !== "failed") {
    showLayer("gjs");
    return drawGoogle(lastList);
  }
  showLayer("embed");
  setFrame($("#gEmbed"), embedUrl(q, active ? 16 : 13));
}
function focusMarker(id) {
  var c = cafeById(id);
  if (!c) return;
  if (googleKey() && gState === "ready") {
    var g = gMarkers[id];
    if (g) {
      gmap.panTo(g.getPosition());
      if (gmap.getZoom() < 15) gmap.setZoom(15);
      openGoogleInfo(c, g);
    }
    renderFindsStrip();
    return;
  }
  drawMarkers(lastList);
}
var CREMA_MAP_STYLE = [
  { elementType: "geometry", stylers: [{ color: "#f3eadb" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#6b4f3a" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#fbf7f0" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#c9d6cf" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#fffaf2" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#ead2a8" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#dde3c8" }] },
  { featureType: "poi.business", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "simplified" }] }
];

/* ----- Leaflet (free pin map) ----- */
/* Free map styles that need no key. If one doesn't load on your network, Crema moves to the next. */
var TILE_SOURCES = [
  {
    name: "Crema (CARTO Voyager)",
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    opt: {
      subdomains: "abcd",
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
    }
  },
  {
    name: "CARTO Light",
    url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
    opt: { subdomains: "abcd", attribution: "&copy; OpenStreetMap &copy; CARTO" }
  },
  {
    name: "OpenStreetMap France",
    url: "https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png",
    opt: { subdomains: "abc", attribution: "&copy; OpenStreetMap contributors, tiles OSM France" }
  },
  {
    name: "Esri",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    opt: { attribution: "Tiles &copy; Esri" }
  }
];
var tileLayer = null,
  tileIndex = 0;
function useTiles(i) {
  if (i >= TILE_SOURCES.length) {
    toast("The free map can't load on this network. Try the Google Maps tab.");
    return;
  }
  if (tileLayer) lmap.removeLayer(tileLayer);
  tileIndex = i;
  var src = TILE_SOURCES[i],
    errors = 0,
    loaded = 0;
  tileLayer = L.tileLayer(src.url, Object.assign({ maxZoom: 19 }, src.opt)).addTo(lmap);
  tileLayer.on("tileload", function () {
    loaded++;
  });
  tileLayer.on("tileerror", function () {
    if (++errors >= 4 && loaded === 0 && tileIndex === i) useTiles(i + 1);
  });
}

function ensureLeaflet() {
  if (lmap) return true;
  if (typeof L === "undefined") {
    $("#mapLeaflet").innerHTML = '<div class="map-msg">The pin map couldn\'t load.</div>';
    return false;
  }
  lmap = L.map($("#mapLeaflet"), { scrollWheelZoom: true }).setView([22.5, 79], 5);
  useTiles(0);
  lLayer = L.layerGroup().addTo(lmap);
  return true;
}
function pinHtml(c) {
  return (
    '<span class="pin' +
    (isFav(c.id) ? " fav" : "") +
    (c.id === state.activeId ? " hl" : "") +
    '" data-pin="' +
    c.id +
    '">★ ' +
    ratingLabel(c) +
    "</span>"
  );
}
function popupName(c) {
  var b = document.createElement("b");
  b.className = "map-popup-name";
  b.textContent = c.name;
  return b;
}
function popupEl(c) {
  var d = document.createElement("div");
  d.className = "map-popup";
  d.innerHTML =
    "<p>★ " +
    ratingLabel(c) +
    (c.price ? " · " + priceText(c.price) : "") +
    " · " +
    esc(c.area) +
    '</p><button type="button">View cafe</button>';
  d.querySelector("button").onclick = function () {
    openCafe(c.id);
  };
  return d;
}
function drawLeaflet(list) {
  if (!ensureLeaflet()) return;
  setTimeout(function () {
    lmap.invalidateSize();
    lLayer.clearLayers();
    lMarkers = {};
    list.forEach(function (c) {
      var m = L.marker([c.lat, c.lng], {
        icon: L.divIcon({ html: pinHtml(c), className: "leaflet-div-icon-reset", iconSize: [0, 0] }),
        title: c.name,
        riseOnHover: true
      });
      m.bindPopup(function () {
        var d = popupEl(c);
        d.prepend(popupName(c));
        return d;
      });
      m.addTo(lLayer);
      lMarkers[c.id] = m;
    });
    if (list.length > 1)
      lmap.fitBounds(
        list.map(function (c) {
          return [c.lat, c.lng];
        }),
        { padding: [60, 50], maxZoom: 15 }
      );
    else if (list.length === 1) lmap.setView([list[0].lat, list[0].lng], 15);
    else if (state.city && cityInfo(state.city)) lmap.setView(cityInfo(state.city).center, 12);
  }, 30);
}

/* ----- Google Maps JavaScript API (only with a key) ----- */
function googleFailed() {
  if (gState === "failed") return;
  gState = "failed";
  toast("Google didn't accept your key. Showing the regular Google map instead. Check Map settings.");
  drawMarkers(lastList);
}
// The name sits in Google's own header row, beside the close button, so that row isn't left empty.
function openGoogleInfo(c, marker) {
  gInfo.setHeaderContent(popupName(c));
  gInfo.setContent(popupEl(c));
  gInfo.open(gmap, marker);
}
function drawGoogleMarkers(list) {
  Object.keys(gMarkers).forEach(function (k) {
    gMarkers[k].setMap(null);
  });
  gMarkers = {};
  var b = new google.maps.LatLngBounds();
  list.forEach(function (c) {
    var m = new google.maps.Marker({
      map: gmap,
      position: { lat: c.lat, lng: c.lng },
      title: c.name,
      label: { text: ratingLabel(c), color: "#fff", fontSize: "11px", fontWeight: "700" },
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 15,
        fillColor: isFav(c.id) ? "#9a4850" : c.id === state.activeId ? "#2b1d16" : "#6b4637",
        fillOpacity: 1,
        strokeColor: "#fff",
        strokeWeight: 2
      }
    });
    m.addListener("click", function () {
      openGoogleInfo(c, m);
    });
    gMarkers[c.id] = m;
    b.extend(m.getPosition());
  });
  if (list.length > 1) gmap.fitBounds(b, 50);
  else if (list.length === 1) {
    gmap.setCenter({ lat: list[0].lat, lng: list[0].lng });
    gmap.setZoom(15);
  }
}

function highlightPin(id) {
  $$("[data-pin]").forEach(function (p) {
    p.classList.toggle("hl", p.dataset.pin === id);
  });
}

/* ----- Map settings (Google key) ----- */
function openKeySettings() {
  $("#keyInput").value = store.get("googleKey", "");
  $("#keyMsg").className = "key-msg";
  $("#keyMsg").textContent = googleKey()
    ? "A key is saved. The Google Maps tab shows Crema's pins."
    : "No key saved. The Google Maps tab shows Google's own cafe search for the city.";
  setErr("keyInput", "");
  $("#keyModal").showModal();
}
function saveKey(e) {
  e.preventDefault();
  var k = $("#keyInput").value.trim();
  if (!k) {
    setErr("keyInput", "Paste your key first, or click Remove key");
    return;
  }
  if (!/^AIza[0-9A-Za-z_-]{35}$/.test(k)) {
    setErr(
      "keyInput",
      "A Google key starts with “AIza” and is 39 characters long. Check you copied all of it."
    );
    return;
  }
  store.set("googleKey", k);
  store.set("mapMode", "google");
  $("#keyMsg").className = "key-msg ok";
  $("#keyMsg").textContent = "Saved! Reloading the map…";
  setTimeout(function () {
    location.reload();
  }, 900);
}
function removeKey() {
  store.set("googleKey", "");
  $("#keyMsg").className = "key-msg ok";
  $("#keyMsg").textContent = "Key removed. Reloading…";
  setTimeout(function () {
    location.reload();
  }, 700);
}
