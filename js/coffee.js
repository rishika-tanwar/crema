/* ==========================================================================
   Crema · coffee.js
   Three touches drawn with coffee:
     coffee.through(change, to)   coffee runs down the screen between pages, with a quote on it
     coffee.cityBand()            the city's skyline behind "Cafes in ..." on Explore
     coffee.surprise()            "Surprise me": a drop of coffee spreads and opens on a cafe
   Styles are in css/coffee.css. People who ask for less motion get the result without the show.
   ========================================================================== */
const coffee = (() => {
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = x => ((x = clamp(x)), x * x * (3 - 2 * x));
  const colour = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  function sharp(canvas, w, h) {
    const dpr = Math.min(devicePixelRatio || 1, 1.5), g = canvas.getContext("2d");
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    g.scale(dpr, dpr);
    return g;
  }

  /* ---------- Coffee runs down the screen between pages ---------- */
  const OWN = { explore: "Come for the coffee,<br><em>stay for the feeling.</em>", pass: "Wander a little.<br><em>Sip a lot.</em>" };
  let sheet, running = false, changed = false, lastQuote = -1;
  function quoteFor(page) {
    if (OWN[page]) return OWN[page];
    let i;
    do i = Math.floor(Math.random() * COFFEE_QUOTES.length); while (i === lastQuote);
    return COFFEE_QUOTES[(lastQuote = i)];
  }
  // Tapping, or pressing a key, moves it along
  const DOWN = 520, READ = 1350, OFF = 680;
  function through(change, to) {
    if (running && !changed) return; // the page is on its way; it reads the address when it changes
    if (running || calm() || document.hidden) return change();
    running = true;
    changed = false;
    if (!sheet) {
      sheet = document.createElement("div");
      sheet.className = "pour";
      sheet.setAttribute("aria-hidden", "true");
      sheet.innerHTML = '<canvas></canvas><p class="pour-quote"></p>';
    }
    const quote = sheet.lastChild;
    quote.classList.remove("on");
    quote.innerHTML = quoteFor(to);
    document.body.append(sheet);
    const w = innerWidth, h = innerHeight, g = sharp(sheet.firstChild, w, h);
    const dark = document.documentElement.dataset.theme === "dark", brown = dark ? "#432819" : "#362015", rim = "#a87850"; // dark coffee, with a thin line of crema at its edge
    const n = Math.max(6, Math.round(w / 95)), step = w / n;
    const runs = Array.from({ length: n + 1 }, () => 0.35 + Math.random());
    // The wet edge: soft, uneven tongues, some running ahead of the others
    const edge = (at, long, back) => {
      const y = i => at + (runs[i] - 0.85) * long;
      const go = (i, j) => {
        const mid = ((i + j) / 2) * step;
        g.bezierCurveTo(mid, y(i), mid, y(j), j * step, y(j));
      };
      if (back) for (let i = n; i > 0; i--) go(i, i - 1);
      else for (let i = 0; i < n; i++) go(i, i + 1);
    };
    let start = 0, leave = 0, ended = false;
    const swap = () => {
      if (changed) return;
      changed = true;
      change();
    };
    const skip = () => {
      if (changed && !leave) leave = performance.now();
    };
    const finish = () => {
      if (ended) return;
      ended = true;
      clearTimeout(safety);
      document.removeEventListener("keydown", skip);
      swap();
      running = false;
      sheet.remove();
    };
    const safety = setTimeout(finish, DOWN + READ + OFF + 1200);
    sheet.onclick = skip;
    document.addEventListener("keydown", skip);
    requestAnimationFrame(function run(now) {
      if (ended) return;
      start = start || now;
      const t = now - start, a = clamp(t / DOWN);
      if (!leave && t > DOWN + READ) leave = now;
      const b = leave ? clamp((now - leave) / OFF) : 0;
      if (t > DOWN * 0.7) quote.classList.toggle("on", !leave);
      g.clearRect(0, 0, w, h);
      const foot = smooth(a) * h * 1.5 - h * 0.25, head = smooth(b) * h * 1.6 - h * 0.3;
      [["rgb(43 29 22 / .28)", 26], [rim, 5], [brown, 0], ["rgb(255 240 220 / .035)", -34]].forEach(([fill, off]) => {
        g.fillStyle = fill;
        g.beginPath();
        g.moveTo(0, b ? head + (runs[0] - 0.85) * h * 0.2 : -10);
        if (b) edge(head, h * 0.2);
        else g.lineTo(w, -10);
        g.lineTo(w, foot + off + (runs[n] - 0.85) * h * 0.34);
        edge(foot + off, h * 0.34, true);
        g.fill();
      });
      if (a === 1) swap();
      if (b < 1) requestAnimationFrame(run);
      else finish();
    });
  }

  /* ---------- Explore: the city itself, behind its name ---------- */
  // A slow halo of loose grains behind the landmark, in two layers that turn against each other
  let halo;
  function haloArt() {
    if (halo) return halo;
    const layer = (count, inner, outer, arms) => {
      const size = ["", "", ""];
      for (let i = 0; i < count; i++) {
        const far = Math.random() ** 2, r = inner + (outer - inner) * far + (Math.random() - 0.5) * 7;
        // Grains gather along curved arms, like crema stirred once
        const a = ((i % arms) / arms) * Math.PI * 2 + far * 1.9 + (Math.random() + Math.random() - 1) * (0.85 + far * 0.5);
        size[Math.random() < 0.15 ? 2 : Math.random() < 0.5 ? 1 : 0] += `M${(100 + Math.cos(a) * r).toFixed(1)} ${(100 + Math.sin(a) * r).toFixed(1)}h0`;
      }
      return `<svg viewBox="0 0 200 200">${size.map((d, i) => `<path d="${d}" stroke-width="${[0.42, 0.62, 0.86][i]}"/>`).join("")}</svg>`;
    };
    return (halo = `<div class="band-halo">${layer(4600, 46, 88, 3)}${layer(1600, 54, 99, 2)}</div>`);
  }
  function cityBand() {
    const head = $(".explore-head");
    let art = $(".band", head);
    if (!art) {
      art = document.createElement("div");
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
    $$(".band-near, .band-birds", art).forEach(old => old.remove());
    if (!$(".band-halo", art)) art.insertAdjacentHTML("beforeend", haloArt());
    art.insertAdjacentHTML("beforeend", `<svg class="band-near" viewBox="0 0 300 140">${monument(state.city)}</svg>
      <svg class="band-birds" viewBox="0 0 120 40"><path d="M6 20q7-9 13 0 7-9 13 0M52 10q5-7 10 0 5-7 10 0M88 26q6-8 11 0 6-8 11 0"/></svg>`);
    sky.band(art); // the moon, from the evening on
  }

  /* ---------- "Surprise me", at the end of the home page ---------- */
  function surprise() {
    const pane = $(".final-cta"), frame = document.createElement("div");
    frame.className = "sp";
    pane.before(frame);
    frame.append(pane);
    frame.insertAdjacentHTML("beforeend", '<div class="sp-found" hidden><img alt=""><span class="sp-tag">Vibe photo</span><div class="sp-card" aria-live="polite"></div></div><canvas class="sp-drop" aria-hidden="true" hidden></canvas>');
    const found = $(".sp-found", frame), shown = $("img", found), card = $(".sp-card", found), canvas = $(".sp-drop", frame);
    let next = null, now = null, busy = false;

    // The next cafe and its photo are ready before anyone taps
    function choose() {
      const list = cafesIn(lastCity()), others = list.filter(c => c !== now);
      const cafe = (others.length ? others : list)[Math.floor(Math.random() * (others.length || list.length))];
      if (!cafe) return (next = null);
      const photo = new Image();
      photo.src = unsplash(vibePhoto(cafe), 1400, 700);
      next = { cafe, city: lastCity(), photo };
    }
    if ("IntersectionObserver" in window) {
      const near = new IntersectionObserver(seen => {
        if (!seen[0].isIntersecting) return;
        near.disconnect();
        if (!next) choose();
      }, { rootMargin: "700px" });
      near.observe(frame);
    }

    function show() {
      now = next.cafe;
      shown.src = next.photo.src;
      card.innerHTML = `<h3>${esc(now.name)}</h3><p>${esc([now.area, now.city].filter(Boolean).join(", "))}</p>
        <div class="row"><button type="button" class="btn btn-primary" data-see>See this cafe</button><button type="button" class="btn btn-ghost" data-again>Another one</button></div>`;
      pane.style.visibility = "hidden";
      found.hidden = false;
      card.classList.remove("on");
      void card.offsetWidth;
      card.classList.add("on");
      $("[data-see]", card).focus({ preventScroll: true });
      busy = false;
      choose();
    }

    // A drop lands where they tapped, spreads with an uneven edge, and the cafe opens inside it
    function spread(x, y) {
      const w = frame.clientWidth, h = frame.clientHeight, photo = next.photo;
      canvas.hidden = false;
      const g = sharp(canvas, w, h), brown = colour("--crema-fill"), foam = "#e4cfb2";
      const reach = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) * 1.22, seed = Math.random() * 6;
      const drops = Array.from({ length: 16 }, () => ({ a: Math.random() * 6.283, far: 60 + Math.random() * 190, r: 3 + Math.random() * 9 }));
      const blob = (r, turn) => {
        g.beginPath();
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * 6.2832;
          const k = 1 + 0.075 * Math.sin(3 * a + seed + turn) + 0.045 * Math.sin(5 * a - seed - turn * 1.4) + 0.022 * Math.sin(9 * a + seed * 2);
          g.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k);
        }
        g.closePath();
      };
      const fit = Math.max(w / (photo.naturalWidth || 2), h / (photo.naturalHeight || 1));
      const pw = photo.naturalWidth * fit, ph = photo.naturalHeight * fit;
      const grow = (t, from, long) => { const k = clamp((t - from) / long); return k * k * (1.9 - 0.9 * k); };
      let start = 0;
      requestAnimationFrame(function run(at) {
        start = start || at;
        const t = at - start, wet = 14 * smooth(t / 180) + reach * grow(t, 160, 900), open = reach * grow(t, 560, 980), turn = t / 700;
        g.clearRect(0, 0, w, h);
        g.fillStyle = foam;
        blob(wet + 7 * smooth(t / 260), turn);
        g.fill();
        g.fillStyle = brown;
        blob(wet, turn);
        g.fill();
        const fling = clamp((t - 160) / 620);
        if (fling > 0 && fling < 1) drops.forEach(d => {
          const far = wet * 0.9 + d.far * (1 - (1 - fling) ** 3);
          g.beginPath();
          g.arc(x + Math.cos(d.a) * far, y + Math.sin(d.a) * far + 50 * fling * fling, d.r * (1 - fling * 0.7), 0, 6.2832);
          g.fill();
        });
        if (open > 0) {
          g.fillStyle = foam;
          blob(open + 6, turn + 1);
          g.fill();
          g.save();
          blob(open, turn + 1);
          g.clip();
          if (pw) g.drawImage(photo, (w - pw) / 2, (h - ph) / 2, pw, ph);
          else (g.fillStyle = brown), g.fillRect(0, 0, w, h);
          g.restore();
        }
        if (t < 1540) return requestAnimationFrame(run);
        show();
        // The same photo is now underneath; let it settle before the drawing goes
        const gone = () => (canvas.hidden = true);
        shown.decode ? shown.decode().then(gone, gone) : gone();
      });
    }

    function go(e) {
      if (busy) return;
      if (!next || next.city !== lastCity()) choose(); // they picked another city since
      if (!next) return;
      busy = true;
      const r = frame.getBoundingClientRect(), b = $("#finalPick").getBoundingClientRect();
      const byPointer = e && e.clientX && e.clientY;
      const x = byPointer ? e.clientX - r.left : b.left + b.width / 2 - r.left, y = byPointer ? e.clientY - r.top : b.top + b.height / 2 - r.top;
      if (calm()) return show();
      let went = false;
      const begin = () => {
        if (went) return;
        went = true;
        spread(x, y);
      };
      if (next.photo.complete) return begin();
      next.photo.onload = next.photo.onerror = begin;
      setTimeout(begin, 1500); // a slow line shouldn't hold it up
    }
    card.addEventListener("click", e => {
      if (e.target.closest("[data-see]")) openCafe(now.id);
      else if (e.target.closest("[data-again]")) go(e);
    });
    return go;
  }

  return { through, cityBand, surprise };
})();
