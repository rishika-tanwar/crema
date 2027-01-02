// Three small 3D toys, each with its own way of moving:
//   pass   Brew Pass: ten gold coins fly in and fill the card, one for every coffee
//   lamps  Sip & Swipe: cafe lamps that swing as you swipe, and light up when you keep a cafe
//   cube   Home: a sugar cube with a mood on every side. Roll it.
import {
  AmbientLight, CanvasTexture, CircleGeometry, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, HemisphereLight, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  OrthographicCamera, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, ShadowMaterial, Shape, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = x => ((x = clamp(x)), x * x * (3 - 2 * x));
function print(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const specks = (g, w, h, n, a = .1) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${i % 2 ? "60,38,26" : "255,250,240"},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
const HEART = "M30 41C20 34 16 29 16 24.5a7.2 7.2 0 0 1 14-2 7.2 7.2 0 0 1 14 2c0 4.500-4 9.500-14 16.500Z";

export function toy(el, { kind, calm, night, ...more }) {
  const gl = new WebGLRenderer({ canvas: el, antialias: true, alpha: true, powerPreference: "low-power" });
  gl.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  gl.shadowMap.enabled = kind !== "lamps"; gl.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), sun = new DirectionalLight("#fff0da", 2.5);
  sun.position.set(-3, 6, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  scene.add(new HemisphereLight("#fff6e8", "#8a6a55", 1.5), new AmbientLight("#fff", .4), sun);
  const box = el.parentElement, mouse = { x: 0, y: 0 }, undo = [];
  const on = (who, type, f) => { who.addEventListener(type, f); undo.push(() => who.removeEventListener(type, f)); };
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
  const mat = (color, o) => new MeshStandardMaterial({ color, roughness: .6, ...o });
  const made = { pass, lamps, cube }[kind]();

  let seen = false, busy = false, off = false, last = 0, time = 0;
  const draw = () => gl.render(scene, made.cam);
  function size() { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); made.size(w, h); if (calm) made.step(0, 0, true); draw(); }
  function run(ms) {
    if (!seen || document.hidden || off) return void (busy = false);
    const dt = Math.min(.05, (ms - last) / 1000); last = ms; time += dt;
    made.step(dt, time);
    draw();
    requestAnimationFrame(run);
  }
  function wake() { if (off) return; if (calm) { made.step(0, 0, true); return draw(); } if (!busy && seen) { busy = true; last = performance.now(); requestAnimationFrame(run); } }
  on(document, "visibilitychange", wake);
  const fit = new ResizeObserver(size), eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); });
  fit.observe(el); eye.observe(el); size();
  return { ...made.can, close() { off = true; fit.disconnect(); eye.disconnect(); undo.forEach(f => f()); gl.dispose(); } };

  /* ---------- Brew Pass: ten coins, ten coffees ---------- */
  function pass() {
    const cam = new PerspectiveCamera(26, 1, .1, 50), all = new Group(), card = new Group(), W = 3.5, H = 2.15, milk = "#f3e4cb";
    scene.add(all); all.add(card);
    const s = new Shape(), r = .2, x = -W / 2, y = -H / 2;
    s.moveTo(x + r, y); s.lineTo(x + W - r, y); s.quadraticCurveTo(x + W, y, x + W, y + r); s.lineTo(x + W, y + H - r); s.quadraticCurveTo(x + W, y + H, x + W - r, y + H); s.lineTo(x + r, y + H); s.quadraticCurveTo(x, y + H, x, y + H - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const slab = new ExtrudeGeometry(s, { depth: .07, bevelSize: .02, bevelThickness: .02, bevelSegments: 3, curveSegments: 12 }); slab.translate(0, 0, -.035);
    card.add(mesh(slab, mat(milk)));
    const slot = i => [-1.2 + (i % 5) * .6, i < 5 ? -.12 : -.68];
    const face = print(1400, 860, (g, w, h) => {
      const k = w / W, X = v => (v + W / 2) * k, Y = v => (H / 2 - v) * k;
      g.clearRect(0, 0, w, h);
      g.strokeStyle = "rgba(51,70,58,.55)"; g.lineWidth = 4; g.beginPath(); g.roundRect(40, 40, w - 80, h - 80, 50); g.stroke();
      g.textBaseline = "alphabetic"; g.fillStyle = "#fffaf3";
      let at = 120; for (const [t, c, f] of [["Br", "#33463a", ""], ["e", "#a2525a", "italic "], ["w Pass", "#33463a", ""]]) { g.font = `${f}400 150px "DM Serif Display", serif`; g.fillStyle = c; g.fillText(t, at, 250); at += g.measureText(t).width; }
      for (let i = 0; i < 10; i++) { const [a, b] = slot(i); g.fillStyle = "#33463a"; g.beginPath(); g.arc(X(a), Y(b), .23 * k, 0, 7); g.fill(); }
    });
    for (const back of [0, 1]) { const f = mesh(new PlaneGeometry(W, H), new MeshStandardMaterial({ map: face, transparent: true, roughness: .7 }), 0, 0, back ? -.058 : .058); f.castShadow = false; if (back) f.rotation.y = Math.PI; card.add(f); }
    const top = print(256, 256, (g, w) => { g.fillStyle = "#e0b667"; g.fillRect(0, 0, w, w); g.strokeStyle = "#b78a3e"; g.lineWidth = 9; g.beginPath(); g.arc(w / 2, w / 2, 100, 0, 7); g.stroke(); g.scale(w / 60, w / 60); g.fillStyle = "#a87a33"; g.fill(new Path2D(HEART)); });
    const gold = mat("#dcb161", { roughness: .34, metalness: .25 }), coinTop = mat("#fff", { map: top, roughness: .38, metalness: .2 });
    const geo = new CylinderGeometry(.21, .21, .065, 40), coins = Array.from({ length: 10 }, () => { const c = mesh(geo, [gold, coinTop, coinTop]); all.add(c); return c; });
    const q = new Quaternion(), flat = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2), tip = new Quaternion(), ax = new Vector3(0, 1, 0), home = new Vector3();
    let spin = 0, drag = null, extra = 0;
    on(el, "pointerdown", e => { drag = { x: e.clientX, from: extra }; el.setPointerCapture(e.pointerId); });
    on(el, "pointermove", e => { const b = box.getBoundingClientRect(); mouse.x = (e.clientX - b.left) / b.width * 2 - 1; mouse.y = (e.clientY - b.top) / b.height * 2 - 1; if (drag) extra = drag.from + (e.clientX - drag.x) / 110; });
    on(el, "pointerup", () => (drag = null)); on(el, "pointercancel", () => (drag = null)); on(el, "pointerleave", () => (mouse.x = mouse.y = 0));
    const LONG = 15;
    return {
      cam, can: {},
      size(w, h) { cam.aspect = w / h; const d = Math.max(2.75, 5.9 / cam.aspect) / (2 * Math.tan(13 * Math.PI / 180)) + 1; cam.position.set(0, .25, d); cam.lookAt(0, .02, 0); cam.updateProjectionMatrix(); },
      step(dt, time, still) {
        const t = still ? 10 : time % LONG;
        if (!drag) extra += (Math.round(extra / (Math.PI * 2)) * Math.PI * 2 - extra) * Math.min(1, dt * 2.5);
        spin = smooth((t - 11) / 1.5) * Math.PI * 2; // full: it turns round once, and the coins fly off
        card.rotation.set(-.2 + mouse.y * .18 + Math.sin(time * .8) * .04, -.3 + mouse.x * .35 + Math.sin(time * .55) * .12 + spin + extra, .05);
        card.position.y = Math.sin(time * 1.1) * .05;
        card.updateMatrix();
        coins.forEach((c, i) => {
          const a = time * .75 + i * Math.PI / 5, out = new Vector3(Math.cos(a) * 2.75, Math.sin(a) * .62 + .1, Math.sin(a) * -1.5), land = still ? 1 : t < 12 ? smooth((t - 1 - i * .85) / .8) : 1 - smooth((t - 12.6 - i * .09) / .9);
          const [u, v] = slot(i); home.set(u, v, .1).applyMatrix4(card.matrix);
          c.position.lerpVectors(out, home, land); c.position.z += Math.sin(land * Math.PI) * .9;
          q.copy(card.quaternion).multiply(flat);
          tip.setFromAxisAngle(ax, time * 2 + i).multiply(flat);
          c.quaternion.slerpQuaternions(tip, q, land);
        });
      }
    };
  }

  /* ---------- Sip & Swipe: lamps over the counter ---------- */
  function lamps() {
    const cam = new OrthographicCamera(0, 1, 0, -1, -400, 400), hung = [], COLOURS = ["#a2525a", "#5d7350", "#b98a5c", "#6b4637", "#8b6a80"];
    let kept = 0, wide = 0, tall = 0, was = null;
    sun.position.set(-200, 300, 500);
    const shade = new LatheGeometry([[5, 30], [8, 30], [9, 22], [24, 8], [30, 0], [28, 0], [22, 7], [6, 20]].map(p => new Vector2(...p)), 40);
    const beam = new Shape(); beam.moveTo(-26, 0); beam.lineTo(26, 0); beam.lineTo(62, -96); beam.quadraticCurveTo(0, -112, -62, -96); beam.lineTo(-26, 0);
    const rays = new ExtrudeGeometry(beam, { depth: .1, bevelEnabled: false });
    function hang() {
      hung.splice(0).forEach(l => scene.remove(l.g));
      const places = [];
      if (wide < 761) [.1, .3, .5, .7, .9].forEach((x, i) => places.push([x * wide, [26, 40, 30, 44, 28][i], .72]));
      else {
        const b = box.getBoundingClientRect(), p = document.querySelector(".sw-head p").getBoundingClientRect(), t = document.querySelector(".sw-head .toggle").getBoundingClientRect();
        const from = p.right - b.left + 24, to = t.left - b.left - 24, n = Math.max(0, Math.min(3, Math.floor((to - from) / 84)));
        for (let i = 0; i < n; i++) places.push([from + (to - from) * (i + .5) / n, [30, 46, 24][i], .9]);
        if (wide > 1290) places.unshift([52, 128, 1.15]), places.push([wide - 52, 168, 1.15]);
      }
      places.forEach(([x, long, k], i) => {
        const g = new Group(), body = new Group(), bulb = mat("#ffe6bd", { emissive: "#ffb04a", emissiveIntensity: 0 }), ray = new MeshBasicMaterial({ color: "#ffcf85", transparent: true, opacity: 0, depthWrite: false });
        g.position.set(x, 0, 0); body.position.y = -long; body.scale.setScalar(k);
        g.add(mesh(new CylinderGeometry(1.1, 1.1, long - 26 * k, 6), mat("#4b2f25"), 0, -(long - 26 * k) / 2, 0));
        const light = mesh(rays, ray, 0, -4, -40);
        body.rotation.x = .16;
        body.add(mesh(shade, mat(COLOURS[i % 5], { side: DoubleSide, roughness: .45 })), mesh(new CylinderGeometry(5, 5, 8, 20), mat("#d9b46f", { roughness: .4 }), 0, 33, 0), mesh(new SphereGeometry(11, 24, 18), bulb, 0, 1, 0), light);
        g.add(body); scene.add(g);
        hung.push({ g, x, long, k, bulb, ray, a: 0, v: .5 - i % 2, on: 0 });
      });
    }
    on(window, "pointermove", e => {
      const b = box.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, by = was ? x - was.x : 0;
      was = { x };
      if (Math.abs(by) < 120) hung.forEach(l => { if (y > 0 && y < l.long + 40 && Math.abs(x - l.x) < 46) l.v += clamp(by * .05, -.5, .5); });
    });
    return {
      cam, can: { push(by) { hung.forEach(l => (l.v += clamp(-by * 1.5, -.35, .35))); }, lit(n) { if (n > kept && hung[n - 1]) hung[n - 1].v += 2.4; kept = n; wake(); } },
      size(w, h) { cam.right = w; cam.bottom = -h; cam.updateProjectionMatrix(); if (Math.abs(w - wide) > 1 || !hung.length) { wide = w; tall = h; hang(); } },
      step(dt, time, still) {
        hung.forEach((l, i) => {
          const want = i < kept ? 1 : 0;
          l.on = still ? want : l.on + (want - l.on) * Math.min(1, dt * 5);
          const pull = 900 / (l.long + 30);
          l.v += (-pull * l.a - l.v * .75 + Math.sin(time * .9 + i * 1.9) * .1) * dt; l.a = clamp(l.a + l.v * dt, -.8, .8);
          l.g.rotation.z = l.a;
          l.bulb.emissiveIntensity = .12 + l.on * 1.5; l.ray.opacity = l.on * (night() ? .2 : .24);
        });
      }
    };
  }

  /* ---------- Home: the sugar cube ---------- */
  function cube() {
    const cam = new PerspectiveCamera(28, 1, .1, 40), tilt = new Group(), die = new Group(), N = 1.5;
    cam.position.set(0, 2.5, 6.4); cam.lookAt(0, .12, 0);
    const sugar = print(512, 512, (g, w, h) => { g.fillStyle = "#fbf3e4"; g.fillRect(0, 0, w, h); specks(g, w, h, 26000, .16); });
    die.add(mesh(new RoundedBoxGeometry(N, N, N, 5, .17), mat("#fff", { map: sugar, roughness: .85 })));
    const turns = [[0, Math.PI / 2, 0], [0, -Math.PI / 2, 0], [-Math.PI / 2, 0, 0], [Math.PI / 2, 0, 0], [0, 0, 0], [0, Math.PI, 0]], INK = ["#7f3d49", "#40624f", "#5b4a7a", "#a2525a", "#7a5240", "#4b3229"];
    const sides = turns.map((r, i) => {
      const g = new Group(); g.rotation.set(...r); die.add(g); g.updateMatrix();
      const img = new Image(), art = more.faces[i].art.replace(/<svg/, '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360"').replace(/currentColor/g, INK[i]);
      img.onload = () => { const t = print(512, 512, (c, w) => { c.fillStyle = INK[i]; c.globalAlpha = .13; c.beginPath(); c.arc(w / 2, w / 2, 214, 0, 7); c.fill(); c.globalAlpha = 1; c.drawImage(img, 76, 76, 360, 360); }); const p = mesh(new CircleGeometry(.58, 48), new MeshStandardMaterial({ map: t, transparent: true, roughness: .9 }), 0, 0, N / 2 + .004); p.geometry = new PlaneGeometry(1.16, 1.16); p.castShadow = false; g.add(p); wake(); };
      img.src = "data:image/svg+xml," + encodeURIComponent(art.replace(/<svg([^>]*)>/, `<svg$1><g fill="none" stroke="${INK[i]}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">`).replace("</svg>", "</g></svg>"));
      return g.quaternion.clone().invert(); // turned like this, side i looks at you
    });
    tilt.add(die); scene.add(tilt);
    const floor = mesh(new PlaneGeometry(12, 12), new ShadowMaterial({ opacity: .2 }), 0, -N / 2 - .12, 0); floor.rotation.x = -Math.PI / 2; floor.castShadow = false; scene.add(floor);
    const from = new Quaternion(), to = sides[0].clone(), turn = new Quaternion(), axis = new Vector3(1, .4, .2); let t = 9, done = null, side = 0;
    die.quaternion.copy(to);
    return {
      cam,
      can: { roll(i, f) { from.copy(die.quaternion); to.copy(sides[i]); side = Math.random() < .5 ? -1 : 1; axis.set(1, side * (.3 + Math.random() * .5), Math.random() * .6).normalize(); t = calm ? 9 : 0; done = f; if (calm) { wake(); done = null; f(); } } },
      size(w, h) { cam.aspect = w / h; cam.updateProjectionMatrix(); },
      step(dt, time, still) {
        t += dt;
        const LONG = 1.7, p = still ? 1 : clamp(t / LONG), e = 1 - (1 - p) ** 3;
        turn.setFromAxisAngle(axis, (1 - e) * Math.PI * 6);
        die.quaternion.slerpQuaternions(from, to, still ? 1 : e);
        if (p < 1) die.quaternion.premultiply(turn);
        // Up, then two smaller hops
        const hop = p < .5 ? Math.sin(p / .5 * Math.PI) * 1.05 : p < .8 ? Math.sin((p - .5) / .3 * Math.PI) * .34 : p < 1 ? Math.sin((p - .8) / .2 * Math.PI) * .1 : 0;
        tilt.position.set(p < 1 ? side * Math.sin(p * Math.PI) * .3 : 0, hop + (p < 1 ? .1 * Math.sin(p * Math.PI) : 0), 0);
        tilt.rotation.set(.1, -.42 + Math.sin(time * .7) * .09, 0);
        if (p >= 1 && done) { const f = done; done = null; f(); }
      }
    };
  }
}
