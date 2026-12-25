/* ==========================================================================
   Crema for Cafes · account.js
   Who is signed in. Logging in happens on Crema's own login page, where people
   choose "I own a cafe"; both sides are one website, so they share the login.
   Also the two notes an owner can send: feedback, and "I'd join". Both go to the
   Crema inbox (public.feedback): only the sender and Crema's owner can read them.
   ========================================================================== */
const CREMA = "../";
const account = (() => {
  const db = window.supabase && SUPABASE_URL ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem("crema." + k)) ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem("crema." + k, JSON.stringify(v)); } catch { /* private mode */ } };
  const me = () => read("users", {})[read("session", null)] || { name: "", email: "" };

  // The login can end, or the account can move to the other side, while this page is closed
  if (db) db.auth.getSession().then(({ data, error }) => {
    if (error) return;
    if (!data.session) { write("session", null); location.replace(CREMA + "#/for-cafes"); }
  }).catch(() => { /* no internet: the demo still works */ });

  async function toCoffee() {
    const { error } = await db.auth.updateUser({ data: { side: "coffee" } });
    if (error) throw error;
    const all = read("users", {}), who = read("session", null);
    if (all[who]) all[who].side = "coffee";
    write("users", all); write("side", "coffee");
    location.replace(CREMA);
  }
  async function signOut() {
    try { if (db) await db.auth.signOut(); } catch { /* signed out here anyway */ }
    write("session", null);
    location.replace(CREMA);
  }
  async function send(message, page) {
    const { error } = await db.from("feedback").insert({ message, page });
    if (error) throw error;
  }
  return { me, toCoffee, signOut, send };
})();

/* ---------- The windows: your account, feedback, and "I'd join" ---------- */
const windowHead = title => `<div class="modal-head"><h2 id="noteTitle">${title}</h2><button type="button" class="icon-btn" data-x aria-label="Close">${ICONS.close}</button></div>`;
const problem = '<p class="note-error" role="alert"></p>';
const WINDOWS = {
  account: () => `${windowHead("Your account")}<p><b>${esc(account.me().name)}</b><br><span class="muted">${esc(account.me().email)}</span></p>
    <div class="menu-list"><button type="button" class="btn btn-ghost" data-window="feedback">Tell us what you think</button><button type="button" class="btn btn-ghost" id="toCoffee">Here for coffee? Switch to Crema</button><button type="button" class="btn btn-ghost" id="signOut">Sign out</button></div>${problem}`,
  feedback: () => `${windowHead("Tell us what you think")}<form class="note-form" data-note="cafe-side" novalidate><label class="field"><span>Would this work at your counter? What’s missing?</span><textarea name="note" rows="5" maxlength="1900" required></textarea></label>
    <p class="small">It goes to the Crema team with your name and email.</p>${problem}<button type="submit" class="btn btn-primary">Send it</button></form>`,
  join: () => `${windowHead("I’d join")}<p>Leave your details and we’ll come and see you before anything starts. It isn’t a contract, and it costs nothing.</p>
    <form class="note-form" data-note="cafe-join" novalidate><label class="field"><span>Your cafe’s name</span><input name="cafe" maxlength="80" autocomplete="organization" required></label>
    <label class="field"><span>City and area</span><input name="place" maxlength="80" autocomplete="address-level2" placeholder="Jaipur, C-Scheme"></label>
    <label class="field"><span>Phone number</span><input name="phone" type="tel" inputmode="tel" maxlength="20" autocomplete="tel" required></label>
    <p class="small">We’ll use your number only to contact you about joining Crema. Only the Crema team can see it, and it’s never shown on the site.</p>${problem}<button type="submit" class="btn btn-primary">Send my details</button></form>`,
  thanks: () => `<span class="done">${ICONS.tick}</span><h2 id="noteTitle">Thank you</h2><p>Your details are with the Crema team. We’ll be in touch.</p><button type="button" class="btn btn-primary" data-x>Back to the demo</button>`
};
function openWindow(name) {
  const d = $("#note");
  d.innerHTML = `<div class="modal-card${name === "thanks" ? " centred" : ""}">${WINDOWS[name]()}</div>`;
  if (!d.open) d.showModal();
  const first = d.querySelector("input, textarea");
  if (first) first.focus();
}
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-window]");
  if (b) return openWindow(b.dataset.window);
  if (e.target.closest("#signOut")) return account.signOut();
  const go = e.target.closest("#toCoffee");
  if (!go) return;
  go.disabled = true;
  try { await account.toCoffee(); }
  catch { go.disabled = false; $("#note .note-error").textContent = "Couldn’t switch. Check your internet and try again."; }
});
document.addEventListener("submit", async e => {
  const f = e.target, page = f.dataset.note;
  if (!page) return;
  e.preventDefault();
  const say = (text, field) => { f.querySelector(".note-error").textContent = field ? "" : text; if (field) notes.show(field, text); };
  const v = name => f.elements[name].value.trim();
  let message;
  if (page === "cafe-join") {
    if (v("cafe").length < 2) return say("What’s your cafe called?", f.elements.cafe);
    if (!/^\+?[\d\s()-]+$/.test(v("phone")) || !/^\d{10,13}$/.test(v("phone").replace(/\D/g, ""))) return say("Please check the phone number. It needs at least 10 digits.", f.elements.phone);
    message = `Wants to join.\nCafe: ${v("cafe")}\nWhere: ${v("place") || "not said"}\nPhone: ${v("phone")}`;
  } else {
    if (v("note").length < 3) return say("Write a few words first.", f.elements.note);
    message = v("note");
  }
  const button = f.querySelector("[type=submit]");
  button.disabled = true; say("");
  try {
    await account.send(message, page);
    if (page === "cafe-join") openWindow("thanks");
    else { $("#note").close(); toast("Thank you. Your note reached the Crema team."); }
  } catch { button.disabled = false; say("Couldn’t send it. Check your internet and try again."); }
});
