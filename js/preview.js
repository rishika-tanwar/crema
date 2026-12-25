/* ==========================================================================
   Crema · preview.js
   Only for the preview: two designs of the same site, to choose between.
     Design 1  the warm daytime cafe     (nothing added to the address)
     Design 2  the evening menu          (?design=2, styled in css/evening.css)
   Once one is chosen, delete this file, the other design, and the two lines
   in index.html and main.js that mention them.
   ========================================================================== */

const preview = (() => {
  const evening = new URLSearchParams(location.search).get("design") === "2";

  function start() {
    const switcher = document.createElement("nav");
    switcher.className = "design-switch";
    switcher.setAttribute("aria-label", "Preview designs");
    switcher.innerHTML = `
      <a href="?design=1"${evening ? "" : ' aria-current="page"'}>Design 1</a>
      <a href="?design=2"${evening ? ' aria-current="page"' : ""}>Design 2</a>`;
    // Stay on the same page when switching
    switcher.addEventListener("click", e => {
      const link = e.target.closest("a");
      if (link) link.href = link.getAttribute("href").split("#")[0] + location.hash;
    });
    document.body.appendChild(switcher);
    if (!evening) return;

    document.documentElement.dataset.design = "evening";
    $(".hero h1").innerHTML = "Pull up a chair. <em>We know a place</em>";
    // The tray of cups moves up to be the picture in the hero
    const photo = $(".hero-photo");
    photo.className = "hero-cups";
    photo.removeAttribute("role");
    photo.removeAttribute("aria-label");
    photo.append($("#cups"));
  }

  return { evening, start };
})();
