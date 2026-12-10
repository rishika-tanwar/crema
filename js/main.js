/* ==========================================================================
   Crema · main.js
   Start the app
   ========================================================================== */

/* ---------------- Start ---------------- */
applyTheme(store.get("theme", "light"));
buildHome();
buildMoods();
bind();
renderProfile();
route();
cloud.start(function(){
  if (cloud.configured()) { renderProfile(); refreshCurrentPage(); }
  if (!currentUser() && $("#gate").hidden) openGate("signup");
});
if (!currentUser()) openGate("signup");
runSplash(function(){ if (currentUser()) showSoundInvite(); else $("#gateName").focus(); });
