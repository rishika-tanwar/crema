/* ==========================================================================
   Crema · sky.js
   The sky over Crema, by the visitor's own clock: the sun by day
   (only a clear sky on Explore), and the moon from "Good evening" until morning. All of it is made of grains.
     sky.make(canvas, opts)   a sky in a canvas; with opts.land, grains also gather
                              into a city's landmark, in 3D
     sky.home()               the scene above the city tiles on the home page
     sky.band(art)            the sky behind "Cafes in ..." on Explore
   Drawn with plain WebGL. Without it, a simple sun or moon is drawn in CSS.
   Styles are in css/sky.css.
   ========================================================================== */
const sky = (() => {
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (x, a = 0, b = 1) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x));
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const hex = s => [1, 3, 5].map(i => parseInt(s.trim().slice(i, i + 2), 16) / 255);
  const css = c => `rgb(${c.map(v => Math.round(v * 255)).join(" ")})`;
  const MILK = hex("#fff6e8"), DAY = hex("#fbeadb"), ROSE = hex("#e8b09a"), MOON = hex("#f3e8d4"), CLAY = hex("#a9564a"), PEACH = hex("#e9a58c"), GLOW = hex("#ffe6d3"), NIGHT = hex("#1c1310");
  const ESPRESSO = hex("#3b2115"), COFFEE = hex("#a3714b"), CREAM = hex("#fff3df"); // the grains of a landmark
  const clock = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
  const wrap = h => ((h % 24) + 24) % 24;

  // The sun rises with "Good morning" and sets as "Good evening" comes, when the moon takes over.
  // Where it is (0 to 1 across the sky, and how high), and what the light is like
  function at(hour) {
    const h = wrap(hour), moon = h >= 17 || h < 5, since = moon ? wrap(h - 17) : h - 5, x = 0.08 + (since / 12) * 0.84;
    return {
      moon, x, high: Math.sqrt(Math.sin(Math.PI * x)) * smooth(since, -0.15, 0.3) * (1 - smooth(since, 11.7, 12)),
      night: h < 12 ? 1 - smooth(h, 4.8, 6.6) : smooth(h, 16.1, 18),
      glow: h < 12 ? smooth(h, 4.8, 6.2) * (1 - smooth(h, 6.4, 8.6)) : smooth(h, 15.2, 16.8) * (1 - smooth(h, 17, 18.4)),
      hello: h < 5 ? "Late night in" : h < 12 ? "Good morning from" : h < 17 ? "Good afternoon from" : h < 21 ? "Good evening from" : "Late night in"
    };
  }

  /* ==================== The grains ==================== */
  const VERT = `
    attribute vec3 a, b; attribute vec4 s; attribute vec2 was;
    uniform float k, t, ry, rx, scale, size, live, ball, twinkle, land, stir; uniform vec2 res, at; uniform vec3 push, light;
    varying float tone, lit;
    void main() {
      vec3 p = b;
      float left = 1., glint = 0., rise = 0.;
      if (land > .5) {
        // One landmark turns straight into the next, in a soft wave from left to right. Grains are
        // sorted by where they stand (see shape), so each has only a short way to go
        float from = clamp(b.x * .2 + .5, 0., 1.) * .45 + s.x * .12;
        left = smoothstep(from, from + .43, k);
        float there = left, way = sin(left * 3.1416);
        p = mix(a, b, left) + vec3(0., way * .1 * s.y, way * (s.x - .5) * .5);
        // Now and then a light passes over it, and a few grains drift up like steam
        glint = exp(-pow((b.x + b.y * .5 - mod(t * .8, 9.) + 4.) * 2.4, 2.)) * there;
        p.z += glint * .05;
        if (s.x > .992 && b.y > .3) {
          rise = fract(t * .07 + s.y * 7.) * there * live;
          p += vec3(sin(rise * 7. + s.y * 40.) * .16 * rise, rise * .85, 0.);
        }
      }
      p += live * vec3(sin(t * 1.3 + s.x * 60.), cos(t * 1.1 + s.y * 60.), 0.) * .003;
      float c = cos(ry), n = sin(ry);
      p = vec3(p.x * c + p.z * n, p.y, p.z * c - p.x * n);
      c = cos(rx); n = sin(rx);
      p = vec3(p.x, p.y * c - p.z * n, p.z * c + p.y * n);
      float w = 1. / (1. - p.z * .15);
      vec2 px = at + p.xy * scale * w, d = px - push.xy;
      float l = length(d);
      float near = push.z > 0. ? max(1. - l / push.z, 0.) : 0.;
      px += (d * .25 + vec2(-d.y, d.x) * 1.5) * near * near * (.25 + s.y * .75) * stir; // stirred, still at the centre
      gl_Position = vec4(px / res * 2. - 1., -p.z * .2, 1.);
      gl_PointSize = size * w * (land > .5 ? .9 + .25 * s.y : .72 + .56 * s.y) * mix(1., .35 + .65 * sin(t * (.6 + s.x) + s.y * 40.), twinkle);
      gl_PointSize *= 1. - rise * .7;
      tone = s.z; lit = s.w;
      if (land > .5) {
        tone = mix(was.x, s.z, left) * (1. + clamp(p.x * light.x, -1., 1.) * .16) + glint * .3; // brighter on the lit side
        lit = mix(was.y, s.w, left);
      }
      if (ball > .5) {
        tone = s.z * clamp(dot(p, light) * .75 + .5, 0., 1.);
        if (p.z < -.05) gl_PointSize = 0.;
      }
    }`;
  const FRAG = `
    precision mediump float; varying float tone, lit; uniform vec3 dim, mid, bright, lamp;
    void main() {
      vec2 d = gl_PointCoord - .5;
      float a = 1. - smoothstep(.13, .25, dot(d, d)); // round, with a soft edge
      if (a < .04) discard;
      gl_FragColor = vec4(mix(tone < .5 ? mix(dim, mid, tone * 2.) : mix(mid, bright, min(tone * 2. - 1., 1.)), lamp, lit) * a, a);
    }`;

  const rnd = Math.random;
  // A ball of grains. The moon has craters: patches where its grains are darker.
  function ball(n, craters) {
    const pos = new Float32Array(n * 3), seed = new Float32Array(n * 4);
    const pits = craters ? [[0.3, 0.35, 0.88, 0.34], [-0.42, 0.1, 0.9, 0.26], [0.1, -0.45, 0.88, 0.3], [0.62, -0.12, 0.77, 0.18], [-0.2, 0.68, 0.7, 0.2], [-0.5, -0.5, 0.7, 0.16]] : [];
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996 + rnd() * 0.05;
      const p = [Math.cos(a) * r, y, Math.sin(a) * r];
      pos.set(p, i * 3);
      const pit = pits.some(([x, py, z, size]) => Math.hypot(p[0] - x, p[1] - py, p[2] - z) < size);
      seed.set([rnd(), rnd(), (pit ? 0.66 : 0.9) + rnd() * 0.1, 0], i * 4);
    }
    return { a: pos, b: pos, seed, n };
  }
  // The sun: a ball like the moon, with a slow, marbled surface instead of craters
  function marbled(n) {
    const c = ball(n, false);
    for (let i = 0; i < n; i++) {
      const [x, y, z] = c.a.subarray(i * 3, i * 3 + 3);
      const u = x + 0.35 * Math.sin(y * 4.1 + z * 2.3), v = y + 0.3 * Math.sin(x * 3.7 - z * 2.9);
      const vein = Math.sin(u * 9 + 1.3 * Math.sin(v * 5)) * Math.sin(v * 9.5 + 1.2 * Math.sin(u * 6 + z * 4));
      c.seed[i * 4 + 2] = clamp(0.62 + 0.34 * Math.min(1, Math.abs(vein) * 1.9) + (rnd() - 0.5) * 0.1);
    }
    return c;
  }
  // Loose grains around the sun, thinning out
  function halo(n) {
    const pos = new Float32Array(n * 3), seed = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, out = rnd() ** 2.4 * 0.85;
      pos.set([Math.cos(a) * (1 + out), Math.sin(a) * (1 + out), 0], i * 3);
      seed.set([rnd(), rnd(), clamp((1 - out / 0.95) * (0.75 + rnd() * 0.25)), 0], i * 4);
    }
    return { a: pos, b: pos, seed, n };
  }
  function stars(n) {
    const pos = new Float32Array(n * 3), seed = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      pos.set([rnd(), rnd() ** 0.8, 0], i * 3);
      seed.set([rnd(), rnd() ** 3, 0.35 + rnd() * 0.65, 0], i * 4);
    }
    return { a: pos, b: pos, seed, n };
  }

  // A landmark as grains: its drawing (js/monuments.js) is painted in greys, then fine grains are laid
  // evenly over it. Each takes the shade under it: cream where the light falls, coffee in the shade.
  const shapes = {};
  const SHADES = { a: 226, b: 140, c: 78, d: 8, k: 40, leaf: 96, "leaf.lit": 136, trunk: 96, water: 44 };
  function shape(city, n) {
    const key = city + n;
    return (shapes[key] = shapes[key] || new Promise((done, fail) => {
      const W = 1200, H = 560, UNIT = 260, DEEP = 0.17, img = new Image();
      img.onerror = fail;
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = W;
        c.height = H;
        const g = c.getContext("2d", { willReadFrequently: true });
        g.drawImage(img, 0, 0, W, H);
        const px = g.getImageData(0, 0, W, H).data, inside = [];
        for (let i = 0; i < W * H; i++) if (px[i * 4 + 3] > 120) inside.push(i);
        const pos = new Float32Array(n * 3), seed = new Float32Array(n * 4);
        let i = 0;
        const put = (x, y, z, tone, lamp = 0) => {
          if (i >= n) return;
          pos.set([(x - W / 2) / UNIT, (H - y) / UNIT, z], i * 3);
          seed.set([rnd(), rnd(), tone, lamp], i++ * 4);
        };
        const lay = (x, y, at) => {
          const lamp = px[at * 4 + 2] > 128, tone = px[at * 4] / 255;
          // What is lit stands a little forward and openings lie deeper, so it has some relief as it turns
          put(x, y, DEEP * (lamp ? 0.45 : 0.55 + tone * 0.5), lamp ? 0 : clamp(tone + (rnd() - 0.5) * 0.12), lamp ? 1 : 0);
        };
        // A few grains spilled at its feet
        for (const end = n * 0.05; i < end;) put(W / 2 + (rnd() + rnd() - 1) * W * 0.56, H + rnd() * 6, (rnd() * 2 - 1) * 0.8 * rnd(), 0.2 + rnd() * 0.3);
        // Even rows with every other one set in, each grain nudged a little so it looks poured
        const gap = Math.sqrt((inside.length / (n - i)) * 1.1547);
        for (let row = 0, y = 0; y < H; y += gap * 0.866, row++)
          for (let x = (row % 2) * gap * 0.5; x < W; x += gap) {
            const u = x + (rnd() - 0.5) * gap * 0.26, v = y + (rnd() - 0.5) * gap * 0.26, at = Math.min(H - 1, Math.max(0, Math.round(v))) * W + Math.min(W - 1, Math.max(0, Math.round(u)));
            if (px[at * 4 + 3] > 120) lay(u, v, at);
          }
        while (i < n) {
          const at = inside[Math.floor(rnd() * inside.length)];
          lay((at % W) + rnd(), ((at / W) | 0) + rnd(), at);
        }
        // In order from left to right, so that grains only move a little between two cities
        const order = Array.from({ length: n }, (_, j) => j).sort((a, b) => pos[a * 3] - pos[b * 3]);
        const pos2 = new Float32Array(n * 3), seed2 = new Float32Array(n * 4);
        order.forEach((from, to) => {
          pos2.set(pos.subarray(from * 3, from * 3 + 3), to * 3);
          seed2.set(seed.subarray(from * 4, from * 4 + 4), to * 4);
        });
        done({ pos: pos2, seed: seed2 });
      };
      const grey = v => `rgb(${v},${v},0)`;
      const style = "<style>" + Object.entries(SHADES).map(([name, v]) => `.${name}{fill:${grey(v)}}`).join("")
        + `.w{fill:#00f}.l,.k{fill:none;stroke:${grey(SHADES.a)};stroke-width:.9}.k{stroke:${grey(SHADES.k)};stroke-width:.7}.beam{fill:none;stroke:${grey(SHADES.b)}}.beam.a{stroke:${grey(SHADES.a)}}.beam.c{stroke:${grey(SHADES.c)}}</style>`;
      img.src = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 300 140">${style}${monument(city)}</svg>`);
    }));
  }

  /* ==================== One sky ==================== */
  function make(canvas, { paint, place, land = false, sun = false, onHour = () => {} }) {
    const small = innerWidth < 760, N = small ? 30000 : 80000;
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
    let prog, U, parts;
    function build() {
      const part = (type, code) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, code);
        gl.compileShader(s);
        return s;
      };
      prog = gl.createProgram();
      gl.attachShader(prog, part(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, part(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("sky: no shader");
      gl.useProgram(prog);
      U = name => gl.getUniformLocation(prog, name);
      U = Object.fromEntries(["k", "t", "ry", "rx", "scale", "size", "live", "ball", "twinkle", "land", "stir", "res", "at", "push", "light", "dim", "mid", "bright", "lamp"].map(n => [n, U(n)]));
      const load = c => {
        c.buf = {};
        ["a", "b", "seed"].forEach(n => fill(c, n));
        return c;
      };
      parts = { sun: load(marbled(small ? 9000 : 17000)), halo: load(halo(small ? 1500 : 3600)), moon: load(ball(small ? 5000 : 9000, true)), stars: load(stars(small ? 90 : 190)) };
      if (land) {
        const flat = new Float32Array(N * 3), seed = new Float32Array(N * 4);
        for (let i = 0; i < N; i++) {
          flat.set([(i / N - 0.5) * 4.6, rnd() * 0.05, (rnd() * 2 - 1) * 1.4], i * 3);
          seed.set([rnd(), rnd(), 0.5, 0], i * 4);
        }
        parts.land = load({ a: flat, b: flat, seed, was: new Float32Array(N * 2).fill(0.4), n: N });
        fill(parts.land, "was");
      }
    }
    function fill(c, name) {
      gl.bindBuffer(gl.ARRAY_BUFFER, (c.buf[name] = c.buf[name] || gl.createBuffer()));
      gl.bufferData(gl.ARRAY_BUFFER, c[name], gl.STATIC_DRAW);
    }
    function draw(c, o) {
      [["a", "a", 3], ["b", "b", 3], ["s", "seed", 4]].forEach(([attr, buf, size]) => {
        const at = gl.getAttribLocation(prog, attr);
        gl.bindBuffer(gl.ARRAY_BUFFER, c.buf[buf]);
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
      });
      const old = gl.getAttribLocation(prog, "was");
      if (c.was) {
        gl.bindBuffer(gl.ARRAY_BUFFER, c.buf.was);
        gl.enableVertexAttribArray(old);
        gl.vertexAttribPointer(old, 2, gl.FLOAT, false, 0, 0);
      } else gl.disableVertexAttribArray(old);
      const v = { k: 1, ry: 0, rx: 0, live: 0, ball: 0, twinkle: 0, land: 0, stir: 0, ...o };
      ["k", "ry", "rx", "scale", "size", "live", "ball", "twinkle", "land", "stir"].forEach(n => gl.uniform1f(U[n], v[n]));
      gl.uniform2fv(U.at, v.at);
      gl.uniform3fv(U.push, v.push || [0, 0, 0]);
      gl.uniform3fv(U.light, v.light || [0, 0, 1]);
      gl.uniform3fv(U.dim, v.dim);
      gl.uniform3fv(U.mid, v.mid || mix(v.dim, v.bright, 0.5));
      gl.uniform3fv(U.bright, v.bright);
      gl.uniform3fv(U.lamp, v.lamp || v.bright);
      gl.drawArrays(gl.POINTS, 0, c.n);
    }

    const me = { hour: clock(), roast: hex("#5b3a2d"), works: false };
    let from = me.roast, tint = 1, k = calm() ? 1 : 0, gathering = false, waiting = null, seen = false, running = false, last = 0;
    let offset = calm() ? 0 : -2.6, held = false, homeAt = 0, look = [0, 0], turn = [0, 0], touch = null, stir = 0, stirring = false;

    try {
      if (gl) build(), (me.works = true);
    } catch (e) {}
    canvas.addEventListener("webglcontextlost", e => (e.preventDefault(), (me.works = false)));
    canvas.addEventListener("webglcontextrestored", () => {
      build();
      me.works = true;
      if (me.city) me.go(me.city);
    });

    me.colour = roast => {
      from = mix(from, me.roast, tint);
      me.roast = hex(roast);
      tint = calm() ? 1 : 0;
      wake();
    };
    // Grains let go of one landmark and gather into the next
    me.go = async city => {
      me.city = city;
      if (!me.works || !land) return;
      const next = await shape(city, N).catch(() => null);
      if (!next || me.city !== city) return;
      if (gathering && k < 1) return void (waiting = city);
      const c = parts.land;
      c.a = c.b;
      c.b = next.pos;
      if (gathering) for (let i = 0; i < N; i++) c.was[i * 2] = c.seed[i * 4 + 2], c.was[i * 2 + 1] = c.seed[i * 4 + 3];
      c.seed = next.seed;
      ["a", "b", "seed", "was"].forEach(n => fill(c, n));
      k = calm() ? 1 : 0;
      gathering = true;
      wake();
    };
    me.hold = on => {
      held = on;
      homeAt = performance.now() + 3200;
      wake();
    };
    me.shift = h => ((offset += h), wake());
    me.look = (x, y, where) => ((look = [x, y]), (stirring = !!where), where && (touch = where));

    function frame(now) {
      running = false;
      if (!seen || document.hidden) return;
      const dt = Math.min((now - last) / 1000, 0.05), t = now / 1000;
      last = now;
      if (!held && now > homeAt) offset += (0 - offset) * Math.min(1, dt * 1.5);
      if (Math.abs(offset) < 0.004) offset = 0;
      offset = offset > 12 ? offset - 24 : offset < -12 ? offset + 24 : offset; // back to now by the shorter way
      tint = Math.min(1, tint + dt / 1.4);
      if (gathering) k = Math.min(1, k + dt / 2.8);
      if (k === 1 && waiting) (gathering = false), me.go(waiting), (waiting = null);
      stir += ((stirring ? 1 : 0) - stir) * Math.min(1, dt * 5); // the grains part and close again gently
      turn = turn.map((v, i) => v + (look[i] - v) * Math.min(1, dt * 4));

      const s = at(clock() + offset);
      onHour(s);
      const roast = mix(from, me.roast, smooth(tint));
      const air = mix(mix(roast, s.x < 0.5 ? DAY : ROSE, s.glow * 0.11), NIGHT, s.night * 0.68);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      paint(css(air), s);
      if (me.works && w && h) scene(s, air, roast, w, h, t);
      // On a still page one drawing is enough
      if (!calm() || held || offset) wake();
    }
    function scene(s, air, roast, w, h, t) {
      const dpr = Math.min(Math.max(devicePixelRatio || 1, 1.5), 2); // fine grains need the pixels
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      const p = place(w, h), up = y => (h - y) * dpr; // measured from the top, drawn from the bottom
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.disable(gl.SCISSOR_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.res, canvas.width, canvas.height);
      gl.uniform1f(U.t, t % 1000);
      const x = (p.left + (p.right - p.left) * s.x) * dpr, low = p.low || p.ground + p.r * 1.1, y = up(low - s.high * (low - p.top));
      gl.enable(gl.SCISSOR_TEST); // nothing in the sky shows below the ground
      gl.scissor(0, Math.round(up(p.ground)), canvas.width, canvas.height);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (s.night > 0.05) stretch(w, h, p, dpr, s, air);
      if (s.moon) draw(parts.moon, {
        at: [x, y], scale: p.r * dpr, size: 3.2 * dpr, ball: 1, ry: Math.sin(t * 0.1) * 0.25, rx: 0.2,
        light: [-0.62, 0.3, 0.72], dim: mix(air, MOON, 0.2), bright: MOON
      });
      else if (sun) {
        const at = [x, y], scale = p.r * 1.12 * dpr;
        draw(parts.halo, { at, scale, size: 2.6 * dpr, live: 1, dim: air, mid: mix(air, PEACH, 0.45), bright: PEACH });
        draw(parts.sun, { at, scale, size: 2.8 * dpr, ball: 1, ry: t * 0.06, rx: 0.2, light: [0.2, 0.15, 0.85], dim: CLAY, mid: PEACH, bright: GLOW });
      }
      gl.disable(gl.SCISSOR_TEST);
      if (!land) return;
      draw(parts.land, {
        k, at: [p.x * dpr, up(p.ground)], scale: p.scale * dpr, size: p.grain * dpr, live: 1,
        ry: Math.sin(t * 0.35) * 0.2 + turn[0] * 0.55, rx: 0.1 - turn[1] * 0.12,
        push: touch ? [touch[0] * dpr, up(touch[1]), 92 * dpr] : null,
        land: 1, stir, light: [s.moon ? 0.5 - s.x : s.x * 2 - 1, 0, 0],
dim: ESPRESSO, mid: mix(COFFEE, NIGHT, s.night * 0.12), bright: mix(CREAM, NIGHT, s.night * 0.1), lamp: mix(ESPRESSO, CREAM, Math.max(s.night, s.glow * 0.6))
      });
    }
    // Stars are kept as fractions of the sky, so they are laid out again when it changes size
    function stretch(w, h, p, dpr, s, air) {
      const c = parts.stars, key = w + "x" + h;
      if (c.key !== key) {
        c.key = key;
        c.unit = c.unit || c.a;
        c.a = c.b = c.unit.map((v, i) => (i % 3 === 0 ? v * w : i % 3 === 1 ? h - v * p.ground : 0));
        fill(c, "a");
        fill(c, "b");
      }
      draw(c, { at: [0, 0], scale: dpr, size: 3.4 * dpr, twinkle: calm() ? 0 : 1, dim: air, bright: mix(air, MOON, s.night) });
    }
    function wake() {
      if (running || !seen) return;
      running = true;
      requestAnimationFrame(frame);
    }
    me.wake = wake;
    new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      last = performance.now();
      me.onSeen && me.onSeen(e);
      wake();
    }, { threshold: [0, 0.35] }).observe(canvas);
    document.addEventListener("visibilitychange", () => ((last = performance.now()), wake()));
    addEventListener("resize", wake);
    // A still page is drawn again as the hour goes on
    setInterval(wake, 60000);
    return me;
  }

  // For browsers without WebGL
  const plain = (box, s) => {
    box.style.setProperty("--sky-x", s.x.toFixed(3));
    box.style.setProperty("--sky-high", s.high.toFixed(3));
    box.classList.toggle("is-night", s.moon);
  };

  /* ==================== Home: grains gather into one city after another ==================== */
  // It is far down the page, so it's built when someone gets near it, not while the page opens
  function home() {
    const box = $("#skyScene");
    if (!("IntersectionObserver" in window)) return scene();
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      window.requestIdleCallback ? requestIdleCallback(scene, { timeout: 700 }) : setTimeout(scene);
    }, { rootMargin: "1400px 0px" });
    near.observe(box);
  }
  function scene() {
    const box = $("#skyScene"), canvas = $("canvas", box), hello = $("#skyHello"), name = $("#skyCity"), line = $("#skyLine");
    const cities = CITY_LIST.map(c => c.city).filter(c => SKYLINES[c]);
    let i = Math.max(0, cities.indexOf(lastCity())), started = false, own = false, over = false, next = 0;
    const view = make(canvas, {
      land: true,
      sun: true,
      paint: (colour, s) => {
        box.style.backgroundColor = colour;
        if (hello.textContent !== s.hello) hello.textContent = s.hello;
        if (!view.works) plain(box, s);
      },
      place: (w, h) => w < 700
        ? { left: w * 0.12, right: w * 0.88, top: 104, ground: h * 0.56, r: 32, x: w / 2, scale: w * 0.2, grain: 1.35 }
        : { left: w * 0.36, right: w * 0.96, top: h * 0.2, ground: h * 0.86, r: 50, x: w * 0.68, scale: Math.min(w * 0.125, h * 0.31), grain: 1.8 }
    });
    box.classList.toggle("no-3d", !view.works);
    const colour = city => {
      if (city === "Pune") return "#6a4a3b"; // its tile is ochre, too yellow at this size
      const chip = document.createElement("i");
      chip.className = "city-" + city.toLowerCase();
      box.append(chip);
      const c = getComputedStyle(chip).getPropertyValue("--roast");
      chip.remove();
      return c;
    };
    function show(n) {
      i = (n + cities.length) % cities.length;
      const city = cities[i];
      name.textContent = city;
      line.textContent = `${CITY_NICK[city]}. ${cityCount(city)}.`;
      if (!calm()) [name, line].forEach(el => el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 700, easing: "ease-out" }));
      if (!view.works) box.style.setProperty("--art", `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 140"><style>.a{fill:#fff3df}.b,.leaf,.trunk{fill:#a3714b}.c,.water{fill:#7a5036}.d,.w{fill:#3b2115}.l,.k,.beam{fill:none;stroke:#fff3df;stroke-width:.7}.k{stroke:#3b2115}.beam{stroke:#a3714b;stroke-width:2}</style>${monument(city)}</svg>`)}")`);
      view.colour(colour(city));
      view.go(city);
      next = performance.now() + 9000;
    }
    // The grains lie on the ground until the scene is properly in view
    view.onSeen = e => {
      if (started || e.intersectionRatio < 0.3) return;
      started = true;
      show(i);
    };
    view.colour(colour(cities[i]));
    name.textContent = cities[i];
    line.textContent = `${CITY_NICK[cities[i]]}. ${cityCount(cities[i])}.`;
    // It moves on by itself until someone takes over
    setInterval(() => {
      const r = box.getBoundingClientRect();
      if (started && !own && !over && !calm() && !document.hidden && performance.now() > next && r.bottom > 80 && r.top < innerHeight - 80) show(i + 1);
    }, 500);
    box.addEventListener("focusin", () => (over = true));
    box.addEventListener("focusout", () => (over = false));
    $("#skyBack").onclick = () => ((own = true), show(i - 1));
    $("#skyNext").onclick = () => ((own = true), show(i + 1));
    $("#skyGo").onclick = () => goExplore(cities[i], "all");

    // Drag sideways and the hours go by; let go and it comes back to now
    let grab = null;
    canvas.addEventListener("pointerdown", e => {
      grab = e.clientX;
      canvas.setPointerCapture(e.pointerId);
      box.classList.add("held");
      view.look(0, 0, null);
      view.hold(true);
    });
    canvas.addEventListener("pointermove", e => {
      const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (grab !== null) {
        view.shift(((e.clientX - grab) / r.width) * 20);
        grab = e.clientX;
      } else if (e.pointerType === "mouse") {
        over = true;
        view.look(x / r.width - 0.5, y / r.height - 0.5, [x, y]);
      }
    });
    const drop = () => {
      if (grab === null) return;
      grab = null;
      box.classList.remove("held");
      view.hold(false);
    };
    canvas.addEventListener("pointerup", drop);
    canvas.addEventListener("pointercancel", drop);
    canvas.addEventListener("pointerleave", () => ((over = false), view.look(0, 0, null)));
  }

  /* ==================== Explore: the sky behind the city's name ==================== */
  let bandView;
  function band(art) {
    let canvas = $("canvas", art);
    if (!canvas) {
      canvas = document.createElement("canvas");
      art.prepend(canvas);
      bandView = make(canvas, {
        paint: (colour, s) => {
          art.style.backgroundColor = colour;
          art.classList.toggle("is-day", !s.moon);
          if (!bandView.works) plain(art, s);
        },
        // Always in the open sky to the right of the landmark; above it on a phone
        place: (w, h) => w < 700
          ? { left: w * 0.84, right: w * 0.88, top: 108, low: 116, ground: h, r: 20 }
          : { left: w * 0.89, right: w * 0.93, top: h * 0.26, low: h * 0.38, ground: h, r: 32 }
      });
    }
    art.classList.toggle("no-3d", !bandView.works);
    bandView.colour(getComputedStyle(art).getPropertyValue("--roast"));
  }

  return { make, home, band };
})();
