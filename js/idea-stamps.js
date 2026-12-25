/* ==========================================================================
   Crema · idea-stamps.js  ·  "Ten cups, ten cafes" (an idea to try)
   On the Brew Pass demo: a stamp for each new cafe, and a handful of beans at
   five and ten. To remove it: delete this file and its <script> line in
   index.html, and the "Ten cups, ten cafes" part of css/ideas.css.
   ========================================================================== */
var tenCups = (() => {
  const visited = log => [...new Set(log.map(x => x.cafe))];

  function html(log, cafes) {
    const been = visited(log);
    const n = been.length;
    const says = n >= 10 ? "All ten. You know this city’s coffee now." : n >= 5 ? `${n} cafes and counting. ${n === 5 ? "Halfway there." : "More than halfway there."}` : n ? `${plural(n, "stamp")} so far. A new cafe earns the next one.` : "Every new cafe leaves its stamp here.";
    return `<section class="cp-block tc" aria-labelledby="tcTitle"><h2 id="tcTitle">Ten cups, ten cafes</h2><p class="muted">${says}</p>
      <ol class="tc-stamps">${cafes.map((c, i) => {
        const on = been.includes(c.id);
        return `<li class="mood-${c.art}${on ? " on" : ""}${on && been[n - 1] === c.id ? " last" : ""}"><span class="tc-ring">${on ? TABLES[c.art] : i + 1}</span><small>${on ? esc(c.name) : "Still to find"}</small></li>`;
      }).join("")}</ol></section>`;
  }

  // Called after each coffee. A new fifth or tenth cafe gets a shower of coffee beans.
  function cheer(before, after) {
    const n = visited(after).length;
    if (n === visited(before).length || (n !== 5 && n !== 10)) return false;
    toast(n === 5 ? "Five different cafes. Halfway there." : "Ten cups, ten cafes. You did it.");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
    const rain = document.createElement("div");
    rain.className = "tc-beans";
    rain.setAttribute("aria-hidden", "true");
    rain.innerHTML = Array.from({ length: 26 }, (_, i) =>
      `<svg viewBox="0 0 24 24" style="left:${(i * 37) % 100}%;width:${18 + (i % 4) * 5}px;animation-delay:${(i % 9) * 0.12}s;--spin:${(i % 2 ? 1 : -1) * (200 + i * 14)}deg"><ellipse cx="12" cy="12" rx="7" ry="10"/><path d="M12 2c-5 7 5 12 0 20"/></svg>`).join("");
    document.body.append(rain);
    setTimeout(() => rain.remove(), 4200);
    return true;
  }
  return { html, cheer };
})();
