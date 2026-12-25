/* ==========================================================================
   Crema · idea-cupcheck.js  ·  "Cup Check" (an idea to try)
   What it's like to sit in a cafe, confirmed by people who were there. The
   answers are made up and only show on the made-up demo cafes (js/offers.js),
   because nobody has checked the real ones yet. Taps stay in this browser.
   To remove it: delete this file and its <script> line in index.html, and the
   "Cup Check" part of css/ideas.css.
   ========================================================================== */
var cupCheck = (() => {
  const FACTS = {
    o1: [["Wi-Fi", "Works well"], ["Plugs", "By the window"], ["Laptops", "Welcome"], ["Noise", "Quiet"], ["Stay", "As long as you like"]],
    o2: [["Wi-Fi", "Patchy"], ["Plugs", "None near seats"], ["Laptops", "Not at busy hours"], ["Noise", "Chatty"], ["Stay", "About an hour"]],
    o3: [["Wi-Fi", "Works well"], ["Plugs", "Two tables"], ["Laptops", "Before sunset"], ["Noise", "Lively by evening"], ["Stay", "All evening"]]
  };
  const key = id => "cupCheck:" + id;

  function html(id) {
    if (!FACTS[id]) return "";
    const done = store.get(key(id), null);
    return `<section class="cc" data-cup-check="${id}" aria-labelledby="ccTitle"><div class="cc-head"><h3 id="ccTitle">Cup Check</h3><small>Made-up answers</small></div>
      <dl>${FACTS[id].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
      <div class="cc-foot" aria-live="polite">${done ? `<p>${done === "yes" ? "You checked this today. Thank you." : "Thanks. Someone would check this again."}</p>` : `<p>Been here? Is this still right?</p><button type="button" data-cc="yes">Yes, it is</button><button type="button" data-cc="no">Not any more</button>`}</div></section>`;
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-cc]");
    if (!b) return;
    const card = b.closest("[data-cup-check]");
    store.set(key(card.dataset.cupCheck), b.dataset.cc);
    card.outerHTML = html(card.dataset.cupCheck);
  });
  return { html };
})();
