/* ==========================================================================
   Crema · passport.js
   Coffee passport badges
   ========================================================================== */

/* ---------- Coffee passport ---------- */
function visitedList(u) {
  var mem = u.memories || {};
  return Object.keys(mem)
    .filter(function (id) {
      return mem[id].visited && cafeById(id);
    })
    .map(function (id) {
      return { cafe: cafeById(id), mem: mem[id] };
    })
    .sort(function (a, b) {
      return (a.mem.date || "").localeCompare(b.mem.date || "");
    });
}
var CITY_LINES = {
  Delhi: "From coffee house adda to Khan Market brunch.",
  Pune: "Bun maska and Shrewsbury royalty.",
  Goa: "Susegad, one slow cup at a time.",
  Chennai: "Filter coffee, the proper way.",
  Chandigarh: "City Beautiful, coffee beautiful.",
  Ahmedabad: "Chai in the old city, cake on CG Road.",
  Jaipur: "Pink City, perfectly caffeinated.",
  Mumbai: "From cutting chai to cold brew.",
  Bengaluru: "Filter coffee royalty.",
  Hyderabad: "Chai, Osmania biscuits and Charminar.",
  Kolkata: "Adda champion of Park Street."
};
function renderPassport(u, photoCount) {
  var v = visitedList(u),
    byCity = {},
    rated = 0;
  v.forEach(function (x) {
    byCity[x.cafe.city] = (byCity[x.cafe.city] || 0) + 1;
    if (x.mem.rating) rated++;
  });
  var cities = Object.keys(byCity).length;
  var nextCity =
    CITY_LIST.map(function (x) {
      return x.city;
    }).filter(function (c) {
      return !byCity[c];
    })[0] || lastCity();
  var badges = [
    {
      icon: LI("cup"),
      name: "First sip",
      need: 1,
      have: v.length,
      catchy: "Every love story starts with one cup.",
      how: "Save any cafe, then tick “I've been here”.",
      go: "journal"
    },
    {
      icon: LI("repeat"),
      name: "Regular",
      need: 5,
      have: v.length,
      catchy: "They know your order by now.",
      how: "Mark 5 cafes as visited.",
      go: "journal"
    },
    {
      icon: LI("map"),
      name: "Cafe hopper",
      need: 10,
      have: v.length,
      catchy: "Ten cafes. Zero regrets.",
      how: "Mark 10 cafes as visited.",
      go: "journal"
    },
    {
      icon: LI("compass"),
      name: "Across India",
      need: 5,
      have: cities,
      catchy: "Many cities, one coffee map.",
      how: "Visit cafes in 5 different cities.",
      go: "city:" + nextCity
    },
    {
      icon: LI("star"),
      name: "Critic",
      need: 5,
      have: rated,
      catchy: "Your stars, your verdict.",
      how: "Give your own star rating to 5 visits.",
      go: "journal"
    },
    {
      icon: LI("camera"),
      name: "Shutterbug",
      need: 5,
      have: photoCount || 0,
      catchy: "Snap it before you sip it.",
      how: "Add 5 memory photos to your saved cafes. Only you can see them.",
      go: "journal"
    }
  ];
  // City badges grow with every new city, so they live in one expandable list
  var cityBadges = CITY_LIST.map(function (x) {
    var c = x.city;
    return {
      name: c,
      need: 5,
      have: byCity[c] || 0,
      line: CITY_LINES[c] || "Own the city's cafe scene.",
      go: "city:" + c
    };
  }).sort(function (a, b) {
    return b.have - a.have || a.name.localeCompare(b.name);
  });
  var cityEarned = cityBadges.filter(function (b) {
    return b.have >= b.need;
  }).length;
  var earned =
    badges.filter(function (b) {
      return b.have >= b.need;
    }).length + cityEarned;
  var total = badges.length + cityBadges.length;
  var months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  var stamps = v
    .map(function (x) {
      var c = x.cafe,
        h = hashStr(c.id),
        col = ["#7a4a3f", "#52644c", "#45706c", "#7c663d", "#8a5e70"][h % 5];
      var d = x.mem.date ? new Date(x.mem.date + "T00:00") : null;
      return (
        '<button type="button" class="stamp" data-open="' +
        c.id +
        '" title="' +
        esc(c.name) +
        '" style="--ink:' +
        col +
        ";--rot:" +
        ((h % 17) - 8) +
        'deg">' +
        '<span class="stamp-city">' +
        esc(c.city.toUpperCase()) +
        "</span><b>" +
        esc(initials(c.name)) +
        '</b><span class="stamp-name">' +
        esc(c.name) +
        "</span>" +
        '<span class="stamp-date">' +
        (d ? d.getDate() + " " + months[d.getMonth()] + " " + String(d.getFullYear()).slice(2) : "VISITED") +
        "</span></button>"
      );
    })
    .join("");
  $("#passport").hidden = false;
  $("#passport").innerHTML =
    '<div class="passport-head"><div><h2>Coffee passport</h2><p class="passport-sub">' +
    plural(v.length, "stamp") +
    ", " +
    earned +
    " of " +
    total +
    " badges. " +
    (matchMedia("(hover: none)").matches
      ? "Tap a badge to start earning it."
      : "Hover a badge to see how to earn it. Click it to start.") +
    '</p></div><span class="passport-crest">' +
    LI("cup") +
    " CREMA</span></div>" +
    '<div class="passport-page"><div class="stamps">' +
    (stamps ||
      '<p class="muted" style="margin:0">Your stamps land here. Tick “I\'ve been here” on a saved cafe to get your first one.</p>') +
    "</div></div>" +
    '<div class="badges">' +
    badges
      .map(function (b) {
        var done = b.have >= b.need,
          pct = Math.min(100, Math.round((b.have / b.need) * 100));
        return (
          '<button type="button" class="badge-card' +
          (done ? " earned" : "") +
          '" data-go="' +
          esc(b.go) +
          '" aria-label="' +
          esc(b.name + ". " + b.how) +
          '">' +
          '<span class="badge-icon"><em>' +
          b.icon +
          "</em></span><div><b>" +
          esc(b.name) +
          "</b><small>" +
          (done ? "Earned" : Math.min(b.have, b.need) + " / " + b.need) +
          '</small><i style="--p:' +
          pct +
          '%"></i></div>' +
          '<span class="badge-tip" role="tooltip"><strong>' +
          esc(b.catchy) +
          "</strong><span><b>How to get it:</b> " +
          esc(b.how) +
          "</span><em>" +
          (done ? "Earned. Keep going" : "Click it, get it") +
          "</em></span></button>"
        );
      })
      .join("") +
    "</div>" +
    '<details class="city-badges"' +
    (cityBadgesOpen ? " open" : "") +
    '><summary><span class="cb-pin">' +
    LI("pin") +
    "</span><span><b>City badges</b><small>Visit 5 cafes in a city to earn its badge</small></span>" +
    "<em>" +
    cityEarned +
    " of " +
    cityBadges.length +
    ' earned</em><span class="cb-caret" aria-hidden="true"></span></summary><div class="cb-list">' +
    cityBadges
      .map(function (b) {
        var done = b.have >= b.need,
          pct = Math.min(100, Math.round((b.have / b.need) * 100));
        return (
          '<button type="button" class="cb-row' +
          (done ? " earned" : "") +
          '" data-go="' +
          esc(b.go) +
          '" title="' +
          esc(b.line) +
          '"><span>' +
          esc(b.name) +
          '</span><i style="--p:' +
          pct +
          '%"></i><small>' +
          (done ? "Earned" : Math.min(b.have, b.need) + " / " + b.need) +
          "</small></button>"
        );
      })
      .join("") +
    "</div></details>";
  $("#passport .city-badges").addEventListener("toggle", function (e) {
    cityBadgesOpen = e.target.open;
  });
}
var cityBadgesOpen = false;
function badgeGo(go) {
  if (go.indexOf("city:") === 0) {
    var c = go.slice(5);
    toast("Find a cafe in " + c + ", save it, then tick “I've been here”.");
    goExplore(c, "all");
    return;
  }
  var u = currentUser();
  if (journalTab !== "fav") {
    journalTab = "fav";
    renderFavourites();
  }
  if (!u || !u.favs.length) {
    toast("Save a cafe with the heart first, then come back to tick it off.");
    goExplore(lastCity(), "all");
    return;
  }
  var first = $("#favGrid .memory");
  if (first) {
    first.scrollIntoView({ behavior: "smooth", block: "center" });
    first.classList.add("pulse-hl");
    setTimeout(function () {
      first.classList.remove("pulse-hl");
    }, 1600);
  }
  toast("Tick “I've been here”, give your stars and add a photo.");
}
