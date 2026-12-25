/* ==========================================================================
   Crema · how.js  ·  "How it works", in four pictures
   One code, the guest's, for a Brew Pass coffee and for an offer. The same
   pictures are in a dropdown on the Brew Pass page, closed at first, and in a
   window anything with [data-how] opens.
   ========================================================================== */
var howItWorks = (() => {
  const milk = "#fbf3e7", bean = "#2b1d16", roast = "#5b3a2d", gold = "#d9b46f", rose = "#a2525f", leaf = "#566a4c";
  const phone = (x, inner) => `<rect x="${x + 4}" y="14" width="92" height="160" rx="16" fill="${bean}" opacity=".2"/><rect x="${x}" y="8" width="92" height="160" rx="16" fill="${bean}"/><rect x="${x + 6}" y="14" width="80" height="148" rx="11" fill="${milk}"/>${inner}`;
  // A code in a cup, the same shape as the real one at the counter
  const mug = (x, y) => `<g transform="translate(${x} ${y})"><path d="M44 10h6a8 8 0 0 1 0 17h-6" fill="none" stroke="${roast}" stroke-width="5"/><path d="M0 0h46v34a14 14 0 0 1-14 14H14A14 14 0 0 1 0 34Z" fill="${roast}"/><path d="M7 7h9v9H7ZM30 7h9v9h-9ZM7 28h9v9H7ZM20 7h5v5h-5ZM20 17h9v5h-9ZM32 21h7v5h-7ZM22 27h5v10h-5ZM31 31h8v6h-8Z" fill="${milk}"/></g>`;
  const PICTURES = {
    pick: phone(64, `<path d="M78 38h64v14a8 8 0 0 1-16 0 8 8 0 0 1-16 0 8 8 0 0 1-16 0 8 8 0 0 1-16 0Z" fill="${rose}"/><path d="M82 62h56v30H82Z" fill="#e2d2bd"/><path d="M90 68h16v24H90ZM114 68h18v14h-18Z" fill="${roast}"/><rect x="78" y="104" width="64" height="18" rx="6" fill="${leaf}"/><rect x="78" y="130" width="64" height="18" rx="6" fill="#e2d2bd"/>`) +
      `<path d="M136 116c5-3 9 0 10 5l5 21 15 3c8 2 11 8 9 16l-4 15h-32l-20-27c-4-6 3-11 8-7l10 8-6-27c0-3 2-6 5-7Z" fill="#c79a7c"/>`,
    show: phone(64, `<rect x="70" y="14" width="80" height="148" rx="11" fill="#33463a"/><path d="M98 48c-4-6 4-8 0-14M111 48c-4-6 4-8 0-14" fill="none" stroke="${milk}" stroke-width="3" stroke-linecap="round"/><path d="M80 56h56v44a16 16 0 0 1-16 16H96a16 16 0 0 1-16-16Z" fill="${milk}"/><path d="M135 66h4a10 10 0 0 1 0 22h-4" fill="none" stroke="${milk}" stroke-width="5"/><path d="M87 63h13v13H87ZM116 63h13v13h-13ZM87 91h13v13H87ZM104 63h7v7h-7ZM104 80h11v7h-11ZM119 82h10v7h-10ZM106 93h7v11h-7ZM118 95h11v9h-11Z" fill="${bean}"/><path d="M90 136h40" stroke="${gold}" stroke-width="6" stroke-linecap="round"/>`),
    scan: phone(64, mug(85, 46) + `<path d="M78 52V38h14M128 38h14v14M142 88v14h-14M92 102H78V88" fill="none" stroke="${rose}" stroke-width="4" stroke-linecap="round"/><rect x="78" y="122" width="64" height="24" rx="8" fill="${leaf}"/><path d="m101 134 6 6 12-12" fill="none" stroke="${milk}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`) +
      `<path d="M52 176c0-20 4-34 14-42l4 42ZM168 176c0-20-4-34-14-42l-4 42Z" fill="#c79a7c"/>`,
    sip: `<circle cx="114" cy="98" r="76" fill="${bean}" opacity=".18"/><circle cx="110" cy="92" r="76" fill="${milk}"/><circle cx="110" cy="92" r="62" fill="none" stroke="${gold}" stroke-width="2"/><rect x="156" y="82" width="30" height="20" rx="10" fill="#cdb69b"/><circle cx="110" cy="92" r="48" fill="#e2d2bd"/><circle cx="110" cy="92" r="41" fill="#7d4f3a"/><path d="M110 118C90 104 82 95 82 85a14 14 0 0 1 28-4 14 14 0 0 1 28 4c0 10-8 19-28 33Z" fill="${milk}"/>` +
      `<g transform="rotate(-14 172 42)"><circle cx="172" cy="42" r="27" fill="${leaf}"/><circle cx="172" cy="42" r="21" fill="none" stroke="${milk}" stroke-width="2" stroke-dasharray="4 4"/><path d="m162 42 7 7 14-14" fill="none" stroke="${milk}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>`
  };
  const STEPS = [
    ["pick", "Pick", "Tap the cafe you’re in, or one of the offers."],
    ["show", "Show", "Your code opens. Show it at the counter."],
    ["scan", "They scan", "The cafe scans it and taps Confirm."],
    ["sip", "Sip", "That’s it. Your coffee or your discount is sorted."]
  ];
  const html = () => `<ol class="hw-steps">${STEPS.map(([art, title, text], i) => `<li class="hw-${art}"><svg viewBox="0 0 220 176" aria-hidden="true">${PICTURES[art]}</svg><h3><span>${i + 1}</span>${title}</h3><p>${text}</p></li>`).join("")}</ol>
    <p class="hw-line">There’s only one code, and it’s yours. Like a cinema ticket, you show it, they scan it, and it’s used.</p>
    <dl class="hw-pay"><div><dt>With Brew Pass</dt><dd>You pay nothing at the counter. You already paid for the pass.</dd></div><div><dt>With an offer</dt><dd>You pay the cafe, just a little less. You don’t need Brew Pass.</dd></div></dl>`;

  // The dropdown. It stays as the visitor left it when the page redraws itself.
  let opened = false;
  const drop = () => `<details class="hw-drop"${opened ? " open" : ""}><summary><span class="hw-peek" aria-hidden="true">${STEPS.map(([art]) => `<span class="hw-${art}"><svg viewBox="0 0 220 176">${PICTURES[art]}</svg></span>`).join("")}</span>
    <span class="hw-words"><h2>How it works</h2><small>Pick, show, scan, sip. Four small steps.</small></span>
    <svg class="hw-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><div class="hw-inside">${html()}</div></details>`;
  document.addEventListener("toggle", e => {
    if (e.target.matches(".hw-drop")) opened = e.target.open;
  }, true);

  let dialog;
  function open() {
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "modal hw-modal";
      dialog.setAttribute("aria-labelledby", "hwTitle");
      dialog.innerHTML = `<div class="modal-card"><div class="modal-head"><h2 id="hwTitle">How it works</h2><button type="button" class="icon-btn" data-x aria-label="Close">${ICON.close}</button></div>${html()}</div>`;
      document.body.append(dialog);
      dialog.addEventListener("click", e => {
        if (e.target === dialog || e.target.closest("[data-x]")) dialog.close();
      });
    }
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  document.addEventListener("click", e => {
    if (e.target.closest("[data-how]")) open();
  });
  return { drop, open };
})();
