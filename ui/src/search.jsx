import { useMemo } from "react";
import { CommandPalette, CommandPaletteInput, CommandPaletteFooter } from "@astryxdesign/core/CommandPalette";
import { Kbd } from "@astryxdesign/core/Kbd";
import { Html, Li } from "./bits.jsx";

const go = h => () => { location.hash = h; };
const PLACES = [
  ["Sip & Swipe", "Ten cafes for your mood, one card at a time", "cup", go("#/swipe")],
  ["My journal", "Your favourites, notes and photos", "heart", go("#/favourites")],
  ["Brew Pass", "See how the pass would work", "coin", go("#/pass")],
  ["Surprise me", "Any good cafe in your city", "star", () => { if (currentPage() !== "explore") goExplore(lastCity(), "all"); setTimeout(surpriseCafe, 700); }]
];
const item = (r, q) => r.type === "city"
  ? { id: "city:" + r.city, label: r.city, auxiliaryData: { group: "Cities", icon: "pin", sub: r.state, side: plural(cafesIn(r.city).length, "cafe"), q, run: () => goExplore(r.city, "all") } }
  : { id: "cafe:" + r.cafe.id, label: r.cafe.name, auxiliaryData: { group: q ? "Cafes" : "You looked at these", icon: "cup", dish: r.dish, sub: `${r.cafe.area}, ${r.cafe.city}`, side: "★ " + ratingLabel(r.cafe), q, run: () => goExplore(r.cafe.city, "all", r.cafe.id) } };
const places = q => PLACES.filter(p => !q || finder.plain(p[0]).includes(finder.plain(q).trim()))
  .map(([label, sub, icon, run]) => ({ id: "go:" + label, label, auxiliaryData: { group: "Go to", icon, sub, side: "", q, run } }));
const recent = n => store.get("recent", []).map(cafeById).filter(Boolean).slice(0, n).map(cafe => item({ type: "cafe", cafe }, ""));

// One line in a list of answers, with your words underlined
export function Row({ x }) {
  const a = x.auxiliaryData;
  return (
    <span className="find-row">
      <Li name={a.icon} />
      <span><Html as="b" html={finder.marked(x.label, a.q)} />
        <small>{a.dish ? <><Html as="span" html={finder.marked(a.dish, a.q)} /> at {a.sub}</> : a.sub}</small></span>
      <em>{a.side}</em>
    </span>
  );
}
// For the box on the home page: cities, cafes and dishes; the ones you looked at last while it's empty
export const source = () => ({ search: q => finder.search(q).map(r => item(r, q)), bootstrap: () => recent(5) });

export function Search({ open, onOpenChange }) {
  const all = useMemo(() => new Map(), []);
  const keep = list => { list.forEach(x => all.set(x.id, x)); return list; };
  const from = useMemo(() => ({
    search: q => keep([...finder.search(q).map(r => item(r, q)), ...places(q)]),
    bootstrap: () => keep([...recent(3), ...places(""), ...TOP_CITIES.map(city => item({ type: "city", city, state: stateOf(city) }, ""))])
  }), [open]);
  return (
    <CommandPalette className="find" label="Search Crema" isOpen={open} onOpenChange={onOpenChange} searchSource={from} width={600} maxHeight={480}
      input={<CommandPaletteInput placeholder="Search a cafe, a city or a dish" />}
      emptySearchText="Nothing by that name yet. Try a shorter word."
      footer={<CommandPaletteFooter><span><Kbd keys="up" /><Kbd keys="down" /> to move</span><span><Kbd keys="enter" /> to open</span><span><Kbd keys="escape" /> to close</span></CommandPaletteFooter>}
      renderItem={x => <Row x={x} />}
      onValueChange={id => { const x = all.get(id); onOpenChange(false); if (x) x.auxiliaryData.run(); }}
    />
  );
}
