/* ==========================================================================
   Crema · finder.js
   The search box on the home page. Type a city, a cafe, an area or a dish and
   it answers as you type. Empty, it offers the cafes you looked at last.
   Arrow keys move, Enter opens, Escape closes.
   ========================================================================== */

const finder = (() => {
  const RECENT_MAX = 5;
  let results = []; // what's on screen: { type, city, cafe }
  let picked = -1; // which row the arrow keys are on

  /* ---------- Recently opened cafes (openCafe in drawer.js calls remember) ---------- */
  function remember(id) {
    const ids = store.get("recent", []).filter(x => x !== id);
    store.set("recent", [id, ...ids].slice(0, RECENT_MAX));
  }

  /* ---------- Matching ---------- */
  // "café Mondégar" and "cafe mondegar" should find each other
  const plain = text =>
    String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  // Higher is better: starts with it, then a word starts with it, then it's in there somewhere
  function score(text, query) {
    const t = plain(text);
    if (t.startsWith(query)) return 3;
    if (t.includes(" " + query)) return 2;
    return t.includes(query) ? 1 : 0;
  }

  // Your words underlined where they were found. Accents are ignored, as in the search.
  function marked(text, query) {
    const q = plain(query).trim();
    const at = q ? plain(text).indexOf(q) : -1;
    if (at < 0) return esc(text);
    const from = [...text].reduce((m, ch, i) => m.concat(Array(plain(ch).length).fill(i)), []);
    const letters = [...text];
    const a = from[at], b = from[at + q.length - 1] + 1;
    return esc(letters.slice(0, a).join("")) + "<mark>" + esc(letters.slice(a, b).join("")) + "</mark>" + esc(letters.slice(b).join(""));
  }

  function search(text) {
    const query = plain(text).trim();
    const here = lastCity();

    const cities = CITY_LIST.map(c => ({ c, s: Math.max(score(c.city, query), score(c.state, query) - 1) }))
      .filter(x => x.s > 0)
      .sort((a, b) => b.s - a.s || cafesIn(b.c.city).length - cafesIn(a.c.city).length)
      .slice(0, 4)
      .map(x => ({ type: "city", city: x.c.city, state: x.c.state }));

    const cafes = CAFES.map(cafe => {
      const byName = score(cafe.name, query) * 10;
      const dish = (cafe.dishes || []).find(d => score(d, query) > 0);
      const byDish = dish ? score(dish, query) * 6 : 0;
      const byArea = score(cafe.area, query) * 5;
      const best = Math.max(byName, byDish, byArea);
      // All else equal, a cafe in your own city comes first
      return { cafe, dish: best === byDish ? dish : "", s: best && best + (cafe.city === here ? 4 : 0) };
    })
      .filter(x => x.s > 0)
      .sort((a, b) => b.s - a.s || rankOf(b.cafe) - rankOf(a.cafe))
      .slice(0, 7)
      .map(x => ({ type: "cafe", cafe: x.cafe, dish: x.dish }));

    return [...cities, ...cafes];
  }

  /* ---------- Drawing the list ---------- */
  function rowHtml(r, i, query, id = "finder-") {
    const isCity = r.type === "city";
    const title = isCity ? r.city : r.cafe.name;
    const where = isCity ? r.state : `${r.cafe.area}, ${r.cafe.city}`;
    const detail = r.dish ? `${marked(r.dish, query)} at ${esc(where)}` : marked(where, query);
    const side = isCity ? plural(cafesIn(r.city).length, "cafe") : `★ ${ratingLabel(r.cafe)}`;
    return `
      <div class="finder-item" role="option" id="${id}${i}" data-i="${i}" aria-selected="${i === picked}">
        ${LI(isCity ? "pin" : "cup")}
        <span><b>${marked(title, query)}</b><small>${detail}</small></span>
        <em>${esc(side)}</em>
      </div>`;
  }

  function draw() {
    const input = $("#finderInput");
    const list = $("#finderList");
    const query = input.value.trim();
    const recent = store.get("recent", []).map(cafeById).filter(Boolean);

    results = query ? search(query) : recent.map(cafe => ({ type: "cafe", cafe }));
    if (picked >= results.length) picked = -1;

    let html = "";
    let group = "";
    results.forEach((r, i) => {
      const heading = !query ? "You looked at these" : r.type === "city" ? "Cities" : "Cafes";
      if (heading !== group) html += `<p class="finder-group" role="presentation">${(group = heading)}</p>`;
      html += rowHtml(r, i, query);
    });
    if (query && !results.length) {
      html = `<p class="finder-none">Nothing called “${esc(query)}” yet. Try a shorter word, or
        <a href="#/favourites" data-suggest>tell us about it</a> and we’ll look it up.</p>`;
    }

    list.innerHTML = html;
    list.hidden = !html;
    input.setAttribute("aria-expanded", String(!list.hidden));
    markPicked();
  }

  function markPicked() {
    const input = $("#finderInput");
    $$("#finderList .finder-item").forEach((el, i) => {
      el.setAttribute("aria-selected", String(i === picked));
      if (i === picked) el.scrollIntoView({ block: "nearest" });
    });
    if (picked >= 0) input.setAttribute("aria-activedescendant", "finder-" + picked);
    else input.removeAttribute("aria-activedescendant");
  }

  function close() {
    $("#finderList").hidden = true;
    $("#finderInput").setAttribute("aria-expanded", "false");
    $("#finderInput").removeAttribute("aria-activedescendant");
    picked = -1;
  }

  function open(result) {
    if (!result) return;
    close();
    $("#finderInput").value = "";
    if (result.type === "city") goExplore(result.city, "all");
    else goExplore(result.cafe.city, "all", result.cafe.id);
  }

  // The link itself goes to the journal page; fill in the form that waits there
  function suggestThis(name) {
    setTimeout(() => {
      if ($("#helpCrema").hidden) return;
      $("#hcName").value = name;
      $("#helpCrema").scrollIntoView();
      $("#hcName").focus({ preventScroll: true });
    }, 100);
  }

  /* ---------- Wiring ---------- */
  function onKey(e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if ($("#finderList").hidden) draw();
      if (!results.length) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      picked = picked < 0 && step < 0 ? results.length - 1 : (picked + step + results.length) % results.length;
      markPicked();
    } else if (e.key === "Enter") {
      e.preventDefault();
      open(results[Math.max(picked, 0)]);
    } else if (e.key === "Escape") {
      close();
    }
  }

  function start() {
    const input = $("#finderInput");
    input.addEventListener("input", () => {
      picked = -1;
      draw();
    });
    input.addEventListener("focus", draw);
    input.addEventListener("keydown", onKey);
    // mousedown, not click: the input would lose focus and close the list first
    $("#finderList").addEventListener("mousedown", e => e.preventDefault());
    $("#finderList").addEventListener("click", e => {
      const row = e.target.closest("[data-i]");
      if (row) open(results[Number(row.dataset.i)]);
      else if (e.target.closest("[data-suggest]")) suggestThis(input.value.trim());
    });
    $("#finder").addEventListener("focusout", e => {
      if (!$("#finder").contains(e.relatedTarget)) close();
    });
  }

  return { start, remember, search, rowHtml };
})();

function focusFinder() {
  $("#search").scrollIntoView({ behavior: "smooth" });
  setTimeout(() => $("#finderInput").focus({ preventScroll: true }), 450);
}
