/* ==========================================================================
   Crema · play.js
   Small interactive pieces, written for Crema after ideas seen on other sites:
     play.fly()     the tapped photo flies from its card into the cafe's page
                    (after Motion-Primitives' Morphing Dialog)
     play.start()   the coffee line under the top bar that fills as you scroll
                    (after Motion-Primitives' Scroll Progress)
   Styles are in css/play.css. People who ask for less motion get the result without the show.
   ========================================================================== */
const play = (() => {
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ==================== A photo flies from its card into the cafe's page ==================== */
  let tapped = null;
  document.addEventListener("click", e => {
    const card = e.target.closest(".cafe-card, .cafe-tile, .sw-card, .duel-card, .memory, .bk-page, .sp-card, .map-plate");
    const img = card && $$("img", card).filter(i => !i.hidden && i.complete && i.naturalWidth && i.offsetWidth > 40)[0];
    tapped = img ? { img, t: performance.now() } : null;
  }, true);
  function fly() {
    const from = tapped, hero = $("#drawer .d-hero"), to = hero && $("img", hero);
    tapped = null;
    if (!from || !to || calm() || performance.now() - from.t > 500 || !from.img.isConnected) return;
    const a = from.img.getBoundingClientRect(), wide = $("#drawer").offsetWidth, top = innerHeight - $("#drawer").offsetHeight;
    if (a.bottom < 0 || a.top > innerHeight || !a.width) return;
    const ghost = from.img.cloneNode();
    ghost.className = "fly";
    ghost.removeAttribute("id");
    ghost.removeAttribute("data-photo");
    ghost.removeAttribute("loading");
    ghost.alt = "";
    document.body.append(ghost);
    if (ghost.showPopover) {
      ghost.popover = "manual"; // above the cafe's page, which covers everything else
      ghost.showPopover();
    }
    to.style.opacity = 0;
    const box = (l, t, w, h, r) => ({ left: l + "px", top: t + "px", width: w + "px", height: h + "px", borderRadius: r + "px" });
    const go = ghost.animate(
      [{ ...box(a.left, a.top, a.width, a.height, 14), transform: "perspective(900px) rotateY(0)" },
       { transform: "perspective(900px) rotateY(-16deg)", offset: 0.45 },
       { ...box(innerWidth - wide, top, wide, hero.offsetHeight, 0), transform: "perspective(900px) rotateY(0)" }],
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

  return { fly, start };
})();
