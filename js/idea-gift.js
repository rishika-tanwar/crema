/* ==========================================================================
   Crema · idea-gift.js  ·  "Gift a pass" (an idea to try, DEMO)
   Pick a paper, write a name and a note, and the pass goes into an envelope. Nothing is sent,
   saved or charged. To remove it: delete this file and its <script> line in
   index.html, and the "Gift a pass" part of css/ideas.css.
   ========================================================================== */
var giftPass = (() => {
  const NOTE = "Your next ten coffees are on me.";
  const PAPERS = [["rose", "Rose", "#a2525a"], ["garden", "Garden", "#6f8463"], ["mocha", "Mocha", "#8a6249"]];
  // The wrapping paper: little cups and hearts in rows
  const PAPER = '<svg class="gp-paper" aria-hidden="true"><defs><pattern id="gpPrint" width="76" height="76" patternUnits="userSpaceOnUse"><g fill="currentColor"><path d="M12 15h21v8a10.500 10.500 0 0 1-21 0Z"/><path d="M33 17h3a4.500 4.500 0 0 1 0 9h-4" fill="none" stroke="currentColor" stroke-width="2.600"/><path d="M58 65c-7-5-9-8-9-11.500a4.600 4.600 0 0 1 9-1.300 4.600 4.600 0 0 1 9 1.300c0 3.500-2 6.500-9 11.500Z"/></g></pattern></defs><rect width="100%" height="100%" fill="url(#gpPrint)"/></svg>';
  function html(scene, cups) {
    const u = currentUser();
    const from = u ? u.name.trim().split(/\s+/)[0] : "";
    return `<section class="cp-block gp" aria-labelledby="gpTitle"><h2 id="gpTitle">Gift a pass</h2><p class="muted">For the friend who says “let’s get coffee” and never does. A demo, so nothing is sent or charged.</p>
      <div class="gp-body"><form id="gpForm"><label class="field"><span>Who’s it for?</span><input name="to" maxlength="24" required data-ask="Who’s it for? Add their name" autocomplete="off" placeholder="Their name"></label>
        <label class="field"><span>From</span><input name="from" maxlength="24" required data-ask="Add your name, so they know it’s you" autocomplete="off" value="${esc(from)}" placeholder="Your name"></label>
        <label class="field"><span>A little note</span><textarea name="note" rows="2" maxlength="90" placeholder="${NOTE}"></textarea></label>
        <fieldset class="gp-papers"><legend>Pick the paper</legend>${PAPERS.map(([k, name, c], i) => `<label><input type="radio" name="paper" value="${k}"${i ? "" : " checked"}><i style="--c:${c}"></i>${name}</label>`).join("")}</fieldset>
        <button type="submit" class="btn btn-primary">Wrap it</button><p class="gp-done" role="status"></p></form>
        <div class="gp-stage">${PAPER}
          <svg class="gp-back" viewBox="0 0 400 190" preserveAspectRatio="none" aria-hidden="true"><rect width="400" height="190" rx="12" fill="#c9ad8c"/></svg>
          <svg class="gp-flap" viewBox="0 0 400 112" preserveAspectRatio="none" aria-hidden="true"><path d="M0 112 188 7q12-9 24 0l188 105Z" fill="#e6d3b6"/><path d="M26 112 190 20q10-7 20 0l164 92Z" fill="#d9bf9c"/></svg>
          <div class="gp-card">${scene}<span class="cp-name">Br<i>e</i>w Pass</span><span class="gp-ten">10 coffees</span>${cups}<small>A gift<span data-gp="from">${from ? " from " + esc(from) : ""}</span></small></div>
          <svg class="gp-env" viewBox="0 0 400 190" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 188 62q12 5 24 0L400 0V176a14 14 0 0 1-14 14H14a14 14 0 0 1-14-14Z" fill="#f1e3cb"/><path d="M6 186 120 92M394 186 280 92" stroke="#dcc6a5" stroke-width="2"/></svg>
          <div class="gp-words"><b data-gp="to">For a friend</b><p data-gp="note">${NOTE}</p></div>
          <svg class="gp-seal" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 2c5 0 7 3 11 4s8 1 11 5 2 8 4 12 2 8 0 12-1 9-4 12-8 3-11 5-6 5-11 5-7-3-11-5-8-2-11-5-2-8-4-12-2-8 0-12 1-8 4-12 7-4 11-5 6-4 11-4Z" fill="#7a3d44"/><circle cx="30" cy="29.500" r="19" fill="none" stroke="#d9b46f" stroke-width="1.5"/><path d="M30 41C20 34 16 29 16 24.500a7.200 7.200 0 0 1 14-2 7.200 7.200 0 0 1 14 2c0 4.500-4 9.500-14 16.500Z" fill="#fbf3e7"/></svg></div></div></section>`;
  }
  const page = $("#page-pass");
  page.addEventListener("input", e => {
    const form = e.target.closest("#gpForm");
    if (!form) return;
    const box = form.closest(".gp");
    box.dataset.paper = form.paper.value;
    const say = (what, text) => (box.querySelector(`[data-gp="${what}"]`).textContent = text);
    box.classList.remove("wrapped");
    box.querySelector(".gp-done").textContent = "";
    say("to", form.to.value.trim() ? "For " + form.to.value.trim() : "For a friend");
    say("note", form.note.value.trim() || NOTE);
    say("from", form.from.value.trim() ? " from " + form.from.value.trim() : "");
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
