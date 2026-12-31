/* ==========================================================================
   Crema · rich.js
   The small things that make the pages feel handled by someone:
     film grain, headings that arrive a word at a time, tiles that tip towards
     you, coffee running down between pages, and the city drawn behind Explore.
   Styles are in css/rich.css. All of it is still for people who ask for less motion.
   ========================================================================== */
const rich = (() => {
  const calm = stage.calm;

  /* ---------- Film grain, over everything ---------- */
  function grain() {
    const c = document.createElement("canvas"), S = 180;
    c.width = c.height = S;
    const g = c.getContext("2d"), px = g.createImageData(S, S);
    for (let i = 0; i < px.data.length; i += 4) {
      const v = Math.random();
      px.data[i] = px.data[i + 1] = px.data[i + 2] = v > 0.5 ? 255 : 30;
      px.data[i + 3] = Math.abs(v - 0.5) * 78;
    }
    g.putImageData(px, 0, 0);
    const film = document.createElement("div");
    film.className = "film";
    film.setAttribute("aria-hidden", "true");
    film.innerHTML = "<i></i>";
    film.firstChild.style.backgroundImage = `url(${c.toDataURL()})`;
    document.body.append(film);
  }

  /* ---------- Headings arrive a word at a time ---------- */
  function words() {
    $$("#page-home .section-head h2, #findTitle, #cpHomeTitle + .cp-tag").forEach(h => {
      if (h.id === "nowTitle" || h.children.length) return;
      h.innerHTML = h.textContent.trim().split(/\s+/).map((w, i) => `<span class="word" style="--i:${i}">${esc(w)}</span>`).join(" ");
    });
  }

  /* ---------- Tiles tip towards the pointer ---------- */
  const TIPS = ".cafe-tile, .cafe-card, .mood, .city-tile, .city-more, .of-card, .cc-card";
  function tip() {
    if (calm() || !matchMedia("(hover: hover)").matches) return;
    let on = null;
    const rest = () => {
      if (!on) return;
      on.classList.remove("tipping");
      on = null;
    };
    document.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const el = e.target.closest && e.target.closest(TIPS);
      if (el !== on) rest();
      if (!el) return;
      if (!on) (on = el).classList.add("tipping");
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty("--tip-y", `${x * 11}deg`);
      el.style.setProperty("--tip-x", `${y * -9}deg`);
      el.style.setProperty("--near-x", x);
      el.style.setProperty("--near-y", y);
    }, { passive: true });
    document.addEventListener("pointerleave", rest);
  }

  /* ---------- Coffee runs down the screen between pages ---------- */
  let sheet, running = false;
  function through(change) {
    if (calm() || running || document.hidden) return change();
    running = true;
    if (!sheet) {
      sheet = document.createElement("canvas");
      sheet.className = "pour-sheet";
      sheet.setAttribute("aria-hidden", "true");
    }
    document.body.append(sheet);
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 1.5), g = sheet.getContext("2d");
    sheet.width = w * dpr;
    sheet.height = h * dpr;
    g.scale(dpr, dpr);
    const css = getComputedStyle(document.documentElement);
    const coffee = css.getPropertyValue("--crema-fill").trim() || "#5b3a2d";
    const n = Math.max(6, Math.round(w / 95)), step = w / n;
    const runs = Array.from({ length: n + 1 }, () => 0.35 + Math.random());
    // The wet edge: soft, uneven tongues, some running ahead of the others
    const edge = (at, long, back) => {
      const y = i => at + (runs[i] - 0.85) * long;
      const go = i => {
        const x = i * step, x2 = (back ? i - 1 : i + 1) * step, y1 = y(i), y2 = y(back ? i - 1 : i + 1), mid = (x + x2) / 2;
        g.bezierCurveTo(mid, y1, mid, y2, x2, y2);
      };
      if (back) for (let i = n; i > 0; i--) go(i);
      else for (let i = 0; i < n; i++) go(i);
      return y;
    };
    const DOWN = 460, OFF = 620, HOLD = 40;
    let start = 0, changed = false;
    const finish = () => {
      if (!changed) (changed = true), change();
      running = false;
      sheet.remove();
    };
    const safety = setTimeout(finish, 2200);
    requestAnimationFrame(function run(now) {
      if (!running) return;
      start = start || now;
      const t = now - start;
      g.clearRect(0, 0, w, h);
      const a = stage.clamp(t / DOWN), b = stage.clamp((t - DOWN - HOLD) / OFF);
      const ease = x => x * x * (3 - 2 * x);
      const foot = ease(a) * (h * 1.5) - h * 0.25, head = ease(b) * (h * 1.6) - h * 0.3;
      [["rgb(43 29 22 / .28)", 26], [coffee, 0], ["rgb(255 240 220 / .07)", -34]].forEach(([colour, off]) => {
        g.fillStyle = colour;
        g.beginPath();
        const top = b ? head : -10;
        g.moveTo(0, b ? top + (runs[0] - 0.85) * h * 0.2 : top);
        if (b) edge(top, h * 0.2, false);
        else g.lineTo(w, top);
        g.lineTo(w, foot + off + (runs[n] - 0.85) * h * 0.34);
        edge(foot + off, h * 0.34, true);
        g.fill();
      });
      if (a === 1 && !changed) {
        changed = true;
        change();
      }
      if (b < 1) return requestAnimationFrame(run);
      clearTimeout(safety);
      finish();
    });
  }

  /* ---------- Explore: the city itself, behind its name ---------- */
  function cityBand() {
    const head = $(".explore-head");
    if (!head) return;
    let art = $(".band", head);
    if (!art) {
      art = document.createElement("div");
      art.className = "band";
      art.setAttribute("aria-hidden", "true");
      head.prepend(art);
      if (!calm()) head.addEventListener("pointermove", e => {
        const r = head.getBoundingClientRect();
        head.style.setProperty("--look", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      });
    }
    if (art.dataset.city === state.city) return;
    art.dataset.city = state.city;
    art.className = "band city-" + state.city.toLowerCase().replace(/\W+/g, "-");
    const drawn = SKYLINES[state.city] || SKYLINES.Jaipur.match(/<path class="far"[^>]*>/)[0];
    const far = SKYLINES.Jaipur.match(/<path class="far"[^>]*>/)[0];
    art.innerHTML = `<i class="band-sun"></i>
      <svg class="band-far" viewBox="0 0 300 130" preserveAspectRatio="xMidYMax slice">${far}</svg>
      <svg class="skyline band-near" viewBox="0 0 300 130">${drawn}</svg>
      <svg class="band-birds" viewBox="0 0 120 40"><path d="M6 20q7-9 13 0 7-9 13 0M52 10q5-7 10 0 5-7 10 0M88 26q6-8 11 0 6-8 11 0"/></svg>`;
  }

  /* ---------- The journal's cover, with a stamp from every place ---------- */
  function cover() {
    const ring = (x, y, r, turn, name) => `<g transform="translate(${x} ${y}) rotate(${turn})"><circle r="${r}"/><circle r="${r - 7}"/><text y="6">${name}</text></g>`;
    const art = document.createElement("div");
    art.className = "band";
    art.setAttribute("aria-hidden", "true");
    art.innerHTML = `<svg class="band-stamps" viewBox="0 0 520 260">${ring(70, 70, 52, -16, "Jaipur")}${ring(196, 128, 62, 11, "Mumbai")}${ring(322, 62, 50, -7, "Goa")}${ring(438, 134, 66, 14, "Kolkata")}
      <path d="M20 176q14-10 28 0t28 0 28 0 28 0M20 190q14-10 28 0t28 0 28 0 28 0"/><rect x="286" y="150" width="88" height="56" rx="6" transform="rotate(-9 330 178)"/></svg>`;
    $(".journal-head").prepend(art);
  }

  function start() {
    cover();
    grain();
    if (!calm()) words();
    tip();
  }
  return { start, through, cityBand };
})();
