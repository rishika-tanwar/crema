/* ==========================================================================
   Crema · idea-time.js  ·  "How long have you got?" (an idea to try)
   15 minutes, an hour or the whole afternoon: three cafes that will still be
   open for that long. It opens from "Around your cup". To remove it: delete
   this file and its <script> line in index.html, and the "How long have you
   got?" part of css/ideas.css.
   ========================================================================== */
var timeFor = (() => {
  // `turn` is how much of the clock is coloured in, in degrees
  const TIMES = {
    quick: { name: "15 minutes", turn: 90, mins: 15, kinds: ["coffee", "budget"], says: "In, sip, out." },
    hour: { name: "An hour", turn: 359.9, mins: 60, kinds: ["dessert", "cozy", "aesthetic"], says: "Time for something sweet too." },
    long: { name: "All afternoon", turn: 180, mins: 180, kinds: ["work", "heritage", "rooftop"], says: "Bring a book. Or the laptop." }
  };
  let dialog, city, pick = "hour";

  function clock(t) {
    const a = ((t.turn - 90) * Math.PI) / 180;
    const wedge = `M50 50V18A32 32 0 ${t.turn > 180 ? 1 : 0} 1 ${(50 + 32 * Math.cos(a)).toFixed(2)} ${(50 + 32 * Math.sin(a)).toFixed(2)}Z`;
    const ticks = Array.from({ length: 12 }, (_, i) => `<path d="M50 14v${i % 3 ? 4 : 7}" transform="rotate(${i * 30} 50 50)"/>`).join("");
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#5b3a2d"/><circle cx="50" cy="50" r="40" fill="#fbf3e7"/><path d="${wedge}" fill="#d9b46f"/><g stroke="#5b3a2d" stroke-width="2.5" stroke-linecap="round">${ticks}<path d="M50 50V24M50 50l13 9" stroke-width="4"/></g><circle cx="50" cy="50" r="4" fill="#5b3a2d"/></svg>`;
  }
  // Minutes until it closes, or null when we don't know the hours
  function openFor(c) {
    const ranges = hoursRanges(c.hours || "");
    if (!ranges) return null;
    const d = new Date(), now = d.getHours() * 60 + d.getMinutes();
    const r = ranges.find(([opens, closes]) => now >= opens && now < closes);
    if (!r) return 0;
    const next = r[1] === 1440 && ranges.find(([opens]) => opens === 0);
    return r[1] - now + (next ? next[1] : 0);
  }
  function choose() {
    const t = TIMES[pick];
    const score = c => (t.kinds.some(k => c.kinds.includes(k)) ? 2 : 0) + ratingOf(c) - (pick === "quick" && state.userLoc ? Math.min(3, km(state.userLoc, c) / 2) : 0);
    const all = cafesIn(city).map(c => ({ c, left: openFor(c) }));
    const sort = list => list.sort((a, b) => score(b.c) - score(a.c)).slice(0, 3);
    const fits = all.filter(x => x.left !== null && x.left >= t.mins);
    return fits.length ? { list: sort(fits), says: t.says } : { list: sort(all.filter(x => x.left === null)), says: "We don’t know their hours, so check before you go." };
  }
  function results() {
    const { list, says } = choose();
    $("#tfList").innerHTML = list.length
      ? `<p>${says}</p>${list.map(({ c, left }) => `<button type="button" class="tile" data-go="${esc(c.id)}"><b>${esc(c.name)}</b><span>${esc(c.area)}</span><small>${left === null ? "Hours not listed" : hoursLine(c)}</small></button>`).join("")}`
      : `<p>Nothing in ${esc(city)} stays open that long right now. Try a shorter stop, or another city.</p>`;
  }
  function build() {
    dialog = document.createElement("dialog");
    dialog.className = "modal idea-modal tf";
    dialog.setAttribute("aria-labelledby", "tfTitle");
    dialog.innerHTML = `<div class="modal-card"><div class="modal-head"><h2 id="tfTitle">How long have you got?</h2><button type="button" class="icon-btn" data-x aria-label="Close">${ICON.close}</button></div>
      <fieldset class="tf-times"><legend class="cp-sr">Your time</legend>${Object.keys(TIMES).map(k => `<label><input type="radio" name="tfTime" value="${k}"${k === pick ? " checked" : ""}><span>${clock(TIMES[k])}<b>${TIMES[k].name}</b></span></label>`).join("")}</fieldset>
      <select id="tfCity" aria-label="City">${CITY_LIST.map(c => c.city).sort().map(c => `<option${c === city ? " selected" : ""}>${esc(c)}</option>`).join("")}</select>
      <div class="tf-list" id="tfList" aria-live="polite"></div></div>`;
    document.body.append(dialog);
    fancySelect($("#tfCity"), { className: "cdrop--field", search: "Search cities" });
    dialog.addEventListener("change", e => {
      if (e.target.name === "tfTime") pick = e.target.value;
      else if (e.target.id === "tfCity") city = e.target.value;
      else return;
      results();
    });
    dialog.addEventListener("click", e => {
      const go = e.target.closest("[data-go]");
      if (go || e.target === dialog || e.target.closest("[data-x]")) dialog.close();
      if (go) openCafe(go.dataset.go);
    });
  }
  return {
    open() {
      if (dialog) dialog.remove();
      city = lastCity();
      build();
      results();
      dialog.showModal();
    }
  };
})();
