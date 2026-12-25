/* ==========================================================================
   Crema · now.js
   "Open now" on the home page: four cafes in your city that suit the hour and
   are actually open. Mornings lean to coffee, evenings to rooftops. The four
   change every day, so there's a reason to look again tomorrow.
   ========================================================================== */

const openNow = (() => {
  const HOW_MANY = 4;

  // Which moods suit which part of the day (`until` is the hour it ends)
  const DAY_PARTS = [
    { until: 5, when: "for a late night", moods: ["dessert", "romantic", "cozy"] },
    { until: 11, when: "for the morning", moods: ["coffee", "heritage", "budget"] },
    { until: 16, when: "for the afternoon", moods: ["work", "coffee", "aesthetic"] },
    { until: 19, when: "around sunset", moods: ["rooftop", "dessert", "cozy"] },
    { until: 24, when: "for tonight", moods: ["rooftop", "romantic", "dessert"] }
  ];

  function choose(city, part) {
    const today = new Date().toDateString();
    // Same day, same order; a new day shuffles it
    const daily = cafe => (hashStr(today + cafe.id) % 100) / 100;
    const fit = cafe => {
      const i = part.moods.findIndex(m => cafe.kinds.includes(m));
      return (i < 0 ? 0 : 3 - i) + ratingOf(cafe) + daily(cafe) * 2;
    };
    const known = cafesIn(city).filter(c => openStatus(c) !== null);
    const open = known.filter(c => openStatus(c));
    const byFit = (a, b) => fit(b) - fit(a);
    // At 4 in the morning nothing is open: show where to go once it is
    return open.length >= 2
      ? { cafes: open.sort(byFit).slice(0, HOW_MANY), open: true }
      : { cafes: known.sort(byFit).slice(0, HOW_MANY), open: false };
  }

  function render() {
    const city = lastCity();
    const part = DAY_PARTS.find(p => new Date().getHours() < p.until);
    const pick = choose(city, part);

    $("#now").hidden = !pick.cafes.length;
    if (!pick.cafes.length) return;

    $("#nowTitle").textContent = pick.open ? `Open right now in ${city}` : `First cups in ${city}`;
    $("#nowSub").innerHTML =
      (pick.open ? `Good places ${part.when}.` : "Nothing is open at this hour. These are worth waking up for.") +
      ` Not in ${esc(city)}? <a href="#/" data-change-city>Change city</a>`;
    $("#nowGrid").innerHTML = pick.cafes.map(cafeTile).join("");
    realPhotos.hydrate($("#nowGrid"));
  }

  function start() {
    render();
    $("#nowGrid").addEventListener("click", e => {
      const card = e.target.closest("[data-cafe]");
      if (card) openCafe(card.dataset.cafe);
    });
    $("#nowSub").addEventListener("click", e => {
      if (!e.target.closest("[data-change-city]")) return;
      e.preventDefault();
      focusFinder();
    });
  }

  return { start, render };
})();
