/* ==========================================================================
   Crema · brew.js
   Small movements on the home page:
     brew.touches() headings that arrive word by word, tiles that tilt towards the
                    mouse, buttons that lean to it
   Styles are in css/brew.css.
   ========================================================================== */
const brew = (() => {
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ==================== Small touches ==================== */
  function touches() {
    if (calm()) return;
    // Headings arrive a word at a time, then go back to being plain text
    const arrive = new IntersectionObserver(all => all.forEach(({ isIntersecting, target: h }) => {
      if (!isIntersecting) return;
      arrive.unobserve(h);
      const words = h.textContent;
      if (h.children.length || !words.trim()) return;
      h.innerHTML = words.split(" ").map(w => `<span class="word">${esc(w)}</span>`).join(" ");
      const spans = $$(".word", h);
      const moves = spans.map((s, i) => s.animate(
        [{ opacity: 0, transform: "perspective(500px) translateY(.7em) rotateX(-70deg)", filter: "blur(5px)" }, { opacity: 1, transform: "none", filter: "none" }],
        { duration: 850, delay: 120 + i * 85, easing: "cubic-bezier(.2,.75,.25,1)", fill: "both" }
      ));
      Promise.all(moves.map(m => m.finished)).then(() => spans[0].isConnected && (h.textContent = words), () => {});
    }), { threshold: 0.6 });
    $$("#page-home .section-head h2, #findTitle, #finalTitle").forEach(h => arrive.observe(h));

    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let tile = null, btn = null;
    const rest = el => el && ((el.style.rotate = ""), (el.style.translate = ""));
    $("#page-home").addEventListener("pointermove", e => {
      const nextTile = e.target.closest(".city-tile, .mood-tile, .rc"), nextBtn = e.target.closest(".btn");
      if (nextTile !== tile) rest(tile), (tile = nextTile);
      if (nextBtn !== btn) rest(btn), (btn = nextBtn);
      const where = el => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5]; };
      if (tile) {
        const [x, y] = where(tile);
        tile.classList.add("tilts");
        tile.style.rotate = `${(-y).toFixed(3)} ${x.toFixed(3)} 0 ${(Math.hypot(x, y) * 15).toFixed(2)}deg`;
      }
      if (btn) {
        const [x, y] = where(btn);
        btn.classList.add("leans");
        btn.style.translate = `${(x * 9).toFixed(1)}px ${(y * 7).toFixed(1)}px`;
      }
    });
    $("#page-home").addEventListener("pointerleave", () => (rest(tile), rest(btn), (tile = btn = null)));
  }

  return { touches };
})();
