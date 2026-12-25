/* ==========================================================================
   Crema · pass.js  ·  Brew Pass (DEMO)
   One monthly pass, one coffee a day, at any cafe that joins.
   Nothing here is real yet: the cafes are made up, no money is taken, and the
   pass is kept only in this browser. The one thing that leaves the browser is
   the "Would you use it?" note, which goes to the Crema inbox (public.feedback).
   ========================================================================== */
var coffeePass = (function(){
  var DAYS = 30;
  // Prices to test, not final. "ten" can never cost more than it brings in; "daily" is the reel's idea.
  var PLANS = {
    ten:   { name: "10 coffees", price: 1599, cups: 10, note: "Use them within 30 days, one a day" },
    daily: { name: "A coffee every day", price: 2999, cups: 30, note: "One a day for 30 days" }
  };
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
  var chosen = "ten";
  var calc = { price: 280, perWeek: 5 };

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
  // The picture on the pass: a cafe table by the window, with your coffee on it
  var SCENE = (function(){
    var o = function(x, y, r, fill, more){ return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '" ' + (more || "") + "/>"; };
    var leaf = [0, 1, 2, 3].map(function(i){ var w = 34 - i * 7, y = 176 - i * 17; return '<path d="M' + (356 - w) + " " + (y - 14) + "Q356 " + (y + 16) + " " + (356 + w) + " " + (y - 14) + '" fill="none" stroke="#fbf3e7" stroke-width="8" stroke-linecap="round"/>'; }).join("");
    var bean = function(x, y, t){ return '<g transform="translate(' + x + " " + y + ") rotate(" + t + ')"><ellipse rx="9" ry="6" fill="#3a241b"/><path d="M-8 0Q-2-3 0 0t8 0" fill="none" stroke="#b3967a" stroke-width="1.4"/></g>'; };
    return '<svg class="cp-scene" viewBox="0 0 480 300" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">' +
      o(424, 158, 164, "#28382f") + o(424, 158, 152, "#b9877d") + o(424, 158, 145, "#d3a398") + '<g transform="translate(60 8)">' +
      o(362, 159, 88, "#2b1d16", 'opacity=".16"') + o(356, 150, 88, "#fbf3e7") + '<circle cx="356" cy="150" r="75" fill="none" stroke="#d9b46f" stroke-width="2"/>' +
      '<g transform="rotate(-60 356 150)"><rect x="410" y="139" width="34" height="22" rx="11" fill="#efe2d0" stroke="#cdb69b" stroke-width="2"/></g>' + o(356, 150, 63, "#efe2d0") + o(356, 150, 55, "#7d4f3a") + leaf +
      '<path d="M356 196V100" stroke="#fbf3e7" stroke-width="3.5" stroke-linecap="round"/></g>' +
      bean(318, 92, 30) + bean(306, 112, -40) + bean(330, 246, 70) + bean(350, 262, -10) + "</svg>";
  })();
  // One cup for each coffee on the pass, filled in as they're used
  function cupsLeft(p, pl){
    if (pl.cups > 10) return '<span class="cp-days-left">' + (p ? "Day " + Math.min(DAYS, dayNumber(p)) + " of " + DAYS : "One a day for 30 days") + "</span>";
    var used = p ? p.log.length : 0;
    return '<span class="cp-cups">' + Array.from({ length: pl.cups }, function(_, i){ return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (i < used ? ' class="used"' : "") + '><path d="M4 7h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6Z"/><path d="M17 9h1.5a2.5 2.5 0 0 1 0 5H16.5"/></svg>'; }).join("") + "</span>";
  }
  // What's on the back: the code for the visit you've picked, or how to get one
  function backOf(p){
    var c = p && counter.current(), open = c && c.use === "pass" ? c : null;
    if (p && !open) return '<span class="cp-back-steps">' + NAME + "<span><i>1</i>Pick the cafe you’re in</span><span><i>2</i>Show the code that opens</span><span><i>3</i>They confirm, you sip</span></span>";
    return counter.cup(open ? counter.text(open) : "Crema Brew Pass, DEMO. A sample code, not valid for a coffee.", open ? "Demo QR code for " + open.name : "Sample QR code") +
      '<span class="cp-back-text">' + NAME + (open ? "<b>" + esc(open.name) + "</b><span>Show this at the counter, or read out " + open.number.slice(0, 3) + " " + open.number.slice(3) + ".</span>"
        : "<span>Pick a cafe and your code shows up here. That’s all you show at the counter.</span>") + "<small>Demo. Not valid at any cafe.</small></span>";
  }
  // The pass itself: a card you tap to turn over
  function card(p, sample){
    var kind = p ? p.plan : sample || chosen, pl = PLANS[kind] || PLANS.ten, u = currentUser();
    var till = fromIso(p ? p.start : iso(new Date())); till.setDate(till.getDate() + DAYS - 1);
    var state = !p ? pl.name + ", " + rupees(pl.price) : finished(p) ? "Finished" : p.plan === "daily" ? pl.name : count(left(p), "coffee", "coffees") + " left";
    return '<button type="button" class="cp-flip' + (kind === "daily" ? " cp-daily" : "") + '" aria-pressed="false" aria-label="Brew Pass demo card. ' + esc(state) + '. Turn it over."><span class="cp-turn">' +
      '<span class="cp-card cp-front">' + SCENE +
        '<span class="cp-card-top"><span class="cp-maker">Cr<i>e</i>ma</span><span>Demo</span></span>' +
        '<span class="cp-card-mid">' + NAME + '<span class="cp-card-price">' + esc(state) + "</span>" + cupsLeft(p, pl) + "</span>" +
        '<span class="cp-card-foot"><span>' + esc(u ? u.name : "Your name") + "</span><span>Till " + pretty(iso(till), { day: "numeric", month: "short" }) + "</span></span></span>" +
      '<span class="cp-card cp-back">' + backOf(p) + "</span></span></button><p class=\"cp-hint\">Tap the pass to turn it over</p>";
  }
  function startView(){
    var cities = CITY_LIST.map(function(c){ return c.city; }).sort(), now = lastCity();
    return '<div class="cp-intro"><div><h1>' + NAME + '</h1><p class="cp-tag">One pass. Coffee at cafes across your city.</p>' +
        '<p class="cp-lead">You pay Crema once. Then you walk into any cafe on the pass, show one code and get your coffee without paying there. Crema pays the cafe.</p>' +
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
        '<p class="cp-lead">' + (t ? "You had today's coffee at " + esc(cafe(t.cafe).name) + (left(p) > 0 ? ". You can have the next one tomorrow." : ". It was the last one on this pass.") : "Pick the cafe you’re in. Your code opens, and that’s all you show.") + "</p>" +
        '<div class="row">' + (t ? '<button type="button" class="btn btn-primary" data-cp="skip">Skip to tomorrow</button>' : '<button type="button" class="btn btn-primary" data-cp="pick">Get today’s code</button><button type="button" class="btn btn-ghost" data-cp="skip">Skip today</button>') +
        '<button type="button" class="btn btn-ghost" data-cp="end">End the demo</button></div></div></div>' +
      (t ? "" : '<section class="cp-block" aria-labelledby="cpCafes"><h2 id="cpCafes">Where to today?</h2><p class="muted">Tap a cafe to open your code there. These ones are made up.</p><div class="cp-cafes">' +
        SAMPLE_CAFES.map(function(c){
          var been = p.log.filter(function(x){ return x.cafe === c.id; }).length;
          return '<button type="button" class="tile cp-cafe mood-' + c.art + '" data-use="' + c.id + '">' + '<span class="cp-window">' + TABLES[c.art] + "</span><span><b>" + esc(c.name) + "</b><small>" + esc(c.note) + "</small><em>" + (been ? "Been " + (been === 1 ? "once" : been + " times") : "New to you") + "</em></span></button>";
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

  /* ---------- What it is, for someone seeing it the first time ---------- */
  var STEPS = [
    { art: "budget", title: "Get your pass", text: "Ten coffees or one every day, paid for in one go for 30 days." },
    { art: "aesthetic", title: "Pick a cafe", text: "Tap the cafe you’re in and show the code. They scan it." },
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
      list(["Ten coffees, or one every day for 30 days", "One code to show at the counter", "A stamp for every new cafe you try", "A separate app where cafes scan and get paid"]) + "</div><div><h3>What it could become</h3>" +
      list(["Gift a pass to a friend", "Bring someone along and use two coffees", "One pass that works when you travel", "Tastings and early mornings for pass holders"]) + "</div></div></section>";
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

  /* ---------- Using today's coffee: the code opens in js/counter.js ---------- */
  function useAt(id){
    var c = cafe(id), p = load(); if (!c || !p || todays(p) || finished(p)) return;
    counter.open({ cafe: id, name: c.name, use: "pass", gets: "One Brew Pass coffee", left: left(p) - 1, day: iso(dayOf(p)) });
  }
  counter.onConfirm.pass = function(code){
    var p = load();
    // One a day, even with two tabs open or if midnight passed while the code was showing.
    if (!p || todays(p) || finished(p) || code.day !== iso(dayOf(p))) { render(); toast("That code no longer works. Open a new one."); return; }
    var before = p.log.slice(); p.log.push({ day: code.day, cafe: code.cafe }); save(p);
    render(); window.scrollTo({ top: 0, behavior: "smooth" });
    if (!(typeof tenCups !== "undefined" && tenCups.cheer(before, p.log))) toast("Confirmed. Enjoy your coffee.");
  };

  /* ---------- Page ---------- */
  function render(){
    var box = $("#passBody"); if (!box) return;
    var p = load();
    box.innerHTML = p ? passView(p) : startView();
    if ($("#cpCity")) fancySelect($("#cpCity"), { className: "cdrop--field", search: "Search cities" });
    paintCalc();
  }
  function bind(){
    var page = $("#page-pass"); if (!page) return;
    page.addEventListener("submit", function(e){
      if (e.target.id === "cpInterest") sendInterest(e);
      if (e.target.id === "cpStart") {
        e.preventDefault();
        save({ plan: chosen, city: $("#cpCity").value, start: iso(new Date()), skip: 0, log: [] });
        render(); window.scrollTo(0, 0); toast("Demo pass started. Nothing was charged.");
      }
    });
    page.addEventListener("input", function(e){
      var v = Number(e.target.value), map = { cpPrice: [calc, "price"], cpWeek: [calc, "perWeek"] }[e.target.id];
      if (map) { map[0][map[1]] = v; paintCalc(); }
    });
    page.addEventListener("change", function(e){
      if (e.target.name === "cpPlan") { chosen = e.target.value; $("#cpCard").innerHTML = card(null); }
    });
    page.addEventListener("click", function(e){
      var use = e.target.closest("[data-use]"), act = e.target.closest("[data-cp]"), p = load();
      if (use) { useAt(use.dataset.use); return; }
      if (!act || !p) return;
      if (act.dataset.cp === "pick") { $("#cpCafes").scrollIntoView({ behavior: "smooth" }); return; }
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
