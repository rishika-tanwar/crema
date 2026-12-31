/* ==========================================================================
   Crema · notes.js  ·  Crema's own messages instead of the browser's
   - When a form field is empty or wrong, a note in Crema's colours appears under
     it, in place of the browser's white box. This covers every form by itself.
     To word one field's note: data-ask="Who is it for?" on the input.
   - notes.show(field, text) puts a note under a field by hand.
   - notes.confirm(title, text, button) and notes.link(address) replace the
     browser's own pop-up boxes.
   Crema for Cafes loads this file too. Looks: "Notes" in css/base.css and
   cafes/css/base.css.
   ========================================================================== */
var notes = (() => {
  let count = 0;
  const holder = field => field.closest(".field, .typed") || field.closest("label") || field.parentElement;

  function clear(field) {
    const note = field.crNote;
    if (!note) return;
    note.remove();
    field.crNote = null;
    field.removeAttribute("aria-invalid");
    field.removeAttribute("aria-describedby");
    holder(field).classList.remove("invalid");
  }

  function show(field, text) {
    clear(field);
    const note = document.createElement("small");
    note.className = "field-note";
    note.id = "fieldNote" + ++count;
    note.setAttribute("role", "alert");
    note.textContent = text;
    const box = holder(field);
    // Under the label, not inside it, or the note would be read as part of the field's name
    if (box.tagName === "LABEL") box.after(note);
    else box.append(note);
    box.classList.add("invalid");
    field.crNote = note;
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", note.id);
    field.focus();
  }

  // What the browser would have said, in Crema's words
  function wording(field) {
    const v = field.validity;
    if (v.valueMissing) return field.dataset.ask || (field.type === "checkbox" || field.type === "radio" || field.tagName === "SELECT" ? "Please choose one" : "Please fill this in");
    if (v.typeMismatch && field.type === "email") return "That email doesn’t look right. Try one like you@example.com";
    if (v.typeMismatch && field.type === "url") return "That link doesn’t look right. It should start with https://";
    if (v.tooShort) return `Please write at least ${field.minLength} characters`;
    if (v.tooLong) return `Please keep it under ${field.maxLength} characters`;
    if (v.rangeUnderflow) return `Please pick ${field.min} or more`;
    if (v.rangeOverflow) return `Please pick ${field.max} or less`;
    if (v.badInput || v.stepMismatch) return "Please check this one";
    return field.dataset.ask || (v.customError && field.validationMessage) || "Please check this one";
  }

  // The browser tells each wrong field in turn: hide its box, and speak up for the first
  let told = false;
  document.addEventListener("invalid", e => {
    e.preventDefault();
    if (told) return;
    told = true;
    setTimeout(() => (told = false));
    show(e.target, wording(e.target));
  }, true);
  const gone = e => e.target.crNote && clear(e.target);
  document.addEventListener("input", gone);
  document.addEventListener("change", gone);

  /* ---------- Small windows ---------- */
  function open(title, text, button) {
    const d = document.createElement("dialog");
    d.className = "modal note-box";
    d.setAttribute("aria-labelledby", "noteBoxTitle");
    d.innerHTML = '<form class="modal-card" method="dialog"><h2 id="noteBoxTitle"></h2><p class="muted"></p><div class="row"><button class="btn btn-primary" value="yes"></button><button class="btn btn-ghost" value="">Not now</button></div></form>';
    d.querySelector("h2").textContent = title;
    d.querySelector("p").textContent = text;
    d.querySelector(".btn-primary").textContent = button;
    d.addEventListener("click", e => e.target === d && d.close());
    d.addEventListener("close", () => d.remove());
    document.body.append(d);
    d.showModal();
    return d;
  }
  function confirm(title, text, button) {
    return new Promise(done => {
      const d = open(title, text, button);
      d.querySelector(".btn-ghost").focus();
      d.addEventListener("close", () => done(d.returnValue === "yes"));
    });
  }
  function link(address, title = "Copy this link") {
    const lines = address.includes("\n");
    const d = open(title, "Your browser didn’t let us copy it, so press and hold, or press Ctrl + C.", "Done");
    const label = document.createElement("label");
    label.className = "field";
    label.innerHTML = lines ? "<span>Your list</span><textarea rows=\"6\" readonly></textarea>" : "<span>Link</span><input readonly>";
    d.querySelector("p").after(label);
    d.querySelector(".btn-ghost").remove();
    const box = label.querySelector("input, textarea");
    box.value = address;
    box.focus();
    box.select();
  }
  return { show, confirm, link };
})();
