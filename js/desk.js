/* ==========================================================================
   Crema · desk.js
   Under the journal book, folded away until "Write this page" is pressed: a calendar of your
   cafe days to pick the day from, then the page to write.
     desk.render()        draws it (called with the journal page)
     desk.write(id)       opens it: with the calendar for a new page, or filled in for a cafe
   A finished page goes into the book, and the book turns to it.
   Styles are in css/desk.css.
   ========================================================================== */
const desk = (() => {
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const STARTS = ["The best thing about it was ", "We sat by ", "I'd go back for ", "It smelled of ", "Next time, "];
  let owner = "", month, day, cups = 0, photos = [], from = "", start = 0, up = false;

  const long = d => (d === iso(new Date()) ? "Today" : new Date(d + "T12:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }));

  function build(box, u) {
    owner = u.email;
    const now = new Date();
    month = new Date(now.getFullYear(), now.getMonth(), 1);
    day = iso(now);
    cups = 0;
    photos = [];
    box.innerHTML = `
      <form class="dk-form" id="dkForm" novalidate>
        <div class="dk-top"><h2 id="dkTitle">Write a page</h2>
          <button type="button" class="btn btn-ghost dk-open" id="dkOpen" aria-expanded="false" aria-controls="dkCal"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3v4.500M15.500 3v4.500"/></svg><span id="dkDay"></span></button>
          <button type="button" class="dk-turn" id="dkShut" aria-label="Close this page"><svg viewBox="0 0 24 24"><path d="m6.5 6.5 11 11m0-11-11 11"/></svg></button>
          <div class="dk-cal" id="dkCal" role="group" aria-label="Calendar" hidden>
            <div class="dk-month"><button type="button" class="dk-turn" id="dkBack" aria-label="Month before"><svg viewBox="0 0 24 24"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg></button>
              <h2 id="dkMonth" aria-live="polite"></h2>
              <button type="button" class="dk-turn" id="dkNext" aria-label="Next month"><svg viewBox="0 0 24 24"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg></button></div>
            <div class="dk-week" aria-hidden="true">${["M", "T", "W", "T", "F", "S", "S"].map(d => `<span>${d}</span>`).join("")}</div>
            <div class="dk-days" id="dkDays"></div>
            <p class="dk-sum" id="dkSum"></p>
          </div>
        </div>
        <div class="field"><span>Which cafe?</span><select id="dkCafe" aria-label="Which cafe?"></select><small class="field-error" role="alert" id="dkErr"></small></div>
        <div class="dk-two">
          <label class="field"><span>What did you have?</span><input id="dkHad" maxlength="60" autocomplete="off" placeholder="Cold coffee, two spoons"></label>
          <div class="dk-dishes" id="dkDishes"></div>
          <label class="field"><span>Who with?</span><input id="dkWith" maxlength="40" autocomplete="off" placeholder="Just me"></label>
        </div>
        <div class="dk-rate"><span id="dkRateName">How was it?</span><div class="dk-cups" role="radiogroup" aria-labelledby="dkRateName">${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" data-cup="${n}" aria-checked="false" aria-label="${n} of 5">${LI("cup")}</button>`).join("")}</div></div>
        <div class="field"><label for="dkNote">What do you want to remember?</label><textarea id="dkNote" rows="3" maxlength="500" placeholder="The window seat, the rain outside, that first sip…"></textarea>
          <button type="button" class="dk-start" id="dkStart">Give me a first line</button></div>
        <div class="dk-end">
          <label class="btn btn-ghost dk-photo"><input type="file" accept="image/*" multiple id="dkPhotos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><span id="dkPhotoSays">Add a photo</span></label>
          <button type="submit" class="btn btn-primary">Put it in the book</button>
        </div>
      </form>`;
    $("#dkCafe").innerHTML = '<option value="">Choose a cafe</option>';
    fillCafes(u);
    fancySelect($("#dkCafe"), { className: "cdrop--field", search: "Search cafes or cities" });
    $("#dkCafe").onchange = e => chosen(e.target.value);
    $("#dkOpen").onclick = () => peek($("#dkCal").hidden);
    box.onkeydown = e => {
      if (e.key !== "Escape" || $("#dkCal").hidden) return;
      peek(false);
      $("#dkOpen").focus();
    };
    $("#dkShut").onclick = () => {
      fold();
      $("#bkWrite").focus();
    };
    $("#dkBack").onclick = () => turn(-1);
    $("#dkNext").onclick = () => turn(1);
    $("#dkDays").onclick = e => {
      const b = e.target.closest("[data-day]");
      if (!b) return;
      peek(false);
      if (b.dataset.cafe && book.open(b.dataset.cafe)) return;
      day = b.dataset.day;
      calendar();
      $("#dkOpen").focus();
    };
    $("#dkDishes").onclick = e => {
      const b = e.target.closest("button");
      if (b) $("#dkHad").value = b.textContent, dishes();
    };
    $("#dkHad").oninput = dishes;
    $(".dk-cups").onclick = e => {
      const b = e.target.closest("[data-cup]");
      if (b) rate(+b.dataset.cup === cups ? 0 : +b.dataset.cup);
    };
    $("#dkStart").onclick = () => {
      const note = $("#dkNote"), old = STARTS.find(s => note.value === s);
      if (note.value && !old) note.value = note.value.trimEnd() + " " + STARTS[start++ % STARTS.length];
      else note.value = STARTS[start++ % STARTS.length];
      note.focus();
      note.setSelectionRange(note.value.length, note.value.length);
    };
    $("#dkPhotos").onchange = e => {
      photos = [...e.target.files].filter(f => /^image\//.test(f.type) && f.size <= 15 * 1024 * 1024).slice(0, MAX_PHOTOS);
      if (photos.length < e.target.files.length) toast("Only pictures under 15 MB can be added");
      $("#dkPhotoSays").textContent = photos.length ? `${plural(photos.length, "photo")} ready` : "Add a photo";
    };
    $("#dkForm").onsubmit = save;
  }
  // The city you're in first, then the rest
  function fillCafes(u) {
    const home = lastCity();
    if (from === home) return;
    from = home;
    const sel = $("#dkCafe"), was = sel.value;
    const list = CAFES.slice().sort((a, b) => (b.city === home) - (a.city === home) || a.city.localeCompare(b.city) || a.name.localeCompare(b.name));
    sel.innerHTML = '<option value="">Choose a cafe</option>' + list.map(c => `<option value="${c.id}">${esc(c.name)}, ${esc(c.city)}</option>`).join("");
    sel.value = was;
  }
  function rate(n) {
    cups = n;
    $$("[data-cup]").forEach(b => {
      b.classList.toggle("on", +b.dataset.cup <= n);
      b.setAttribute("aria-checked", +b.dataset.cup === n);
    });
  }
  function dishes() {
    const c = cafeById($("#dkCafe").value), had = $("#dkHad").value;
    $("#dkDishes").innerHTML = c ? c.dishes.filter(d => d !== had).map(d => `<button type="button">${esc(d)}</button>`).join("") : "";
  }
  // A cafe that has a page already: carry on with that page
  function chosen(id) {
    const u = currentUser(), m = id && u ? memoryOf(u, id) : null, old = !!m && m.visited;
    $("#dkErr").textContent = "";
    $("#dkTitle").textContent = old ? "Change this page" : "Write a page";
    if (old) {
      $("#dkHad").value = m.had || "";
      $("#dkWith").value = m.with || "";
      $("#dkNote").value = m.note || "";
      rate(m.rating || 0);
      if (m.date) show(m.date);
    }
    dishes();
  }
  function show(d) {
    day = d;
    month = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, 1);
    calendar();
  }
  // The calendar stays folded away until its button is pressed
  function peek(on) {
    $("#dkCal").hidden = !on;
    $("#dkOpen").setAttribute("aria-expanded", on);
    if (on) document.addEventListener("pointerdown", away);
    else document.removeEventListener("pointerdown", away);
  }
  function away(e) {
    if (!e.target.closest("#dkCal, #dkOpen")) peek(false);
  }
  function turn(by) {
    month = new Date(month.getFullYear(), month.getMonth() + by, 1);
    calendar();
  }
  function calendar() {
    const u = currentUser();
    if (!u) return;
    const y = month.getFullYear(), m = month.getMonth(), today = iso(new Date()), went = {};
    visitedList(u).forEach(x => { if (x.mem.date) (went[x.mem.date] = went[x.mem.date] || []).push(x.cafe); });
    $("#dkMonth").textContent = month.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    $("#dkNext").disabled = iso(new Date(y, m + 1, 1)) > today;
    let html = "<i></i>".repeat((new Date(y, m, 1).getDay() + 6) % 7), n = 0;
    for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
      const key = iso(new Date(y, m, d)), cafes = went[key];
      if (cafes) n += cafes.length;
      html += `<button type="button" data-day="${key}" class="${cafes ? "went" : ""}${key === day ? " on" : ""}"${cafes ? ` data-cafe="${cafes[0].id}"` : ""}${key > today ? " disabled" : ""} aria-label="${d} ${month.toLocaleDateString("en-IN", { month: "long" })}${cafes ? ", " + esc(cafes.map(c => c.name).join(", ")) : ""}"${key === day ? ' aria-pressed="true"' : ""}>${cafes ? LI("cup") : d}</button>`;
    }
    $("#dkDays").innerHTML = html;
    $("#dkSum").textContent = n ? `${plural(n, "cafe visit")} this month. Tap a cup to open its page.` : "Tap the day you went. It gets a cup once its page is written.";
    $("#dkDay").textContent = long(day);
  }

  async function save(e) {
    e.preventDefault();
    const u = currentUser(), id = $("#dkCafe").value, form = $("#dkForm");
    if (!u || form.dataset.busy) return;
    if (!id) {
      $("#dkErr").textContent = "Pick the cafe this page is about";
      return void $("#dkForm .cdrop-btn").focus();
    }
    form.dataset.busy = 1;
    const had = $("#dkHad").value.trim(), who = $("#dkWith").value.trim(), note = $("#dkNote").value.trim();
    saveMemory(id, { visited: true, date: day, rating: cups, note, had, with: who });
    if (!isFav(id)) toggleFav(id);
    let failed = false;
    try {
      const have = (await photoDB.list(u.email)).filter(p => p.owner === ownerKey(u, id)).length;
      for (const f of photos.slice(0, Math.max(0, MAX_PHOTOS - have)))
        await photoDB.add({ owner: ownerKey(u, id), data: await compressImage(f), added: new Date().toISOString() });
    } catch (err) {
      failed = true;
    }
    delete form.dataset.busy;
    clear();
    fold();
    renderFavourites();
    book.open(id);
    toast(failed ? "Your page is in the book, but the photo couldn't be saved" : "Your page is in the book");
  }

  function clear() {
    $("#dkForm").reset();
    $("#dkCafe").value = "";
    $("#dkCafe").dispatchEvent(new Event("change"));
    photos = [];
    $("#dkPhotoSays").textContent = "Add a photo";
    rate(0);
    show(iso(new Date()));
  }
  function fold() {
    up = false;
    peek(false);
    $("#desk").hidden = true;
  }

  function render() {
    const box = $("#desk"), u = currentUser(), here = !!u && journalTab === "book";
    box.hidden = !here || !up;
    if (!here) return void (up && fold()); // another tab was opened
    if (owner !== u.email || !box.firstElementChild) (from = ""), build(box, u);
    fillCafes(u);
    calendar();
  }
  function write(id) {
    up = true;
    render();
    if (id) {
      $("#dkCafe").value = id;
      $("#dkCafe").dispatchEvent(new Event("change"));
    } else if ($("#dkTitle").textContent !== "Write a page") clear();
    peek(!id); // a new page starts with its day
    $("#desk").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    (id ? $("#dkNote") : $("#dkDays .on") || $("#dkOpen")).focus({ preventScroll: true });
  }
  addEventListener("hashchange", () => up && currentPage() !== "favourites" && fold());
  return { render, write };
})();
