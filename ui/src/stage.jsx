// The opening of the home page: a room in the mood's colour, with its drink in the middle.
// The drink is a real 3D model photographed from seven sides (stage/<mood>-0..6.webp), so it
// turns with the pointer. The pieces around it float at different depths.
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePhone } from "./bits.jsx";

const SIDES = 7, MID = 3;
export const ROOMS = {
  all: { tone: "#5b3a2d", bits: ["bean"] },
  cozy: { tone: "#7d4240", bits: ["petal"] },
  work: { tone: "#465a4e", bits: ["bean", "biscuit"] },
  rooftop: { tone: "#5d4b6b", bits: ["ice", "mint", "bean"] },
  dessert: { tone: "#8d4a4c", bits: ["berry", "choc"] },
  heritage: { tone: "#77422f", bits: ["cinnamon", "anise", "pod"] },
  coffee: { tone: "#40291f", bits: ["bean"] },
  aesthetic: { tone: "#55683f", bits: ["leaf", "matcha"] },
  budget: { tone: "#786021", bits: ["biscuit", "pod"] }
};
export const roomOf = kind => ROOMS[kind] || ROOMS[kind === "romantic" ? "cozy" : "all"];
const nameOf = kind => (ROOMS[kind] ? kind : kind === "romantic" ? "cozy" : "all");

// Where the pieces float: left %, top %, size, how near (1 is beside the drink), turn
const SPOTS = [[6, 22, 52, .6, -14], [95, 52, 66, 1.1, -8], [14, 84, 44, .5, 24]];

const pics = new Map();
function pic(name) {
  if (!pics.has(name)) {
    const img = new Image();
    img.src = `stage/${name}.webp`;
    pics.set(name, { img, done: img.decode().then(() => true, () => false) });
  }
  return pics.get(name);
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Loose grains of light behind the drink, and of shadow under it
function grains(canvas, small) {
  const w = (canvas.width = small ? 520 : 760), h = (canvas.height = small ? 420 : 600), g = canvas.getContext("2d");
  const px = g.createImageData(w, h), d = px.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = (x / w - .5) * 2, b = (y / h - .5) * 2, i = (y * w + x) * 4;
    const light = Math.max(0, 1 - Math.hypot(a, b * .98)) ** 1.5 * .46;
    const shade = Math.max(0, 1 - Math.hypot(a / .66, (b - .76) / .17)) * .85;
    const dark = Math.random() < shade;
    if (!dark && Math.random() >= light) continue;
    d[i] = dark ? 24 : 255; d[i + 1] = dark ? 14 : 240; d[i + 2] = dark ? 9 : 218; d[i + 3] = dark ? 170 : 92;
  }
  g.putImageData(px, 0, 0);
}

const Set3D = memo(({ kind, out, reg }) => {
  const canvas = useRef(), box = useRef();
  useLayoutEffect(() => {
    const c = canvas.current.getContext("2d"), frames = [];
    let was = -1;
    const paint = f => {
      const a = Math.min(SIDES - 2, Math.floor(f)), t = f - a, k = Math.min(1, Math.max(0, (t - .3) / .4));
      if (Math.abs(f - was) < .012) return;
      const near = frames[a] && frames[a + 1];
      was = f;
      c.globalCompositeOperation = "copy";
      c.globalAlpha = 1;
      c.drawImage(near ? frames[k < 1 ? a : a + 1] : frames[MID], 0, 0);
      if (near && k > 0 && k < 1) { c.globalCompositeOperation = "source-atop"; c.globalAlpha = k; c.drawImage(frames[a + 1], 0, 0); }
    };
    frames[MID] = pic(`${kind}-${MID}`).img;
    paint(MID);
    // The other sides come along once the first one is showing
    const later = setTimeout(() => { if (!calm()) for (let i = 0; i < SIDES; i++) { const p = pic(`${kind}-${i}`); p.done.then(ok => { if (ok) { frames[i] = p.img; was = -1; } }); } }, 250);
    const undo = reg({ paint, bits: [...box.current.querySelectorAll(".st-bit")] });
    return () => { clearTimeout(later); undo(); };
  }, []);
  const bits = ROOMS[kind].bits;
  return (
    <div ref={box} className={"st-set" + (out ? " out" : "")}>
      <canvas ref={canvas} className="st-drink" width="640" height="736" />
      {SPOTS.map(([x, y, size, near, turn], i) => (
        <span key={i} className="st-bit" data-near={near} data-turn={turn} style={{ left: x + "%", top: y + "%", "--s": size + "px", "--i": i, zIndex: near > 1.2 ? 2 : 0 }}>
          <img src={`stage/p-${bits[i % bits.length]}-${i % 3}.webp`} alt="" draggable="false" className={near > 1.4 ? "near" : near < .5 ? "far" : ""} />
        </span>
      ))}
    </div>
  );
});

