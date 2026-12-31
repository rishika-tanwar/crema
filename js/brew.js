/* ==========================================================================
   Crema · brew.js
   Three things on the home page:
     brew.scene()   one handful of grains that turns into a bean, a whirl, a heart
                    and a map pin, in 3D. Drag to turn it, tap to send a wave through it
     brew.ring()    top rated cafes on a ring you can spin
     brew.touches() headings that arrive word by word, tiles that tilt towards the
                    mouse, buttons that lean to it
   Styles are in css/brew.css.
   ========================================================================== */
const brew = (() => {
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rnd = Math.random, TAU = Math.PI * 2;

  /* ==================== The grains ==================== */
  const VERT = `
    attribute vec3 pa, pb, na, nb; attribute vec2 ca, cb, s;
    uniform float k, t, ma, mb, agea, ageb, yaw, pitch, scale, size; uniform vec2 res, at; uniform vec3 push; uniform vec4 hit;
    varying float v, gold;
    vec2 turn(vec2 p, float a) { float c = cos(a), n = sin(a); return vec2(p.x * c + p.y * n, p.y * c - p.x * n); }
    // How each shape moves while it is there. Floating dust (extra > 1.5) belongs to none of them
    void move(inout vec3 p, inout vec3 n, float shape, float age, float extra) {
      if (extra > 1.5) { p.xz = turn(p.xz, t * .06); p.y += sin(t * .5 + s.x * 30.) * .08; return; }
      if (shape < .5) {
        float a = sin(t * .75) * 1.15; // it rocks, so the crease keeps coming round
        p.xz = turn(p.xz, a); n.xz = turn(n.xz, a);
        p.y += sin(t * 1.4) * .05;
      } else if (shape < 1.5) {
        float r = length(p.xz);
        p.xz = turn(p.xz, age * 1.5 / (.35 + r));
        p.y += sin(r * 5. - t * 3.) * .05;
      } else if (shape < 2.5) {
        float beat = exp(-5. * fract(t * .85)) + .6 * exp(-5. * fract(t * .85 - .24)), a = sin(t * .7) * .75;
        p *= 1. + .1 * beat;
        p.xz = turn(p.xz, a); n.xz = turn(n.xz, a);
      } else if (extra > .5) {
        float r = length(p.xz);
        p.y += sin(r * 7. - t * 3.4) * .07 * exp(-r * .45);
      } else {
        p.xz = turn(p.xz, t * .9); n.xz = turn(n.xz, t * .9);
        p.y += .08 + sin(t * 1.9) * .08;
      }
    }
    void main() {
      float q = smoothstep(s.x * .45, s.x * .45 + .55, k), air = sin(q * 3.1416);
      vec3 a = pa, b = pb, n1 = na, n2 = nb;
      move(a, n1, ma, agea, ca.y); move(b, n2, mb, ageb, cb.y);
      vec3 p = mix(a, b, q), n = normalize(mix(n1, n2, q) + .001);
      vec2 c = mix(ca, cb, q);
      if (c.y < 1.5) {
        vec3 way = normalize(vec3(sin(s.x * 91.), sin(s.y * 77.), cos(s.x * 53. + s.y * 31.)) + .01);
        if (mb > 2.5) { p.y += air * (.7 + s.y * 1.5); p.xz += way.xz * air * .35; }                          // rains down
        else if (mb > 1.5) { p.xz = turn(p.xz, air * (2.5 + s.y * 3.)); p.y += air * (s.y - .2) * 1.5; }      // winds upwards
        else if (mb > .5) p += (way + n * .6) * air * (.5 + s.y * 1.5);                                      // bursts
        else { p.xz = turn(p.xz, air * 4.); p *= 1. - air * .45; p += way * air * .3; }                       // is drawn in
      }
      p.xz = turn(p.xz, yaw); n.xz = turn(n.xz, yaw);
      p.yz = turn(p.yz, pitch); n.yz = turn(n.yz, pitch);
      float w = 1. / (1. - p.z * .2);
      vec2 px = at + p.xy * scale * w, d = px - push.xy;
      float l = max(length(d), .01);
      px += d / l * max(push.z - l, 0.) * (.25 + s.y * .7);
      d = px - hit.xy; l = max(length(d), .01);
      float wave = exp(-pow((l - hit.z * hit.w * 5.) / (hit.w * .7), 2.)) * exp(-hit.z * 1.7);
      px += d / l * wave * hit.w * (.4 + s.y);
      gl_Position = vec4(px / res * 2. - 1., -p.z * .2, 1.);
      float shade = clamp(dot(n, vec3(-.45, .6, .66)) * .62 + .46, 0., 1.) * (n.z < -.05 ? .45 : 1.);
      float shine = pow(clamp(dot(n, normalize(vec3(-.3, .45, .95))), 0., 1.), 26.);
      v = c.x * mix(shade, 1., clamp(c.y, 0., 1.)) * clamp(.8 + p.z * .28, .35, 1.1) + shine * .3 * (1. - air) * step(c.y, .5) + wave * .5;
      gold = (c.y > .5 && c.y < 1.5 && c.x > .92) ? 1. : 0.;
      gl_PointSize = size * w * (.7 + .6 * s.y) * (1. + gold * (1.2 + .6 * sin(t * 2. + s.x * 40.)));
    }`;
  const FRAG = `
    precision mediump float; varying float v, gold;
    void main() {
      vec2 d = gl_PointCoord - .5;
      if (dot(d, d) > .25) discard;
      vec3 c = mix(vec3(.31, .19, .14), vec3(.79, .62, .47), clamp(v * 1.8, 0., 1.));
      c = mix(c, vec3(1., .96, .9), clamp(v * 1.9 - .9, 0., 1.));
      gl_FragColor = vec4(mix(c, vec3(.96, .84, .58), gold), 1.);
    }`;

  // Each shape says where grain i sits, which way it faces, and its colour: [x, y, z, nx, ny, nz, tone, extra]
  // extra: 0 part of the shape, 1 the ground around it, 2 dust in the air
  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  const SHAPES = [
    u => { // a coffee bean, with the crease down one side
      const y = 1 - 2 * u, r = Math.sqrt(1 - y * y), a = rnd() * TAU;
      let p = [y * 1.12, Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.62];
      let n = unit([p[0] / 1.25, p[1] / 0.58, p[2] / 0.38]), tone = 0.52 + rnd() * 0.16;
      const off = Math.abs(p[1] - Math.sin(p[0] * 2.9) * 0.1);
      if (p[2] > 0) {
        p[2] *= 0.8;
        if (off < 0.17) (p[2] -= (1 - off / 0.17) * 0.3 * r), (tone = off < 0.1 ? 0.02 : 1);
      }
      const c = Math.cos(0.62), s = Math.sin(0.62), lean = ([x, y, z]) => [x * c - y * s, x * s + y * c, z];
      return [...lean(p), ...lean(n), tone, 0];
    },
    u => { // coffee being stirred: arms of milk around a hollow
      const r = 0.12 + Math.pow(u, 0.62) * 1.85, milk = rnd() < 0.5, arm = Math.floor(rnd() * 3);
      const a = milk ? arm * (TAU / 3) + r * 1.5 + (rnd() + rnd() - 1) * 0.62 : rnd() * TAU;
      return [Math.cos(a) * r, 0.22 - 1.15 / (1 + r * r * 5) + (rnd() - 0.5) * 0.05, Math.sin(a) * r, 0, 1, 0.3, milk ? 1.15 + rnd() * 0.35 : 0.34 + rnd() * 0.2, 0];
    },
    u => { // a heart, striped the way a barista pours one
      const s = Math.sqrt(u), a = rnd() * TAU, x = (16 * Math.sin(a) ** 3) / 15.5;
      const y = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15.5 + 0.12;
      const side = rnd() < 0.5 ? -1 : 1, z = side * 0.5 * Math.pow(1 - s * s, 0.6);
      return [x * s, y * s, z, ...unit([x * s * 0.8, y * s * 0.8, z * 2.6]), Math.sin(s * 19) > -0.25 ? 0.92 : 0.34, 0];
    },
    (u, i) => { // a map pin, over ground that ripples like coffee
      if (i % 10 < 4) {
        const r = 0.05 + Math.sqrt(rnd()) * 2.3, a = rnd() * TAU, lamp = rnd() < 0.012;
        return [Math.cos(a) * r, -1.02, Math.sin(a) * r, 0, 1, 0.3, lamp ? 1 : 0.24 + (Math.sin(r * 7) + 1) * 0.16, 1];
      }
      const R = 0.68, cy = 0.42, tip = -0.92, hole = 0.27, a = rnd() * TAU;
      if (rnd() < 0.13) { // the hole goes right through
        const z = (rnd() * 2 - 1) * Math.sqrt(R * R - hole * hole);
        return [Math.cos(a) * hole, cy + Math.sin(a) * hole, z, -Math.cos(a), -Math.sin(a), 0, 0.5, 0];
      }
      for (;;) {
        const h = rnd(), sin = R / (cy - tip), touch = cy - R * sin, wide = R * Math.sqrt(1 - sin * sin); // where the ball meets the point
        let y, r, ny;
        if (h < 0.7) (y = touch + rnd() * (cy + R - touch)), (r = Math.sqrt(Math.max(0, R * R - (y - cy) ** 2))), (ny = (y - cy) / R);
        else { const g = Math.sqrt(rnd()); (y = tip + g * (touch - tip)), (r = wide * g), (ny = -sin); }
        const b = rnd() * TAU, x = Math.cos(b) * r, z = Math.sin(b) * r, flat = Math.sqrt(1 - ny * ny);
        if (Math.hypot(x, y - cy) < hole) continue;
        return [x, y, z, Math.cos(b) * flat, ny, Math.sin(b) * flat, 0.86 + rnd() * 0.1, 0];
      }
    }
  ];
  const TILT = [0.12, 0.62, 0.05, 0.24]; // how far down on it we look

  function scene() {
    const box = $("#brewScene"), canvas = $("canvas", box), lines = $$("[data-step]", box), stop = $("#brewStop");
    const N = innerWidth < 760 ? 15000 : 30000;
    const gl = canvas.getContext("webgl", { antialias: false });
    if (!gl) return void box.closest("section").remove();
    const air = []; // the same dust stays through all four
    for (let i = 0; i < N; i += 60) air[i] = [(rnd() - 0.5) * 7, (rnd() - 0.5) * 3.4, (rnd() - 0.5) * 4, 0, 0, 1, 0.3 + rnd() * 0.3, 2];
    const shapes = SHAPES.map(make => {
      const p = new Float32Array(N * 3), n = new Float32Array(N * 3), c = new Float32Array(N * 2);
      for (let i = 0; i < N; i++) {
        const g = air[i] || make((i + rnd()) / N, i);
        p.set(g.slice(0, 3), i * 3);
        n.set(g.slice(3, 6), i * 3);
        c.set(g.slice(6), i * 2);
      }
      return { p, n, c };
    });
    const seeds = new Float32Array(N * 2).map(rnd);
    let prog, U = {}, seedBuf;
    function build() {
      prog = gl.createProgram();
      [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([type, code]) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, code);
        gl.compileShader(s);
        gl.attachShader(prog, s);
      });
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("brew: no shader");
      gl.useProgram(prog);
      ["k", "t", "ma", "mb", "agea", "ageb", "yaw", "pitch", "scale", "size", "res", "at", "push", "hit"].forEach(n => (U[n] = gl.getUniformLocation(prog, n)));
      const load = data => {
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        return b;
      };
      shapes.forEach(s => (s.buf = { p: load(s.p), n: load(s.n), c: load(s.c) }));
      seedBuf = load(seeds);
      gl.enable(gl.DEPTH_TEST);
      use();
    }
    function use() { // which two shapes the grains travel between
      const set = (name, buf, size) => {
        const at = gl.getAttribLocation(prog, name);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
      };
      const a = shapes[from].buf, b = shapes[to].buf;
      set("pa", a.p, 3), set("pb", b.p, 3), set("na", a.n, 3), set("nb", b.n, 3), set("ca", a.c, 2), set("cb", b.c, 2), set("s", seedBuf, 2);
    }

    const HOLD = 6.4, TURN = 2.5;
    let from = 3, to = 0, k = 0, t = 0, ageA = 0, ageB = 0, seen = false, running = false, last = 0, wanted = null, paused = calm();
    let yaw = 0, speed = 0, pitch = TILT[0], lift = 0, grab = null, mouse = null, hit = [0, 0, 9];
    if (paused) (from = to = 3), (k = 1), (pitch = TILT[3]);
    try {
      build();
    } catch (e) {
      return void box.closest("section").remove();
    }
    canvas.addEventListener("webglcontextlost", e => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", () => (build(), wake()));

    function go(step) {
      if (step === to) return;
      if (k < 1 && !calm()) return void (wanted = step); // let the grains land first
      from = to;
      to = step;
      ageA = ageB;
      ageB = 0;
      k = calm() ? 1 : 0;
      use();
      mark();
      wake();
    }
    const mark = () => lines.forEach((b, i) => b.setAttribute("aria-pressed", i === to));
    const label = () => {
      box.classList.toggle("paused", paused);
      stop.setAttribute("aria-label", paused ? "Play the animation" : "Pause the animation");
    };

    function frame(now) {
      running = false;
      if (!seen || document.hidden) return;
      const dt = Math.min((now - last) / 1000, 0.05), moving = !paused || k < 1;
      last = now;
      if (moving) (t += dt), (ageA += dt), (ageB += dt), (k = Math.min(1, k + dt / TURN));
      if (k === 1 && wanted !== null) go(wanted), (wanted = null);
      else if (!paused && !grab && ageB > HOLD) go((to + 1) % 4);
      hit[2] += dt;
      if (!grab) (yaw += speed * dt), (speed *= Math.exp(-dt * 1.6)), (lift *= Math.exp(-dt * 1.2)), (yaw -= Math.sin(yaw) * dt * 0.35);
      pitch += (TILT[to] + lift - pitch) * Math.min(1, dt * (grab ? 12 : 2.2));

      const dpr = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight, phone = w < 700;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) (canvas.width = Math.round(w * dpr)), (canvas.height = Math.round(h * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.2, 0.125, 0.098, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const v = { k, t: t % 3600, ma: from, mb: to, agea: ageA, ageb: ageB, yaw, pitch, scale: (phone ? w * 0.36 : Math.min(h * 0.33, w * 0.19)) * dpr, size: (phone ? 2.1 : 2.6) * dpr };
      Object.keys(v).forEach(n => gl.uniform1f(U[n], v[n]));
      gl.uniform2f(U.res, canvas.width, canvas.height);
      gl.uniform2f(U.at, w * (phone ? 0.5 : 0.67) * dpr, h * (phone ? 0.67 : 0.5) * dpr);
      gl.uniform3f(U.push, ...(mouse && !grab ? [mouse[0] * dpr, (h - mouse[1]) * dpr, 70 * dpr] : [0, 0, 0]));
      gl.uniform4f(U.hit, hit[0] * dpr, (h - hit[1]) * dpr, hit[2], (phone ? 70 : 110) * dpr);
      gl.drawArrays(gl.POINTS, 0, N);
      if (moving || grab || hit[2] < 3 || Math.abs(speed) > 0.01) wake();
    }
    function wake() {
      if (running || !seen) return;
      running = true;
      requestAnimationFrame(frame);
    }
    new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      last = performance.now();
      wake();
    }).observe(canvas);
    document.addEventListener("visibilitychange", () => ((last = performance.now()), wake()));
    addEventListener("resize", wake);

    lines.forEach((b, i) => (b.onclick = () => go(i)));
    stop.onclick = () => ((paused = !paused), label(), (last = performance.now()), wake());
    $("#brewGo").onclick = () => {
      $("#search").scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" });
      $("#finderInput").focus({ preventScroll: true });
    };
    const spot = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    canvas.addEventListener("pointerdown", e => {
      box.classList.add("touched"); // the hint has done its job
      grab = { x: e.clientX, y: e.clientY, far: 0 };
      canvas.setPointerCapture(e.pointerId);
      wake();
    });
    canvas.addEventListener("pointermove", e => {
      if (grab) {
        const dx = e.clientX - grab.x, dy = e.clientY - grab.y;
        yaw -= dx * 0.009;
        speed = -dx * 0.35;
        lift = Math.max(-0.7, Math.min(0.9, lift + dy * 0.006));
        grab = { x: e.clientX, y: e.clientY, far: grab.far + Math.abs(dx) + Math.abs(dy) };
      } else if (e.pointerType === "mouse") mouse = spot(e);
      wake();
    });
    canvas.addEventListener("pointerup", e => {
      if (grab && grab.far < 8 && !calm()) hit = [...spot(e), 0];
      grab = null;
      wake();
    });
    canvas.addEventListener("pointercancel", () => (grab = null));
    canvas.addEventListener("pointerleave", () => ((mouse = null), wake()));
    mark();
    label();
  }

  /* ==================== A ring of cafes ==================== */
  function ring() {
    const wheel = $("#ringWheel"), hold = $("#ring");
    const top = CITY_LIST.map(({ city }) => cafesIn(city).sort((a, b) => rankOf(b) - rankOf(a))[0]).filter(Boolean).sort((a, b) => rankOf(b) - rankOf(a)).slice(0, 12);
    const step = 360 / top.length;
    wheel.innerHTML = top.map((c, i) => `
      <div class="ring-card" style="--a:${i * step}deg">
        <button type="button" data-ring="${i}"><span class="photo">${photoHtml(c, 480, 600, true)}</span>
          <b>${esc(c.name)}</b><span class="ring-line">${esc(c.city)} <span>${ICON.star}${ratingLabel(c)}</span></span></button>
        <i aria-hidden="true">${LI("cup")}</i>
      </div>`).join("");
    const cards = $$("[data-ring]", wheel);
    let angle = 0, goal = null, speed = 0, grab = null, over = false, seen = false, last = 0, dragged = false, front = -1;
    const facing = () => ((Math.round(-angle / step) % top.length) + top.length) % top.length;
    function paint() {
      wheel.style.setProperty("--turn", angle.toFixed(2) + "deg");
      if (facing() === front) return;
      front = facing();
      cards.forEach((c, i) => c.parentNode.classList.toggle("front", i === front));
    }
    // Turn a card to the front, by the shorter way round
    function face(i) {
      const away = (((-i * step - angle) % 360) + 540) % 360 - 180;
      goal = angle + away;
      speed = 0;
      if (calm()) (angle = goal), (goal = null), paint();
    }
    function frame(now) {
      if (!seen) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (goal !== null) {
        angle += (goal - angle) * Math.min(1, dt * 6);
        if (Math.abs(goal - angle) < 0.05) (angle = goal), (goal = null), (over = true);
      } else if (!grab) {
        const rest = over || calm() ? 0 : -7; // it strolls on by itself
        speed += (rest - speed) * Math.min(1, dt * 1.8);
        angle += speed * dt;
      }
      paint();
      requestAnimationFrame(frame);
    }
    new IntersectionObserver(([e]) => {
      const was = seen;
      seen = e.isIntersecting;
      last = performance.now();
      if (seen && !was) requestAnimationFrame(frame);
    }).observe(hold);
    hold.addEventListener("pointerdown", e => {
      grab = { x: e.clientX, at: e.timeStamp, id: e.pointerId, far: 0 };
      dragged = false;
      goal = null;
    });
    hold.addEventListener("pointermove", e => {
      if (!grab) return;
      const dx = e.clientX - grab.x, dt = Math.max(8, e.timeStamp - grab.at);
      grab.far += Math.abs(dx);
      if (grab.far > 6 && !dragged) (dragged = true), hold.setPointerCapture(grab.id);
      angle += dx * 0.22;
      speed = Math.max(-260, Math.min(260, (dx * 0.22 * 1000) / dt));
      Object.assign(grab, { x: e.clientX, at: e.timeStamp });
      paint();
    });
    ["pointerup", "pointercancel"].forEach(n => addEventListener(n, () => (grab = null)));
    hold.addEventListener("pointerenter", e => (over = e.pointerType === "mouse"));
    hold.addEventListener("pointerleave", () => (over = false));
    hold.addEventListener("dragstart", e => e.preventDefault());
    wheel.addEventListener("focusin", e => {
      if (e.target.matches("[data-ring]:focus-visible")) face(+e.target.dataset.ring);
      hold.scrollLeft = 0;
    });
    wheel.addEventListener("click", e => {
      const b = e.target.closest("[data-ring]");
      if (!b || dragged) return;
      const i = +b.dataset.ring;
      if (i === facing() || e.detail === 0) goExplore(top[i].city, "all", top[i].id);
      else face(i);
    });
    $("#ringBack").onclick = () => face(facing() - 1);
    $("#ringNext").onclick = () => face(facing() + 1);
    paint();
  }

  /* ==================== Small touches ==================== */
  function touches() {
    if (calm()) return;
    // Headings arrive a word at a time, then go back to being plain text
    const arrive = new IntersectionObserver(all => all.forEach(({ isIntersecting, target: h }) => {
      if (!isIntersecting) return;
      arrive.unobserve(h);
      const words = h.textContent;
      if (h.children.length || !words.trim()) return;
      h.innerHTML = words.split(" ").map(w => `<span class="word">${esc(w)}</span>`).join(" ");
      const spans = $$(".word", h);
      const moves = spans.map((s, i) => s.animate(
        [{ opacity: 0, transform: "perspective(500px) translateY(.7em) rotateX(-70deg)", filter: "blur(5px)" }, { opacity: 1, transform: "none", filter: "none" }],
        { duration: 850, delay: 120 + i * 85, easing: "cubic-bezier(.2,.75,.25,1)", fill: "both" }
      ));
      Promise.all(moves.map(m => m.finished)).then(() => spans[0].isConnected && (h.textContent = words), () => {});
    }), { threshold: 0.6 });
    $$("#page-home .section-head h2, #findTitle, #finalTitle").forEach(h => arrive.observe(h));

    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let tile = null, btn = null;
    const rest = el => el && ((el.style.rotate = ""), (el.style.translate = ""));
    $("#page-home").addEventListener("pointermove", e => {
      const nextTile = e.target.closest(".city-tile, .mood-tile, .rc"), nextBtn = e.target.closest(".btn");
      if (nextTile !== tile) rest(tile), (tile = nextTile);
      if (nextBtn !== btn) rest(btn), (btn = nextBtn);
      const where = el => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5]; };
      if (tile) {
        const [x, y] = where(tile);
        tile.classList.add("tilts");
        tile.style.rotate = `${(-y).toFixed(3)} ${x.toFixed(3)} 0 ${(Math.hypot(x, y) * 15).toFixed(2)}deg`;
      }
      if (btn) {
        const [x, y] = where(btn);
        btn.classList.add("leans");
        btn.style.translate = `${(x * 9).toFixed(1)}px ${(y * 7).toFixed(1)}px`;
      }
    });
    $("#page-home").addEventListener("pointerleave", () => (rest(tile), rest(btn), (tile = btn = null)));
  }

  return { scene, ring, touches };
})();
