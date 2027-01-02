/* ==========================================================================
   Crema · sound.js
   Cafe sounds, soft jazz and light / dark mode
   ========================================================================== */

/* ---------- Cafe sounds + soft jazz (made in the browser, so they work offline) ---------- */
var ambience = (function () {
  var ctx = null,
    master,
    ambBus,
    musicBus,
    verb,
    timers = [],
    amb = false,
    music = false,
    nextBar = 0,
    bar = 0,
    musicTimer = null,
    noiseW,
    noiseB;
  function noiseBuffer(type) {
    var len = ctx.sampleRate * 3,
      buf = ctx.createBuffer(1, len, ctx.sampleRate),
      d = buf.getChannelData(0),
      last = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      if (type === "brown") {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      } else d[i] = w;
    }
    return buf;
  }
  function loop(buf) {
    var s = ctx.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    s.start();
    return s;
  }
  function filt(type, f, q) {
    var b = ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    if (q) b.Q.value = q;
    return b;
  }
  function gain(v) {
    var g = ctx.createGain();
    g.gain.value = v;
    return g;
  }
  function makeVerb() {
    // small room: two feedback delays
    var inp = gain(1),
      out = gain(0.32);
    [0.13, 0.21].forEach(function (t) {
      var d = ctx.createDelay(1),
        fb = gain(0.38),
        lp = filt("lowpass", 2600);
      d.delayTime.value = t;
      inp.connect(d);
      d.connect(lp);
      lp.connect(fb);
      fb.connect(d);
      lp.connect(out);
    });
    out.connect(master);
    return inp;
  }
  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = gain(0.8);
    master.connect(ctx.destination);
    noiseW = noiseBuffer("white");
    noiseB = noiseBuffer("brown");
    verb = makeVerb();
    ambBus = gain(0);
    ambBus.connect(master);
    ambBus.connect(verb);
    musicBus = gain(0);
    musicBus.connect(master);
    musicBus.connect(verb);
    // Room tone and a soft murmur of people talking
    var room = loop(noiseB),
      lp = filt("lowpass", 300),
      g0 = gain(0.25);
    room.connect(lp);
    lp.connect(g0);
    g0.connect(ambBus);
    var mur = loop(noiseB),
      bp = filt("bandpass", 480, 1.3),
      g1 = gain(0.2),
      lfo = ctx.createOscillator(),
      lg = gain(0.09);
    lfo.frequency.value = 0.17;
    lfo.connect(lg);
    lg.connect(g1.gain);
    lfo.start();
    mur.connect(bp);
    bp.connect(g1);
    g1.connect(ambBus);
    var mur2 = loop(noiseB),
      bp2 = filt("bandpass", 850, 2),
      g2 = gain(0.08),
      lfo2 = ctx.createOscillator(),
      lg2 = gain(0.05);
    lfo2.frequency.value = 0.31;
    lfo2.connect(lg2);
    lg2.connect(g2.gain);
    lfo2.start();
    mur2.connect(bp2);
    bp2.connect(g2);
    g2.connect(ambBus);
  }
  function tone(f, t, dur, vol, type, dest) {
    var o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = type || "sine";
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest || ambBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  function noiseHit(t, dur, f, q, vol, type, sweepTo) {
    var s = ctx.createBufferSource(),
      b = filt(type || "bandpass", f, q),
      g = ctx.createGain();
    s.buffer = noiseW;
    if (sweepTo) b.frequency.linearRampToValueAtTime(sweepTo, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.3, dur / 4));
    g.gain.setValueAtTime(vol, t + dur * 0.75);
    g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(b);
    b.connect(g);
    g.connect(ambBus);
    s.start(t, Math.random() * 2);
    s.stop(t + dur + 0.1);
    return g;
  }
  var SFX = {
    cup: function (t) {
      var f = 1050 + Math.random() * 500;
      [1, 2.71, 5.2].forEach(function (r, i) {
        tone(f * r, t, 0.28 - i * 0.07, 0.035 / (i + 1));
      });
      if (Math.random() < 0.5) SFX.cup2(t + 0.12 + Math.random() * 0.1, f);
    },
    cup2: function (t, f) {
      [1, 2.71].forEach(function (r, i) {
        tone(f * 1.04 * r, t, 0.2, 0.02 / (i + 1));
      });
    },
    glass: function (t) {
      var f = 2500 + Math.random() * 700;
      [1, 1.49, 2.93].forEach(function (r, i) {
        tone(f * r, t, 1.4 - i * 0.35, 0.025 / (i + 1));
      });
      if (Math.random() < 0.6)
        [1, 1.51].forEach(function (r) {
          tone(f * 1.06 * r, t + 0.05, 1.1, 0.018);
        });
    },
    stir: function (t) {
      var n = 4 + Math.floor(Math.random() * 4);
      for (var i = 0; i < n; i++)
        tone(3200 + Math.random() * 900, t + i * (0.17 + Math.random() * 0.05), 0.12, 0.012);
    },
    espresso: function (t) {
      // grinder: buzzy band of noise
      var g = noiseHit(t, 2.2, 1400, 2.5, 0.06),
        am = ctx.createOscillator(),
        ag = gain(0.025);
      am.type = "square";
      am.frequency.value = 48;
      am.connect(ag);
      ag.connect(g.gain);
      am.start(t);
      am.stop(t + 2.3);
      // pump and pour
      tone(55, t + 3.2, 3.5, 0.02, "triangle");
      noiseHit(t + 3.4, 3.2, 600, 1.2, 0.025, "bandpass");
      // steam wand: hiss that rises as the milk stretches
      noiseHit(t + 7.6, 4.2, 2600, 0.9, 0.05, "bandpass", 4200);
      noiseHit(t + 7.6, 4.2, 6000, 0.7, 0.02, "highpass");
      SFX.cup(t + 12.6);
    },
    pour: function (t) {
      noiseHit(t, 1.6, 700, 3, 0.03, "bandpass", 1100);
    }
  };
  function scheduleAmb() {
    if (!amb) return;
    var r = Math.random(),
      t = ctx.currentTime + 0.05;
    if (r < 0.34) SFX.cup(t);
    else if (r < 0.56) SFX.stir(t);
    else if (r < 0.74) SFX.glass(t);
    else SFX.pour(t);
    timers.push(setTimeout(scheduleAmb, 2600 + Math.random() * 5200));
  }
  function scheduleEspresso() {
    if (!amb) return;
    SFX.espresso(ctx.currentTime + 0.1);
    timers.push(setTimeout(scheduleEspresso, 30000 + Math.random() * 25000));
  }

  // Soft jazz: a gentle ii-V-I loop on electric piano, upright-ish bass and brushed hats
  var BPM = 72,
    BEAT = 60 / BPM;
  var PROG = [
    [62, 65, 69, 72],
    [55, 59, 62, 65, 67],
    [60, 64, 67, 71],
    [57, 60, 64, 67],
    [62, 65, 69, 72],
    [55, 59, 62, 65],
    [60, 64, 67, 71],
    [64, 68, 71, 74]
  ]; // Dm9, G13, Cmaj7, Am7, …, E7
  var BASS = [38, 43, 36, 45, 38, 43, 36, 40];
  var SCALE = [72, 74, 76, 79, 81, 84];
  function hz(n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  }
  function ep(n, t, dur, vol) {
    var f = hz(n),
      o1 = ctx.createOscillator(),
      o2 = ctx.createOscillator(),
      g = ctx.createGain(),
      lp = filt("lowpass", 1700),
      trem = ctx.createOscillator(),
      tg = gain(vol * 0.25);
    o1.type = "sine";
    o1.frequency.value = f;
    o2.type = "triangle";
    o2.frequency.value = f * 2;
    o2.detune.value = 4;
    var g2 = gain(0.12);
    o2.connect(g2);
    g2.connect(g);
    o1.connect(g);
    trem.frequency.value = 4.6;
    trem.connect(tg);
    tg.connect(g.gain);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(lp);
    lp.connect(musicBus);
    [o1, o2, trem].forEach(function (o) {
      o.start(t);
      o.stop(t + dur + 0.1);
    });
  }
  function bass(n, t, dur) {
    var o = ctx.createOscillator(),
      g = ctx.createGain(),
      lp = filt("lowpass", 400);
    o.type = "triangle";
    o.frequency.value = hz(n);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp);
    lp.connect(g);
    g.connect(musicBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  function brush(t, v) {
    var s = ctx.createBufferSource(),
      hp = filt("highpass", 6500),
      g = ctx.createGain();
    s.buffer = noiseW;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    s.connect(hp);
    hp.connect(g);
    g.connect(musicBus);
    s.start(t, Math.random());
    s.stop(t + 0.2);
  }
  function playBar(t, i) {
    var ch = PROG[i % PROG.length],
      swing = BEAT * 0.16;
    ch.forEach(function (n, k) {
      ep(n, t + k * 0.018, BEAT * 3.6, 0.028);
    });
    if (Math.random() < 0.55)
      ch.forEach(function (n) {
        ep(n, t + BEAT * 2.5 + swing, BEAT * 1.4, 0.016);
      });
    bass(BASS[i % BASS.length], t, BEAT * 1.8);
    bass(BASS[i % BASS.length] + 7, t + BEAT * 2, BEAT * 1.6);
    for (var b = 0; b < 4; b++) {
      brush(t + b * BEAT, b % 2 ? 0.02 : 0.012);
      brush(t + b * BEAT + BEAT * 0.66, 0.008);
    }
    if (Math.random() < 0.6) {
      var m = 1 + Math.floor(Math.random() * 3);
      for (var j = 0; j < m; j++)
        ep(
          SCALE[Math.floor(Math.random() * SCALE.length)],
          t + BEAT * (j * 1.3 + Math.random() * 0.4),
          BEAT * 1.5,
          0.02
        );
    }
  }
  function musicTick() {
    if (!music) return;
    while (nextBar < ctx.currentTime + 1.5) {
      playBar(nextBar, bar++);
      nextBar += BEAT * 4;
    }
  }
  function fade(bus, on) {
    bus.gain.cancelScheduledValues(ctx.currentTime);
    bus.gain.setValueAtTime(bus.gain.value, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(on ? 1 : 0, ctx.currentTime + 1.2);
  }
  function ready() {
    if (!ctx) build();
    ctx.resume();
  }
  return {
    setAmbience: function (on) {
      ready();
      amb = on;
      fade(ambBus, on);
      timers.forEach(clearTimeout);
      timers = [];
      if (on) {
        timers.push(setTimeout(scheduleAmb, 1200));
        timers.push(setTimeout(scheduleEspresso, 4000));
      }
    },
    setMusic: function (on) {
      ready();
      music = on;
      fade(musicBus, on);
      clearInterval(musicTimer);
      if (on) {
        nextBar = ctx.currentTime + 0.2;
        musicTimer = setInterval(musicTick, 300);
        musicTick();
      }
    },
    setVolume: function (v) {
      ready();
      master.gain.linearRampToValueAtTime(v, ctx.currentTime + 0.2);
    },
    state: function () {
      return { amb: amb, music: music };
    },
    isOn: function () {
      return amb || music;
    },
    // True when the browser really lets us be heard
    allowed: function () {
      ready();
      return ctx.state === "running";
    },
    pause: function (on) {
      if (ctx && (amb || music)) on ? ctx.suspend() : ctx.resume();
    },
    toggle: function () {
      var on = !(amb || music);
      this.setAmbience(on);
      if (!on) this.setMusic(false);
      return on;
    }
  };
})();
function syncSoundBtn() {
  var on = ambience.isOn(),
    b = $("#soundBtn");
  b.classList.toggle("on", on);
  b.setAttribute("aria-pressed", String(on));
  b.title = on ? "Stop the jazz" : "Play jazz";
}
function setCafeSound(on, volume) {
  ambience.setAmbience(on);
  ambience.setMusic(on);
  ambience.setVolume(volume || 0.8);
  syncSoundBtn();
}
function toggleSound(e) {
  if (e) e.stopPropagation();
  stopWaiting();
  hideJazz();
  var on = !ambience.isOn();
  setCafeSound(on);
  store.set("jazzOn", on);
  toast(on ? "Jazz on. Tap the speaker any time to stop it." : "Jazz off");
}

