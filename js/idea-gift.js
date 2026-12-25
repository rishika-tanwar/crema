/* ==========================================================================
   Crema · idea-gift.js  ·  "Gift a pass" (an idea to try, DEMO)
   Write a name and a note, and the pass goes into an envelope. Nothing is sent,
   saved or charged. To remove it: delete this file and its <script> line in
   index.html, and the "Gift a pass" part of css/ideas.css.
   ========================================================================== */
var giftPass = (() => {
  const NOTE = "Your next ten coffees are on me.";
  function html() {
    const u = currentUser();
    const from = u ? u.name.trim().split(/\s+/)[0] : "";
    return `<section class="cp-block gp" aria-labelledby="gpTitle"><h2 id="gpTitle">Gift a pass</h2><p class="muted">For the friend who says “let’s get coffee” and never does. A demo, so nothing is sent or charged.</p>
      <div class="gp-body"><form id="gpForm"><label class="field"><span>Who’s it for?</span><input name="to" maxlength="24" required data-ask="Who’s it for? Add their name" autocomplete="off" placeholder="Their name"></label>
        <label class="field"><span>From</span><input name="from" maxlength="24" required data-ask="Add your name, so they know it’s you" autocomplete="off" value="${esc(from)}" placeholder="Your name"></label>
        <label class="field"><span>A little note</span><textarea name="note" rows="2" maxlength="90" placeholder="${NOTE}"></textarea></label>
        <button type="submit" class="btn btn-primary">Wrap it</button><p class="gp-done" role="status"></p></form>
        <div class="gp-stage"><div class="gp-card"><span class="cp-name">Br<i>e</i>w Pass</span><b data-gp="to">For a friend</b><p data-gp="note">${NOTE}</p><small>10 coffees<span data-gp="from">${from ? ", from " + esc(from) : ""}</span></small></div>
          <svg class="gp-env" viewBox="0 0 400 190" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 200 104 400 0V174a16 16 0 0 1-16 16H16a16 16 0 0 1-16-16Z" fill="#cdb69b"/><path d="M4 186 160 84M396 186 240 84" stroke="#b3967a" stroke-width="2"/></svg>
          <svg class="gp-seal" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="27" fill="#5b3a2d"/><circle cx="30" cy="30" r="21" fill="none" stroke="#d9b46f" stroke-width="1.5"/><path d="M30 42C19 34 15 29 15 24a7.6 7.6 0 0 1 15-2 7.6 7.6 0 0 1 15 2c0 5-4 10-15 18Z" fill="#fbf3e7"/></svg></div></div></section>`;
  }
  const page = $("#page-pass");
  page.addEventListener("input", e => {
    const form = e.target.closest("#gpForm");
    if (!form) return;
    const box = form.closest(".gp");
    const say = (what, text) => (box.querySelector(`[data-gp="${what}"]`).textContent = text);
    box.classList.remove("wrapped");
    box.querySelector(".gp-done").textContent = "";
    say("to", form.to.value.trim() ? "For " + form.to.value.trim() : "For a friend");
    say("note", form.note.value.trim() || NOTE);
    say("from", form.from.value.trim() ? ", from " + form.from.value.trim() : "");
  });
  page.addEventListener("submit", e => {
    if (e.target.id !== "gpForm") return;
    e.preventDefault();
    const empty = [e.target.to, e.target.from].find(f => !f.value.trim()); // only spaces
    if (empty) return notes.show(empty, empty.dataset.ask);
    const box = e.target.closest(".gp");
    box.classList.add("wrapped");
    box.querySelector(".gp-done").textContent = `That’s how it would reach ${e.target.to.value.trim()}. Gifts aren’t on sale yet, so nothing was sent.`;
  });
  return { html };
})();
