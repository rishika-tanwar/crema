/* ==========================================================================
   Crema · feedback.js  ·  "Tell us what you think"
   A small window anything with [data-feedback] opens. The note goes to the Crema
   inbox (public.feedback), which only the owner can read. `page` says where it was
   written: "app-home", "app-pass"… here, and "cafe-side" on Crema for Cafes.
   ========================================================================== */
var feedback = (() => {
  let dialog;
  function build() {
    dialog = document.createElement("dialog");
    dialog.className = "modal idea-modal";
    dialog.setAttribute("aria-labelledby", "fbTitle");
    dialog.innerHTML = `<form class="modal-card" novalidate><div class="modal-head"><h2 id="fbTitle">Tell us what you think</h2><button type="button" class="icon-btn" data-x aria-label="Close">${ICON.close}</button></div>
      <label class="field"><span>What did you like? What felt odd?</span><textarea name="note" rows="5" maxlength="1900" placeholder="Anything at all, even one line"></textarea><small class="field-error" role="alert"></small></label>
      <p class="muted">It goes to the Crema team with your name and email.</p>
      <button type="submit" class="btn btn-primary">Send it</button></form>`;
    document.body.append(dialog);
    dialog.addEventListener("click", e => {
      if (e.target === dialog || e.target.closest("[data-x]")) dialog.close();
    });
    dialog.addEventListener("submit", send);
  }
  function send(e) {
    e.preventDefault();
    const form = e.target;
    const note = form.note.value.trim();
    const error = form.querySelector(".field-error");
    const db = cloud.client && cloud.client();
    error.textContent = note.length < 3 ? "Write a few words first" : "";
    if (note.length < 3) return form.note.focus();
    if (!db || !currentUser().uid) return void (error.textContent = "Couldn't reach Crema. Check your internet and try again.");
    const button = form.querySelector("[type=submit]");
    button.disabled = true;
    db.from("feedback").insert({ message: note, page: "app-" + currentPage() })
      .then(r => {
        if (r.error) throw r.error;
        form.reset();
        dialog.close();
        toast("Thank you. Your note reached the Crema team.");
      })
      .catch(err => {
        console.warn("Crema feedback:", err);
        error.textContent = "Couldn't send it. Try again.";
      })
      .then(() => (button.disabled = false));
  }
  function open() {
    if (loginFirst("your note opens", open)) return;
    if (!dialog) build();
    dialog.showModal();
  }
  document.addEventListener("click", e => {
    if (!e.target.closest("[data-feedback]")) return;
    $("#profileMenu").hidden = true;
    open();
  });
  return { open };
})();
