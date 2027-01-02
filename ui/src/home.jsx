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
const Banner = memo(({ ready, city }) => (
  <div className="hero">
    <div className="hero-photo" aria-hidden="true"><Streets /></div>
    <div className="hero-text">
      <p className="hero-note"><Html as="span" style={{ display: "contents" }} html={NOTE} aria-hidden="true" />Hand-picked cafes, just for you</p>
      <h1>Find the cafes<br />worth <em>the&nbsp;trip.</em></h1>
      <p className="lead">New in town or tired of the usual? We round up the best‑loved cafes in every city, so the right one is just a click away.</p>
      <div className="row"><a href="#cities" className="btn btn-cream" onClick={goTo("cities")}>Choose your city</a><a href="#/explore" className="btn btn-outline">See the map</a></div>
      <p className="hero-count">{ready ? `${CAFES.length} cafes in ${CITY_LIST.length} cities. Only 4★+ cafes.` : "\u00a0"}</p>
    </div>
    {ready && <Safe><PopUp city={city} /></Safe>}
  </div>
));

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
// What Crema is for: one line, and a dot for every city it knows, each where it really is
const PINNED = { Delhi: 1, Jaipur: -1, Mumbai: -1, Goa: -1, Bengaluru: 1, Kolkata: -1 }; // named on the map; which side the name goes
const mapX = lng => 24 + (lng - 69) * 13.2, mapY = lat => 26 + (34.6 - lat) * 13.6;
const place = c => [mapX(c.center[1]), mapY(c.center[0])];
const Name = ({ c, count }) => {
  const [x, y] = place(c), side = PINNED[c.city], left = side ? side < 0 : x > 250, at = { x: left ? -15 : 15, textAnchor: left ? "end" : "start" };
  return <text className={count ? "spot-name big" : "spot-name"} transform={`translate(${x} ${y})`} {...at} y={side ? -14 : 5}>{c.city}{count && <tspan x={at.x} dy="16">{plural(cafesIn(c.city).length, "cafe")}</tspan>}</text>;
};
const Spot = ({ c, i, on, show }) => {
  const [x, y] = place(c), go = () => goExplore(c.city, "all"), pin = !!PINNED[c.city];
  const key = pin && { role: "button", tabIndex: 0, "aria-label": `${c.city}, ${plural(cafesIn(c.city).length, "cafe")}`, onKeyDown: e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } } };
  return (
    <g className={"spot" + (pin ? " pinned" : "") + (on ? " on" : "")} style={{ "--i": i }} transform={`translate(${x} ${y})`} onClick={go} onPointerEnter={() => show(c.city)} onFocus={() => show(c.city)} {...key}>
      <circle className="spot-hit" r="11" cy={pin ? -10 : 0} />
      {pin ? <><circle className="spot-ring" r="5" /><g className="spot-pin"><path d="M0 0C-2.2-6.5-9.4-10.8-9.4-19.4a9.4 9.4 0 0 1 18.8 0C9.4-10.8 2.2-6.5 0 0Z" /><circle cy="-19.4" r="3.6" /></g></> : <circle className="spot-dot" r="4.4" />}
    </g>
  );
};
function Purpose({ ready }) {
  const ref = useRef(), [seen, setSeen] = useState(false), [on, setOn] = useState(""), [mine, setMine] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const eye = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: .4 });
    eye.observe(ref.current);
    return () => eye.disconnect();
  }, [ready]);
  // The pins take turns, until you point at one
  useEffect(() => {
    if (!seen || mine || calm()) return;
    const names = Object.keys(PINNED), t = setTimeout(() => setOn(names[(names.indexOf(on) + 1) % names.length]), on ? 2400 : 2600);
    return () => clearTimeout(t);
  }, [seen, mine, on]);
  const show = city => { setMine(true); setOn(city); };
  const [been, setBeen] = useState(false);
  useEffect(() => { if (seen) setBeen(true); }, [seen]);
  // Pins go over the dots, and names over both
  const spots = ready ? CITY_LIST.filter(c => c.center).sort((a, b) => !!PINNED[a.city] - !!PINNED[b.city]) : [], now = spots.find(c => c.city === on);
  return (
    <div className={"purpose" + (been ? " in" : "")} ref={ref}>
      <h2>Whichever city you’re in, <span>Crema finds you a good cafe.</span></h2>
      <p className="purpose-fact"><b>{ready ? CITY_LIST.length : "\u00a0"}</b>cities</p>
      <svg className="purpose-map" viewBox="0 8 390 385" role="group" aria-label="Map of the cities on Crema" onPointerLeave={() => setMine(false)}>
        {spots.map((c, i) => <Spot key={c.city} c={c} i={i} on={c === now} show={show} />)}
        <g className="spot-names" aria-hidden="true">{spots.filter(c => PINNED[c.city] && c !== now).map(c => <Name key={c.city} c={c} />)}{now && <Name key="now" c={now} count />}</g>
      </svg>
      <p className="purpose-fact"><b>{ready ? CAFES.length : "\u00a0"}</b>good cafes</p>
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
      <Banner ready={ready} city={ready ? lastCity() : ""} />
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
