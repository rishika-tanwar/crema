/* ==========================================================================
   Crema · brew.js
   Two things on the home page:
     brew.ring()    top rated cafes on a ring you can spin
     brew.touches() headings that arrive word by word, tiles that tilt towards the
                    mouse, buttons that lean to it
   Styles are in css/brew.css.
   ========================================================================== */
const brew = (() => {
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ==================== A ring of cafes ==================== */
  function ring() {
    const wheel = $("#ringWheel"), hold = $("#ring");
    const top = CITY_LIST.map(({ city }) => cafesIn(city).sort((a, b) => rankOf(b) - rankOf(a))[0]).filter(Boolean).sort((a, b) => rankOf(b) - rankOf(a)).slice(0, 12);
    const step = 360 / top.length;
    wheel.innerHTML = top.map((c, i) => `
      <div class="ring-card" style="--a:${i * step}deg">
        <button type="button" data-ring="${i}"><span class="photo">${photoHtml(c, 480, 600, true)}</span>
          <b>${esc(c.name)}</b><span class="ring-line">${esc(c.city)} <span>${ICON.star}${ratingLabel(c)}</span></span></button>
        <i aria-hidden="true">${LI("cup")}</i>
      </div>`).join("");
    const cards = $$("[data-ring]", wheel);
    let angle = 0, goal = null, speed = 0, grab = null, over = false, seen = false, last = 0, dragged = false, front = -1;
    const facing = () => ((Math.round(-angle / step) % top.length) + top.length) % top.length;
    function paint() {
      wheel.style.setProperty("--turn", angle.toFixed(2) + "deg");
      if (facing() === front) return;
      front = facing();
      cards.forEach((c, i) => c.parentNode.classList.toggle("front", i === front));
    }
    // Turn a card to the front, by the shorter way round
    function face(i) {
      const away = (((-i * step - angle) % 360) + 540) % 360 - 180;
      goal = angle + away;
      speed = 0;
      if (calm()) (angle = goal), (goal = null), paint();
    }
    function frame(now) {
      if (!seen) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (goal !== null) {
        angle += (goal - angle) * Math.min(1, dt * 6);
        if (Math.abs(goal - angle) < 0.05) (angle = goal), (goal = null), (over = true);
      } else if (!grab) {
        const rest = over || calm() ? 0 : -7; // it strolls on by itself
        speed += (rest - speed) * Math.min(1, dt * 1.8);
        angle += speed * dt;
      }
      paint();
      requestAnimationFrame(frame);
    }
    new IntersectionObserver(([e]) => {
      const was = seen;
      seen = e.isIntersecting;
      last = performance.now();
      if (seen && !was) requestAnimationFrame(frame);
    }).observe(hold);
    hold.addEventListener("pointerdown", e => {
      grab = { x: e.clientX, at: e.timeStamp, id: e.pointerId, far: 0 };
      dragged = false;
      goal = null;
    });
    hold.addEventListener("pointermove", e => {
      if (!grab) return;
      const dx = e.clientX - grab.x, dt = Math.max(8, e.timeStamp - grab.at);
      grab.far += Math.abs(dx);
      if (grab.far > 6 && !dragged) (dragged = true), hold.setPointerCapture(grab.id);
      angle += dx * 0.22;
      speed = Math.max(-260, Math.min(260, (dx * 0.22 * 1000) / dt));
      Object.assign(grab, { x: e.clientX, at: e.timeStamp });
      paint();
    });
    ["pointerup", "pointercancel"].forEach(n => addEventListener(n, () => (grab = null)));
    hold.addEventListener("pointerenter", e => (over = e.pointerType === "mouse"));
    hold.addEventListener("pointerleave", () => (over = false));
    hold.addEventListener("dragstart", e => e.preventDefault());
    wheel.addEventListener("focusin", e => {
      if (e.target.matches("[data-ring]:focus-visible")) face(+e.target.dataset.ring);
      hold.scrollLeft = 0;
    });
    wheel.addEventListener("click", e => {
      const b = e.target.closest("[data-ring]");
      if (!b || dragged) return;
      const i = +b.dataset.ring;
      if (i === facing() || e.detail === 0) goExplore(top[i].city, "all", top[i].id);
      else face(i);
    });
    $("#ringBack").onclick = () => face(facing() - 1);
    $("#ringNext").onclick = () => face(facing() + 1);
    paint();
  }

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

  return { ring, touches };
})();
