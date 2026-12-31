/* ==========================================================================
   Crema · fx.js
   Small cafe sounds, made in the browser: coffee pouring, a biscuit going in,
   a drip, glass breaking, a stamp coming down.
   A sound plays straight after a tap. While you only scroll, Crema stays quiet
   unless you asked to hear it.
   ========================================================================== */
const fx = (() => {
  let ctx, out, hiss, pouring;

  function wake() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    if (!ctx) {
      ctx = new Audio();
      out = ctx.createGain();
      out.gain.value = 0.55;
      out.connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") ctx.resume();
    return true;
  }

  // A note that slides from one pitch to another and fades
  function note(from, to, at, long, loud, type = "sine") {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(loud, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + long + 0.02);
  }
  // A breath of noise through a filter
  function rush(type, pitch, at, long, loud, q = 0.8) {
    const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = hiss;
    f.type = type;
    f.frequency.value = pitch;
    f.Q.value = q;
    g.gain.setValueAtTime(loud, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    s.connect(f).connect(g).connect(out);
    s.start(t, Math.random());
    s.stop(t + long + 0.02);
  }

  const SOUNDS = {
    dip() {
      note(520, 130, 0, 0.16, 0.5);
      note(240, 620, 0.09, 0.12, 0.28);
      rush("bandpass", 1500, 0.01, 0.28, 0.32, 1.2);
      for (let i = 0; i < 6; i++) drop(0.22 + i * 0.07 + Math.random() * 0.05, 0.1);
    },
    drip: () => drop(0, 0.22),
    crack() {
      rush("highpass", 3800, 0, 0.05, 0.5);
      rush("bandpass", 2300, 0.05, 0.07, 0.3, 3);
      rush("highpass", 5200, 0.15, 0.05, 0.3);
    },
    glass() {
      rush("highpass", 2600, 0, 0.4, 0.5);
      for (let i = 0; i < 22; i++) {
        const p = 1900 + Math.random() * 5200;
        note(p, p * 0.985, 0.02 + Math.random() ** 1.6 * 0.95, 0.1 + Math.random() * 0.3, 0.035 + Math.random() * 0.05);
      }
    },
    stamp() {
      note(150, 55, 0, 0.16, 0.7);
      rush("lowpass", 900, 0, 0.08, 0.5);
    }
  };
  function drop(at, loud) {
    const p = 700 + Math.random() * 700;
    note(p, p * 1.9, at, 0.07, loud);
  }

  const asked = () => !!store.get("fxOn", false);
  return {
    // `tapped`: they pressed something, so a sound is expected
    play(name, tapped) {
      if ((tapped || asked()) && wake()) SOUNDS[name]();
    },
    // 0 is silence, 1 is a full stream. The cup sounds fuller as it fills.
    pour(strength, full = 0) {
      if (!pouring) {
        if (!strength || !asked() || !wake()) return;
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), wob = ctx.createOscillator(), amt = ctx.createGain();
        s.buffer = hiss;
        s.loop = true;
        f.type = "bandpass";
        f.Q.value = 2.4;
        g.gain.value = 0;
        wob.frequency.value = 9;
        amt.gain.value = 160;
        wob.connect(amt).connect(f.frequency);
        s.connect(f).connect(g).connect(out);
        s.start();
        wob.start();
        pouring = { f, g };
      }
      const now = ctx.currentTime;
      pouring.g.gain.setTargetAtTime(asked() ? strength * 0.34 : 0, now, 0.08);
      pouring.f.frequency.setTargetAtTime(520 + full * 900, now, 0.1);
    },
    asked,
    ask(on) {
      store.set("fxOn", on);
      if (on) wake();
      else if (pouring) pouring.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    }
  };
})();
