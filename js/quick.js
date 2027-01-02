/* ==========================================================================
   Crema · quick.js
   Opens the search from anywhere: the button in the top bar, "/" or Ctrl+K.
   The box itself is ui/src/search.jsx.
   ========================================================================== */
const quick = (() => {
  function open() {
    if (!$("dialog[open]") && $("#gate").hidden) cremaUI.search();
  }

  function start() {
    $("#quickBtn").onclick = open;
    document.addEventListener("keydown", e => {
      const typing = e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
      const slash = e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey;
      const k = (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k";
      if (!slash && !k) return;
      e.preventDefault();
      open();
    });
  }

  return { start, open };
})();
