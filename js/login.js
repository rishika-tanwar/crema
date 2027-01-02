/* ==========================================================================
   Crema · login.js
   Opening quote and the login page
   ========================================================================== */

/* ---------- The opening line, a different one each visit ---------- */
var COFFEE_QUOTES = [
  "A little cafe,<br>picked <em>just for you.</em>",
  "Find the cafe you'll love<br><em>to sip in.</em>",
  "Somewhere in your city,<br>a cup is <em>waiting for you.</em>",
  "Some moments are best<br>measured in <em>cups.</em>",
  "Every cafe has a story.<br>Every cup, <em>a feeling.</em>",
  "Slow mornings, warm cups<br>and <em>good company.</em>",
  "The best conversations<br>begin over <em>coffee.</em>",
  "Pour slowly. Sip softly.<br><em>Stay a while.</em>",
  "Life is short.<br>Find the cafe <em>worth the trip.</em>"
];
function runSplash(done) {
  var el = $("#splash"),
    last = store.get("lastQuote", -1),
    i;
  do {
    i = Math.floor(Math.random() * COFFEE_QUOTES.length);
  } while (i === last && COFFEE_QUOTES.length > 1);
  store.set("lastQuote", i);
  $("#splashQuote").innerHTML = `“${COFFEE_QUOTES[i]}”`;
  document.body.style.overflow = "hidden";
  var closed = false;
  function close() {
    if (closed) return;
    closed = true;
    el.classList.add("out");
    document.body.style.overflow = "";
    setTimeout(function () {
      el.hidden = true;
      if (done) done();
    }, 600);
  }
  el.onclick = close;
  document.addEventListener("keydown", function k(e) {
    document.removeEventListener("keydown", k);
    close();
  });
  setTimeout(close, 1900);
}
/* ---------- Login page: name, email and password ----------
   The home page is open to everyone. Going further (a city, a mood, a cafe, the
   journal) asks for a login first, then carries on to what they tapped. */
var CAFE_SIDE = "cafes/"; // Crema for Cafes, for people who own one
function goToCafeSide() {
  var u = currentUser();
  if (!u || u.side !== "cafe") return false;
  location.replace(CAFE_SIDE);
  return true;
}
// "Open the demo cafe" on the page for owners
function openCafeSide() {
  if (!cloud.configured()) return toast("The demo cafe opens on the live site, not in this preview.");
  if (!currentUser()) return openGate("signup", "cafe");
  if (goToCafeSide()) return;
  cloud.moveTo("cafe").then(goToCafeSide).catch(function (e) {
    console.warn("Crema:", e);
    toast("Couldn't switch. Check your internet and try again.");
  });
}
var gateMode = "signup",
  gateNext = null; // { go: what to do once they're in, says: "Tapri Central opens" }
function loginFirst(says, go, stay) {
  if (currentUser()) return false;
  gateNext = { go: go, says: says, stay: stay }; // stay: finish here, even if they own a cafe
  openGate("signup");
  return true;
}
// "Back to home": leave the login page without logging in
function leaveGate() {
  gateNext = null;
  closeGate();
  if (currentPage() !== "home") location.hash = "#/";
}
/* First question: are you here for coffee, or do you own a cafe? The answer decides which
   side of Crema opens. The last answer on this device is picked already. */
