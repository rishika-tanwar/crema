// The turning cups. Each is a real 3D model, photographed from 48 sides
// (stage/cup.webp; the takeaway cup beside Brew Pass is stage/togo.webp), and they turn on their own. Drag one to spin it yourself.
import { memo, useEffect, useRef } from "react";

const N = 48, ACROSS = 8; // every sheet has 48 sides, 8 across
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const BEANS = [[4, 16, 40, 0, -20], [94, 30, 30, 1, 30], [88, 84, 46, 2, -35], [10, 78, 26, 1, 60]]; // left %, top %, size, which bean, lean

// A shadow made of loose grains
function shade(canvas) {
  const w = (canvas.width = 420), h = (canvas.height = 90), g = canvas.getContext("2d");
  for (let i = 0; i < 5200; i++) {
    const a = Math.random() * 6.283, r = Math.random() ** .7;
    g.fillStyle = `rgb(20 11 7 / ${(.75 * (1 - r)).toFixed(2)})`;
    g.fillRect(w / 2 + Math.cos(a) * r * w / 2, h / 2 + Math.sin(a) * r * h / 2, 1.5, 1.5);
  }
}

export const Cup3D = memo(({ sheet: name, w: W, h: H, beans = false, steam = false, start = 0 }) => {
  const box = useRef(), canvas = useRef(), floor = useRef();
  useEffect(() => {
    shade(floor.current);
    const el = box.current, c = canvas.current.getContext("2d"), sheet = new Image();
    let at = start, speed = 46, was = -1, last = 0, seen = false, busy = false, held = null, off = false;
    const paint = () => {
      const f = ((at % N) + N) % N, a = Math.floor(f), t = f - a;
      if (Math.abs(f - was) < .02) return;
      was = f;
      const put = i => c.drawImage(sheet, (i % ACROSS) * W, Math.floor(i / ACROSS) * H, W, H, 0, 0, W, H);
      c.globalCompositeOperation = "copy"; c.globalAlpha = 1; put(a);
      if (t > .02) { c.globalCompositeOperation = "source-atop"; c.globalAlpha = t; put((a + 1) % N); }
    };
    const run = now => {
      if (!seen || document.hidden || off) return void (busy = false);
      const dt = Math.min(.05, (now - last) / 1000);
      last = now;
      if (!held) { speed += (4.2 - speed) * Math.min(1, dt * 1.3); at += speed * dt; }
      paint();
      requestAnimationFrame(run);
    };
    const wake = () => { if (!busy && seen && !calm()) { busy = true; last = performance.now(); requestAnimationFrame(run); } };
    const down = e => { held = { x: e.clientX, t: e.timeStamp }; speed = 0; el.setPointerCapture(e.pointerId); };
    const move = e => {
      if (!held) return;
      const d = (e.clientX - held.x) / 9;
      speed = Math.max(-60, Math.min(60, d / Math.max(.008, (e.timeStamp - held.t) / 1000)));
      at += d; held = { x: e.clientX, t: e.timeStamp };
      if (calm()) paint();
    };
    const up = () => { held = null; };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); });
    sheet.onload = () => { if (off) return; paint(); el.classList.add("on"); io.observe(el); };
    sheet.src = `stage/${name}.webp`;
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    document.addEventListener("visibilitychange", wake);
    return () => { off = true; io.disconnect(); document.removeEventListener("visibilitychange", wake); };
  }, []);
  return (
    <div className={"cup3d is-" + name} ref={box} aria-hidden="true">
      <canvas className="c3-floor" ref={floor} />
      <div className="c3-float"><canvas ref={canvas} width={W} height={H} /></div>
      {steam && <div className="c3-steam"><i /><i /><i /></div>}
      {beans && BEANS.map(([x, y, s, n, lean], i) => <img key={i} className="c3-bean" src={`stage/p-bean-${n}.webp`} alt="" draggable="false" style={{ left: x + "%", top: y + "%", width: s, rotate: lean + "deg", "--i": i }} />)}
    </div>
  );
});
