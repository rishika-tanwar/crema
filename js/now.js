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
    { until: 5, title: city => `Still up? Try these in ${city}`, moods: ["dessert", "romantic", "cozy"] },
    { until: 11, title: city => `Good morning, ${city}`, moods: ["coffee", "heritage", "budget"] },
    { until: 16, title: city => `This afternoon in ${city}`, moods: ["work", "coffee", "aesthetic"] },
    { until: 19, title: city => `Around sunset in ${city}`, moods: ["rooftop", "dessert", "cozy"] },
    { until: 24, title: city => `Tonight in ${city}`, moods: ["rooftop", "romantic", "dessert"] }
  ];

  // One honest line about why this cafe is here
  function reason(cafe) {
    const dish = (cafe.dishes || [])[0];
    if (dish) return `${cafe.area}. Order the ${dish}.`;
    return cafe.ratingCount ? `${cafe.area}. ${cafe.ratingCount.toLocaleString("en-IN")} Google reviews.` : cafe.area;
  }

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

  function cardHtml(cafe) {
    const line = hoursLine(cafe);
    return `
      <button type="button" class="now-card" data-cafe="${cafe.id}">
        <span class="photo" style="display:block;background:${grad(cafe.name)}">${photoHtml(cafe, 480, 600, true)}</span>
        <b>${esc(cafe.name)}</b>
        <span class="now-why">${esc(reason(cafe))}</span>
        ${line ? `<span class="now-open${openStatus(cafe) ? "" : " later"}">${line}</span>` : ""}
      </button>`;
  }

  function render() {
    const city = lastCity();
    const part = DAY_PARTS.find(p => new Date().getHours() < p.until);
    const pick = choose(city, part);

    $("#finalCity").textContent = city;
    $("#now").hidden = !pick.cafes.length;
    if (!pick.cafes.length) return;

    $("#nowTitle").textContent = pick.open ? part.title(city) : `${city} is asleep`;
    $("#nowSub").innerHTML =
      (pick.open ? "All open as you read this." : "Nothing’s open at this hour. Here’s where to go when it is.") +
      ` Not in ${esc(city)}? <a href="#/" data-change-city>Change city</a>`;
    $("#nowGrid").innerHTML = pick.cafes.map(cardHtml).join("");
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
