import { Component, memo, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { Typeahead } from "@astryxdesign/core/Typeahead";
import { Ico, Html, Li } from "./bits.jsx";
import { Cup3D } from "./cup.jsx";
import { PopUp, Toy } from "./pop.jsx";
import { Row, source } from "./search.jsx";

// How each mood sounds in the sentence; the list keeps its usual names
const SAY = { all: "anything good", romantic: "a cozy date", cozy: "a cozy date", work: "work and Wi-Fi", rooftop: "a sunset rooftop", dessert: "something sweet", heritage: "old-world charm", coffee: "serious coffee", aesthetic: "pretty interiors", budget: "an easy bill" };
const moodIcon = k => { const m = MOODS.find(x => x.kind === k); return m ? <Ico html={m.emoji} /> : <Li name={k === "cozy" ? "heart" : "cup"} />; };
const cityNames = () => CITY_LIST.map(c => c.city).sort((a, b) => a.localeCompare(b));
const fits = (city, mood) => cafesIn(city).filter(c => mood === "all" || c.kinds.includes(mood)).sort((a, b) => rankOf(b) - rankOf(a));
const Arrow = () => <Ico html='<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' />;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const goTo = id => e => { e.preventDefault(); document.getElementById(id).scrollIntoView({ behavior: calm() ? "auto" : "smooth" }); };

/* ---------- Every section starts the same way ---------- */
const Head = ({ id, title, line }) => <div className="section-head"><h2 id={id} key={title}>{title}</h2>{line && <p>{line}</p>}</div>;

// A picture that won't draw should never take the page with it
class Safe extends Component {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? null : this.props.children; }
}

/* ---------- 1. The space for ads: three tickets. Made-up cafes for now (js/offers.js) ---------- */
const Offers = memo(() => (
  <div className="tickets" role="region" aria-label="A little something off">
    {(window.cafeOffers || []).map((o, i) => (
      <button type="button" key={o.id} className={"ticket mood-" + o.art} style={{ "--i": i }} data-offer={o.id}>
        <Html as="span" className="ticket-art" html={TABLES[o.art]} aria-hidden="true" />
        <span className="ticket-text"><b>{o.cafe}</b><span>{o.when}</span></span>
        <span className="ticket-stub"><b>{o.tag}</b><small>Sample ad</small></span>
      </button>
    ))}
  </div>
));

/* ---------- 2. What Crema is, in the live site's own words ---------- */
const NOTE = '<svg viewBox="5 3 38 43"><path d="M9 21h25v7a11 11 0 0 1-11 11h-3A11 11 0 0 1 9 28ZM34 23h3a5 5 0 0 1 0 10h-4M6 44h32"/><path d="M17 14c-3-4 3-5 0-9M26 14c-3-4 3-5 0-9"/></svg>';
// The town behind the book: blocks of houses, a river and a park, kept quiet so the book stands out
const PIN = "M0 0C-3-9-13-15-13-27a13 13 0 0 1 26 0C13-15 3-9 0 0Z", PINS = [[704, 120, 0], [1012, 96, 1], [1396, 430, 2]];
const BLOCKS = Array.from({ length: 60 }, (_, n) => {
  const c = n % 12, r = Math.floor(n / 12), x = 440 + c * 104 + r * 34 - 90, y = 18 + r * 124 - c * 7, w = 88 - (n * 7 % 3) * 9, h = 102 - (n * 5 % 4) * 8;
  return `M${x} ${y}l${w} -6l${Math.round(h * .27)} ${h}l${-w} 6z`;
}).join("");
const Streets = memo(() => (
  <svg className="hero-map" viewBox="0 0 1440 580" preserveAspectRatio="xMaxYMid slice">
    <g className="hm-town">
      <path className="hm-block" d={BLOCKS} />
      <path className="hm-park" d="M470 30q90-34 150 8l26 84q-80 40-160 10ZM1180 430l150-22 44 96-164 30Z" />
      <path className="hm-river" d="M380 430C520 400 620 520 800 470S1180 300 1460 330" />
    </g>
    <path className="hm-trip" d="M704 120C800 190 900 40 1012 96S1330 190 1396 430" />
    {PINS.map(([x, y, i]) => <g key={i} transform={`translate(${x} ${y})`}><g className="hm-pin" style={{ "--i": i }}><path d={PIN} /><circle cy="-27" r="5" /></g></g>)}
  </svg>
));
// Beside the book: the best-rated cafe in the city it is open at
const Loved = memo(({ city }) => {
  const c = fits(city, "all")[0];
  return c && (
    <button type="button" className="loved" key={c.id} onClick={() => openCafe(c.id)}>
      <Html as="span" className="loved-photo" html={photoHtml(c, 300, 260)} />
      <span className="loved-text"><small>Loved in {city}</small><b>{c.name}</b><span>{ratingOf(c).toFixed(1)}★{c.dishes && c.dishes[0] ? <> · Try the {c.dishes[0]}</> : c.area ? " · " + c.area : ""}</span></span>
      <Arrow />
    </button>
  );
});
const Banner = memo(({ ready, city, cafes, cities }) => {
  const [open, setOpen] = useState("");
  return (
  <div className="hero">
    <div className="hero-photo" aria-hidden="true"><Streets /></div>
    <div className="hero-text">
      <p className="hero-note"><Html as="span" style={{ display: "contents" }} html={NOTE} aria-hidden="true" />Hand-picked cafes, just for you</p>
      <h1>Find the cafes<br />worth <em>the&nbsp;trip.</em></h1>
      <p className="lead">New in town or tired of the usual? The best‑loved cafes in every city are just a click away.</p>
      <div className="row"><a href="#cities" className="btn btn-cream" onClick={goTo("cities")}>Choose your city</a><a href="#/explore" className="btn btn-outline">See the map</a>
      <p className="hero-count">{ready ? `${cafes} cafes in ${cities} cities. Only 4★+ cafes.` : "\u00a0"}</p></div>
      {ready && <Loved city={open || city} />}
    </div>
    {ready && <Safe><PopUp city={city} onShow={setOpen} /></Safe>}
  </div>
  );
});

