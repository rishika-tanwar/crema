/* ==========================================================================
   Crema · offers.js  ·  Offers from cafes (DEMO)
   A tag on a tile in Explore, and a coupon on the cafe's page.
   The cafes are made up and codes stay in this browser. A real offer goes here
   only once a cafe has agreed to it. Sponsored ones are labelled, and never touch a
   cafe's rating or its place in the list.
   ========================================================================== */
(function(){
  var LIST = [
    { id: "o1", at: "s1", art: "coffee", cafe: "Sample Street Coffee", tag: "10% off", what: "10% off your bill", fine: "On your whole bill", when: "Monday to Thursday", about: "A small bar for slow pour-overs, with four stools by the window.", paid: true },
    { id: "o2", at: "s5", art: "dessert", cafe: "Test Kitchen Coffee", tag: "Free cookie", what: "A free cookie with any coffee", fine: "With any coffee", when: "Every day, 3 to 6 pm", about: "Bakes in the morning, sells out by evening.", paid: false },
    { id: "o3", at: "s4", art: "rooftop", cafe: "Cafe Demo", tag: "2 for 1", what: "Two iced lattes for the price of one", fine: "On iced lattes", when: "Weekends until noon", about: "A rooftop with string lights and a long iced coffee list.", paid: true }
  ];
  window.cafeOffers = LIST; // the ad at the top of Home and Explore (ui/src/home.jsx)
  function find(id){ return LIST.filter(function(o){ return o.id === id; })[0]; }
  function key(){ var u = currentUser(); return "cafeOffers:" + (u ? u.email : "guest"); }
  function load(){ return store.get(key(), {}) || {}; }

  function strip(){
    var box = $("#offerStrip"); if (!box) return;
    box.innerHTML = '<div class="of-head"><h2 id="offerTitle">A little something off</h2><p>Demo with made-up cafes. No cafe has agreed to an offer yet. <button type="button" class="linklike" data-how>How do offers work?</button></p></div><div class="of-row">' +
      LIST.map(function(o){
        return '<button type="button" class="tile of-tile mood-' + o.art + '" data-offer="' + o.id + '"><span class="of-art">' + TABLES[o.art] + '<span class="of-tag">' + esc(o.tag) + '</span></span><span class="of-text"><b>' + esc(o.cafe) + "</b><span>" + esc(o.what) + "</span><small>" + "Sample offer" + (o.paid ? ", sponsored" : "") + "</small></span></button>";
      }).join("") + "</div>";
  }
  function coupon(o){
    var c = load()[o.id];
    return '<div class="of-coupon mood-' + o.art + '"><div class="of-coupon-main"><b>' + esc(o.tag) + "</b><p>" + esc(o.fine) + "</p><small>" + esc(o.when) + '</small></div><div class="of-coupon-end">' +
      (c && c.used ? "<p>Used. Enjoy it.</p>" : '<button type="button" class="btn btn-primary" data-of="show">Show my code</button>') + "</div></div>" +
      (c && c.used ? '<button type="button" class="linklike" data-of="again">Try the demo again</button>' : "");
  }
  function open(id){
    var o = find(id); if (!o) return;
    state.activeId = null;
    var html = '<div class="d-hero of-hero mood-' + o.art + '">' + TABLES[o.art] + '<div class="of-close"><button type="button" class="icon-btn" data-of="close" aria-label="Close">' + ICON.close + "</button></div></div>" +
      '<div class="drawer-body" data-offer-page="' + o.id + '"><div><h2>' + esc(o.cafe) + '</h2><p class="d-place">Made-up cafe, for this demo</p><p class="d-about">' + esc(o.about) + '</p></div><div class="of-slot" aria-live="polite">' + coupon(o) + "</div>" + (typeof cupCheck !== "undefined" ? cupCheck.html(o.id) : "") +
      '<p class="note">' + (o.paid ? "Sponsored, so this cafe would pay to be shown here. " : "") + "Offers never change a cafe’s rating.</p></div>";
    cremaUI.page(o.cafe, html);
    showDrawer();
  }
  function act(what){
    if (what === "close") { closeDrawer(); return; }
    var page = $("[data-offer-page]"), o = page && find(page.dataset.offerPage), all = load(); if (!o) return;
    if (what === "show") { counter.open({ cafe: o.at, name: o.cafe, use: o.id, gets: o.what, left: "-", day: new Date().toDateString() }); return; }
    if (what === "again") delete all[o.id];
    store.set(key(), all);
    page.querySelector(".of-slot").innerHTML = coupon(o);
    var next = page.querySelector("[data-of]"); if (next) next.focus();
  }
  // The cafe confirmed it: mark it used, and show that
  counter.onConfirm.offer = function(code){
    var all = load(); all[code.use] = { used: true }; store.set(key(), all);
    if (currentPage() !== "explore") location.hash = "#/explore";
    setTimeout(function(){ open(code.use); toast("Confirmed. Enjoy it."); }, 60);
  };
  document.addEventListener("click", function(e){
    var tile = e.target.closest("[data-offer]"), btn = e.target.closest("[data-of]");
    if (tile) open(tile.dataset.offer); else if (btn) act(btn.dataset.of);
  });
  strip();
})();
