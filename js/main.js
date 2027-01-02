/* ==========================================================================
   Crema · main.js
   Start the app
   ========================================================================== */

/* ---------------- Start ---------------- */
applyTheme(store.get("theme", "light"));
cremaUI.ready(); // the page is drawn with the cafes now (ui/src/main.jsx)
sky.home();
quick.start();
brew.touches();
play.start();
HL.inject(document);
drawCups($("#cups"));
bind();
renderProfile();
route();
cloud.start(function () {
  if (goToCafeSide()) return; // they moved to the cafe side on another device
  if (cloud.configured()) {
    renderProfile();
    refreshCurrentPage();
  }
  if (!currentUser() && currentPage() !== "home" && $("#gate").hidden) route();
});
// Newest cities and Google cafes. "busy" means this browser is checking Google for a city right now.
live.start(function (why) {
  if (why === "busy") {
    if (currentPage() === "explore") renderResults();
  } else refreshLiveViews();
});
runSplash(function () {
  if ($("#gate").hidden) showSoundInvite();
  else focusGate();
});
