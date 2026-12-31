/* ==========================================================================
   Crema · motion.js
   How things move. Each piece helps you see where you are or where something
   came from, and all of it stays still for people who ask for less motion.
   The styles are in css/motion.css.
   ========================================================================== */

/* Some phones and laptops have animations switched off in their settings, and Crema keeps
   still for them. Anyone who wants the moving version can still ask for it: this remembers
   the answer and lets the rest of the site carry on as if animations were on. */
const moving = (() => {
  const QUIET = "(prefers-reduced-motion: reduce)";
  const real = window.matchMedia.bind(window), still = real(QUIET).matches;
  const on = still && store.get("moving") === true;
  if (on) {
    window.matchMedia = q => real(q === QUIET ? "not all" : q);
    for (const sheet of document.styleSheets) {
      let rules = [];
      try { rules = sheet.cssRules; } catch (e) {} // a font sheet from another address
      for (const rule of rules) {
        const text = rule.media ? rule.media.mediaText : "";
        if (text.includes("prefers-reduced-motion")) rule.media.mediaText = text.includes("no-preference") ? "all" : "not all";
      }
    }
  }
  function offer() {
    if (!still) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "wake";
    b.textContent = on ? "Keep Crema still" : "Animations are off on your device. Play them here";
    b.onclick = () => { store.set("moving", !on); location.reload(); };
    $("#heroCount").after(b);
  }
  return { offer };
})();

const motion = (() => {
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- The line under the menu slides to where you point ---------- */
  function menuLine() {
    const nav = $(".nav");
    const line = document.createElement("span");
    line.className = "nav-line";
    line.setAttribute("aria-hidden", "true");
    nav.append(line);
    nav.classList.add("has-line");

    const go = link => {
      line.style.opacity = link ? 1 : 0;
      if (!link) return;
      line.style.width = link.offsetWidth - 28 + "px";
      line.style.transform = `translateX(${link.offsetLeft + 14}px)`;
    };
    const home = () => go(nav.querySelector("a.active"));
    nav.addEventListener("pointerover", e => e.target.closest("a") && go(e.target.closest("a")));
    nav.addEventListener("pointerleave", home);
    nav.addEventListener("focusin", e => go(e.target.closest("a")));
    nav.addEventListener("focusout", home);
    new MutationObserver(home).observe(nav, { subtree: true, attributes: true, attributeFilter: ["class", "hidden"] });
    window.addEventListener("resize", home);
    if (document.fonts) document.fonts.ready.then(home);
    home();
  }

  /* ---------- Explore: the hand-drawn line slides from tab to tab ---------- */
  let was = null; // where the line was before the tabs were drawn again
  function tabLine() {
    const tabs = $("#kindTabs");
    const on = tabs.querySelector(".active");
    tabs.classList.add("has-line");
    if (!on) return void (was = null);
    const line = document.createElement("span");
    line.className = "tab-line";
    line.setAttribute("aria-hidden", "true");
    const at = { left: on.offsetLeft, top: on.offsetTop + on.offsetHeight - 9, width: on.offsetWidth };
    const put = p => ["left", "top", "width"].forEach(k => (line.style[k] = p[k] + "px"));
    put(was || at);
    tabs.append(line);
    void line.offsetWidth;
    put(at);
    was = at;
  }
  const settleTabs = () => {
    if (currentPage() !== "explore") return;
    $$("#kindTabs .tab-line").forEach(l => l.remove());
    was = null;
    tabLine();
  };

  /* ---------- A cafe opens out of its own card ---------- */
  function openFrom(id, show) {
    const photo = $$(`.cafe-card[data-id="${CSS.escape(id)}"] .photo, .cafe-tile[data-cafe="${CSS.escape(id)}"] .photo`).find(el => {
      const r = el.getBoundingClientRect();
      return r.width && r.bottom > 0 && r.top < innerHeight;
    });
    const drawer = $("#drawer");
    if (!photo || !document.startViewTransition || calm() || drawer.classList.contains("open")) return show();

    const root = document.documentElement;
    const hero = $("#drawerContent .d-hero");
    root.classList.add("opening-cafe");
    photo.style.viewTransitionName = "cafe-photo";
    const change = document.startViewTransition(() => {
      photo.style.viewTransitionName = "";
      hero.style.viewTransitionName = "cafe-photo";
      show();
    });
    const tidy = () => {
      photo.style.viewTransitionName = hero.style.viewTransitionName = "";
      root.classList.remove("opening-cafe");
    };
    change.ready.catch(() => {}); // skipped, for example by a second tap: the cafe still opens
    change.finished.then(tidy, tidy);
  }

  /* ---------- Around your cup: the steam rises as you scroll ----------
     Wide screens only. On phones the cup is at the bottom, so its steam would
     rise after you had already scrolled past the things it leads to. */
  function steam(section) {
    const wide = matchMedia("(min-width: 901px)");
    if (calm() || !wide.matches) return;
    const scene = section.querySelector(".ar-scene");
    const things = [...section.querySelectorAll(".ar-thing")];
    const reached = [0.22, 0.46, 0.68, 0.9]; // how far along the steam each one sits
    let top = 0; // it never goes back down
    section.classList.add("ar-rises");

    const draw = () => {
      const r = scene.getBoundingClientRect();
      if (!r.height) return; // another page is open
      const p = wide.matches ? (innerHeight * 0.86 - r.top) / (r.height * 0.95) : 1;
      if (p <= top) return;
      top = Math.min(p, 1);
      scene.style.setProperty("--rise", top);
      things.forEach((t, i) => t.classList.toggle("reached", top >= reached[i]));
      if (top === 1) {
        removeEventListener("scroll", draw);
        removeEventListener("resize", draw);
      }
    };
    // Someone using the keyboard gets there without scrolling first
    section.addEventListener("focusin", () => things.forEach(t => t.classList.add("reached")));
    addEventListener("scroll", draw, { passive: true });
    addEventListener("resize", draw);
    draw();
  }

  /* ---------- Brew Pass: the card leans towards the pointer ---------- */
  function lean() {
    if (calm() || !matchMedia("(hover: hover)").matches) return;
    document.addEventListener("pointermove", e => {
      const pass = e.target.closest && e.target.closest(".cp-flip");
      if (!pass) return;
      const r = pass.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      pass.style.setProperty("--lean-y", x * 16 + "deg");
      pass.style.setProperty("--lean-x", y * -12 + "deg");
    });
  }

  function start() {
    menuLine();
    lean();
    addEventListener("resize", settleTabs);
    if (document.fonts) document.fonts.ready.then(settleTabs);
  }
  return { start, tabLine, openFrom, steam };
})();
