/* ==========================================================================
   Crema · play.js
   Interactive pieces, written for Crema after ideas seen on other sites:
     play.swipe()   the Swipe page: turn the cup to a mood, then swipe through the cafes
                    (after Scrolltide's Detent Dial and Skiper UI's Card swipe carousel)
     play.fly()     the tapped photo flies from its card into the cafe's page
                    (after Motion-Primitives' Morphing Dialog)
     play.start()   the coffee line under the top bar that fills as you scroll
                    (after Motion-Primitives' Scroll Progress)
   Styles are in css/play.css. People who ask for less motion get the result without the show.
   ========================================================================== */
const play = (() => {
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STEP = 360 / MOODS.length;

  /* ==================== The Swipe page ==================== */
  let built = false, mood = 0, turn = 0, city = "", deck = [], at = 0, past = [], busy = false;
  const kept = () => ((currentUser() || {}).wish || []).length;

  function build() {
    built = true;
    $("#swCity").innerHTML = CITY_LIST.map(c => `<option value="${esc(c.city)}">${esc(c.city)}</option>`).join("");
    $("#swCity").value = lastCity();
    fancySelect($("#swCity"), { className: "cdrop--city", search: "Search cities" });
    $("#swCity").onchange = e => {
      store.set("lastCity", e.target.value);
      deal();
    };
    $("#dialMoods").innerHTML = MOODS.map((m, i) =>
      `<button type="button" role="radio" data-dial="${i}" style="--at:${i * STEP}deg" aria-label="${esc(m.title)}" title="${esc(m.title)}">${m.emoji}</button>`
    ).join("");
    $("#dialMoods").addEventListener("click", e => {
      const b = e.target.closest("[data-dial]");
      if (b) pick(+b.dataset.dial);
    });
    $("#dialMoods").addEventListener("keydown", e => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      pick((mood + d + MOODS.length) % MOODS.length);
      $(`[data-dial="${mood}"]`).focus();
    });
    turnable($("#dialCup"));
    draggable($("#deck"));
    $("#swNext").onclick = () => send(-1);
    $("#swKeep").onclick = () => send(1);
    $("#swUndo").onclick = back;
    document.addEventListener("keydown", e => {
      if (currentPage() !== "swipe" || $("#drawer").classList.contains("open") || e.target.closest("input, select, textarea, [role=radio], .cdrop, dialog")) return;
      if (e.key === "ArrowRight") send(1);
      if (e.key === "ArrowLeft") send(-1);
    });
  }

  /* ---------- The dial: a cup from above. Its handle points at the mood. ---------- */
  function pick(i, quiet) {
    const by = ((i * STEP - turn) % 360 + 540) % 360 - 180; // the short way round
    turn += by;
    const same = i === mood;
    mood = i;
    setCup(turn);
    paintMood();
    if (!same || quiet === false) deal();
  }
  function setCup(deg) {
    $("#dialCup").style.setProperty("--turn", deg + "deg");
  }
  function paintMood() {
    const m = MOODS[mood];
    $("#dialName").textContent = m.title;
    $("#dialLine").textContent = m.line;
    $$("#dialMoods button").forEach((b, i) => {
      b.setAttribute("aria-checked", i === mood);
      b.tabIndex = i === mood ? 0 : -1;
    });
  }
  function turnable(cup) {
    let from = null, near = 0;
    const angle = e => {
      const r = cup.getBoundingClientRect();
      return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI;
    };
    cup.addEventListener("pointerdown", e => {
      from = { a: angle(e), turn };
      near = mood;
      cup.setPointerCapture(e.pointerId);
      cup.classList.add("held");
    });
    cup.addEventListener("pointermove", e => {
      if (!from) return;
      const a = angle(e);
      turn += ((a - from.a + 540) % 360) - 180;
      from.a = a;
      setCup(turn);
      const i = ((Math.round(turn / STEP) % MOODS.length) + MOODS.length) % MOODS.length;
      if (i !== near) {
        near = i; // a small click at each stop
        if (navigator.vibrate) navigator.vibrate(8);
        $$("#dialMoods button").forEach((b, n) => b.setAttribute("aria-checked", n === i));
      }
    });
    const drop = () => {
      if (!from) return;
      from = null;
      cup.classList.remove("held");
      pick(near);
    };
    cup.addEventListener("pointerup", drop);
    cup.addEventListener("pointercancel", drop);
  }

  /* ---------- The deck ---------- */
  function deal() {
    city = lastCity();
    deck = moodCafes(MOODS[mood].kind, city);
    at = 0;
    past = [];
    busy = false;
    $("#deck").classList.remove("dealt");
    void $("#deck").offsetWidth;
    $("#deck").classList.add("dealt");
    paintDeck();
  }
  function cardHtmlFor(c) {
    const dish = (c.dishes || [])[0];
    return `
      <div class="sw-photo" style="background:${grad(c.name)}">${photoHtml(c, 640, 640)}</div>
      <div class="sw-text">
        <b>${esc(c.name)}</b>
        <span class="sw-place">${ICON.star}${ratingLabel(c)} · ${esc(c.area)}</span>
        <p>${dish ? "Try the " + esc(dish) + "." : esc(c.about)}</p>
      </div>
      <i class="sw-says keep">Want to try</i><i class="sw-says next">Next</i>`;
  }
  function paintDeck() {
    const m = MOODS[mood], box = $("#deck"), old = {};
    $$(".sw-card:not(.gone)", box).forEach(el => (old[el.dataset.id] = el));
    deck.slice(at, at + 4).concat({ id: "end" }).slice(0, 4).forEach((c, i) => {
      let el = old[c.id];
      delete old[c.id];
      if (!el) {
        const last = c.id === "end";
        el = document.createElement(last ? "div" : "article");
        el.className = "sw-card" + (last ? " sw-end" : "");
        el.dataset.id = c.id;
        el.innerHTML = last
          ? `${LI("cup")}<b>${deck.length ? "That’s the last sip" : "Nothing here yet"}</b><p>${deck.length ? `You’ve seen every “${esc(m.title)}” cafe we have in ${esc(city)}.` : `No “${esc(m.title)}” cafes in ${esc(city)} yet.`} Turn the cup for another mood.</p>${deck.length ? '<button type="button" class="btn btn-primary" data-again>Go again</button>' : ""}`
          : cardHtmlFor(c);
        box.append(el);
      }
      el.style.setProperty("--i", i);
      el.style.zIndex = 10 - i;
      el.inert = i > 0;
      el.classList.toggle("top", i === 0);
      if (i === 0 && c.id !== "end") {
        el.tabIndex = 0;
        el.setAttribute("role", "button");
        el.setAttribute("aria-label", `${c.name}, ${c.area}. Open it, or use the arrow keys to swipe.`);
      }
    });
    Object.values(old).forEach(el => el.remove());
    realPhotos.hydrate(box);
    const done = at >= deck.length;
    $("#swNext").disabled = $("#swKeep").disabled = done;
    $("#swUndo").disabled = !past.length;
    $("#swCount").textContent = done ? "" : `${at + 1} of ${deck.length}`;
    paintGlass();
  }
  function paintGlass() {
    const n = kept();
    $("#swGlass").style.setProperty("--full", n && Math.min(1, 0.16 + n * 0.084));
    $("#swKept").textContent = n ? `${plural(n, "cafe")} to try` : "Nothing kept yet";
  }
  function send(way, el = $("#deck .sw-card.top"), from = "") {
    const c = deck[at];
    if (!c || busy || !el) return;
    const adds = way > 0 && !isWish(c.id);
    if (adds) toggleWish(c.id);
    past.push({ id: c.id, adds });
    at++;
    el.classList.remove("top");
    el.classList.add("gone");
    el.inert = true;
    el.style.zIndex = 20;
    if (way > 0) el.style.setProperty("--yes", 1);
    else el.style.setProperty("--no", 1);
    const away = el.animate(
      [{ transform: from || "none", opacity: 1 }, { transform: `translate3d(${way * 130}%, ${way > 0 ? 24 : 6}%, 60px) rotateY(${way * 42}deg) rotateZ(${way * 16}deg)`, opacity: 0 }],
      { duration: calm() ? 1 : 520, easing: "cubic-bezier(.3,.1,.5,1)", fill: "forwards" }
    );
    away.finished.then(() => el.remove(), () => el.remove());
    paintDeck();
    if (adds) {
      const g = $("#swGlass");
      g.classList.remove("drip");
      void g.offsetWidth;
      g.classList.add("drip");
    }
  }
  function back() {
    const was = past.pop();
    if (!was) return;
    if (was.adds && isWish(was.id)) toggleWish(was.id);
    at--;
    $$(".sw-card.gone").forEach(el => el.remove());
    paintDeck();
  }
  function draggable(box) {
    let hold = null;
    const place = (x, y) => `translate3d(${x}px, ${y}px, 40px) rotateY(${x / 14}deg) rotateZ(${x / 22}deg)`;
    box.addEventListener("pointerdown", e => {
      const el = e.target.closest(".sw-card.top:not(.sw-end)");
      if (!el || e.button) return;
      hold = { el, x: e.clientX, y: e.clientY, dx: 0, dy: 0, t: performance.now(), id: e.pointerId };
    });
    box.addEventListener("pointermove", e => {
      if (!hold) return;
      hold.dx = e.clientX - hold.x;
      hold.dy = e.clientY - hold.y;
      if (!hold.moved && Math.abs(hold.dx) < 6) return;
      if (!hold.moved) hold.el.setPointerCapture(hold.id);
      hold.moved = true;
      hold.el.classList.add("held");
      hold.el.style.transform = place(hold.dx, hold.dy * 0.35);
      hold.el.style.setProperty("--yes", Math.max(0, Math.min(1, hold.dx / 90)));
      hold.el.style.setProperty("--no", Math.max(0, Math.min(1, -hold.dx / 90)));
    });
    const drop = e => {
      if (!hold) return;
      const { el, dx, dy, t, moved } = hold, fast = Math.abs(dx) / (performance.now() - t) > 0.55;
      hold = null;
      if (!moved) return;
      box.dataset.moved = 1; // the click that follows a drag isn't a tap
      setTimeout(() => delete box.dataset.moved, 60);
      el.classList.remove("held");
      el.style.transform = "";
      if (e.type === "pointerup" && (Math.abs(dx) > 95 || (fast && Math.abs(dx) > 30))) return send(Math.sign(dx), el, place(dx, dy * 0.35));
      el.style.setProperty("--yes", 0);
      el.style.setProperty("--no", 0);
    };
    box.addEventListener("pointerup", drop);
    box.addEventListener("pointercancel", drop);
    box.addEventListener("dragstart", e => e.preventDefault());
    box.addEventListener("click", e => {
      if (e.target.closest("[data-again]")) return deal();
      const el = e.target.closest(".sw-card.top:not(.sw-end)");
      if (el && !box.dataset.moved) openCafe(el.dataset.id);
    });
    box.addEventListener("keydown", e => {
      if ((e.key === "Enter" || e.key === " ") && e.target.matches(".sw-card.top:not(.sw-end)")) {
        e.preventDefault();
        openCafe(e.target.dataset.id);
      }
    });
  }
  function swipe() {
    if (!built) {
      build();
      paintMood();
      return deal();
    }
    if (city !== lastCity()) {
      $("#swCity").value = lastCity();
      $("#swCity").dispatchEvent(new Event("change"));
    } else paintGlass();
  }

  /* ==================== A photo flies from its card into the cafe's page ==================== */
  let tapped = null;
  document.addEventListener("click", e => {
    const card = e.target.closest(".cafe-card, .cafe-tile, .sw-card, .memory, .bk-page, .sp-card, .map-plate");
    const img = card && $$("img", card).filter(i => !i.hidden && i.complete && i.naturalWidth && i.offsetWidth > 40)[0];
    tapped = img ? { img, t: performance.now() } : null;
  }, true);
  function fly() {
    const from = tapped, hero = $("#drawer .d-hero"), to = hero && $("img", hero);
    tapped = null;
    if (!from || !to || calm() || performance.now() - from.t > 500 || !from.img.isConnected) return;
    const a = from.img.getBoundingClientRect(), wide = $("#drawer").offsetWidth;
    if (a.bottom < 0 || a.top > innerHeight || !a.width) return;
    const ghost = from.img.cloneNode();
    ghost.className = "fly";
    ghost.removeAttribute("id");
    ghost.removeAttribute("data-photo");
    ghost.removeAttribute("loading");
    ghost.alt = "";
    document.body.append(ghost);
    to.style.opacity = 0;
    const box = (l, t, w, h, r) => ({ left: l + "px", top: t + "px", width: w + "px", height: h + "px", borderRadius: r + "px" });
    const go = ghost.animate(
      [{ ...box(a.left, a.top, a.width, a.height, 14), transform: "perspective(900px) rotateY(0)" },
       { transform: "perspective(900px) rotateY(-16deg)", offset: 0.45 },
       { ...box(innerWidth - wide, 0, wide, hero.offsetHeight, 0), transform: "perspective(900px) rotateY(0)" }],
      { duration: 560, easing: "cubic-bezier(.3,.8,.25,1)", fill: "forwards" }
    );
    const land = () => {
      to.style.opacity = "";
      ghost.remove();
    };
    go.finished.then(land, land);
  }

  /* ==================== The coffee line under the top bar ==================== */
  function start() {
    const line = document.createElement("div");
    line.className = "sip";
    line.setAttribute("aria-hidden", "true");
    line.innerHTML = "<i></i>";
    $(".topbar").append(line);
    let due = false;
    const paint = () => {
      due = false;
      const far = document.documentElement.scrollHeight - innerHeight;
      line.firstChild.style.transform = `translateX(${(far > 40 ? Math.min(1, scrollY / far) : 0) * 100 - 100}%)`;
    };
    const ask = () => due || ((due = true), requestAnimationFrame(paint));
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    paint();
  }

  return { swipe, fly, start };
})();
