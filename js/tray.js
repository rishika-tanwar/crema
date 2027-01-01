/* ==========================================================================
   Crema · tray.js
   The picture for "no cafes here": nine empty cups on a tray, drawn in one thin
   line. The cups nearest your pointer lift off their saucers and settle back.
   (Made by the rules of the Hairline illustration skill; the code is our own.)
   Without motion, or before you point at it, one cup stands a little higher.
   ========================================================================== */
const emptyTray = (() => {
  const N = 3, STEP_X = 44, STEP_Y = 23, TOP = 46; // a flat, tilted grid
  const at = (r, c) => [150 + (c - r) * STEP_X, TOP + (c + r) * STEP_Y];
  const REST = (r, c) => (r === 1 && c === 1 ? 13 : 0);

  // One cup, drawn around 0,0 (the middle of its saucer)
  const CUP = `<path class="face" d="M-13-16c0 11 4 16 9 17.500q4 1.500 8 0c5-1.500 9-6.500 9-17.500"/>
    <path d="M12.500-12.500c8-2 9 7-1.500 8"/><ellipse class="face" cy="-16" rx="13" ry="6.200"/>
    <path d="M-8.500-14.500c4 2.600 13 2.600 17 0"/>`;

  const [l, t, r, b] = [at(N - 1, 0), at(0, 0), at(0, N - 1), at(N - 1, N - 1)];
  const edge = `M${t[0]} ${t[1] - 29}Q${t[0] + 5} ${t[1] - 29} ${t[0] + 10} ${t[1] - 26}L${r[0] + 42} ${r[1] - 4}q8 4 0 8L${b[0] + 10} ${b[1] + 26}q-10 5-20 0L${l[0] - 42} ${l[1] + 4}q-8-4 0-8L${t[0] - 10} ${t[1] - 26}q5-3 10-3Z`;
  const rim = `M${l[0] - 46} ${l[1]}v7q0 2 4 4L${b[0] - 10} ${b[1] + 33}q10 5 20 0L${r[0] + 42} ${r[1] + 11}q4-2 4-4v-7`;

  function html() {
    let cups = "";
    for (let row = 0; row < N; row++)
      for (let col = 0; col < N; col++) {
        const [x, y] = at(row, col);
        cups += `<g transform="translate(${x} ${y})"><ellipse class="face" rx="20" ry="9.600"/><ellipse rx="8" ry="3.700"/><g class="lift" data-r="${row}" data-c="${col}" transform="translate(0 ${-REST(row, col)})">${CUP}</g></g>`;
      }
    return `<svg class="tray" viewBox="0 0 300 186" aria-hidden="true"><path class="face" d="${rim}"/><path class="face" d="${edge}"/>${cups}</svg>`;
  }

  // Each cup is a spring (stiffness 100, damping 18, mass 1) pulled up by how near the pointer is
  function wake(root) {
    const svg = $(".tray", root);
    if (!svg) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const cups = $$(".lift", svg).map(el => {
      const r = +el.dataset.r, c = +el.dataset.c, [x, y] = at(r, c);
      return { el, x, y, rest: REST(r, c), h: REST(r, c), v: 0, to: REST(r, c), wait: 0 };
    });
    let raf = 0, last = 0;
    const show = k => k.el.setAttribute("transform", `translate(0 ${-k.h.toFixed(2)})`);
    function tick(now) {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
      last = now;
      let busy = false;
      cups.forEach(k => {
        if (k.wait > now) return void (busy = true);
        k.v += ((k.to - k.h) * 100 - k.v * 18) * dt;
        k.h += k.v * dt;
        if (Math.abs(k.to - k.h) + Math.abs(k.v) > 0.05) busy = true;
        else k.h = k.to;
        show(k);
      });
      raf = busy && svg.isConnected ? requestAnimationFrame(tick) : 0;
    }
    function aim(height) {
      const now = performance.now();
      cups.forEach(k => {
        const [to, far] = height(k);
        if (Math.abs(to - k.to) > 3 && !raf) k.wait = now + far * 0.5;
        k.to = to;
        if (calm.matches) show(Object.assign(k, { h: to, v: 0 }));
      });
      if (!raf && !calm.matches) {
        last = now;
        raf = requestAnimationFrame(tick);
      }
    }
    svg.addEventListener("pointermove", e => {
      const box = svg.getBoundingClientRect(), s = 300 / box.width;
      const px = (e.clientX - box.left) * s, py = (e.clientY - box.top) * s;
      aim(k => {
        const far = Math.hypot(k.x - px, (k.y - 10 - py) * 1.9);
        return [24 * Math.exp(-(far * far) / 3200), far];
      });
    });
    const settle = () => aim(k => [k.rest, 0]);
    svg.addEventListener("pointerleave", settle);
    svg.addEventListener("pointercancel", settle);
  }

  return { html, wake };
})();