/* ---------- 3. Where, what for, and how it works ---------- */
// "I'm in Jaipur, in the mood for something sweet": the words are the form
function Sentence({ mood, setMood }) {
  const city = lastCity(), n = fits(city, mood).length;
  const moods = [{ kind: "all", title: "Anything good" }, ...moodList()];
  return (
    <div className="ask">
      <div className="ask-line">
        <span>I’m in</span>
        <Selector controlClassName="word" variant="ghost" size="lg" label="City" isLabelHidden hasSearch searchPlaceholder="Search cities" emptySearchText="No city by that name yet"
          options={cityNames().map(c => ({ value: c, label: c }))} value={city} onChange={setHomeCity}
          renderOption={o => <span className="opt"><span>{o.label}</span><small>{cafesIn(o.value).length || ""}</small></span>} />
        <span>and in the mood for</span>
        <Selector controlClassName="word" variant="ghost" size="lg" label="Mood" isLabelHidden options={moods.map(m => ({ value: m.kind, label: m.title }))} renderValue={o => SAY[o.value] || o.label} value={mood} onChange={setMood}
          renderOption={o => <span className="opt">{moodIcon(o.value)}<span>{moods.find(x => x.kind === o.value).title}</span></span>} />
      </div>
      <div className="ask-go">
        <Button size="lg" variant="primary" label={n ? `Show ${plural(n, "cafe")}` : `See all cafes in ${city}`} endContent={<Arrow />} onClick={() => goExplore(city, n ? mood : "all")} />
      </div>
    </div>
  );
}

