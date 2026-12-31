/* ==========================================================================
   Crema · book.js
   The journal as a book you page through (after Vengeance UI's Interactive Book).
     book.render()  draws it on the journal page: a cover, a list, then a spread for each cafe
     book.soon()    redraws it a moment after a note, rating or date changes
   Drag a page, tap a side, use the arrows or the arrow keys. On phones it shows one page at a time.
   Before anything is saved, it opens with example pages, marked as examples.
   Styles are in css/book.css.
   ========================================================================== */
const book = (() => {
  const MOST = 12;
  const arrow = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const NOTES = ["Got the window seat. Stayed for a second cup.", "Came for the coffee, stayed for the feeling.", "Bring a friend next time, and an empty stomach."];
  let at = 0, leaves = [], made = "", single = false, timer, wired = false;

  const small = matchMedia("(max-width: 760px)");
  const day = d => {
    const t = d && new Date(d + "T12:00");
    return t && !isNaN(t) ? t.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "";
  };

  /* ---------- What's on each page ---------- */
  const photo = (e, own) => `
    <button type="button" class="bk-photo" data-bk-open="${e.c.id}" aria-label="Open ${esc(e.c.name)}">
      <span style="background:${grad(e.c.name)}">${own ? `<img src="${esc(own)}" alt="">` : photoHtml(e.c, 560, 560)}</span>
    </button>`;
  const words = e => `
    ${e.sample ? '<span class="bk-sample">Example page</span>' : ""}
    <h3>${esc(e.c.name)}</h3>
    <p class="bk-where">${esc(e.c.area + ", " + e.c.city)}</p>
    ${e.m.visited ? `<p class="bk-stars" aria-label="${e.m.rating ? `My rating: ${e.m.rating} of 5` : "Not rated yet"}">${[1, 2, 3, 4, 5].map(n => `<i class="${n <= e.m.rating ? "on" : ""}">${LI("cup")}</i>`).join("")}</p>` : ""}
    <p class="bk-note">${esc(e.m.note || (e.m.visited ? "No note yet. What do you remember?" : "Not been yet. This page is waiting."))}</p>
    ${day(e.m.date) ? `<p class="bk-day">${day(e.m.date)}</p>` : ""}
    ${e.sample ? "" : `<button type="button" class="bk-link" data-bk-write="${e.c.id}">${e.m.note ? "Change this page" : "Write on this page"}</button>`}`;

  function pages(u, list, mine) {
    const who = esc(u.name.split(" ")[0]);
    const cover = { cls: "bk-cover", html: `<span class="bk-mark">${LI("cup")}</span><b>${who}’s cafe journal</b><small>Tap to open</small>` };
    const index = {
      html: `<h3>${list[0].sample ? "How it could look" : "Cafes in this book"}</h3>
        <ol class="bk-list">${list.map((e, i) => `<li><button type="button" data-bk-to="${i}"><span>${esc(e.c.name)}</span><i></i><span>${i + 1}</span></button></li>`).join("")}</ol>
        ${list[0].sample ? '<p class="bk-note">Tap the heart on a cafe and it gets a page here.</p>' : ""}`
    };
    const last = { html: `<div class="bk-mid"><h3>The next page is yours</h3><p class="bk-note">Which cafe goes here?</p><a class="btn btn-primary btn-sm" href="#/swipe">Find one</a></div>` };
    if (single) return [cover, index, ...list.map(e => ({ cls: "bk-one", html: photo(e, mine[e.c.id]) + `<div>${words(e)}</div>` })), last];
    const plate = { cls: "bk-plate", html: `<div class="bk-mid"><p class="bk-note">This book belongs to</p><h3>${who}</h3></div>` };
    return [cover, plate, index, ...list.flatMap(e => [{ html: photo(e, mine[e.c.id]) }, { html: words(e) }]), last];
  }

  /* ---------- Turning ---------- */
  const top = () => (single ? leaves.length - 1 : leaves.length);
  function place(quick) {
    const n = leaves.length;
    leaves.forEach((el, i) => {
      const turned = i < at;
      el.style.transition = quick ? "none" : "";
      el.style.transform = `translateZ(${(turned ? i : n - i) * 0.6}px) rotateY(${turned ? -180 : 0}deg)`;
      el.firstChild.inert = turned || i !== at;
      el.lastChild.inert = !turned || i !== at - 1;
    });
    $("#bkBook").dataset.at = at === 0 ? "shut" : "open";
    $("#bkBack").disabled = at === 0;
    $("#bkNext").disabled = at === top();
  }
  function go(to) {
    to = Math.max(0, Math.min(top(), to));
    if (to === at) return place();
    const from = at, way = Math.sign(to - at);
    at = to;
    // Several pages at once go one after the other, like flicking through
    for (let i = from, k = 0; i !== to; i += way, k++) {
      const el = leaves[way > 0 ? i : i - 1];
      el.style.transitionDelay = k * 90 + "ms";
      el.classList.remove("turning");
      void el.offsetWidth;
      el.classList.add("turning");
      setTimeout(() => (el.classList.remove("turning"), (el.style.transitionDelay = "")), 1000 + k * 90);
    }
    place();
  }
  const spread = i => i + 2; // the cafe at place i in the list
  function wire(box) {
    wired = true;
    let hold = null;
    box.addEventListener("click", e => {
      const open = e.target.closest("[data-bk-open]"), to = e.target.closest("[data-bk-to]"), write = e.target.closest("[data-bk-write]");
      if (box.dataset.moved) return e.preventDefault();
      if (open) return openCafe(open.dataset.bkOpen);
      if (to) return go(spread(+to.dataset.bkTo));
      if (write) {
        const card = $(`[data-mem="${write.dataset.bkWrite}"]`);
        if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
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
        hold.leaf = leaves[i];
        box.setPointerCapture(hold.id);
        $("#bkBook").dataset.at = "open";
        hold.leaf.style.transition = "none";
        hold.leaf.classList.add("held");
      }
      const wide = hold.leaf.offsetWidth * (single ? 1 : 1.8);
      hold.p = Math.max(0, Math.min(1, (-dx * hold.way) / wide));
      const a = hold.way > 0 ? hold.p : 1 - hold.p;
      hold.leaf.style.transform = `translateZ(${leaves.length * 0.6 + 1}px) rotateY(${-180 * a}deg)`;
      hold.leaf.style.setProperty("--dim", Math.sin(a * Math.PI) * 0.3);
    });
    const drop = e => {
      if (!hold) return;
      const h = hold;
      hold = null;
      if (!h.leaf) return;
      box.dataset.moved = 1;
      setTimeout(() => delete box.dataset.moved, 60);
      void h.leaf.offsetWidth;
      h.leaf.classList.remove("held");
      h.leaf.style.setProperty("--dim", 0);
      if (e.type === "pointerup" && h.p > 0.2) at += h.way;
      place();
    };
    box.addEventListener("pointerup", drop);
    box.addEventListener("pointercancel", drop);
    small.addEventListener("change", render);
  }

  /* ---------- Drawing it ---------- */
  function render() {
    const box = $("#book"), u = currentUser();
    box.hidden = !u || journalTab !== "fav" || currentPage() !== "favourites";
    if (box.hidden) return;
    let list = u.favs.map(cafeById).filter(Boolean).slice(0, MOST).map(c => ({ c, m: memoryOf(u, c.id) }));
    if (!list.length)
      list = cafesIn(lastCity()).sort((a, b) => rankOf(b) - rankOf(a)).slice(0, 3)
        .map((c, i) => ({ c, sample: true, m: { visited: true, rating: 5 - (i % 2), date: "", note: NOTES[i] } }));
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
    if (now === made) return;
    const again = made && $("#bkBook"); // a changed note keeps your place
    made = now;
    const face = (p, side) => `<div class="bk-page ${side} ${(p && p.cls) || ""}">${p ? p.html : ""}</div>`;
    const html = [];
    if (single) all.forEach(p => html.push(face(p, "front") + face(null, "back")));
    else for (let i = 0; i < all.length; i += 2) html.push(face(all[i], "front") + face(all[i + 1], "back"));
    box.innerHTML = `
      <div class="bk-stage"><div class="bk" id="bkBook" data-at="shut"><div class="bk-board"></div>${html.map(h => `<div class="bk-leaf">${h}</div>`).join("")}</div></div>
      <div class="bk-turns"><button type="button" class="sky-turn" id="bkBack" aria-label="Page back">${arrow("M14.5 5.5 8 12l6.5 6.5")}</button><span>Drag a page to turn it</span><button type="button" class="sky-turn" id="bkNext" aria-label="Next page">${arrow("M9.5 5.5 16 12l-6.5 6.5")}</button></div>`;
    leaves = $$(".bk-leaf", box);
    at = again ? Math.min(at, top()) : 0;
    place(true);
    realPhotos.hydrate(box);
    if (!wired) wire(box);
  }
  function soon() {
    clearTimeout(timer);
    timer = setTimeout(render, 700);
  }
  return { render, soon };
})();
