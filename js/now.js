/* ==========================================================================
   Crema · now.js
   "Open right now" on the home page: four cafes where you are (js/locate.js)
   that suit the hour and are actually open. Mornings lean to coffee, evenings to rooftops. The four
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
    const all = cafesIn(city);
    const known = all.filter(c => openStatus(c) !== null);
    const open = known.filter(c => openStatus(c));
    const byFit = (a, b) => fit(b) - fit(a);
    if (!known.length) return { cafes: all.sort(byFit).slice(0, HOW_MANY), noHours: true };
    // At 4 in the morning nothing is open: show where to go once it is
    return open.length >= 2
      ? { cafes: open.sort(byFit).slice(0, HOW_MANY), open: true }
      : { cafes: known.sort(byFit).slice(0, HOW_MANY), open: false };
  }

  // What the section says right now. ui/src/home.jsx draws it.
  function look() {
    const here = nearMe.status();
    // Never guess a city: until we know, ask
    if (here.how === "unknown")
      return { here, title: "What’s open right now?", line: "Share your location to see cafes near you, or pick your city.", cafes: [] };

    const city = lastCity();
    const part = DAY_PARTS.find(p => new Date().getHours() < p.until);
    const pick = choose(city, part);
    return {
      here,
      cafes: pick.cafes,
      title: `${pick.open ? "Open right now" : pick.noHours ? "Worth a visit" : "First cups"} in ${city}`,
      line: [
        pick.noHours
          ? "Check the hours before you go."
          : pick.open
            ? `Good places ${part.when}.`
            : "Nothing is open at this hour. These are worth waking up for.",
        here.how === "near" && here.far
          ? `It’s the closest Crema city to you, about ${here.far} km away.`
          : here.how === "near" && here.rough
            ? "Your device gave us a rough location, so change the city if it’s off."
            : ""
      ].join(" ").trim()
    };
  }

  return { look };
})();