function gateSide() {
  var on = $("#gateSide input:checked");
  return on ? on.value : "";
}
function setGateSide(side) {
  $$("#gateSide input").forEach(function (i) {
    i.checked = i.value === side;
  });
  paintGateSide();
}
function paintGateSide() {
  var side = gateSide(),
    cafe = side === "cafe";
  $("#gateFields").hidden = !side;
  $("#gate").classList.toggle("picked", !!side);
  $("#gatePitch").innerHTML = cafe
    ? "<h2>Own a cafe? <em>Meet your next regulars.</em></h2><p>See how Crema for Cafes would work at your counter: scan a guest’s code, put up an offer and see what you’d earn. It’s a demo for now, so nothing is real yet.</p>"
    : "<h2>New in town? <em>Skip the guesswork.</em></h2><p>Any city, any town. We hand-pick the cafes worth the trip, all 4★+ and matched to your vibe, so the right one is just a click away.</p>";
  $("#gateFoot").textContent = cafe ? "Free to try. No cafe has joined yet." : "Free to use, with your own private journal.";
  $("#gateTitle").textContent = !side ? "Welcome to Crema" : gateMode === "signup" ? "Create your account" : "Welcome back";
  gateGreeting();
}
function openGate(mode, side) {
  setGateSide(side || store.get("side", ""));
  setGateMode(mode || "signup");
  ["gateName", "gateEmail", "gatePassword"].forEach(function (id) {
    $("#" + id).value = "";
    setErr(id, "");
  });
  var g = $("#gate");
  clearTimeout(closeGate.t);
  g.classList.remove("out");
  g.hidden = false;
  document.body.classList.add("gated");
  if ($("#splash").hidden)
    setTimeout(function () {
      focusGate();
    }, 60);
}
function focusGate() {
  (!gateSide() ? $("#gateTitle") : gateMode === "signup" ? $("#gateName") : $("#gateEmail")).focus();
}
function closeGate() {
  var g = $("#gate");
  g.classList.add("out");
  document.body.classList.remove("gated");
  clearTimeout(closeGate.t);
  closeGate.t = setTimeout(function () {
    g.hidden = true;
    g.classList.remove("out");
  }, 450);
}
function setGateMode(m) {
  gateMode = m;
  var up = m === "signup";
  $("#gateNameField").hidden = !up;
  paintGateSide();
  $("#gateSubmit").textContent = up ? "Create account" : "Sign in";
  $("#gateSwitchText").textContent = up ? "Already have an account?" : "New to Crema?";
  $("#gateSwitch").textContent = up ? "Sign in" : "Create an account";
  $("#gatePassword").setAttribute("autocomplete", up ? "new-password" : "current-password");
  $("#gatePassword").placeholder = up ? "6+ characters, with a number" : "Your password";
  var msg = $("#gateMsg");
  if (msg) msg.remove();
  ["gateName", "gateEmail", "gatePassword"].forEach(function (id) {
    setErr(id, "");
  });
}
// Say what's waiting: the cafe from a link, or whatever they just tapped
function gateGreeting() {
  if (gateSide() === "cafe") {
    $("#gateSub").textContent = gateMode === "signup" ? "Then Crema for Cafes opens right up." : "Sign in and Crema for Cafes opens right up.";
    return;
  }
  var up = gateMode === "signup",
    cafe = !gateNext && currentPage() === "explore" && cafeById(readExploreParams().cafe),
    says = cafe ? cafe.name + " opens" : gateNext && gateNext.says;
  $("#gateSub").textContent = says
    ? (up ? "It takes ten seconds. Then " : "Sign in and ") + says + (gateNext && gateNext.stay ? "." : " right up.")
    : up
      ? "It takes ten seconds. Then the cafes are all yours."
      : "Sign in to pick up where you left off.";
}
function gateMessage(text) {
  var msg = $("#gateMsg");
  if (!msg) {
    msg = document.createElement("p");
    msg.id = "gateMsg";
    msg.className = "gate-msg";
    $("#gateSubmit").insertAdjacentElement("beforebegin", msg);
  }
  msg.textContent = text;
}
function gateWelcome(name, isNew) {
  if (!(gateNext && gateNext.stay) && goToCafeSide()) return;
  closeGate();
  renderProfile();
  var next = gateNext;
  gateNext = null;
  refreshCurrentPage();
  if (next) next.go();
  else if (currentPage() !== "home") route();
  toast(
    isNew ? "Welcome to Crema, " + name.split(" ")[0] + "!" : "Welcome back, " + name.split(" ")[0] + "!"
  );
  setTimeout(function () {
    if (window.showSoundInvite) showSoundInvite();
  }, 600);
  setTimeout(function () {
    if (window.showInstallCard) showInstallCard(false);
  }, 6000);
}
function submitGate(e) {
  e.preventDefault();
  var up = gateMode === "signup",
    side = gateSide();
  if (!side) return;
  store.set("side", side);
  var name = $("#gateName").value.trim().replace(/\s+/g, " ");
  var email = $("#gateEmail").value.trim().toLowerCase();
  var pass = $("#gatePassword").value;
  var ok = true,
    all = users();
  if (up) {
    var nErr = !name
      ? "Please enter your name"
      : name.length < 2
        ? "Name must be at least 2 letters"
        : !/^[A-Za-zÀ-ɏ][A-Za-zÀ-ɏ .'-]*$/.test(name)
          ? "Use letters only (spaces, dots and hyphens are fine)"
          : "";
    setErr("gateName", nErr);
    if (nErr) ok = false;
  }
  var eErr = !email
    ? "Please enter your email"
    : !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)
      ? "That email doesn't look right (example: you@gmail.com)"
      : "";
  if (!eErr && !cloud.configured() && up && all[email])
    eErr = 'An account with this email already exists. Tap "Sign in" below.';
  if (!eErr && !cloud.configured() && !up && !all[email])
    eErr = 'No account with this email yet. Tap "Create an account" below.';
  setErr("gateEmail", eErr);
  if (eErr) ok = false;
  var pErr = !pass
    ? "Please enter a password"
    : up && pass.length < 6
      ? "Use at least 6 characters"
      : up && !/[0-9]/.test(pass)
        ? "Add at least one number"
        : "";
  if (!pErr && !eErr && !cloud.configured() && !up && all[email].pass !== hashPass(email, pass))
    pErr = "Wrong password. Please try again.";
  setErr("gatePassword", pErr);
  if (pErr) ok = false;
  if (!ok) {
    var bad = $("#gateForm .field.invalid input");
    if (bad) bad.focus();
    return;
  }

  if (cloud.configured() && !cloud.on()) {
    setErr(
      "gateEmail",
      "Couldn't connect to the Crema database, so no account was made. Check your internet, refresh the page and try again."
    );
    return;
  }
  if (cloud.on()) {
    var btn = $("#gateSubmit"),
      label = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Please wait…";
    (up ? cloud.signUp(name, email, pass, side) : cloud.signIn(email, pass, side))
      .then(function (r) {
        btn.disabled = false;
        btn.textContent = label;
        if (r && r.confirm) {
          setGateMode("signin");
          $("#gateEmail").value = email;
          gateMessage("We sent a confirmation link to " + email + ". Click it, then sign in here.");
          return;
        }
        var me = currentUser();
        gateWelcome(me ? me.name : name || email, up);
      })
      .catch(function (err) {
        btn.disabled = false;
        btn.textContent = label;
        var f = friendlyAuthError(err);
        setErr(String(f.field || "authEmail").replace(/^auth/, "gate"), f.msg);
      });
    return;
  }
  if (up) {
    all[email] = { name: name, email: email, pass: hashPass(email, pass), favs: [] };
  }
  all[email].side = side;
  saveUsers(all);
  store.set("session", email);
  gateWelcome(up ? name : all[email].name, up);
}
function bindGate() {
  $("#gateForm").addEventListener("submit", submitGate);
  $("#gateSwitch").onclick = function () {
    setGateMode(gateMode === "signup" ? "signin" : "signup");
    focusGate();
  };
  $$("#gateSide .gs-art").forEach(function (el) {
    el.innerHTML = TABLES[el.dataset.art];
  });
  $("#gateSide").addEventListener("change", paintGateSide);
  $("#gateBack").onclick = leaveGate;
  $("#gate").addEventListener("keydown", function (e) {
    if (e.key === "Escape") leaveGate();
  });
  $("#gateEye").onclick = function () {
    var i = $("#gatePassword"),
      show = i.type === "password";
    i.type = show ? "text" : "password";
    this.textContent = show ? "Hide" : "Show";
    this.setAttribute("aria-label", show ? "Hide password" : "Show password");
  };
  ["gateName", "gateEmail", "gatePassword"].forEach(function (id) {
    $("#" + id).addEventListener("input", function () {
      setErr(id, "");
    });
  });
}
bindGate();
