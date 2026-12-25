/* ==========================================================================
   Crema · idea-order.js  ·  "What should I order?" (an idea to try)
   Three choices, one drink and something to eat with it. It opens from
   "Around your cup". To remove it: delete this file and its <script> line in
   index.html, and the "What should I order?" part of css/ideas.css.
   ========================================================================== */
var orderHelp = (() => {
  const ASK = [
    { name: "temp", title: "Hot or cold?", a: ["hot", "Hot"], b: ["cold", "Cold"] },
    { name: "body", title: "Strong or milky?", a: ["strong", "Strong"], b: ["milky", "Milky"] },
    { name: "taste", title: "Sweet?", a: ["sweet", "Yes please"], b: ["plain", "Not really"] }
  ];
  const DRINKS = {
    "hot strong sweet": ["South Indian filter coffee", "Strong decoction with hot milk and sugar, poured until it froths.", "murukku", "#9a6f52"],
    "hot strong plain": ["Pour-over", "Hot water poured slowly over fresh grounds. Clean, no milk, you taste the bean.", "a butter croissant", "#3f261c"],
    "hot milky sweet": ["Mocha", "Espresso, chocolate and steamed milk. Dessert in a cup.", "a sea salt cookie", "#6b4637"],
    "hot milky plain": ["Cappuccino", "Espresso under a thick cap of milk foam.", "banana bread", "#b18a6b"],
    "cold strong sweet": ["Affogato", "A scoop of vanilla ice cream with hot espresso poured over it.", "an almond biscotti", "#d8bd98"],
    "cold strong plain": ["Cold brew", "Steeped in cold water for hours, so it’s strong but never sharp.", "orange cake", "#33201a"],
    "cold milky sweet": ["Cold coffee", "The Indian classic: coffee, milk and sugar blended until frothy.", "a grilled sandwich", "#b8906d"],
    "cold milky plain": ["Iced latte", "Espresso over cold milk and ice. Easy to sip on a hot day.", "a cheese toastie", "#a37c60"]
  };
  const pick = { temp: "hot", body: "milky", taste: "plain" };
  let dialog;

  const cup = colour =>
    pick.temp === "hot"
      ? `<svg viewBox="0 0 120 120" aria-hidden="true"><path class="or-steam" d="M48 26c-5-6 5-9 0-16M64 26c-5-6 5-9 0-16"/><path d="M26 38h64v24a32 32 0 0 1-64 0Z" fill="#fffdfa"/><path d="M32 44h52v18a26 26 0 0 1-52 0Z" fill="${colour}"/><path d="M90 46h6a11 11 0 0 1 0 22h-8" fill="none" stroke="#fffdfa" stroke-width="6"/><path d="M20 102h76" stroke="#fffdfa" stroke-width="7" stroke-linecap="round"/></svg>`
      : `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M72 6 60 44" stroke="#a2525f" stroke-width="6" stroke-linecap="round"/><path d="M30 22h60l-8 86H38Z" fill="#fffdfa"/><path d="M35 36h50l-6 66H41Z" fill="${colour}"/><path d="M42 42h16v16H42ZM62 50h15v15H62Z" fill="#fffdfa" fill-opacity=".45"/></svg>`;

  function answer() {
    const [name, about, food, colour] = DRINKS[`${pick.temp} ${pick.body} ${pick.taste}`];
    $("#orAnswer").innerHTML = `${cup(colour)}<div><h3>${name}</h3><p>${about}</p><p>Good with ${food}.</p></div>`;
  }
  function build() {
    dialog = document.createElement("dialog");
    dialog.className = "modal idea-modal";
    dialog.setAttribute("aria-labelledby", "orTitle");
    dialog.innerHTML = `<div class="modal-card"><div class="modal-head"><h2 id="orTitle">What should I order?</h2><button type="button" class="icon-btn" data-x aria-label="Close">${ICON.close}</button></div>
      ${ASK.map(q => `<fieldset class="or-ask"><legend>${q.title}</legend>${[q.a, q.b].map(([v, t]) => `<label><input type="radio" name="or-${q.name}" value="${v}"${pick[q.name] === v ? " checked" : ""}><span>${t}</span></label>`).join("")}</fieldset>`).join("")}
      <div class="or-answer" id="orAnswer" aria-live="polite"></div>
      <button type="button" class="btn btn-primary" data-go>Find a cafe for it</button><p class="muted">Menus differ, so check that they have it.</p>${typeof tableTalk !== "undefined" ? '<button type="button" class="linklike or-talk" data-talk>Now, something to talk about</button>' : ""}</div>`;
    document.body.append(dialog);
    dialog.addEventListener("change", e => {
      pick[e.target.name.slice(3)] = e.target.value;
      answer();
    });
    dialog.addEventListener("click", e => {
      if (e.target === dialog || e.target.closest("[data-x]")) dialog.close();
      if (e.target.closest("[data-talk]")) {
        dialog.close();
        tableTalk.open();
      }
      if (e.target.closest("[data-go]")) {
        dialog.close();
        goExplore(lastCity(), "coffee");
      }
    });
    answer();
  }
  return {
    open() {
      if (!dialog) build();
      dialog.showModal();
    }
  };
})();
