/* ==========================================================================
   Crema · tumbler.js
   A glass of iced coffee that fills as you keep cafes on Sip & Swipe.
     const glass = tumbler(canvas)
     glass.fill(0..1)   how full it is
     glass.push(x)      knock it sideways: the coffee tips and settles
     glass.drop()       a cafe lands in it: splash and ripples
   It only draws while something in it is moving.
   ========================================================================== */
function tumbler(canvas) {
  const W = 132, H = 168, TOP = 20, FOOT = 150, RIM = 54, BASE = 41; // the glass, in its own units
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const g = canvas.getContext("2d");
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  let level = 0, goal = 0, tip = 0, tipping = 0, t = 0, last = 0, running = false, drops = [], rings = [];
  const wide = y => BASE + ((FOOT - y) / (FOOT - TOP)) * (RIM - BASE); // half its width at a height
  const ice = [{ x: -19, a: 0.3, s: 21 }, { x: 11, a: -0.4, s: 23 }, { x: -3, a: 0.9, s: 19 }];

  function draw() {
    const dark = document.documentElement.dataset.theme === "dark", m = W / 2;
    const y = FOOT - 9 - level * 104, r = wide(y) - 3, lean = Math.tan(tip) * r;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    // Inside of the glass
    const inside = () => {
      g.beginPath();
      g.moveTo(m - RIM + 3, TOP);
      g.lineTo(m - BASE + 1, FOOT - 15);
      g.quadraticCurveTo(m - BASE + 2, FOOT - 7, m - BASE + 12, FOOT - 6);
      g.lineTo(m + BASE - 12, FOOT - 6);
      g.quadraticCurveTo(m + BASE - 2, FOOT - 7, m + BASE - 1, FOOT - 15);
      g.lineTo(m + RIM - 3, TOP);
      g.closePath();
    };
    g.fillStyle = dark ? "rgb(255 250 243 / .1)" : "rgb(255 253 249 / .42)";
    inside();
    g.fill();
    g.save();
    inside();
    g.clip();
    const cube = (c, i) => {
      const deep = level > 0.05;
      const cy = deep ? Math.min(FOOT - 19, y + 6 + (c.x / r) * lean + Math.sin(t * 1.6 + i * 2) * 1.2 + i * 3) : FOOT - 18 - (i === 2 ? 17 : 0);
      g.save();
      g.translate(m + c.x * (deep ? 1 : 0.9), cy);
      g.rotate(c.a + tip * 0.8 + (deep ? Math.sin(t * 1.1 + i) * 0.05 : 0));
      g.beginPath();
      g.roundRect(-c.s / 2, -c.s / 2, c.s, c.s, 5);
      g.fillStyle = "rgb(255 252 246 / .3)";
      g.fill();
      g.lineWidth = 1.4;
      g.strokeStyle = dark || deep ? "rgb(255 252 246 / .62)" : "rgb(107 70 55 / .34)";
      g.stroke();
      g.beginPath();
      g.moveTo(-c.s / 2 + 5, -c.s / 2 + 9);
      g.lineTo(-c.s / 2 + 5, -c.s / 2 + 5);
      g.lineTo(-c.s / 2 + 10, -c.s / 2 + 5);
      g.stroke();
      g.restore();
    };
    if (level > 0.004) {
      g.fillStyle = "#5b3a2d";
      g.beginPath();
      g.moveTo(0, y - (lean * m) / r);
      g.lineTo(W, y + (lean * m) / r);
      g.lineTo(W, H);
      g.lineTo(0, H);
      g.fill();
      // Milk finding its way down
      g.fillStyle = "rgb(222 184 143 / .5)";
      for (let i = 0; i < 4; i++) {
        const x = m - 30 + i * 20 + Math.sin(t * 0.7 + i * 1.9) * 4 + tip * 30, long = (16 + ((i * 13) % 17)) * Math.min(1, level * 2.4) + Math.sin(t * 0.9 + i) * 3;
        g.beginPath();
        g.moveTo(x - 11, y - 4);
        g.bezierCurveTo(x - 8, y + long * 0.6, x - 5, y + long, x, y + long * 1.5);
        g.bezierCurveTo(x + 3, y + long, x + 9, y + long * 0.5, x + 11, y - 4);
        g.fill();
      }
      // The top of the coffee, seen a little from above
      const top = (rx, ry, fill, line) => {
        g.beginPath();
        g.ellipse(m, y, rx, ry, Math.atan2(lean, r), 0, 7);
        if (fill) (g.fillStyle = fill), g.fill();
        if (line) (g.strokeStyle = line), g.stroke();
      };
      top(Math.hypot(r, lean), 7.5, "#c79f78");
      g.lineWidth = 1.5;
      rings.forEach(k => top(k * r, k * 7.5, "", `rgb(255 250 243 / ${(1 - k) * 0.9})`));
    }
    ice.forEach(cube);
    g.restore();
    // Drops thrown up by a cafe landing
    g.fillStyle = "#5b3a2d";
    drops.forEach(d => {
      g.beginPath();
      g.arc(d.x, d.y, d.r, 0, 7);
      g.fill();
    });
    // The glass itself: thick foot, rim, light on its side
    g.fillStyle = dark ? "rgb(255 250 243 / .2)" : "rgb(255 253 249 / .7)";
    g.beginPath();
    g.roundRect(m - BASE + 1, FOOT - 7, BASE * 2 - 2, 9, 5);
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = dark ? "rgb(255 250 243 / .62)" : "rgb(91 58 45 / .58)";
    g.beginPath();
    g.moveTo(m - RIM, TOP);
    g.lineTo(m - BASE, FOOT - 8);
    g.quadraticCurveTo(m - BASE + 1, FOOT + 2, m - BASE + 10, FOOT + 2);
    g.lineTo(m + BASE - 10, FOOT + 2);
    g.quadraticCurveTo(m + BASE - 1, FOOT + 2, m + BASE, FOOT - 8);
    g.lineTo(m + RIM, TOP);
    g.stroke();
    g.beginPath();
    g.ellipse(m, TOP, RIM, 8.5, 0, 0, 7);
    g.stroke();
    g.lineCap = "round";
    g.strokeStyle = "rgb(255 255 255 / .7)";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(m - RIM + 11, TOP + 18);
    g.lineTo(m - BASE + 8, FOOT - 42);
    g.stroke();
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(m - RIM + 19, TOP + 20);
    g.lineTo(m - RIM + 22, TOP + 48);
    g.stroke();
  }
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.04);
    last = now;
    t += dt;
    level += (goal - level) * Math.min(1, dt * 3.5);
    tipping += (-tip * 90 - tipping * 2.6) * dt;
    tip = Math.max(-0.42, Math.min(0.42, tip + tipping * dt));
    rings = rings.map(k => k + dt * 1.1).filter(k => k < 1);
    drops.forEach(d => ((d.v += 520 * dt), (d.x += d.u * dt), (d.y += d.v * dt)));
    drops = drops.filter(d => d.y < FOOT - level * 104);
    draw();
    if (Math.abs(goal - level) + Math.abs(tip) + Math.abs(tipping) * 0.1 > 0.004 || rings.length || drops.length) requestAnimationFrame(frame);
    else running = false;
  }
  function wake() {
    if (calm) return (level = goal), draw();
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  draw();
  return {
    fill: v => ((goal = v), wake()),
    push: x => ((tipping += Math.max(-3.2, Math.min(3.2, x))), wake()),
    drop: () => {
      if (calm) return;
      const y = FOOT - 9 - level * 104;
      for (let i = 0; i < 9; i++) drops.push({ x: W / 2 + (i - 4) * 5, y: y - 2, u: (i - 4) * 13, v: -130 - Math.random() * 90, r: 1.4 + Math.random() * 2 });
      rings.push(0.08, 0.001);
      tipping += 1.6;
      wake();
    }
  };
}
