/* ==========================================================================
   Crema · scenes.js
   Where the 3D cup (js/stage.js) appears on the home page:
     hero     the cup on the cafe photo: turn it, or dip the Crema biscuit in it
     story    step one, two and three, told by one cup as you scroll
     around   the cup in "Everything around your cup"
   Styles are in css/rich.css. Without 3D the page keeps its drawings.
   ========================================================================== */
(() => {
  const { clamp, smooth, mix } = stage;
  const node = html => {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  // An arrow somebody drew with a pen
  const ARROW = '<svg viewBox="0 0 70 46" aria-hidden="true"><path d="M4 9c17-7 41-3 52 24M44 26c5 3 9 6 13 10 1-6 2-11 5-17"/></svg>';

  /* ==================== 1. The cup on the photo ==================== */
  function hero() {
    const box = node(`<div class="hero-cup"><canvas aria-hidden="true"></canvas><button type="button" class="dip"><span>Go on, dip it</span>${ARROW}</button></div>`);
    $(".hero").append(box);
    const canvas = $("canvas", box);
    const { scene, camera } = stage.room({ fov: 27, from: [0, 3.7, 9.2], look: [0, 1.22, 0] });
    const cup = stage.cup({ beans: 13 });
    const { pose } = cup;
    scene.add(cup.root);
    const HOVER = { x: 1.02, y: 2.5, z: 0.1, tilt: -0.24, face: -0.42 };
    pose.turn = -0.5;
    pose.wet = -9;

    let since = -1, splashed = false, tapped = false, px = 0, py = 0;
    function dip(byHand) {
      if (since >= 0 && since < 2.3) return;
      since = 0;
      splashed = false;
      tapped = byHand;
      box.classList.add("dipped");
    }
    const spin = stage.drag(canvas, pose, () => dip(true));
    $(".dip", box).addEventListener("click", () => dip(true));
    $(".hero").addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const r = $(".hero").getBoundingClientRect();
      px = (e.clientX - r.left) / r.width - 0.5;
      py = (e.clientY - r.top) / r.height - 0.5;
    });

    stage.view(canvas, {
      scene, camera,
      tick(t, dt) {
        spin(dt);
        const b = pose.biscuit, y = cup.HEIGHT(1);
        const bob = Math.sin(t * 1.1) * 0.06;
        let near = 0, down = 0; // 1 above the cup, 1 in the coffee
        if (since >= 0) {
          since += dt;
          near = smooth(since, 0, 0.6) * (1 - smooth(since, 2.3, 3.3));
          down = smooth(since, 0.62, 0.95) * (1 - smooth(since, 1.55, 2.15));
          if (!splashed && since > 0.82) {
            splashed = true;
            cup.splash(0, 0, 1);
            if (tapped) fx.play("dip", true);
          }
          if (since > 4.6) since = -1;
        }
        b.x = mix(HOVER.x, 0, near);
        b.y = mix(HOVER.y + bob, 2.35, near) - down * 1.02;
        b.z = mix(HOVER.z, 0, near);
        b.tilt = mix(HOVER.tilt, 0.06 + Math.sin(since * 9) * 0.03 * down, near);
        b.face = mix(HOVER.face + Math.sin(t * 0.8) * 0.16, 0.12, near);
        if (down > 0.3) pose.wet = Math.max(pose.wet, y - b.y);
        pose.drip = since > 1.7 && since < 4.2 ? 7 : 0;
        // The whole table follows your pointer a little, and tips away as you scroll on
        const gone = clamp(scrollY / 520);
        cup.root.rotation.y += (px * 0.35 - cup.root.rotation.y) * Math.min(1, dt * 3);
        cup.root.rotation.x += (py * 0.1 + gone * 0.24 - cup.root.rotation.x) * Math.min(1, dt * 3);
        pose.lift = gone * 1.5;
        cup.tick(t, dt);
      },
      resize(w, h) {
        const room = w / h;
        camera.fov = room < 1 ? 27 / Math.max(room, 0.7) : 27;
        camera.updateProjectionMatrix();
      }
    });
    box.classList.add("on");
    // Show it once by itself, when the opening quote has gone
    const first = setInterval(() => {
      if (!$("#splash").hidden) return;
      clearInterval(first);
      setTimeout(() => scrollY < 300 && dip(false), 1500);
    }, 300);
  }

  /* ==================== 2. Three steps, one cup ==================== */
  function story() {
    const steps = $(".cup-steps");
    const box = node(`
      <div class="story"><div class="story-pin">
        <canvas aria-hidden="true"></canvas>
        <button type="button" class="hear" aria-pressed="false"></button>
        <span class="story-stamp" aria-hidden="true"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="53"/><circle cx="60" cy="60" r="45"/><path d="M60 82c-15-10-22-18-22-27a11 11 0 0 1 22-4 11 11 0 0 1 22 4c0 9-7 17-22 27Z"/></svg></span>
      </div></div>`);
    steps.before(box);
    const pin = $(".story-pin", box), canvas = $("canvas", box), hear = $(".hear", box);
    pin.prepend(steps);
    const items = [...steps.children];

    const label = () => {
      hear.textContent = fx.asked() ? "Sound is on" : "Hear it pour";
      hear.setAttribute("aria-pressed", fx.asked());
    };
    hear.onclick = () => {
      fx.ask(!fx.asked());
      if (fx.asked()) fx.play("drip", true);
      label();
    };
    label();

    const { scene, camera } = stage.room({ fov: 27, from: [0, 3.9, 9.4], look: [0, 1.25, 0] });
    const cup = stage.cup({ beans: 9, heart: false });
    const { pose } = cup;
    scene.add(cup.root);
    pose.wet = -9;

    let p = 0, shown = -1, wasIn = false, stamped = false;
    const wanted = () => {
      const r = box.getBoundingClientRect(), room = r.height - pin.offsetHeight;
      return room > 0 ? clamp((parseFloat(getComputedStyle(pin).top) - r.top) / room) : 0;
    };
    function show(i) {
      if (i === shown) return;
      shown = i;
      pin.dataset.step = i + 1;
      items.forEach((li, n) => li.classList.toggle("is-now", n === i));
    }
    show(0);
    // With the keyboard, go to the step that has the focus
    steps.addEventListener("focusin", e => {
      const i = items.indexOf(e.target.closest("li"));
      if (i < 0 || i === shown) return;
      const top = box.getBoundingClientRect().top + scrollY, room = box.offsetHeight - pin.offsetHeight;
      scrollTo({ top: top + room * [0.12, 0.5, 0.95][i] });
    });

    stage.view(canvas, {
      scene, camera,
      tick(t, dt) {
        const before = p;
        p += (wanted() - p) * Math.min(1, dt * 7);
        show(p < 0.36 ? 0 : p < 0.68 ? 1 : 2);

        // One: the coffee pours
        pose.level = smooth(p, 0.05, 0.31);
        pose.pour = smooth(p, 0.02, 0.06) * (1 - smooth(p, 0.29, 0.33));
        pose.steam = smooth(p, 0.2, 0.36);
        fx.pour(p !== before && Math.abs(wanted() - p) + Math.abs(p - before) > 0.0004 ? pose.pour : pose.pour * 0.5, pose.level);
        pose.turn = 0.6 - p * 3.4;

        // Two: the logo comes in like a pin on a map, and dips
        const b = pose.biscuit, y = cup.HEIGHT(pose.level);
        const come = smooth(p, 0.34, 0.45), down = smooth(p, 0.47, 0.55), up = smooth(p, 0.64, 0.74), front = smooth(p, 0.76, 0.9);
        b.x = mix(mix(2.4, 0, come), 1.05, front);
        b.y = mix(mix(5.2, 2.5, come) - (down - up) * 1.18, 2.05, front);
        b.z = front * 1.15;
        b.face = mix(mix(-5, 0.1, come), Math.PI * 2 - 0.12, front);
        b.tilt = mix(mix(0.7, 0.05, come), -0.12, front);
        b.lean = front * -0.12;
        b.size = mix(1, 1.18, front);
        pose.wet = down > 0.35 ? y - 1.32 - (1 - up) * 0 : -9;
        if (down > 0.35) pose.wet = Math.max(-0.36, -0.62 + down * 0.62 + 0.1);
        pose.drip = up > 0.2 && front < 0.9 ? 8 : 0;
        const isIn = down > 0.42;
        if (isIn && !wasIn && p > before) {
          cup.splash(0, 0, 1.25);
          fx.play("dip");
        }
        wasIn = isIn;

        // Three: it leaves its mark
        const mark = p > 0.93;
        if (mark !== stamped) {
          stamped = mark;
          pin.classList.toggle("stamped", mark);
          if (mark) fx.play("stamp");
        }
        cup.root.rotation.x = -0.05 + p * 0.16;
        cup.tick(t, dt);
      },
      resize(w, h) {
        camera.fov = w / h < 1 ? 27 / Math.max(w / h, 0.72) : 27;
        camera.updateProjectionMatrix();
      }
    });
    new IntersectionObserver(seen => seen[0].isIntersecting || fx.pour(0)).observe(pin);
  }

  /* ==================== 3. Everything around your cup ==================== */
  function around() {
    const place = $(".ar-scene");
    if (!place) return;
    const box = node('<div class="ar-cup" aria-hidden="true"><canvas></canvas></div>');
    place.append(box);
    const { scene, camera } = stage.room({ fov: 24, from: [0, 2.7, 9.4], look: [0, 0.52, 0] });
    const cup = stage.cup({ clay: "#4a2f23", plate: "#a2525f", biscuit: false, badge: "#d9b46f", steam: false, spot: 3.9 });
    scene.add(cup.root);
    let want = 0.12;
    place.addEventListener("pointerover", e => {
      const i = e.target.closest("[data-thing]");
      want = i ? [0.95, 0.35, 0.65, 0.05][i.dataset.thing] : 0.12;
    });
    stage.view(box.firstChild, {
      scene, camera,
      tick(t, dt) {
        cup.mug.color.set(document.documentElement.dataset.theme === "dark" ? "#855846" : "#4a2f23");
        cup.pose.turn += (want - cup.pose.turn) * Math.min(1, dt * 4);
        if (Math.random() < dt * 0.35) cup.ripple((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, 0.014);
        cup.tick(t, dt);
      }
    });
    $(".around").classList.add("has-cup");
  }

  /* ==================== 4. An empty journal has a cup waiting ==================== */
  function journal() {
    const page = $("#page-favourites");
    let made;
    const look = () => {
      const empty = page.querySelector(".empty:not(.has-cup)");
      if (!empty) return;
      if (!made) {
        const box = node('<div class="empty-cup" aria-hidden="true"><canvas></canvas></div>');
        const { scene, camera } = stage.room({ fov: 25, from: [0, 3.6, 9.2], look: [0, 1.05, 0] });
        const cup = stage.cup({ spot: 4.4 }), b = cup.pose.biscuit;
        scene.add(cup.root);
        // The biscuit rests on the saucer
        Object.assign(b, { x: 1.18, y: 0.66, z: 0.72, tilt: -0.2, face: 0.25, lean: -0.42, size: 0.86 });
        const spin = stage.drag(box.firstChild, cup.pose, () => cup.ripple(0, 0, 0.06));
        cup.pose.turn = 2.5;
        stage.view(box.firstChild, { scene, camera, tick: (t, dt) => (spin(dt), cup.tick(t, dt)) });
        made = box;
      }
      empty.classList.add("has-cup");
      empty.prepend(made);
    };
    new MutationObserver(look).observe(page, { childList: true, subtree: true });
    look();
  }

  stage.ready.then(() => {
    [hero, story, around, journal].forEach(make => {
      try {
        make();
      } catch (e) {
        console.warn("Crema: a 3D scene couldn't start", e);
      }
    });
  });
})();
