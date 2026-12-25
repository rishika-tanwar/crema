/* ==========================================================================
   Crema for Cafes · pages.js
   The four pages behind the counter: Counter, Log, Offers and Earnings.
   ========================================================================== */
const ICONS = {
  counter: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V5h4M16 5h4v4M20 15v4h-4M8 19H4v-4"/><path d="M8 12h8"/></svg>',
  log: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21Z"/><path d="M9.5 8h5M9.5 12h5"/></svg>',
  offers: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h18v3.5a1.5 1.5 0 0 0 0 3V17H3v-3.5a1.5 1.5 0 0 0 0-3Z"/><path d="M14 9.5v5"/></svg>',
  money: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h10M7 9h10M10 5a4 4 0 0 1 0 8H7l7 7"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  tick: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>',
  sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>'
};

/* ---------- The till roll: one day on a strip of receipt paper ---------- */
function tillRoll(day, list, { newest = false, title } = {}) {
  const lines = newest ? list.slice().reverse() : list;
  return `<div class="roll"><b class="roll-name">${esc(cafe().name)}</b><p>${title || sayDay(day)}, sample</p>` +
    (lines.length ? `<ul>${lines.map(x => `<li${x.at === justAdded ? ' class="fresh"' : ""}><span>${sayTime(x.at)}</span><b>${esc(x.name)}<small>${esc(x.what)}${x.first ? ", first visit" : ""}</small></b><em>${x.pay ? "+" + rupees(x.pay) : "Offer used"}</em></li>`).join("")}</ul>`
      : '<p class="roll-empty">Nothing here yet.</p>') +
    `<p class="roll-total"><span>${plural(list.length, "guest")}</span><b>${rupees(earned(list))}</b></p>${list.length ? `<p class="roll-end">${earned(list) ? "Crema pays you this" : "They paid you directly"}</p>` : ""}</div>`;
}
let justAdded = 0;

/* ---------- Counter ---------- */
function counterPage() {
  const o = offerOf();
  return `<div class="counter"><section class="scan" aria-labelledby="scanTitle">
      <h1 id="scanTitle">Scan a guest’s code</h1>
      <div class="finder" id="finder"><button type="button" class="finder-go" id="scanGo"><span class="finder-cup">${TABLES.coffee}</span><span class="btn btn-cream">Open the camera</span></button></div>
      <p class="scan-note" id="scanNote" role="status"></p>
      <form class="typed" id="typed"><label for="number">Or type the six digits under the code</label><div><input id="number" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000 000"><button class="btn btn-outline" type="submit">Check</button></div></form>
    </section>
    <div class="counter-side"><section aria-label="Today so far" id="todayRoll">${tillRoll(new Date(), onDay(new Date()), { newest: true, title: "Today so far" })}</section>
      <section class="pretend" aria-labelledby="pretendTitle"><h2 id="pretendTitle">No guest around?</h2><p>Try a pretend one.</p><div class="row"><button type="button" class="btn btn-ghost" data-pretend="pass">Asha, Brew Pass</button>${o ? `<button type="button" class="btn btn-ghost" data-pretend="${esc(o.id)}">Rohan, ${esc(offerWords(o).tag)}</button>` : ""}</div></section>
      <section class="join"><h2>Like how this works?</h2><button type="button" class="btn btn-primary" data-window="join">I’d join</button></section></div></div>`;
}

/* ---------- Log ----------
   Each guest is a saucer on that day's stack. Tap a day to see its till roll. */
