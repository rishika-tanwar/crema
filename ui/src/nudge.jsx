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
  pass: { wait: 9000, title: "Would you use it?", text: "Brew Pass is still an idea. Tell us what would make you say yes.", go: "Share feedback", to: "#/feedback", pic: "window-green" }
};
const busy = () => !!document.querySelector("dialog[open], .near-ask, .hc-nudge, .sound-bubble.show, .install-card:not([hidden]), .splash:not([hidden]), .gate:not([hidden]), [popover]:popover-open") || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "");

// On Home it waits until the brew map, so it never covers the search or Brew Pass
const early = page => page === "home" ? ((document.querySelector("#skyScene") || document.body).getBoundingClientRect().top > innerHeight * .3 || scrollY < 900) : scrollY < 320;

export function Nudge({ page }) {
  const [tip, setTip] = useState(null), [away, setAway] = useState(false);
  useEffect(() => {
    setTip(null);
    setAway(false);
    const t = TIPS[page];
    if (!t || seen.has(page)) return;
    const from = Date.now();
    const look = setInterval(() => {
      if (document.hidden || busy() || early(page) || Date.now() - from < t.wait) return;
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
  // Nobody asked for it, so it leaves on its own, unless you are looking at it
  useEffect(() => {
    if (!tip) return;
    const t = setInterval(() => { if (!document.querySelector(".nudge:is(:hover, :focus-within)")) { clearInterval(t); setAway(true); setTimeout(() => setTip(null), 260); } }, 12000);
    return () => clearInterval(t);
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
