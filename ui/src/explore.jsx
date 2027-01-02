import { memo, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@astryxdesign/core/Button";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { Html, Ico, Li, Save } from "./bits.jsx";
import { Paper } from "./pop.jsx";

const TICK = '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const GRID = '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/></svg>';
const ROWS = '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="5" height="5" rx="1.200"/><path d="M12.500 7.500H20"/><rect x="4" y="14" width="5" height="5" rx="1.200"/><path d="M12.500 16.500H20"/></svg>';
const SPARK = '<svg viewBox="0 0 24 24"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.500 2.500M15.500 15.500 18 18M18 6l-2.500 2.500M8.500 15.500 6 18"/></svg>';
const MAP = '<svg viewBox="0 0 24 24"><path d="M9 4 3.500 6v14L9 18l6 2 5.500-2V4L15 6 9 4Z"/><path d="M9 4v14M15 6v14"/></svg>';
const LOOK = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/></svg>';
const SORTS = [["best", "Best rated", "star"], ["loved", "Most loved", "heart"], ["price", "Lowest price first", "coin"], ["name", "A to Z", "az"], ["near", "Nearest to me", "pin"]];
const Row = ({ icon, name, side }) => <span className="opt">{icon}<span>{name}</span>{side && <small>{side}</small>}</span>;

/* ---------- The city, with a search inside the list ---------- */
function CityPick() {
  if (!state.city) return null;
  const names = CITY_LIST.map(c => c.city).sort((a, b) => a.localeCompare(b));
  return (
    <>
      <span aria-hidden="true">City</span>
      <Selector
        label="Change city" isLabelHidden size="lg" width={220} startIcon={<Li name="pin" />}
        hasSearch searchPlaceholder="Search cities" emptySearchText="No city by that name yet"
        options={names.map(n => ({ value: n, label: n }))} value={state.city}
        renderOption={o => <Row name={o.label} side={cafesIn(o.value).length || ""} />}
        onChange={city => goExplore(city, state.kind)}
      />
    </>
  );
}

/* ---------- Moods, search and filters ---------- */
function Toolbar({ here }) {
  const [text, setText] = useState(state.q || "");
  const wait = useRef();
  useEffect(() => { if (!state.q && !wait.current) setText(""); }, [state.q]);
  const type = v => {
    setText(v);
    clearTimeout(wait.current);
    wait.current = setTimeout(() => { wait.current = 0; state.q = v.trim(); renderResults(); }, v ? 120 : 0);
  };
  const small = useSlim();
  const set = (k, v) => { state[k] = v; renderResults(); };
  const has = k => k === "all" || !here.length || here.some(c => c.kinds.includes(k));
  const moods = moodList();
  const mood = m => { const x = MOODS.find(y => y.kind === m); return x ? <Ico html={x.emoji} /> : <Li name={m === "cozy" ? "heart" : "cup"} />; };
  const filtering = state.best || state.open || state.q || state.kind !== "all";
  return (
    <>
      <div className="tb-top">
        <div className="kind-row">
          <TabList className="kind-tabs" aria-label="Popular picks" overflow="scroll" value={TOP_KINDS.includes(state.kind) ? state.kind : ""} onChange={k => goExplore(state.city, k)}>
            {TOP_KINDS.map(k => (
              <Tab key={k} value={k} label={TAB_NAME[k] || KINDS[k]} icon={<Li name={KIND_ICON[k]} />}
                className={(k === state.kind ? "active" : "") + (has(k) ? "" : " none")} title={has(k) ? undefined : `No ${KINDS[k].toLowerCase()} cafes in ${state.city} yet`} />
            ))}
          </TabList>
          <Selector controlClassName="pick-mood" label="Your mood" isLabelHidden variant="ghost" size="lg" placeholder="Your mood?" hasClear
            options={moods.map(m => ({ value: m.kind, label: m.title }))} value={moods.some(m => m.kind === state.kind) ? state.kind : null}
            renderOption={o => <Row icon={mood(o.value)} name={o.label} />}
            onChange={k => goExplore(state.city, k || "all")} />
        </div>
        <TextInput containerClassName="find-in" controlClassName="find-box" label="Search cafes" isLabelHidden type="search" size="lg" startIcon={<Ico html={LOOK} />} hasClear
          placeholder="Search name, area or dish" value={text} onChange={type} />
      </div>
      <div className="toolbar-right">
        <ToggleButton size="lg" className="filter" label="Best only (4.5★+)" isPressed={!!state.best} icon={<Ico html={ICON.star} />} pressedIcon={<Ico html={TICK} />} onPressedChange={v => set("best", v)}>Best only (4.5★+)</ToggleButton>
        <ToggleButton size="lg" className="filter" label="Open now" isPressed={!!state.open} icon={<Ico html={ICON.clock} />} pressedIcon={<Ico html={TICK} />} onPressedChange={v => set("open", v)}>Open now</ToggleButton>
        <Selector controlClassName="pick-sort" label="Sort cafes by" isLabelHidden size="lg" startIcon={<Li name="sort" />}
          options={SORTS.map(([value, label]) => ({ value, label }))} value={state.sort || "best"}
          renderOption={o => <Row icon={<Li name={SORTS.find(s => s[0] === o.value)[2]} />} name={o.label} />}
          onChange={v => setSort(v, () => {})} />
        {filtering && <Button size="lg" variant="ghost" className="clear" label="Clear filters" onClick={() => { clearTimeout(wait.current); wait.current = 0; setText(""); clearFilters(); }} />}
        <span className="tb-gap" />
        <SegmentedControl className="as" size="lg" label="Show cafes as" value={viewAs(true)} onChange={show}>
          <SegmentedControlItem value="cards" label="Cards" icon={<Ico html={GRID} />} />
          <SegmentedControlItem value="list" label="List" icon={<Ico html={ROWS} />} />
          {small && <SegmentedControlItem value="map" label="Map" icon={<Ico html={MAP} />} />}
        </SegmentedControl>
        <Button size="lg" variant="secondary" className="go" label="Surprise me" icon={<Ico html={SPARK} />} onClick={surpriseCafe} />
      </div>
    </>
  );
}
// On a smaller screen the map has the page to itself when you ask for it; on a wide one it is always beside the cafes
const slim = matchMedia("(max-width: 1100px)");
const useSlim = () => useSyncExternalStore(f => (slim.addEventListener("change", f), () => slim.removeEventListener("change", f)), () => slim.matches);
let onMap = false;
const viewAs = withMap => (withMap && onMap && slim.matches ? "map" : store.get("cafeView", "cards") === "list" ? "list" : "cards");
function show(v) {
  onMap = v === "map";
  if (!onMap) store.set("cafeView", v);
  renderResults();
  if (onMap) dispatchEvent(new Event("resize")); // the map measures itself again
}

/* ---------- One cafe ---------- */
const Photo = memo(({ id }) => <Html className="ph" html={photoHtml(cafeById(id), 520, 325, true)} />);
function Card({ cafe: c }) {
  const ref = useRef();
  const com = community(c.id), dish = com.top || c.dishes[0];
  const away = state.userLoc && state.sort === "near" ? `, ${km(state.userLoc, c).toFixed(1)} km away` : "";
  useLayoutEffect(() => { ref.current.classList.toggle("hl", c.id === state.activeId); }, [c.id]);
  return (
    <ClickableCard ref={ref} className="tile cafe-card reveal" data-id={c.id} padding={0} elevation="none"
      label={`${c.name}, ${c.area}${ratingOf(c) ? `, rated ${ratingLabel(c)} of 5` : ""}`}
      onClick={() => { openCafe(c.id); focusMarker(c.id); }}>
      <div className="photo" style={{ background: grad(c.name) }}>
        {initials(c.name)}
        <Photo id={c.id} />
        {isTopPick(c) && <span className="badge">Top pick</span>}
        <Save cafe={c} kind="wish" small />
        <Save cafe={c} kind="heart" small />
      </div>
      <div className="cafe-info">
        {!!ratingOf(c) && <span className="cc-stamp" aria-hidden="true"><Html as="i" html={COFFEE_RING} />{ratingLabel(c)}<small>of 5</small></span>}
        <div className="cafe-name">{c.name}</div>
        <div className="cafe-area">{c.area + away}</div>
        <div className="cafe-meta">
          {!ratingOf(c) && <span className="stars-pill new-find">New find</span>}
          <span className="g-pill" data-grating={c.id} hidden title="Google rating" />
          <Html as="span" html={priceText(c.price)} /><span className="pp">{PRICE_PP[c.price]}</span>
          {!!com.count && <span>{com.count} {com.count === 1 ? "person" : "people"} rated</span>}
          <Html as="span" className="od" html={openBadge(c)} />
        </div>
        {dish
          ? <span className="dish-tag"><small>{com.top ? "People love" : "Try"}</small> <b>{dish}</b></span>
          : <span className="dish-tag via-google">{c.ratingCount ? c.ratingCount.toLocaleString("en-IN") + " Google reviews" : "Found on Google Maps"}</span>}
      </div>
    </ClickableCard>
  );
}

/* ---------- Nothing to show, or still looking ---------- */
function Nothing({ title, text, children }) {
  const ref = useRef();
  useEffect(() => emptyTray.wake(ref.current), []);
  return <EmptyState ref={ref} className="empty" title={title} description={text} icon={<Html html={emptyTray.html()} />} actions={children} />;
}
const Waiting = () => [0, 1, 2, 3].map(i => (
  <div key={i} className="tile cafe-card waiting" aria-hidden="true">
    <Skeleton height={200} index={i} radius={3} />
    <div className="cafe-info"><Skeleton width="70%" height={22} index={i} /><Skeleton width="45%" height={14} index={i} /><Skeleton height={56} index={i} /></div>
  </div>
));
function Results({ list, here }) {
  useLayoutEffect(() => { document.querySelector("#results").classList.toggle("as-list", viewAs() === "list" && !!list.length); });
  if (list.length) return list.map(c => <Card key={c.id} cafe={c} />);
  if (!state.city) return null;
  const all = <Button size="lg" variant="secondary" label={state.best || state.open || state.q ? "Clear filters" : "See all " + plural(here.length, "cafe")} onClick={clearFilters} />;
  if (!here.length)
    return live.busyCity() === state.city ? <Waiting /> : (
      <Nothing title={"We're gathering the best cafes in " + state.city} text="They'll appear here soon, all rated 4★ and above. Meanwhile, see what's nearby on the map.">
        <Button size="lg" variant="secondary" label="Open cafes in Google Maps" target="_blank" rel="noopener" href={mapsSearchLink("cafes in " + state.city + ", " + stateOf(state.city))} />
      </Nothing>
    );
  if (state.kind !== "all" && !state.best && !state.open && !state.q)
    return <Nothing title={`No ${moodName(state.kind).toLowerCase()} cafes in ${state.city} yet`} text="We haven't found one we'd recommend here. Try another kind of cafe, or see them all.">{all}</Nothing>;
  // Not in this city, but perhaps in another one
  const away = state.q ? finder.search(state.q).filter(r => r.type === "cafe" && r.cafe.city !== state.city).slice(0, 3) : [];
  if (away.length)
    return (
      <Nothing title={`Nothing called “${state.q}” in ${state.city}`} text="We did find it somewhere else.">
        {away.map(({ cafe: c }) => <Button key={c.id} size="lg" variant="secondary" label={`${c.name}, ${c.city}`} onClick={() => { clearFilters(); goExplore(c.city, "all", c.id); }} />)}
        {all}
      </Nothing>
    );
  return <Nothing title="No cafes match" text={state.q ? `Nothing here matches “${state.q}” with these filters.` : `Nothing in ${state.city} fits all of these filters at once.`}>{all}</Nothing>;
}

/* ---------- The whole page ---------- */
// js/map.js and js/mappins.js draw in here
const MapSide = memo(() => (
        <div className="map-wrap">
          <div className="finds-bar">
            <span className="finds-title">
              <span className="finds-cup">
                <svg className="li" viewBox="0 0 24 24">
                  <path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9Z" />
                  <path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16" />
                </svg>
              </span>
              <span>
                <b>Crema finds</b>
                <small id="findsWhere">Cafes</small>
              </span>
            </span>
            <a className="finds-open" id="findsOpen" href="https://www.google.com/maps" target="_blank" rel="noopener">Open in Google Maps</a>
            <button type="button" className="gear" id="mapSettingsBtn" title="Map settings" aria-label="Map settings">
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" />
              </svg>
            </button>
          </div>
          <div className="map-stack" id="map">
            <iframe id="gEmbed" title="Google map of cafes" referrerPolicy="no-referrer-when-downgrade" allowFullScreen hidden />
            <div id="mapGoogle" hidden />
            <div id="mapLeaflet" hidden />
            <div className="map-tools" id="mapTools" role="group" aria-label="Map buttons">
              <button type="button" data-map="full" title="Make the map bigger" aria-label="Make the map bigger" aria-pressed="false">
                <svg className="li" viewBox="0 0 24 24" aria-hidden="true">
                  <path className="go-big" d="M14 5h5v5M19 5l-6 6M10 19H5v-5M5 19l6-6" />
                  <path className="go-small" d="M18 11h-5V6M13 11l6-6M6 13h5v5M11 13l-6 6" />
                </svg>
              </button>
              <button type="button" data-map="near" title="Cafes near me" aria-label="Cafes near me">
                <svg className="li" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="6" />
                  <circle cx="12" cy="12" r="1.5" />
                  <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
                </svg>
              </button>
              <button type="button" className="mt-zoom" data-map="in" title="Zoom in" aria-label="Zoom in">
                <svg className="li" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 6v12M6 12h12" />
                </svg>
              </button>
              <button type="button" className="mt-zoom" data-map="out" title="Zoom out" aria-label="Zoom out">
                <svg className="li" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 12h12" />
                </svg>
              </button>
            </div>
          </div>
          <div className="map-plate" id="mapPlate" aria-live="polite" hidden />
          <div className="finds-strip" id="findsStrip" aria-label="Cafes on the map" />
        </div>
));
export const Explore = memo(({ ready, list, here }) => (
    <>
      <div className="explore-head">
        {ready && state.city && <Paper kind="map" city={state.city} />}
        <div>
          <h1 id="exploreTitle">Cafes</h1>
          <p className="muted" id="exploreSub" aria-live="polite" />
          <p className="mood-note" id="moodNote" hidden />
        </div>
        <div className="city-pick ui">{ready && <CityPick />}</div>
      </div>
      <div className="toolbar ui">{ready && <Toolbar here={here} />}</div>
      {/* Offers from cafes (demo), filled in by js/offers.js */}
      <section className="of-strip" id="offerStrip" aria-labelledby="offerTitle" />
      <div className="explore-body" data-show={ready && viewAs(true) === "map" ? "map" : "cafes"}>
        <div className="results ui" id="results">{ready && <Results list={list} here={here} />}</div>
        <MapSide />
      </div>
    </>
), (was, now) => was.ready && !now.on);
