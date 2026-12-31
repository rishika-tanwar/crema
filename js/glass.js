/* ==========================================================================
   Crema · glass.js
   Breaking glass. A pane that looks just like the page cracks from where it was
   touched, then falls away and shows what was behind it.
     glass.smash(el, at)   break an element (the opening quote, the Explore quote)
     and the shop window at the end of the home page, which hides a cafe.
   ========================================================================== */
const glass = (() => {
  let T;
  stage.ready.then(() => (T = stage.T));

  /* ---------- Draw an element onto a canvas, words and all ---------- */
  function paint(el, w, h, dpr, under) {
    const c = document.createElement("canvas");
    c.width = w * dpr;
    c.height = h * dpr;
    const g = c.getContext("2d"), from = el.getBoundingClientRect();
    g.scale(dpr, dpr);
    if (under) under(g);
    else {
      g.fillStyle = getComputedStyle(el).backgroundColor;
      g.fillRect(0, 0, w, h);
    }
    const seen = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let n; (n = seen.nextNode()); ) {
      const css = getComputedStyle(n.parentElement);
      if (!n.data.trim() || css.visibility === "hidden") continue;
      if (n.parentElement.closest(".btn")) continue; // whoever asked paints the buttons
      const font = size => (g.font = `${css.fontStyle} ${css.fontWeight} ${size}px ${css.fontFamily}`);
      // The page evens out letter sizes between fonts and a canvas doesn't, so match the real width
      font(parseFloat(css.fontSize));
      const one = /\S+/.exec(n.data);
      range.setStart(n, one.index);
      range.setEnd(n, one.index + one[0].length);
      const real = range.getBoundingClientRect().width, drawn = g.measureText(one[0]).width;
      if (real && drawn) font((parseFloat(css.fontSize) * real) / drawn);
      g.fillStyle = css.color;
      const m = g.measureText("Hg");
      for (const word of n.data.matchAll(/\S+/g)) {
        range.setStart(n, word.index);
        range.setEnd(n, word.index + word[0].length);
        const r = range.getBoundingClientRect();
        if (r.width) g.fillText(word[0], r.left - from.left, r.top - from.top + (r.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
      }
    }
    return { c, g };
  }
  // The things that make it glass: a slanted shine and a little grain
  function shine(g, w, h) {
    g.fillStyle = "rgb(255 246 232 / .055)";
    [[0.12, 0.16], [0.34, 0.05], [0.7, 0.2]].forEach(([x, wide]) => {
      g.beginPath();
      g.moveTo(w * x, 0);
      g.lineTo(w * (x + wide), 0);
      g.lineTo(w * (x + wide) - h * 0.45, h);
      g.lineTo(w * x - h * 0.45, h);
      g.fill();
    });
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = `rgb(255 244 228 / ${Math.random() * 0.07})`;
      g.fillRect(Math.random() * w, Math.random() * h, 1.2, 1.2);
    }
  }

  /* ---------- Where it cracks: spokes from the middle, joined by uneven rings ---------- */
  function cracks(w, h, x0, y0) {
    const spokes = 13, far = Math.hypot(Math.max(x0, w - x0), Math.max(y0, h - y0)) * 1.12;
    const rings = [0, 0.055, 0.14, 0.27, 0.46, 0.72, 1.05].map(r => r * far);
    const at = rings.map((r, i) =>
      Array.from({ length: spokes }, (_, s) => {
        const a = ((s + (Math.random() - 0.5) * 0.55 + (i % 2) * 0.22) / spokes) * Math.PI * 2;
        const d = i === rings.length - 1 ? far * 1.35 : r * (1 + (Math.random() - 0.5) * 0.34);
        return [x0 + Math.cos(a) * d, y0 + Math.sin(a) * d];
      })
    );
    const pieces = [];
    for (let i = 1; i < rings.length; i++)
      for (let s = 0; s < spokes; s++) {
        const n = (s + 1) % spokes, a = at[i - 1][s], b = at[i - 1][n], c = at[i][n], d = at[i][s];
        if (i === 1) pieces.push([at[0][0], c, d]);
        else if (Math.random() > 0.45) pieces.push([a, b, c, d]);
        else pieces.push([a, b, c], [a, c, d]);
      }
    return pieces.map(p => trim(p, w, h)).filter(p => p.length > 2);
  }
  // Cut a piece where the pane ends
  function trim(shape, w, h) {
    const sides = [[0, 0, 1], [0, w, -1], [1, 0, 1], [1, h, -1]];
    return sides.reduce((pts, [axis, edge, way]) => {
      const inside = q => (q[axis] - edge) * way >= 0, out = [];
      pts.forEach((q, i) => {
        const prev = pts[(i + pts.length - 1) % pts.length];
        if (inside(q) !== inside(prev)) {
          const k = (edge - prev[axis]) / (q[axis] - prev[axis]);
          out.push([prev[0] + (q[0] - prev[0]) * k, prev[1] + (q[1] - prev[1]) * k]);
        }
        if (inside(q)) out.push(q);
      });
      return out;
    }, shape);
  }

  /* ---------- Break it ----------
     `under` is called when the glass covers the real element, so it can be hidden. */
  function shatter(canvas, picture, w, h, [x0, y0], { covered, broken, tapped, hold = 0.42 }) {
    const scene = new T.Scene(), far = h * 1.6;
    const camera = new T.PerspectiveCamera((2 * Math.atan(h / 2 / far) * 180) / Math.PI, w / h, 1, far * 4);
    camera.position.z = far;
    const sun = new T.DirectionalLight("#fff1dc", 1.6);
    sun.position.set(-0.5, 0.8, 1);
    scene.add(sun, new T.HemisphereLight("#ffffff", "#ffffff", 2.1));
    scene.environmentIntensity = 0.12;
    const map = new T.CanvasTexture(picture);
    map.colorSpace = T.SRGBColorSpace;
    const front = new T.MeshStandardMaterial({ map, roughness: 0.32, metalness: 0, transparent: true });
    const edge = new T.MeshStandardMaterial({ color: "#fff3e2", roughness: 0.15, transparent: true, opacity: 0.8, emissive: "#8a7460", emissiveIntensity: 0.5 });
    const deep = Math.max(5, Math.min(w, h) * 0.011);

    const shapes = cracks(w, h, x0, y0);
    const bits = shapes.map(pts => {
      const cx = pts.reduce((a, q) => a + q[0], 0) / pts.length, cy = pts.reduce((a, q) => a + q[1], 0) / pts.length;
      const shape = new T.Shape(pts.map(q => new T.Vector2(q[0] - cx, cy - q[1])));
      const g = new T.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false });
      const p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + cx) / w, 1 - (cy - p.getY(i)) / h);
      const m = new T.Mesh(g, [front, edge]);
      m.position.set(cx - w / 2, h / 2 - cy, -deep);
      const dx = cx - x0, dy = cy - y0, d = Math.hypot(dx, dy) || 1, near = 1 - Math.min(1, d / Math.hypot(w, h));
      m.userData = {
        when: (d / Math.hypot(w, h)) * 0.3,
        v: new T.Vector3((dx / d) * h * (0.25 + near * 0.75) * (0.5 + Math.random()), -(dy / d) * h * (0.2 + near * 0.5) * (0.4 + Math.random()) + h * 0.12, h * (0.15 + near * 1.15 * Math.random())),
        r: new T.Vector3((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 3)
      };
      scene.add(m);
      return m;
    });

    let age = 0, fell = false, first = true;
    fx.play("crack", tapped);
    return new Promise(done => {
      const v = stage.view(canvas, {
        scene, camera, glow: 1, sharp: Math.min(w, h) > 700 ? 1.25 : 1.5,
        tick(_t, dt) {
          if (first) return (first = false), covered && covered(), undefined;
          age += dt;
          const t = age - hold;
          if (t > 0 && !fell) {
            fell = true;
            fx.play("glass", tapped);
            if (broken) broken();
          }
          bits.forEach(m => {
            const { when, v, r } = m.userData, mine = t - when;
            if (mine < 0) {
              // The crack passes and each piece settles a hair out of line, so it catches the light
              const reached = stage.smooth(age, when * 0.9, when * 0.9 + 0.09);
              m.rotation.set(r.x * 0.007 * reached, r.y * 0.007 * reached, 0);
              return;
            }
            v.y -= h * 3.1 * dt;
            m.position.addScaledVector(v, dt);
            m.rotation.x += r.x * dt;
            m.rotation.y += r.y * dt;
            m.rotation.z += r.z * dt;
          });
          front.opacity = (fell ? 0.97 : 1) * (1 - stage.smooth(t, 0.7, 1.35));
          edge.opacity = 0.8 * (1 - stage.smooth(t, 0.8, 1.35));
          if (t > 1.4) {
            v.stop();
            bits.forEach(m => m.geometry.dispose());
            [front, edge, map].forEach(x => x.dispose());
            canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
            done();
          }
        },
        after(g, dpr) {
          // Thin bright lines run outwards first
          const fade = 1 - stage.smooth(age, hold, hold + 0.12);
          if (first || fade <= 0) return;
          g.save();
          g.scale(dpr, dpr);
          g.lineWidth = 1.1;
          g.strokeStyle = `rgb(255 248 236 / ${0.62 * fade})`;
          const reach = Math.hypot(w, h) * stage.smooth(age, 0, hold * 0.8) * 1.05;
          g.beginPath();
          g.arc(x0, y0, Math.max(1, reach), 0, 6.3);
          g.clip();
          g.beginPath();
          shapes.forEach(pts => {
            pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
            g.closePath();
          });
          g.stroke();
          g.restore();
        }
      });
    });
  }

  /* ---------- A whole-screen quote breaks ---------- */
  function smash(el, { at, tapped, broken } = {}) {
    if (!T || stage.calm() || document.hidden) return false;
    const w = innerWidth, h = innerHeight;
    const canvas = document.createElement("canvas");
    canvas.className = "glass-screen";
    canvas.setAttribute("aria-hidden", "true");
    document.body.append(canvas);
    try {
      const { c, g } = paint(el, w, h, Math.min(devicePixelRatio || 1, 2));
      shine(g, w, h);
      shatter(canvas, c, w, h, at || [w * (0.42 + Math.random() * 0.16), h * (0.4 + Math.random() * 0.16)], {
        tapped, broken, covered: () => (el.style.visibility = "hidden")
      }).then(() => {
        canvas.remove();
        el.style.visibility = "";
      });
      return true;
    } catch (e) {
      canvas.remove();
      el.style.visibility = "";
      return false;
    }
  }

  /* ---------- The shop window at the end of the home page ---------- */
  function shopWindow() {
    const pane = $(".final-cta");
    const frame = document.createElement("div");
    frame.className = "shop";
    pane.before(frame);
    frame.innerHTML = `
      <img class="shop-photo" alt="">
      <div class="shop-found" aria-live="polite" hidden></div>
      <canvas class="shop-glass" aria-hidden="true"></canvas>`;
    $(".shop-found", frame).before(pane);
    const photo = $(".shop-photo", frame), found = $(".shop-found", frame), canvas = $(".shop-glass", frame);
    let cafe = null, busy = false;

    function choose() {
      const list = cafesIn(lastCity());
      if (!list.length) return;
      const others = list.filter(c => c !== cafe);
      cafe = (others.length ? others : list)[Math.floor(Math.random() * (others.length || list.length))];
      photo.crossOrigin = "anonymous"; // so the glass can blur it
      photo.src = unsplash(vibePhoto(cafe), 1400, 700);
      found.innerHTML = `<span class="shop-tag">Vibe photo</span><div class="shop-card"><small>Behind the glass</small><h3>${esc(cafe.name)}</h3><p>${esc([cafe.area, cafe.city].filter(Boolean).join(", "))}</p>
        <div class="row"><button type="button" class="btn btn-primary" data-see>See this cafe</button><button type="button" class="btn btn-ghost" data-again>Try another window</button></div></div>`;
    }
    const waitForCities = () => (CAFES.length ? choose() : setTimeout(waitForCities, 400));
    if ("IntersectionObserver" in window) {
      const near = new IntersectionObserver(seen => {
        if (!seen[0].isIntersecting) return;
        near.disconnect();
        waitForCities();
      }, { rootMargin: "700px" });
      near.observe(frame);
    } else waitForCities();

    function open(e) {
      if (busy || !cafe) return;
      busy = true;
      const w = frame.clientWidth, h = frame.clientHeight, r = frame.getBoundingClientRect();
      const hit = e && e.clientX ? [e.clientX - r.left, e.clientY - r.top] : [w * 0.6, h * 0.5];
      const show = () => {
        pane.style.visibility = "hidden";
        found.hidden = false;
        void found.offsetWidth;
        found.classList.add("on");
        busy = false;
      };
      if (!T || stage.calm()) return show();
      try {
        const { c, g } = paint(pane, w, h, Math.min(devicePixelRatio || 1, 2), g => {
          if (photo.naturalWidth) {
            // Frosted: the same photo, shrunk to almost nothing and stretched back
            const tiny = document.createElement("canvas");
            tiny.width = 26;
            tiny.height = 12;
            tiny.getContext("2d").drawImage(photo, 0, 0, 26, 12);
            g.imageSmoothingQuality = "high";
            g.drawImage(tiny, 0, 0, w, h);
          }
          g.fillStyle = "rgb(64 41 31 / .8)";
          g.fillRect(0, 0, w, h);
        });
        [...pane.querySelectorAll(".btn")].forEach(b => {
          const q = b.getBoundingClientRect(), css = getComputedStyle(b);
          g.beginPath();
          g.roundRect(q.left - r.left, q.top - r.top, q.width, q.height, 12);
          g.fillStyle = css.backgroundColor;
          g.fill();
          g.strokeStyle = css.borderColor;
          g.stroke();
          g.fillStyle = css.color;
          g.font = `${css.fontWeight} ${parseFloat(css.fontSize) * 1.12}px ${css.fontFamily}`;
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.fillText(b.textContent.trim(), q.left - r.left + q.width / 2, q.top - r.top + q.height / 2);
        });
        shine(g, w, h);
        shatter(canvas, c, w, h, hit, { tapped: true, covered: () => (pane.style.visibility = "hidden"), broken: show });
      } catch (err) {
        show();
      }
    }
    found.addEventListener("click", e => {
      if (e.target.closest("[data-see]")) return openCafe(cafe.id);
      if (!e.target.closest("[data-again]")) return;
      found.classList.remove("on");
      found.hidden = true;
      choose();
      pane.style.visibility = "";
      pane.classList.remove("fresh");
      void pane.offsetWidth;
      pane.classList.add("fresh");
    });
    return open;
  }
  return { smash, shopWindow };
})();
