/* ==========================================================================
   Crema · auth.js
   App state, sign in / sign up, favourites
   ========================================================================== */

/* ---------------- State ---------------- */
var state = { city: null, kind: "all", best: false, sort: "best", q: "", userLoc: null, activeId: null };

/* ---------------- Auth ---------------- */
var authMode = "signin",
  authAfter = null;

function renderProfile() {
  var u = currentUser(),
    b = $("#profileBtn");
  b.innerHTML = u
    ? '<span class="avatar">' + esc(initials(u.name)) + "</span>" + esc(u.name.split(" ")[0])
    : '<span class="avatar">' + ICON.user + "</span>Sign in";
  var n = u ? u.favs.length : 0;
  $("#favCount").textContent = n;
  $("#favCount").hidden = !n;
}

function openAuth(reason, after) {
  authAfter = after || null;
  $("#authReason").textContent = reason || "Sign in to save favourites and share your favourite dishes.";
  setAuthMode(cloud.on() || Object.keys(users()).length ? "signin" : "signup");
  ["authName", "authEmail", "authPassword"].forEach(function (id) {
    $("#" + id).value = "";
    setErr(id, "");
  });
  $("#authModal").showModal();
  setTimeout(function () {
    (authMode === "signup" ? $("#authName") : $("#authEmail")).focus();
  }, 50);
}
function setAuthMode(m) {
  authMode = m;
  $$(".tabs2 button").forEach(function (b) {
    b.classList.toggle("active", b.dataset.mode === m);
  });
  $("#nameField").hidden = m !== "signup";
  $("#authSubmit").textContent = m === "signup" ? "Create account" : "Sign in";
  $("#authPassword").setAttribute("autocomplete", m === "signup" ? "new-password" : "current-password");
  ["authName", "authEmail", "authPassword"].forEach(function (id) {
    setErr(id, "");
  });
}
function setErr(id, msg) {
  var input = $("#" + id),
    err = $("#" + id + "Error");
  if (err) err.textContent = msg || "";
  input.closest(".field").classList.toggle("invalid", !!msg);
  input.setAttribute("aria-invalid", msg ? "true" : "false");
}
function submitAuth(e) {
  e.preventDefault();
  var name = $("#authName").value.trim().replace(/\s+/g, " ");
  var email = $("#authEmail").value.trim().toLowerCase();
  var pass = $("#authPassword").value;
  var ok = true,
    all = users();
  if (authMode === "signup") {
    var nErr = !name
      ? "Please enter your name"
      : name.length < 2
        ? "Name must be at least 2 letters"
        : !/^[A-Za-zÀ-ɏ][A-Za-zÀ-ɏ .'-]*$/.test(name)
          ? "Use letters only (spaces, dots and hyphens are fine)"
          : "";
    setErr("authName", nErr);
    if (nErr) ok = false;
  }
  var eErr = !email
    ? "Please enter your email"
    : !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)
      ? "That email doesn't look right (example: you@gmail.com)"
      : "";
  if (!eErr && !cloud.configured() && authMode === "signup" && all[email])
    eErr = "An account with this email already exists. Try signing in.";
  if (!eErr && !cloud.configured() && authMode === "signin" && !all[email])
    eErr = 'No account with this email yet. Tap "Create account".';
  setErr("authEmail", eErr);
  if (eErr) ok = false;
  var pErr = !pass
    ? "Please enter a password"
    : authMode === "signup" && pass.length < 6
      ? "Use at least 6 characters"
      : authMode === "signup" && !/[0-9]/.test(pass)
        ? "Add at least one number"
        : "";
  if (
    !pErr &&
    !eErr &&
    !cloud.configured() &&
    authMode === "signin" &&
    all[email].pass !== hashPass(email, pass)
  )
    pErr = "Wrong password. Please try again.";
  setErr("authPassword", pErr);
  if (pErr) ok = false;
  if (!ok) {
    var bad = $(".modal .field.invalid input");
    if (bad) bad.focus();
    return;
  }

  if (cloud.configured() && !cloud.on()) {
    setErr(
      "authEmail",
      "Couldn't connect to the Crema database, so no account was made. Check your internet, refresh the page and try again."
    );
    return;
  }
  if (cloud.on()) {
    var btn = $("#authSubmit"),
      label = btn.textContent,
      mode = authMode;
    btn.disabled = true;
    btn.textContent = "Please wait…";
    (mode === "signup" ? cloud.signUp(name, email, pass) : cloud.signIn(email, pass))
      .then(function (r) {
        btn.disabled = false;
        btn.textContent = label;
        if (r.confirm) {
          setAuthMode("signin");
          $("#authEmail").value = email;
          setErr("authEmail", "We sent a confirmation link to " + email + ". Click it, then sign in here.");
          return;
        }
        $("#authModal").close();
        renderProfile();
        var me = currentUser();
        toast(
          mode === "signup"
            ? "Welcome to Crema, " + me.name.split(" ")[0] + "!"
            : "Welcome back, " + me.name.split(" ")[0] + "!"
        );
        var cb2 = authAfter;
        authAfter = null;
        if (cb2) cb2();
        else refreshCurrentPage();
      })
      .catch(function (err) {
        btn.disabled = false;
        btn.textContent = label;
        var f = friendlyAuthError(err);
        setErr(f.field, f.msg);
      });
    return;
  }

  if (authMode === "signup") {
    all[email] = { name: name, email: email, pass: hashPass(email, pass), favs: [] };
    saveUsers(all);
  }
  store.set("session", email);
  $("#authModal").close();
  renderProfile();
  toast(
    authMode === "signup"
      ? "Welcome to Crema, " + name.split(" ")[0] + "!"
      : "Welcome back, " + all[email].name.split(" ")[0] + "!"
  );
  var cb = authAfter;
  authAfter = null;
  if (cb) cb();
  else refreshCurrentPage();
}
function signOut() {
  cloud.signOut();
  store.set("session", null);
  $("#profileMenu").hidden = true;
  renderProfile();
  toast("Signed out");
  refreshCurrentPage();
  location.hash = "#/";
}
function toggleProfileMenu() {
  var u = currentUser(),
    m = $("#profileMenu");
  if (!u) {
    openGate("signin");
    return;
  }
  m.innerHTML =
    '<div class="who"><b>' +
    esc(u.name) +
    "</b>" +
    esc(u.email) +
    '</div><a href="#/favourites">' + LI("bookmark") + 'My cafe journal <span class="count">' +
    u.favs.length +
    "</span></a>" +
    (canInstall() ? '<button type="button" id="installMenuBtn">' + LI("phone") + 'Install the app</button>' : "") +
    '<button type="button" data-feedback>' + LI("chat") + 'Send feedback</button>' +
    '<button type="button" id="toCafeBtn">' + LI("cup") + 'Own a cafe? Switch</button>' +
    '<button type="button" id="signOutBtn">' + LI("out") + 'Sign out</button>';
  m.hidden = !m.hidden;
  $("#signOutBtn").onclick = signOut;
  $("#toCafeBtn").onclick = function () {
    var b = this;
    b.disabled = true;
    (cloud.on() ? cloud.moveTo("cafe") : Promise.reject(new Error("offline"))).then(goToCafeSide).catch(function (e) {
      console.warn("Crema:", e);
      b.disabled = false;
      toast("Couldn't switch. Check your internet and try again.");
    });
  };
  if ($("#installMenuBtn"))
    $("#installMenuBtn").onclick = function () {
      m.hidden = true;
      installApp();
    };
}

function isFav(id) {
  var u = currentUser();
  return !!(u && u.favs.indexOf(id) > -1);
}
function toggleFav(id, done) {
  var u = currentUser();
  if (!u) {
    openAuth("Sign in to keep your own list of favourite cafes.", function () {
      toggleFav(id, done);
    });
    return;
  }
  var all = users(),
    me = all[u.email],
    i = me.favs.indexOf(id),
    c = cafeById(id);
  if (i > -1) {
    me.favs.splice(i, 1);
    toast("Removed from your favourites");
  } else {
    me.favs.unshift(id);
    toast("Saved " + c.name + " to your favourites");
    if (me.wish && me.wish.indexOf(id) > -1) me.wish.splice(me.wish.indexOf(id), 1);
  }
  saveUsers(all);
  renderProfile();
  if (done) done();
  $$('[data-heart="' + id + '"], #dHeart').forEach(function (h) {
    h.classList.remove("pop");
    void h.offsetWidth;
    h.classList.add("pop");
  });
}
