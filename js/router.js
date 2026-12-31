/* ==========================================================================
   Crema · router.js
   Page routing and event wiring
   ========================================================================== */

/* ---------------- Router ---------------- */
function currentPage() {
  var p = (location.hash.slice(1) || "/").split("?")[0];
  if (p.indexOf("/cafe/") === 0) return "explore";
  if (p.indexOf("/pass/") === 0) return "pass";
  return (
    { "/": "home", "/explore": "explore", "/favourites": "favourites", "/pass": "pass" }[p] ||
    (p === "/inbox" && typeof inbox !== "undefined" && inbox.isAdmin() ? "inbox" : "home")
  );
}
function refreshCurrentPage() {
  var p = currentPage();
  if (p === "explore") renderResults();
  if (p === "favourites") renderFavourites();
  // Fresh cafe data can land while someone is filling in the gift: leave their words alone
  if (p === "pass" && !document.activeElement.closest("#gpForm")) coffeePass.render();
  renderProfile();
}
// "Come for the coffee, stay for the feeling." drifts by when you go from Home to Explore
var lastPage = null;
function showVeil(id) {
  var v = $(id);
  if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  clearTimeout(showVeil.t1);
  clearTimeout(showVeil.t2);
  v.classList.remove("out");
  v.hidden = false;
  // The quote is on glass, and the glass breaks. Without 3D it fades.
  showVeil.t1 = setTimeout(function () {
    if (!glass.smash(v)) v.classList.add("out");
  }, 1200);
  showVeil.t2 = setTimeout(function () {
    v.hidden = true;
    v.classList.remove("out");
  }, 1850);
}
function route() {
  var page = currentPage();
  // Not logged in yet: the home page stays behind the login page, and the address
  // keeps what they asked for, so logging in carries on from there.
  var locked = page !== "home" && !currentUser();
  if (locked) {
    page = "home";
    gateNext = null;
    openGate("signup");
  } else if (!currentUser() && location.hash === "#/for-cafes") openGate("signup", "cafe"); // a link for cafe owners
  else if (!currentUser() && !gateNext && !$("#gate").hidden) closeGate(); // the Back button
  // The Explore quote is a welcome: each person sees it once, on their first trip to Explore.
  if (lastPage === "home" && page === "explore") {
    var who = currentUser(),
      vk = "veilSeen:" + (who ? who.email : "guest");
    if (!store.get(vk, false) && !store.get("veilSeen", false)) {
      store.set(vk, true);
      store.set("veilSeen", true);
      showVeil("#veil");
    }
  }
  // Brew Pass says hello each time you open it.
  if (page === "pass" && lastPage && lastPage !== "pass") showVeil("#passVeil");
  if (page === "favourites" && lastPage !== "favourites" && typeof suggest !== "undefined") suggest.welcome();
  lastPage = page;
  $$("main > .page").forEach(function (s) {
    var on = s.id === "page-" + page;
    s.hidden = !on;
    if (on) {
      s.classList.remove("enter");
      void s.offsetWidth;
      s.classList.add("enter");
    }
  });
  $$("[data-route]").forEach(function (a) {
    a.classList.toggle("active", a.dataset.route === page);
    if (a.dataset.route === page) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  $(".topbar").classList.remove("open");
  $("#profileMenu").hidden = true;
  closeDrawer(true);
  if (page === "home") openNow.render();
  if (page === "explore") renderExplore();
  if (page === "favourites") renderFavourites();
  if (page === "inbox" && typeof inbox !== "undefined") inbox.render();
  observeReveals();
  if (page === "pass") coffeePass.render();
  window.scrollTo(0, 0);
  // Back from Crema for Cafes, where the cafe tapped Confirm
  var done = page === "pass" && /^#\/pass\/confirmed\/(\d{6})$/.exec(location.hash);
  if (done) {
    history.replaceState(null, "", "#/pass");
    counter.confirmed(done[1]);
  }
  if (page === "explore") openLinkedCafe();
  document.title =
    page === "explore"
      ? "Cafes in " + state.city + " · Crema"
      : page === "favourites"
        ? "My cafe journal · Crema"
        : page === "pass"
          ? "Brew Pass (demo) · Crema"
          : page === "inbox"
            ? "Inbox · Crema"
            : "Crema · a cafe guide";
}

// A link can name a cafe: open it as soon as we have it. Google cafes load a moment
// after the page, so refreshLiveViews() tries again when they arrive.
var cafeOnItsWay = null;
function openLinkedCafe() {
  var id = currentPage() === "explore" && readExploreParams().cafe;
  if (!id || !currentUser()) return;
  if (cafeById(id)) {
    cafeOnItsWay = null;
    openCafe(id);
    return;
  }
  if (cafeOnItsWay === id) return;
  cafeOnItsWay = id;
  setTimeout(function () {
    if (cafeOnItsWay !== id) return;
    cafeOnItsWay = null;
    toast("That cafe isn't on Crema any more. Here are others in " + state.city + ".");
  }, 9000);
}

/* ---------------- Events ---------------- */
function bind() {
  // Coffee runs down the screen on the way from one page to another
  window.addEventListener("hashchange", function () {
    var to = currentPage(),
      quote = to === "pass" || (to === "explore" && !store.get("veilSeen", false)); // these open with a quote instead
    if (!currentUser() || to === lastPage || quote || !lastPage) route();
    else rich.through(route);
  });
  $("#menuBtn").onclick = function () {
    $(".topbar").classList.toggle("open");
  };
  $("#profileBtn").onclick = function (e) {
    e.stopPropagation();
    toggleProfileMenu();
  };
  $("#tabMe").onclick = function (e) {
    e.stopPropagation();
    toggleProfileMenu();
  };
  document.addEventListener("click", function (e) {
    if (!e.target.closest("#profileMenu")) $("#profileMenu").hidden = true;
  });
  $("#authForm").addEventListener("submit", submitAuth);
  $("#authClose").onclick = function () {
    authAfter = null;
    $("#authModal").close();
  };
  $$(".tabs2 button").forEach(function (b) {
    b.onclick = function () {
      setAuthMode(b.dataset.mode);
    };
  });
  ["authName", "authEmail", "authPassword"].forEach(function (id) {
    $("#" + id).addEventListener("input", function () {
      setErr(id, "");
    });
  });

  $("#cityPick").onchange = function (e) {
    goExplore(e.target.value, state.kind);
  };
  $("#surpriseBtn").onclick = function () {
    var list = filtered();
    if (!list.length) {
      toast("No cafes match these filters yet");
      return;
    }
    var c = list[Math.floor(Math.random() * list.length)];
    openCafe(c.id);
    focusMarker(c.id);
    toast("How about " + c.name + "?");
  };
  $("#kindTabs").onclick = function (e) {
    var b = e.target.closest("[data-kind]");
    if (b) goExplore(state.city, b.dataset.kind);
  };
  $("#moodSelect").onchange = function (e) {
    goExplore(state.city, e.target.value || "all");
  };
  $("#bestOnly").onchange = function (e) {
    state.best = e.target.checked;
    renderResults();
  };
  $("#openNow").onchange = function (e) {
    state.open = e.target.checked;
    renderResults();
  };
  $("#filtersBtn").onclick = function () {
    var on = $(".toolbar").classList.toggle("show-filters");
    this.setAttribute("aria-expanded", on);
  };
  $("#soundBtn").onclick = toggleSound;
  bindSound();
  $("#finalPick").onclick = glass.shopWindow(); // breaks the window, and there's a cafe behind it
  $(".skip-link").onclick = function (e) {
    e.preventDefault(); // "#main" would look like a page address to the router
    $("#main").focus();
  };
  $("#finalCta").onclick = function () {
    goExplore(lastCity(), "all");
  };
  $$(".site-footer [data-foot]").forEach(function (a) {
    a.onclick = function () {
      var id = a.dataset.foot === "moods" ? "#moods" : "#cities";
      setTimeout(function () {
        var el = $(id);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 150);
    };
  });
  $("#themeBtn").onclick = toggleTheme;
  $("#passport").addEventListener("click", function (e) {
    var b = e.target.closest("[data-open]");
    if (b) {
      openCafe(b.dataset.open);
      return;
    }
    var g = e.target.closest("[data-go]");
    if (g) badgeGo(g.dataset.go);
  });
  $("#shareClose").onclick = function () {
    $("#shareModal").close();
  };
  $("#shareTpls").onclick = function (e) {
    var b = e.target.closest("[data-tpl]");
    if (!b) return;
    shareTpl = b.dataset.tpl;
    store.set("shareTpl", shareTpl);
    renderShareTabs();
    drawShare();
  };
  $("#shareNative").onclick = shareNative;
  $("#sharePhotoInput").onchange = function (e) {
    sharePickPhoto(e.target.files && e.target.files[0]);
    e.target.value = "";
  };
  $("#sharePhotoRemove").onclick = shareRemovePhoto;
  var t;
  $("#filterInput").oninput = function (e) {
    clearTimeout(t);
    t = setTimeout(function () {
      state.q = e.target.value.trim();
      renderResults();
    }, 120);
  };
  $("#sortSelect").onchange = function (e) {
    var v = e.target.value;
    if (v === "near" && !state.userLoc) {
      if (!navigator.geolocation) {
        toast("Your browser can't share location");
        e.target.value = state.sort;
        return;
      }
      toast("Finding your location…");
      navigator.geolocation.getCurrentPosition(
        function (p) {
          state.userLoc = { lat: p.coords.latitude, lng: p.coords.longitude };
          state.sort = "near";
          renderResults();
        },
        function () {
          toast("Allow location access in your browser to sort by distance");
          e.target.value = state.sort;
        },
        { timeout: 10000 }
      );
      return;
    }
    state.sort = v;
    renderResults();
  };

  function onCards(e) {
    var h = e.target.closest("[data-heart]");
    if (h) {
      e.stopPropagation();
      toggleFav(h.dataset.heart, refreshCurrentPage);
      return;
    }
    var w = e.target.closest("[data-wish]");
    if (w) {
      e.stopPropagation();
      toggleWish(w.dataset.wish, refreshCurrentPage);
      return;
    }
    var card = e.target.closest(".cafe-card");
    if (card) {
      openCafe(card.dataset.id);
      focusMarker(card.dataset.id);
    }
  }
  function onKey(e) {
    var card = e.target.closest(".cafe-card");
    if (card && (e.key === "Enter" || e.key === " ") && !e.target.closest("button")) {
      e.preventDefault();
      openCafe(card.dataset.id);
    }
  }
  ["#results", "#favGrid"].forEach(function (id) {
    $(id).addEventListener("click", onCards);
    $(id).addEventListener("keydown", onKey);
  });
  $("#results").addEventListener("mouseover", function (e) {
    var c = e.target.closest(".cafe-card");
    highlightPin(c ? c.dataset.id : null);
  });
  $("#results").addEventListener("mouseleave", function () {
    highlightPin(null);
  });

  $("#scrim").onclick = closeDrawer;
  bindJournal();
  $("#journalSwitch").onclick = function (e) {
    var b = e.target.closest("[data-js]");
    if (b) {
      journalTab = b.dataset.js;
      renderFavourites();
    }
  };
  $("#lightbox").onclick = function (e) {
    if (e.target.id !== "lightboxImg") closeLightbox();
  };
  $("#findsStrip").onclick = function (e) {
    var b = e.target.closest("[data-find]");
    if (!b) return;
    state.activeId = b.dataset.find || null;
    $$(".cafe-card").forEach(function (el) {
      el.classList.toggle("hl", el.dataset.id === state.activeId);
    });
    if (state.activeId) {
      focusMarker(state.activeId);
      var card = $('.cafe-card[data-id="' + state.activeId + '"]');
      if (card) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else {
      drawMarkers(lastList);
      mapPins.all();
    }
  };
  mapPins.bind();
  // The key box is only for a copy of Crema that has no Google key yet
  $("#mapSettingsBtn").hidden = !!GOOGLE_MAPS_KEY;
  $("#mapSettingsBtn").onclick = openKeySettings;
  $("#keyForm").addEventListener("submit", saveKey);
  $("#keyRemove").onclick = removeKey;
  $("#keyClose").onclick = function () {
    $("#keyModal").close();
  };
  $("#keyInput").oninput = function () {
    setErr("keyInput", "");
  };
  document.addEventListener("keydown", function (e) {
    // With a dialog open, Escape belongs to the dialog
    if (e.key === "Escape" && !$("dialog[open]")) {
      closeDrawer();
      if (!$("#lightbox").hidden) closeLightbox();
      $("#profileMenu").hidden = true;
    }
  });
}
