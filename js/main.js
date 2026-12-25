/* ==========================================================================
   Crema · main.js
   Start the app
   ========================================================================== */

/* ---------------- Start ---------------- */
preview.start(); // two designs to choose between, see js/preview.js
applyTheme(store.get("theme", preview.evening ? "dark" : "light"));
buildHome();
buildMoods();
finder.start();
openNow.start();
HL.inject(document);
drawCups($("#cups"));
bind();
// Crema-styled dropdowns on Explore (instead of the browser's own lists)
fancySelect($("#moodSelect"), {
  className: "cdrop--mood",
  emptyItem: "Any mood",
  icon: function (v) {
    var m = MOODS.filter(function (x) {
      return x.kind === v;
    })[0];
    return m ? m.emoji : v === "cozy" ? LI("heart") : LI("cup");
  }
});
fancySelect($("#cityPick"), { className: "cdrop--city", search: "Search cities" });
fancySelect($("#sortSelect"), {
  className: "cdrop--sort",
  buttonIcon: LI("sort"),
  icon: function (v) {
    return LI({ best: "star", loved: "heart", price: "coin", name: "az", near: "pin" }[v] || "sort");
  }
});
// ...and on the home page search
fancySelect($("#stateSelect"), { className: "cdrop--field", search: "Search states", hideEmpty: true });
fancySelect($("#citySelect"), { className: "cdrop--field", hideEmpty: true });
fancySelect($("#kindSelect"), {
  className: "cdrop--field",
  unsetValue: "all",
  itemLabel: function (v, text) {
    return v === "all" ? "Any kind of cafe" : text;
  },
  icon: function (v) {
    var m = MOODS.filter(function (x) {
      return x.kind === v;
    })[0];
    return m ? m.emoji : LI(v === "cozy" ? "heart" : "cup");
  }
});
renderProfile();
route();
cloud.start(function () {
  if (cloud.configured()) {
    renderProfile();
    refreshCurrentPage();
  }
  if (!currentUser() && $("#gate").hidden) openGate("signup");
});
if (!currentUser()) openGate("signup");
// Newest cities and Google cafes. "busy" means this browser is checking Google for a city right now.
live.start(function (why) {
  if (why === "busy") {
    if (currentPage() === "explore") renderResults();
  } else refreshLiveViews();
});
runSplash(function () {
  if (currentUser()) showSoundInvite();
  else $("#gateName").focus();
});
