/* ==========================================================================
   Crema · finder.js
   What a search finds: cities, cafes, areas and dishes, and the cafes you looked at last.
   The boxes you type in are ui/src/home.jsx and ui/src/search.jsx.
   ========================================================================== */

const finder = (() => {
  const RECENT_MAX = 5;

  /* ---------- Recently opened cafes (openCafe in drawer.js calls remember) ---------- */
  function remember(id) {
    const ids = store.get("recent", []).filter(x => x !== id);
    store.set("recent", [id, ...ids].slice(0, RECENT_MAX));
  }

  /* ---------- Matching ---------- */
  // "CAFÉ Mondégar's" and "cafe mondegars" should find each other: big or small letters,
  // accents, apostrophes and dashes make no difference
  const plain = text =>
    String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[-–—/]/g, " ")
      .replace(/[^\p{L}\p{N}\p{M}\s]/gu, "");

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
    const query = plain(text).trim().replace(/\s+/g, " ");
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

  // The link itself goes to the journal page; fill in the form that waits there
  function suggestThis(name) {
    setTimeout(() => {
      if ($("#helpCrema").hidden) return;
      $("#hcName").value = name;
      $("#helpCrema").scrollIntoView();
      $("#hcName").focus({ preventScroll: true });
    }, 100);
  }

  return { remember, search, marked, plain, suggestThis };
})();

function focusFinder() {
  $("#search").scrollIntoView({ behavior: "smooth", block: "center" });
  setTimeout(() => $("#finderInput").focus({ preventScroll: true }), 450);
}
