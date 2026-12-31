/* ==========================================================================
   Crema · stage.js
   The 3D on Crema, made with three.js (js/vendor/three.min.js, loaded after the
   page): one engine that draws every scene, and the cup of coffee they share.
     stage.ready          resolves once 3D can be used, and never if it can't
     stage.view(...)      a scene drawn into a <canvas>, only while it is on screen
     stage.cup(...)       cup, saucer, coffee, steam, beans, and the Crema logo as a biscuit
   Without 3D, or for people who ask for less motion, the drawings stay as they are.
   ========================================================================== */
const stage = (() => {
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dark = () => document.documentElement.dataset.theme === "dark";
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (x, a = 0, b = 1) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x));
  const mix = (a, b, t) => a + (b - a) * t;
  let T, renderer, light;

  /* ==================== The engine ==================== */
  const ready = new Promise(done => {
    if (calm()) return;
    const s = document.createElement("script");
    s.src = "js/vendor/three.min.js";
    s.async = true;
    s.onload = () => {
      try {
        T = window.T3;
        renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
        renderer.setPixelRatio(1);
        renderer.toneMapping = T.NeutralToneMapping;
        renderer.setClearColor(0, 0);
        renderer.setScissorTest(true);
        const room = new T.PMREMGenerator(renderer);
        light = room.fromScene(new T.RoomEnvironment(), 0.04).texture;
        document.documentElement.classList.add("has-3d");
        done();
      } catch (e) {} // no 3D on this device: the drawings stay
    };
    document.head.append(s);
  });

  const views = [];
  let running = false, last = 0, wide = 0, tall = 0;
  const watch = "IntersectionObserver" in window
    ? new IntersectionObserver(seen => {
        seen.forEach(e => (views.find(v => v.canvas === e.target).seen = e.isIntersecting));
        run();
      }, { rootMargin: "80px" })
    : null;

  function run() {
    if (running || document.hidden || !views.some(v => v.seen)) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", run);

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const on = views.filter(v => v.seen);
    if (document.hidden || !on.length) return void (running = false);
    on.forEach(v => draw(v, now / 1000, dt));
    requestAnimationFrame(frame);
  }

  function draw(v, t, dt) {
    const cssW = v.canvas.clientWidth, cssH = v.canvas.clientHeight;
    if (!cssW || !cssH || v.tick(t, dt) === false) return;
    const dpr = Math.min(devicePixelRatio || 1, v.sharp || 1.75);
    const w = Math.round(cssW * dpr), h = Math.round(cssH * dpr);
    if (v.canvas.width !== w || v.canvas.height !== h) {
      v.canvas.width = w;
      v.canvas.height = h;
      v.camera.aspect = w / h;
      v.camera.updateProjectionMatrix();
      if (v.resize) v.resize(cssW, cssH);
    }
    if (w > wide || h > tall) renderer.setSize((wide = Math.max(w, wide)), (tall = Math.max(h, tall)), false);
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    renderer.toneMappingExposure = v.glow || (dark() ? 0.84 : 0.96);
    renderer.render(v.scene, v.camera);
    v.ctx.clearRect(0, 0, w, h);
    v.ctx.drawImage(renderer.domElement, 0, tall - h, w, h, 0, 0, w, h);
    if (v.after) v.after(v.ctx, dpr);
  }

  function view(canvas, { scene, camera, tick, resize, after, glow, sharp }) {
    scene.environment = light;
    const v = { canvas, ctx: canvas.getContext("2d"), scene, camera, tick, resize, after, glow, sharp, seen: !watch };
    views.push(v);
    if (watch) watch.observe(canvas);
    run();
    v.stop = () => {
      views.splice(views.indexOf(v), 1);
      if (watch) watch.unobserve(canvas);
    };
    return v;
  }

  /* ==================== Pictures drawn for the surfaces ==================== */
  const HEART = "M24 31.5c-4.6-3-7.2-5.7-7.2-8.7a3.7 3.7 0 0 1 7.2-1.2 3.7 3.7 0 0 1 7.2 1.2c0 3-2.6 5.7-7.2 8.7Z"; // from the logo
  function picture(size, paint) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    paint(c.getContext("2d"), size);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  // The top of a coffee: crema that isn't quite even, and a heart poured by hand
  const coffeeTop = heart => picture(512, (g, s) => {
    const r = s / 2;
    const base = g.createRadialGradient(r, r, r * 0.1, r, r, r);
    base.addColorStop(0, "#a8764c");
    base.addColorStop(0.72, "#8a5a38");
    base.addColorStop(1, "#4a2c1c");
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) {
      const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * r * 0.95;
      g.fillStyle = `rgb(${Math.random() > 0.5 ? "216 170 124" : "72 42 26"} / ${Math.random() * 0.16})`;
      g.beginPath();
      g.ellipse(r + Math.cos(a) * d, r + Math.sin(a) * d, 2 + Math.random() * 16, 1 + Math.random() * 4, a + 1.57, 0, 6.28);
      g.fill();
    }
    if (!heart) return;
    g.lineJoin = "round";
    [[13.2, "#c99b70"], [11.6, "#f3e4cf"], [8.2, "#a8764c"], [7, "#f7ecdc"]].forEach(([k, colour]) => {
      g.save();
      g.translate(r, r * 1.02);
      g.scale(k, k);
      g.rotate(-0.06);
      g.translate(-24, -25);
      g.fillStyle = colour;
      g.fill(new Path2D(HEART));
      g.restore();
    });
  });
  // The face of the biscuit: the Crema logo, exactly as it is in the menu bar
  const logoFace = () => picture(512, (g, s) => {
    g.scale(s / 46, s / 46);
    g.translate(-1, -1);
    const disc = (r, fill, line, w) => {
      g.beginPath();
      g.arc(24, 24, r, 0, 6.3);
      if (fill) (g.fillStyle = fill), g.fill();
      if (line) (g.strokeStyle = line), (g.lineWidth = w), g.stroke();
    };
    g.fillStyle = "#efe5d6";
    g.fillRect(0, 0, 48, 48);
    disc(22.4, null, "#d9bf9f", 1.5);
    disc(17, "#fcfaf6", "#e8ddcf", 1);
    disc(13.5, "#6f4e37");
    disc(12, "#b07d52");
    g.fillStyle = "#f7f1e8";
    g.fill(new Path2D(HEART));
  });
  const softSpot = () => picture(128, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
    r.addColorStop(0, "rgb(30 16 10 / .6)");
    r.addColorStop(0.55, "rgb(30 16 10 / .22)");
    r.addColorStop(1, "rgb(30 16 10 / 0)");
    g.fillStyle = r;
    g.fillRect(0, 0, s, s);
  });

  /* ==================== Shapes ==================== */
  const curve = (points, n = 90) => new T.SplineCurve(points.map(([x, y]) => new T.Vector2(x, y))).getPoints(n);
  const OUTSIDE = [[0.001, 0], [0.4, 0], [0.47, 0.03], [0.47, 0.09], [0.6, 0.17], [0.8, 0.4], [0.93, 0.72], [1, 1.12]];
  const INSIDE = [[0.985, 1.165], [0.945, 1.13], [0.88, 0.74], [0.75, 0.43], [0.54, 0.24], [0.001, 0.17]];
  // How wide the coffee is when it reaches a height
  function widthAt(y) {
    for (let i = 1; i < INSIDE.length; i++) {
      const [x1, y1] = INSIDE[i - 1], [x2, y2] = INSIDE[i];
      if (y <= y1 && y >= y2) return mix(x2, x1, (y - y2) / (y1 - y2));
    }
    return 0.5;
  }
  function beanShape() {
    const g = new T.SphereGeometry(1, 28, 20), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const seam = y + Math.sin(x * 2.4) * 0.12;
      const flat = z > 0 ? 0.62 : 1;
      z = z * flat - (z > 0 ? Math.exp(-((seam / 0.13) ** 2)) * 0.26 : 0);
      p.setXYZ(i, x * 0.17, y * 0.118, z * 0.1);
    }
    g.computeVertexNormals();
    return g;
  }

  /* ==================== The cup ====================
     It holds a pose: how full it is, how deep the biscuit is, how it is turned.
     Whoever owns it changes the pose; tick() moves everything to match. */
  function cup({ clay = "#f6ead9", plate = "#f6ead9", biscuit = true, beans = 0, heart = true, badge = "", steam = true, spot = 5.2 } = {}) {
    const root = new T.Group(), turning = new T.Group();
    root.add(turning);
    const glaze = colour => new T.MeshPhysicalMaterial({ color: colour, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.22, side: T.DoubleSide });
    const add = (shape, skin, to = turning) => {
      const m = new T.Mesh(shape, skin);
      to.add(m);
      return m;
    };

    // Thrown by hand: a hair out of round, like a real one
    const body = new T.LatheGeometry(curve(OUTSIDE).concat(curve(INSIDE)), 88);
    const bp = body.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const a = Math.atan2(bp.getZ(i), bp.getX(i)), k = 1 + 0.007 * Math.sin(a * 2 + 0.6) + 0.004 * Math.sin(a * 5 + bp.getY(i) * 5);
      bp.setX(i, bp.getX(i) * k);
      bp.setZ(i, bp.getZ(i) * k);
    }
    body.computeVertexNormals();
    const mug = glaze(clay);
    add(body, mug);
    const ear = new T.CatmullRomCurve3([[0.86, 0.95], [1.12, 1.03], [1.42, 0.92], [1.44, 0.62], [1.16, 0.42], [0.74, 0.36]].map(([x, y]) => new T.Vector3(x, y, 0)));
    add(new T.TubeGeometry(ear, 48, 0.082, 14), mug);
    const dish = add(new T.LatheGeometry(curve([[0.001, -0.06], [0.6, -0.06], [0.95, -0.03], [1.62, 0.12], [1.66, 0.15], [1.6, 0.165], [0.98, 0.02], [0.6, -0.01], [0.001, -0.01]]), 88), glaze(plate));
    dish.position.y = -0.02;

    if (badge) {
      // The gold heart on the front
      const pts = new T.Shape();
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * Math.PI * 2, x = 0.0145 * 16 * Math.sin(a) ** 3, y = 0.0145 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
        i ? pts.lineTo(x, y) : pts.moveTo(x, y);
      }
      const h = add(new T.ExtrudeGeometry(pts, { depth: 0.03, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }), new T.MeshStandardMaterial({ color: badge, roughness: 0.3, metalness: 0.35 }), root);
      h.position.set(0, 0.68, 0.9);
      h.rotation.x = 0.3; // the side of the cup leans outwards
    }

    // Coffee you can disturb
    const RINGS = 16, AROUND = 60;
    const top = new T.BufferGeometry(), at = [], uv = [], faces = [];
    for (let r = 0; r <= RINGS; r++)
      for (let a = 0; a < AROUND; a++) {
        const x = Math.cos((a / AROUND) * 6.28319) * (r / RINGS), z = Math.sin((a / AROUND) * 6.28319) * (r / RINGS);
        at.push(x, 0, z);
        uv.push(0.5 + x * 0.5, 0.5 - z * 0.5);
        if (r < RINGS) {
          const b = r * AROUND + a, c = r * AROUND + ((a + 1) % AROUND);
          faces.push(b, c, b + AROUND, c, c + AROUND, b + AROUND);
        }
      }
    top.setAttribute("position", new T.Float32BufferAttribute(at, 3));
    top.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    top.setIndex(faces);
    top.computeVertexNormals();
    const plain = coffeeTop(false), art = heart ? coffeeTop(true) : plain;
    const coffee = add(top, new T.MeshPhysicalMaterial({ map: art, roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.12, side: T.DoubleSide }), root);
    const waves = [];

    // The stream from the pot
    const stream = add(new T.CylinderGeometry(1, 1, 1, 14, 26, true), new T.MeshPhysicalMaterial({ color: "#4b2a19", roughness: 0.12, clearcoat: 1 }), root);
    const straight = stream.geometry.attributes.position.array.slice();
    stream.visible = false;

    // The logo, baked
    const cookie = new T.Group(), wet = { value: -9 };
    if (biscuit) {
      const soak = m => {
        m.onBeforeCompile = s => {
          s.uniforms.wet = wet;
          s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vTall;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvTall = (instanceDip * vec4(position, 1.)).y;").replace("void main() {", "uniform mat4 instanceDip;\nvoid main() {");
          s.uniforms.instanceDip = { value: m.userData.turn };
          s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vTall;\nuniform float wet;").replace("#include <color_fragment>", "#include <color_fragment>\nfloat soaked = 1. - smoothstep(wet - .035, wet + .035, vTall + sin(vTall * 60.) * .004);\ndiffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.46, .3, .2), soaked);");
        };
        return m;
      };
      const R = 0.62, D = 0.085;
      const faceFrom = new T.Object3D();
      faceFrom.updateMatrix();
      const flat = new T.Object3D();
      flat.rotation.x = Math.PI / 2;
      flat.updateMatrix();
      const dough = new T.MeshStandardMaterial({ color: "#d8b68d", roughness: 0.78 });
      dough.userData.turn = flat.matrix;
      const face = new T.MeshStandardMaterial({ map: logoFace(), roughness: 0.6 });
      face.userData.turn = faceFrom.matrix;
      const crumb = add(new T.LatheGeometry(curve([[0.001, -D], [R - 0.05, -D], [R, -D * 0.5], [R + 0.012, 0], [R, D * 0.5], [R - 0.05, D], [0.001, D]], 40), 72), soak(dough), cookie);
      crumb.rotation.x = Math.PI / 2;
      [1, -1].forEach(side => {
        const f = add(new T.CircleGeometry(R - 0.045, 64), soak(face), cookie);
        f.position.z = side * (D + 0.004);
        if (side < 0) f.rotation.y = Math.PI;
      });
      const loop = new T.CatmullRomCurve3([[R - 0.05, 0.02], [R + 0.13, 0.02], [R + 0.19, -0.06], [R + 0.13, -0.15], [R - 0.06, -0.15]].map(([x, y]) => new T.Vector3(x, y, 0)));
      const loopSkin = dough.clone();
      loopSkin.userData.turn = faceFrom.matrix;
      add(new T.TubeGeometry(loop, 24, 0.045, 10), soak(loopSkin), cookie);
      root.add(cookie);
    }

    // Drops, for the splash
    const DROPS = 46, drops = new T.InstancedMesh(new T.SphereGeometry(1, 12, 10), new T.MeshPhysicalMaterial({ color: "#5d3520", roughness: 0.1, clearcoat: 1 }), DROPS);
    drops.frustumCulled = false;
    root.add(drops);
    const flying = Array.from({ length: DROPS }, () => ({ life: 0, p: new T.Vector3(), v: new T.Vector3(), size: 0 }));
    const dummy = new T.Object3D();
    let next = 0;
    function throwDrop(x, y, z, vx, vy, vz, size) {
      const d = flying[next++ % DROPS];
      d.life = 1;
      d.p.set(x, y, z);
      d.v.set(vx, vy, vz);
      d.size = size;
    }

    // Beans hanging in the air around the cup
    const loose = [];
    if (beans) {
      const m = new T.InstancedMesh(beanShape(), new T.MeshPhysicalMaterial({ color: "#5a3423", roughness: 0.42, clearcoat: 0.35 }), beans);
      m.frustumCulled = false;
      root.add(m);
      for (let i = 0; i < beans; i++) {
        const a = i * 2.39996 + 0.4, far = 1.75 + ((i * 7) % 5) * 0.26;
        loose.push({ home: new T.Vector3(Math.cos(a) * far, 0.35 + ((i * 11) % 9) * 0.27, Math.sin(a) * far * 0.6 - 0.1), off: new T.Vector3(), v: new T.Vector3(), spin: i * 1.7, size: 0.85 + ((i * 5) % 4) * 0.17 });
      }
      loose.mesh = m;
    }

    // Steam
    const puffs = [];
    if (steam)
      for (let i = 0; i < 2; i++) {
        const skin = new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: { t: { value: 0 }, seed: { value: i * 7.3 }, much: { value: 1 } },
          vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
          fragmentShader: `varying vec2 u; uniform float t, seed, much;
            float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
            void main(){ vec2 p = u; p.x += (n(vec2(u.y * 2.2 - t * .35, seed)) - .5) * .55 * u.y;
              float wisp = n(vec2(p.x * 5. + seed, p.y * 2.4 - t * .5)) * .65 + n(vec2(p.x * 10., p.y * 5. - t * .9 + seed)) * .35;
              float edge = smoothstep(.5, .08, abs(p.x - .5)) * smoothstep(0., .16, u.y) * smoothstep(1., .3, u.y);
              gl_FragColor = vec4(1., .97, .92, smoothstep(.42, .85, wisp) * edge * .62 * much); }`
        });
        const m = add(new T.PlaneGeometry(1.5, 2.5), skin, root);
        m.position.set(i ? 0.12 : -0.1, 2.25, i ? -0.2 : 0.15);
        m.renderOrder = 5 + i;
        puffs.push(m);
      }

    const shade = add(new T.PlaneGeometry(spot, spot), new T.MeshBasicMaterial({ map: softSpot(), transparent: true, depthWrite: false }), root);
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = -0.12;
    shade.renderOrder = -1;

    const pose = { level: 1, turn: 0.5, pour: 0, steam: 1, art: heart, biscuit: { x: 0, y: 2.5, z: 0, tilt: 0.2, face: 0, size: 1 }, wet: -9 };
    const HEIGHT = level => mix(0.24, 1.03, level);

    function ripple(x, z, strong) {
      waves.push({ x, z, strong, age: 0 });
      if (waves.length > 5) waves.shift();
    }
    function splash(x = 0, z = 0, strong = 1) {
      const y = HEIGHT(pose.level);
      ripple(x, z, 0.075 * strong);
      for (let i = 0; i < 30 * strong; i++) {
        const a = Math.random() * 6.28, out = 0.5 + Math.random() * 1.25;
        throwDrop(x + Math.cos(a) * 0.3, y + 0.05, z + Math.sin(a) * 0.14, Math.cos(a) * out, 2.1 + Math.random() * 2.5 * strong, Math.sin(a) * out, 0.022 + Math.random() ** 2 * 0.06);
      }
      loose.forEach(b => b.v.add(new T.Vector3(b.home.x, 1.2 + Math.random(), b.home.z).multiplyScalar(0.9 * strong)));
    }

    function tick(t, dt) {
      const y = HEIGHT(pose.level), wideNow = widthAt(y) * 0.995;
      turning.rotation.y = pose.turn;
      coffee.position.y = y;
      coffee.scale.set(wideNow, 1, wideNow);
      coffee.rotation.y = badge ? 0 : pose.turn * 0.35;
      coffee.material.map = pose.art ? art : plain;

      if (pose.pour > 0.02) ripple.t = (ripple.t || 0) + dt;
      if (ripple.t > 0.22) (ripple.t = 0), ripple(0.12, 0, 0.016);
      for (let i = waves.length; i--; ) if ((waves[i].age += dt) > 3) waves.splice(i, 1);
      const p = top.attributes.position;
      if (waves.length || tick.moved) {
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), z = p.getZ(i);
          let up = 0;
          for (const w of waves) {
            const d = Math.hypot(x - w.x, z - w.z), front = w.age * 1.5;
            if (d < front) up += w.strong * Math.sin((d - front) * 13) * Math.exp(-w.age * 1.7) * Math.exp(-(front - d) * 1.3);
          }
          p.setY(i, up);
        }
        p.needsUpdate = true;
        top.computeVertexNormals();
        tick.moved = waves.length;
      }

      stream.visible = pose.pour > 0.02;
      if (stream.visible) {
        const high = 5, s = stream.geometry.attributes.position, thick = 0.075 * pose.pour;
        for (let i = 0; i < s.count; i++) {
          const v = straight[i * 3 + 1] + 0.5; // 0 at the coffee, 1 at the pot
          const wob = Math.sin(v * 16 + t * 15) * 0.006, fat = thick * (0.75 + v * 0.6 + Math.exp(-v * 26) * 0.9) * (1 + Math.sin(v * 40 + t * 22) * 0.06);
          s.setXYZ(i, straight[i * 3] * fat + 0.12 + wob, y + v * high, straight[i * 3 + 2] * fat);
        }
        s.needsUpdate = true;
        stream.geometry.computeVertexNormals();
        if (Math.random() < dt * 14) throwDrop(0.12, y + 0.04, 0, (Math.random() - 0.5) * 0.9, 0.9 + Math.random() * 0.7, (Math.random() - 0.5) * 0.9, 0.016 + Math.random() * 0.016);
      }

      if (biscuit) {
        const b = pose.biscuit;
        cookie.position.set(b.x, b.y, b.z);
        cookie.rotation.set(b.lean || 0, b.face, b.tilt);
        cookie.scale.setScalar(b.size);
        wet.value = pose.wet;
        if (pose.wet > -1 && b.y > y + 0.75 && Math.random() < dt * (pose.drip || 0)) throwDrop(b.x + (Math.random() - 0.5) * 0.25, b.y - 0.62, b.z, 0, 0, 0, 0.03 + Math.random() * 0.015);
      }

      flying.forEach((d, i) => {
        if (d.life > 0) {
          d.v.y -= 9.5 * dt;
          d.p.addScaledVector(d.v, dt);
          const inside = Math.hypot(d.p.x, d.p.z) < wideNow;
          if (d.v.y < 0 && inside && d.p.y < y) {
            d.life = 0;
            ripple(d.p.x / wideNow, d.p.z / wideNow, Math.min(0.02, d.size * 0.3));
          } else if (d.p.y < -1.6) d.life = 0;
        }
        const s = d.life > 0 ? d.size : 0;
        dummy.position.copy(d.p);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(s, s * (1 + Math.min(Math.abs(d.v.y) * 0.16, 0.8)), s);
        dummy.updateMatrix();
        drops.setMatrixAt(i, dummy.matrix);
      });
      drops.instanceMatrix.needsUpdate = true;

      if (loose.mesh) {
        loose.forEach((b, i) => {
          b.v.addScaledVector(b.off, -5 * dt).multiplyScalar(1 - 1.9 * dt);
          b.off.addScaledVector(b.v, dt);
          dummy.position.copy(b.home).add(b.off);
          dummy.position.y += Math.sin(t * 0.7 + i * 1.3) * 0.09 + (pose.lift || 0) * (0.5 + (i % 3) * 0.4);
          dummy.rotation.set(b.spin + t * 0.24 + b.off.x, b.spin * 2 + t * 0.17, b.spin + b.off.y);
          dummy.scale.setScalar(b.size);
          dummy.updateMatrix();
          loose.mesh.setMatrixAt(i, dummy.matrix);
        });
        loose.mesh.instanceMatrix.needsUpdate = true;
      }
      puffs.forEach(m => {
        m.material.uniforms.t.value = t;
        m.material.uniforms.much.value = pose.steam;
        m.position.y = y + 1.22;
      });
    }
    return { root, pose, tick, splash, ripple, HEIGHT, mug, dish, shade };
  }

  // A scene with warm window light, and a camera looking a little down at the table
  function room({ fov = 26, from = [0, 3.4, 8.4], look = [0, 0.75, 0] } = {}) {
    const scene = new T.Scene();
    const sun = new T.DirectionalLight("#ffe2bd", 2.1);
    sun.position.set(-3.5, 5, 4);
    const rim = new T.DirectionalLight("#ffd0b0", 0.9);
    rim.position.set(4, 2.5, -3);
    scene.add(sun, rim);
    scene.environmentIntensity = 0.62;
    const camera = new T.PerspectiveCamera(fov, 1, 0.1, 60);
    camera.position.set(...from);
    camera.lookAt(...look);
    return { scene, camera };
  }

  // Turn something by dragging it. It keeps going a little when you let go.
  // `tap` runs when they pressed without dragging.
  function drag(el, pose, tap) {
    let from = null, moved = 0, speed = 0;
    el.addEventListener("pointerdown", e => {
      from = e.clientX;
      moved = 0;
      if (e.pointerType === "mouse") el.setPointerCapture(e.pointerId);
    });
    el.addEventListener("pointermove", e => {
      if (from === null) return;
      const d = e.clientX - from;
      from = e.clientX;
      moved += Math.abs(d);
      speed = d * 0.55;
      pose.turn += d * 0.011;
    });
    const end = () => (from = null);
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("click", () => moved < 8 && tap && tap());
    return dt => {
      if (from === null) pose.turn += speed * dt;
      speed *= 1 - 2.2 * dt;
    };
  }

  return { ready, view, cup, room, drag, calm, clamp, smooth, mix, get T() { return T; } };
})();
