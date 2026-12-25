/* ==========================================================================
   Crema · offers.js  ·  Offers from cafes (DEMO)
   A tag on a tile in Explore, and a coupon on the cafe's page.
   The cafes are made up and codes stay in this browser. A real offer goes here
   only once a cafe has agreed to it. Paid spots are labelled, and never touch a
   cafe's rating or its place in the list.
   ========================================================================== */
var offers = (function(){
  var LIST = [
    { id: "o1", code: "SAMPLE10", art: "coffee", cafe: "Sample Street Coffee", tag: "10% off", what: "10% off your bill", fine: "On your whole bill", when: "Monday to Thursday", about: "A small bar for slow pour-overs, with four stools by the window.", paid: true },
    { id: "o2", code: "COOKIE", art: "dessert", cafe: "Test Kitchen Coffee", tag: "Free cookie", what: "A free cookie with any coffee", fine: "With any coffee", when: "Every day, 3 to 6 pm", about: "Bakes in the morning, sells out by evening.", paid: false },
    { id: "o3", code: "ROOFTOP2", art: "rooftop", cafe: "Cafe Demo", tag: "2 for 1", what: "Two iced lattes for the price of one", fine: "On iced lattes", when: "Weekends until noon", about: "A rooftop with string lights and a long iced coffee list.", paid: true }
  ];
  function find(id){ return LIST.filter(function(o){ return o.id === id; })[0]; }
  function key(){ var u = currentUser(); return "cafeOffers:" + (u ? u.email : "guest"); }
  function load(){ return store.get(key(), {}) || {}; }

  function strip(){
    var box = $("#offerStrip"); if (!box) return;
    box.innerHTML = '<div class="of-head"><h2 id="offerTitle">A little something off</h2><p>Demo with made-up cafes. No cafe has agreed to an offer yet.</p></div><div class="of-row">' +
      LIST.map(function(o){
        return '<button type="button" class="tile of-tile mood-' + o.art + '" data-offer="' + o.id + '"><span class="of-art">' + TABLES[o.art] + '<span class="of-tag">' + esc(o.tag) + '</span></span><span class="of-text"><b>' + esc(o.cafe) + "</b><span>" + esc(o.what) + "</span><small>" + (o.paid ? "Paid spot" : "First month free") + "</small></span></button>";
      }).join("") + "</div>";
  }
  function coupon(o){
    var c = load()[o.id];
    return '<div class="of-coupon mood-' + o.art + '"><div class="of-coupon-main"><b>' + esc(o.tag) + "</b><p>" + esc(o.fine) + "</p><small>" + esc(o.when) + '</small></div><div class="of-coupon-end">' +
      (!c ? '<button type="button" class="btn btn-primary" data-of="get">Show the code</button>'
        : c.used ? "<p>Used. Enjoy it.</p>"
        : qrSvg("Crema demo offer, not valid. " + o.cafe + ", " + o.code, "Demo QR code for " + o.cafe) + '<p class="of-code">' + esc(o.code) + "</p><p>Show this when you pay.</p>") + "</div></div>" +
      (c ? '<button type="button" class="linklike" data-of="' + (c.used ? "again" : "use") + '">' + (c.used ? "Try the demo again" : "Demo: scan it, as the cafe would") + "</button>" : "");
  }
  function open(id){
    var o = find(id); if (!o) return;
    state.activeId = null;
    $("#drawerContent").innerHTML = '<div class="d-hero of-hero mood-' + o.art + '">' + TABLES[o.art] + '<div class="of-close"><button type="button" class="icon-btn" data-of="close" aria-label="Close">' + ICON.close + "</button></div></div>" +
      '<div class="drawer-body" data-offer-page="' + o.id + '"><div><h2>' + esc(o.cafe) + '</h2><p class="d-place">Made-up cafe, for this demo</p><p class="d-about">' + esc(o.about) + '</p></div><div class="of-slot" aria-live="polite">' + coupon(o) + "</div>" + (typeof cupCheck !== "undefined" ? cupCheck.html(o.id) : "") +
      '<p class="note">' + (o.paid ? "Paid spot: the cafe would pay Crema to show this offer. " : "Free spot: a cafe’s first month would cost nothing. ") + "Offers never change a cafe’s rating.</p></div>";
    showDrawer();
  }
  function act(what){
    if (what === "close") { closeDrawer(); return; }
    var page = $("[data-offer-page]"), o = page && find(page.dataset.offerPage), all = load(); if (!o) return;
    if (what === "get") all[o.id] = { used: false };
    if (what === "use" && all[o.id]) all[o.id].used = true;
    if (what === "again") delete all[o.id];
    store.set(key(), all);
    page.querySelector(".of-slot").innerHTML = coupon(o);
    var next = page.querySelector("[data-of]"); if (next) next.focus();
  }
  // What a cafe would see: codes taken, and codes used at the counter
  function results(){
    var all = load();
    return LIST.filter(function(o){ return all[o.id]; }).map(function(o){ return { cafe: o.cafe, what: o.what, used: all[o.id].used }; });
  }
  document.addEventListener("click", function(e){
    var tile = e.target.closest("[data-offer]"), btn = e.target.closest("[data-of]");
    if (tile) open(tile.dataset.offer); else if (btn) act(btn.dataset.of);
  });
  strip();
  return { results: results };
})();
