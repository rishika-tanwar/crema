// Small 3D toys, each with its own way of moving:
//   pass   Brew Pass: ten little coffees hop from a pile onto the card, one by one
//   lamps  Sip & Swipe: cafe lamps that swing as you swipe, and light up when you keep a cafe
//   cube   Home: a sugar cube with a mood on every side. Roll it.
//   post   Feedback: a paper plane loops round and drops your note in the letter box
//   bell   For cafe owners: a counter bell. Ring it and a guest arrives
import {
  AmbientLight, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, CylinderGeometry, Float32BufferAttribute, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, HemisphereLight, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  OrthographicCamera, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Scene, ShadowMaterial, Shape, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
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
  const made = { pass, lamps, cube, post, bell }[kind]();

  // Brushed brass, with a room around it to reflect
  function brass(roughness) {
    const pm = new PMREMGenerator(gl), room = pm.fromScene(new RoomEnvironment(), .04).texture;
    pm.dispose(); undo.push(() => room.dispose());
    return mat("#c2975a", { roughness, metalness: .8, envMap: room, envMapIntensity: .8 });
  }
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

  /* ---------- Brew Pass: a gilt-edged card, and ten little coffees that hop onto it ---------- */
  function pass() {
    const cam = new PerspectiveCamera(17, 1, .1, 60), card = new Group(), pile = new Group(), W = 3.5, H = 2.15, LEFT = -.6;
    const gilt = brass(.38);
    scene.children.filter(o => o.isLight && o !== sun).forEach(o => (o.intensity = o.isAmbientLight ? .62 : 1.05));
    sun.color.set("#fff8ee"); sun.intensity = 2.05; sun.position.set(-3, 5, 7); sun.shadow.radius = 5;
    scene.add(card, pile);
    const s = new Shape(), r = .2, x = -W / 2, y = -H / 2;
    s.moveTo(x + r, y); s.lineTo(x + W - r, y); s.quadraticCurveTo(x + W, y, x + W, y + r); s.lineTo(x + W, y + H - r); s.quadraticCurveTo(x + W, y + H, x + W - r, y + H); s.lineTo(x + r, y + H); s.quadraticCurveTo(x, y + H, x, y + H - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const slab = new ExtrudeGeometry(s, { depth: .05, bevelSize: .012, bevelThickness: .012, bevelSegments: 3, curveSegments: 16 }); slab.translate(0, 0, -.025);
    card.add(mesh(slab, [mat("#fbf3e7"), gilt]));
    const slot = i => [-1.2 + (i % 5) * .6, i < 5 ? -.08 : -.67];
    const side = front => print(1400, 860, (g, w, h) => {
      const k = w / W, X = v => (v + W / 2) * k, Y = v => (H / 2 - v) * k;
      const name = (px, at, base) => { const bits = [["Br", "#33463a", ""], ["e", "#b98a3c", "italic "], ["w Pass", "#33463a", ""]].map(([t, c, f]) => { const font = `${f}400 ${px}px "DM Serif Display", serif`; g.font = font; return [t, c, font, g.measureText(t).width]; }); if (at === null) at = (w - bits.reduce((n, q) => n + q[3], 0)) / 2; for (const [t, c, font, wide] of bits) { g.font = font; g.fillStyle = c; g.fillText(t, at, base); at += wide; } };
      g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 76); g.clip();
      g.fillStyle = "#fbf3e7"; g.fillRect(0, 0, w, h); specks(g, w, h, 9000, .05);
      g.strokeStyle = "#c79a4b"; g.lineWidth = 5; g.beginPath(); g.roundRect(36, 36, w - 72, h - 72, 52); g.stroke();
      if (!front) return name(210, null, h / 2 + 66);
      name(158, 108, 226);
      g.font = '500 50px Inter, sans-serif'; g.fillStyle = "#6b4a3a"; g.textAlign = "right"; g.fillText("Ten coffees", w - 112, 222);
      for (let i = 0; i < 10; i++) { // a shallow round pressed into the paper for each coffee
        const [a, b] = slot(i), R = .228 * k;
        g.fillStyle = "#e9dac3"; g.beginPath(); g.arc(X(a), Y(b), R, 0, 7); g.fill();
        g.save(); g.clip(); g.shadowColor = "rgba(75,47,37,.5)"; g.shadowBlur = 16; g.shadowOffsetX = 4; g.shadowOffsetY = 7; g.strokeStyle = "#cdb695"; g.lineWidth = 8; g.beginPath(); g.arc(X(a), Y(b), R + 3, 0, 7); g.stroke(); g.restore();
      }
    });
    for (const front of [true, false]) { const f = mesh(new PlaneGeometry(W, H), new MeshStandardMaterial({ map: side(front), transparent: true, roughness: .82 }), 0, 0, front ? .039 : -.039); f.castShadow = false; if (!front) f.rotation.y = Math.PI; card.add(f); }

    // A coffee from above: gold rim, dark coffee, a leaf poured in milk
    const top = print(320, 320, (g, w) => {
      g.fillStyle = "#6a3f2c"; g.fillRect(0, 0, w, w); g.strokeStyle = "#8d5b3f"; g.lineWidth = 14; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 9, 0, 7); g.stroke();
      g.strokeStyle = "#fbf1e1"; g.lineCap = "round"; g.lineWidth = 21;
      for (let i = 0; i < 4; i++) { const a = 88 - i * 20, yy = 224 - i * 46; g.beginPath(); g.moveTo(160 - a, yy - 30); g.quadraticCurveTo(160, yy + 36, 160 + a, yy - 30); g.stroke(); }
      g.lineWidth = 11; g.beginPath(); g.moveTo(160, 276); g.lineTo(160, 62); g.stroke();
    });
    const rim = new LatheGeometry([[0, -.035], [.2, -.035], [.216, -.022], [.216, .022], [.207, .035], [.194, .035], [.186, .02]].map(q => new Vector2(...q)), 56), drink = new CircleGeometry(.19, 48); drink.rotateX(-Math.PI / 2);
    const coffee = mat("#fff", { map: top, roughness: .42 });
    const cups = Array.from({ length: 10 }, () => { const c = new Group(), d = mesh(drink, coffee, 0, .021, 0); d.castShadow = false; c.add(mesh(rim, gilt), d); scene.add(c); return c; });

    // Soft shade on the plate behind, so nothing looks pasted on
    const blur = print(256, 256, (g, w) => { g.filter = "blur(22px)"; g.fillStyle = "#0d1611"; g.fillRect(56, 56, w - 112, w - 112); });
    const shade = (w, h, o) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: blur, transparent: true, opacity: o, depthWrite: false })); m.renderOrder = -1; scene.add(m); return m; };
    const under = shade(W * 1.62, H * 1.62, .5), foot = shade(.95, .62, .6);

    const q = new Quaternion(), face = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2), flip = new Quaternion(), ax = new Vector3(1, 0, .35).normalize(), home = new Vector3(), from = new Vector3();
    let drag = null, extra = 0;
    on(el, "pointerdown", e => { drag = { x: e.clientX, from: extra }; el.setPointerCapture(e.pointerId); });
    on(el, "pointermove", e => { const b = box.getBoundingClientRect(); mouse.x = (e.clientX - b.left) / b.width * 2 - 1; mouse.y = (e.clientY - b.top) / b.height * 2 - 1; if (drag) extra = drag.from + (e.clientX - drag.x) / 110; });
    on(el, "pointerup", () => (drag = null)); on(el, "pointercancel", () => (drag = null)); on(el, "pointerleave", () => (mouse.x = mouse.y = 0));
    const LONG = 17, look = { x: 0, y: 0 };
    return {
      cam, can: {},
      size(w, h) { cam.aspect = w / h; const d = Math.max(2.75, 5.1 / cam.aspect) / (2 * Math.tan(8.5 * Math.PI / 180)) + .4; cam.position.set(0, 0, d); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); },
      step(dt, time, still) {
        const t = still ? 11 : time % LONG, ease = Math.min(1, dt * 5);
        look.x += (mouse.x - look.x) * ease; look.y += (mouse.y - look.y) * ease;
        if (!drag) extra += (Math.round(extra / (Math.PI * 2)) * Math.PI * 2 - extra) * Math.min(1, dt * 2.5);
        const spin = still ? 0 : smooth((t - 11.5) / 1.8) * Math.PI * 2, turn = -.15 + look.x * .16 + Math.sin(time * .5) * .05 + spin + extra; // full: it turns round once, and the coffees hop back
        card.rotation.set(-.13 + look.y * .1 + Math.sin(time * .7) * .025, turn, .035);
        card.position.set(LEFT, Math.sin(time * .9) * .03, 0);
        card.updateMatrix();
        under.position.set(LEFT + .1, -.16, -1); under.scale.x = Math.max(.12, Math.abs(Math.cos(turn)));
        pile.position.set(1.95, -.62, .1); pile.rotation.set(.5, 0, -.03); pile.updateMatrix();
        foot.position.set(2.04, -.74, -.5); let waiting = 0;
        cups.forEach((c, i) => {
          const land = still ? 1 : t < 12 ? smooth((t - 1.2 - i * .85) / .95) : 1 - smooth((t - 13.6 - (9 - i) * .16) / .8);
          waiting += 1 - land;
          const [u, v] = slot(i); home.set(u, v, .05).applyMatrix4(card.matrix);
          from.set(Math.sin(i * 2.3) * .018, (9 - i) * .074, 0).applyMatrix4(pile.matrix);
          c.position.lerpVectors(from, home, land); const arc = Math.sin(land * Math.PI); c.position.z += arc * .8; c.position.y += arc * .3;
          q.copy(card.quaternion).multiply(face);
          c.quaternion.slerpQuaternions(pile.quaternion, q, land);
          if (land > 0 && land < 1) c.quaternion.premultiply(flip.setFromAxisAngle(ax, land * Math.PI * 2));
        });
        foot.material.opacity = .6 * Math.min(1, waiting / 2);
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

  /* ---------- Feedback: a paper plane and a letter box ---------- */
  function post() {
    const cam = new PerspectiveCamera(12, 1, .1, 60), green = mat("#4f6a4c", { roughness: .5 }), deep = mat("#3b523b", { roughness: .55 }), gold = brass(.35), pillar = new Group();
    sun.position.set(-4, 6, 8); sun.intensity = 2.1; scene.add(pillar);
    const turned = (pts, m) => pillar.add(mesh(new LatheGeometry(pts.map(q => new Vector2(...q)), 72), m));
    // A slim pillar on a stepped foot, two brass bands, and a round dome
    turned([[0, 0], [.58, 0], [.6, .03], [.6, .13], [.57, .16], [.52, .18], [.5, .26], [.45, .3]], deep);
    turned([[.45, .28], [.45, 2.08]], green);
    for (const y of [.36, 1.98]) turned([[.45, y - .03], [.475, y - .02], [.475, y + .02], [.45, y + .03]], gold);
    turned([[.45, 2.04], [.57, 2.07], [.59, 2.1], [.59, 2.16], [.56, 2.19]], deep);
    turned([[.56, 2.18], [.54, 2.28], [.47, 2.39], [.35, 2.48], [.2, 2.535], [0, 2.55]], green);
    turned([[0, 2.53], [.06, 2.54], [.045, 2.59], [.08, 2.64], [.085, 2.68], [.05, 2.73], [0, 2.745]], gold);
    // A brass mouth with a flap that swings when a note goes in, and a label under it
    const mouth = mesh(new RoundedBoxGeometry(.6, .2, .1, 4, .045), gold, 0, 1.66, .44), gap = mesh(new BoxGeometry(.46, .09, .02), mat("#1d1712"), 0, 1.66, .486), flap = new Group();
    flap.position.set(0, 1.705, .5); flap.add(mesh(new BoxGeometry(.45, .085, .012), gold, 0, -.043, 0));
    const sign = mesh(new PlaneGeometry(.62, .62), mat("#fff", { roughness: .85, map: print(496, 496, (g, w, h) => {
      g.fillStyle = "#fbf3e7"; g.fillRect(0, 0, w, h); g.strokeStyle = "#c79a4b"; g.lineWidth = 7; g.strokeRect(20, 20, w - 40, h - 40);
      g.textAlign = "center"; g.fillStyle = "#3b2a21"; g.font = '400 116px "DM Serif Display", serif'; g.fillText("Drop us", w / 2, 222); g.fillText("a line", w / 2, 340);
    }) }), 0, 1.06, .462);
    pillar.add(mouth, gap, flap, sign);
    const floor = mesh(new PlaneGeometry(14, 8), new ShadowMaterial({ opacity: .18 })); floor.rotation.x = -Math.PI / 2; floor.castShadow = false; scene.add(floor);
    // The plane: one sheet, folded
    const P = { n: [0, 0, .62], l: [-.44, .1, -.46], a: [-.07, .08, -.46], k: [0, -.17, -.42], b: [.07, .08, -.46], r: [.44, .1, -.46] };
    const sheet = new BufferGeometry(); sheet.setAttribute("position", new Float32BufferAttribute(["n", "l", "a", "n", "a", "k", "n", "k", "b", "n", "b", "r"].flatMap(i => P[i]), 3)); sheet.computeVertexNormals();
    const plane = mesh(sheet, mat("#fffdf8", { side: DoubleSide, roughness: .8, emissive: "#fff4e0", emissiveIntensity: .28 })); scene.add(plane);
    const dot = new SphereGeometry(.022, 8, 6), ink = new MeshBasicMaterial({ color: "#6b4637" }), trail = Array.from({ length: 30 }, () => { const d = new Mesh(dot, ink); scene.add(d); return d; });
    let path, side = 1, t = 2, quick = false;
    const at = new Vector3(), ahead = new Vector3(), LONG = 5.2, WAIT = 1.6;
    on(el, "pointerdown", () => { if (t > LONG) { t = 0; wake(); } });
    return {
      cam, can: { send() { t = 0; quick = true; wake(); } },
      size(w, h) {
        cam.aspect = w / h;
        const tall = 3.3, d = tall / (2 * Math.tan(6 * Math.PI / 180)); cam.position.set(0, 2.5, d); cam.lookAt(0, 1.36, 0); cam.updateProjectionMatrix();
        side = tall * cam.aspect / 2; Object.assign(sun.shadow.camera, { left: -side - 1, right: side + 1 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.mapSize.set(2048, 1024); const x = side - 1.2; pillar.position.x = x; pillar.rotation.y = -.28;
        const loop = Math.min(.62, side * .28), cx = Math.max(-side * .35, x - 2.5);
        const ring = [0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * Math.PI / 2; return new Vector3(cx + Math.cos(a) * loop + i * .1, 1.55 + Math.sin(a) * loop, .5 - i * .06); });
        path = new CatmullRomCurve3([new Vector3(cx - loop * 1.9, -.7, 1), new Vector3(cx - loop * 1.15, .35, .8), ...ring, new Vector3((cx + x) / 2 + .1, 1.75, 1.2), new Vector3(x - .62, 1.86, 1.25), new Vector3(x - .15, 1.66, .5)], false, "centripetal");
      },
      step(dt, time, still) {
        t += dt * (quick ? 1.25 : 1);
        if (t > LONG + WAIT) { t = 0; quick = false; }
        const p = still ? .44 : clamp(t / LONG), e = p * (1.25 - .25 * p), end = smooth((p - .92) / .07);
        path.getPointAt(clamp(e), at); path.getPointAt(clamp(e + .012), ahead); if (e > .985) path.getPointAt(1, ahead).add(new Vector3(.02, -.03, -.1));
        plane.position.copy(at); plane.lookAt(ahead); plane.rotateZ(Math.sin(p * 11) * .35);
        plane.scale.setScalar(Math.max(.001, .95 - end * .95)); plane.visible = p < 1;
        trail.forEach((d, i) => { const b = e - .03 - i * .016; d.visible = b > 0 && p < 1; if (d.visible) { path.getPointAt(b, d.position); d.scale.setScalar((1 - i / 30) * (1 - end)); } });
        // The box gives a little hop when a note lands
        const hop = still ? 0 : Math.max(0, 1 - Math.abs(t - LONG - .16) / .22);
        flap.rotation.x = still ? 0 : -Math.max(0, Math.sin(clamp((t - LONG + .35) / .75) * Math.PI)) * 1.1;
        pillar.scale.set(1 + hop * .035, 1 - hop * .045, 1 + hop * .035);
      }
    };
  }

  /* ---------- For cafe owners: the bell on the counter ---------- */
  function bell() {
    const cam = new PerspectiveCamera(22, 1, .1, 60), all = new Group(), top = new Group(), gold = brass(.24);
    gold.side = DoubleSide; sun.position.set(-3, 6, 5); scene.add(all); all.add(top);
    const turned = (pts, m, to) => to.add(mesh(new LatheGeometry(pts.map(q => new Vector2(...q)), 72), m));
    turned([[0, 0], [1.16, 0], [1.2, .05], [1.2, .17], [1.12, .24], [0, .24]], mat("#8a5b43", { roughness: .55 }), all);
    turned([[.2, .24], [.2, .44], [0, .44]], gold, all);
    turned([[1.06, .4], [1.09, .42], [1.07, .5], [.99, .68], [.83, .9], [.6, 1.07], [.34, 1.16], [.14, 1.19], [0, 1.19]], gold, top);
    turned([[.11, 1.16], [.11, 1.27], [0, 1.27]], gold, top);
    const knob = new Group(); turned([[0, 1.25], [.06, 1.25], [.06, 1.36], [.2, 1.39], [.22, 1.43], [.16, 1.49], [0, 1.51]], gold, knob); all.add(knob);
    const floor = mesh(new PlaneGeometry(12, 12), new ShadowMaterial({ opacity: .32 })); floor.rotation.x = -Math.PI / 2; floor.castShadow = false; scene.add(floor);
    // Two thin rings of sound
    const waves = [0, 1].map(() => { const m = new Mesh(new LatheGeometry([new Vector2(1, 0), new Vector2(1.014, 0)], 90), new MeshBasicMaterial({ color: "#f0d9ae", transparent: true, opacity: 0, side: DoubleSide, depthWrite: false })); scene.add(m); return m; });
    let since = 9;
    const ring = () => { since = 0; if (more.onRing) more.onRing(); wake(); };
    on(el, "click", ring);
    return {
      cam, can: { ring },
      size(w, h) { cam.aspect = w / h; const d = Math.max(2.5, 3.1 / cam.aspect) / (2 * Math.tan(11 * Math.PI / 180)); cam.position.set(0, .7 + d * .36, d * .93); cam.lookAt(0, .68, 0); cam.updateProjectionMatrix(); },
      step(dt, time, still) {
        since = still ? 9 : since + dt;
        const fade = Math.exp(-since * 2.2);
        knob.position.y = since < .22 ? -.085 * Math.sin(since / .22 * Math.PI) : 0;
        top.rotation.set(Math.sin(since * 34) * .035 * fade, 0, Math.cos(since * 31) * .04 * fade - (since > 8 ? 0 : .04 * fade));
        all.rotation.y = Math.sin(time * .4) * .2;
        waves.forEach((m, i) => { const q = clamp((since - i * .2) / 1.1); m.scale.setScalar(1.05 + q * .75); m.position.y = .85; m.material.opacity = q > 0 && q < 1 ? (1 - q) * .55 : 0; });
      }
    };
  }
}
