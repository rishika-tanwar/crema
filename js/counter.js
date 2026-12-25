/* ==========================================================================
   Crema · counter.js  ·  "Show this at the counter" (DEMO)
   The one screen a person shows in a cafe, for a Brew Pass coffee and for an
   offer alike. The cafe reads it in its own app, Crema for Cafes, and taps
   Confirm there. The two sites agree on this text inside the QR code:
     CREMA-DEMO/1/<number>/<cafe>/<use>/<first name>/<coffees left>/<expires>
   ========================================================================== */
var counter = (function(){
  var CAFE_SITE = "https://crema-git-claude-project-thread-5r6t25-rt-a869.vercel.app/cafes/";
  var MINUTES = 5, KEY = "counterCode", tick = null, onConfirm = {};

  // Six digits that can also be typed by hand: the cafe, pass or offer, three at random, and a check digit
  function newNumber(cafeId, use){
    var d = [Number(cafeId.slice(1)) - 1, use === "pass" ? 0 : 1];
    while (d.length < 5) d.push(Math.floor(Math.random() * 10));
    d.push((10 - (3 * d[0] + d[1] + 3 * d[2] + d[3] + 3 * d[4]) % 10) % 10);
    return d.join("");
  }
  function current(){
    var c = store.get(KEY, null), u = currentUser();
    return c && c.until > Date.now() && c.who === (u ? u.email : "guest") ? c : null;
  }
  function text(c){
    var u = currentUser(), first = (u ? u.name : "Guest").trim().split(/\s+/)[0];
    return ["CREMA-DEMO", 1, c.number, c.cafe, c.use, encodeURIComponent(first), c.left, Math.floor(c.until / 1000)].join("/");
  }
  // The QR code sits in a cup, so it's easy to spot
  function cup(says, label){
    return '<span class="qr-cup"><svg class="qr-steam" viewBox="0 0 60 26" aria-hidden="true"><path d="M12 25c-6-8 6-11 0-21M30 25c-6-8 6-11 0-21M48 25c-6-8 6-11 0-21"/></svg><span class="qr-mug">' + qrSvg(says, label) + "</span></span>";
  }
  function dialog(){
    var d = $("#counterModal");
    if (d) return d;
    d = document.createElement("dialog"); d.className = "modal"; d.id = "counterModal"; d.setAttribute("aria-labelledby", "ctTitle");
    document.body.appendChild(d);
    d.addEventListener("close", function(){ clearInterval(tick); if (currentPage() === "pass") coffeePass.render(); });
    d.addEventListener("click", function(e){
      if (e.target === d || e.target.closest("[data-x]")) d.close();
      else if (e.target.closest("[data-new]")) open(store.get(KEY, null));
      else if (e.target.closest("[data-after]")) confirmed(store.get(KEY, {}).number);
    });
    return d;
  }
  // what: { cafe, name, use, gets, left, day }
  function open(what){
    var d = dialog(), u = currentUser(), c = current();
    // The same visit keeps its code, so closing the screen and opening it again changes nothing
    if (!c || c.cafe !== what.cafe || c.use !== what.use || c.day !== what.day) {
      c = { cafe: what.cafe, name: what.name, use: what.use, gets: what.gets, left: what.left, day: what.day, who: u ? u.email : "guest", number: newNumber(what.cafe, what.use), until: Date.now() + MINUTES * 6e4 };
      store.set(KEY, c);
    }
    d.innerHTML = '<div class="modal-card ct-sheet"><div class="modal-head"><h2 id="ctTitle">Show this at the counter</h2><button type="button" class="icon-btn" data-x aria-label="Close">' + ICON.close + "</button></div>" +
      '<p class="ct-what"><b>' + esc(c.gets) + "</b><span>" + esc(c.name) + "</span></p>" + cup(text(c), "Demo QR code for " + c.name) +
      '<p class="ct-number" aria-label="Number ' + c.number.split("").join(" ") + '">' + c.number.slice(0, 3) + " " + c.number.slice(3) + '</p><p class="ct-left" id="ctLeft"></p>' +
      "<p class=\"ct-next\">They scan it or type the number, then tap Confirm. " + (c.use === "pass" ? "You don’t pay for the coffee." : "The offer comes off your bill.") + ' <button type="button" class="linklike" data-how>How it works</button></p>' +
      '<div class="ct-demo"><p>Demo: no cafe can scan this yet.</p><a href="' + CAFE_SITE + "#/guest/" + encodeURIComponent(text(c)) + '">See what the cafe sees</a><button type="button" data-after>Skip to after the scan</button></div></div>';
    if (!d.open) d.showModal();
    clearInterval(tick); countdown(c); tick = setInterval(function(){ countdown(c); }, 1000);
  }
  function countdown(c){
    var left = Math.max(0, Math.ceil((c.until - Date.now()) / 1000)), box = $("#ctLeft");
    if (left) { box.textContent = "Good for " + Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"); return; }
    clearInterval(tick);
    $("#counterModal").querySelector(".qr-cup").classList.add("cold");
    box.innerHTML = 'This code has run out. <button type="button" class="linklike" data-new>Get a new one</button>';
  }
  // The cafe has confirmed: its app sends people back to #/pass/confirmed/<number>
  function confirmed(number){
    var c = current(), d = $("#counterModal");
    if (d && d.open) d.close();
    if (!c || c.number !== number) { toast("That code no longer works. Open a new one."); return; }
    store.set(KEY, null);
    onConfirm[c.use === "pass" ? "pass" : "offer"](c);
  }
  return { open: open, current: current, text: text, cup: cup, confirmed: confirmed, onConfirm: onConfirm };
})();
