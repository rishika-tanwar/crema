// The pop-up book in the banner (src/pop.js holds the 3D). It turns from city to city by
// itself; once you choose one, here or under "Where are you looking?", it stays there.
import { memo, useEffect, useRef, useState } from "react";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const roast = city => {
  const i = document.createElement("i");
  i.className = "city-" + city.toLowerCase().replace(/\W+/g, "-");
  i.hidden = true;
  document.body.append(i);
  const c = getComputedStyle(i).getPropertyValue("--roast").trim();
  i.remove();
  return c || ["#a2525a", "#4c7157", "#7f4337", "#5d6d2f", "#8a5a3e"][city.length % 5];
};
const far = city => (/<path class="far"[^>]*>/.exec(SKYLINES[city] || SKYLINES.Jaipur) || [""])[0];
const isNight = () => document.documentElement.dataset.theme === "dark";

export const PopUp = memo(({ city }) => {
  const box = useRef(), pop = useRef(), at = useRef(city), held = useRef(false), [on, setOn] = useState(""), first = useRef(true);
  const tour = () => [...new Set([lastCity(), ...TOP_CITIES])];
  const show = c => { at.current = c; if (pop.current) pop.current.show(c); };
  const turn = by => { held.current = true; const t = tour(), i = t.indexOf(at.current); show(t[(i + by + t.length) % t.length]); };

  useEffect(() => {
    let gone = false, timer, seen = false;
    const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    eye.observe(box.current);
    const night = new MutationObserver(() => pop.current && pop.current.night(isNight()));
    (async () => {
      const probe = document.createElement("canvas").getContext("webgl2");
      if (!probe) return;
      const lose = probe.getExtension("WEBGL_lose_context"); if (lose) lose.loseContext();
      await new Promise(f => (window.requestIdleCallback || setTimeout)(f, { timeout: 900 }));
      const [{ open }] = await Promise.all([import(new URL("js/vendor/crema-pop.js?v=" + POP_V, document.baseURI).href), document.fonts.load('40px "DM Serif Display"').catch(() => 0)]);
      if (gone) return;
      pop.current = open(box.current.querySelector("canvas"), { monument: c => monument(c), far, roast, count: c => plural(cafesIn(c).length, "cafe"), night: isNight(), calm: calm(), onCity: setOn });
      night.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      show(at.current);
      if (!calm()) timer = setInterval(() => { if (seen && !document.hidden && !held.current && !box.current.matches(":hover, :focus-within")) { const t = tour(); show(t[(t.indexOf(at.current) + 1) % t.length]); } }, 7800);
    })().catch(() => {}); // no 3D here: the cafe photo stands on its own
    return () => { gone = true; clearInterval(timer); eye.disconnect(); night.disconnect(); if (pop.current) pop.current.close(); pop.current = null; };
  }, []);
  // A city chosen elsewhere on the page opens here too
  useEffect(() => { if (first.current) return void (first.current = false); held.current = true; show(city); }, [city]);

  return (
    <div className={"pop" + (on ? " on" : "")} ref={box}>
      <canvas aria-hidden="true" onClick={e => { if (on && !e.currentTarget.dataset.moved) goExplore(at.current, "all"); }} />
      {on && <div className="pop-turn">
        <button type="button" aria-label="Previous city" onClick={() => turn(-1)}><svg viewBox="0 0 24 24"><path d="M14.5 5.500 8 12l6.500 6.500" /></svg></button>
        <button type="button" className="pop-go" onClick={() => goExplore(on, "all")}>See {on}</button>
        <button type="button" aria-label="Next city" onClick={() => turn(1)}><svg viewBox="0 0 24 24"><path d="M9.500 5.500 16 12l-6.500 6.500" /></svg></button>
      </div>}
    </div>
  );
});
