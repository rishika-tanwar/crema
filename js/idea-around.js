/* ==========================================================================
   Crema · idea-around.js  ·  "Around your cup" (an idea to try)
   Four tiles on the home page around one big cup. Each opens a part of Crema.
   To remove it: delete this file, its <script> line in index.html and the
   "Around your cup" part of css/ideas.css.
   ========================================================================== */
(() => {
  const C = { milk: "#fbf3e7", cream: "#efe2d0", latte: "#cdb69b", biscuit: "#b3967a", cocoa: "#7d5f52", roast: "#5b3a2d", bean: "#2b1d16", leaf: "#566a4c", rose: "#a2525f", gold: "#d9b46f" };
  const box = (x, y, w, h, r, fill, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
  const line = (d, colour, width) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dot = (x, y, r, fill, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
  const shadow = 'opacity=".18" transform="translate(4 6)"';
  const art = (turn, inner) => `<svg viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(${turn} 60 60)">${inner}</g></svg>`;

  const map = "M14 32 44 22 76 32 106 22V90L76 100 44 90 14 100Z";
  const DRAWINGS = {
    map: art(-6, `<path d="${map}" fill="${C.bean}" ${shadow}/><path d="${map}" fill="${C.milk}"/><path d="M44 22 76 32V100L44 90Z" fill="${C.cream}"/>` +
      `<path d="M14 62 44 50 76 66 106 52V72L76 86 44 70 14 82Z" fill="#a9bb9c"/>` + line("M24 88Q40 58 60 62T90 44", C.cocoa, 3) +
      `<path d="M90 48c-9-9-11-13-11-18a11 11 0 0 1 22 0c0 5-2 9-11 18Z" fill="${C.rose}"/>` + dot(90, 30, 4, C.milk)),
    menu: art(7, box(26, 12, 68, 96, 5, C.bean, shadow) + box(26, 12, 68, 96, 5, C.roast) + box(32, 18, 56, 84, 3, C.milk) +
      `<path d="M48 30h20v7a10 10 0 0 1-20 0Z" fill="${C.cocoa}"/>` + line("M68 32h3a4 4 0 0 1 0 8h-4", C.cocoa, 2.5) +
      line("M40 60H64M40 70H60M40 80H66M40 90H56", C.latte, 3) + line("M74 60H80M74 70H80M74 80H80M74 90H80", C.rose, 3)),
    pass: art(-10, box(10, 30, 100, 62, 9, C.bean, shadow) + box(10, 30, 100, 62, 9, "#40503b") + box(14, 34, 92, 54, 6, "none", `stroke="${C.gold}" stroke-width="1.5"`) +
      [0, 1, 2, 3, 4].map(i => dot(26 + i * 12, 74, 4, i < 3 ? C.gold : "none", `stroke="${C.gold}" stroke-width="1.5"`)).join("") + line("M24 48H58M24 57H44", C.milk, 4) + box(80, 44, 18, 18, 3, C.milk) + box(84, 48, 5, 5, 1, C.bean) + box(91, 55, 4, 4, 1, C.bean)),
    book: art(9, box(24, 16, 68, 90, 6, C.bean, shadow) + box(24, 16, 68, 90, 6, C.rose) + box(24, 16, 12, 90, 5, "#7f3d49") + box(46, 32, 36, 24, 3, C.milk) + line("M52 40H76M52 48H68", C.latte, 3) +
      `<path d="M74 86h8v26l-4-5-4 5Z" fill="${C.gold}"/>` + line("M102 24V84", C.biscuit, 6) + `<path d="M99 84h6l-3 10Z" fill="${C.bean}"/>`)
  };
  // Everything stays put but the handle, which turns to what you point at
  const CUP = `<svg class="ar-cup" viewBox="14 14 272 272" aria-hidden="true">
      ${dot(150, 150, 122, C.bean, 'opacity=".18" transform="translate(6 10)"')}${dot(150, 150, 122, C.milk)}${dot(150, 150, 96, "none", `stroke="${C.latte}" stroke-width="2"`)}
      <g class="ar-handle">${box(206, 135, 74, 30, 15, C.cocoa)}${box(206, 138, 71, 24, 12, C.cream)}${box(226, 145, 38, 10, 5, C.latte)}</g>
      ${dot(150, 150, 78, C.cream)}${dot(150, 150, 68, "#8a6552")}
      <path d="M150 198C112 172 98 154 98 134a26 26 0 0 1 52-8 26 26 0 0 1 52 8c0 20-14 38-52 64Z" fill="${C.milk}"/>
      <path d="M150 180C126 162 115 150 115 136a16 16 0 0 1 35-4 16 16 0 0 1 35 4c0 14-11 26-35 44Z" fill="#c9a98d"/>
      <path d="M150 164C137 153 130 146 130 138a9 9 0 0 1 20-1 9 9 0 0 1 20 1c0 8-7 15-20 26Z" fill="${C.milk}"/></svg>`;

  // An entry without a `when`, or whose `when` is true, gets a tile
  const THINGS = [
    { art: "map", title: "Find a cafe", line: "Wherever you are", go: () => goExplore(lastCity(), "all") },
    { art: "menu", title: "What should I order?", line: "Three taps, one drink", go: () => orderHelp.open(), when: typeof orderHelp !== "undefined" },
    { art: "pass", title: "Brew Pass", line: "A demo to play with", go: () => (location.hash = "#/pass"), when: typeof coffeePass !== "undefined" },
    { art: "book", title: "Your cafe journal", line: "The places you loved", go: () => (location.hash = "#/favourites") }
  ].filter(t => t.when !== false);

  const section = document.createElement("section");
  section.className = "around reveal";
  section.setAttribute("aria-labelledby", "aroundTitle");
  section.innerHTML = `
    <div class="section-head"><h2 id="aroundTitle">Everything around your cup</h2><p>Four things to do while it’s hot.</p></div>
    <div class="ar-table"><span class="ar-cupspot">${CUP}</span>${THINGS.map((t, i) => `<button type="button" class="ar-thing" data-thing="${i}"><i class="ar-coaster">${DRAWINGS[t.art]}</i><span class="ar-words"><b>${t.title}</b><small>${t.line}</small></span></button>`).join("")}</div>
    ${typeof tableTalk !== "undefined" ? '<p class="ar-ask">Coffee’s on its way? <button type="button" class="linklike" data-talk>Take a question for the table</button></p>' : ""}`;

  // Turn the handle the short way round, wherever the thing sits on this screen
  const spot = section.querySelector(".ar-cupspot");
  let turn = -28;
  function pointAt(thing) {
    const middle = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const [cx, cy] = middle(spot);
    const [x, y] = middle(thing);
    const to = Math.atan2(y - cy, x - cx) * 180 / Math.PI;
    turn += ((to - turn) % 360 + 540) % 360 - 180;
    spot.style.setProperty("--turn", turn + "deg");
  }
  let touched = false;
  section.addEventListener("pointerover", e => {
    const b = e.target.closest("[data-thing]");
    if (b) pointAt(b);
  });
  section.addEventListener("focusin", e => {
    const b = e.target.closest("[data-thing]");
    if (b) pointAt(b);
  });
  section.addEventListener("pointerdown", e => (touched = e.pointerType === "touch"));
  section.addEventListener("click", e => {
    if (e.target.closest("[data-talk]")) tableTalk.open();
    const b = e.target.closest("[data-thing]");
    if (!b) return;
    pointAt(b);
    const go = THINGS[b.dataset.thing].go;
    // A finger can't hover, so let the handle turn before the page changes
    if (touched && !matchMedia("(prefers-reduced-motion: reduce)").matches) setTimeout(go, 480);
    else go();
    touched = false;
  });
  $("#search").after(section);
})();
