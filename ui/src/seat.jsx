// The picture in the banner: a seat at a cafe window, with one city after another outside.
// One city fades into the next. It moves on by itself until you choose one.
import { memo, useEffect, useRef, useState } from "react";
import { far } from "./pop.jsx";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const DAY = 15000; // how long the window stays light or dark before the other comes
const late = () => { const h = new Date().getHours(); return h >= 17 || h < 5; };
const TURN = 7200, FADE = 420; // how long a city stays, and how long it takes to fade out

// Drawn by our own files in js/, never by visitors
const Outside = memo(({ city }) => (
  <>
    <g className="seat-far" transform="translate(60 128) scale(1.9 1.5)" dangerouslySetInnerHTML={{ __html: far(city) }} />
    <rect className="seat-road" x="60" y="298" width="570" height="34" />
    <g className="seat-land" transform="translate(121 90) scale(1.5)" dangerouslySetInnerHTML={{ __html: monument(city) }} />
    <g className="seat-ride"><g transform="translate(0 276) scale(.72)">
      <path fill="#7a4b38" d="M14 44V27q2-15 20-16h36q10 0 15 13l7 18v10H14Z" /><path fill="#f8e7cd" d="M14 27q2-15 20-16h36q10 0 15 13H14Z" /><path fill="#fff6e6" d="M70 27h13l6 15H70Z" /><path fill="#2f1c14" opacity=".6" d="M28 28h34v17H28Z" />
      {[26, 82].map(x => <g key={x}><circle cx={x} cy="50" r="8.5" fill="#2f1c14" /><circle cx={x} cy="50" r="3.8" fill="#dcc3a0" /></g>)}
    </g></g>
  </>
));
// Something is always moving outside: clouds, a few birds, and a kite over the rooftops on the right
const Clouds = memo(() => [[150, 118, 1], [400, 102, .8]].map(([x, y, k], i) => <g key={i} className="seat-cloud" style={{ "--i": i }}><path transform={`translate(${x} ${y}) scale(${k})`} d="M-44 12a12 12 0 0 1 4-23 20 20 0 0 1 37-6 15 15 0 0 1 24 8 11 11 0 0 1 15 21Z" /></g>));
// By night the moon comes up with a few stars, drawn once and faded in
const STARS = [[118, 128, 1.6], [150, 176, 1.1], [186, 118, 1.3], [224, 150, 1], [246, 108, 1.7], [286, 126, 1.1], [352, 104, 1.2], [392, 122, 1.6], [418, 168, 1], [444, 112, 1.3], [540, 112, 1.2], [574, 138, 1.6], [566, 196, 1.1], [132, 218, 1.2], [584, 232, 1.2], [528, 214, 1]];
const Night = memo(() => (
  <>
    <g className="seat-stars">{STARS.map(([x, y, r], i) => <circle key={i} style={{ "--i": i % 5 }} cx={x} cy={y} r={r} />)}</g>
    <g className="seat-moon"><circle cx="482" cy="140" r="92" fill="url(#seatHalo)" /><circle cx="482" cy="140" r="38" fill="#f6e9d0" /><g fill="#e2cfae"><circle cx="470" cy="128" r="8" /><circle cx="494" cy="148" r="10" /><circle cx="474" cy="156" r="5" /><circle cx="497" cy="122" r="4" /></g></g>
  </>
));
const Sky = memo(() => (
  <>
    <g className="seat-birds">{[[0, 0, 1], [25, -11, .8], [30, 11, .85], [54, -3, .7]].map(([x, y, k], i) => <g key={i} transform={`translate(${x} ${y}) scale(${k})`}><path className="seat-wing" style={{ "--i": i }} d="M-12-6Q-5-7 0 0 5-7 12-6" /></g>)}</g>
    <g className="seat-kite">
      <path d="M553 166Q560 236 588 306" fill="none" stroke="#7a4b38" strokeWidth="1.2" opacity=".7" />
      <g className="seat-dip"><path d="M553 126l21 23-21 25-21-25Z" fill="#a2543a" /><path d="M553 126l21 23h-42Z" fill="#fbf1df" /><path d="M553 126v48M532 149q21-15 42 0" fill="none" stroke="#5a3526" strokeWidth="1.4" /><path d="M553 172l-7 13h14Z" fill="#a2543a" /></g>
    </g>
  </>
));
const Steam = ({ x, y }) => (
  <g className="seat-steam" transform={`translate(${x} ${y})`}>
    {["M-13 0c-8-11 8-18 0-32", "M0-3c-9-13 9-23 0-41", "M13 0c-8-11 8-18 0-32"].map((d, i) => <path key={i} d={d} style={{ "--i": i }} />)}
  </g>
);
const Cup = ({ x, y, s, body }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cy="2" rx="46" ry="7" fill="#dcc8aa" /><ellipse rx="46" ry="7" fill="#fbf3e5" />
    <path d="M28-34q24-3 22 13-2 15-27 13" fill="none" stroke={body} strokeWidth="6.5" />
    <path d="M-31-42h62q0 36-20 42h-22q-20-6-20-42Z" fill={body} /><path d="M8-42h23q0 36-20 42h-10q14-12 7-42Z" opacity=".07" />
    <ellipse cy="-42" rx="31" ry="6.5" fill="#fffaf0" /><ellipse cy="-41.5" rx="27" ry="4.8" fill="#6b4030" />
  </g>
);
const Lamp = ({ x, y, tone, i }) => (
  <g className="seat-lamp" style={{ "--i": i, transformOrigin: `${x}px -60px` }}>
    <path d={`M${x}-400V${y}`} stroke="#2b1a13" strokeWidth="2.5" />
    <path className="seat-beam" d={`M${x - 29} ${y + 30}l-52 150h162l-52-150Z`} />
    <path d={`M${x - 30} ${y + 28}q3-29 30-30 27 1 30 30Z`} fill={tone} /><ellipse className="seat-bulb" cx={x} cy={y + 28} rx="30" ry="5" />
  </g>
);
// A string of warm bulbs over one shelf, on the wall beside the window
const BULBS = Array.from({ length: 8 }, (_, i) => { const t = (i + .5) / 8, u = 1 - t; return [u * u * -168 - 90 * t * u + t * t * 78, u * u * 14 + 286 * t * u + t * t * 36]; });
const Mug = ({ x, y, fill }) => <g transform={`translate(${x} ${y})`}><path d="M14-19q12-1 10 7-2 7-13 6" fill="none" stroke={fill} strokeWidth="4" /><path d="M-15-24h30q0 19-8 24h-14q-8-5-8-24Z" fill={fill} /></g>;
const Shelf = () => (
  <g className="seat-shelf">
    <g className="seat-string">
      {BULBS.map(([x, y], i) => <circle key={i} className="seat-glow" style={{ "--i": i * 3 % 8 }} cx={x} cy={y + 15} r="46" fill="url(#seatWarm)" />)}
      <path d="M-168 14Q-45 143 78 36" fill="none" stroke="#1e0f08" strokeWidth="2.200" />
      {BULBS.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><g className="seat-swing" style={{ "--i": i }}><rect x="-3" y="-1" width="6" height="7" rx="1.500" fill="#2b1a13" /><path d="M-3 6h6q5 5 5 10a8 8 0 0 1-16 0q0-5 5-10Z" fill="url(#seatLit)" /></g></g>)}
    </g>
    <path d="M-52 215v13q0 5 5 5h5v-18ZM46 215v13q0 5-5 5h-5v-18Z" fill="#5f3c2c" /><rect x="-72" y="206" width="138" height="10" rx="3" fill="#a9764f" /><rect x="-72" y="213" width="138" height="3" rx="1.500" fill="#7d5238" />
    <g transform="translate(-38 206)">
      <path d="M-19 0h38l-6-27h-26Z" fill="#d8c3a5" /><path d="M0 0h19l-6-27H0Z" fill="#b99f7f" /><rect x="-15" y="-32" width="30" height="6" rx="2" fill="#5a3526" />
      <path d="M-13-32h26l5-25-9 3h-26Z" fill="#e6d4b8" /><path d="M0-32h13l5-25-9 3H0Z" fill="#c6ad8c" /><path d="M-15-54 0-63l11 9Z" fill="#d8c3a5" /><circle cy="-65" r="3.500" fill="#a9764f" />
      <path d="M-14-51h-11v25" fill="none" stroke="#a9764f" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    <g transform="translate(-20 150) scale(.42)"><Steam x={0} y={0} /></g>
    <Mug x={24} y={206} fill="#fffaf0" /><Mug x={24} y={183} fill="#c9a070" />
  </g>
);
const Arrow = ({ back }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={back ? "M14.5 5.5 8 12l6.5 6.500" : "M9.500 5.500 16 12l-6.500 6.500"} /></svg>;

export const Seat = memo(({ city }) => {
  const box = useRef(), wait = useRef(), held = useRef(false), first = useRef(true), at = useRef(city);
  const [named, setNamed] = useState(city), [seen, setSeen] = useState(city), [gone, setGone] = useState(false), [night, setNight] = useState(false);
  const tour = () => [...new Set([lastCity(), ...TOP_CITIES])];
  const show = c => {
    if (c === at.current) return;
    at.current = c; setNamed(c);
    if (calm()) return setSeen(c);
    setGone(true);
    clearTimeout(wait.current);
    wait.current = setTimeout(() => { setSeen(at.current); wait.current = setTimeout(() => setGone(false), 40); }, FADE);
  };
  const turn = by => { held.current = true; const t = tour(), i = t.indexOf(at.current); show(t[(i + by + t.length) % t.length]); };

  useEffect(() => {
    const el = box.current, hero = el.closest(".hero");
    let near = false;
    const eye = new IntersectionObserver(([e]) => { near = e.intersectionRatio > .35; el.classList.toggle("still", !e.isIntersecting); }, { threshold: [0, .35, .4] });
    eye.observe(el);
    const timer = calm() ? 0 : setInterval(() => { if (near && !document.hidden && !held.current && !el.matches(":hover, :focus-within")) { const t = tour(); show(t[(t.indexOf(at.current) + 1) % t.length]); } }, TURN);
    // It opens on the visitor's own time of day, then day and night take turns
    setNight(late());
    const sky = calm() ? 0 : setInterval(() => near && !document.hidden && setNight(n => !n), DAY);
    // Lean a little and you see a little more of the street
    const lean = e => { if (e.pointerType !== "mouse" || calm()) return; const r = hero.getBoundingClientRect(); el.style.setProperty("--lean", ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3)); };
    hero.addEventListener("pointermove", lean);
    return () => { clearInterval(timer); clearInterval(sky); clearTimeout(wait.current); eye.disconnect(); hero.removeEventListener("pointermove", lean); };
  }, []);
  // A city chosen elsewhere on the page shows here too
  useEffect(() => { if (first.current) return void (first.current = false); held.current = true; show(city); }, [city]);

  const many = cafesIn(named).length;
  return (
    <div className={"seat" + (gone ? " gone" : "") + (night ? " night" : "")} ref={box}>
      <svg className="seat-art" viewBox="0 0 660 432" aria-hidden="true" onClick={() => goExplore(at.current, "all")}>
        <defs>
          <radialGradient id="seatWarm"><stop offset="0" stopColor="#ffcf86" stopOpacity=".62" /><stop offset=".22" stopColor="#ffc473" stopOpacity=".3" /><stop offset=".55" stopColor="#ffb860" stopOpacity=".09" /><stop offset="1" stopColor="#ffb860" stopOpacity="0" /></radialGradient>
          <radialGradient id="seatHalo"><stop offset=".4" stopColor="#f6e6c8" stopOpacity=".3" /><stop offset="1" stopColor="#f6e6c8" stopOpacity="0" /></radialGradient>
          <radialGradient id="seatLit" cy=".62"><stop offset="0" stopColor="#fffbee" /><stop offset=".55" stopColor="#ffe9b8" /><stop offset="1" stopColor="#ffcb7c" /></radialGradient>
          <linearGradient id="seatFall" x2="0" y2="1"><stop offset="0" stopColor="#ffd3a0" /><stop offset="1" stopColor="#ffd3a0" stopOpacity="0" /></linearGradient>
          <clipPath id="seatGlass"><rect x="96" y="52" width="500" height="268" rx="8" /></clipPath></defs>
        <rect x="82" y="38" width="528" height="296" rx="14" fill="#2f1c14" />
        <g clipPath="url(#seatGlass)">
          <rect className="seat-sky" x="96" y="52" width="500" height="268" />
          <g className="seat-out">
            <Night />
            <circle className="seat-sun" cx="482" cy="140" r="44" />
            <Clouds />
            <Outside city={seen} />
            <Sky />
          </g>
          <path d="M96 52h180L150 320H96ZM330 52h50L254 320h-50Z" fill="#fff" opacity=".08" />
          {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${96 + i * 50} 52h50v24a25 20 0 0 1-50 0Z`} fill={i % 2 ? "#fbf1df" : "#7a4b38"} />)}
        </g>
        <path d="M262 52V320M430 52V320" stroke="#2f1c14" strokeWidth="7" />
        <Lamp x={178} y={62} tone="#8d5a42" i={0} /><Lamp x={514} y={46} tone="#c9a070" i={1} />
        <Shelf />
        <rect x="52" y="346" width="900" height="300" fill="#6b4535" /><rect x="52" y="346" width="900" height="8" fill="#4d2f23" /><rect x="40" y="330" width="920" height="20" rx="5" fill="#9a6a4b" />
        <Steam x={188} y={272} /><Cup x={188} y={328} s={1.12} body="#fffaf0" /><g className="seat-spare"><Cup x={292} y={330} s={.8} body="#c9a070" /></g>
        <g transform="translate(428 330)">
          <ellipse rx="56" ry="7" fill="#fbf3e5" /><path d="M-36-5q-4-20 14-25 20-9 42 0 18 5 15 25Z" fill="#c08a5a" />
          <path d="M-22-9q-2-14 6-19M-4-9q-3-16 2-23M14-9q3-14-2-22" stroke="#94613c" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M-47-3v-32q0-42 47-42t47 42v32Z" fill="#fff" fillOpacity=".16" stroke="#fff" strokeOpacity=".55" strokeWidth="2" /><circle cy="-80" r="5" fill="#fbf3e5" />
        </g>
        <g className="seat-spare" transform="translate(556 331)">
          <path d="M-24-62h48v56q0 6-6 6h-36q-6 0-6-6Z" fill="#f1e2ca" opacity=".6" /><path d="M-21-46h42v38q0 5-5 5h-32q-5 0-5-5Z" fill="#53301f" />
          <rect x="-27" y="-74" width="54" height="14" rx="4" fill="#c9a070" /><rect x="-19" y="-35" width="38" height="20" rx="3" fill="#f8ecd7" /><text y="-20.500" textAnchor="middle" fontSize="13">Beans</text>
        </g>
      </svg>
      <div className="seat-turn">
        <button type="button" aria-label="Previous city" onClick={() => turn(-1)}><Arrow back /></button>
        <button type="button" className="seat-go" onClick={() => goExplore(named, "all")} aria-label={`See ${named}`}><b>{named}</b>{many > 0 && <span>{plural(many, "cafe")}</span>}</button>
        <button type="button" aria-label="Next city" onClick={() => turn(1)}><Arrow /></button>
      </div>
    </div>
  );
});
