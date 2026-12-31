/* ==========================================================================
   Crema · idea-around.js  ·  "Around your cup" (an idea to try)
   One hot cup on the home page. Its steam winds past four things, and each opens
   a part of Crema.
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
  // The scene is drawn twice: across for wide screens, upwards for phones
  // The mask is what makes the steam rise: js/motion.js uncovers it as you scroll
  const steam = (d, id) =>
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="-60" y="-60" width="1300" height="920"><path class="ar-rise" pathLength="1" d="${d}"/></mask><g mask="url(#${id})"><path class="ar-steam" d="${d}"/><path class="ar-drift" d="${d}"/></g>`;
  const cup = (x, y, size) => `<g class="ar-mugs" transform="translate(${x} ${y}) scale(${size})">
      <path class="ar-mug-line" d="M206 60h20a44 44 0 0 1 0 88h-36"/><path class="ar-mug" d="M0 28H214V96a107 107 0 0 1-214 0Z"/>
      <ellipse class="ar-rim" cx="107" cy="28" rx="107" ry="18"/><ellipse cx="107" cy="30" rx="94" ry="12.5" fill="#c9a98d"/>
      <path d="M107 158c-26-18-36-30-36-44a18 18 0 0 1 36-5 18 18 0 0 1 36 5c0 14-10 26-36 44Z" fill="${C.gold}"/>
      <path d="M-32 200H246Q228 228 196 228H18Q-14 228-32 200Z" fill="${C.rose}"/></g>`;
  const SCENE = `<svg class="ar-wide" viewBox="0 0 1180 470" aria-hidden="true">${steam("M150 262C70 190 210 160 150 96S260 10 345 80 490 300 590 300 670 110 770 110 880 300 1050 300", "arWide")}${cup(44, 250, 0.86)}</svg>
    <svg class="ar-tall" viewBox="0 0 358 790" aria-hidden="true">${steam("M150 640C90 590 250 570 262 520S96 430 96 380 262 300 262 235 96 170 96 80", "arTall")}${cup(88, 640, 0.62)}</svg>`;

  // An entry without a `when`, or whose `when` is true, gets a place along the steam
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
    <div class="ar-scene">${SCENE}${THINGS.map((t, i) => `<button type="button" class="ar-thing" data-thing="${i}"><i class="ar-coaster">${DRAWINGS[t.art]}</i><span class="ar-words"><b>${t.title}</b><small>${t.line}</small></span></button>`).join("")}</div>
    ${typeof tableTalk !== "undefined" ? '<p class="ar-ask">Coffee’s on its way? <button type="button" class="linklike" data-talk>Take a question for the table</button></p>' : ""}`;

  section.addEventListener("click", e => {
    if (e.target.closest("[data-talk]")) tableTalk.open();
    const b = e.target.closest("[data-thing]");
    if (b) THINGS[b.dataset.thing].go();
  });
  // The steam only drifts while it can be seen
  if ("IntersectionObserver" in window)
    new IntersectionObserver(seen => section.classList.toggle("ar-hot", seen[0].isIntersecting)).observe(section);
  $("#search").after(section);
  motion.steam(section);
})();