let logDay = 0, logShow = "all"; // days ago; all, pass or offer
function logPage() {
  const today = midnight(), shown = x => logShow === "all" || x.use === logShow;
  const week = Array.from({ length: 7 }, (_, i) => { const d = addDays(today, i - 6); return { d, ago: 6 - i, list: onDay(d).filter(shown) }; });
  const picked = week[6 - logDay], all = week.flatMap(w => w.list);
  return `<div class="page-head"><h1>Your log</h1><p class="lead">${plural(all.length, "guest")} in the last seven days. ${all.filter(x => x.first).length} came for the first time.</p></div>
    <div class="log"><section aria-label="The last seven days">
      <div class="seg" role="group" aria-label="Show">${[["all", "Everyone"], ["pass", "Brew Pass", "s-pass"], ["offer", "Your offer", "s-offer"]].map(([k, t, s]) => `<button type="button" data-show="${k}" aria-pressed="${logShow === k}">${s ? `<i class="${s}"></i>` : ""}${t}</button>`).join("")}</div>
      <div class="stacks">${week.map(w => `<button type="button" data-ago="${w.ago}" aria-pressed="${w.ago === logDay}" aria-label="${sayDay(w.d)}, ${plural(w.list.length, "guest")}, ${rupees(earned(w.list))}"><b>${w.list.length}</b><span class="stack">${w.list.slice().sort((a, b) => a.use === b.use ? 0 : a.use === "offer" ? -1 : 1).map(x => `<i class="s-${x.use}"></i>`).join("")}</span><span>${w.ago ? sayDay(w.d, { weekday: "short" }) : "Today"}</span><small>${w.d.getDate()}</small></button>`).join("")}</div>
      <p class="small">One saucer for each guest. Tap a day to open it.</p></section>
      <section aria-live="polite">${tillRoll(picked.d, picked.list)}</section></div>`;
}

/* ---------- Offers ---------- */
let editing = null; // the offer being written, or null
const FREE = ["Cookie", "Croissant", "Filter coffee", "Slice of cake"], TWO = ["Iced latte", "Cappuccino", "Any coffee", "Any dessert"];
const toggle = (id, on, label) => `<label class="switch"><input type="checkbox" role="switch" id="${id}"${on ? " checked" : ""} aria-label="${label}"><span>${on ? "On" : "Off"}</span></label>`;
function coupon(o) {
  const w = offerWords(o), c = cafe();
  return `<div class="coupon mood-${c.art}"><div><b>${esc(w.tag)}</b><p>${esc(w.what)}</p><small>${esc(w.when)}</small></div><span class="coupon-end">${TABLES[c.art]}</span></div>`;
}
function offersPage() {
  const c = cafe(), o = offerOf(), on = brewPassOn();
  return `<div class="page-head"><h1>What your guests get</h1><p class="lead">Two things, each with its own switch. That’s all there is to set up.</p></div>
    <div class="gets"><section class="get" aria-labelledby="gpTitle"><div class="get-head"><h2 id="gpTitle" class="bp-name">Br<i>e</i>w Pass</h2>${toggle("passOn", on, "Brew Pass")}</div>
        <p>Guests pay Crema for a pass, then have their coffee here. <b>Crema pays you ${rupees(PAY_PER_CUP)} a cup.</b></p>
        <form id="poursForm" class="field"><label for="pours">Drinks that count</label><div class="with-btn"><input id="pours" maxlength="60" value="${esc(store.get("pours:" + c.id, c.pours))}"><button class="btn btn-ghost" type="submit">Save</button></div></form>
        ${on ? "" : '<p class="off-note">It’s off, so pass holders can’t use it here for now.</p>'}</section>
      <section class="get" aria-labelledby="goTitle"><div class="get-head"><h2 id="goTitle">Your offer</h2>${o && !editing ? toggle("offerOn", o.on, "Your offer") : ""}</div>
        ${editing ? offerForm() : o ? `<p>People see this in Crema while they choose where to go.</p>${coupon(o)}${o.on ? "" : '<p class="off-note">It’s off, so nobody sees it for now.</p>'}<button type="button" class="btn btn-ghost" id="editOffer">Change the offer</button>`
          : `<p>Give people a reason to pick you, or to come when it’s quiet. The first month is free.</p><button type="button" class="btn btn-primary" id="editOffer">Make an offer</button>`}</section></div>`;
}
const chips = (name, list, value) => `<div class="chips">${list.map(([v, t]) => `<label><input type="radio" name="${name}" value="${esc(v)}"${String(v) === String(value) ? " checked" : ""}><span>${esc(t)}</span></label>`).join("")}</div>`;
function offerForm() {
  const e = editing, named = l => l.map(x => [x, x]);
  const what = e.kind === "off" ? ["How much?", [10, 15, 20, 25].map(n => [n, n + "%"])] : e.kind === "free" ? ["What’s free with a coffee?", named(FREE)] : ["Two of what, for the price of one?", named(TWO)];
  return `<form id="offerForm"><fieldset><legend>What do they get?</legend>${chips("kind", [["off", "Money off"], ["free", "Something free"], ["two", "Two for one"]], e.kind)}</fieldset>
    <fieldset><legend>${what[0]}</legend>${chips("value", what[1], e.value)}</fieldset>
    <fieldset><legend>Which days?</legend>${chips("days", Object.entries(DAYS).map(([k, d]) => [k, d.name]), e.days)}</fieldset>
    <fieldset><legend>What time?</legend>${chips("hours", Object.entries(HOURS).map(([k, h]) => [k, h.name]), e.hours)}</fieldset>
    <p class="field-label">What guests will see</p>${coupon(e)}
    <div class="row"><button class="btn btn-primary" type="submit">Put it up</button><button class="btn btn-ghost" type="button" id="cancelOffer">Cancel</button></div></form>`;
}

