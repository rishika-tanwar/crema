/* ==========================================================================
   Crema · locate.js
   "Cafes near you": once someone is in (signed up or signed in), Crema asks
   one time, politely, whether it may use their location. If they allow it,
   the nearest Crema city becomes their city everywhere (home search, Explore).
   The position is only compared with the city list on the device; it is never
   sent or stored anywhere, only the city name is remembered.
   ========================================================================== */
var nearMe = (function () {
  var ASKED = "locAsked",
    NEAR = "nearCity";
  var busy = false;

  function nearest(lat, lng) {
    var me = { lat: lat, lng: lng },
      best = null;
    CITY_LIST.forEach(function (c) {
      var d = km(me, { lat: c.center[0], lng: c.center[1] });
      if (!best || d < best.d) best = { city: c.city, state: c.state, d: d };
    });
    return best;
  }
  function city() {
    var n = store.get(NEAR, null);
    return n && cityInfo(n.city) ? n.city : null;
  }

  // Make the found city the visitor's city everywhere.
  function use(n, quiet) {
    var before = city();
    store.set(NEAR, { city: n.city, at: Date.now() });
    store.set("lastCity", n.city);
    var s = $("#stateSelect"),
      cs = $("#citySelect");
    if (s && cs && typeof fillCities === "function") {
      s.value = n.state;
      fillCities();
      cs.value = n.city;
    }
    if (currentPage() === "explore") {
      if (state.city !== n.city) goExplore(n.city, state.kind);
      else renderExplore();
    } else if (currentPage() === "home") refreshCurrentPage();
    if (!quiet || before !== n.city)
      toast(
        n.d < 80
          ? "You're in " + n.city + ". Showing cafes near you."
          : "The nearest Crema city is " + n.city + " (" + Math.round(n.d) + " km away)."
      );
  }
  function locate(quiet) {
    if (busy || !navigator.geolocation) return;
    busy = true;
    navigator.geolocation.getCurrentPosition(
      function (p) {
        busy = false;
        if (typeof state !== "undefined") state.userLoc = { lat: p.coords.latitude, lng: p.coords.longitude };
        var n = nearest(p.coords.latitude, p.coords.longitude);
        if (n) use(n, quiet);
      },
      function () {
        busy = false;
        if (!quiet) toast("No problem. You can pick your city any time.");
      },
      { timeout: 12000, maximumAge: 15 * 60 * 1000, enableHighAccuracy: false }
    );
  }

  // Our own small card first, so the browser's permission box never appears out of nowhere.
  function ask() {
    if ($("#nearAsk")) return;
    var el = document.createElement("div");
    el.id = "nearAsk";
    el.className = "near-ask";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", "Use your location");
    el.innerHTML =
      '<div class="near-ask-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg></div>' +
      '<div class="near-ask-txt"><b>Find cafes near you?</b><span>Allow your location and Crema opens your city first. It stays on your device.</span></div>' +
      '<div class="near-ask-btns"><button type="button" class="btn btn-ghost" data-a="no">Not now</button><button type="button" class="btn btn-primary" data-a="yes">Use my location</button></div>';
    document.body.appendChild(el);
    requestAnimationFrame(function () {
      el.classList.add("in");
    });
    el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-a]");
      if (!b) return;
      store.set(ASKED, Date.now());
      el.classList.remove("in");
      setTimeout(function () {
        el.remove();
      }, 350);
      if (b.dataset.a === "yes") locate(false);
    });
  }

  function signedIn() {
    return typeof currentUser === "function" && !!currentUser();
  }
  function gateOpen() {
    var g = $("#gate");
    return g && !g.hidden;
  }

  function check() {
    if (!signedIn() || gateOpen() || !navigator.geolocation) return;
    if (!store.get(ASKED, null)) {
      setTimeout(function () {
        if (!gateOpen()) ask();
      }, 1200);
      return;
    }
    // Already allowed before: quietly keep the city current (say, after a trip), once per visit.
    if (check.done) return;
    check.done = true;
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then(function (r) {
          if (r.state === "granted") locate(true);
        })
        .catch(function () {});
    }
  }

  function start() {
    var g = $("#gate");
    if (g)
      new MutationObserver(function () {
        if (g.hidden) check();
      }).observe(g, { attributes: true, attributeFilter: ["hidden"] });
    setTimeout(check, 2600); // after the splash
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
  return { city: city, ask: ask, locate: locate };
})();
