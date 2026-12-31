/* ==========================================================================
   Crema · cups.js
   The tray at the end of the home page: three coffees, and the one nearest
   your pointer lifts itself up. Click it and Crema picks a cafe for you.
   Drawn with Hairline (js/vendor/hairline.js) as lines only, no fills or glow.
   ========================================================================== */

function drawCups(stage) {
  const { Cam, circ, facing, fillet, fit, hull, mk, pointer, poly, prism, proj } = HL;
  const { register, ringAt, rings, tdone, tset, tval, tween } = HL;

  const CUPS = [[60, 28], [28, 60], [66, 66]]; // far to near, so nearer cups cover farther ones
  const TRAY = 5; // how thick the tray is
  const SAUCER = 2;
  const FOOT = 10, RIM = 17, TALL = 22; // cup sizes
  const REST = [0, 5, 0]; // the cups never sit quite level, even at rest
  const LIFT = 15;

  const camera = Cam(45, 0.5, 2.5);
  fit(camera, [[4, 4, 0], [92, 92, 0], [92, 4, 0], [4, 92, 0], [28, 28, TRAY + TALL + LIFT]], 200, 160);
  const P = proj(camera);
  const front = facing(camera);
  const svg = mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true" }, stage);

  // A solid piece: its outline, then one faint line just inside the top edge
  const drawPrism = (parent, ring, inner, z0, z1) => {
    const lines = prism(P, front, ring, inner, z0, z1);
    mk("path", { d: lines.sil, class: "sil" }, parent);
    mk("path", { d: lines.crease, class: "nf lo" }, parent);
  };
  const circleAt = ([x, y], r) => circ(r, 40).map(q => ({ ...q, u: q.u + x, v: q.v + y }));

  // The tray, with a shallow rim
  const [tray, trayInner] = rings(4, 4, 92, 92, 16, 1.4);
  drawPrism(svg, tray, trayInner, 0, TRAY);
  mk("path", { d: poly(ringAt(P, rings(9, 9, 87, 87, 12, 1)[0], TRAY)), class: "nf lo" }, svg);

  // Points on a cup, measured from its middle: `right` and `up` as you see them on screen
  const onCup = ([x, y], right, up, z) => P(x + (right - up) * Math.SQRT1_2, y + (-right - up) * Math.SQRT1_2, z);

  function cupPaths(at, z) {
    const top = z + TALL;
    const foot = ringAt(P, circleAt(at, FOOT), z);
    const rim = ringAt(P, circleAt(at, RIM), top);
    const loop = fillet([[13, 18], [27, 18], [27, 6], [9, 6], [9, 9.5], [23, 9.5], [23, 14.5], [13, 14.5]], [1, 5, 5, 1, 1, 2, 2, 1], 6);
    const heart = [];
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 24) {
      const x = 16 * Math.sin(a) ** 3;
      const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
      heart.push(onCup(at, x * 0.42, y * 0.42, top - 2));
    }
    return {
      handle: poly(loop.map(([right, h]) => onCup(at, right, 0, z + h))),
      body: poly(hull(foot.concat(rim))),
      lip: poly(rim),
      inside: poly(ringAt(P, circleAt(at, RIM - 1.8), top)),
      coffee: poly(ringAt(P, circleAt(at, RIM - 4), top - 2)),
      heart: poly(heart)
    };
  }

  const cups = CUPS.map((at, i) => {
    drawPrism(svg, circleAt(at, 23), circleAt(at, 21), TRAY, TRAY + SAUCER);
    return { at, i };
  });
  cups.forEach(cup => {
    const g = mk("g", {}, svg);
    const line = cls => mk("path", { class: cls }, g);
    cup.paths = {
      handle: line("sil"), body: line("sil"), lip: line("sil"),
      inside: line("nf lo"), coffee: line("nf"), heart: line("nf")
    };
    cup.lift = tween(REST[cup.i]);
  });

  function pose(cup, lift) {
    if (cup.drawn === lift) return;
    cup.drawn = lift;
    const d = cupPaths(cup.at, TRAY + SAUCER + lift);
    Object.keys(d).forEach(part => cup.paths[part].setAttribute("d", d[part]));
  }

  const loop = register(stage, (_seconds, now) => {
    let moving = false;
    cups.forEach(cup => {
      pose(cup, tval(cup.lift, now));
      if (!tdone(cup.lift, now)) moving = true;
    });
    return moving;
  });

  let chosen = null;
  function choose(i) {
    if (i === chosen) return;
    chosen = i;
    cups.forEach(cup => {
      const on = cup.i === i;
      tset(cup.lift, on ? LIFT : i < 0 ? REST[cup.i] : 0, performance.now(), 0);
      ["handle", "body", "lip"].forEach(part => cup.paths[part].classList.toggle("hi", on));
      cup.paths.heart.classList.toggle("hi", on || (i < 0 && cup.i === 2));
    });
    loop.wake();
  }

  // Measured against where the cups rest, so a rising cup can't slip out from under the pointer
  const middles = CUPS.map(([x, y]) => P(x, y, TRAY + TALL / 2));
  const nearest = ([x, y]) => {
    const far = middles.map(([mx, my]) => Math.hypot(mx - x, my - y));
    const i = far.indexOf(Math.min(...far));
    return far[i] < 92 ? i : -1;
  };
  pointer(stage, { move: p => choose(nearest(p)), down: p => choose(nearest(p)), leave: () => choose(-1) });
  choose(-1);
}
