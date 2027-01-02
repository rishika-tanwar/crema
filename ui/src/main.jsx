// Crema in React, on Astryx components. This draws the page; the files in js/ hold the data and
// the drawings, and talk to it through window.cremaUI. Names that aren't imported here
// (state, CAFES, openCafe...) are theirs, and are only used once js/main.js has called ready().
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { App, START } from "./app.jsx";

const view = { ...START, onSearch: o => { view.search = o; draw(); } };
const root = createRoot(document.querySelector("#root"));
// Everything is on the page when this returns, so the code that called it can go on with it
const draw = () => { view.tick++; flushSync(() => root.render(<App v={{ ...view }} />)); };

// Cards that are still there after a filter or a new order glide to their new place
const calm = matchMedia("(prefers-reduced-motion: reduce)");
function glide(change) {
  const cards = () => [...document.querySelectorAll("#results .cafe-card[data-id]")];
  const was = new Map(calm.matches ? [] : cards().map(el => [el.dataset.id, el.getBoundingClientRect()]));
  change();
  if (!was.size) return;
  cards().forEach(el => {
    const a = was.get(el.dataset.id);
    if (!a) return;
    const b = el.getBoundingClientRect(), x = a.left - b.left, y = a.top - b.top;
    const near = r => r.bottom > -200 && r.top < innerHeight + 200;
    if ((!x && !y) || !(near(a) || near(b))) return;
    el.animate({ translate: [`${x}px ${y}px`, "0 0"] }, { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" });
  });
}

window.cremaUI = {
  ready() { view.ready = true; draw(); },
  go(page) { view.page = page; if (page === "feedback") view.said = true; if (page === "owners") view.owned = true; draw(); },
  explore(list, here) { glide(() => { Object.assign(view, { list, here }); draw(); }); },
  cafe(cafe) { view.cafePage = { cafe }; view.n++; draw(); },
  page(title, html) { view.cafePage = { title, html }; view.n++; draw(); },
  show() { view.open = true; draw(); },
  hide() { if (view.open) { view.open = false; draw(); } },
  search() { view.search = true; draw(); },
  redraw() { if (view.ready) draw(); }
};
draw();
