// The paper pop-ups (src/pop.js holds the 3D): the book in the banner, and one for each tab.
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

// The 3D comes as a file of its own, once the page has settled. No WebGL: nothing opens, and what's behind it stays.
let works;
async function load(what = "open") {
  if (works === undefined) {
    const probe = document.createElement("canvas").getContext("webgl2"), lose = probe && probe.getExtension("WEBGL_lose_context");
    works = !!probe;
    if (lose) lose.loseContext();
  }
  if (!works) throw new Error("No 3D here");
  await new Promise(f => (window.requestIdleCallback || setTimeout)(f, { timeout: 900 }));
  const [all] = await Promise.all([import(new URL("js/vendor/crema-pop.js?v=" + POP_V, document.baseURI).href), document.fonts.load('40px "DM Serif Display"').catch(() => 0)]);
  return all[what];
}
const art = () => ({ monument: c => monument(c), far, roast, count: c => plural(cafesIn(c).length, "cafe"), night: isNight(), calm: calm() });

// The notebook on My journal. It opens the first time you see it.
export const Paper = memo(({ kind, city }) => {
  const box = useRef(), pop = useRef(), at = useRef(city), [on, setOn] = useState(false);
  useEffect(() => {
    let gone = false;
    const night = new MutationObserver(() => pop.current && pop.current.night(isNight()));
    const eye = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      eye.disconnect();
      load().then(open => {
        if (gone) return;
        pop.current = open(box.current.querySelector("canvas"), { kind, ...art(), onCity: () => setOn(true) });
        night.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
        pop.current.show(at.current);
      }).catch(() => {});
    });
    eye.observe(box.current);
    return () => { gone = true; eye.disconnect(); night.disconnect(); if (pop.current) pop.current.close(); pop.current = null; };
  }, []);
  useEffect(() => { at.current = city; if (pop.current && city) pop.current.show(city); }, [city]);
  return <div className={"paper is-" + kind + (on ? " on" : "")} ref={box} aria-hidden="true"><canvas /></div>;
});

// One 3D toy (src/toys.js): "pass" on Brew Pass, "lamps" on Sip & Swipe, "cube" under the moods, "post" on Feedback, "bell" for cafe owners
export const Toy = memo(({ kind, handle, ...more }) => {
  const box = useRef(), toy = useRef(), [on, setOn] = useState(false);
  useEffect(() => {
    let gone = false;
    const eye = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      eye.disconnect();
      load("toy").then(toyOf => {
        if (gone) return;
        toy.current = toyOf(box.current.querySelector("canvas"), { kind, calm: calm(), night: isNight, ...more });
        if (handle) handle.current = toy.current;
        if (kind === "lamps") { window.cremaLamps = toy.current; if (window.cremaKept != null) toy.current.lit(window.cremaKept); }
        setOn(true);
      }).catch(() => {});
    }, { rootMargin: "160px" });
    eye.observe(box.current);
    return () => { gone = true; eye.disconnect(); if (toy.current) toy.current.close(); };
  }, []);
  return <div className={"toy is-" + kind + (on ? " on" : "")} ref={box} aria-hidden="true"><canvas /></div>;
});

// The book in the banner. It turns from city to city by itself; once you choose one, here or
// under "Where are you looking?", it stays there.
export const PopUp = memo(({ city, onShow }) => {
  const box = useRef(), pop = useRef(), at = useRef(city), held = useRef(false), [on, setOn] = useState(""), first = useRef(true);
  const tour = () => [...new Set([lastCity(), ...TOP_CITIES])];
  const show = c => { at.current = c; if (onShow) onShow(c); if (pop.current) pop.current.show(c); };
  const turn = by => { held.current = true; const t = tour(), i = t.indexOf(at.current); show(t[(i + by + t.length) % t.length]); };

  useEffect(() => {
    let gone = false, timer, seen = false;
    const eye = new IntersectionObserver(([e]) => { seen = e.intersectionRatio > .35; }, { threshold: [0, .35, .4] });
    eye.observe(box.current);
    const night = new MutationObserver(() => pop.current && pop.current.night(isNight()));
    (async () => {
      const open = await load();
      if (gone) return;
      pop.current = open(box.current.querySelector("canvas"), { ...art(), onCity: setOn });
      night.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      show(at.current);
      if (!calm()) timer = setInterval(() => { if (seen && !document.hidden && !held.current && !box.current.matches(":hover, :focus-within")) { const t = tour(); show(t[(t.indexOf(at.current) + 1) % t.length]); } }, 7800);
    })().catch(() => {}); // no 3D here: the street map stands on its own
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
