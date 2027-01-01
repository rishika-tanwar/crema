/* ==========================================================================
   Crema · quick.js
   Quick search: the magnifying glass in the top bar, or "/" or Ctrl+K from any
   page. Finds cafes, cities and dishes as you type, using the same search as the
   box on the home page (js/finder.js). Styles are in css/parts.css.
   ========================================================================== */
const quick = (() => {
  let box, input, list;
  let results = [];
  let picked = 0;
  let timer;

  function build() {
    box = document.createElement("dialog");
    box.className = "quick";
    box.setAttribute("aria-label", "Search Crema");
    box.innerHTML = `
      <div class="qk-card">
        <div class="qk-top">
          <svg class="li" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>
          <input type="text" role="combobox" autocomplete="off" spellcheck="false" enterkeyhint="go" aria-label="Search a cafe, a city or a dish"
            aria-controls="qkList" aria-expanded="true" aria-autocomplete="list" placeholder="Search a cafe, a city or a dish">
          <button type="button" class="qk-x" aria-label="Close search">${ICON.close}</button>
        </div>
        <div class="qk-list" id="qkList" role="listbox" aria-label="Search results"></div>
        <p class="qk-count" role="status"></p>
        <div class="qk-keys" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> to move</span><span><kbd>Enter</kbd> to open</span><span><kbd>Esc</kbd> to close</span></div>
      </div>`;
    document.body.append(box);
    input = $("input", box);
    list = $(".qk-list", box);

    input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(draw, 90);
    });
    input.addEventListener("keydown", onKey);
    list.addEventListener("pointermove", e => {
      const row = e.target.closest("[data-i]");
      if (row && Number(row.dataset.i) !== picked) mark(Number(row.dataset.i), false);
    });
    // mousedown, not click: keeps the cursor in the box
    list.addEventListener("mousedown", e => e.preventDefault());
    list.addEventListener("click", e => {
      const row = e.target.closest("[data-i]");
      if (row) go(results[Number(row.dataset.i)]);
    });
    $(".qk-x", box).onclick = () => box.close();
    box.addEventListener("click", e => e.target === box && box.close());
  }

  function draw() {
    clearTimeout(timer);
    const query = input.value.trim();
    picked = 0;
    if (query) results = finder.search(query);
    else {
      const recent = store.get("recent", []).map(cafeById).filter(Boolean).slice(0, 4);
      results = [
        ...recent.map(cafe => ({ type: "cafe", cafe })),
        ...TOP_CITIES.map(city => ({ type: "city", city, state: stateOf(city) }))
      ];
    }
    let group = "";
    list.innerHTML = results.map((r, i) => {
      const name = r.type === "city" ? "Cities" : query ? "Cafes" : "You looked at these";
      const head = name === group ? "" : `<p class="finder-group" role="presentation">${(group = name)}</p>`;
      return head + finder.rowHtml(r, i, query, "qk-");
    }).join("") || `<p class="finder-none">Nothing called “${esc(query)}” yet. Try a shorter word.</p>`;
    $(".qk-count", box).textContent = query ? plural(results.length, "result") : "";
    list.scrollTop = 0;
    mark(0, false);
  }

  function mark(i, follow) {
    picked = i;
    $$("[data-i]", list).forEach((row, n) => {
      row.setAttribute("aria-selected", String(n === i));
      if (n === i && follow) row.scrollIntoView({ block: "nearest" });
    });
    if (results.length) input.setAttribute("aria-activedescendant", "qk-" + i);
    else input.removeAttribute("aria-activedescendant");
  }

  function go(r) {
    if (!r) return;
    box.close();
    if (r.type === "city") goExplore(r.city, "all");
    else goExplore(r.cafe.city, "all", r.cafe.id);
  }

  function onKey(e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (results.length) mark((picked + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length, true);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (timer) draw(); // typed and pressed Enter at once: search first
      go(results[picked]);
    }
  }

  function open() {
    if ($("dialog[open]") || !$("#gate").hidden) return;
    if (!box) build();
    input.value = "";
    box.showModal();
    draw();
    input.focus();
  }

  function start() {
    $("#quickBtn").onclick = open;
    document.addEventListener("keydown", e => {
      const typing = e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
      const slash = e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey;
      const k = (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k";
      if (!slash && !k) return;
      e.preventDefault();
      open();
    });
  }

  return { start, open };
})();
