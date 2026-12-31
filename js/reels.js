/* ==========================================================================
   Crema · reels.js
   Four little reels on the home page. They look like reels, but you play them:
     window  wipe the steam off a window and find a cafe behind it
     pick    this or that, four times, and your picks make a mood board
     pour    hold to pour coffee and milk, and see which drink you made
     card    flick through the four share cards, with your own photo on them
   Each one has a link of its own: #/reel/window, #/reel/pick and so on.
   Photos are in reels/, styles in css/reels.css.
   To remove it: delete those, this file, its two tags in index.html and the
   reels line in build.mjs.
   ========================================================================== */
const reels = (() => {
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const clamp = (x, low, high) => Math.min(high, Math.max(low, x));
  const pic = name => `reels/${name}.jpg`;
  const node = html => {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };

  const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  const LINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3.2-3.2a4 4 0 0 0-5.7-5.7L12 6.3M14 10a4 4 0 0 0-5.7 0l-3.2 3.2a4 4 0 0 0 5.7 5.7l1.2-1.2"/></svg>';
  const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

  /* ---------- The cafes a reel ends on ---------- */
  const best = (city, fits) => cafesIn(city).filter(fits).sort((a, b) => rankOf(b) - rankOf(a));

  // `find` picks which of the cafe's dishes to name
  const dishOf = (cafe, find) => (cafe.dishes || []).find(d => find && find.test(d)) || (cafe.dishes || [])[0];
  const cafeRow = (cafe, find) => `
    <button type="button" class="rl-cafe" data-cafe="${esc(cafe.id)}">
      <span><b>${esc(cafe.name)}</b><small>${esc(cafe.area)}${dishOf(cafe, find) ? `<i>, try the ${esc(dishOf(cafe, find))}</i>` : ""}</small></span>
      <em>${ICON.star}${ratingLabel(cafe)}</em>${ARROW}
    </button>`;

  /* ==================== 1. Wipe the window ==================== */
  const VIEWS = ["window-lights", "window-plants", "window-green"];
  let view = 0;

  function windowReel(stage) {
    const city = lastCity();
    const top = best(city, () => true);
    const open = top.filter(c => openStatus(c));
    const list = (open.length > 2 ? open : top).slice(0, 6);
    const cafe = list[view % list.length];
    const photo = pic(VIEWS[view++ % VIEWS.length]);
    stage.innerHTML = `
      <img class="rl-fill" src="${photo}" alt="Inside a warm cafe">
      <span class="rl-vibe" title="A photo for the feel. It isn't from this cafe.">Vibe photo</span>
      <canvas class="rl-fill rl-fog" aria-hidden="true"></canvas>
      <div class="rl-frame" aria-hidden="true"></div>
      <div class="rl-head rl-ink"><h3>There’s a cafe<br>behind this window</h3><p>Wipe the steam away</p></div>
      <button type="button" class="btn btn-cream rl-help" data-clear>Clear it for me</button>`;
    const canvas = $(".rl-fog", stage);
    const ctx = canvas.getContext("2d");
    const W = (canvas.width = stage.clientWidth * 1.5);
    const H = (canvas.height = stage.clientHeight * 1.5);
    const COLS = 10, ROWS = 17;
    const wiped = new Set();
    let last = null, ready = false, done = false, gone = false, drips = [], raf = 0;

    // A fingertip: clear in the middle, soft at the edge
    const brush = document.createElement("canvas");
    brush.width = brush.height = Math.round(W * 0.21);
    const tip = brush.getContext("2d"), mid = brush.width / 2;
    const soft = tip.createRadialGradient(mid, mid, mid * 0.62, mid, mid, mid);
    soft.addColorStop(0, "#000");
    soft.addColorStop(1, "rgb(0 0 0 / 0)");
    tip.fillStyle = soft;
    tip.fillRect(0, 0, brush.width, brush.width);

    // Steam: the same photo, shrunk to a few pixels and stretched back, under a milky layer
    const image = new Image();
    image.onload = () => {
      if (gone) return;
      const tiny = document.createElement("canvas");
      tiny.width = 18;
      tiny.height = 32;
      tiny.getContext("2d").drawImage(image, 0, 0, 18, 32);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(tiny, 0, 0, W, H);
      ctx.fillStyle = "rgb(243 228 206 / .76)";
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 420; i++) {
        const r = 1 + Math.random() ** 3 * 6;
        const x = Math.random() * W, y = Math.random() * H;
        ctx.fillStyle = "rgb(255 250 243 / .42)";
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 7);
        ctx.fill();
        ctx.fillStyle = "rgb(91 58 45 / .16)";
        ctx.beginPath();
        ctx.arc(x + r * 0.25, y + r * 0.3, r * 0.7, 0, 7);
        ctx.fill();
      }
      ready = true;
      ctx.globalCompositeOperation = "destination-out";
      hint();
    };
    image.src = photo;

    function rub(x, y) {
      const from = last || { x, y: y + 0.1 };
      const gap = Math.hypot(x - from.x, y - from.y);
      for (let i = 0, n = Math.max(1, Math.ceil(gap / (W * 0.025))); i <= n; i++) {
        ctx.drawImage(brush, from.x + ((x - from.x) * i) / n - brush.width / 2, from.y + ((y - from.y) * i) / n - brush.width / 2);
      }
      const steps = Math.ceil(gap / (W / COLS / 2)) || 1;
      for (let i = 0; i <= steps; i++) {
        const cx = from.x + ((x - from.x) * i) / steps, cy = from.y + ((y - from.y) * i) / steps;
        for (const [dx, dy] of [[0, 0], [-0.05, 0], [0.05, 0], [0, -0.05], [0, 0.05]]) {
          const c = Math.floor((cx / W + dx) * COLS), r = Math.floor(((cy + dy * W) / H) * ROWS);
          if (c >= 0 && c < COLS && r >= 0 && r < ROWS) wiped.add(r * COLS + c);
        }
      }
      last = { x, y };
      if (Math.random() < 0.09 && drips.length < 9) drips.push({ x: x + (Math.random() - 0.5) * W * 0.1, y: y + W * 0.06, r: 2 + Math.random() * 3, to: y + H * (0.12 + Math.random() * 0.25) });
      if (drips.length && !raf) raf = requestAnimationFrame(run);
    }
    // Drops gather at the edge you wiped and run down the glass
    function run() {
      raf = 0;
      drips = drips.filter(d => d.y < d.to);
      drips.forEach(d => {
        ctx.fillStyle = "#000";
        ctx.beginPath();
        ctx.arc((d.x += Math.sin(d.y / 14) * 0.5), (d.y += 1.6 + d.r * 0.5), d.r, 0, 7);
        ctx.fill();
      });
      if (drips.length && !gone) raf = requestAnimationFrame(run);
    }
    // One short wipe on its own, to show how it works
    async function hint() {
      if (still()) return;
      await wait(500);
      for (let i = 0; i <= 22 && !gone && !canvas.dataset.touched; i++) {
        rub(W * (0.24 + 0.024 * i), H * (0.5 + 0.035 * Math.sin(i / 3)));
        await wait(20);
      }
      if (!canvas.dataset.touched) last = null;
    }
    function reveal() {
      if (done || gone) return;
      done = true;
      stage.classList.add("rl-clear");
      const hours = hoursLine(cafe);
      finish(stage, {
        small: openStatus(cafe) ? `Open right now in ${city}` : `One of the best rated in ${city}`,
        title: cafe.name,
        text: [cafe.area, hours, (cafe.dishes || [])[0] && `Try the ${cafe.dishes[0]}`].filter(Boolean).map(esc).join(" · "),
        go: ["Take me inside", () => openCafe(cafe.id)],
        again: "Another window"
      });
    }
    const at = e => {
      const box = canvas.getBoundingClientRect();
      return [((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H];
    };
    canvas.addEventListener("pointerdown", e => {
      if (!ready || done) return;
      canvas.dataset.touched = "1";
      canvas.setPointerCapture(e.pointerId);
      last = null;
      rub(...at(e));
    });
    canvas.addEventListener("pointermove", e => {
      if (!ready || done || !canvas.hasPointerCapture(e.pointerId)) return;
      (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]).forEach(p => rub(...at(p)));
      if (wiped.size > COLS * ROWS * 0.4) reveal();
    });
    $("[data-clear]", stage).addEventListener("click", reveal);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
    };
  }

  /* ==================== 2. This or that ==================== */
  // What each photo says about you. The mood with the most points wins.
  const PAIRS = [
    [["pick-morning", "Morning light", { work: 3, aesthetic: 0.6 }], ["pick-lights", "Low lights", { heritage: 2.6, romantic: 2 }]],
    [["pick-sky", "Open sky", { rooftop: 3 }], ["pick-plants", "Green corner", { aesthetic: 3, heritage: 0.6 }]],
    [["pick-cake", "Cake first", { dessert: 3.2 }], ["pick-pour", "Coffee first", { coffee: 3, work: 0.2 }]],
    [["pick-two", "Just us two", { romantic: 1.4, coffee: 0.4 }], ["pick-gang", "The whole gang", { budget: 3.3, rooftop: 0.5 }]]
  ];

  function pickReel(stage) {
    let round = 0, busy = false;
    const chosen = [];
    stage.innerHTML = `
      <div class="rl-head"><h3>This or that?</h3><p aria-live="polite" data-count></p></div>
      <div class="rl-pair"></div>
      <div class="rl-board" aria-hidden="true">${PAIRS.map((p, i) => `<i class="rl-slot rl-slot-${i}"></i>`).join("")}</div>`;
    PAIRS.flat().forEach(([name]) => (new Image().src = pic(name)));
    const pair = $(".rl-pair", stage);

    function deal() {
      $("[data-count]", stage).textContent = `Go with your gut. ${round + 1} of ${PAIRS.length}`;
      pair.innerHTML = PAIRS[round].map(([name, words], i) => `<button type="button" class="rl-print rl-deal" data-side="${i}"><img src="${pic(name)}" alt=""><b>${words}</b></button>`).join("");
    }
    async function choose(button) {
      if (busy) return;
      busy = true;
      const byKeys = button.matches(":focus-visible");
      const option = PAIRS[round][button.dataset.side];
      chosen.push(option);
      const slot = $(`.rl-slot-${round}`, stage);
      const from = button.getBoundingClientRect(), to = slot.getBoundingClientRect();
      const other = $$(".rl-print", pair).find(b => b !== button);
      if (!still()) {
        other.animate({ transform: ["none", `translateY(60%) rotate(${other.dataset.side === "0" ? -16 : 16}deg)`], opacity: [1, 0] }, { duration: 420, easing: "ease-in", fill: "forwards" });
        await button.animate(
          { transform: ["scale(1)", "scale(1.06)", `translate(${to.left + to.width / 2 - from.left - from.width / 2}px, ${to.top + to.height / 2 - from.top - from.height / 2}px) scale(${to.width / from.width})`] },
          { duration: 720, easing: "cubic-bezier(.4, 0, .2, 1)", fill: "forwards" }
        ).finished;
      }
      if (!stage.isConnected) return;
      slot.innerHTML = `<img src="${pic(option[0])}" alt="">`;
      slot.classList.add("full");
      busy = false;
      if (++round < PAIRS.length) {
        deal();
        if (byKeys) $(".rl-print", pair).focus();
      } else result();
    }
    function result() {
      const points = {};
      chosen.forEach(([, , gives]) => Object.keys(gives).forEach(k => (points[k] = (points[k] || 0) + gives[k])));
      const kind = Object.keys(points).sort((a, b) => points[b] - points[a])[0];
      const mood = MOODS.find(m => m.kind === kind);
      const home = lastCity();
      // Nothing for this mood at home? Show the city that has the most, as the mood finder does.
      const city = moodCafes(kind, home).length ? home : CITY_LIST.map(c => c.city).sort((a, b) => moodCafes(kind, b).length - moodCafes(kind, a).length)[0];
      const cafes = moodCafes(kind, city);
      pair.remove();
      stage.classList.add("rl-made", `mood-${kind}`);
      $(".rl-head h3", stage).textContent = "Your mood board";
      $("[data-count]", stage).textContent = "";
      finish(stage, {
        small: "Your mood today",
        title: mood.title,
        text: `${esc(mood.line)}. ${plural(cafes.length, "cafe")} for it in ${esc(city)}.`,
        cafes: cafes.slice(0, 2),
        go: [cafes.length > 1 ? `See all ${cafes.length} in ${city}` : "See it on the map", () => goExplore(city, kind)],
        again: "Pick again"
      });
    }
    pair.addEventListener("click", e => {
      const button = e.target.closest("[data-side]");
      if (button) choose(button);
    });
    deal();
  }

  /* ==================== 3. Hold to pour ==================== */
  const COFFEE = [74, 43, 30], MILK = [251, 243, 231];
  // Coffee turns caramel on its way to milk, not grey
  const CARAMEL = [178, 124, 82];
  const blend = k => {
    const [from, to, way] = k < 0.5 ? [COFFEE, CARAMEL, k * 2] : [CARAMEL, MILK, k * 2 - 1];
    return `rgb(${from.map((c, i) => Math.round(c + (to[i] - c) * way)).join(" ")})`;
  };
  // `upTo` is how much of the glass is milk
  const DRINKS = [
    { upTo: 0.08, name: "Cold brew", an: "a", about: "No milk, no fuss. Smooth, dark and strong.", find: /cold brew/i },
    { upTo: 0.42, name: "Iced flat white", an: "an", about: "Strong, with just enough milk to be friendly.", find: /flat white|cortado/i },
    { upTo: 0.72, name: "Iced latte", an: "an", about: "Easy to sip and never in a hurry.", find: /latte|cappuccino/i },
    { upTo: 0.97, name: "Cold coffee", an: "a", about: "Milky and proud of it. The Indian classic.", find: /cold coffee|frapp/i },
    { upTo: 2, name: "Just milk", an: "", about: "A glass of milk! Go on, add some coffee next time.", find: null }
  ];

  function pourReel(stage) {
    const layers = []; // from the bottom up: { milk: 0 or 1, much: 0 to 1 of the glass }
    let pouring = null, done = false, raf = 0, before = 0, ice = 0;
    stage.innerHTML = `
      <div class="rl-sun" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="rl-counter" aria-hidden="true"></div>
      <canvas class="rl-fill rl-glass" role="img" aria-label="A tall glass with ice"></canvas>
      <div class="rl-head"><h3>Pour yourself one</h3><p data-say aria-live="polite">Hold a button. Let go when it looks right.</p></div>
      <div class="rl-pours">
        <button type="button" class="rl-hold rl-hold-coffee" data-pour="0"><b>Coffee</b><small>Hold to pour</small></button>
        <button type="button" class="rl-hold rl-hold-milk" data-pour="1"><b>Milk</b><small>Hold to pour</small></button>
        <button type="button" class="btn btn-primary" data-sip disabled>That’s my drink</button>
      </div>`;
    const canvas = $(".rl-glass", stage);
    const ctx = canvas.getContext("2d");
    const size = Math.min(devicePixelRatio || 1, 2);
    const w = stage.clientWidth, h = stage.clientHeight;
    canvas.width = w * size;
    canvas.height = h * size;
    ctx.scale(size, size);
    // A ribbed glass, a little narrower at the foot, seen slightly from above
    const G = { top: h * (h < 700 ? 0.38 : 0.31), foot: clamp($(".rl-pours", stage).offsetTop - 22, h * 0.675, h * 0.7), // clear of the buttons on short screens
      half: Math.min(w * 0.225, h * 0.122), taper: 0.8 };
    const tall = G.foot - G.top, mid = w / 2, FLAT = 0.17, WALL = 6, BASE = Math.max(16, tall * 0.075);
    const full = () => layers.reduce((sum, l) => sum + l.much, 0);
    const milk = () => layers.reduce((sum, l) => sum + l.milk * l.much, 0) / (full() || 1);
    const yOf = level => G.foot - BASE - (tall - BASE - G.half * 0.4) * level;
    const halfAt = y => G.half * (G.taper + (1 - G.taper) * ((G.foot - y) / tall));
    const light = a => `rgb(255 253 250 / ${a})`, shade = a => `rgb(60 32 20 / ${a})`;
    // Beads of cold on the outside, always in the same places
    const BEADS = [[-0.7, 0.16, 2], [-0.34, 0.11, 1.5], [0.2, 0.18, 2.3], [0.52, 0.1, 1.6], [0.78, 0.2, 1.8], [-0.52, 0.43, 2], [0.1, 0.52, 1.6], [0.66, 0.47, 2.4], [-0.16, 0.7, 2], [0.42, 0.76, 1.5], [-0.74, 0.74, 1.6]];

    // The outline of the glass, or of the space inside it
    function glassPath(inset, foot = G.foot) {
      const a = halfAt(G.top) - inset, b = halfAt(foot) - inset, r = Math.min(16, b * 0.3);
      ctx.beginPath();
      ctx.moveTo(mid - a, G.top);
      ctx.lineTo(mid - b, foot - r);
      ctx.bezierCurveTo(mid - b, foot + b * FLAT * 0.75, mid - b * 0.5, foot + b * FLAT, mid, foot + b * FLAT);
      ctx.bezierCurveTo(mid + b * 0.5, foot + b * FLAT, mid + b, foot + b * FLAT * 0.75, mid + b, foot - r);
      ctx.lineTo(mid + a, G.top);
      ctx.ellipse(mid, G.top, a, a * FLAT, 0, 0, Math.PI, true);
      ctx.closePath();
    }
    function oval(y, rx, from = 0, to = 7) {
      ctx.beginPath();
      ctx.ellipse(mid, y, rx, rx * FLAT, 0, from, to);
    }
    // Everything from this level down; its front edge curves with the glass
    function band(level, colour, t, swell) {
      const y = yOf(level), r = halfAt(y) - WALL;
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(mid - G.half, G.foot + 30);
      ctx.lineTo(mid - G.half, y);
      for (let i = 0; i <= 32; i++) {
        const u = i / 16 - 1, bow = Math.sqrt(1 - u * u);
        ctx.lineTo(mid + u * r, y + r * FLAT * bow + (Math.sin(i * 0.4 + t * 2 + level * 20) + Math.sin(i * 0.19 - t * 1.3) * 0.7) * swell * bow);
      }
      ctx.lineTo(mid + G.half, y);
      ctx.lineTo(mid + G.half, G.foot + 30);
      ctx.fill();
    }
    // One clear cube: a lit top and two sides
    function cube(x, y, s, turn, clear) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      ctx.lineJoin = "round";
      const q = s * 0.5, d = s * 0.27;
      const side = (points, a) => {
        ctx.beginPath();
        points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.closePath();
        ctx.fillStyle = ctx.strokeStyle = light(a * clear);
        ctx.lineWidth = s * 0.1; // rounds the corners
        ctx.stroke();
        ctx.fill();
      };
      side([[-q, -d], [0, 0], [0, s * 0.56], [-q, s * 0.3]], 0.3);
      side([[q, -d], [0, 0], [0, s * 0.56], [q, s * 0.3]], 0.17);
      side([[-q, -d], [0, -d * 2], [q, -d], [0, 0]], 0.5);
      ctx.strokeStyle = light(0.85 * clear);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-q * 0.92, -d * 0.9);
      ctx.lineTo(0, 0.5);
      ctx.lineTo(q * 0.92, -d * 0.9);
      ctx.moveTo(0, 1);
      ctx.lineTo(0, s * 0.42);
      ctx.stroke();
      ctx.restore();
    }
    // The ribs: each one catches the sun on its left and is a touch darker on its right
    function ribs() {
      const n = 11, up = G.top + tall * 0.3, low = G.foot - BASE * 0.7, step = Math.PI / n;
      const at = (angle, y) => [mid + Math.sin(angle) * (halfAt(y) - 1.5), y + Math.cos(angle) * halfAt(y) * FLAT];
      for (let i = 0; i < n; i++) {
        const from = -Math.PI / 2 + i * step;
        const strip = (a, b, colour) => {
          const [x1, y1] = at(from + step * a, up), [x2, y2] = at(from + step * b, up), [x3, y3] = at(from + step * b, low), [x4, y4] = at(from + step * a, low);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.lineTo(x3, y3);
          ctx.lineTo(x4, y4);
          ctx.fillStyle = colour;
          ctx.fill();
        };
        const sunny = [0.2, 0.42, 0.5, 0.3, 0.2, 0.15, 0.14, 0.14, 0.18, 0.28, 0.2][i];
        strip(0.1, 0.36, light(sunny));
        strip(0.36, 0.52, light(sunny * 0.4));
        strip(0.8, 1, shade(0.13));
        const [x1, y1] = at(from + step * 0.04, up), [x2, y2] = at(from + step * 0.96, up);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 - Math.max(5, (x2 - x1) * 0.62), x2, y2);
        ctx.strokeStyle = light(0.6);
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }
    function draw(ms) {
      const t = still() ? 0 : ms / 1000, level = full(), foot = halfAt(G.foot);
      ctx.clearRect(0, 0, w, h);
      // Late sun throws the glass's shadow across the counter, with the drink's colour glowing in it
      const cast = (near, far, long, colour, alpha) => {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(mid - foot * near, G.foot + foot * FLAT * 0.4);
        ctx.lineTo(mid + foot * near, G.foot);
        ctx.lineTo(mid + foot * (near + far), G.foot + h * long);
        ctx.quadraticCurveTo(mid + foot * far, G.foot + h * (long + 0.012), mid + foot * (far - near * 0.9), G.foot + h * long);
        ctx.fill();
        ctx.globalAlpha = 1;
      };
      cast(0.96, 1.5, 0.055, "#2b1d16", 0.17);
      cast(0.5, 1.35, 0.046, level > 0.02 ? blend(milk()) : "#fff6e6", level > 0.02 ? 0.42 : 0.3);
      ctx.fillStyle = shade(0.3);
      oval(G.foot + foot * FLAT * 0.35, foot * 1.02);
      ctx.fill();

      // The glass itself, then the hollow in it
      glassPath(0);
      ctx.fillStyle = light(0.3);
      ctx.fill();
      ctx.save();
      glassPath(WALL, G.foot - BASE);
      ctx.fillStyle = light(0.2);
      ctx.fill();
      ctx.clip();
      // Draw from the top layer down, so each lower one covers what's beneath its edge.
      // Where two layers meet, in-between shades make them drift into each other.
      let edge = level;
      const lively = pouring === null ? 0.7 : 2.2;
      for (let i = layers.length - 1; i >= 0; i--) {
        const above = layers[i + 1];
        if (!above) band(edge, blend(layers[i].milk), t, lively);
        else {
          const soft = Math.min(0.07, above.much * 0.45, layers[i].much * 0.45);
          for (let n = 0; n < 6; n++) band(edge + soft * (1 - n * 0.45), blend(above.milk + (layers[i].milk - above.milk) * ((n + 1) / 7)), t + n * 0.7, 2.4 + n * 0.25);
          band(edge - soft * 1.8, blend(layers[i].milk), t + 4, 3);
        }
        edge -= layers[i].much;
      }
      const y = yOf(level), wide = halfAt(y) - WALL, last = layers[layers.length - 1];
      if (level > 0.01) {
        // The top of the drink, a shade lighter, with a bright line where it meets the glass
        ctx.fillStyle = blend(last.milk);
        oval(y, wide);
        ctx.fill();
        ctx.fillStyle = light(last.milk ? 0.45 : 0.17);
        ctx.fill();
      }
      // Ice settles at the bottom, then floats up with the drink
      const want = clamp(level - 0.17, 0, 1), s = G.half * 0.62, floats = level > 0.2;
      ice += (want - ice) * 0.12;
      const cubes = clear => [[0.04, 0.205, 0.14], [-0.43, 0.1, -0.24], [0.45, 0.085, 0.3], [-0.03, 0.01, -0.1]].forEach(([dx, up, turn], i) => {
        const bob = floats ? Math.sin(t * 1.5 + i * 2) * 2 : 0;
        cube(mid + dx * wide, yOf(ice + up) - s * 0.3 + bob, s, turn + (floats ? Math.sin(t * 0.9 + i) * 0.045 : 0), clear);
      });
      // Bright where it stands out of the drink, faint below
      const part = (edgeY, clear) => {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, edgeY);
        ctx.lineTo(mid - wide, y);
        ctx.ellipse(mid, y, wide, wide * FLAT, 0, Math.PI, 0, true);
        ctx.lineTo(w, edgeY);
        ctx.clip();
        cubes(clear);
        ctx.restore();
      };
      if (level > 0.01) part(h, last.milk ? 0.5 : 0.36), part(0, 1);
      else cubes(1);
      if (level > 0.01) {
        ctx.strokeStyle = light(last.milk ? 0.9 : 0.5);
        ctx.lineWidth = 1.5;
        oval(y, wide - 1, 0.1, Math.PI - 0.1);
        ctx.stroke();
      }
      if (pouring !== null) {
        const x = mid + G.half * 0.12, sway = Math.sin(t * 9) * 1.2;
        [0, 0.5].forEach(k => {
          const ring = (t * 1.6 + k) % 1;
          ctx.strokeStyle = light(0.5 * (1 - ring));
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(x, y, 8 + ring * wide * 0.6, (8 + ring * wide * 0.6) * FLAT * 1.4, 0, 0, 7);
          ctx.stroke();
        });
        ctx.fillStyle = blend(pouring);
        ctx.beginPath();
        ctx.moveTo(x - 6, G.top - 30);
        ctx.lineTo(x + 6, G.top - 30);
        ctx.quadraticCurveTo(x + 3 + sway, (G.top + y) / 2, x + 4.5 + sway, y + 2);
        ctx.quadraticCurveTo(x + sway, y + 6, x - 4.5 + sway, y + 2);
        ctx.quadraticCurveTo(x - 3 + sway, (G.top + y) / 2, x - 6, G.top - 30);
        ctx.fill();
        ctx.strokeStyle = light(pouring ? 0.9 : 0.28);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x - 2.5, G.top - 28);
        ctx.quadraticCurveTo(x - 1 + sway, (G.top + y) / 2, x - 1.5 + sway, y - 3);
        ctx.stroke();
      }
      ctx.restore();

      // The thick foot: light gathers in it
      ctx.save();
      glassPath(0);
      ctx.clip();
      ctx.strokeStyle = light(0.75);
      ctx.lineWidth = 2;
      oval(G.foot - BASE * 0.42, foot * 0.86, 0.25, Math.PI - 0.25);
      ctx.stroke();
      ctx.strokeStyle = shade(0.16);
      ctx.lineWidth = 3;
      oval(G.foot - BASE * 0.12, foot * 0.9, 0.3, Math.PI - 0.3);
      ctx.stroke();
      ribs();
      ctx.restore();

      // Sun down the smooth part of the glass, and the beads of cold once there's a drink in it
      const streak = (dx, from, to, width, a) => {
        ctx.strokeStyle = light(a);
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(mid + dx * halfAt(G.top + tall * from), G.top + tall * from);
        ctx.lineTo(mid + dx * halfAt(G.top + tall * to), G.top + tall * to);
        ctx.stroke();
      };
      streak(-0.78, 0.085, 0.27, 6, 0.72);
      streak(-0.62, 0.1, 0.2, 2.5, 0.5);
      streak(0.84, 0.08, 0.25, 2.5, 0.5);
      const cold = clamp((level - 0.25) * 3, 0, 1);
      if (cold) BEADS.forEach(([dx, down, r]) => {
        const by = G.top + tall * (0.06 + down * 0.88), bx = mid + dx * halfAt(by) * 0.96;
        ctx.fillStyle = shade(0.2 * cold);
        ctx.beginPath();
        ctx.ellipse(bx + 0.5, by + 0.9, r, r * 1.25, 0, 0, 7);
        ctx.fill();
        ctx.fillStyle = light(0.75 * cold);
        ctx.beginPath();
        ctx.ellipse(bx, by, r * 0.85, r * 1.1, 0, 0, 7);
        ctx.fill();
      });

      // Its edge: a fine line, darker outside, and a round lip
      glassPath(-0.8);
      ctx.strokeStyle = shade(0.2);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      glassPath(0.8);
      ctx.strokeStyle = light(0.92);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = shade(0.16);
      ctx.lineWidth = 1.2;
      oval(G.top + 2.4, G.half - 3);
      ctx.stroke();
      ctx.strokeStyle = light(0.95);
      ctx.lineWidth = 3;
      oval(G.top, G.half - 1);
      ctx.stroke();

      if (pouring !== null) {
        // The part of the stream above the glass, and the little jug it comes from
        const x = mid + G.half * 0.12, y = G.top - 34;
        ctx.fillStyle = blend(pouring);
        ctx.fillRect(x - 6, y, 12, 34 - G.half * FLAT * 0.4);
        ctx.save();
        ctx.translate(x - 2, y + 2);
        ctx.rotate(-1.02 + Math.sin(t * 5) * 0.015);
        ctx.lineWidth = 7;
        ctx.strokeStyle = "#7d4a4a";
        ctx.beginPath();
        ctx.arc(62, 32, 15, -1.5, 1.5);
        ctx.stroke();
        ctx.fillStyle = "#7d4a4a";
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(56, 0);
        ctx.quadraticCurveTo(66, 58, 56, 62);
        ctx.lineTo(14, 62);
        ctx.quadraticCurveTo(4, 58, 10, 14);
        ctx.fill();
        ctx.fillStyle = blend(pouring);
        ctx.fillRect(4, 0, 48, 5);
        ctx.restore();
      }
    }
    function frame(ms) {
      const passed = Math.min(50, ms - (before || ms)) / 1000;
      before = ms;
      if (pouring !== null) {
        const top = layers[layers.length - 1];
        if (!top || top.milk !== pouring) layers.push({ milk: pouring, much: 0 });
        layers[layers.length - 1].much += Math.min(passed * 0.27, 1 - full());
        $("[data-sip]", stage).disabled = full() < 0.22;
        if (full() >= 0.999) {
          pouring = null;
          sip();
        }
      }
      draw(ms);
      raf = requestAnimationFrame(frame);
    }

    function hold(e) {
      const button = e.target.closest("[data-pour]");
      if (!button || done) return;
      if (e.type === "keydown") {
        if (e.key !== " " && e.key !== "Enter") return;
        e.preventDefault();
      }
      pouring = Number(button.dataset.pour);
      $$(".rl-hold", stage).forEach(b => b.classList.toggle("on", b === button));
    }
    function letGo() {
      pouring = null;
      $$(".rl-hold", stage).forEach(b => b.classList.remove("on"));
      if (!done && full() > 0.05) $("[data-say]", stage).textContent = full() < 0.22 ? "A little more." : "Looking good. More, or is that it?";
    }
    function sip() {
      if (done) return;
      done = true;
      letGo();
      stage.classList.add("rl-poured");
      const drink = DRINKS.find(d => milk() <= d.upTo);
      const city = lastCity();
      const serves = drink.find ? best(city, c => (c.dishes || []).some(d => drink.find.test(d))) : [];
      const nerds = best(city, c => c.kinds.includes("coffee"));
      const cafes = (serves.length ? serves : nerds.length ? nerds : best(city, () => true)).slice(0, 2);
      finish(stage, {
        small: drink.an ? `You made ${drink.an}` : "You poured",
        title: drink.name,
        text: `${drink.about} ${serves.length ? `Known for it in ${esc(city)}:` : `Good coffee in ${esc(city)}:`}`,
        cafes,
        find: drink.find,
        go: [`More coffee in ${city}`, () => goExplore(city, "coffee")],
        again: "Pour another"
      });
      // The glass moves up to stand in the space left above the card
      const card = $(".rl-sheet", stage).offsetTop, rim = G.top - G.half * FLAT, room = card - 70;
      const fit = clamp((room - 26) / (G.foot - rim), 0.3, 0.95), floor = card - 18;
      canvas.style.transformOrigin = `50% ${G.foot}px`;
      canvas.style.transform = `translateY(${floor - G.foot}px) scale(${fit})`;
      $(".rl-counter", stage).style.height = `${h - floor + (h * 0.03 + 4) * fit}px`;
    }
    const pours = $(".rl-pours", stage);
    pours.addEventListener("pointerdown", hold);
    pours.addEventListener("keydown", hold);
    pours.addEventListener("contextmenu", e => e.preventDefault()); // a long press on Android
    const ENDS = ["pointerup", "pointercancel", "keyup", "blur"];
    ENDS.forEach(name => addEventListener(name, letGo));
    $("[data-sip]", stage).addEventListener("click", sip);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ENDS.forEach(name => removeEventListener(name, letGo));
    };
  }

  /* ==================== 4. Your cafe, on a card ==================== */
  const SAMPLES = [["card-hearts", "Two flat whites"], ["card-croissant", "Coffee and croissants"], ["card-table", "A table by the window"]];

  function cardReel(stage) {
    const city = lastCity();
    const cafe = best(city, () => true)[0];
    const mood = MOODS.find(m => m.kind === cafe.kinds[0]);
    const looks = { polaroid: tplPolaroid, espresso: tplEspresso, receipt: tplReceipt, stamp: tplStamp };
    const order = ["stamp", "polaroid", "espresso", "receipt"];
    let photo = null, own = false, gone = false, busy = false;
    stage.innerHTML = `
      <div class="rl-head"><h3>Every good cafe<br>deserves a postcard</h3></div>
      <div class="rl-deck">${order.map(id => `<canvas width="540" height="960" data-look="${id}" aria-hidden="true"></canvas>`).join("")}</div>
      <button type="button" class="rl-flick" data-flick><span data-name aria-live="polite"></span><small>Swipe for the next look</small></button>
      <div class="rl-photos" role="group" aria-label="Photo on the card">
        ${SAMPLES.map(([name, words], i) => `<button type="button" data-photo="${name}" aria-pressed="${!i}" aria-label="${words}"><img src="${pic(name)}" alt=""></button>`).join("")}
        <label class="rl-own">${LI("camera")}<span>Yours</span><input type="file" accept="image/*" aria-label="Use a photo of your own"></label>
      </div>
      <div class="rl-acts"><button type="button" class="btn btn-primary" data-save>Use my own photo</button><button type="button" class="btn btn-cream" data-next>First reel</button></div>
      <p class="rl-small" data-note>Your photo stays on your phone or computer.</p>`;
    const deck = $(".rl-deck", stage);
    const details = () => ({ c: cafe, img: photo, mem: {}, stars: 0, dish: (cafe.dishes || [])[0] || "", loved: false, note: "", mood: mood ? mood.title : "Good vibes", who: "", date: new Date() });

    function paint(canvas) {
      const ctx = canvas.getContext("2d");
      ctx.setTransform(canvas.width / 1080, 0, 0, canvas.width / 1080, 0, 0);
      looks[canvas.dataset.look](ctx, 1080, 1920, details());
      addGrain(ctx, 1080, 1920, canvas.dataset.look === "espresso" ? 0.09 : 0.07);
    }
    async function paintAll() {
      for (const id of order.slice()) {
        if (gone) return;
        paint($(`[data-look="${id}"]`, deck));
        await wait(0);
      }
      deck.classList.add("ready");
    }
    function stack() {
      order.forEach((id, i) => {
        const card = $(`[data-look="${id}"]`, deck);
        card.style.zIndex = 9 - i;
        card.style.transform = ["none", "translate(9%, 1%) rotate(6deg) scale(.95)", "translate(-9%, 1%) rotate(-6deg) scale(.95)", "scale(.9)"][i];
      });
      $("[data-name]", stage).textContent = SHARE_TPLS.find(t => t.id === order[0]).name;
    }
    async function flick(way) {
      if (busy) return;
      busy = true;
      const card = $(`[data-look="${order[0]}"]`, deck);
      if (!still()) {
        card.style.transform = `translate(${way * 130}%, -4%) rotate(${way * 20}deg)`;
        await wait(260);
      }
      order.push(order.shift());
      stack();
      busy = false;
    }
    async function use(src, isOwn) {
      const image = await loadImg(src);
      if (gone) return;
      if (!image) {
        $("[data-note]", stage).textContent = "That photo wouldn’t open. Try another one.";
        return;
      }
      photo = image;
      own = isOwn;
      $("[data-save]", stage).textContent = own ? "Save this card" : "Use my own photo";
      $("[data-note]", stage).textContent = own ? "Pick any cafe on Crema to make a card with its name." : "Your photo stays on your phone or computer.";
      await paintAll();
    }
    // The saved picture is drawn again at full size
    async function save() {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1920;
      canvas.dataset.look = order[0];
      paint(canvas);
      const blob = await new Promise(done => canvas.toBlob(done, "image/png"));
      const file = new File([blob], `crema-${order[0]}.png`, { type: "image/png" });
      if (matchMedia("(pointer: coarse)").matches && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file] }).catch(() => {});
        return;
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 4000);
      $("[data-note]", stage).textContent = "Saved. It’s in your downloads.";
    }

    let start = null;
    deck.addEventListener("pointerdown", e => {
      if (busy) return;
      start = e.clientX;
      deck.setPointerCapture(e.pointerId);
      deck.classList.add("held");
    });
    deck.addEventListener("pointermove", e => {
      if (start === null) return;
      const x = e.clientX - start;
      $(`[data-look="${order[0]}"]`, deck).style.transform = `translateX(${x}px) rotate(${x / 18}deg)`;
    });
    const drop = e => {
      if (start === null) return;
      const x = e.clientX - start;
      start = null;
      deck.classList.remove("held");
      if (e.type === "pointerup" && (Math.abs(x) > 60 || Math.abs(x) < 5)) flick(x < 0 ? -1 : 1);
      else stack();
    };
    deck.addEventListener("pointerup", drop);
    deck.addEventListener("pointercancel", drop);
    stage.addEventListener("click", e => {
      const thumb = e.target.closest("[data-photo]");
      if (thumb) {
        $$("[data-photo]", stage).forEach(b => b.setAttribute("aria-pressed", b === thumb));
        use(pic(thumb.dataset.photo), false);
      } else if (e.target.closest("[data-flick]")) flick(1);
      else if (e.target.closest("[data-save]")) own ? save() : $(".rl-own input", stage).click();
    });
    $(".rl-own input", stage).addEventListener("change", e => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      $$("[data-photo]", stage).forEach(b => b.setAttribute("aria-pressed", "false"));
      use(URL.createObjectURL(file), true);
    });
    stack();
    shareFonts().then(() => gone || use(pic(SAMPLES[0][0]), false));
    return () => {
      gone = true;
    };
  }

  /* ==================== The four, and their moving covers ==================== */
  const LIST = [
    {
      id: "window", title: "Wipe the window", line: "There’s a cafe behind it", play: windowReel,
      cover: `<svg viewBox="0 0 270 440" preserveAspectRatio="xMidYMid slice"><defs><mask id="rlWipe"><rect width="270" height="440" fill="#fff"/><path class="rc-wipe" pathLength="1" d="M34 190C90 130 200 130 238 176S60 214 40 256 210 246 236 300 90 320 60 350"/></mask></defs>
        <image href="${pic("window-lights")}" width="270" height="480" preserveAspectRatio="xMidYMid slice"/><g mask="url(#rlWipe)"><image href="reels/window-steam.jpg" width="270" height="480" preserveAspectRatio="none"/></g></svg>`
    },
    {
      id: "pick", title: "This or that", line: "Four picks, one mood board", play: pickReel,
      cover: `<i class="rc-print rc-a"><img src="${pic("pick-two")}" alt="" loading="lazy"></i><i class="rc-print rc-b"><img src="${pic("pick-plants")}" alt="" loading="lazy"></i><i class="rc-print rc-c"><img src="${pic("pick-cake")}" alt="" loading="lazy"></i>`
    },
    {
      id: "pour", title: "Pour yourself one", line: "Hold, stop, see what you made", play: pourReel,
      cover: `<svg viewBox="0 0 270 440" preserveAspectRatio="xMidYMid slice"><defs><clipPath id="rlGlass"><path d="M84 146L94.4 314C94.4 331.2 114.7 332.9 135 332.9S175.6 331.2 175.6 314L186 146Z"/></clipPath></defs>
        <g fill="#fff6e6" opacity=".6"><path d="M20 60 92 30V122L20 152ZM104 25 176 -5V87L104 117ZM20 166 92 136V228L20 258ZM104 131 176 101V193L104 223Z"/></g>
        <path d="M0 322H270V440H0Z" fill="#a9785f"/><path d="M96 346 180 340 262 370Q220 380 168 372Z" fill="#2b1d16" opacity=".17"/><ellipse cx="135" cy="343" rx="46" ry="8" fill="#3c2014" opacity=".3"/>
        <path d="M79 146L90.2 328C90.2 345.7 112.6 347.6 135 347.6S179.8 345.7 179.8 328L191 146Z" fill="#fffdfa" opacity=".42"/>
        <g clip-path="url(#rlGlass)"><g class="rc-rise"><path d="M60 178q20-7 40 0t40 0 40 0 40 0V350H60Z" fill="#fbf3e7"/><path d="M60 212q20 9 40 0t40 0 40 0 40 0V350H60Z" fill="#d6b99a"/><path d="M60 232q20-9 40 0t40 0 40 0 40 0V350H60Z" fill="#9a6f52"/><path d="M60 254q20 8 40 0t40 0 40 0 40 0V350H60Z" fill="#4a2b1e"/>
        <g fill="#fffdfa"><g transform="translate(118 176)rotate(-10)"><path d="M-13.5 -7.3L0 0V15.1L-13.5 8.1Z" opacity=".55"/><path d="M13.5 -7.3L0 0V15.1L13.5 8.1Z" opacity=".32"/><path d="M-13.5 -7.3L0 -14.6 13.5 -7.3 0 0Z" opacity=".85"/></g><g transform="translate(151 179)rotate(14)"><path d="M-13.5 -7.3L0 0V15.1L-13.5 8.1Z" opacity=".55"/><path d="M13.5 -7.3L0 0V15.1L13.5 8.1Z" opacity=".32"/><path d="M-13.5 -7.3L0 -14.6 13.5 -7.3 0 0Z" opacity=".85"/></g></g></g></g>
        <path d="M83.5 206.3L84 207.2 91.1 331.1 90.6 330.3ZM87.2 209.3L89.5 210.2 95.8 333.6 93.9 332.9ZM96.7 212L100.5 212.6 105.3 335.7 102 335.2ZM110.8 213.9L115.7 214.3 118.4 337.2 114.2 336.8ZM127.8 214.8L133.2 214.9 133.5 337.7 128.8 337.6ZM145.7 214.7L150.9 214.5 148.7 337.3 144.2 337.5ZM162.3 213.6L166.7 213 162.3 336.1 158.5 336.5ZM175.6 211.5L178.7 210.7 172.6 334.1 170 334.7ZM184 208.8L185.4 207.9 178.4 331.6 177.2 332.4Z" fill="#fffdfa" opacity=".26"/><path d="M85.5 208.5L86.6 209.1 93.3 332.6 92.3 332.1ZM93.3 211.2L95.5 211.7 101 335 99.1 334.5ZM106.2 213.4L109.2 213.7 112.8 336.7 110.2 336.4ZM122.5 214.7L126.1 214.8 127.3 337.6 124.3 337.5ZM140.4 214.9L143.9 214.8 142.7 337.6 139.6 337.7ZM157.6 214L160.8 213.7 157.2 336.7 154.5 336.9ZM172.1 212.2L174.5 211.7 169 335 166.9 335.4ZM182.1 209.6L183.4 209.1 176.7 332.6 175.5 333.1ZM186.4 206.6L186.5 206 179.4 330 179.3 330.5Z" fill="#3c2014" opacity=".13"/><path d="M83.5 206.1Q84.9 203.5 86.3 208.9M86.8 209.2Q90.9 205.5 95.1 211.6M96 211.8Q102.3 205.2 108.6 213.7M109.9 213.8Q117.6 205 125.3 214.8M126.8 214.8Q135 204.9 143.2 214.8M144.7 214.8Q152.4 205 160.1 213.8M161.4 213.7Q167.7 205.2 174 211.8M174.9 211.6Q179.1 205.5 183.2 209.2M183.7 208.9Q185.1 203.5 186.5 206.1" fill="none" stroke="#fffdfa" stroke-width="1.2" opacity=".65"/>
        <g fill="none" stroke="#fffdfa" stroke-linecap="round"><path d="M99.2 337Q135 349 170.8 337" stroke-width="1.6" opacity=".75"/><path d="M91 164 94 196" stroke-width="5" opacity=".7"/><path d="M79.6 146L90.8 328C90.8 345.6 112.9 347.5 135 347.5S179.2 345.6 179.2 328L190.4 146" stroke-width="1.8"/><ellipse cx="135" cy="146" rx="55" ry="9.5" stroke-width="2.6"/></g></svg>`
    },
    {
      id: "card", title: "Send a postcard", line: "Your photo, four looks", play: cardReel,
      cover: ["espresso", "polaroid", "stamp"].map((n, i) => `<img class="rc-card rc-card-${i}" src="${pic("look-" + n)}" alt="" loading="lazy">`).join("")
    }
  ];

  /* ==================== The player ==================== */
  let dialog, now = -1, tidy = null;
  const played = new Set();

  function build() {
    dialog = node(`
      <dialog class="rl" aria-label="Crema reels">
        <button type="button" class="rl-side rl-prev" data-step="-1" aria-label="Previous reel">${BACK}</button>
        <div class="rl-phone" tabindex="-1" autofocus>
          <div class="rl-stage-wrap"></div>
          <div class="rl-top">
            <div class="rl-bars">${LIST.map((r, i) => `<button type="button" data-reel="${i}" aria-label="${r.title}"><i></i></button>`).join("")}</div>
            <div class="rl-line"><span></span>
              <button type="button" class="rl-icon" data-link aria-label="Copy the link to this reel">${LINK}</button>
              <button type="button" class="rl-icon" data-shut aria-label="Close the reels">${ICON.close}</button></div>
          </div>
          <p class="sr-only" role="status" data-status></p>
        </div>
        <button type="button" class="rl-side rl-next" data-step="1" aria-label="Next reel">${ARROW}</button>
      </dialog>`);
    document.body.append(dialog);
    dialog.addEventListener("click", e => {
      const hit = s => e.target.closest(s);
      if (e.target === dialog || hit("[data-shut]")) leave();
      else if (hit("[data-reel]")) show(Number(hit("[data-reel]").dataset.reel));
      else if (hit("[data-step]")) show(now + Number(hit("[data-step]").dataset.step));
      else if (hit("[data-next]")) show(now + 1);
      else if (hit("[data-again]")) show(now);
      else if (hit("[data-link]")) copyLink(hit("[data-link]"));
      else if (hit("[data-cafe]")) {
        const id = hit("[data-cafe]").dataset.cafe;
        shut();
        openCafe(id);
      }
    });
    dialog.addEventListener("cancel", e => {
      e.preventDefault();
      leave();
    });
  }

  function show(i) {
    now = (i + LIST.length) % LIST.length;
    const reel = LIST[now];
    if (tidy) tidy();
    const stage = node(`<div class="rl-stage rl-is-${reel.id}"></div>`);
    $(".rl-stage-wrap", dialog).replaceChildren(stage);
    dialog.dataset.on = reel.id;
    $(".rl-line span", dialog).textContent = reel.title;
    $$(".rl-bars button", dialog).forEach((b, n) => {
      b.classList.toggle("played", played.has(n));
      if (n === now) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
    tidy = reel.play(stage) || null;
  }

  // The sheet of paper every reel ends on
  function finish(stage, { small, title, text, cafes = [], find, go, again }) {
    played.add(now);
    $$(".rl-bars button", dialog)[now].classList.add("played");
    const sheet = node(`
      <div class="rl-sheet" role="group" aria-label="${esc(title)}">
        <p class="rl-kicker">${esc(small)}</p><h3 tabindex="-1">${esc(title)}</h3><p>${text}</p>
        ${cafes.map(c => cafeRow(c, find)).join("")}
        <div class="rl-acts"><button type="button" class="btn btn-primary" data-go>${esc(go[0])}</button><button type="button" class="btn btn-ghost" data-next>Next reel</button>
          <button type="button" class="btn btn-ghost" data-again>${again}</button></div>
      </div>`);
    $("[data-go]", sheet).addEventListener("click", () => {
      shut();
      go[1]();
    });
    stage.append(sheet);
    $("h3", sheet).focus({ preventScroll: true });
  }

  async function copyLink(button) {
    const url = `${location.origin}${location.pathname}#/reel/${LIST[now].id}`;
    if (matchMedia("(pointer: coarse)").matches && navigator.share) {
      navigator.share({ title: `${LIST[now].title} · Crema`, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch (e) {
      $("[data-status]", dialog).textContent = "The link couldn’t be copied.";
      return;
    }
    button.innerHTML = TICK;
    $("[data-status]", dialog).textContent = "Link copied.";
    setTimeout(() => (button.innerHTML = LINK), 1800);
  }

  function open(id) {
    if (!dialog) build();
    if (dialog.open) return;
    // An extra step in the history, so the phone's Back button closes the reel, not Crema
    history.pushState({ reel: true }, "", location.href);
    document.documentElement.classList.add("rl-open");
    dialog.showModal();
    show(Math.max(0, LIST.findIndex(r => r.id === id)));
  }
  function shut() {
    if (!dialog || !dialog.open) return;
    if (tidy) tidy();
    tidy = null;
    $(".rl-stage-wrap", dialog).replaceChildren();
    dialog.close();
    document.documentElement.classList.remove("rl-open");
  }
  function leave() {
    shut();
    if (history.state && history.state.reel) history.back();
  }

  /* ---------- On the home page ---------- */
  function start() {
    const section = node(`
      <section class="reels reveal" id="reels" aria-labelledby="reelsTitle">
        <div class="section-head"><h2 id="reelsTitle">Reels you can touch</h2><p>Wipe, pick, pour and send. Each one ends at a cafe.</p></div>
        <div class="rl-pins">${LIST.map(r => `
          <button type="button" class="rl-pin" data-reel-open="${r.id}">
            <span class="rc rc-${r.id}" aria-hidden="true">${r.cover}</span>
            <b>${r.title}</b><small>${r.line}</small>
          </button>`).join("")}</div>
      </section>`);
    section.addEventListener("click", e => {
      const pin = e.target.closest("[data-reel-open]");
      if (pin) open(pin.dataset.reelOpen);
    });
    // The covers only move while they can be seen
    if ("IntersectionObserver" in window) new IntersectionObserver(seen => section.classList.toggle("moving", seen[0].isIntersecting)).observe(section);
    $("#search").after(section);
    addEventListener("popstate", shut);
    addEventListener("hashchange", fromLink);
    fromLink();
  }
  // A link straight to one reel, like #/reel/pour. It waits for the opening quote to finish.
  function fromLink() {
    const id = (/^#\/reel\/(\w+)/.exec(location.hash) || [])[1];
    if (!id) return;
    history.replaceState(null, "", "#/");
    const go = () => ($("#splash").hidden ? open(id) : setTimeout(go, 150));
    go();
  }

  return { start, open };
})();
reels.start();
