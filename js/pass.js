/* ==========================================================================
   Crema · pass.js  ·  Brew Pass (DEMO)
   One monthly pass, one coffee a day, at any cafe that joins.
   Nothing here is real yet: the cafes are made up, no money is taken, and the
   pass is kept only in this browser. The one thing that leaves the browser is
   the "Would you use it?" note, which goes to the Crema inbox (public.feedback).
   ========================================================================== */
var coffeePass = (function(){
  var DAYS = 30, CODE_MINUTES = 5;
  // Prices to test, not final. "ten" can never cost more than it brings in; "daily" is the reel's idea.
  var PLANS = {
    ten:   { name: "10 coffees", price: 1599, cups: 10, note: "Use them within 30 days, one a day" },
    daily: { name: "A coffee every day", price: 2999, cups: 30, note: "One a day for 30 days" }
  };
  // Estimates from the plan: 18% GST inside the price, and 3.53% payment fees.
  var GST = 0.18, FEES = 0.0353;
  // Invented names on purpose. Real cafes go here only after they have agreed to join.
  var SAMPLE_CAFES = [
    { id: "s1", art: "coffee", name: "Sample Street Coffee", note: "Cappuccino, latte or filter coffee" },
    { id: "s2", art: "work", name: "The Example Roastery", note: "Any black coffee or flat white" },
    { id: "s3", art: "romantic", name: "Placeholder & Sons", note: "Any hot coffee" },
    { id: "s4", art: "rooftop", name: "Cafe Demo", note: "Hot or iced latte" },
    { id: "s5", art: "dessert", name: "Test Kitchen Coffee", note: "Cappuccino or cold brew" },
    { id: "s6", art: "heritage", name: "Pretend Tea House", note: "Masala chai or filter coffee" },
    { id: "s7", art: "aesthetic", name: "Mock Mocha Bar", note: "Mocha or hot chocolate" },
    { id: "s8", art: "budget", name: "The Trial Roast", note: "Filter coffee or cutting chai" },
    { id: "s9", art: "coffee", name: "Draft & Drip", note: "Pour-over or cold brew" },
    { id: "s10", art: "romantic", name: "Cafe Not Yet", note: "Any coffee, hot or iced" }
  ];
  var tab = "pass", chosen = "ten", code = null, tick = null;
  var calc = { price: 280, perWeek: 5 };
  var deal = { guests: 20, per: 25, monthly: 399 };
  var plan = { fee: PLANS.ten.price, payout: 120, cups: 10 };

  /* ---------- Small helpers ---------- */
  function rupees(n){ return (n < 0 ? "−" : "") + "₹" + Math.abs(Math.round(n)).toLocaleString("en-IN"); }
  function count(n, one, many){ return n + " " + (n === 1 ? one : many); }
  function key(){ var u = currentUser(); return "coffeePass:" + (u ? u.email : "guest"); }
  function load(){ return store.get(key(), null); }
  function save(p){ store.set(key(), p); }
  function dayOf(p){ var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + (p ? p.skip : 0)); return d; }
  function iso(d){ return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function fromIso(s){ return new Date(s + "T12:00:00"); }
  function planOf(p){ return PLANS[p.plan] || PLANS.ten; }
  function left(p){ return planOf(p).cups - p.log.length; }
  function finished(p){ return dayNumber(p) > DAYS || (left(p) <= 0 && !todays(p)); }
  function dayNumber(p){ return Math.round((dayOf(p) - fromIso(p.start)) / 864e5) + 1; }
  function todays(p){ var t = iso(dayOf(p)); return p.log.filter(function(x){ return x.day === t; })[0] || null; }
  function cafe(id){ return SAMPLE_CAFES.filter(function(c){ return c.id === id; })[0]; }
  function pretty(s, o){ return fromIso(s).toLocaleDateString("en-IN", o || { weekday: "short", day: "numeric", month: "short" }); }

  /* ---------- My pass ---------- */
  var NAME = '<span class="cp-name">Br<i>e</i>w Pass</span>';
  // The number on the pass. The same person always gets the same one.
  function passNumber(p){
    var u = currentUser(), n = String(hashStr((u ? u.email : "guest") + (p ? p.start + p.plan : "")) % 1e8).padStart(8, "0");
    return "BP " + n.slice(0, 4) + " " + n.slice(4);
  }
  // Fine engraved loops, as on a ticket or a banknote
  var ENGRAVING = '<svg class="cp-lines" viewBox="0 0 300 300" aria-hidden="true">' +
    Array.from({ length: 18 }, function(_, i){ return '<ellipse cx="150" cy="150" rx="140" ry="58" transform="rotate(' + i * 10 + ' 150 150)"/>'; }).join("") + "</svg>";
  // One cup for each coffee on the pass, filled in as they're used
  function cupsLeft(p, pl){
    if (pl.cups > 10) return '<span class="cp-days-left">' + (p ? "Day " + Math.min(DAYS, dayNumber(p)) + " of " + DAYS : "One a day for 30 days") + "</span>";
    var used = p ? p.log.length : 0;
    return '<span class="cp-cups">' + Array.from({ length: pl.cups }, function(_, i){ return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (i < used ? ' class="used"' : "") + '><path d="M4 7h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6Z"/><path d="M17 9h1.5a2.5 2.5 0 0 1 0 5H16.5"/></svg>'; }).join("") + "</span>";
  }
  // The pass itself: a card you tap to turn over. The QR code is on the back.
  function card(p, sample){
    var kind = p ? p.plan : sample || chosen, pl = PLANS[kind] || PLANS.ten, u = currentUser(), no = passNumber(p);
    var till = fromIso(p ? p.start : iso(new Date())); till.setDate(till.getDate() + DAYS - 1);
    var state = !p ? pl.name + ", " + rupees(pl.price) : finished(p) ? "Finished" : p.plan === "daily" ? pl.name : count(left(p), "coffee", "coffees") + " left";
    return '<button type="button" class="cp-flip' + (kind === "daily" ? " cp-daily" : "") + '" aria-pressed="false" aria-label="Brew Pass demo card. ' + esc(state) + '. Turn it over for the QR code."><span class="cp-turn">' +
      '<span class="cp-card cp-front">' + ENGRAVING +
        '<span class="cp-card-top"><span class="cp-maker">Cr<i>e</i>ma</span><span>Demo</span></span>' +
        '<span class="cp-card-mid">' + NAME + '<span class="cp-card-price">' + esc(state) + "</span>" + cupsLeft(p, pl) + "</span>" +
        '<span class="cp-card-foot"><span><small>Name</small>' + esc(u ? u.name : "Your name") + "</span><span><small>Good till</small>" + pretty(iso(till), { day: "numeric", month: "short", year: "numeric" }) + "</span><span><small>Pass</small>" + no + "</span></span></span>" +
      '<span class="cp-card cp-back">' + qrSvg("Crema Brew Pass, DEMO. Pass " + no + ". This is a sample and not valid for a coffee.", "Demo QR code for pass " + no) +
        '<span class="cp-back-text">' + NAME + "<span>Show this at the counter. The cafe scans it, and your coffee is covered.</span><b>" + no + "</b><small>Demo. Not valid at any cafe.</small></span></span>" +
      '</span></button><p class="cp-hint">Tap the pass to turn it over</p>';
  }
  function startView(){
    var cities = CITY_LIST.map(function(c){ return c.city; }).sort(), now = lastCity();
    return '<div class="cp-intro"><div><h1>' + NAME + '</h1><p class="cp-tag">One pass. Coffee at cafes across your city.</p>' +
        '<p class="cp-lead">You pay Crema once. Then you walk into any cafe on the pass, show your QR code and get your coffee without paying there. Crema pays the cafe.</p>' +
        '<form id="cpStart"><fieldset class="cp-plans"><legend class="cp-sr">Choose a pass</legend>' + Object.keys(PLANS).map(function(k){
          var x = PLANS[k];
          return '<label class="tile"><input type="radio" name="cpPlan" value="' + k + '"' + (k === chosen ? " checked" : "") + "><span><b>" + esc(x.name) + ", " + rupees(x.price) + "</b><small>" + esc(x.note) + "</small></span></label>";
        }).join("") + '</fieldset><div class="cp-start"><label class="field"><span>Your city</span><select id="cpCity" aria-label="Your city">' +
        cities.map(function(c){ return "<option" + (c === now ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") +
        '</select></label><button class="btn btn-primary" type="submit">Try the demo pass</button></div></form></div><div id="cpCard">' + card(null) + "</div></div>" + story() + bigIdea() +
      '<section class="cp-block" aria-labelledby="cpWorth"><h2 id="cpWorth">Is it worth it for you?</h2>' +
        '<div class="cp-calc"><div>' +
        range("cpPrice", "What you pay for a coffee", calc.price, 80, 500, 10) + range("cpWeek", "Coffees you buy in a week", calc.perWeek, 1, 7, 1) +
        '</div><p class="cp-answer" id="cpAnswer" aria-live="polite"></p></div></section>' + interest();
  }
  function range(id, label, v, min, max, step){
    return '<label class="cp-range" for="' + id + '"><span>' + label + '</span><output id="' + id + 'Out" for="' + id + '"></output><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '"></label>';
  }
  function paintCalc(){
    if (!$("#cpAnswer")) return;
    var cups = Math.round(calc.perWeek * DAYS / 7), spend = cups * calc.price;
    $("#cpPriceOut").textContent = rupees(calc.price); $("#cpWeekOut").textContent = calc.perWeek;
    // Whichever pass costs least, counting any extra coffees bought the usual way
    var best = Object.keys(PLANS).map(function(k){
      var x = PLANS[k]; return { name: x.name, save: spend - x.price - Math.max(0, cups - x.cups) * calc.price };
    }).sort(function(a, b){ return b.save - a.save; })[0];
    $("#cpAnswer").innerHTML = "That's about " + count(cups, "coffee", "coffees") + " and <b>" + rupees(spend) + "</b> a month. " +
      (best.save > 0 ? (best.name === PLANS.ten.name ? "The 10-coffee pass" : "The daily pass") + " would save you <b>" + rupees(best.save) + "</b>." : "Neither pass would save you money, so keep paying as you go.");
  }
  function passView(p){
    if (finished(p)) return '<div class="cp-head">' + card(p) + '</div><section class="cp-block"><h2>' + (left(p) > 0 ? "Your 30 days are up" : "That was your last coffee") + "</h2>" + totals(p) +
      '<div class="row"><button type="button" class="btn btn-primary" data-cp="end">Start again</button></div></section>' + interest();
    var t = todays(p);
    return '<div class="cp-now"><div>' + card(p) + "</div><div><h1>" + (t ? "Enjoy it. <em>See you tomorrow.</em>" : "Today's coffee is <em>ready.</em>") + "</h1>" +
        '<p class="cp-lead">' + (t ? "You had today's coffee at " + esc(cafe(t.cafe).name) + (left(p) > 0 ? ". You can have the next one tomorrow." : ". It was the last one on this pass.") : "Pick a cafe, then show the QR code at the counter.") + "</p>" +
        '<div class="row">' + (t ? '<button type="button" class="btn btn-primary" data-cp="skip">Skip to tomorrow</button>' : '<button type="button" class="btn btn-ghost" data-cp="skip">Skip today</button>') +
        '<button type="button" class="btn btn-ghost" data-cp="end">End the demo</button></div></div></div>' +
      (t ? "" : '<section class="cp-block" aria-labelledby="cpCafes"><h2 id="cpCafes">Where to today?</h2><p class="muted">Made-up cafes, so you can try it out.</p><div class="cp-cafes">' +
        SAMPLE_CAFES.map(function(c){
          var been = p.log.filter(function(x){ return x.cafe === c.id; }).length;
          return '<button type="button" class="tile cp-cafe mood-' + c.art + '" data-use="' + c.id + '">' + TABLES[c.art] + "<span><b>" + esc(c.name) + "</b><small>" + esc(c.note) + "</small><em>" + (been ? "Been " + (been === 1 ? "once" : been + " times") : "New to you") + "</em></span></button>";
        }).join("") + "</div></section>") +
      '<section class="cp-block" aria-labelledby="cpWeek7"><h2 id="cpWeek7">Your week in coffee</h2>' + week(p) + totals(p) + "</section>" + (typeof tenCups !== "undefined" ? tenCups.html(p.log, SAMPLE_CAFES) : "") + interest();
  }
  // Seven days: the last six and today, or the first seven when the pass is new
  function week(p){
    var today = iso(dayOf(p)), first = dayOf(p), out = "", i, d, day, hit;
    first.setDate(first.getDate() - Math.min(6, dayNumber(p) - 1));
    for (i = 0; i < 7; i++) {
      d = new Date(first); d.setDate(d.getDate() + i); day = iso(d);
      hit = p.log.filter(function(x){ return x.day === day; })[0];
      out += '<li class="' + (hit ? "had" : day === today ? "today" : "") + '"><span>' + pretty(day, { weekday: "short" }) + "</span>" + ICON.cup + "<b>" + (hit ? esc(cafe(hit.cafe).name) : day === today ? "Today" : day < today ? "Skipped" : "To come") + "</b></li>";
    }
    return '<ol class="cp-days">' + out + "</ol>";
  }
  function totals(p){
    var seen = {}; p.log.forEach(function(x){ seen[x.cafe] = 1; });
    return '<p class="cp-answer">' + (p.log.length ? "<b>" + count(p.log.length, "coffee", "coffees") + "</b> at <b>" + count(Object.keys(seen).length, "cafe", "different cafes") + "</b>. Bought one by one at " + rupees(calc.price) + ", that would be <b>" + rupees(p.log.length * calc.price) + "</b>." : "Your coffees will show up here.") + "</p>";
  }

  /* ---------- For cafes ---------- */
  function cafesView(p){
    var log = p ? p.log.slice().reverse() : [];
    return '<div class="cp-head"><h1>New faces, <em>paid for.</em></h1><p class="cp-lead">Crema sells the pass and pays the cafe for every coffee poured. If the guest orders food too, that money is all the cafe\'s.</p></div>' +
      '<section class="cp-block" aria-labelledby="cpLog"><h2 id="cpLog">Coffees to be paid for</h2>' +
        (log.length ? '<ul class="cp-week">' + log.map(function(x){ return "<li><span>" + pretty(x.day) + "</span><b>" + esc(cafe(x.cafe).name) + "</b><em>" + rupees(plan.payout) + "</em></li>"; }).join("") +
          '</ul><p class="cp-answer">Crema would owe these cafes <b>' + rupees(log.length * plan.payout) + "</b>.</p>"
        : '<p class="muted">Use a coffee on the demo pass and it appears here, with what the cafe earns.</p>') + "</section>" +
      '<section class="cp-block" aria-labelledby="cpMaths"><h2 id="cpMaths">Does the price work?</h2><p class="muted">For planning only, using estimates. Move the numbers to see who wins and who loses.</p><div class="cp-calc"><div>' +
        range("cpFee", "Price of the pass", plan.fee, 499, 4999, 50) + range("cpPayout", "Paid to the cafe per coffee", plan.payout, 40, 280, 10) + range("cpCups", "Coffees each member uses", plan.cups, 1, DAYS, 1) +
        '</div><p class="cp-answer" id="cpPlan" aria-live="polite"></p></div></section>' + offersView();
  }
  function paintPlan(){
    if (!$("#cpPlan")) return;
    var net = plan.fee / (1 + GST) - plan.fee * FEES, over = net - plan.payout * plan.cups, even = Math.floor(net / plan.payout);
    $("#cpFeeOut").textContent = rupees(plan.fee); $("#cpPayoutOut").textContent = rupees(plan.payout); $("#cpCupsOut").textContent = plan.cups;
    $("#cpPlan").innerHTML = (over >= 0 ? "Crema keeps about <b>" + rupees(over) + "</b> per member after 18% GST and payment fees. " : "Crema loses about <b>" + rupees(-over) + "</b> per member after 18% GST and payment fees. ") +
      (even >= DAYS ? "It covers a coffee every single day." : "It stops covering its costs after <b>" + count(even, "coffee", "coffees") + "</b> a month.");
  }

  /* ---------- What it is, for someone seeing it the first time ---------- */
  var STEPS = [
    { art: "budget", title: "Get your pass", text: "Ten coffees or one every day, paid for in one go for 30 days." },
    { art: "aesthetic", title: "Pick a cafe", text: "Go to any cafe on the pass. They scan the QR code on your phone." },
    { art: "romantic", title: "Sip, then wander on", text: "Your coffee’s covered. Tomorrow, try the next place." }
  ];
  function story(){
    return '<section class="cp-block" aria-labelledby="cpHow"><h2 id="cpHow">How it works</h2><ol class="cp-steps">' + STEPS.map(function(s){
        return '<li class="cp-step mood-' + s.art + '"><div><h3>' + s.title + "</h3><p>" + s.text + "</p></div>" + TABLES[s.art] + "</li>";
      }).join("") + "</ol></section>" +
      '<section class="cp-block" aria-labelledby="cpWeekly"><h2 id="cpWeekly">Five mornings, five cafes</h2><p class="muted">What a week could look like. These cafes are made up.</p><ol class="cp-plates">' + SAMPLE_CAFES.slice(0, 5).map(function(c, i){
        return '<li class="cp-plate mood-' + c.art + '">' + TABLES[c.art] + "<small>" + ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"][i] + "</small><b>" + esc(c.name) + "</b></li>";
      }).join("") + "</ol></section>";
  }

  /* ---------- The whole idea: what the demo has, and what could come ---------- */
  function bigIdea(){
    var list = function(items){ return "<ul>" + items.map(function(t){ return "<li>" + t + "</li>"; }).join("") + "</ul>"; };
    return '<section class="cp-block" aria-labelledby="cpIdea"><h2 id="cpIdea">The whole idea</h2><p class="cp-lead">A reason to try the cafe you keep walking past. You find new places, and small cafes get new faces without giving their coffee away.</p><div class="cp-idea"><div><h3>In the demo now</h3>' +
      list(["Ten coffees, or one every day for 30 days", "A pass with a QR code for the counter", "A stamp for every new cafe you try", "What each cafe would be paid"]) + "</div><div><h3>What it could become</h3>" +
      list(["Gift a pass to a friend", "Bring someone along and use two coffees", "One pass that works when you travel", "Tastings and early mornings for pass holders"]) + "</div></div></section>";
  }

  /* ---------- For cafes: what an offer costs them ---------- */
  function offersView(){
    var got = offers.results();
    return '<section class="cp-block" aria-labelledby="cpOffer"><h2 id="cpOffer">Or start with an offer</h2><p class="cp-lead">A cafe can also put an offer in front of people choosing where to go. Each cafe has its own code and ticks it off at the counter, so it can count who came because of Crema.</p>' +
      (got.length ? '<ul class="cp-week">' + got.map(function(x){ return "<li><b>" + esc(x.cafe) + ": " + esc(x.what.toLowerCase()) + "</b><em>" + (x.used ? "Used" : "Code taken") + "</em></li>"; }).join("") + "</ul>"
        : '<p class="muted">Take a code from an offer in <a href="#/explore">Explore</a> and it shows up here.</p>') + "</section>" +
      '<section class="cp-block" aria-labelledby="cpEarn"><h2 id="cpEarn">Monthly fee or commission?</h2><p class="muted">The first month is free. After that, these prices are guesses to test with cafes. For planning only.</p><div class="cp-calc"><div>' +
        range("cpGuests", "People who use the code in a month", deal.guests, 1, 100, 1) + range("cpPer", "Commission for each of them", deal.per, 5, 100, 5) + range("cpMonthly", "Or a flat monthly fee", deal.monthly, 99, 999, 50) +
        '</div><p class="cp-answer" id="cpDeal" aria-live="polite"></p></div></section>';
  }
  function paintDeal(){
    if (!$("#cpDeal")) return;
    var com = deal.guests * deal.per;
    $("#cpGuestsOut").textContent = deal.guests; $("#cpPerOut").textContent = rupees(deal.per); $("#cpMonthlyOut").textContent = rupees(deal.monthly);
    $("#cpDeal").innerHTML = "Commission brings Crema <b>" + rupees(com) + "</b> from this cafe. The monthly fee brings <b>" + rupees(deal.monthly) + "</b>. " +
      (com === deal.monthly ? "They come out the same." : "Commission earns more once <b>" + count(Math.floor(deal.monthly / deal.per) + 1, "person uses", "people use") + "</b> the code.");
  }

  /* ---------- Would you use it? (goes to the Crema inbox) ---------- */
  function interest(){
    if (store.get(key() + ":told", false)) return '<section class="cp-block"><h2>Thanks for telling us.</h2><p class="muted">Your answer is with the Crema team.</p></section>';
    return '<section class="cp-block" aria-labelledby="cpAsk"><h2 id="cpAsk">Would you pay for this?</h2><p class="muted">Your answer goes to the Crema team with your name and email. You aren\'t signing up for anything.</p>' +
      '<form id="cpInterest" class="cp-ask"><fieldset><legend class="cp-sr">A fair monthly price</legend>' +
      ["Yes, 10 coffees for ₹1,599", "Yes, one a day for ₹2,999", "Yes, but only for less", "No, it's not for me"].map(function(t, i){ return '<label class="tile"><input type="radio" name="cpWould" value="' + esc(t) + '"' + (i ? "" : " required") + "><span>" + esc(t) + "</span></label>"; }).join("") +
      '</fieldset><button type="submit" class="btn btn-primary">Send my answer</button></form></section>';
  }
  function sendInterest(e){
    e.preventDefault();
    var f = e.target, pick = f.querySelector("input:checked"), c = cloud.client && cloud.client(), u = currentUser(), btn = f.querySelector("button"), p = load();
    if (!pick) return;
    if (!c || !u || !u.uid) { toast("Sign in first, then send your answer."); return; }
    btn.disabled = true;
    c.from("feedback").insert({ message: "Brew Pass: " + pick.value + ". City: " + (p ? p.city : $("#cpCity") ? $("#cpCity").value : lastCity()) + ".", page: "brew-pass" }).then(function(r){
      if (r.error) throw r.error;
      store.set(key() + ":told", true); render(); toast("Thank you. That helps.");
    }).catch(function(err){ console.warn("Brew Pass:", err); btn.disabled = false; toast("Couldn't send it. Try again."); });
  }

  /* ---------- Using today's coffee ---------- */
  function dialog(){
    var d = $("#cpModal");
    if (d) return d;
    d = document.createElement("dialog"); d.className = "modal"; d.id = "cpModal"; d.setAttribute("aria-labelledby", "cpModalTitle");
    document.body.appendChild(d);
    d.addEventListener("close", function(){ clearInterval(tick); code = null; });
    d.addEventListener("click", function(e){
      if (e.target === d || e.target.closest("[data-x]")) d.close();
      else if (e.target.closest("[data-new]")) useAt(code.cafe);
      else if (e.target.closest("[data-ok]")) confirmCoffee();
    });
    return d;
  }
  function useAt(id){
    var c = cafe(id), p = load(), d = dialog(); if (!c || !p || todays(p) || finished(p)) return;
    clearInterval(tick);
    code = { cafe: id, day: iso(dayOf(p)), text: String(100000 + Math.floor(Math.random() * 900000)), until: Date.now() + CODE_MINUTES * 6e4 };
    d.innerHTML = '<div class="modal-card"><div class="modal-head"><h2 id="cpModalTitle">' + esc(c.name) + '</h2><button type="button" class="icon-btn" data-x aria-label="Close">' + ICON.close + "</button></div>" +
      '<p class="muted">Show this at the counter. The cafe scans it, or types the number.</p><div class="cp-qr">' + qrSvg("Crema Brew Pass, DEMO. " + c.name + ", code " + code.text + ". This is a sample and not valid for a coffee.", "Demo QR code for " + c.name) + '</div><p class="cp-code" aria-label="Code ' + code.text.split("").join(" ") + '">' + code.text.slice(0, 3) + " " + code.text.slice(3) + '</p><p class="muted" id="cpLeft"></p>' +
      '<button type="button" class="btn btn-primary" data-ok>Confirm as the cafe</button><p class="note" id="cpModalNote">In the real thing, the cafe does this on its own phone. Here you play both parts.</p></div>';
    if (!d.open) d.showModal();
    countdown(); tick = setInterval(countdown, 1000);
  }
  function countdown(){
    var left = Math.max(0, Math.ceil((code.until - Date.now()) / 1000));
    if (left) { $("#cpLeft").textContent = "Good for " + Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"); return; }
    clearInterval(tick);
    $("#cpLeft").textContent = "This code has run out.";
    var b = $("#cpModal [data-ok]"); if (b) { b.textContent = "Get a new code"; b.removeAttribute("data-ok"); b.setAttribute("data-new", ""); }
  }
  function confirmCoffee(){
    var p = load(), d = $("#cpModal");
    if (!code || !p || Date.now() > code.until) return;
    // One a day, even with two tabs open or if midnight passed while the code was showing.
    if (todays(p) || finished(p) || code.day !== iso(dayOf(p))) { d.close(); render(); toast("That code no longer works. Try again."); return; }
    var before = p.log.slice(); p.log.push({ day: code.day, cafe: code.cafe }); save(p);
    d.close(); render(); window.scrollTo({ top: 0, behavior: "smooth" }); if (!(typeof tenCups !== "undefined" && tenCups.cheer(before, p.log))) toast("Confirmed. Enjoy your coffee.");
  }

  /* ---------- Page ---------- */
  function render(){
    var box = $("#passBody"); if (!box) return;
    var p = load();
    $$("#passTabs button").forEach(function(b){ var on = b.dataset.tab === tab; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on); });
    box.innerHTML = tab === "cafes" ? cafesView(p) : p ? passView(p) : startView();
    if ($("#cpCity")) fancySelect($("#cpCity"), { className: "cdrop--field", search: "Search cities" });
    paintCalc(); paintPlan(); paintDeal();
  }
  function bind(){
    var page = $("#page-pass"); if (!page) return;
    $("#passTabs").onclick = function(e){ var b = e.target.closest("[data-tab]"); if (b) { tab = b.dataset.tab; render(); } };
    page.addEventListener("submit", function(e){
      if (e.target.id === "cpInterest") sendInterest(e);
      if (e.target.id === "cpStart") {
        e.preventDefault();
        save({ plan: chosen, city: $("#cpCity").value, start: iso(new Date()), skip: 0, log: [] });
        render(); window.scrollTo(0, 0); toast("Demo pass started. Nothing was charged.");
      }
    });
    page.addEventListener("input", function(e){
      var v = Number(e.target.value), map = { cpPrice: [calc, "price"], cpWeek: [calc, "perWeek"], cpFee: [plan, "fee"], cpPayout: [plan, "payout"], cpCups: [plan, "cups"], cpGuests: [deal, "guests"], cpPer: [deal, "per"], cpMonthly: [deal, "monthly"] }[e.target.id];
      if (map) { map[0][map[1]] = v; paintCalc(); paintPlan(); paintDeal(); }
    });
    page.addEventListener("change", function(e){
      if (e.target.name === "cpPlan") { chosen = e.target.value; $("#cpCard").innerHTML = card(null); }
      if (e.target.id === "cpPayout") { render(); $("#cpPayout").focus(); }
    });
    page.addEventListener("click", function(e){
      var use = e.target.closest("[data-use]"), act = e.target.closest("[data-cp]"), p = load();
      if (use) { useAt(use.dataset.use); return; }
      if (!act || !p) return;
      if (act.dataset.cp === "skip") { p.skip++; save(p); }
      if (act.dataset.cp === "end") store.set(key(), null);
      render(); window.scrollTo(0, 0);
    });
  }
  // Any pass on any page turns over when you tap it
  document.addEventListener("click", function(e){
    var b = e.target.closest(".cp-flip"); if (!b) return;
    var on = b.classList.toggle("over"); b.setAttribute("aria-pressed", on);
  });
  bind();
  if ($("#cpHomeCard")) $("#cpHomeCard").innerHTML = card(null, "ten");
  return { render: render };
})();