/* ---------- Earnings ---------- */
function moneyPage() {
  const start = monday(new Date()), next = addDays(start, 7), now = between(start, next), n = cups(now);
  const past = [1, 2, 3, 4].map(i => { const a = addDays(start, -7 * i), l = between(a, addDays(a, 7)); return { a, n: cups(l), sum: earned(l) }; });
  const four = between(addDays(start, -28), next), offers = four.filter(x => x.use === "offer").length, fresh = new Set(four.filter(x => x.first).map(x => x.name)).size;
  const short = { day: "numeric", month: "short" };
  return `<div class="page-head"><h1>What Crema would pay you</h1><p class="lead">These are sample numbers, so you can see how it would look. Nobody has been paid.</p></div>
    <div class="money"><section class="owed" aria-label="This week"><p>This week so far</p><b>${rupees(earned(now))}</b><p>${plural(n, "Brew Pass coffee")} at ${rupees(PAY_PER_CUP)} each</p><p class="owed-when">It would reach your bank on ${sayDay(next)}</p></section>
      <section aria-labelledby="pastTitle"><h2 id="pastTitle">Earlier weeks</h2><ul class="past">${past.map(p => `<li><span>${sayDay(p.a, short)} to ${sayDay(addDays(p.a, 6), short)}</span><small>${plural(p.n, "coffee")}</small><b>${rupees(p.sum)}</b><em>Sample</em></li>`).join("")}</ul></section></div>
    <section class="block" aria-labelledby="alsoTitle"><h2 id="alsoTitle">What else Crema could bring you</h2><p class="small">Sample numbers since ${sayDay(addDays(start, -28), short)}</p>
      <ul class="also"><li><b>${fresh}</b><span>people who had never been here before</span></li><li><b>${offers}</b><span>${offerOf() ? "guests used your offer, and paid you directly" : "guests came for an offer. You don’t have one up yet"}</span></li><li><b>${rupees(0)}</b><span>paid to Crema. The app and Brew Pass are free, and so is your first month of offers</span></li></ul>
      <button type="button" class="btn btn-ghost" id="saveSheet">Save the log as a spreadsheet</button></section>`;
}
function saveSheet() {
  const cell = s => { s = String(s); return '"' + (/^[=+\-@\t]/.test(s) ? "'" : "") + s.replace(/"/g, '""') + '"'; };
  const rows = [["Demo, made-up guests"], ["Date", "Time", "Guest", "What", "Crema pays (Rs)"], ...between(addDays(monday(new Date()), -28), addDays(new Date(), 1)).map(x => [isoDay(new Date(x.at)), sayTime(x.at), x.name, x.what, x.pay])];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map(r => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
  a.download = `crema-demo-log-${isoDay(new Date())}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