function Find() {
  const from = useMemo(source, []), [q, setQ] = useState(""), [mood, setMood] = useState("all");
  const city = lastCity(), found = fits(city, mood).slice(0, 4);
  return (
    <div className="find-card">
      <div className="find-head"><h2 id="findTitle">Where are you looking?</h2><p>Pick a place and a vibe. We’ll do the hunting.</p></div>
      <Sentence mood={mood} setMood={setMood} />
      {found.length ? <CafeTiles key={city + mood} list={found} deal more={found.length < 4 && <button type="button" className="tile deal-more" style={{ gridColumn: "span " + (4 - found.length) }} onClick={() => goExplore(city, "all")}><b>That’s all for {SAY[mood]} in {city}.</b><span>See every cafe in {city} <Arrow /></span></button>} /> : <p className="find-none">Nothing like that in {city} yet. Try another mood.</p>}
      <div className="find-or">
        <label htmlFor="finderInput"><b>Already have something in mind?</b><span>Search for it, or start with a city people love.</span></label>
        <div className="find-search">
          <Typeahead id="finderInput" label="Search a cafe, a city or a dish" isLabelHidden size="lg" width="100%" controlClassName="seek-in" startIcon={<Ico html='<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.500 4.500"/></svg>' />}
            placeholder="Search a cafe, a city or a dish" searchSource={from} value={null} debounceMs={60} hasEntriesOnFocus maxMenuItems={8} onChangeQuery={setQ}
            emptySearchText={<span className="seek-none">Nothing called “{q}” yet. Try a shorter word, or <a href="#/favourites" onMouseDown={e => e.preventDefault()} onClick={() => finder.suggestThis(q)}>tell us about it</a>.</span>}
            renderItem={x => <Row x={x} />} onChange={x => x && x.auxiliaryData.run()} />
          <div className="top-cities" role="group" aria-label="Top cities">
            {TOP_CITIES.map(c => <button type="button" key={c} onClick={() => goExplore(c, "all")}><Li name="map" /><span>{c}</span></button>)}
          </div>
        </div>
      </div>
    </div>
  );
}
// What Crema is for: one line, and a phone that goes through real cafes, city by city
// A hand of cafe cards, one from each city. It opens like a fan, turns by itself, and follows your finger
const HAND = ["jp-palladio", "go-baba", "dl-bigchill", "mb-kgc", "kl-magpie", "bl-dyu", "hy-concu", "pn-kayani", "ch-writers"];
const HandCard = memo(({ id }) => {
  const c = cafeById(id);
  return (
    <>
      <Html as="span" className="fan-photo" html={photoHtml(c, 440, 400)} />
      <b>{c.name}</b>
      <span>{c.city} · {ratingOf(c)}★</span>
      <em>Try <i>{c.dishes[0]}</i></em>
    </>
  );
});
function Purpose({ ready }) {
  const ref = useRef(), hand = useRef(), fan = useRef(null), [seen, setSeen] = useState(false), [front, setFront] = useState(0), [hold, setHold] = useState(false), many = HAND.length;
  useEffect(() => {
    if (!ready) return;
    const eye = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: .35 });
    eye.observe(hand.current);
    return () => eye.disconnect();
  }, [ready]);
  // at: which card is in front (any number, it goes round). Only transforms change, and nothing runs while it stands still
  useEffect(() => {
    if (!ready) return;
    const el = hand.current, cards = [...el.children];
    let at = 0, to = 0, over = -1, shown = calm(), born = 0, raf = 0, last = 0, grab = null;
    // Every card has two springs: up (it jumps out from below) and lift (it comes forward when it is in front or under the pointer)
    const S = cards.map(() => ({ up: shown ? 1 : 0, vu: 0, lift: 0, vl: 0 }));
    const away = (i, p) => { const d = (((i - p) % many) + many) % many; return d > many / 2 ? d - many : d; };
    const aim = i => { const far = Math.abs(away(i, to)); return far < .5 ? 1 : i === over && !grab ? .5 : 0; };
    const lay = () => cards.forEach((card, i) => {
      const d = away(i, at), far = Math.abs(d), { up, lift } = S[i];
      card.style.transform = `rotate(${(d * 13 * Math.min(1, Math.max(0, up))).toFixed(3)}deg) translateY(${((1 - up) * 340 + lift * 26).toFixed(2)}px) scale(${(1 + .06 * lift).toFixed(4)})`;
      card.style.zIndex = 20 - Math.round(far * 2);
      card.style.visibility = far > 3.4 || up < .004 ? "hidden" : "visible";
    });
    const step = now => {
      const dt = Math.min(.033, (now - last) / 1000); last = now;
      at += (to - at) * (1 - Math.exp(-dt * (grab ? 60 : 13)));
      let busy = grab || Math.abs(to - at) > .002;
      S.forEach((c, i) => {
        // from the middle outwards, one after another
        const up = shown && now - born > Math.abs(away(i, 0)) * 110 ? 1 : 0, lift = up ? aim(i) : 0;
        for (let k = 0; k < 2; k++) { c.vu += ((up - c.up) * 150 - c.vu * 15) * dt / 2; c.up += c.vu * dt / 2; c.vl += ((lift - c.lift) * 340 - c.vl * 19) * dt / 2; c.lift += c.vl * dt / 2; }
        if (shown && !up || Math.abs(up - c.up) + Math.abs(lift - c.lift) + (Math.abs(c.vu) + Math.abs(c.vl)) * .05 > .004) busy = true;
      });
      if (!busy) { at = to; S.forEach((c, i) => { c.up = shown ? 1 : 0; c.lift = shown ? aim(i) : 0; c.vu = c.vl = 0; }); }
      lay();
      raf = busy ? requestAnimationFrame(step) : 0;
    };
    const go = () => {
      if (calm()) { at = to; S.forEach((c, i) => { c.up = 1; c.lift = aim(i); }); return lay(); }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
    };
    const turn = p => { to = p; setFront(((Math.round(p) % many) + many) % many); go(); };
    const down = e => { if (e.button) return; grab = { x: e.clientX, from: to, moved: false, v: 0, px: e.clientX, t: e.timeStamp }; };
    const move = e => {
      if (!grab) return;
      const dx = e.clientX - grab.x;
      if (!grab.moved && Math.abs(dx) < 4) return;
      if (!grab.moved) { grab.moved = true; el.setPointerCapture(e.pointerId); el.classList.add("held"); }
      grab.v = (e.clientX - grab.px) / Math.max(1, e.timeStamp - grab.t); grab.px = e.clientX; grab.t = e.timeStamp;
      to = grab.from - dx / 140; go();
    };
    const up = () => {
      if (!grab) return;
      const g = grab; grab = null; el.classList.remove("held");
      if (!g.moved) return;
      fan.current.dragged = performance.now();
      // Even a short pull brings the next card, and a flick sends a few past
      const gone = to - g.from, flick = Math.max(-3, Math.min(3, g.v * 1.5));
      let p = Math.round(to - flick);
      if (p === g.from && Math.abs(gone) > .12) p = g.from + Math.sign(gone);
      turn(p);
    };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    // Two fingers sideways on a touchpad
    let swept = 0, sweptAt = 0, rested = 0;
    const wheel = e => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (e.timeStamp - sweptAt > 180) swept = rested = 0;
      sweptAt = e.timeStamp;
      if (e.timeStamp < rested) return;
      swept += e.deltaX;
      if (Math.abs(swept) > 50) { turn(Math.round(to) + Math.sign(swept)); swept = 0; rested = e.timeStamp + 200; }
    };
    el.addEventListener("wheel", wheel, { passive: false });
    fan.current = { dragged: 0, open() { if (!shown) { shown = true; born = performance.now(); } go(); }, over(i) { over = i; go(); }, next: by => { if (!grab) turn(Math.round(to) + by); }, bring: i => turn(Math.round(to) + Math.round(away(i, Math.round(to)))) };
    lay();
    return () => { cancelAnimationFrame(raf); el.removeEventListener("wheel", wheel); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
  }, [ready]);
  useEffect(() => { if (seen) fan.current.open(); }, [seen]);
  useEffect(() => {
    if (!seen || hold || calm()) return;
    const t = setInterval(() => fan.current.next(1), 1800);
    return () => clearInterval(t);
  }, [seen, hold, front]);
  const tap = i => { if (performance.now() - fan.current.dragged < 250) return; i === front ? openCafe(HAND[i]) : fan.current.bring(i); };
  const keys = e => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); fan.current.next(by); } };
  useEffect(() => { if (hand.current && hand.current.contains(document.activeElement)) hand.current.children[front].focus({ preventScroll: true }); }, [front]);
  return (
    <div className="purpose" ref={ref}>
      <h2>Land anywhere. <span>Sip somewhere good.</span></h2>
      <div className="purpose-line">
        <p>Pick your city, match your mood. We’ll tell you what to order.</p>
        <Button size="lg" variant="primary" label="Show me cafes" endContent={<Arrow />} onClick={() => goExplore(lastCity(), "all")} />
      </div>
      <div className="fan" role="group" aria-label="Cafes from different cities" ref={hand} onKeyDown={keys} onPointerEnter={e => e.pointerType === "mouse" && setHold(true)} onPointerLeave={() => setHold(false)} onFocus={e => e.target.matches(":focus-visible") && setHold(true)} onBlur={() => setHold(false)}>
        {ready && HAND.map((id, i) => <button type="button" className="fan-card" key={id} data-front={i === front || undefined} tabIndex={i === front ? 0 : -1} onPointerEnter={e => e.pointerType === "mouse" && fan.current.over(i)} onPointerLeave={() => fan.current.over(-1)} onClick={() => tap(i)}><HandCard id={id} /></button>)}
      </div>
    </div>
  );
}

