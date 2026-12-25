/* ==========================================================================
   Crema · features.js
   Line icons, mood finder and open-now
   ========================================================================== */

/* =================== Extras: moods, open now, passport, sounds, share card, theme =================== */

/* Clean line icons (used instead of emoji) */
var LI = (function () {
  var P = {
    chat: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19.2L4 20Z"/>',
    heart:
      '<path d="M12 19.5s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.4-7.5 10-7.5 10Z"/>',
    candle:
      '<path d="M12 3c1.6 1.8 2 3 0 4.6C10 6 10.4 4.8 12 3Z"/><rect x="9" y="9" width="6" height="11" rx="1.5"/><path d="M6 20h12"/>',
    laptop: '<rect x="4.5" y="5" width="15" height="10" rx="1.5"/><path d="M2.5 19h19M10 17.5h4"/>',
    sunset:
      '<path d="M3 17h18M6 21h12"/><path d="M7 17a5 5 0 0 1 10 0"/><path d="M12 4v3M4.9 8.9l1.6 1.6M19.1 8.9l-1.6 1.6"/>',
    cake: '<path d="M4 20h16M5 20v-7h14v7"/><path d="M5 15.5c1.5 1 2.8 1 4 0s2.6-1 4 0 2.6 1 4 0 1.5-.6 2 0"/><path d="M12 13V9.5M12 6.5c.9.9.9 1.9 0 3-.9-1.1-.9-2.1 0-3Z"/>',
    columns: '<path d="M3 9 12 4l9 5H3Z"/><path d="M5 9v9M9.6 9v9M14.4 9v9M19 9v9M3 20h18"/>',
    bean: '<ellipse cx="12" cy="12" rx="6" ry="8.5" transform="rotate(35 12 12)"/><path d="M8.2 17.4c2.6-2 4.8-7.2 7.6-10.8"/>',
    leaf: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14Z"/><path d="M5 19 13 11"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M9.5 9h5M9.5 12h5M11 9c2.5 0 2.5 6 0 6l3.5 3"/>',
    cup: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9Z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M9 3.5c-.7.9-.7 1.6 0 2.5M12.5 3.5c-.7.9-.7 1.6 0 2.5"/>',
    repeat:
      '<path d="M17 3l3 3-3 3"/><path d="M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3"/><path d="M20 13v2a3 3 0 0 1-3 3H4"/>',
    map: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Z"/><path d="M9 4v14M15 6v14"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
    star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.4"/>',
    walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="m10 21 2-6-2-3 1-4 3 3 3 1M10 8l-3 2-1 3M12 15l3 2 1 4"/>',
    sort: '<path d="M4 7h16M7 12h10M10 17h4"/>',
    az: '<path d="M3.5 18 7 6l3.5 12M4.7 14h4.6M14 6h6l-6 12h6"/>',
    bookmark: '<path d="M6.5 4h11v16L12 16l-5.5 4V4Z"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
    out: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'
  };
  return function (n) {
    return '<svg class="li" viewBox="0 0 24 24" aria-hidden="true">' + P[n] + "</svg>";
  };
})();
/* ---------- Mood finder ---------- */
var MOODS = [
  { kind: "romantic", emoji: LI("candle"), title: "Cozy date", line: "Soft lights, slow evenings" },
  { kind: "work", emoji: LI("laptop"), title: "Work & wifi", line: "Good for settling in" },
  { kind: "rooftop", emoji: LI("sunset"), title: "Sunset rooftop", line: "Golden hour with a view" },
  { kind: "dessert", emoji: LI("cake"), title: "Sweet tooth", line: "Cakes, bakes and waffles" },
  { kind: "heritage", emoji: LI("columns"), title: "Old-world charm", line: "Cafes with a story" },
  { kind: "coffee", emoji: LI("bean"), title: "Coffee nerd", line: "Pour-overs and roasters" },
  { kind: "aesthetic", emoji: LI("leaf"), title: "Pretty interiors", line: "Made for your camera roll" },
  { kind: "budget", emoji: LI("coin"), title: "Easy on the wallet", line: "Big flavour, small bill" }
];
function buildMoods() {
  $("#moodGrid").innerHTML = MOODS.map(
    m => `
      <button type="button" class="tile mood mood-${m.kind}" data-mood="${m.kind}" aria-expanded="false">
        <b>${esc(m.title)}</b>
        <span class="mood-line">${esc(m.line)}</span>
        <small class="mood-count"></small>
        ${TABLES[m.kind]}
      </button>`
  ).join("");
  renderMoodCounts();

  $("#moodGrid").addEventListener("click", e => {
    const mood = e.target.closest("[data-mood]");
    const cafe = e.target.closest("[data-cafe]");
    const all = e.target.closest("[data-all]");
    if (mood) toggleMood(mood);
    else if (cafe) openCafe(cafe.dataset.cafe);
    else if (all) goExplore(all.dataset.city, all.dataset.all);
  });
  // The tray hangs under the tile's row, and rows change with the window
  addEventListener("resize", () => {
    const open = $("#moodGrid [aria-expanded=true]");
    if (open) hangTray(open, $(".mood-tray"));
  });
}

const moodCafes = (kind, city) =>
  CAFES.filter(c => c.kinds.includes(kind) && (!city || c.city === city)).sort((a, b) => rankOf(b) - rankOf(a));

function renderMoodCounts() {
  $("#moodsSub").textContent = `Tap a table to see our picks in ${lastCity()}.`;
  $$("#moodGrid [data-mood]").forEach(tile => {
    tile.querySelector(".mood-count").textContent = plural(moodCafes(tile.dataset.mood).length, "cafe");
  });
}

