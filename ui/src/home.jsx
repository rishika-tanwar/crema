import { Component, memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { Typeahead } from "@astryxdesign/core/Typeahead";
import { Ico, Html, Li } from "./bits.jsx";
import { Drink, ROOMS, roomOf } from "./stage.jsx";
import { Row, source } from "./search.jsx";

// How each mood sounds in the sentence; the list keeps its usual names
const SAY = { all: "anything good", romantic: "a cozy date", cozy: "a cozy date", work: "work and Wi-Fi", rooftop: "a sunset rooftop", dessert: "something sweet", heritage: "old-world charm", coffee: "serious coffee", aesthetic: "pretty interiors", budget: "an easy bill" };
const moodIcon = k => { const m = MOODS.find(x => x.kind === k); return m ? <Ico html={m.emoji} /> : <Li name={k === "cozy" ? "heart" : "cup"} />; };
const cityNames = () => CITY_LIST.map(c => c.city).sort((a, b) => a.localeCompare(b));
const fits = (city, mood) => cafesIn(city).filter(c => mood === "all" || c.kinds.includes(mood)).sort((a, b) => rankOf(b) - rankOf(a));
const Arrow = () => <Ico html='<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' />;

/* ---------- Every section starts the same way: what it is, one line about it, one thing to press ---------- */
const Head = ({ id, title, line, children }) => (
  <div className="section-head sh">
    <div><h2 id={id} key={title}>{title}</h2>{line && <p>{line}</p>}</div>
    {children && <div className="sh-act">{children}</div>}
  </div>
);

// A picture that won't draw should never take the page with it
class Safe extends Component {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? null : this.props.children; }
}

/* ---------- 1. The banner: one line, and the drinks taking turns until you pick a mood ---------- */
const TURNS = Object.keys(ROOMS);
function Opening({ ready, mood }) {
  const [turn, setTurn] = useState(0), kind = mood === "all" ? TURNS[turn % TURNS.length] : mood;
  useEffect(() => {
    if (mood !== "all" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (!document.hidden && scrollY < 420) setTurn(n => n + 1); }, 5200);
    return () => clearInterval(t);
  }, [mood]);
  return (
    <div className="stage" style={{ "--tone": roomOf(kind).tone }}>
      <Safe><Drink mood={kind} /></Safe>
      <div className="st-copy">
        <h1>Find the cafes<br />worth <em>the trip.</em></h1>
        <p className="st-lead">Only 4★ and above.<br />{ready ? CITY_LIST.length + " cities. " : ""}One click.</p>
      </div>
    </div>
  );
}

/* ---------- 2. Where are you, and what do you feel like? ---------- */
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

// Or search by name
function Find({ mood, setMood }) {
  const from = useMemo(source, []), [q, setQ] = useState("");
  return (
    <section className="seek" id="search" aria-label="Find a cafe">
      <Sentence mood={mood} setMood={setMood} />
      <div className="seek-low">
      <div className="seek-box">
        <label htmlFor="finderInput" id="findTitle"><b>Already have something in mind?</b></label>
        <Typeahead id="finderInput" label="Search a cafe, a city or a dish" isLabelHidden size="lg" width="100%" controlClassName="seek-in" startIcon={<Ico html='<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.500 4.500"/></svg>' />}
          placeholder="Search a cafe, a city or a dish" searchSource={from} value={null} debounceMs={60} hasEntriesOnFocus maxMenuItems={8} onChangeQuery={setQ}
          emptySearchText={<span className="seek-none">Nothing called “{q}” yet. Try a shorter word, or <a href="#/favourites" onMouseDown={e => e.preventDefault()} onClick={() => finder.suggestThis(q)}>tell us about it</a>.</span>}
          renderItem={x => <Row x={x} />} onChange={x => x && x.auxiliaryData.run()} />
      </div>
      <div className="top-cities" role="group" aria-label="Top cities">
        {TOP_CITIES.map(c => <button type="button" key={c} onClick={() => goExplore(c, "all")}><Li name="map" /><span>{c}</span></button>)}
      </div>
      </div>
    </section>
  );
}

/* ---------- 2. The best five for that city and mood ---------- */
const Photo = memo(({ id, w = 760, h = 560 }) => <Html as="span" className="ph" html={photoHtml(cafeById(id), w, h, true)} />);

