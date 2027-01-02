// One small pop-up at a time. It points to the next nice thing: a reel to play, Sip & Swipe, the journal.
// Each shows once a visit, after you have scrolled a little so it never covers the first buttons,
// and never over a cafe page, a reel or another pop-up.
import { useEffect, useState } from "react";
import { Html } from "./bits.jsx";

const seen = { has: k => { try { return !!sessionStorage.getItem("nudge-" + k); } catch { return true; } }, add: k => { try { sessionStorage.setItem("nudge-" + k, 1); } catch { /* private window */ } } };
const TIPS = {
  home: { wait: 3000 }, // a reel, a different one each visit
  explore: { wait: 8000, title: "Too many good ones?", text: "Sip & Swipe deals you ten. Keep the ones you like.", go: "Deal me in", to: "#/swipe", pic: "pick-two" },
  swipe: { wait: 9000, title: "Found a favourite?", text: "Your journal keeps the photos, the notes and the stamps.", go: "Open my journal", to: "#/favourites", pic: "window-green" },
  favourites: { wait: 9000, title: "A cup on the way to work?", text: "Brew Pass: a month of coffee for less. It’s a demo for now.", go: "Try the demo", to: "#/pass", pic: "pick-pour" }
};
const busy = () => !!document.querySelector("dialog[open], .sound-bubble.show, .install-card:not([hidden]), .splash:not([hidden]), .gate:not([hidden]), [popover]:popover-open") || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "");

export function Nudge({ page }) {
  const [tip, setTip] = useState(null), [away, setAway] = useState(false);
  useEffect(() => {
    setTip(null);
    setAway(false);
    const t = TIPS[page];
    if (!t || seen.has(page)) return;
    const from = Date.now();
    const look = setInterval(() => {
      if (document.hidden || busy() || scrollY < 320 || Date.now() - from < t.wait) return;
      clearInterval(look);
      seen.add(page);
      if (page !== "home") return setTip(t);
      const n = (+store.get("reelTurn", 0) || 0) % reels.list.length, r = reels.list[n];
      store.set("reelTurn", n + 1);
      setTip({ title: r.title, text: r.line + ".", go: "Play it", reel: r });
    }, 700);
    return () => clearInterval(look);
  }, [page]);
  // Back at the top of the page it steps aside
  const [top, setTop] = useState(false);
  useEffect(() => {
    if (!tip) return;
    const f = () => setTop(scrollY < 200);
    f();
    addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, [tip]);
  if (!tip) return null;
  const close = () => { setAway(true); setTimeout(() => setTip(null), 260); };
  return (
    <aside className={"nudge moving" + (away || top ? " away" : "")} role="status" aria-label={tip.title}>
      {tip.reel
        ? <Html as="span" className={"rc rc-" + tip.reel.id} aria-hidden="true" html={tip.reel.cover.replaceAll("rlWipe", "ndWipe").replaceAll("rlGlass", "ndGlass")} />
        : <img className="nd-pic" src={`reels/${tip.pic}.jpg`} alt="" />}
      <div>
        <b>{tip.title}</b>
        <p>{tip.text}</p>
        <button type="button" className="btn btn-primary" onClick={() => { close(); tip.reel ? reels.open(tip.reel.id) : (location.hash = tip.to); }}>{tip.go}</button>
      </div>
      <button type="button" className="nd-x" aria-label="Close" onClick={close}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" /></svg></button>
    </aside>
  );
}
