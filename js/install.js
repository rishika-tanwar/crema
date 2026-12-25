/* ==========================================================================
   Crema · install.js
   Put Crema on the phone's home screen like an app.
   - Android / Chrome / Edge: the browser offers it; we show our own small card.
   - iPhone / iPad (Safari): no install prompt exists, so the card shows the two taps.
   The card shows once after sign-in on phones; "Not now" hides it for 2 weeks.
   "Install the app" in the profile menu is always there until it's installed.
   ========================================================================== */

var installPrompt = null;
var INSTALL_ICON = '<svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14"/></svg>';
var SHARE_ICON =
  '<svg viewBox="0 0 24 24" class="ios-share"><path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>';

function isInstalledApp() {
  return (
    (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true
  );
}
function isIOS() {
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}
function canInstall() {
  return !isInstalledApp() && (!!installPrompt || isIOS());
}

function installApp() {
  if (installPrompt) {
    var p = installPrompt;
    installPrompt = null;
    p.prompt();
    p.userChoice.then(function (c) {
      if (c.outcome === "accepted") hideInstallCard();
    });
    return;
  }
  if (isIOS()) showInstallCard(true);
}

function hideInstallCard() {
  var c = $("#installCard");
  if (c) c.hidden = true;
}

function showInstallCard(force) {
  var c = $("#installCard");
  if (!c || !canInstall()) return;
  if (!force) {
    if (!matchMedia("(max-width: 820px)").matches) return;
    if (Date.now() < store.get("installSnooze", 0)) return;
  }
  var ios = !installPrompt && isIOS();
  c.innerHTML =
    '<img src="icons/icon-192.png" alt="" class="ic-logo">' +
    '<div class="ic-text"><b>Get the Crema app</b>' +
    (ios
      ? "<small>Tap " + SHARE_ICON + " <em>Share</em>, then <em>Add to Home Screen</em>.</small>"
      : "<small>Opens like an app, full screen, one tap away.</small>") +
    "</div>" +
    (ios ? "" : '<button type="button" class="ic-go" id="installGo">Install</button>') +
    '<button type="button" class="ic-x" id="installNo" aria-label="Not now">×</button>';
  c.hidden = false;
  if (!ios) $("#installGo").onclick = installApp;
  $("#installNo").onclick = function () {
    store.set("installSnooze", Date.now() + 14 * 864e5);
    hideInstallCard();
  };
}

window.addEventListener("beforeinstallprompt", function (e) {
  e.preventDefault();
  installPrompt = e;
  if (currentUser() && $("#gate").hidden)
    setTimeout(function () {
      showInstallCard(false);
    }, 4000);
});
window.addEventListener("appinstalled", function () {
  installPrompt = null;
  hideInstallCard();
  toast("Crema is on your home screen");
});

// iPhone: no browser event, so offer it a little after sign-in.
if (isIOS() && !isInstalledApp())
  setTimeout(function () {
    if (currentUser() && $("#gate").hidden) showInstallCard(false);
  }, 6000);

// Offline support and fast start (needs https or localhost; skipped when opened as a file).
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  });
}
