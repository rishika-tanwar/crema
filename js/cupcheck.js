/* ==========================================================================
   Crema · cupcheck.js  ·  Cup Check
   Four quick answers about sitting in a cafe, from people who sat there: Wi-Fi,
   plugs, laptops and noise. The cup on the card fills up with each answer.
   A real cafe says "Not checked yet" until someone answers; nothing is guessed.
   PREVIEW: answers stay in this browser, so nobody else can see them. The
   made-up demo cafes (js/offers.js) come with made-up answers.
   ========================================================================== */
var cupCheck = (() => {
  const ASK = [
    { id: "wifi", name: "Wi-Fi", ask: "How was the Wi-Fi?", says: ["Works well", "Patchy", "No Wi-Fi"], icon: '<path d="M4 10a12 12 0 0 1 16 0M7 13.5a7.5 7.5 0 0 1 10 0M10 17a3 3 0 0 1 4 0"/>' },
    { id: "plugs", name: "Plugs", ask: "Could you find a plug?", says: ["Plenty", "Only a few", "None I could see"], icon: '<path d="M9 3v5M15 3v5M6.5 8h11v3a5.5 5.5 0 0 1-11 0ZM12 16.5V21"/>' },
    { id: "laptops", name: "Laptops", ask: "Are laptops welcome?", says: ["Yes, welcome", "Not at busy times", "Better not"], icon: '<path d="M5 6h14v9H5ZM2.5 18.5h19"/>' },
    { id: "noise", name: "Noise", ask: "How loud was it?", says: ["Quiet", "Chatty", "Loud"], icon: '<path d="M4 14v-4M8 17V7M12 20V4M16 17V7M20 14v-4"/>' }
  ];
  const MADE_UP = { o1: { wifi: 0, plugs: 1, laptops: 0, noise: 0 }, o2: { wifi: 1, plugs: 2, laptops: 1, noise: 1 }, o3: { wifi: 0, plugs: 1, laptops: 1, noise: 2 } };

  const key = () => "cupChecks:" + (currentUser() ? currentUser().email : "guest");
  const saved = () => store.get(key(), {}) || {};
  const icon = q => `<svg class="cc-icon" viewBox="0 0 24 24" aria-hidden="true">${q.icon}</svg>`;

  // The cup: a quarter fuller for each answer
  let cups = 0;
  function cup(n) {
    // Each cup needs its own clip: one borrowed from a hidden page doesn't draw
    const clip = `ccCup${++cups}`;
    const top = 66 - n * 11;
    return `<svg class="cc-cup" viewBox="0 0 96 88" aria-hidden="true"><path d="M70 28h7a11 11 0 0 1 0 22h-9" fill="none" stroke="#fffdfa" stroke-width="6"/><path d="M12 14h60v26a30 30 0 0 1-60 0Z" fill="#fffdfa"/>` +
      `<clipPath id="${clip}"><path d="M18 20h48v20a24 24 0 0 1-48 0Z"/></clipPath><g clip-path="url(#${clip})"><rect x="10" y="10" width="66" height="66" fill="#e2d2bd"/><rect class="cc-coffee" x="10" y="${top}" width="66" height="66" fill="#7d4f3a"/></g>` +
      `<path d="M8 80h70" stroke="#fffdfa" stroke-width="6" stroke-linecap="round"/></svg>`;
  }
  function rows(answers) {
    return `<dl>${ASK.map(q => `<div class="${q.id in answers ? "known" : ""}"><dt>${icon(q)}${q.name}</dt><dd>${q.id in answers ? q.says[answers[q.id]] : "Not checked yet"}</dd></div>`).join("")}</dl>`;
  }
  function card(id, step) {
    const mine = saved()[id];
    const answers = mine ? mine.a : MADE_UP[id] || {};
    const n = ASK.filter(q => q.id in answers).length;
    const status = mine ? `Your check, ${new Date(mine.on).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}` : MADE_UP[id] ? "Made-up answers, for this demo" : "Nobody has checked this cafe yet";
    const head = `<div class="cc-head">${cup(n)}<div><h3>Cup Check</h3><p>${status}</p></div></div>`;
    if (step !== undefined) {
      const q = ASK[step];
      return `${head}<fieldset class="cc-ask"><legend>${icon(q)}${q.ask}</legend>${q.says.map((t, i) => `<button type="button" data-cc="${i}" data-step="${step}"${answers[q.id] === i && mine ? ' class="on"' : ""}>${t}</button>`).join("")}<button type="button" class="cc-skip" data-cc="skip" data-step="${step}">Not sure</button></fieldset><p class="cc-count">Question ${step + 1} of ${ASK.length}</p>`;
    }
    return `${head}${rows(answers)}<div class="cc-foot">${mine ? '<p>Thank you. In this preview, only you can see your answers.</p><button type="button" data-cc="start">Change my answers</button>' : '<p>Been here? Four quick taps fill the cup.</p><button type="button" data-cc="start">Check this cafe</button>'}</div>`;
  }
  const html = id => `<section class="cc" data-cup-check="${esc(id)}" aria-label="Cup Check">${card(id)}</section>`;

  function answer(id, step, choice) {
    const all = saved();
    const mine = all[id] || { a: {} };
    if (choice === "skip") delete mine.a[ASK[step].id];
    else mine.a[ASK[step].id] = Number(choice);
    mine.on = new Date().toISOString();
    if (Object.keys(mine.a).length) all[id] = mine;
    else delete all[id];
    store.set(key(), all);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-cc]");
    if (!b) return;
    const box = b.closest("[data-cup-check]");
    const id = box.dataset.cupCheck;
    let step = 0;
    if (b.dataset.cc !== "start") {
      answer(id, Number(b.dataset.step), b.dataset.cc);
      step = Number(b.dataset.step) + 1;
    }
    box.innerHTML = card(id, step < ASK.length ? step : undefined);
    // Keep keyboard and screen reader users in the right place
    const next = box.querySelector("legend, .cc-head h3");
    next.tabIndex = -1;
    next.focus({ preventScroll: true });
    if (step === ASK.length) toast(saved()[id] ? "Cup checked. Thank you." : "No answers saved.");
  });

  /* ---------- On the home page ---------- */
  const home = document.createElement("section");
  home.className = "cc-home reveal";
  home.setAttribute("aria-labelledby", "ccHomeTitle");
  home.innerHTML = `<div><h2 id="ccHomeTitle">Will there be a plug?</h2><p class="cp-tag">Cup Check tells you before you go.</p>
      <p>Four honest answers on every cafe page, only from people who sat there. It’s brand new, so most cups are still empty. Fill one for a cafe you know.</p>
      <button type="button" class="btn btn-cream" id="ccHomeGo">Check a cafe</button></div>
    <div class="cc cc-sample" aria-label="An example Cup Check"><div class="cc-head">${cup(4)}<div><h3>Cup Check</h3><p>An example</p></div></div>${rows({ wifi: 0, plugs: 1, laptops: 0, noise: 1 })}</div>`;
  $("#cities").after(home);
  $("#ccHomeGo").addEventListener("click", () => goExplore(lastCity(), "all"));

  return { html };
})();