/* ---------- The tray: a mood's best cafes, under the tile you tapped ---------- */
function toggleMood(tile) {
  const mood = MOODS.find(m => m.kind === tile.dataset.mood);
  if (loginFirst(`the ${mood.title} picks open`, () => toggleMood(tile))) return;
  const wasOpen = tile.getAttribute("aria-expanded") === "true";
  closeMoods();
  if (wasOpen) return;

  tile.setAttribute("aria-expanded", "true");
  const tray = document.createElement("div");
  tray.className = `mood-tray mood-${tile.dataset.mood}`;
  tray.innerHTML = trayHtml(mood, lastCity());
  hangTray(tile, tray);
  realPhotos.hydrate(tray);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  tray.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
}

function closeMoods() {
  $$("#moodGrid [data-mood]").forEach(tile => tile.setAttribute("aria-expanded", "false"));
  $$("#moodGrid .mood-tray").forEach(tray => tray.remove());
}

// The mark a cup leaves on the table: two rings that don't quite close
const COFFEE_RING =
  '<svg viewBox="0 0 56 56" aria-hidden="true"><path d="M31 5.2A23 23 0 1 1 20.5 6.4"/><path class="thin" d="M36 10.8A19 19 0 1 1 14.5 14.8"/></svg>';

function trayHtml(mood, home) {
  // Nothing for this mood at home? Show the city that has the most.
  const count = city => moodCafes(mood.kind, city).length;
  const city = count(home) ? home : CITY_LIST.map(c => c.city).sort((a, b) => count(b) - count(a))[0];
  const cafes = moodCafes(mood.kind, city);
  return `
    <div class="tray-head">
      <h3>${esc(mood.title)} in ${esc(city)}</h3>
      ${city === home ? "" : `<p>Nothing like this in ${esc(home)} yet, so here's ${esc(city)}.</p>`}
      <button type="button" class="see-all" data-all="${mood.kind}" data-city="${esc(city)}">
        <span class="see-ring">${COFFEE_RING}${cafes.length}</span>
        ${cafes.length > 4 ? "See them all" : "On the map"}
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>
      </button>
    </div>
    <div class="cafe-tiles">${cafes.slice(0, 4).map(cafeTile).join("")}</div>`;
}

function hangTray(tile, tray) {
  const tiles = $$("#moodGrid [data-mood]");
  const columns = getComputedStyle($("#moodGrid")).gridTemplateColumns.split(" ").length;
  const rowEnd = Math.floor(tiles.indexOf(tile) / columns) * columns + columns - 1;
  tiles[Math.min(rowEnd, tiles.length - 1)].after(tray);
}

/* ---------- Open now ---------- */
function parseClock(t, fallbackMer) {
  var m = /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i.exec(t.trim());
  if (!m) return null;
  var h = +m[1] % 12,
    min = +(m[2] || 0),
    mer = (m[3] || fallbackMer || "").toUpperCase();
  if (mer === "PM") h += 12;
  return { mins: h * 60 + min, mer: mer };
}
// Turns "8 AM – 11 PM" or "6 AM – 12 PM, 3 – 7 PM" into minute ranges. null = unknown.
function hoursRanges(text) {
  if (/24 hours/i.test(text)) return [[0, 1440]];
  var out = [],
    parts = text.split(",");
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i].split(/\s*[–-]\s*/);
    if (p.length !== 2) return null;
    var close = parseClock(p[1]);
    if (!close) return null;
    var open = parseClock(p[0], close.mer);
    if (!open) return null;
    if (!/AM|PM/i.test(p[0]) && open.mins > close.mins) open = parseClock(p[0], "AM");
    var cm = close.mins === 0 ? 1440 : close.mins; // "12 AM" closing = midnight
    if (cm <= open.mins) {
      out.push([open.mins, 1440]);
      out.push([0, cm]);
    } else out.push([open.mins, cm]);
  }
  return out;
}
// Is the cafe open at this moment (or at `when`)? true, false, or null when we don't know.
function openStatus(c, when) {
  const at = when || new Date();
  // Google cafes only carry today's hours, so any other day is a guess we won't make.
  if (c.live && at.toDateString() !== new Date().toDateString()) return null;
  const ranges = hoursRanges(c.hours);
  if (!ranges) return null;
  const now = at.getHours() * 60 + at.getMinutes();
  return ranges.some(([opens, closes]) => now >= opens && now < closes);
}

// 1320 -> "10 PM", 570 -> "9:30 AM"
function clockText(mins) {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h < 12 ? "AM" : "PM"}`;
}

// "Open till 11 PM", "Opens at 8 AM", or "" when the hours aren't known.
function hoursLine(c) {
  const ranges = hoursRanges(c.hours);
  if (!ranges) return "";
  const d = new Date();
  const now = d.getHours() * 60 + d.getMinutes();
  const current = ranges.find(([opens, closes]) => now >= opens && now < closes);
  if (!current) {
    const next = ranges.map(r => r[0]).filter(t => t > now).sort((a, b) => a - b)[0];
    const first = Math.min(...ranges.map(r => r[0]).filter(t => t > 0));
    return next !== undefined ? `Opens at ${clockText(next)}` : isFinite(first) ? `Opens at ${clockText(first)}` : "";
  }
  if (current[0] === 0 && current[1] === 1440) return "Open all day and night";
  // A place open past midnight is stored as two ranges; follow it to the real closing time.
  const afterMidnight = current[1] === 1440 && ranges.find(r => r[0] === 0 && r !== current);
  const closes = afterMidnight ? afterMidnight[1] : current[1];
  return closes === 1440 ? "Open till midnight" : `Open till ${clockText(closes)}`;
}
function openBadge(c) {
  var o = openStatus(c);
  if (o === null) return "";
  return (
    '<span class="open-dot ' + (o ? "is-open" : "is-closed") + '">' + (o ? "Open now" : "Closed") + "</span>"
  );
}