function Picks({ mood }) {
  const [wide, setWide] = useState(0);
  const strip = useRef();
  const city = lastCity(), five = fits(city, mood).slice(0, 5);
  const ids = five.map(c => c.id).join();
  useLayoutEffect(() => { setWide(0); realPhotos.hydrate(strip.current); strip.current.scrollLeft = 0; }, [ids]);
  return (
    <section className="picks reveal" aria-labelledby="picksTitle">
      <Head id="picksTitle" title={`Our top picks in ${city}`} line={five.length ? `For ${SAY[mood] || "your mood"}, we’d start with ${five[0].name}.` : "We’re still tasting our way through this one."}>
        <Button size="lg" variant="ghost" className="more" label={`See all of ${city}`} endContent={<Arrow />} onClick={() => goExplore(city, "all")} />
      </Head>
      <div className="ask-strip" ref={strip} data-n={five.length}>
        {five.map((c, i) => (
          <button type="button" key={c.id} className={"ask-cafe cafe-tile" + (i === wide ? " wide" : "")} style={{ background: grad(c.name), "--i": i }}
            onPointerEnter={e => e.pointerType === "mouse" && setWide(i)} onFocus={() => setWide(i)} onClick={() => openCafe(c.id)}
            aria-label={`${c.name}, ${c.area}${ratingOf(c) ? `, rated ${ratingLabel(c)}` : ""}`}>
            <Photo id={c.id} />
            <span className="ask-name"><b>{c.name}</b><small>{c.area}{ratingOf(c) ? ` · ★ ${ratingLabel(c)}` : ""}</small></span>
          </button>
        ))}
        {!five.length && <p className="ask-none">Nothing in {city} for that yet. Try another mood?</p>}
      </div>
    </section>
  );
}

/* ---------- 3. Browse by city ---------- */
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
  const [all, setAll] = useState(false);
  const drawn = ready ? CITY_LIST.map(c => c.city).filter(c => SKYLINES[c]) : [];
  return (
    <section className="cities sheet reveal" id="cities" aria-labelledby="citiesTitle">
      <Head id="citiesTitle" title="One brew map, just for you" line={ready ? `${plural(CAFES.length, "cafe")} in ${CITY_LIST.length} cities. Tap yours to see them on the map.` : " "}>
        {ready && <Button size="lg" variant="ghost" className="more" label={all ? "Hide the cities" : "Show all cities"} aria-expanded={all} onClick={() => setAll(!all)} />}
      </Head>
      <Sky />
      {all && <div className="city-tiles" id="cityCards">
        {drawn.map(c => <CityTile key={c} city={c} />)}
        <button type="button" className="tile city-more" id="cityMore" onClick={focusFinder}
            dangerouslySetInnerHTML={{ __html: `<b>Somewhere else?</b><span>${CITY_LIST.length - drawn.length} more cities, from Agra to Imphal. Search for yours.</span>${TABLES.coffee}` }} />
      </div>}
    </section>
  );
}

/* ---------- 3. How it works, in three sips ---------- */
const CUP = "M12 22h34v12a17 17 0 0 1-17 17 17 17 0 0 1-17-17Z";
const Cup = ({ n, y }) => (
  <svg className="cup-art" viewBox="0 0 64 64" aria-hidden="true">
    <defs><clipPath id={"cupClip" + n}><path d={CUP} /></clipPath></defs>
    <rect className="cup-coffee" clipPath={`url(#cupClip${n})`} x="10" y={y} width="40" height="40" />
    <path className="cup-line" d={CUP + "M46 26h3.5a6.5 6.5 0 0 1 0 13H45M6 57h46"} />
    {n === 3 && <path className="cup-steam" d="M22 16c-2-3 2-5 0-8M29 16c-2-3 2-5 0-8M36 16c-2-3 2-5 0-8" />}
  </svg>
);
const STEPS = [
  ["Name your mood.", "A quiet desk, a rooftop at sunset, something sweet.", 40],
  ["See what’s worth it.", "Ratings, prices, what to order and what’s open.", 31],
  ["Go sip.", "Directions in a tap. Your journal keeps the memory.", 22]
];
const How = memo(() => (
  <section className="how reveal" aria-labelledby="howTitle">
    <h2 id="howTitle">Your next cafe, in three sips</h2>
    <ol className="sips">{STEPS.map(([title, text, y], i) => <li key={title}><Cup n={i + 1} y={y} /><div><b>{title}</b><span>{text}</span></div></li>)}</ol>
  </section>
));

// While you're on another page there's nothing here to redraw
export const Home = memo(({ ready }) => {
  const [mood, setMood] = useState("all");
  return (
    <>
      <Opening ready={ready} mood={mood} />
      {ready ? <Find mood={mood} setMood={setMood} /> : <section className="seek" id="search" />}
      <How />
      {ready && <Picks mood={mood} />}
      <Cities ready={ready} />
    </>
  );
}, (was, now) => was.ready && !now.on);
