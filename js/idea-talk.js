/* ==========================================================================
   Crema · idea-talk.js  ·  "A question for the table" (an idea to try)
   Something to talk about while the coffee comes. It opens from "What
   should I order?". To remove it: delete this file and its <script> line in index.html, and
   the "A question for the table" part of css/ideas.css.
   ========================================================================== */
var tableTalk = (() => {
  const QUESTIONS = [
    "Which place would you go back to tomorrow?",
    "What’s the best thing you ate this month?",
    "What did you want to be when you were ten?",
    "Which song takes you straight back to school?",
    "What’s a small thing that made you happy this week?",
    "If you opened a cafe, what would you call it?",
    "What’s the kindest thing a stranger has done for you?",
    "Which smell reminds you of home?",
    "What would you do with a free Tuesday?",
    "Which film could you watch again tonight?",
    "What’s something you’ve changed your mind about?",
    "Who taught you to make tea or coffee?",
    "What’s the longest you’ve queued for food, and was it worth it?",
    "What do you order when nobody’s looking?",
    "Which city would you move to for a year?",
    "What are you looking forward to?"
  ];
  let dialog, at = Math.floor(Math.random() * QUESTIONS.length);

  function next() {
    at = (at + 1) % QUESTIONS.length;
    const card = $("#ttCard");
    card.textContent = QUESTIONS[at];
    card.classList.remove("turn");
    void card.offsetWidth; // starts the animation again
    card.classList.add("turn");
  }
  function build() {
    dialog = document.createElement("dialog");
    dialog.className = "modal idea-modal";
    dialog.setAttribute("aria-labelledby", "ttTitle");
    dialog.innerHTML = `<div class="modal-card"><div class="modal-head"><h2 id="ttTitle">A question for the table</h2><button type="button" class="icon-btn" data-x aria-label="Close">${ICON.close}</button></div>
      <p class="tt-card" id="ttCard" aria-live="polite"></p>
      <button type="button" class="btn btn-primary" data-next>Another one</button></div>`;
    document.body.append(dialog);
    dialog.addEventListener("click", e => {
      if (e.target === dialog || e.target.closest("[data-x]")) dialog.close();
      if (e.target.closest("[data-next]")) next();
    });
  }
  return {
    open() {
      if (!dialog) build();
      next();
      dialog.showModal();
    }
  };
})();
