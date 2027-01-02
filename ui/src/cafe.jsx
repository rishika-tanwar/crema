import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Button } from "@astryxdesign/core/Button";
import { Drawer } from "@astryxdesign/core/Drawer";
import { IconButton } from "@astryxdesign/core/IconButton";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { Token } from "@astryxdesign/core/Token";
import { Html, Ico, Save, usePhone } from "./bits.jsx";

const LINK = '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/></svg>';
const LIST = '<svg viewBox="0 0 24 24"><path d="M4 7h10M4 12h10M4 17h6M17 14v6M14 17h6"/></svg>';
const Hero = memo(({ id }) => <Html className="ph" html={photoHtml(cafeById(id), 1000, 480)} />);

// Escape belongs to a box opened over the cafe (plan a visit, share card...) before the cafe itself
function closeBoxOnTop() {
  const cafe = document.querySelector("#drawer");
  const box = [...document.querySelectorAll("dialog[open]")].filter(d => d !== cafe && !d.contains(cafe)).pop();
  if (box) box.close();
  return !!box;
}

// A panel from the side on a laptop, a sheet you can pull down on a phone
export function CafePage({ page, open, n }) {
  const phone = usePhone();
  const Shell = phone ? BottomSheet : Drawer;
  const size = phone ? { height: "tall" } : { width: 520 };
  if (!page) return null;
  return (
    <Shell id="drawer" className={"cafe-page" + (open ? " open" : "")} label={page.cafe ? page.cafe.name : page.title} isOpen={open} padding={0}
      onOpenChange={o => { if (!o && !closeBoxOnTop()) closeDrawer(); }} {...size}>
      <div id="drawerContent">
        {page.cafe ? <Cafe key={page.cafe.id} cafe={page.cafe} n={n} /> : <Plain key={n} html={page.html} />}
      </div>
    </Shell>
  );
}

const toTop = el => { for (; el && el.id !== "drawer"; el = el.parentElement) el.scrollTop = 0; };
function Plain({ html }) {
  const ref = useRef();
  useLayoutEffect(() => toTop(ref.current), []);
  return <div ref={ref}><Html html={html} /></div>;
}

function Cafe({ cafe: c, n }) {
  const ref = useRef();
  const [[tab, way], setTabs] = useState(["about", 0]);
  const setTab = t => setTabs(([was]) => [t, Math.sign(Object.keys(NAMES).indexOf(t) - Object.keys(NAMES).indexOf(was))]);
  const parts = useMemo(() => cafeParts(c), [n]);
  const fixed = useMemo(() => ({ cup: cupCheck.html(c.id), menu: dishMenu.html(c), near: nearbyHtml(c) }), [c.id]);
  useLayoutEffect(() => {
    ref.current.querySelectorAll("[data-near]").forEach(b => { b.onclick = () => openCafe(b.dataset.near); });
    realPhotos.hydrate(ref.current);
  }, [fixed]);
  // Each cafe opens at its photo, wherever the last one was left
  useLayoutEffect(() => toTop(ref.current), []);
  useLayoutEffect(() => bindDishForm(c, parts.mine ? parts.mine.rating : 0), [parts.form]);
  // A tab picked from far down starts at its own top
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const bar = ref.current.querySelector(".cafe-tabs");
    if (bar.getBoundingClientRect().top <= ref.current.querySelector(".tab-mark").getBoundingClientRect().top - 2) return;
    ref.current.querySelector(".tab-mark").scrollIntoView({ block: "start" });
  }, [tab]);
  const pane = (id, kids) => <div role="tabpanel" id={"pane-" + id} aria-label={NAMES[id]} className="drawer-body pane" style={{ "--way": way }} hidden={tab !== id}>{kids}</div>;
  return (
    <div ref={ref}>
      <div className="d-hero" style={{ background: grad(c.name) }}>
        {initials(c.name)}
        <Hero id={c.id} />
        <div className="d-actions">
          <Save cafe={c} kind="wish" />
          <Save cafe={c} kind="heart" />
          {typeof social !== "undefined" && <IconButton className="save-lg" size="lg" label="Save to a list" tooltip="Save to a list" icon={<Ico html={LIST} />} onClick={() => social.saveTo(c.id)} />}
          <IconButton className="save-lg" size="lg" label="Close" icon={<Ico html={ICON.close} />} onClick={() => closeDrawer()} />
        </div>
      </div>
      <div className="drawer-body top">
        <div>
          <h2>{c.name}</h2>
          <p className="d-place">{c.area}, {c.city}</p>
        </div>
        <div className="d-go">
          <Button size="lg" variant="primary" label="Directions" icon={<Ico html={ICON.route} />} href={directionsLink(c)} target="_blank" rel="noopener" />
          <Button size="lg" variant="secondary" label="Plan a visit" icon={<Ico html={ICON.clock} />} onClick={() => visit.plan(c.id)} />
        </div>
      </div>
      <div className="tab-mark" />
      <TabList className="cafe-tabs" layout="fill" size="lg" hasDivider aria-label={c.name} value={tab} onChange={setTab}>
        {Object.entries(NAMES).map(([id, name]) => <Tab key={id} value={id} label={name} panelId={"pane-" + id} />)}
      </TabList>
      {pane("about", <>
        <div>
          <p className="d-about">{c.about}</p>
          <div className="tags">{c.kinds.map(k => <Token key={k} size="lg" label={KINDS[k]} />)}</div>
        </div>
        <Html html={parts.score} />
        <Html html={parts.info} />
        <div className="d-links">
          <Button size="lg" variant="ghost" label="Open in Google Maps" icon={<Ico html={ICON.pin} />} href={mapsPage(c)} target="_blank" rel="noopener" />
          <Button size="lg" variant="ghost" label="Share card" icon={<Ico html={ICON.share} />} onClick={() => makeShareCard(c.id)} />
          <Button size="lg" variant="ghost" label="Copy link" icon={<Ico html={LINK} />} onClick={() => copyCafeLink(c)} />
        </div>
        <Html html={fixed.cup} />
        <Html html={fixed.near} />
      </>)}
      {pane("menu", <><Html html={fixed.menu} /><Html html={parts.dishes} /></>)}
      {pane("reviews", <><Html html={parts.posts} /><Html html={parts.form} /></>)}
    </div>
  );
}
const NAMES = { about: "About", menu: "Menu", reviews: "Reviews" };