/* ---------- 4. Brew Pass (demo) ---------- */
const CardSlot = memo(() => <div id="cpHomeCard" />); // js/pass.js draws the card
const Pass = memo(() => (
  <section className="cp-home reveal" aria-labelledby="cpHomeTitle">
    <div><h2 id="cpHomeTitle"><span className="cp-name">Br<i>e</i>w Pass</span></h2><p className="cp-tag">One pass. Coffee at cafes across your city.</p>
      <p>A coffee every day, and no time to spare? Pay for ten at once, then show one code at any cafe on the pass and go.</p>
      <p className="cp-note">It isn’t on sale yet. This is a demo to play with, so tell us what you think.</p>
      <a className="btn btn-primary" href="#/pass">Try the demo</a></div>
    <div className="cp-side"><CardSlot /><Safe><Cup3D sheet="togo" w={300} h={372} /></Safe></div>
  </section>
));

const Photo = memo(({ id, w = 760, h = 560 }) => <Html as="span" className="ph" html={photoHtml(cafeById(id), w, h, true)} />);

/* ---------- A cafe as a tile, used by the mood trays ---------- */
function CafeTile({ cafe: c, ask }) {
  const dish = (c.dishes || [])[0], hours = hoursLine(c);
  return (
    <button type="button" className="tile cafe-tile" onClick={() => { if (!ask || !loginFirst(c.name, () => openCafe(c.id))) openCafe(c.id); }}>
      <span className="photo" style={{ background: grad(c.name) }}><Photo id={c.id} w={480} h={360} /></span>
      <span className="cafe-tile-text">
        <b>{c.name}</b>
        <span><Html as="i" className="st" html={ICON.star} />{ratingLabel(c)} · {c.area}</span>
        {dish && <span>Try the {dish}</span>}
        {hours && <em className={openStatus(c) ? "" : "later"}>{hours}</em>}
      </span>
    </button>
  );
}
function CafeTiles({ list, deal, more }) {
  const ref = useRef(), ids = list.map(c => c.id).join();
  useLayoutEffect(() => { realPhotos.hydrate(ref.current); }, [ids]);
  return <div className={"cafe-tiles" + (deal ? " deal" : "")} ref={ref}>{list.map(c => <CafeTile key={c.id} cafe={c} ask={deal} />)}{more}</div>;
}

