// The pop-up book in "Where are you looking?". Every city is a page: turn it, and its
// landmark, its trees and a small cafe fold up out of the paper. Built as its own file
// (js/vendor/crema-pop.js) and fetched only when the section is close to the screen.
import {
  ACESFilmicToneMapping, AmbientLight, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, ConeGeometry, CylinderGeometry,
  DirectionalLight, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera,
  PlaneGeometry, PointLight, RepeatWrapping, Scene, Shape, SphereGeometry, SRGBColorSpace, TubeGeometry, Vector3, WebGLRenderer
} from "three";

const W = 3.45, D = 4.3, FLAT = -Math.PI / 2; // half the open book, and how deep it is
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = x => ((x = clamp(x)), x * x * (3 - 2 * x));
// Paper standing up: a little too far, then back
const spring = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-5.2 * x) * Math.cos(8.4 * x) * (1 - x));
// How high the paper lies at x: it dips into the spine
const lie = x => .07 + .2 * (1 - Math.exp(-Math.abs(x) * 5.5)) * (1 - Math.abs(x) / W * .32);
const mix = (a, b, t) => "#" + new Color(a).lerp(new Color(b), t).getHexString();

function canvas(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
// Loose grains, so flat colour looks like paper
function grains(g, w, h, n, dark = "60,38,26", light = "255,250,240") {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${i % 2 ? dark : light},${(Math.random() * .13).toFixed(3)})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.6, 1 + Math.random() * 1.6);
  }
}