export function Drink({ mood }) {
  const kind = nameOf(mood), phone = usePhone();
  const [show, setShow] = useState({ now: kind, old: null });
  const box = useRef(), dust = useRef(), sets = useRef(new Set());
  const reg = useRef(s => { sets.current.add(s); return () => sets.current.delete(s); });
  useEffect(() => { grains(dust.current, phone); }, [phone]);
  // The next drink comes in once its picture is here
  useEffect(() => {
    let on = true;
    if (kind !== show.now) pic(`${kind}-${MID}`).done.then(ok => ok && on && setShow(s => ({ now: kind, old: s.now })));
    return () => { on = false; };
  }, [kind, show.now]);
  const [first, setFirst] = useState(false);
  useEffect(() => { pic(`${show.now}-${MID}`).done.then(setFirst); }, []);
  useEffect(() => {
    if (!show.old) return;
    const t = setTimeout(() => setShow(s => ({ ...s, old: null })), 420);
    return () => clearTimeout(t);
  }, [show.old, show.now]);

  // It all turns towards the pointer, or with the phone in your hand
  useEffect(() => {
    if (calm()) return;
    const stage = box.current.closest(".stage");
    let seen = false, busy = false, x = 0, y = 0, tx = 0, ty = 0, turn = MID;
    const frame = now => {
      if (!seen || document.hidden) return void (busy = false);
      x += (tx - x) * .07; y += (ty - y) * .07;
      const t = now / 1000, down = Math.min(1.2, scrollY / 600);
      // It always comes to rest on one clean side, never between two
      const side = Math.round((Math.max(-1, Math.min(1, tx * .95 + down * .5)) + 1) / 2 * (SIDES - 1));
      turn += (side - turn) * .09;
      if (Math.abs(side - turn) < .03) turn = side;
      sets.current.forEach(s => {
        s.paint(turn);
        s.bits.forEach((el, i) => {
          const near = +el.dataset.near;
          el.style.transform = `translate3d(${(x * near * 34).toFixed(1)}px, ${(y * near * 24 + Math.sin(t * .8 + i * 1.7) * 7 - down * near * 110).toFixed(1)}px, 0) rotate(${(+el.dataset.turn + x * near * 16 + Math.sin(t * .5 + i) * 6).toFixed(1)}deg)`;
        });
      });
      requestAnimationFrame(frame);
    };
    const wake = () => { if (!busy && seen) { busy = true; requestAnimationFrame(frame); } };
    const move = e => { if (e.pointerType !== "mouse") return; const r = stage.getBoundingClientRect(); tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - .5) * 2)); ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - .5) * 2)); };
    const rest = () => { tx = ty = 0; };
    const tilt = e => { if (e.gamma === null) return; tx = Math.max(-1, Math.min(1, e.gamma / 28)); ty = Math.max(-1, Math.min(1, (e.beta - 45) / 40)); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); });
    io.observe(stage);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerleave", rest);
    document.addEventListener("visibilitychange", wake);
    if (matchMedia("(pointer: coarse)").matches) addEventListener("deviceorientation", tilt);
    return () => { seen = false; io.disconnect(); stage.removeEventListener("pointermove", move); stage.removeEventListener("pointerleave", rest); document.removeEventListener("visibilitychange", wake); removeEventListener("deviceorientation", tilt); };
  }, []);

  return (
    <div className="st-art" ref={box} aria-hidden="true">
      <canvas ref={dust} className="st-dust" />
      {first && show.old && show.old !== show.now && <Set3D key={show.old} kind={show.old} out reg={reg.current} />}
      {first && <Set3D key={show.now} kind={show.now} reg={reg.current} />}
    </div>
  );
}