/* ---------- 5. Browse by mood: tap a table and its cafes open underneath ---------- */
const narrow = matchMedia("(max-width: 1020px)");
const useNarrow = () => useSyncExternalStore(f => (narrow.addEventListener("change", f), () => narrow.removeEventListener("change", f)), () => narrow.matches);

function Tray({ mood: m }) {
  const ref = useRef(), home = lastCity();
  useLayoutEffect(() => { ref.current.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" }); }, []);
  // Nothing for this mood at home? Show the city that has the most.
  const count = city => moodCafes(m.kind, city).length;
  const city = count(home) ? home : cityNames().sort((a, b) => count(b) - count(a))[0];
  const list = moodCafes(m.kind, city);
  return (
    <div className={`mood-tray mood-${m.kind}`} ref={ref}>
      <div className="tray-head">
        <h3>{m.title} in {city}</h3>
        {city !== home && <p>Nothing like this in {home} yet, so here’s {city}.</p>}
        <button type="button" className="see-all" onClick={() => goExplore(city, m.kind)}>
          <span className="see-ring"><Html as="i" className="in" html={COFFEE_RING} />{list.length}</span>
          {list.length > 4 ? "See them all" : "On the map"}
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
        </button>
      </div>
      <CafeTiles list={list.slice(0, 4)} />
    </div>
  );
}
// Can't decide? A sugar cube with a mood on every side picks the mood, and we pick the cafe
function Roll() {
  const cube = useRef(), [got, setGot] = useState(null), [busy, setBusy] = useState(false), city = lastCity(), sides = MOODS.slice(0, 6);
  const faces = useMemo(() => sides.map(m => ({ art: m.emoji, name: m.title })), []);
  const roll = () => {
    if (busy) return;
    const open = sides.map((m, i) => i).filter(i => fits(city, sides[i].kind).length), i = open[Math.floor(Math.random() * open.length)];
    if (i == null) return;
    const list = fits(city, sides[i].kind).slice(0, 8).filter(c => !got || c.id !== got.cafe.id), cafe = list[Math.floor(Math.random() * list.length)] || fits(city, sides[i].kind)[0];
    setBusy(true);
    const done = () => { setBusy(false); setGot({ mood: sides[i], cafe }); };
    if (cube.current) cube.current.roll(i, done); else done();
  };
  const see = () => { const go = () => openCafe(got.cafe.id); if (!loginFirst(got.cafe.name, go)) go(); };
  return (
    <div className="roll">
      <div className="roll-cube" onClick={roll}><Toy kind="cube" handle={cube} faces={faces} /></div>
      <div className="roll-text">
        <h3>Can’t decide? Roll the sugar cube.</h3>
        <p aria-live="polite">{busy ? "Rolling…" : got ? <>It says <b>{got.mood.title.toLowerCase()}</b>. Try <b>{got.cafe.name}</b> in {got.cafe.area}.</> : `There’s a mood on every side. It picks the mood, we pick the cafe in ${city}.`}</p>
        <div className="row">
          <button type="button" className="btn btn-primary" onClick={roll} disabled={busy}>{got ? "Roll again" : "Roll it"}</button>
          {got && !busy ? <button type="button" className="btn btn-ghost" onClick={see}>See this cafe</button> : <a className="btn btn-ghost" href="#/swipe">Or swipe through them</a>}
        </div>
      </div>
    </div>
  );
}
function Moods() {
  const [open, setOpen] = useState(""), city = lastCity(), cols = useNarrow() ? 2 : 4;
  const at = MOODS.findIndex(m => m.kind === open), rowEnd = at < 0 ? -1 : Math.min(Math.floor(at / cols) * cols + cols - 1, MOODS.length - 1);
  const tap = m => { if (!loginFirst(`the ${m.title} picks open`, () => setOpen(m.kind))) setOpen(open === m.kind ? "" : m.kind); };
  return (
    <section className="moods reveal" id="moods" aria-labelledby="moodsTitle">
      <Head id="moodsTitle" title="What are you in the mood for?" line={`Tap a table to see our picks in ${city}.`} />
      <div className="mood-grid" id="moodGrid">
        {MOODS.flatMap((m, i) => [
          <button type="button" key={m.kind} className={`tile mood mood-${m.kind}`} aria-expanded={m.kind === open} onClick={() => tap(m)}
            dangerouslySetInnerHTML={{ __html: `<b>${esc(m.title)}</b><span class="mood-line">${esc(m.line)}</span>${TABLES[m.kind]}` }} />,
          i === rowEnd && <Tray key={"tray-" + open + city} mood={MOODS[at]} />
        ])}
      </div>
      <Safe><Roll key={city} /></Safe>
    </section>
  );
}

/* ---------- 6. Browse by city: every one of them, always showing ---------- */
// Grains that gather into a landmark, under the sun or the moon. js/sky.js draws them.
const Sky = memo(() => (
  <div className="sky-scene" id="skyScene">
    <canvas aria-hidden="true" />
    <p className="sky-hint" aria-hidden="true">Drag the sky to change the time</p>
    <div className="sky-text">
      <p id="skyHello" /><h3 id="skyCity" /><p id="skyLine" />
      <div className="row">
        <button type="button" className="btn btn-cream" id="skyGo">See the cafes</button>
        <button type="button" className="sky-turn" id="skyBack" aria-label="Previous city"><svg viewBox="0 0 24 24"><path d="M14.500 5.500 8 12l6.500 6.500" /></svg></button>
        <button type="button" className="sky-turn" id="skyNext" aria-label="Next city"><svg viewBox="0 0 24 24"><path d="M9.500 5.500 16 12l-6.500 6.500" /></svg></button>
      </div>
    </div>
  </div>
));
function CityTile({ city }) {
  const first = fits(city, "all")[0];
  return (
    <button type="button" className={`tile city-tile city-${city.toLowerCase()}`} onClick={() => goExplore(city, "all")}>
      <svg className="skyline" viewBox="0 0 300 130" aria-hidden="true" dangerouslySetInnerHTML={{ __html: SKYLINES[city] }} />
      <span className="ct-text"><small>{CITY_NICK[city] || ""}</small><b>{city}</b><span className="ct-count">{cityCount(city)}</span></span>
      {first && <span className="ct-first" aria-hidden="true"><Html as="span" className="ct-cup" html={ICON.cup} /><span><small>Start with</small><b>{first.name}</b></span><svg className="ct-go" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>}
    </button>
  );
}
function Cities({ ready }) {
  const drawn = ready ? CITY_LIST.map(c => c.city).filter(c => SKYLINES[c]) : [];
  return (
    <section className="cities reveal" id="cities" aria-labelledby="citiesTitle">
      <Head id="citiesTitle" title="One brew map, just for you" line="Tap a city to see every cafe on the map." />
      <Sky />
      <div className="city-tiles" id="cityCards">
        {drawn.map(c => <CityTile key={c} city={c} />)}
        {ready && <button type="button" className="tile city-more" id="cityMore" onClick={focusFinder}
          dangerouslySetInnerHTML={{ __html: `<b>Somewhere else?</b><span>${CITY_LIST.length - drawn.length} more cities, from Agra to Imphal. Search for yours.</span>${TABLES.coffee}` }} />}
      </div>
    </section>
  );
}

/* ---------- 7. The last call ---------- */
const Last = memo(() => (
  <section className="final reveal" aria-labelledby="finalTitle">
    <div className="final-cta">
      <div>
        <h2 id="finalTitle">Your next favourite cafe is waiting.</h2>
        <p>Browse every cafe on the map, filter by vibe and save the ones you love.</p>
        <div className="row">
          <button type="button" className="btn btn-cream" id="finalCta">Take me to Explore</button>
          <button type="button" className="btn btn-outline" id="finalPick">Surprise me</button>
        </div>
      </div>
      <div className="cups" id="cups" data-hairline="cups" />
    </div>
    <div className="doors">
      <a href="#/suggest"><b>Know a cafe we’ve missed?</b><span>Suggest it, and everyone gets to find it.</span></a>
      <a href="#/feedback"><b>Something to tell us?</b><span>An idea, a bug, a city to add next.</span></a>
      <a href="#/owners"><b>Own a cafe?</b><span>See what Crema would send your way.</span></a>
    </div>
  </section>
));

// Tiles fold up off the page, like the book in the banner, the first time they come into view
const FOLDS = ".tickets, .deal, .mood-grid, .city-tiles";
function useFolds(ready) {
  useEffect(() => {
    if (!ready || calm() || !("IntersectionObserver" in window)) return;
    const eye = new IntersectionObserver(all => all.forEach(e => { if (e.isIntersecting) { eye.unobserve(e.target); e.target.classList.add("up"); setTimeout(() => e.target.classList.remove("fold", "up"), 1700); } }), { rootMargin: "0px 0px -12% 0px" });
    document.querySelectorAll(FOLDS).forEach(el => {
      [...el.children].forEach((c, i) => c.style.setProperty("--n", i % 8));
      el.classList.add("fold");
      eye.observe(el);
    });
    return () => eye.disconnect();
  }, [ready]);
}

// While you're on another page there's nothing here to redraw
export const Home = memo(({ ready }) => {
  useFolds(ready);
  return (
    <>
      {ready && <Offers />}
      <Banner ready={ready} city={ready ? lastCity() : ""} cafes={ready && CAFES.length} cities={ready && CITY_LIST.length} />
      <section className="find reveal" id="search" aria-labelledby="findTitle">
        <Purpose ready={ready} />
        {ready ? <Find /> : <div className="find-card" />}
      </section>
      {ready && <Moods />}
      <Pass />
      <Cities ready={ready} />
      <Last />
    </>
  );
}, (was, now) => was.ready && !now.on);