export function open(el, { monument, far, roast, count, night = false, calm = false, onCity }) {
  const gl = new WebGLRenderer({ canvas: el, antialias: true, alpha: true, powerPreference: "low-power" });
  let ratio = Math.min(2, devicePixelRatio || 1), slow = .016, frames = 0;
  gl.setPixelRatio(ratio);
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = PCFShadowMap;
  gl.toneMapping = ACESFilmicToneMapping;
  const scene = new Scene(), cam = new PerspectiveCamera(27, 1, .1, 60), book = new Group();
  scene.add(book);

  /* ---------- Light ---------- */
  const sky = new HemisphereLight("#fff3e2", "#7a5640", 1.5), all = new AmbientLight("#ffe9d2", .3), sun = new DirectionalLight("#ffe2bd", 3.4), glow = new PointLight("#ffbd76", 0, 5, 1.6);
  sun.position.set(4.6, 7.4, 5.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
  glow.position.set(-1.1, .9, 1.75);
  scene.add(sky, all, sun);
  book.add(glow);

  /* ---------- Paper ---------- */
  const paperTex = canvas(512, 512, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); grains(g, w, h, 26000); });
  paperTex.wrapS = paperTex.wrapT = RepeatWrapping;
  const mats = new Map();
  const paper = (color, more) => { const k = color + JSON.stringify(more || 0); if (!mats.has(k)) mats.set(k, new MeshStandardMaterial({ color, map: paperTex, roughness: .94, ...more })); return mats.get(k); };
  const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; };

  /* ---------- The book ---------- */
  const cover = mesh(new BoxGeometry(W * 2 + .34, .07, D + .3), paper("#55352a"), 0, .0, 0);
  book.add(cover);
  function leaf(side, tone) {
    const s = new Shape(), n = 26;
    s.moveTo(0, .03);
    for (let i = 0; i <= n; i++) { const x = (i / n) ** 1.7 * W; s.lineTo(side * x, lie(x)); }
    s.lineTo(side * W, .03);
    const g = new ExtrudeGeometry(s, { depth: D, bevelEnabled: false, curveSegments: 4 });
    g.translate(0, 0, -D / 2);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .3, uv.getY(i) * .3);
    return mesh(g, paper(tone, { side: DoubleSide }));
  }
  const PAGE = "#f4e6cf";
  book.add(leaf(-1, PAGE), leaf(1, PAGE));
  // The edges of the pages underneath
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) book.add(mesh(new BoxGeometry(.012, .014, D - .02), paper("#cdb594"), s * (W + .004), .065 + i * .045, 0, false));
  const ribbon = mesh(new BoxGeometry(.16, .012, .8), paper("#8d4a4f"), .5, .045, D / 2 + .36);
  ribbon.rotation.y = .1;
  book.add(ribbon);

  // The page that turns between two cities
  const turnGeo = new PlaneGeometry(W, D - .04, 28, 1); turnGeo.rotateX(FLAT); turnGeo.translate(W / 2, 0, 0);
  const turnX = Float32Array.from({ length: turnGeo.attributes.position.count }, (_, i) => turnGeo.attributes.position.getX(i));
  const turning = mesh(turnGeo, paper(PAGE, { side: DoubleSide }));
  turning.visible = false;
  book.add(turning);
  function bend(p) { // 0 lies on the right, 1 on the left; the free edge goes first
    const pos = turnGeo.attributes.position, steps = 28, at = [[0, .1]];
    const spine = Math.PI * smooth(p * 1.4 - .4), edge = Math.PI * smooth(p * 1.4);
    let x = 0, y = .1;
    for (let i = 1; i <= steps; i++) { const a = spine + (edge - spine) * (i / steps); x += Math.cos(a) * W / steps; y += Math.sin(a) * W / steps; at.push([x, Math.max(y, lie(x) + .012)]); }
    for (let i = 0; i < pos.count; i++) { const k = Math.round(turnX[i] / W * steps); pos.setX(i, at[k][0]); pos.setY(i, at[k][1]); }
    pos.needsUpdate = true;
    turnGeo.computeVertexNormals();
  }

  /* ---------- Things cut out of paper ---------- */
  const textures = new Map();
  // An SVG drawing as a texture, with the colours of one city
  function cut(key, w, h, css, inner) {
    if (!textures.has(key)) textures.set(key, new Promise((done, no) => {
      const img = new Image();
      img.onload = () => done(canvas(w * 5, h * 5, (g, cw, ch) => { g.drawImage(img, 0, 0, cw, ch); g.globalCompositeOperation = "source-atop"; grains(g, cw, ch, 30000); }));
      img.onerror = no;
      img.src = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 5}" height="${h * 5}"><style>${css}</style>${inner}</svg>`);
    }));
    return textures.get(key);
  }
  // It stands on its bottom edge: a few sheets glued together, so it has some thickness
  function stand(tex, w, h, z, { x = 0, sheets = 4, back = "#fbf1df", lit } = {}) {
    const fold = new Group(), geo = new PlaneGeometry(w, h);
    geo.translate(0, h / 2, 0);
    for (let i = 0; i < sheets; i++) {
      const front = i === sheets - 1;
      const m = mesh(geo, new MeshStandardMaterial({ map: front ? tex : null, alphaMap: null, color: front ? "#fff" : back, alphaTest: .5, roughness: .95, side: DoubleSide, ...(front && lit ? { emissiveMap: lit, emissive: "#ffb765", emissiveIntensity: 0 } : {}) }), 0, 0, (i - sheets) * .014, front);
      if (!front) m.material.onBeforeCompile = s => { s.uniforms.cutMap = { value: tex }; s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D cutMap;varying vec2 vCut;").replace("#include <alphatest_fragment>", "if(texture2D(cutMap,vCut).a<.5)discard;"); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vCut;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCut=uv;"); };
      fold.add(m);
      if (front && lit) fold.userData.lit = m.material;
    }
    fold.position.set(x, 0, z);
    return fold;
  }
  const stripes = (a, b) => canvas(512, 128, (g, w, h) => {
    const n = 10, s = w / n;
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.beginPath(); g.rect(i * s, 0, s, h - s / 2); g.arc(i * s + s / 2, h - s / 2, s / 2, 0, 7); g.fill(); }
    g.globalCompositeOperation = "source-atop"; grains(g, w, h, 6000);
  });

  // The cafe on the corner
  function cafe(tone) {
    const g = new Group(), w = 1.75, h = 1.12, d = .72, wall = "#f3dfc3";
    g.add(mesh(new BoxGeometry(w, h, d), paper(wall), 0, h / 2, 0));
    g.add(mesh(new BoxGeometry(w + .12, .07, d + .12), paper(mix(tone, "#2b1d16", .25)), 0, h + .03, 0));
    const glass = new MeshStandardMaterial({ color: "#ffd9a0", emissive: "#ffa64d", emissiveIntensity: .35, roughness: .5 });
    const frame = paper(mix(tone, "#2b1d16", .35));
    g.add(mesh(new BoxGeometry(.98, .56, .03), frame, -.27, .47, d / 2 + .006), mesh(new BoxGeometry(.9, .48, .03), glass, -.27, .47, d / 2 + .014, false));
    for (const x of [-.42, -.12]) g.add(mesh(new BoxGeometry(.025, .48, .02), frame, x, .47, d / 2 + .034, false));
    g.add(mesh(new BoxGeometry(.42, .76, .03), frame, .53, .38, d / 2 + .006), mesh(new BoxGeometry(.3, .44, .03), glass, .53, .48, d / 2 + .014, false));
    const aw = new PlaneGeometry(w + .1, .46), shade = mesh(aw, new MeshStandardMaterial({ map: stripes("#fbf1df", tone), alphaTest: .5, side: DoubleSide, roughness: .95 }), 0, .88, d / 2 + .18);
    shade.rotation.x = -.95;
    g.add(shade);
    // The sign on the roof
    const sign = new Group(), ink = mix(tone, "#2b1d16", .35);
    const face = canvas(640, 200, (c, cw, ch) => { c.fillStyle = "#fbf1df"; c.fillRect(0, 0, cw, ch); c.strokeStyle = ink; c.lineWidth = 7; c.strokeRect(14, 14, cw - 28, ch - 28); c.fillStyle = ink; c.font = '400 128px "DM Serif Display", serif'; c.textAlign = "center"; c.fillText("Crema", cw / 2, 142); grains(c, cw, ch, 9000); });
    sign.add(mesh(new BoxGeometry(1.06, .33, .05), [frame, frame, frame, frame, new MeshStandardMaterial({ map: face, roughness: .95 }), frame], 0, .27, 0));
    for (const x of [-.36, .36]) sign.add(mesh(new CylinderGeometry(.018, .018, .14, 8), frame, x, .07, 0));
    sign.position.set(-.1, h + .06, .16);
    g.add(sign);
    g.userData = { glass, sign };
    return g;
  }
  function table(tone) {
    const g = new Group(), wood = paper("#7a5240");
    g.add(mesh(new CylinderGeometry(.2, .2, .03, 24), paper("#fbf1df"), 0, .27, 0), mesh(new CylinderGeometry(.018, .018, .98, 8), wood, 0, .49, 0), mesh(new CylinderGeometry(.1, .11, .02, 18), wood, 0, .01, 0));
    const t = canvas(512, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#fbf1df" : tone; c.fillRect(i * w / 8, 0, w / 8 + 1, h); } grains(c, w, h, 5000); });
    g.add(mesh(new ConeGeometry(.44, .22, 8, 1, true), new MeshStandardMaterial({ map: t, roughness: .95, side: DoubleSide, flatShading: true }), 0, 1.0, 0));
    for (const s of [-1, 1]) g.add(mesh(new CylinderGeometry(.085, .07, .17, 16), wood, s * .33, .085, .04));
    g.add(mesh(new CylinderGeometry(.04, .028, .05, 14), paper("#fff8ec"), .07, .31, .06));
    return g;
  }
  function tree(h, tone, palm) {
    const g = new Group(), trunk = paper("#8a6249");
    if (palm) {
      const curve = new CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(.05, h * .45, 0), new Vector3(.17, h, 0)]);
      g.add(mesh(new TubeGeometry(curve, 12, .035, 8), trunk));
      for (let i = 0; i < 8; i++) {
        const s = new Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.3, .17, .62, -.03); s.quadraticCurveTo(.3, .0, 0, 0);
        const l = new ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }); l.translate(0, 0, -.025);
        const m = mesh(l, paper(i % 2 ? tone : mix(tone, "#e9e3c8", .18))); m.position.set(.17, h, 0); m.rotation.set(0, i * Math.PI / 4, -.28 + (i % 3) * .12, "YXZ"); g.add(m);
      }
      return g;
    }
    g.add(mesh(new CylinderGeometry(.03, .045, h * .5, 10), trunk, 0, h * .25, 0));
    // Three round sheets slotted together
    for (let i = 0; i < 3; i++) for (const [x, y, r] of [[0, .68, .3], [-.17, .52, .22], [.17, .54, .21]]) {
      const c = new CircleGeometry(r * h, 30), m = mesh(c, paper(i === 1 ? mix(tone, "#e9e3c8", .16) : tone, { side: DoubleSide }), 0, h * y, 0);
      m.rotation.y = i * Math.PI / 3 - .2; m.translateX(x * h); g.add(m);
    }
    return g;
  }
  const RIDES = {
    auto: '<path fill="#3f5a3c" d="M14 44V27q2-15 20-16h36q10 0 15 13l7 18v10H14Z"/><path fill="#f3dfc3" d="M14 27q2-15 20-16h36q10 0 15 13H14Z"/><path fill="#fbf1df" d="M70 27h13l6 15H70Z"/><path fill="#2b1d16" d="M28 28h34v17H28Z" opacity=".55"/><path fill="#d7b58a" d="M88 45h7v5h-7Z"/>',
    taxi: '<path fill="#2b1d16" d="M6 50V38q1-5 8-6l16-3 12-13q3-3 8-3h20q5 0 8 4l10 13 14 3q6 2 6 8v9Z"/><path fill="#e9c98f" d="M30 29l12-13q3-3 8-3h20q5 0 8 4l10 13Z"/><path fill="#fbf1df" d="M38 28l8-9h12v9ZM62 19h9q3 0 5 3l5 6H62Z"/><path fill="#e9c98f" d="M50 8h14v5H50Z"/><path fill="#fbf1df" d="M102 38h6v5h-6Z"/>',
    scooter: '<path fill="#b9666a" d="M18 44q0-14 14-14h16q4 12 14 12h8l6-26h7l7 26q6 2 6 10H62q-10 0-16-6H18Z"/><path fill="#2b1d16" d="M24 24h28v6H24ZM72 12h16v4H72Z"/><path fill="#fbf1df" d="M84 20h7v7h-7Z"/>'
  };
  const wheel = (x, y = 50, r = 8.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2b1d16"/><circle cx="${x}" cy="${y}" r="${r * .45}" fill="#d7c3a5"/>`;
  const RIDE = { Mumbai: "taxi", Kolkata: "taxi", Goa: "scooter", Pune: "scooter" }, PALMS = ["Goa", "Mumbai", "Chennai"];
  const AXLES = { auto: [26, 82], taxi: [28, 90], scooter: [30, 92] };

  /* ---------- One city ---------- */
  async function build(city) {
    const tone = roast(city), g = new Group(), parts = [], leafy = mix(tone, "#55703f", .9);
    const a = mix(tone, "#fbe6d2", .62), b = mix(tone, "#f3d9c4", .38), c = mix(tone, "#f3d9c4", .12), d = mix(tone, "#1c1310", .34);
    const css = `.a{fill:${a}}.b{fill:${b}}.c{fill:${c}}.d{fill:${d}}.w{fill:#ffdca6}.l,.k{fill:none;stroke:${a};stroke-width:.7}.k{stroke:${d};stroke-width:.5;opacity:.75}.beam{fill:none;stroke:${b};stroke-linejoin:round}.beam.a{stroke:${a}}.beam.c{stroke:${c}}.leaf{fill:${leafy}}.leaf.lit{fill:${mix(leafy, "#e9e3c8", .2)}}.trunk{fill:${c}}.water{fill:${mix(tone, "#1c1310", .2)}}`;
    const dark = css.replace(/#[0-9a-f]{6}/g, "#000000").replace(".w{fill:#000000}", ".w{fill:#ffffff}");
    const ride = RIDE[city] || "auto", art = monument(city);
    const [main, lit, back, car] = await Promise.all([
      cut("m" + city, 300, 140, css, art), cut("w" + city, 300, 140, dark, art),
      cut("far" + city, 300, 130, `path{fill:${mix(tone, "#f6e3cb", .66)}}`, far(city)),
      cut("ride-" + ride, 114, 60, "", RIDES[ride] + AXLES[ride].map(x => wheel(x)).join(""))
    ]);
    // when: how long after the page lands it starts to rise
    const add = (o, when, x, z, hinge = 1) => { const f = new Group(); f.position.set(x, lie(x), z); o.position.set(0, 0, 0); f.add(o); g.add(f); parts.push({ f, when, hinge }); return o; };
    const disc = new Group(); disc.add(mesh(new CylinderGeometry(1.12, 1.12, .03, 64).rotateX(Math.PI / 2), paper("#fbf1df"), 0, 1.5, 0), mesh(new CylinderGeometry(.98, .98, .035, 64).rotateX(Math.PI / 2), paper(mix(tone, "#f2cfa4", .72)), 0, 1.5, .012));
    add(disc, .0, 1.15, -1.85);
    add(stand(back, 6.3, 2.5, 0, { sheets: 2 }), .1, 0, -1.5);
    const land = add(stand(main, 5.5, 2.57, 0, { lit }), .24, 0, -.78);
    const palm = PALMS.includes(city);
    add(tree(1.15, leafy, palm), .46, -2.95, -.2); add(tree(.86, leafy, palm), .54, -2.45, .2); add(tree(1.25, leafy, palm), .5, 2.95, -.15); add(tree(.8, leafy, palm), .6, 2.5, .25);
    const shop = add(cafe(tone), .62, -1.15, .5);
    add(table(tone), .84, .35, .78); add(table(tone), .94, 1.4, .62);
    // Lights strung from the cafe to a lamp post
    const wire = new Group(), A = new Vector3(-.35, 1.24, .1), B = new Vector3(2.15, 1.3, .1), pts = Array.from({ length: 15 }, (_, i) => { const t = i / 14; return new Vector3().lerpVectors(A, B, t).setY(A.y + (B.y - A.y) * t - Math.sin(Math.PI * t) * .2); });
    const bulb = new MeshStandardMaterial({ color: "#ffe2b0", emissive: "#ffb765", emissiveIntensity: .8 });
    wire.add(mesh(new TubeGeometry(new CatmullRomCurve3(pts), 30, .007, 5), paper("#4b2f25")), mesh(new CylinderGeometry(.022, .03, 1.34, 10), paper("#4b2f25"), 2.15, .67, .1));
    pts.slice(1, -1).forEach(p => wire.add(mesh(new SphereGeometry(.036, 12, 10), bulb, p.x, p.y - .04, p.z, false)));
    add(wire, .78, 0, .1);
    const rider = new Group(); rider.add(stand(car, 1.06, .56, 0, { sheets: 5 }));
    rider.children[0].position.y = .02; rider.position.x = 1.5;
    const road = add(rider, 1.0, 0, 1.3);
    // The name, printed on the page
    const words = canvas(1400, 260, (x, w, h) => {
      x.fillStyle = mix(tone, "#2b1d16", .45); x.textBaseline = "alphabetic";
      x.font = '400 168px "DM Serif Display", "Playfair Display", serif'; x.fillText(city, 20, 176);
      const n = count(city), wide = x.measureText(city).width;
      x.font = '500 54px Inter, sans-serif'; x.fillStyle = "#6d4c3c"; x.textAlign = "right"; if (n && wide < 860) x.fillText(n, w - 24, 172);
    });
    const name = mesh(new PlaneGeometry(6.1, 1.13), new MeshStandardMaterial({ map: words, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4 }), 0, .285, 1.72, false);
    name.rotation.x = FLAT;
    g.add(name);
    g.userData = { parts, name, land, glass: shop.userData.glass, sign: shop.userData.sign, bulb, road };
    return g;
  }
  const cities = new Map(), city = c => { if (!cities.has(c)) cities.set(c, build(c)); return cities.get(c); };

  /* ---------- Moving ---------- */
  let now = null, next = null, want = null, t = 0, stage = "", dark = night ? 1 : 0, toDark = dark, last = 0, seen = false, busy = false, off = false, still = calm, time = 0;
  let aim = { x: 0, y: 0 }, lean = { x: 0, y: 0 }, drag = null, twist = 0, pull = 0;
  const UP = 2.3, DOWN = .55, TURN = .95;
  // p goes from 0 (folded flat) to UP (everything standing)
  function rise(g, s, down) {
    for (const { f, when } of g.userData.parts) {
      const x = down ? 1 - smooth(s / DOWN - when * .25) : spring((s - when) / 1.15);
      f.visible = x > .02;
      f.rotation.x = FLAT * (1 - x);
      f.scale.set(1, Math.max(.02, x > 1 ? 1 : .35 + .65 * x), 1);
    }
    g.userData.name.material.opacity = down ? clamp(1 - s / .3) : clamp((s - .1) * 2);
  }
  function light() {
    const k = dark;
    sky.intensity = 1.5 - k * .95; all.intensity = .3 - k * .1; sun.intensity = 3.4 - k * 2.5;
    sun.color.set("#ffe2bd").lerp(new Color("#a9a4c9"), k);
    glow.intensity = (.8 + k * 7) * (stage === "turn" ? 0 : stage === "down" ? clamp(1 - t / .3) : stage === "up" ? clamp(t - .6) : 1);
    if (now) { const u = now.userData; u.glass.emissiveIntensity = .35 + k * 1.5; u.bulb.emissiveIntensity = .9 + k * 2.4; u.land.userData.lit.emissiveIntensity = k * 1.5; }
  }
  function view() {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    gl.setSize(w, h, false);
    cam.aspect = w / h;
    // Far enough back that the whole book fits, however narrow the space is
    const far = Math.max(11.6, 17.2 / Math.max(.5, cam.aspect));
    cam.position.set(0, far * .47, far * .9);
    cam.lookAt(0, .78, .05);
    cam.updateProjectionMatrix();
  }
  async function show(c) {
    if (c === want || off) return;
    want = c;
    const g = await city(c).catch(() => null);
    if (off || want !== c || !g) return;
    book.add(g);
    if (still) { if (now && now !== g) now.visible = false; now = g; g.visible = true; rise(g, 9); g.userData.road.position.set(1.7, lie(1.7) - lie(0), 0); light(); draw(); return onCity && onCity(c); }
    next = g; g.visible = now === g;
    if (!now) { now = g; next = null; g.visible = true; stage = "up"; t = 0; onCity && onCity(c); }
    else if (stage !== "down" && stage !== "turn") { stage = "down"; t = 0; }
    wake();
  }
  function step(dt) {
    time += dt;
    t += dt;
    if (stage === "down") {
      rise(now, t, true);
      if (t > DOWN + .12) { stage = "turn"; t = 0; turning.visible = true; onCity && onCity(want); }
    } else if (stage === "turn") {
      const p = clamp(t / TURN);
      bend(p);
      if (p > .5 && next) { now.visible = false; now = next; next = null; now.visible = true; rise(now, 0); light(); }
      if (p >= 1) { turning.visible = false; stage = "up"; t = 0; if (next) { stage = "down"; } }
    } else if (stage === "up") {
      rise(now, t);
      if (t > UP) stage = "";
    }
    if (now) {
      const u = now.userData, x = ((time * .42) % 8.4) - 4.2, edge = clamp((3.15 - Math.abs(x)) * 3);
      u.road.position.x = x; u.road.position.y = lie(x) - lie(0) + Math.abs(Math.sin(time * 9)) * .012;
      u.road.scale.setScalar(Math.max(.001, edge)); u.road.visible = edge > .01;
    }
    dark += (toDark - dark) * Math.min(1, dt * 2.2);
    light();
    lean.x += (aim.x - lean.x) * Math.min(1, dt * 3.4); lean.y += (aim.y - lean.y) * Math.min(1, dt * 3.4);
    if (!drag) twist += -twist * Math.min(1, dt * 2.6);
    book.rotation.y = -.1 + Math.sin(time * .5) * .05 + lean.x * .3 + twist;
    book.rotation.x = lean.y * .08;
    book.position.y = Math.sin(time * .9) * .025;
  }
  const draw = () => { gl.render(scene, cam); };
  function run(ms) {
    if (!seen || document.hidden || off) return void (busy = false);
    const dt = Math.min(.1, (ms - last) / 1000); last = ms;
    // A slower computer gets fewer dots, so the book still moves smoothly
    slow = slow * .95 + dt * .05;
    if (slow > .03 && ratio > 1 && ++frames > 40) { ratio = Math.max(1, ratio - .5); frames = 0; slow = .016; gl.setPixelRatio(ratio); view(); }
    step(dt);
    draw();
    requestAnimationFrame(run);
  }
  function wake() { if (still) { book.rotation.y = -.12; light(); return draw(); } if (!busy && seen && !off) { busy = true; last = performance.now(); requestAnimationFrame(run); } }
  const box = el.parentElement;
  const on = (who, type, f, o) => { who.addEventListener(type, f, o); undo.push(() => who.removeEventListener(type, f, o)); }, undo = [];
  on(box, "pointermove", e => { const r = box.getBoundingClientRect(); if (drag) { twist = clamp(drag.twist + (e.clientX - drag.x) / 190, -1.1, 1.1); drag.moved ||= Math.abs(e.clientX - drag.x) > 6; } else if (e.pointerType === "mouse") aim = { x: (e.clientX - r.left) / r.width * 2 - 1, y: (e.clientY - r.top) / r.height * 2 - 1 }; });
  on(box, "pointerleave", () => { aim = { x: 0, y: 0 }; });
  on(el, "pointerdown", e => { drag = { x: e.clientX, twist, moved: false }; el.setPointerCapture(e.pointerId); });
  const drop = () => { el.dataset.moved = drag && drag.moved ? 1 : ""; drag = null; };
  on(el, "pointerup", drop); on(el, "pointercancel", drop);
  on(document, "visibilitychange", wake);
  const size = new ResizeObserver(() => { view(); draw(); }), eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); });
  size.observe(el); eye.observe(el);
  view();
  return {
    show,
    night(v) { toDark = v ? 1 : 0; if (still) dark = toDark; wake(); },
    close() { off = true; size.disconnect(); eye.disconnect(); undo.forEach(f => f()); gl.dispose(); },
    at(s) { rise(now, s); draw(); } // for checking a moment of it
  };
}
