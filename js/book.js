/* ==========================================================================
   Crema · book.js
   The journal as a book you page through (after Vengeance UI's Interactive Book).
     book.render()  draws it on the journal page: a cover, a list, then a spread for each cafe
     book.open(id)  turns to a cafe's page
     book.soon()    redraws it a moment after a note, rating or date changes
   Drag a page, tap a side, use the arrows or the arrow keys. On phones it shows one page at a time.
   Before anything is saved, it opens with example pages, marked as examples.
   Styles are in css/book.css.
   ========================================================================== */
const book = (() => {
  const MOST = 12;
  const arrow = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const NOTES = ["Got the window seat. Stayed for a second cup.", "Came for the coffee, stayed for the feeling.", "Bring a friend next time, and an empty stomach."];
  let at = 0, shown = [], wanted = "", leaves = [], made = "", single = false, timer, wired = false, opened = false;

  const small = matchMedia("(max-width: 760px)");
  const stamp = d => {
    const t = d && new Date(d + "T12:00");
    return t && !isNaN(t) ? `<p class="bk-stamp" aria-label="Visited ${t.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}"><b>${t.getDate()}</b>${t.toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</p>` : "";
  };
  // The mark a cup leaves on a page
  const CUP_MARK = '<svg class="bk-mark-ring" viewBox="0 0 120 120" aria-hidden="true"><path d="M60 8c31-2 53 22 52 52-1 30-24 53-53 52C29 111 7 88 8 59 9 31 31 9 58 8"/><path d="M64 14c24 2 42 21 42 46 0 26-20 46-46 46"/><path d="M15 66c2 20 14 34 32 39"/></svg>';

  // The city's landmark, printed along the foot of a page (js/monuments.js)
  const town = city => `<span class="bk-town band-near city-${city.toLowerCase().replace(/\W+/g, "-")}" aria-hidden="true"><svg viewBox="0 0 300 136">${monument(city)}</svg></span>`;

  /* ---------- What's on each page ---------- */
  const photo = (e, own) => `
    <button type="button" class="bk-photo" data-bk-open="${e.c.id}" aria-label="Open ${esc(e.c.name)}">
      <span style="background:${grad(e.c.name)}">${own ? `<img src="${esc(own)}" alt="">` : photoHtml(e.c, 640, 640)}</span>
      <em>${esc(e.m.had || e.c.city)}</em>
    </button>`;
  const badge = e => (e.sample ? '<span class="bk-sample">Example page</span>' : "");
  const about = e => `
    <h3>${esc(e.c.name)}</h3>
    <p class="bk-where">${esc(e.c.area + ", " + e.c.city)}</p>
    ${e.m.visited ? `<p class="bk-stars" aria-label="${e.m.rating ? `My rating: ${e.m.rating} of 5` : "Not rated yet"}">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= e.m.rating ? "on" : ""}">${LI("cup")}</i>`).join("")}</p>` : ""}`;
  const words = (e, n) => `
    <p class="bk-note">${esc(e.m.note || (e.m.visited ? "No note yet. What do you remember?" : "Not been yet. This page is waiting."))}</p>
    ${e.m.had || e.m.with ? `<p class="bk-had">${[e.m.had && "Had " + esc(e.m.had), e.m.with && "With " + esc(e.m.with)].filter(Boolean).join("<br>")}</p>` : ""}
    ${stamp(e.m.date)}
    ${e.sample ? "" : `<button type="button" class="bk-link" data-bk-write="${e.c.id}">${e.m.note ? "Change this page" : "Write on this page"}</button>`}
    <span class="bk-num">${n + 1}</span>`;

  function pages(u, list, mine) {
    const who = esc(u.name.split(" ")[0]);
    const cover = { cls: "bk-cover", html: `<span class="bk-mark">${LI("cup")}</span><b>${who}’s cafe journal</b><small>Every good cup, kept</small>` };
    const been = list.filter(e => e.m.visited), best = been.filter(e => e.m.rating).sort((a, b) => b.m.rating - a.m.rating)[0];
    const index = {
      html: `<h3>${list[0].sample ? "How it could look" : "Cafes in this book"}</h3>
        <ol class="bk-list">${list.map((e, i) => `<li><button type="button" data-bk-to="${i}"><span class="bk-thumb" style="background:${grad(e.c.name)}">${photoHtml(e.c, 120, 120)}</span><span>${esc(e.c.name)}<small>${esc(e.c.area)}</small></span><i></i><span>${i + 1}</span></button></li>`).join("")}</ol>
        ${list[0].sample ? '<p class="bk-note">Tap the heart on a cafe and it gets a page here, or write one with the button below.</p>' : best && list.length < 10 ? `<p class="bk-note">Best cup so far: ${esc(best.c.name)}.</p>` : ""}`
    };
    // The last two pages: cafes to try next, and a page waiting to be written
    const saved = list.map(e => e.c.id), wish = (u.wish || []).map(cafeById).filter(Boolean);
    const next = [...new Set([...wish, ...cafesIn(lastCity()).sort((a, b) => rankOf(b) - rankOf(a))])].filter(c => !saved.includes(c.id)).slice(0, 3);
    const where = { html: `<h3>Where to next?</h3><div class="bk-next">${next.map(c => `
      <button type="button" data-bk-open="${c.id}"><span style="background:${grad(c.name)}">${photoHtml(c, 160, 160)}</span><span><b>${esc(c.name)}</b>${esc(c.area)}</span></button>`).join("")}</div>` };
    const blank = { cls: "bk-blank", html: `${CUP_MARK}<h3>${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long" })}</h3><p class="bk-lines">Today I had…</p><button type="button" class="btn btn-primary btn-sm" data-bk-new>Write this page</button>` };
    if (single) return [cover, index, ...list.map((e, i) => ({ cls: "bk-one", html: badge(e) + photo(e, mine[e.c.id]) + `<div>${about(e) + words(e, i)}</div>` })), where, blank];
    const plate = { cls: "bk-plate", html: `<div class="bk-mid bk-name">${LI("cup")}<p class="bk-note">This book belongs to</p><h3>${who}</h3>${list[0].sample ? "" : `<p class="bk-where">${plural(been.length, "cafe")} visited, ${plural(new Set(been.map(e => e.c.city)).size, "city").replace("citys", "cities")}</p>`}</div>${town(lastCity())}` };
    return [cover, plate, index, ...list.flatMap((e, i) => [{ cls: "bk-pic", html: photo(e, mine[e.c.id]) }, { html: CUP_MARK + badge(e) + about(e) + words(e, i) }]), where, blank];
  }

  /* ---------- Turning ---------- */
  // A page in the air is cut into upright strips, each bent a little further than the one
  // before, so it curls like paper. The cover is board, so it turns flat.
  const STRIPS = 9, LONG = 1050;
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const smooth = x => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x));
  const air = new Map(); // leaf number -> { p: how far over it is, 0 to 1, curl }
  const top = () => (single ? leaves.length - 1 : leaves.length);
  const depth = (i, over) => (over ? i : leaves.length - i) * 0.6;

  function place() {
    leaves.forEach((el, i) => {
      const over = i < at;
      if (!air.has(i)) el.style.transform = `translateZ(${depth(i, over)}px) rotateY(${over ? -180 : 0}deg)`;
      el.firstChild.inert = over || i !== at;
      el.lastChild.inert = !over || i !== at - 1;
    });
    const board = $(".bk-board .bk-page");
    if (board) board.inert = at !== top();
    $("#bkBook").dataset.at = at === 0 ? "shut" : "open";
    $("#bkBack").disabled = at === 0;
    $("#bkNext").disabled = at === top();
  }
  function lift(i, bend) {
    let f = air.get(i);
    if (f) return cancelAnimationFrame(f.raf), f;
    f = { p: i < at ? 1 : 0, raf: 0 };
    air.set(i, f);
    if (bend && i > 0) {
      const leaf = leaves[i], w = leaf.offsetWidth, one = w / STRIPS;
      const slice = (side, left) => {
        const s = document.createElement("div"), page = leaf[side === "front" ? "firstChild" : "lastChild"].cloneNode(true);
        s.className = "bk-slice " + side;
        page.style.cssText = `left:${left}px; right:auto; width:${w}px;`;
        s.append(page);
        return s;
      };
      f.curl = document.createElement("div");
      f.curl.className = "bk-curl";
      f.curl.setAttribute("aria-hidden", "true");
      f.curl.inert = true;
      f.strips = [];
      let into = f.curl;
      for (let k = 0; k < STRIPS; k++) {
        const strip = document.createElement("div");
        strip.className = "bk-strip";
        strip.style.cssText = `left:${k ? one : 0}px; width:${one + 2}px;`;
        strip.append(slice("front", -k * one), slice("back", -(w - (k + 1) * one) + 2));
        into.append(strip);
        f.strips.push((into = strip));
      }
      $("#bkBook").append(f.curl);
      leaf.style.visibility = "hidden";
    }
    return f;
  }
  function bend(i, f) {
    const p = f.p, z = leaves.length * 0.6 + 1;
    if (!f.curl) return void (leaves[i].style.transform = `translateZ(${z}px) rotateY(${-180 * smooth(p)}deg)`);
    // The free edge goes first, the edge at the spine follows
    const spine = 180 * smooth(p * 1.45 - 0.45), edge = 180 * smooth(p * 1.45), by = (edge - spine) / (STRIPS - 1);
    f.curl.style.transform = `translateZ(${z}px)`;
    f.strips.forEach((s, k) => {
      const turn = spine + by * k;
      s.style.transform = `rotateY(${-(k ? by : spine)}deg)`;
      s.style.setProperty("--dim", (Math.sin((turn * Math.PI) / 180) * 0.26).toFixed(3));
    });
  }
  function rest(i) {
    const f = air.get(i);
    if (!f) return;
    cancelAnimationFrame(f.raf);
    if (f.curl) f.curl.remove();
    leaves[i].style.visibility = "";
    air.delete(i);
  }
  function fall(i, to, wait) {
    const f = air.get(i), from = f.p, long = LONG * Math.max(0.35, Math.abs(to - from));
    let start = 0;
    f.raf = requestAnimationFrame(function step(now) {
      start = start || now + wait;
      const k = Math.max(0, Math.min(1, (now - start) / long));
      f.p = from + (to - from) * (1 - Math.pow(1 - k, 1.7));
      bend(i, f);
      if (k < 1) return void (f.raf = requestAnimationFrame(step));
      rest(i);
      place();
    });
  }
  function go(to) {
    to = Math.max(0, Math.min(top(), to));
    if (to === at) return;
    const from = at, way = Math.sign(to - at), few = Math.abs(to - at) < 4;
    // Several pages at once go one after the other, like flicking through
    const list = [];
    for (let i = from; i !== to; i += way) list.push(way > 0 ? i : i - 1);
    if (!calm()) list.forEach(i => bend(i, lift(i, few)));
    at = to;
    place();
    if (!calm()) list.forEach((i, k) => fall(i, way > 0 ? 1 : 0, k * 110));
  }
  const spread = i => i + 2; // the cafe at place i in the list
  function wire(box) {
    wired = true;
    let hold = null;
    box.addEventListener("click", e => {
      const open = e.target.closest("[data-bk-open]"), to = e.target.closest("[data-bk-to]"), write = e.target.closest("[data-bk-write]"), fresh = e.target.closest("[data-bk-new]");
      if (box.dataset.moved) return e.preventDefault();
      if (open) return openCafe(open.dataset.bkOpen);
      if (to) return go(spread(+to.dataset.bkTo));
      if (write) return desk.write(write.dataset.bkWrite);
      if (fresh) return desk.write();
      if (e.target.closest("#bkBack")) return go(at - 1);
      if (e.target.closest("#bkNext")) return go(at + 1);
      const b = e.target.closest("#bkBook");
      if (!b || e.target.closest("a, button")) return;
      const r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
      go(at + (at === 0 || x > (single ? 0.3 : 0.5) ? 1 : -1));
    });
    box.addEventListener("keydown", e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) e.preventDefault(), go(at + d);
    });
    box.addEventListener("dragstart", e => e.preventDefault());
    box.addEventListener("pointerdown", e => {
      if (e.button || !e.target.closest("#bkBook")) return;
      hold = { x: e.clientX, id: e.pointerId };
    });
    box.addEventListener("pointermove", e => {
      if (!hold) return;
      const dx = e.clientX - hold.x;
      if (!hold.leaf) {
        if (Math.abs(dx) < 8) return;
        hold.way = dx < 0 ? 1 : -1;
        const i = hold.way > 0 ? at : at - 1;
        if (i < 0 || i >= top()) return (hold = null);
        hold.leaf = i + 1;
        hold.air = lift(i, true);
        hold.from = hold.air.p;
        box.setPointerCapture(hold.id);
        $("#bkBook").dataset.at = "open";
      }
      const wide = leaves[0].offsetWidth * (single ? 1 : 1.8);
      hold.air.p = Math.max(0, Math.min(1, hold.from - dx / wide));
      bend(hold.leaf - 1, hold.air);
    });
    const drop = e => {
      if (!hold) return;
      const h = hold;
      hold = null;
      if (!h.leaf) return;
      box.dataset.moved = 1;
      setTimeout(() => delete box.dataset.moved, 60);
      if (e.type === "pointerup" && Math.abs(h.air.p - h.from) > 0.15) at += h.way;
      place();
      fall(h.leaf - 1, at >= h.leaf ? 1 : 0, 0);
    };
    box.addEventListener("pointerup", drop);
    box.addEventListener("pointercancel", drop);
    small.addEventListener("change", render);
  }

  /* ---------- Drawing it ---------- */
  function render() {
    const box = $("#book"), u = currentUser();
    box.hidden = !u || journalTab !== "book" || currentPage() !== "favourites";
    if (box.hidden) return;
    let list = u.favs.map(cafeById).filter(Boolean).slice(0, MOST).map(c => ({ c, m: memoryOf(u, c.id) }));
    if (!list.length)
      list = cafesIn(lastCity()).sort((a, b) => rankOf(b) - rankOf(a)).slice(0, 3)
        .map((c, i) => ({ c, sample: true, m: { visited: true, rating: 5 - (i % 2), date: ["2026-12-20", "2026-12-06", "2026-11-22"][i], note: NOTES[i], had: c.dishes[0] || "" } }));
    if (!list.length) return void (box.hidden = true);
    photoDB.list(u.email).then(all => {
      const mine = {};
      (all || []).forEach(p => {
        const id = p.owner.split("|")[1];
        if (!mine[id] && typeof p.data === "string") mine[id] = p.data;
      });
      draw(box, u, list, mine);
    }, () => draw(box, u, list, {}));
  }
  function draw(box, u, list, mine) {
    single = small.matches;
    const all = pages(u, list, mine), now = single + all.map(p => p.html).join();
    if (now === made) return void find();
    shown = list;
    const again = made && $("#bkBook"); // a changed note keeps your place
    made = now;
    const face = (p, side) => `<div class="bk-page ${side} ${(p && p.cls) || ""}">${p ? p.html : ""}</div>`;
    const html = [], back = single ? "" : face(all.pop(), "front"); // the last one lies on the back cover
    if (single) all.forEach(p => html.push(face(p, "front") + face(null, "back")));
    else for (let i = 0; i < all.length; i += 2) html.push(face(all[i], "front") + face(all[i + 1], "back"));
    box.innerHTML = `
      <div class="bk-stage"><div class="bk" id="bkBook" data-at="shut"><div class="bk-board">${back}</div>${html.map(h => `<div class="bk-leaf">${h}</div>`).join("")}</div></div>
      <div class="bk-turns"><button type="button" class="sky-turn" id="bkBack" aria-label="Page back">${arrow("M14.5 5.5 8 12l6.5 6.5")}</button><span>Drag a page to turn it</span><button type="button" class="sky-turn" id="bkNext" aria-label="Next page">${arrow("M9.5 5.5 16 12l-6.5 6.5")}</button></div>
      <button type="button" class="btn btn-primary bk-write" id="bkWrite" data-bk-new>Write this page</button>`;
    air.clear();
    leaves = $$(".bk-leaf", box);
    at = again ? Math.min(at, top()) : 0;
    place();
    realPhotos.hydrate(box);
    find();
    if (!wired) wire(box);
    // It opens by itself the first time it comes into view
    if (!opened && !calm()) {
      const eye = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        eye.disconnect();
        if (opened) return;
        opened = true;
        setTimeout(function start() {
          if ($(".pour")) return void setTimeout(start, 200); // the coffee is still running down
          if (at === 0 && !air.size && currentPage() === "favourites") go(1);
        }, 900);
      }, { threshold: 0.45 });
      eye.observe($(".bk-stage", box));
    }
  }
  // Turn to a cafe's page, now or once the book has been drawn again
  function find() {
    const i = wanted ? shown.findIndex(e => e.c.id === wanted && !e.sample) : -1;
    if (i < 0) return;
    wanted = "";
    opened = true;
    $("#bkBook").scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "center" });
    setTimeout(() => go(spread(i)), calm() ? 0 : 500);
  }
  function open(id) {
    const i = currentUser().favs.indexOf(id);
    if (i < 0 || i >= MOST) return false;
    wanted = id;
    render();
    return true;
  }
  function soon() {
    clearTimeout(timer);
    timer = setTimeout(render, 700);
  }
  return { render, open, soon };
})();
