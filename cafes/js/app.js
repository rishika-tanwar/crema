/* ==========================================================================
   Crema for Cafes · app.js
   Moving between pages, checking a guest's code, and every tap.
   ========================================================================== */
const PAGES = {
  counter: { name: "Counter", html: counterPage },
  log: { name: "Log", html: logPage },
  offers: { name: "Offers", html: offersPage },
  money: { name: "Earnings", html: moneyPage }
};
let page = "", toastTimer = 0;
function toast(text) {
  const t = $("#toast"); t.textContent = text; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
}

/* ---------- Pages ---------- */
function draw() {
  scanner.stop();
  $("#main").innerHTML = page ? `<div class="page">${PAGES[page].html()}</div>` : welcomePage();
  $("#nav").hidden = $("#cafeBtn").hidden = !page;
  document.body.classList.toggle("inside", !!page);
  $("#nav").innerHTML = Object.entries(PAGES).map(([k, p]) => `<a href="#/${k}"${k === page ? ' aria-current="page"' : ""}>${ICONS[k]}<span>${p.name}</span></a>`).join("");
  $("#cafeBtn").innerHTML = `<span>${esc(cafe().name)}</span>${ICONS.down}`;
  $("#cafeBtn").setAttribute("aria-label", `${cafe().name}. Change the demo cafe`);
  paintSum();
}
function route() {
  const [name, ...rest] = location.hash.replace(/^#\/?/, "").split("/");
  if (name === "guest") {
    // The customer site can open this page as if the guest's code had just been scanned
    let text = ""; try { text = decodeURIComponent(rest.join("/")); } catch { /* not a code */ }
    const code = readCode(text);
    if (code) { code.real = true; store.set("cafe", code.cafe.id); }
    history.replaceState(null, "", "#/counter"); page = "counter"; draw(); check(code); return;
  }
  const before = page;
  page = PAGES[name] ? name : "";
  if (page !== "offers") editing = null;
  justAdded = 0;
  if ($("#guest").open) $("#guest").close();
  draw(); scrollTo(0, 0);
  document.title = (page ? PAGES[page].name + " · " : "") + "Crema for Cafes";
  if (before !== page) $("#main").focus({ preventScroll: true });
}

/* ---------- A guest's code ---------- */
let guest = null;
function sheet(html) {
  const d = $("#guest"); d.innerHTML = `<div class="modal-card">${html}</div>`; if (!d.open) d.showModal();
}
function sorry(title, text, more = "") {
  guest = null;
  sheet(`<h2 id="guestTitle">${title}</h2><p>${text}</p><div class="row">${more}<button type="button" class="btn ${more ? "btn-ghost" : "btn-primary"}" data-x>OK</button></div>`);
}
function check(code) {
  if (!code) return sorry("That code didn’t work", "Ask the guest to open their Crema code again, then scan it or type its six digits.");
  if (code.cafe.id !== cafe().id) return sorry(`This code is for ${esc(code.cafe.name)}`, `Ask ${code.name === "Guest" ? "the guest" : esc(code.name)} to pick ${esc(cafe().name)} in Crema and open their code again.`, `<button type="button" class="btn btn-primary" data-become="${code.cafe.id}">Demo: switch to that cafe</button>`);
  if (alreadyUsed(code.number)) return sorry("This code has been used", "It’s already in your log. Each code works once.");
  if (code.until && code.until < Date.now()) return sorry("This code has run out", "Codes last five minutes. Ask the guest to open a new one.");
  const pass = code.use === "pass", o = offerOf();
  if (pass && !brewPassOn()) return sorry("Brew Pass is off", "Turn it on under Offers to accept passes again.", '<a class="btn btn-primary" href="#/offers">Go to Offers</a>');
  if (!pass && !(o && o.on)) return sorry("Your offer is off", "Turn it on under Offers to accept it again.", '<a class="btn btn-primary" href="#/offers">Go to Offers</a>');
  const w = pass ? { what: "Brew Pass coffee", tag: "Brew Pass coffee" } : offerWords(o), late = !pass && !offerRunsNow(o);
  guest = { code, what: w.tag, pay: pass ? PAY_PER_CUP : 0 };
  sheet(`<p class="who">${code.name === "Guest" ? "Your guest gets" : `<b>${esc(code.name)}</b> gets`}</p><h2 id="guestTitle" class="gets-what">${esc(w.what)}</h2>
    <dl class="do">${pass ? `<div><dt>Pour</dt><dd>${esc(store.get("pours:" + cafe().id, cafe().pours))}</dd></div><div><dt>Guest pays</dt><dd>Nothing</dd></div><div><dt>Crema pays you</dt><dd>${rupees(PAY_PER_CUP)}</dd></div>` : `<div><dt>What to do</dt><dd>${esc(w.todo)}</dd></div>`}</dl>
    ${late ? `<p class="late">This offer is for ${esc(lower(w.when).replace("monday", "Monday"))}, so it isn’t running now. You can still say yes.</p>` : ""}
    <button type="button" class="btn btn-primary btn-big" id="confirm">${late ? "Confirm anyway" : "Confirm"}</button><button type="button" class="btn btn-ghost" data-x>Not now</button>`);
  $("#confirm").focus();
}
function confirmGuest() {
  if (!guest || alreadyUsed(guest.code.number)) return;
  const { code, what, pay } = guest, at = Date.now();
  addToLog({ at, name: code.name, use: code.use, what, pay, number: code.number });
  guest = null; justAdded = at; draw();
  sheet(`<span class="done">${ICONS.tick}</span><h2 id="guestTitle">Done${pay ? `. ${rupees(pay)} for you` : ""}</h2><p>${pay ? "Pour the coffee. It’s in your log, and Crema would pay you on Monday." : "It’s in your log. Your guest pays you as usual."}</p>
    <div class="row"><button type="button" class="btn btn-primary" data-x>Next guest</button><button type="button" class="btn btn-ghost" data-undo="${at}">Undo</button></div>
    <p class="small">Demo. No money moves.</p>`);
}

/* ---------- Camera ---------- */
async function openCamera() {
  const box = $("#finder"), note = $("#scanNote");
  box.innerHTML = '<video id="video" muted playsinline aria-label="Camera"></video><button type="button" class="btn btn-cream btn-sm" id="scanStop">Close the camera</button>';
  note.textContent = "Hold the guest’s code inside the frame.";
  try { await scanner.start($("#video"), text => { draw(); const c = readCode(text); if (c) c.real = true; check(c); }); }
  catch (e) {
    if (page !== "counter" || !$("#video")) return;
    draw(); $("#scanNote").textContent = e.name === "NotAllowedError" ? "The camera is blocked. Allow it for this site in your browser, or type the six digits below." : "No camera found here. Type the six digits below.";
  }
}

/* ---------- Choosing the demo cafe ---------- */
function openCafes() {
  const d = $("#cafes");
  d.innerHTML = `<div class="modal-card"><div class="modal-head"><h2 id="cafesTitle">Which demo cafe are you?</h2><button type="button" class="icon-btn" data-x aria-label="Close">${ICONS.close}</button></div><p class="muted">Your own cafe would be here. For now, try it as one of these made-up ones.</p>
    <ul class="cafe-list">${CAFES.map(c => `<li><button type="button" data-cafe="${c.id}"${c.id === cafe().id ? ' aria-current="true"' : ""}>${TABLES[c.art]}<span><b>${esc(c.name)}</b><small>${offerOf(c) ? "Brew Pass and an offer" : "Brew Pass"}</small></span></button></li>`).join("")}</ul>
    <button type="button" class="link" id="reset">Start the demo over</button></div>`;
  d.showModal();
}
function become(id) { store.set("cafe", id); editing = null; logDay = 0; justAdded = 0; logShow = "all"; draw(); }

/* ---------- Every tap ---------- */
document.addEventListener("click", e => {
  const hit = s => e.target.closest(s);
  let b;
  if (e.target.matches("dialog") || (b = hit("[data-x]"))) { (b || e.target).closest("dialog").close(); return; }
  if (hit("#scanGo")) openCamera();
  else if (hit("#scanStop")) draw();
  else if ((b = hit("[data-pretend]"))) check(readCode(pretendCode(b.dataset.pretend === "pass" ? "Asha" : "Rohan", b.dataset.pretend)));
  else if (hit("#confirm")) confirmGuest();
  else if ((b = hit("[data-undo]"))) { removeFromLog(Number(b.dataset.undo)); $("#guest").close(); draw(); toast("Taken back out of your log."); }
  else if ((b = hit("[data-become]"))) { $("#guest").close(); become(b.dataset.become); toast(`You’re now ${cafe().name}. Scan the code again.`); }
  else if (hit("#cafeBtn")) openCafes();
  else if ((b = hit("[data-cafe]"))) { $("#cafes").close(); become(b.dataset.cafe); }
  else if (hit("#reset")) { try { Object.keys(localStorage).filter(k => k.startsWith("cremaCafes.") && k !== "cremaCafes.theme").forEach(k => localStorage.removeItem(k)); } catch { /* nothing saved */ } logCache = null; $("#cafes").close(); become("s1"); toast("Fresh start."); }
  else if ((b = hit("[data-ago]"))) { logDay = Number(b.dataset.ago); draw(); $(`[data-ago="${logDay}"]`).focus(); }
  else if ((b = hit("[data-show]"))) { logShow = b.dataset.show; draw(); $(`[data-show="${logShow}"]`).focus(); }
  else if (hit("#editOffer")) { editing = { kind: "off", value: 10, days: "weekdays", hours: "quiet", on: true, id: "own-" + cafe().id, ...offerOf() }; draw(); $("#offerForm input:checked").focus(); }
  else if (hit("#cancelOffer")) { editing = null; draw(); $("#editOffer").focus(); }
  else if (hit("#saveSheet")) saveSheet();
  else if ((b = hit("[data-jump]"))) { e.preventDefault(); $("#" + b.dataset.jump).scrollIntoView(); }
  else if (hit("#themeBtn")) { store.set("theme", document.documentElement.dataset.theme === "dark" ? "light" : "dark"); theme(); }
});
document.addEventListener("submit", e => {
  e.preventDefault();
  if (e.target.id === "typed") { const v = $("#number").value; if (v.trim()) { const c = readNumber(v); if (c) c.real = true; check(c); } else notes.show($("#number"), "Type the six digits under the guest’s code"); }
  if (e.target.id === "poursForm") { const v = $("#pours").value.trim(); if (!v) return notes.show($("#pours"), "Say which drinks count, like any coffee"); store.set("pours:" + cafe().id, v); toast("Saved."); }
  if (e.target.id === "offerForm") { store.set("offer:" + cafe().id, { ...editing, on: true }); editing = null; draw(); toast("Your offer is up."); }
});
document.addEventListener("input", e => { if (e.target.id === "perDay") paintSum(); });
document.addEventListener("change", e => {
  const t = e.target;
  if (t.id === "passOn") { store.set("pass:" + cafe().id, t.checked); draw(); $("#passOn").focus(); }
  if (t.id === "offerOn") { store.set("offer:" + cafe().id, { ...offerOf(), on: t.checked }); draw(); $("#offerOn").focus(); }
  if (editing && t.closest("#offerForm")) {
    editing[t.name] = t.name === "value" && editing.kind === "off" ? Number(t.value) : t.value;
    if (t.name === "kind") editing.value = { off: 10, free: FREE[0], two: TWO[0] }[t.value];
    draw(); $(`#offerForm input[name="${t.name}"]:checked`).focus();
  }
});

function theme() {
  const dark = store.get("theme", "light") === "dark";
  if (dark) document.documentElement.dataset.theme = "dark"; else delete document.documentElement.dataset.theme;
  $("#themeBtn").innerHTML = dark ? ICONS.sun : ICONS.moon;
  $("#themeBtn").setAttribute("aria-label", dark ? "Switch to the light cream theme" : "Switch to candlelight");
  $('meta[name="theme-color"]').content = dark ? "#221813" : "#e6d6c0";
}
theme();
addEventListener("hashchange", route);
document.addEventListener("visibilitychange", () => { if (document.hidden && $("#video")) draw(); });
route();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
