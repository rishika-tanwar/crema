/* ==========================================================================
   Crema · swipe.js
   Sip & Swipe: a room in the mood's own colours where you find a cafe by swiping.
     swipe.open()   draws the page and deals the cafes
   Turn the little table to a mood (after Scrolltide's Detent Dial) and its colour spreads over the room. That mood's cafes curve round you
   in 3D and turn (after Vengeance UI's Cylinder Carousel). Drag anywhere, or scroll sideways, and
   they follow the cursor. Pull the front one up to keep it (after Skiper UI's Card swipe carousel).
   Kept cafes drop into the glass (js/tumbler.js). From two up, "Help me choose" puts them
   head to head, and the list can be sent to a friend.
   Styles are in css/swipe.css. People who ask for less motion get the result without the show.
   ========================================================================== */
const swipe = (() => {
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STEP = 360 / MOODS.length, SLOTS = 8, FEW = 10;
  let built = false, mood = MOODS.findIndex(m => m.kind === "coffee"), turn = mood * STEP, city = "", deck = [], own = new Set(), glass;
  // Moving the cafes shakes what's in the glass, and swings the lamps (ui/src/toys.js)
  const push = by => { glass.push(by); if (window.cremaLamps) cremaLamps.push(by); };
  const wish = () => (((currentUser() || {}).wish || []).map(cafeById).filter(Boolean));

  function build() {
    built = true;
    $("#swCity").innerHTML = CITY_LIST.map(c => `<option value="${esc(c.city)}">${esc(c.city)}</option>`).join("");
    $("#swCity").value = lastCity();
    fancySelect($("#swCity"), { className: "cdrop--city", search: "Search cities" });
    $("#swCity").onchange = e => {
      store.set("lastCity", e.target.value);
      deal();
    };
    $("#swOpen").onchange = deal;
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
    setCup(turn);
    glass = tumbler($("#swGlass"));
    $("#swWheel").innerHTML = Array.from({ length: SLOTS }, () =>
      `<div class="sw-slot"><article class="sw-card"></article></div>`).join("");
    slots = $$(".sw-slot");
    spinnable($("#swRing"));
    $("#swNext").onclick = () => go(Math.round(goal) + 1);
    slider($("#swCount"));
    $("#swSpin").onclick = spin;
    $("#swKeep").onclick = () => {
      const c = cafeAt(front());
      if (!c) return;
      if (isWish(c.id)) toggleWish(c.id), paintKept();
      else keep();
    };
    $("#swDuel").onclick = duel;
    $("#swSend").onclick = send;
    $("#swKept").onclick = () => (journalTab = "wish");
    $("#swTray").onclick = e => {
      const b = e.target.closest("[data-id]");
      if (b) openCafe(b.dataset.id);
    };
    document.addEventListener("keydown", e => {
      if (currentPage() !== "swipe" || cafePageOpen() || $("dialog[open]") || e.target.closest("input, select, textarea, [role=radio], .cdrop")) return;
      if (e.key === "ArrowRight") keep();
      if (e.key === "ArrowLeft") go(Math.round(goal) + 1);
    });
  }

  /* ---------- The dial: the mood's table from above, with the moods around it. ---------- */
  function pick(i) {
    const by = ((i * STEP - turn) % 360 + 540) % 360 - 180; // the short way round
    turn += by;
    const same = i === mood;
    mood = i;
    setCup(turn);
    paintMood();
    if (!same) deal();
  }
  function setCup(deg) {
    $("#dialCup").parentNode.style.setProperty("--turn", deg + "deg");
  }
  function paintMood() {
    const m = MOODS[mood];
    paintRoom(m.kind);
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

  /* ---------- The ring ---------- */
  let slots = [], drawn = 0, pos = 0, goal = 0, speed = 0, held = false, whirl = null, running = false, last = 0, shown = null;
  const front = () => Math.round(pos);
  const cafeAt = k => deck.length ? deck[((k % deck.length) + deck.length) % deck.length] : null;

  function deal() {
    city = lastCity();
    const all = moodCafes(MOODS[mood].kind, city), only = $("#swOpen").checked;
    // The best ten for the mood; Explore has all of them. A mood with fewer is filled up with
    // the city's other favourites, and those cards say so.
    const fits = c => !only || openStatus(c);
    deck = all.filter(fits).slice(0, FEW);
    own = new Set(deck.map(c => c.id));
    if (deck.length) deck = deck.concat(cafesIn(city).filter(c => !own.has(c.id) && fits(c)).sort((a, b) => rankOf(b) - rankOf(a)).slice(0, FEW - deck.length));
    $("#swRoom").classList.toggle("bare", !deck.length);
    $("#swNone").textContent = deck.length ? "" : only && all.length ? `None of these are open right now in ${city}. Try another mood.` : `No “${MOODS[mood].title}” cafes in ${city} yet. Try another mood.`;
    slots.forEach(s => (s.dataset.id = ""));
    shown = null;
    whirl = null;
    speed = 0;
    goal = 0;
    pos = calm() ? 0 : -3; // they come round as they arrive
    paintRing();
    wake();
    paintKept();
  }
  function cardFor(c) {
    const dish = (c.dishes || [])[0];
    return `
      <div class="sw-photo" style="background:${grad(c.name)}">${photoHtml(c, 640, 640)}</div>
      <div class="sw-text">
        <b>${esc(c.name)}</b>
        <span class="sw-place">${ICON.star}${ratingLabel(c)} · ${esc(c.area)}</span>
        <div class="sw-dish"><p>${!own.has(c.id) ? `Also good in ${esc(city)}` : dish ? "Try the " + esc(dish) : esc(hoursLine(c))}</p></div>
      </div>
      <i class="sw-says">Keep it</i><i class="sw-badge">${ICON.bookmark}</i>`;
  }
  // Each place on the ring shows the cafe nearest to it, changed while it's round the back
  function paintRing() {
    drawn = pos;
    const mid = front(), n = deck.length, w = $("#swWheel").offsetWidth;
    slots.forEach((s, i) => {
      const k = i + SLOTS * Math.round((mid - i) / SLOTS), c = cafeAt(k), card = s.firstChild;
      // They curve round you like a gallery wall: the front one flat, the others turned in and further back
      const d = k - pos, a = Math.abs(d), one = Math.min(a, 1), more = Math.max(0, a - 1), side = Math.sign(d);
      const edge = n === 2 && d > 0 ? 1.5 : Math.min(2.5, n / 2), seen = Math.max(0, Math.min(1, (edge - a) / 0.5)); // never the same cafe twice
      s.dataset.k = k;
      s.style.transform = `translateX(${(side * (one * 0.98 + more * 0.72) * w).toFixed(1)}px) perspective(1100px) translateZ(${(-one * 110 - more * 90).toFixed(1)}px) rotateY(${(-side * (one * 24 + more * 12)).toFixed(2)}deg)`;
      s.style.zIndex = 20 - Math.round(a * 4);
      s.style.opacity = seen.toFixed(2);
      s.style.visibility = seen ? "" : "hidden";
      s.style.setProperty("--off", Math.min(1, a / 2).toFixed(2));
      s.style.setProperty("--slide", (Math.max(-2, Math.min(2, d)) * -4).toFixed(2) + "%");
      if (c && s.dataset.id !== c.id) {
        s.dataset.id = c.id;
        card.innerHTML = cardFor(c);
        card.classList.toggle("kept", isWish(c.id));
        realPhotos.hydrate(card);
      }
    });
    if (shown !== mid) settle(mid);
  }
  function settle(mid) {
    shown = mid;
    slots.forEach(s => {
      const on = +s.dataset.k === mid, card = s.firstChild;
      s.classList.toggle("front", on);
      card.inert = !on;
      if (!on) return;
      const c = cafeAt(mid);
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      if (c) card.setAttribute("aria-label", `${c.name}, ${c.area}. Open it. The right arrow keeps it, the left arrow shows the next.`);
    });
    const c = cafeAt(mid);
    const at = deck.length ? ((mid % deck.length) + deck.length) % deck.length : 0;
    paintSlider(c ? at : -1);
    paintKeep(c);
  }

  /* ---------- The slider: a little tile on a line, a stop for every cafe ---------- */
  let sliding = false, dealt = null;
  function slider(bar) {
    const goTo = i => {
      const n = deck.length, by = (((i - front()) % n) + n) % n;
      go(front() + (by > n / 2 ? by - n : by)); // the short way round
    };
    let near = -1;
    const slide = e => {
      const r = bar.getBoundingClientRect(), n = deck.length;
      const i = Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - r.left) / r.width) * n)));
      if (i === near) return;
      near = i;
      setTile(i);
      goTo(i);
    };
    bar.addEventListener("pointerdown", e => {
      if (!deck.length || e.button) return;
      sliding = true;
      near = -1;
      bar.setPointerCapture(e.pointerId);
      slide(e);
    });
    bar.addEventListener("pointermove", e => sliding && slide(e));
    const drop = () => (sliding = false);
    bar.addEventListener("pointerup", drop);
    bar.addEventListener("pointercancel", drop);
    bar.addEventListener("click", e => {
      const b = e.target.closest("[data-n]");
      if (b && !e.detail) goTo(+b.dataset.n); // from the keyboard; a press is handled above
    });
  }
  function setTile(at) {
    const bar = $("#swCount");
    bar.style.setProperty("--at", at);
    $(".sw-tile", bar).textContent = at + 1;
    $$("button", bar).forEach((b, i) => (i === at ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
  }
  function paintSlider(at) {
    const bar = $("#swCount");
    if (at < 0) {
      dealt = null;
      bar.innerHTML = "";
      return;
    }
    if (dealt !== deck) {
      dealt = deck;
      bar.style.setProperty("--n", deck.length);
      bar.innerHTML = deck.map((d, i) => `<button type="button" data-n="${i}" aria-label="${esc(d.name)}, ${i + 1} of ${deck.length}" title="${esc(d.name)}"></button>`).join("") + '<i class="sw-tile" aria-hidden="true"></i>';
      paintStops();
      setTile(at);
    } else if (!sliding) setTile(at);
  }
  // Cafes you kept have a green stop
  const paintStops = () => $$("#swCount button").forEach((b, i) => b.classList.toggle("kept", !!deck[i] && isWish(deck[i].id)));
  function paintKeep(c) {
    const on = !!c && isWish(c.id);
    $("#swKeep").classList.toggle("on", on);
    $("#swKeep span").textContent = on ? "Kept" : "Keep";
    ["#swKeep", "#swNext", "#swSpin"].forEach(b => ($(b).disabled = !c));
  }
  // The room wears the mood tile's colour, pattern and rug. A new mood spreads out from its table.
  function paintRoom(kind) {
    const room = $("#swBack"), now = room.lastElementChild;
    if (now && now.dataset.kind === kind) return;
    const next = document.createElement("div");
    next.className = `sw-scene mood-${kind}`;
    next.dataset.kind = kind;
    room.append(next);
    $("#swRoom").style.setProperty("--tone", getComputedStyle(next).getPropertyValue("--tone"));
    $("#dialCup").innerHTML = TABLES[kind];
    $("#dialCup svg").removeAttribute("class");
    const tidy = () => { while (room.firstChild !== next && next.parentNode) room.firstChild.remove(); };
    if (!now || calm()) return tidy();
    const r = room.getBoundingClientRect(), d = $("#dialCup").getBoundingClientRect();
    const x = d.left + d.width / 2 - r.left, y = d.top + d.height / 2 - r.top, far = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
    next.animate([{ clipPath: `circle(40px at ${x}px ${y}px)` }, { clipPath: `circle(${far}px at ${x}px ${y}px)` }],
      { duration: 950, easing: "cubic-bezier(.45,.05,.25,1)" }).finished.then(tidy, tidy);
  }
  function frame(now) {
    if (currentPage() !== "swipe") return void (running = false);
    const dt = Math.min((now - last) / 1000, 0.04), was = drawn;
    last = now;
    if (whirl) {
      const p = Math.min(1, (now - whirl.t) / whirl.long);
      pos = whirl.from + (whirl.to - whirl.from) * (1 - Math.pow(1 - p, 3.4));
      if (p === 1) {
        const land = whirl.land;
        whirl = null;
        speed = 0;
        if (land) land();
      }
    } else if (!held) {
      speed += ((goal - pos) * 95 - speed * 15) * dt;
      pos += speed * dt;
      if (Math.abs(goal - pos) < 0.002 && Math.abs(speed) < 0.02) (pos = goal), (speed = 0);
    }
    if (pos !== was) paintRing(), push((pos - was) * 0.9);
    if (whirl || held || pos !== goal) requestAnimationFrame(frame);
    else running = false;
  }
  function wake() {
    if (calm()) return void ((pos = goal), paintRing());
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }
  function go(k) {
    if (!deck.length || whirl) return;
    goal = k;
    wake();
  }
  // Take a cafe for a spin: round and round, and it stops on one of them
  function spin() {
    if (!deck.length || whirl) return;
    const to = front() + SLOTS * 2 + Math.floor(Math.random() * deck.length);
    const land = () => {
      const el = $(".sw-slot.front");
      el.classList.remove("won");
      void el.offsetWidth;
      el.classList.add("won");
    };
    goal = to;
    if (calm()) return wake(), land();
    whirl = { from: pos, to, t: performance.now(), long: 3000, land };
    wake();
  }

  function spinnable(box) {
    let hold = null;
    box.addEventListener("pointerdown", e => {
      if (e.button || whirl || !deck.length) return;
      const card = e.target.closest(".sw-slot.front .sw-card");
      hold = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, at: pos, id: e.pointerId, card, seen: [[performance.now(), e.clientX]] };
    });
    box.addEventListener("pointermove", e => {
      if (!hold) return;
      hold.dx = e.clientX - hold.x;
      hold.dy = e.clientY - hold.y;
      if (!hold.moved) {
        if (Math.hypot(hold.dx, hold.dy) < 5) return;
        hold.moved = true;
        // Straight up, on the front card: it comes out of the ring. Any other way, the ring follows you.
        hold.lift = !!hold.card && hold.dy < 0 && Math.abs(hold.dy) > Math.abs(hold.dx) * 1.6;
        box.setPointerCapture(hold.id);
        box.classList.add("held");
        if (!hold.lift) (held = true), wake();
      }
      if (hold.lift) {
        const y = Math.min(0, hold.dy);
        hold.card.style.transition = "none";
        hold.card.style.transform = `translate3d(${hold.dx * 0.35}px, ${y}px, 50px) rotateZ(${hold.dx / 40}deg)`;
        hold.card.style.setProperty("--yes", Math.min(1, -y / 80));
      } else {
        hold.seen = hold.seen.concat([[performance.now(), e.clientX]]).slice(-5);
        pos = hold.at - hold.dx / reach();
        if (calm()) paintRing();
      }
    });
    // One tile's width of dragging brings the next cafe round
    const reach = () => $("#swWheel").offsetWidth * 0.86;
    const drop = e => {
      if (!hold) return;
      const h = hold;
      hold = null;
      box.classList.remove("held");
      if (!h.moved) return;
      box.dataset.moved = 1; // the click that follows a drag isn't a tap
      setTimeout(() => delete box.dataset.moved, 60);
      if (h.lift) {
        const yes = e.type === "pointerup" && h.dy < -80;
        if (yes) return keep(h.card);
        h.card.style.transition = h.card.style.transform = "";
        h.card.style.setProperty("--yes", 0);
        return;
      }
      held = false;
      const [t0, x0] = h.seen[0], v = (e.clientX - x0) / Math.max(16, performance.now() - t0); // px per ms
      goal = Math.round(pos - v * 1.5); // let go while moving and they roll on
      if (goal === Math.round(h.at) && Math.abs(h.dx) > 40) goal -= Math.sign(h.dx);
      wake();
    };
    box.addEventListener("pointerup", drop);
    box.addEventListener("pointercancel", drop);
    // Two fingers sideways on a trackpad turn it too
    let rolled = 0;
    box.addEventListener("wheel", e => {
      if (!deck.length || whirl || held || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      goal = pos + e.deltaX / reach() * 1.4;
      push((goal - pos) * 0.9);
      pos = goal;
      paintRing();
      clearTimeout(rolled);
      rolled = setTimeout(() => go(Math.round(pos)), 130);
    }, { passive: false });
    box.addEventListener("dragstart", e => e.preventDefault());
    box.addEventListener("click", e => {
      if (box.dataset.moved || whirl) return;
      const s = e.target.closest(".sw-slot");
      if (s && s.classList.contains("front")) return openCafe(s.dataset.id);
      if (s) go(+s.dataset.k); // a card beside it: bring it round
    });
    box.addEventListener("keydown", e => {
      if ((e.key === "Enter" || e.key === " ") && e.target.matches(".front .sw-card")) {
        e.preventDefault();
        openCafe(e.target.parentNode.dataset.id);
      }
    });
  }

  /* ---------- Keeping one: it drops into the glass ---------- */
  function keep(card = $(".sw-slot.front .sw-card")) {
    const c = cafeAt(front());
    if (!c || !card || whirl) return;
    const from = getComputedStyle(card).transform, r = card.getBoundingClientRect(), fresh = !isWish(c.id);
    const ghost = card.cloneNode(true);
    card.style.transition = "none";
    card.style.transform = "";
    card.style.setProperty("--yes", 0);
    void card.offsetWidth;
    card.style.transition = "";
    if (fresh) toggleWish(c.id), $("#toast").classList.remove("show"); // the glass says it instead
    $$(`.sw-slot[data-id="${c.id}"] .sw-card`).forEach(el => el.classList.add("kept"));
    go(front() + 1);
    const land = () => {
      ghost.remove();
      paintKept();
      if (fresh) glass.drop();
    };
    if (calm()) return land();
    const w = card.offsetWidth, h = card.offsetHeight, g = $("#swGlass").getBoundingClientRect();
    const x = r.left + r.width / 2 - w / 2, y = r.top + r.height / 2 - h / 2;
    const tx = g.left + g.width / 2 - w / 2 - x, ty = g.top - h / 2 - y;
    ghost.classList.add("sw-ghost");
    ghost.inert = true;
    ghost.style.cssText = `left:${x}px; top:${y}px; width:${w}px; height:${h}px;`;
    $("#swRoom").append(ghost);
    const tilt = from === "none" ? 0 : 7;
    ghost.animate([
      { transform: `rotate(${tilt}deg)`, opacity: 1 },
      { transform: `translate(${tx * 0.55}px, ${Math.min(ty * 0.3, 0) - 46}px) rotate(12deg) scale(.55)`, offset: 0.45, opacity: 1 },
      { transform: `translate(${tx}px, ${ty}px) rotate(4deg) scale(.13)`, offset: 0.82, opacity: 1 },
      { transform: `translate(${tx}px, ${ty + g.height * 0.5}px) scale(.08)`, opacity: 0 }
    ], { duration: 820, easing: "cubic-bezier(.4,.1,.5,1)" }).finished.then(land, land);
  }
  function paintKept() {
    window.cremaKept = wish().length;
    if (window.cremaLamps) cremaLamps.lit(cremaKept);
    paintStops();
    const list = wish(), n = list.length, box = $("#swShelf");
    glass.fill(n && Math.min(1, 0.2 + n * 0.08));
    $("#swKept").textContent = n ? `${plural(n, "cafe")} to try` : "Your glass is empty";
    $("#swKept").toggleAttribute("href", n > 0);
    if (n) $("#swKept").href = "#/favourites";
    $("#swTray").innerHTML = n
      ? list.slice(0, 4).map(c => `<button type="button" data-id="${c.id}" aria-label="Open ${esc(c.name)}" title="${esc(c.name)}">${photoHtml(c, 120, 120)}</button>`).join("") + (n > 4 ? `<span>+${n - 4}</span>` : "")
      : "<p>Keep a cafe and it drops in here.</p>";
    realPhotos.hydrate($("#swTray"));
    $("#swActs").hidden = n < 2;
    box.classList.toggle("some", n > 0);
    slots.forEach(s => s.firstChild.classList.toggle("kept", isWish(s.dataset.id)));
    paintKeep(cafeAt(front()));
  }

  /* ---------- Send the list to a friend ---------- */
  function send() {
    const list = wish().slice(0, 8);
    const text = "Where shall we go? My cafe list:\n" + list.map(c => `• ${c.name}, ${c.area}: ${cafeLink(c)}`).join("\n");
    const byHand = () => notes.link(text, "Copy your list");
    const copy = () => (navigator.clipboard ? navigator.clipboard.writeText(text).then(() => toast("List copied. Paste it to a friend."), byHand) : byHand());
    if (navigator.share && matchMedia("(pointer: coarse)").matches)
      return void navigator.share({ title: "Cafes to try", text }).catch(e => e.name === "AbortError" || copy());
    copy();
  }

  /* ---------- Help me choose: two at a time, the winner stays on ---------- */
  function duel() {
    let left = wish().slice(0, 8);
    const box = $("#duel"), total = left.length;
    let best = left.shift();
    const face = (c, side) => `
      <button type="button" class="duel-card ${side}" data-pick="${c.id}">
        <span class="sw-photo" style="background:${grad(c.name)}">${photoHtml(c, 560, 560)}</span>
        <span class="sw-text"><b>${esc(c.name)}</b><span class="sw-place">${ICON.star}${ratingLabel(c)} · ${esc(c.area)}</span><em>${esc(perPerson(c) || hoursLine(c))}</em></span>
      </button>`;
    const round = () => {
      const other = left[0];
      box.innerHTML = other
        ? `<button type="button" class="icon-btn duel-close" aria-label="Close">${ICON.close}</button>
           <h2>Which one sounds better?</h2><p class="duel-line">Round ${total - left.length} of ${total - 1}</p>
           <div class="duel-pair">${face(best, "l")}<i>or</i>${face(other, "r")}</div>`
        : `<button type="button" class="icon-btn duel-close" aria-label="Close">${ICON.close}</button>
           <h2>Go to ${esc(best.name)}</h2><p class="duel-line">It beat every other cafe in your glass.</p>
           <div class="duel-won">${face(best, "won")}</div>
           <div class="row duel-acts"><a class="btn btn-primary" href="${esc(directionsLink(best))}" target="_blank" rel="noopener">Directions</a><button type="button" class="btn btn-ghost" data-see>See the cafe</button></div>`;
      realPhotos.hydrate(box);
    };
    box.onclick = e => {
      if (e.target === box || e.target.closest(".duel-close")) return box.close();
      if (e.target.closest("[data-see]")) return box.close(), openCafe(best.id);
      const b = e.target.closest("[data-pick]");
      if (!b || box.dataset.busy) return;
      if (!left.length) return box.close(), openCafe(best.id);
      if (b.dataset.pick !== best.id) best = left[0];
      left.shift();
      const next = () => {
        delete box.dataset.busy;
        round();
      };
      if (calm()) return next();
      box.dataset.busy = 1;
      $$(".duel-card", box).forEach(el => el.classList.add(el === b ? "yes" : "no"));
      setTimeout(next, 480);
    };
    delete box.dataset.busy;
    round();
    box.showModal();
  }

  function open() {
    if (!built) {
      build();
      paintMood();
      return deal();
    }
    if (city !== lastCity()) {
      $("#swCity").value = lastCity();
      $("#swCity").dispatchEvent(new Event("change"));
    } else {
      paintKept();
      wake();
    }
  }
  return { open };
})();
