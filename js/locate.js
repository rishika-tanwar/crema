/* ==========================================================================
   Crema · locate.js
   "Cafes near you". On each visit Crema first looks at where you are:
   - location already allowed: your city is found quietly
   - not asked yet: a small card asks, before the browser's own question
   - "Not now": Crema doesn't ask again for a week, and you pick a city yourself
   Any city you choose by hand stays for that visit. The position is only
   compared with the city list on the device; it is never sent or stored
   anywhere, only the city name is remembered.
   ========================================================================== */
var nearMe = (function () {
  var NO = "locNo",
    NEAR = "nearCity",
    WEEK = 7 * 24 * 60 * 60 * 1000,
    FAR = 80; // km: further than this and we say how far the city is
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
  // How we know the city on the home page: "near" you, "picked" by hand, or "unknown"
  function status() {
    var n = store.get(NEAR, null),
      c = store.get("lastCity", null);
    if (n && n.city === c && cityInfo(c))
      return { how: "near", far: n.d >= FAR ? Math.round(n.d) : 0, rough: !!n.rough, looking: busy };
    return { how: c && cityInfo(c) ? "picked" : "unknown", looking: busy };
  }

  // Make the found city the visitor's city everywhere.
  function use(n, quiet) {
    var before = lastCity();
    store.set(NEAR, { city: n.city, d: n.d, rough: n.rough, at: Date.now() });
    setHomeCity(n.city);
    // On Explore, a city or cafe opened from a link stays put unless they pressed the button
    if (currentPage() === "explore" && !quiet && !readExploreParams().cafe && state.city !== n.city)
      goExplore(n.city, state.kind);
    if (!quiet || before !== n.city)
      toast(
        n.d < FAR
          ? "You're in " + n.city + ". Showing cafes near you."
          : "The closest Crema city is " + n.city + ", about " + Math.round(n.d) + " km away."
      );
  }
  function locate(quiet) {
    if (busy || !navigator.geolocation) return;
    busy = true;
    cremaUI.redraw();
    navigator.geolocation.getCurrentPosition(
      function (p) {
        busy = false;
        state.userLoc = { lat: p.coords.latitude, lng: p.coords.longitude };
        var n = nearest(p.coords.latitude, p.coords.longitude);
        n.rough = p.coords.accuracy > 25000;
        use(n, quiet);
      },
      function (e) {
        busy = false;
        cremaUI.redraw();
        if (quiet) return;
        if (currentPage() === "home" && $("#cities")) focusFinder();
        toast(
          e.code === 1
            ? "Location is switched off for Crema here. Pick your city instead."
            : "Couldn't find you just now. Pick your city instead."
        );
      },
      { timeout: 12000, maximumAge: 5 * 60 * 1000, enableHighAccuracy: true }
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
      '<div class="na-map" aria-hidden="true"><svg viewBox="0 0 150 130" preserveAspectRatio="xMidYMid slice"><path class="na-park" d="M-20-40h72v80h-72z"/><path class="na-road" d="M-40 52h230M60-60v300M112-60c0 100-20 108-20 300M-40 100h230M-40 150h230"/><circle class="na-ring" cx="76" cy="76" r="12"/><g class="na-pin"><path d="M76 78s19-17 19-32a19 19 0 0 0-38 0c0 15 19 32 19 32Z"/><circle cx="76" cy="46" r="7"/></g></svg></div>' +
      '<div class="near-ask-txt"><b>Find cafes near you?</b><span>Allow your location and Crema opens your city first. It stays on your device.</span>' +
      '<div class="near-ask-btns"><button type="button" class="btn btn-primary" data-a="yes">Use my location</button><button type="button" class="btn btn-ghost" data-a="no">Not now</button></div></div>';
    document.body.appendChild(el);
    requestAnimationFrame(function () {
      el.classList.add("in");
    });
    el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-a]");
      if (!b) return;
      el.classList.remove("in");
      setTimeout(function () {
        el.remove();
      }, 350);
      if (b.dataset.a === "yes") return locate();
      store.set(NO, Date.now());
      toast("No problem. Pick your city any time.");
    });
  }

  function gateOpen() {
    var g = $("#gate");
    return g && !g.hidden;
  }

  // Once per visit, unless the login page is in the way
  function check() {
    if (check.done || gateOpen() || !navigator.geolocation) return;
    check.done = true;
    permission().then(function (answer) {
      if (answer === "granted") return locate(true);
      // Said no to the browser before: still ask, kindly, once a week
      if (Date.now() - store.get(NO, 0) < WEEK) return;
      setTimeout(function () {
        if (!gateOpen()) ask();
      }, 1200);
    });
  }
  function permission() {
    if (!navigator.permissions || !navigator.permissions.query) return Promise.resolve("prompt");
    return navigator.permissions.query({ name: "geolocation" }).then(
      function (r) {
        return r.state;
      },
      function () {
        return "prompt";
      }
    );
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
  return { status: status, locate: locate };
})();