/* The jazz starts by itself when the site opens, unless this
   person stopped it before. Some browsers stay silent until the first click, tap or key. Then the
   pop-up invites that tap, and wherever it lands the music starts. */
var STARTS = ["pointerdown", "pointerup", "click", "touchend", "keydown"],
  quiet = false,
  jazzTimer;
function stopWaiting() {
  STARTS.forEach(function (n) {
    document.removeEventListener(n, firstTouch, true);
  });
}
function firstTouch(e) {
  if (e.target.closest && e.target.closest("#soundBtn, #jazzKeep")) return; // these do their own work
  ambience.allowed(); // iPhones only listen during the tap itself
  setTimeout(tryJazz, 60);
}
function tryJazz() {
  if (ambience.isOn()) return stopWaiting();
  ambience.allowed();
  setTimeout(function () {
    if (quiet || ambience.isOn() || store.get("jazzOn", true) === false || document.hidden || !ambience.allowed()) return;
    stopWaiting();
    setCafeSound(true, 0.5);
    showJazz();
  }, 120);
}
function showJazz() {
  clearTimeout(jazzTimer);
  if (!$("#splash").hidden) return (jazzTimer = setTimeout(showJazz, 200)); // after the opening screen
  var p = $("#jazz"),
    on = ambience.isOn(),
    b = $("#soundBtn").getBoundingClientRect();
  p.classList.toggle("waiting", !on);
  $("#jazzLine").textContent = on ? "Soft jazz is playing. Tap here to stop" : "Soft jazz and a busy espresso machine";
  p.classList.toggle("points", !!b.width); // on a phone the speaker is inside the menu
  p.style.right = b.width ? innerWidth - b.right - 10 + "px" : "";
  p.hidden = false;
  void p.offsetWidth;
  p.classList.add("show");
  jazzTimer = setTimeout(hideJazz, b.width ? 20000 : 7000); // shorter on a phone, where room is tight
}
function hideJazz() {
  var p = $("#jazz");
  clearTimeout(jazzTimer);
  p.classList.remove("show");
  jazzTimer = setTimeout(function () {
    p.hidden = true;
  }, 400);
}
function startJazz() {
  if (ambience.isOn()) return;
  stopWaiting();
  // Someone who stopped it before still sees the small line, but only a tap on it brings the music back
  if (store.get("jazzOn", true) !== false) {
    STARTS.forEach(function (n) {
      document.addEventListener(n, firstTouch, true);
    });
    tryJazz();
  }
  setTimeout(function () {
    if (!ambience.isOn()) showJazz();
  }, 400);
}
function bindSound() {
  var play = false;
  $("#jazzStop").onpointerdown = function () {
    play = $("#jazz").classList.contains("waiting");
  };
  $("#jazzStop").onclick = function () {
    // The tap that starts it must not stop it again, even if the words changed under the finger
    if (play || $("#jazz").classList.contains("waiting")) {
      play = false;
      if (ambience.isOn()) return;
      stopWaiting();
      setCafeSound(true, 0.5);
      store.set("jazzOn", true);
      return showJazz();
    }
    setCafeSound(false);
    store.set("jazzOn", false);
    hideJazz();
    toast("Jazz off. Tap the speaker to bring it back.");
  };
  $("#jazzKeep").onclick = function () {
    if (!ambience.isOn()) {
      quiet = true; // closed before it began: silent for this visit
      stopWaiting();
    }
    hideJazz();
  };
  // Quiet while another tab or app is in front
  document.addEventListener("visibilitychange", function () {
    ambience.pause(document.hidden);
    if (!document.hidden && !ambience.isOn() && $("#jazz").hidden) tryJazz();
  });
}

/* ---------- Light / dark ---------- */
function applyTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  mapPins.theme();
  var b = $("#themeBtn");
  if (b) {
    b.title = t === "dark" ? "Switch to cream mode" : "Switch to candlelit mode";
    b.innerHTML = t === "dark" ? ICON.sun : ICON.moon;
  }
}
// The new light spreads out from the button that was pressed
function spread(from, change) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
  var r = from.getBoundingClientRect(),
    x = r.left + r.width / 2,
    y = r.top + r.height / 2,
    far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  var root = document.documentElement;
  root.classList.add("spreading");
  var go = document.startViewTransition(change);
  go.ready.then(function () {
    root.animate(
      { clipPath: ["circle(0 at " + x + "px " + y + "px)", "circle(" + far + "px at " + x + "px " + y + "px)"] },
      { duration: 650, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::view-transition-new(root)" }
    );
  }, function () {});
  go.finished.finally(function () {
    root.classList.remove("spreading");
  });
}
function toggleTheme() {
  var t = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  store.set("theme", t);
  spread($("#themeBtn"), function () {
    applyTheme(t);
  });
  toast(t === "dark" ? "Candlelit mode" : "Cream mode");
}
