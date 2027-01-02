/* ==========================================================================
   Crema · live.js
   Cities and cafes kept up to date by the daily Google sync (Supabase tables
   "cities" and "cafes"). The hand-picked cafes in data.js always stay; Google
   finds are added next to them. The last download is kept in this browser so
   pages open instantly and still work offline.
   ========================================================================== */
var cityCafes = null; // the cafes by city, kept by cafesIn in js/home.js
var live = (function () {
  /* Hand-picked cafes: add the moods their own write-up already points to
     (a "rooftop" in the address, "books" or "Wi-Fi" in the note, cakes on the menu…). */
  (function () {
    var RULES = [
      ["rooftop", /rooftop|roof top|terrace|top floor|top-floor|sky lounge/],
      [
        "work",
        /\bwork|wi-?fi|laptop|librar|books?\b|bookstore|quiet|co-?working|meetings|specialty coffee|roaster|coffee bar|pour over|opens early/
      ],
      [
        "romantic",
        /date|couple|romantic|view|garden|lake|river|sea|beach|candle|sunset|fine dining|upscale|elegant/
      ],
      [
        "cozy",
        /cos(y|ier)|coz(y|ier)|warm|homely|little|tiny|small|corner|nook|relaxed|laid-back|calm|bungalow|hideout|hangout/
      ],
      [
        "aesthetic",
        /\bart\b|arty|gallery|decor|interiors|pretty|stylish|instagram|design|chic|beautiful|lovely|themed|vintage/
      ],
      [
        "heritage",
        /\bold\b|oldest|since|heritage|colonial|legacy|classic|iconic|landmark|institution|indian coffee house|19\d\d|18\d\d|restored/
      ],
      [
        "dessert",
        /cake|brownie|waffle|pastr|cheesecake|croissant|hot chocolate|dessert|bakery|bakes|donut|eclair|gelato|chocolate/
      ],
      ["coffee", /specialty coffee|roaster|pour over|cold brew|espresso|filter coffee/]
    ];
    CAFES.forEach(function (c) {
      var text = [c.name, c.area, c.address, c.about, (c.dishes || []).join(" ")].join(" ").toLowerCase();
      RULES.forEach(function (r) {
        if (r[1].test(text) && c.kinds.indexOf(r[0]) < 0) c.kinds.push(r[0]);
      });
      if (c.kinds.indexOf("coffee") > -1 && c.kinds.indexOf("work") < 0) c.kinds.push("work");
      if (c.kinds.indexOf("rooftop") > -1 && c.kinds.indexOf("romantic") < 0) c.kinds.push("romantic");
      if (c.price >= 3 && c.kinds.indexOf("romantic") < 0) c.kinds.push("romantic");
      if (c.price <= 1 && c.kinds.indexOf("budget") < 0) c.kinds.push("budget");
    });
  })();
  var KEY = "crema.live.v1",
    HANDPICKED = CAFES.slice(),
    BASE_CITIES = CITY_LIST.slice();
  var lastSync = null;

  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/&/g, "and")
      .replace(/\b(the|cafe|café|coffee|and|co)\b/g, "")
      .replace(/[^a-z0-9]/g, "");
  }
  // Is this Google place really the same as hand-picked cafe c?
  // Our own pins are neighbourhood estimates, so we match against where we first put them
  // (lat0/lng0) and, once Google confirms a cafe, move the pin to Google's exact spot.
  HANDPICKED.forEach(function (c) {
    c.lat0 = c.lat;
    c.lng0 = c.lng;
    c.hours0 = c.hours;
  });
  // Worked out once: thousands of Google cafes are compared with these on every visit
  var byCity = {},
    plain = new Map();
  HANDPICKED.forEach(function (c) {
    (byCity[c.city] = byCity[c.city] || []).push(c);
    plain.set(c, norm(c.name));
  });
  function onlyOne(c) {
    var n = plain.get(c);
    return (
      byCity[c.city].filter(function (x) {
        return plain.get(x) === n;
      }).length === 1
    );
  }
  function sameCafe(c, r) {
    if (c.city !== r.city) return false;
    var d = km({ lat: c.lat0 != null ? c.lat0 : c.lat, lng: c.lng0 != null ? c.lng0 : c.lng }, r);
    if (d >= 8) return false;
    var n = norm(r.name),
      cn = plain.get(c);
    if (d < 0.06) return true;
    if (!n || !cn) return false;
    if (d < 1.5 && (n === cn || n.indexOf(cn) > -1 || cn.indexOf(n) > -1)) return true;
    // Same distinctive name a little further off: our estimate was off, not a different cafe.
    return d < 8 && n === cn && n.length >= 4 && onlyOne(c);
  }
  // A Google find that's really one of our hand-picked cafes is not listed twice;
  // its Google rating is shown on the hand-picked cafe instead.
  function handpickedFor(r) {
    var here = byCity[r.city] || [];
    for (var i = 0; i < here.length; i++) if (sameCafe(here[i], r)) return here[i];
    return null;
  }
  function isHandpicked(r) {
    return !!handpickedFor(r);
  }
  var meta = {},
    gRating = {};
  /* Google only tells us coffee / desserts / rooftop / budget. To make every mood tab useful,
     guess the rest from what we do know: name, price, rating, review count and hours. */
  function hour(t) {
    // "8:30 AM" -> 8.5, "12 AM" -> 24
    var m = /(\d{1,2})(?::(\d\d))?\s*(AM|PM)?/i.exec(t || "");
    if (!m) return null;
    var h = (Number(m[1]) % 12) + (Number(m[2]) || 0) / 60,
      ap = (m[3] || "").toUpperCase();
    if (ap === "PM") h += 12;
    else if (ap === "AM" && h < 5) h += 24;
    return h;
  }
  function guessKinds(r, base) {
    var n = String(r.name || "").toLowerCase(),
      price = Number(r.price) || 2,
      rating = Number(r.rating) || 4,
      count = Number(r.rating_count) || 0,
      week = Array.isArray(r.hours_week) ? r.hours_week : [];
    var early = week.some(function (d) {
      var o = hour(String(d).split("–")[0]);
      return o !== null && o <= 9;
    });
    var late = week.some(function (d) {
      var c = hour(String(d).split("–")[1]);
      return c !== null && c >= 23.9;
    });
    var k = base.slice(),
      add = function (x) {
        if (k.indexOf(x) < 0) k.push(x);
      };
    if (/rooftop|roof top|terrace|sky|heights|\bon top\b/.test(n)) add("rooftop");
    if (/coffee|roaster|brew|espresso|kaapi|third wave|blue tokai|starbucks|barista/.test(n)) add("coffee");
    if (/bake|patisserie|dessert|cake|chocolate|waffle|gelato|creamery/.test(n)) add("dessert");
    if (k.indexOf("coffee") > -1 || early || /book|librar|work|study|reserve|chapter|desk/.test(n))
      add("work");
    if (
      /haveli|heritage|palace|\bfort\b|mahal|indian coffee house|irani|since \d{4}|\b1[89]\d\d\b|\bold\b|vintage/.test(
        n
      )
    )
      add("heritage");
    if (
      /\bart\b|studio|gallery|design|bloom|flower|bistro|patisserie|aesthetic|modern|story|stories|fenster|white/.test(
        n
      ) ||
      (rating >= 4.6 && count >= 200)
    )
      add("aesthetic");
    if (
      price >= 3 ||
      k.indexOf("rooftop") > -1 ||
      /lounge|terrace|garden|bistro|view|lake|fine dine|patio|courtyard|candle/.test(n) ||
      (late && rating >= 4.5)
    )
      add("romantic");
    if (
      /house|home|nest|nook|corner|cottage|bungalow|garden|hut|\bden\b|attic|kafe|meet|pulp/.test(n) ||
      (price <= 2 && rating >= 4.3)
    )
      add("cozy");
    if (price <= 1) add("budget");
    if (!k.length) add("cozy");
    return k;
  }
  function toCafe(r) {
    var week = Array.isArray(r.hours_week) ? r.hours_week : [];
    var count = Number(r.rating_count) || 0;
    return {
      id: r.id,
      city: r.city,
      name: r.name,
      area: r.area || r.city,
      address: r.address || r.area || "",
      lat: Number(r.lat),
      lng: Number(r.lng),
      price: Math.min(4, Math.max(1, Number(r.price) || 2)),
      rating: Number(r.rating) || 4,
      hours: week[new Date().getDay()] || "",
      kinds: guessKinds(
        r,
        Array.isArray(r.kinds)
          ? r.kinds.filter(function (k) {
              return KINDS[k];
            })
          : []
      ),
      dishes: [],
      about:
        "Rated " +
        (Number(r.rating) || 4).toFixed(1) +
        " on Google by " +
        count.toLocaleString("en-IN") +
        (count === 1 ? " person." : " people."),
      live: true,
      mapsUrl: r.maps_url || "",
      ratingCount: count
    };
  }
  function apply(data) {
    if (!data) return;
    // Cities: the built-in list first, then every active city from the database.
    var seen = {},
      cities = [];
    BASE_CITIES.concat(
      (data.cities || []).map(function (c) {
        return { city: c.city, state: c.state, center: [Number(c.lat), Number(c.lng)] };
      })
    ).forEach(function (c) {
      if (c && c.city && c.state && !seen[c.city]) {
        seen[c.city] = true;
        cities.push(c);
      }
    });
    meta = {};
    (data.cities || []).forEach(function (c) {
      meta[c.city] = {
        city: c.city,
        state: c.state,
        center: [Number(c.lat), Number(c.lng)],
        span: Number(c.span) || 0.2,
        synced: c.last_synced_at ? Date.parse(c.last_synced_at) : 0
      };
    });
    gRating = {};
    HANDPICKED.forEach(function (c) {
      c.lat = c.lat0;
      c.lng = c.lng0;
      c.hours = c.hours0;
      c.verified = false;
    });
    var extra = (data.cafes || [])
      .filter(function (r) {
        if (!(
          r &&
          r.id &&
          r.name &&
          seen[r.city] &&
          isFinite(r.lat) &&
          isFinite(r.lng) &&
          Number(r.rating) >= 4
        ))
          return false;
        var hp = handpickedFor(r);
        if (hp) {
          gRating[hp.id] = { rating: Number(r.rating), count: Number(r.rating_count) || 0 };
          // Google knows exactly where it is and when it's open.
          hp.lat = Number(r.lat);
          hp.lng = Number(r.lng);
          hp.verified = true;
          var wk = Array.isArray(r.hours_week) ? r.hours_week : [];
          if (wk[new Date().getDay()]) hp.hours = wk[new Date().getDay()];
          if (r.maps_url) hp.mapsUrl = r.maps_url;
          return false;
        }
        return true;
      })
      .map(toCafe);
    CAFES.length = 0;
    Array.prototype.push.apply(CAFES, HANDPICKED.concat(extra));
    cityCafes = null; // js/home.js sorts them by city again
    // Only list cities that have cafes. The others appear on their own once the nightly sync fills them.
    var hasCafes = {};
    CAFES.forEach(function (c) {
      hasCafes[c.city] = true;
    });
    CITY_LIST.length = 0;
    Array.prototype.push.apply(
      CITY_LIST,
      cities.filter(function (c) {
        return hasCafes[c.city];
      })
    );
    lastSync =
      data.cafes && data.cafes.length
        ? data.cafes.reduce(function (m, r) {
            return r.last_seen > m ? r.last_seen : m;
          }, "")
        : null;
  }
  function readCache() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "null");
    } catch (e) {
      return null;
    }
  }
  function writeCache(d) {
    try {
      localStorage.setItem(KEY, JSON.stringify(d));
    } catch (e) {
      /* full storage: we just download again next time */
    }
  }

  function rest(path) {
    return fetch(SUPABASE_URL + "/rest/v1/" + path, {
      headers: { apikey: SUPABASE_KEY, Accept: "application/json" }
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }
  function allRows(path) {
    var out = [],
      size = 1000;
    function page(from) {
      return rest(path + "&limit=" + size + "&offset=" + from).then(function (rows) {
        out = out.concat(rows);
        return rows.length === size && from < 20000 ? page(from + size) : out;
      });
    }
    return page(0);
  }
  function download() {
    return Promise.all([
      rest(
        "cities?select=city,state,lat,lng,span,last_synced_at&active=eq.true&order=sort.asc,city.asc"
      ).catch(function () {
        return null;
      }),
      allRows(
        "cafes?select=id,city,name,area,address,lat,lng,rating,rating_count,price,hours_week,kinds,maps_url,last_seen&rating=gte.4&order=rating.desc,id.asc"
      )
    ]).then(function (r) {
      var data = { at: Date.now(), cities: r[0] && r[0].length ? r[0] : (readCache() || {}).cities || [], cafes: r[1] };
      whenQuiet(function () {
        writeCache(data);
      });
      return data;
    });
  }
  /* ---------- Filling cities from visitors' browsers ----------
     The Google key in config.js only works from a browser, so the server's nightly
     sync can't use it. Instead, while someone browses, their browser refreshes up to
     two cities that are due (never filled, or older than 20 hours) and saves the 4★+
     cafes in the database for everyone. The database lets only one browser refresh a
     city at a time and checks every cafe (see supabase/browser-lookups.sql). */
  var DUE = 20 * 3600e3,
    PER_VISIT = 2,
    QUOTA_KEY = "crema.gquota";
  var busy = null,
    filling = false,
    doneThisVisit = 0,
    found = 0,
    onChangeCb = function () {};
  var CAFE_TYPES = [
    "cafe",
    "coffee_shop",
    "tea_house",
    "bakery",
    "dessert_shop",
    "cat_cafe",
    "dog_cafe",
    "confectionery",
    "chocolate_shop"
  ];
  var CAFE_WORDS = /caf[eé]|coffee|chai|roaster|brew|bakery|bakehouse|patisserie|tea room|tea house/i;
  var PRICE = { FREE: 1, INEXPENSIVE: 1, MODERATE: 2, EXPENSIVE: 3, VERY_EXPENSIVE: 4 };
  var FULL = [
    "id",
    "displayName",
    "formattedAddress",
    "addressComponents",
    "location",
    "rating",
    "userRatingCount",
    "priceLevel",
    "types",
    "primaryType",
    "businessStatus",
    "regularOpeningHours",
    "googleMapsURI"
  ];
  var SAFE = [
    "id",
    "displayName",
    "formattedAddress",
    "location",
    "rating",
    "userRatingCount",
    "priceLevel",
    "regularOpeningHours"
  ];
  var fields = FULL;

  function quotaOut() {
    return Date.now() < (Number(localStorage.getItem(QUOTA_KEY)) || 0);
  }
  function isQuota(e) {
    if (!/RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|quota/i.test(String((e && e.message) || e))) return false;
    try {
      localStorage.setItem(QUOTA_KEY, String(Date.now() + 3 * 3600e3));
    } catch (x) {}
    return true;
  }
  function rpc(name, args) {
    return fetch(SUPABASE_URL + "/rest/v1/rpc/" + name, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(args)
    }).then(function (r) {
      if (!r.ok) throw new Error(name + ": HTTP " + r.status);
      return r.json();
    });
  }
  function search(req) {
    return loadGoogle()
      .then(function () {
        return google.maps.importLibrary("places");
      })
      .then(function (lib) {
        return lib.Place.searchByText(Object.assign({ fields: fields, language: "en", region: "in" }, req));
      })
      .then(
        function (r) {
          return (r && r.places) || [];
        },
        function (e) {
          // Some keys don't allow every detail: retry once with the basic ones.
          if (isQuota(e) || fields === SAFE) throw e;
          fields = SAFE;
          return search(req);
        }
      );
  }
  // "Monday: 8:00 AM – 11:00 PM" -> "8 AM – 11 PM"; Google lists Monday first, Crema wants Sunday first.
  function tidyHours(line) {
    return String(line)
      .replace(/^[^:]+:\s*/, "")
      .replace(/[\u202f\u2009\u00a0]/g, " ")
      .replace(/:00\b/g, "")
      .replace(/\s*[–-]\s*/g, " – ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60);
  }
  function weekHours(d) {
    if (!d || d.length !== 7) return [];
    var t = d.map(tidyHours);
    return [t[6], t[0], t[1], t[2], t[3], t[4], t[5]];
  }
  function shortAddress(full, m) {
    var parts = String(full || "")
      .split(/,\s*/)
      .filter(function (x) {
        return x && !/^india$/i.test(x) && x !== m.city && x.indexOf(m.state) !== 0 && !/^\d{6}$/.test(x);
      });
    return parts.join(", ").slice(0, 240);
  }
  function areaOf(p, m, addr) {
    var comps = p.addressComponents || [];
    var want = ["sublocality_level_1", "sublocality", "neighborhood", "sublocality_level_2"];
    for (var i = 0; i < want.length; i++) {
      var c = comps.filter(function (x) {
        return (x.types || []).indexOf(want[i]) > -1;
      })[0];
      if (c && c.longText && c.longText !== m.city) return c.longText.slice(0, 110);
    }
    var bits = addr.split(", ");
    return (bits[bits.length - 1] || m.city).slice(0, 110);
  }
  function kindsOf(name, types, price) {
    var n = name.toLowerCase(),
      k = [];
    if (types.indexOf("coffee_shop") > -1 || /coffee|roaster|brew|espresso/.test(n)) k.push("coffee");
    if (
      types.some(function (x) {
        return ["bakery", "dessert_shop", "confectionery", "chocolate_shop"].indexOf(x) > -1;
      }) ||
      /bake|patisserie|dessert|cake|chocolate/.test(n)
    )
      k.push("dessert");
    if (/rooftop|roof top|terrace|sky/.test(n)) k.push("rooftop");
    if (price === 1) k.push("budget");
    return k;
  }
  function keep(p, m, anyKind) {
    if (
      !p ||
      !p.id ||
      !p.location ||
      typeof p.rating !== "number" ||
      p.rating < 4 ||
      (p.userRatingCount || 0) < 30
    )
      return false;
    if (p.businessStatus && p.businessStatus !== "OPERATIONAL") return false;
    if (
      Math.abs(p.location.lat() - m.center[0]) > m.span * 1.2 ||
      Math.abs(p.location.lng() - m.center[1]) > m.span * 1.2
    )
      return false;
    if (anyKind || !p.types) return true;
    return (
      CAFE_TYPES.indexOf(p.primaryType) > -1 ||
      p.types.some(function (x) {
        return CAFE_TYPES.indexOf(x) > -1;
      }) ||
      CAFE_WORDS.test(String(p.displayName || ""))
    );
  }
  function toRow(p, m) {
    var name = String(p.displayName || "Cafe").slice(0, 120),
      types = p.types || [];
    var price = PRICE[String(p.priceLevel || "").replace(/^PRICE_LEVEL_/, "")] || 2,
      addr = shortAddress(p.formattedAddress, m);
    var url = /^https:\/\/(maps\.google\.com|www\.google\.com\/maps)\//.test(p.googleMapsURI || "")
      ? p.googleMapsURI
      : "https://www.google.com/maps/place/?q=place_id:" + p.id;
    return {
      id: "g-" + p.id,
      place_id: p.id,
      city: m.city,
      name: name,
      area: areaOf(p, m, addr),
      address: addr,
      lat: p.location.lat(),
      lng: p.location.lng(),
      rating: Math.round(p.rating * 10) / 10,
      rating_count: p.userRatingCount || 0,
      price: price,
      hours_week: weekHours(p.regularOpeningHours && p.regularOpeningHours.weekdayDescriptions),
      kinds: kindsOf(name, types, price),
      maps_url: url.slice(0, 280)
    };
  }
  function refreshCity(m) {
    return rpc("crema_claim_city", { p_city: m.city })
      .then(function (mine) {
        if (!mine) return 0; // another visitor is on it, or it's fresh
        busy = m.city;
        onChangeCb("busy");
        var box = {
          south: m.center[0] - m.span,
          west: m.center[1] - m.span,
          north: m.center[0] + m.span,
          east: m.center[1] + m.span
        };
        var rows = {};
        return search({
          textQuery: "cafes in " + m.city + ", " + m.state,
          maxResultCount: 20,
          minRating: 4,
          locationRestriction: box
        })
          .then(function (places) {
            places.forEach(function (p) {
              if (keep(p, m)) {
                var r = toRow(p, m);
                rows[r.id] = r;
              }
            });
            // A second, smaller search finds the city's rooftop cafes, which names rarely give away.
            return search({
              textQuery: "rooftop cafes in " + m.city + ", " + m.state,
              maxResultCount: 10,
              minRating: 4,
              locationRestriction: box
            }).then(
              function (tops) {
                tops.forEach(function (p) {
                  if (!keep(p, m)) return;
                  var r = rows["g-" + p.id] || toRow(p, m);
                  if (r.kinds.indexOf("rooftop") < 0) r.kinds.push("rooftop");
                  rows[r.id] = r;
                });
              },
              function (e) {
                if (isQuota(e)) throw e;
              }
            );
          })
          .then(function () {
            // Google ratings for our hand-picked cafes here that the search didn't bring back.
            // Only those without one yet: a saved rating lasts about a week (the database drops
            // it after 7 days unseen), so each one costs a search once a week, not daily.
            var have = Object.keys(rows).map(function (k) {
                return rows[k];
              }),
              stop = false;
            var missing = HANDPICKED.filter(function (c) {
              return (
                c.city === m.city &&
                !gRating[c.id] &&
                !have.some(function (r) {
                  return sameCafe(c, r);
                })
              );
            });
            return missing.reduce(function (chain, c) {
              return chain.then(function () {
                if (stop) return;
                return search({
                  textQuery: c.name + ", " + c.area + ", " + c.city,
                  maxResultCount: 1,
                  locationBias: { lat: c.lat, lng: c.lng }
                })
                  .then(function (ps) {
                    var p = ps[0];
                    if (
                      keep(p, m, true) &&
                      (function (d) {
                        return d < 1.5 || (d < 8 && norm(p.displayName) === norm(c.name));
                      })(km({ lat: c.lat0, lng: c.lng0 }, { lat: p.location.lat(), lng: p.location.lng() }))
                    ) {
                      var r = toRow(p, m);
                      rows[r.id] = r;
                    }
                  })
                  .catch(function (e) {
                    if (isQuota(e)) stop = true;
                  });
              });
            }, Promise.resolve());
          })
          .then(function () {
            return rpc("crema_save_city_cafes", {
              p_city: m.city,
              p_rows: Object.keys(rows).map(function (k) {
                return rows[k];
              })
            });
          });
      })
      .then(
        function (n) {
          busy = null;
          return n;
        },
        function (e) {
          busy = null;
          throw e;
        }
      );
  }
  function currentCity() {
    return typeof state !== "undefined" && currentPage() === "explore" ? state.city : null;
  }
  // The list is fetched again once, after every city that was due
  function showFound() {
    if (!found) return;
    found = 0;
    return api.refresh();
  }
  function fill() {
    if (!filling && (doneThisVisit >= PER_VISIT || quotaOut())) showFound();
    if (
      filling ||
      doneThisVisit >= PER_VISIT ||
      document.hidden ||
      quotaOut() ||
      !(typeof googleKey === "function" && googleKey())
    )
      return;
    var now = Date.now(),
      cur = currentCity();
    var due = Object.keys(meta)
      .map(function (k) {
        return meta[k];
      })
      .filter(function (m) {
        return !m.tried && (!m.synced || now - m.synced > DUE);
      })
      .sort(function (a, b) {
        return (b.city === cur) - (a.city === cur) || (a.synced || 0) - (b.synced || 0) || 0;
      });
    if (!due.length) return void showFound();
    var m = due[0];
    m.tried = true;
    filling = true;
    doneThisVisit++;
    refreshCity(m)
      .then(function (n) {
        filling = false;
        found += n || 0;
        if (currentPage() === "explore") return showFound(); // they may be waiting for it
      })
      .catch(function (e) {
        filling = false;
        onChangeCb("busy");
        console.warn("Crema: couldn't refresh " + m.city + " from Google.", e && e.message ? e.message : e);
      })
      .then(function () {
        setTimeout(fill, 1500);
      });
  }

  // One thing at a time, with room for a scroll or a tap in between
  function whenQuiet(f) {
    if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 3000 });
    else setTimeout(f, 200);
  }
  function use(d, then) {
    whenQuiet(function () {
      apply(d);
      whenQuiet(then);
    });
  }
  var timer = null;
  var api = {
    busyCity: function () {
      return busy;
    },
    // Google rating for any cafe: Google finds carry their own; hand-picked ones are matched.
    googleRating: function (c) {
      return !c ? null : c.live ? { rating: c.rating, count: c.ratingCount || 0 } : gRating[c.id] || null;
    },
    // Download again (used by live updates when another visitor adds cafes).
    refresh: function () {
      return download()
        .then(function (d) {
          use(d, onChangeCb);
        })
        .catch(function () {});
    },
    // Before the first paint: use what we downloaded last time.
    boot: function () {
      apply(readCache());
    },
    lastSync: function () {
      return lastSync;
    },
    // Download fresh data now, then again every few hours while the page stays open.
    // Look up one cafe someone suggested. Resolves { row } when it qualifies, { reason } when
    // it doesn't, or { wait: true } when Google can't be asked right now (daily limit).
    checkCafe: function (name, area, city) {
      var m = meta[city];
      if (!m) return Promise.resolve({ reason: "other_city" });
      if (quotaOut() || !(typeof googleKey === "function" && googleKey()))
        return Promise.resolve({ wait: true });
      var want = norm(name);
      return search({
        textQuery: [name, area, m.city, m.state].filter(Boolean).join(", "),
        maxResultCount: 5,
        locationBias: { lat: m.center[0], lng: m.center[1] }
      }).then(
        function (ps) {
          ps = ps.filter(function (p) {
            return p && p.id && p.location;
          });
          // Only the place with that name: never list a different cafe Google happened to return.
          var p = ps.filter(function (x) {
            var n = norm(x.displayName);
            return n && want && (n.indexOf(want) > -1 || want.indexOf(n) > -1);
          })[0];
          if (!p) return { reason: "not_found" };
          if (p.businessStatus && p.businessStatus !== "OPERATIONAL") return { reason: "closed" };
          if (
            Math.abs(p.location.lat() - m.center[0]) > m.span * 1.5 ||
            Math.abs(p.location.lng() - m.center[1]) > m.span * 1.5
          )
            return { reason: "other_city" };
          if (typeof p.rating !== "number" || p.rating < 4) return { reason: "low_rating" };
          if ((p.userRatingCount || 0) < 30) return { reason: "few_reviews" };
          var types = p.types || [];
          if (
            types.length &&
            !(
              CAFE_TYPES.indexOf(p.primaryType) > -1 ||
              types.some(function (x) {
                return CAFE_TYPES.indexOf(x) > -1 || /restaurant|food|meal_takeaway/.test(x);
              }) ||
              CAFE_WORDS.test(String(p.displayName || ""))
            )
          )
            return { reason: "not_cafe" };
          return { row: toRow(p, m) };
        },
        function (e) {
          isQuota(e);
          return { wait: true };
        }
      );
    },
    cityNames: function () {
      return Object.keys(meta)
        .sort(function (a, b) {
          return a.localeCompare(b);
        })
        .map(function (k) {
          return { city: k, state: meta[k].state };
        });
    },
    start: function (onChange) {
      if (!(SUPABASE_URL && SUPABASE_KEY)) return;
      onChangeCb = function (why) {
        onChange(why);
      };
      var run = function () {
        download()
          .then(function (d) {
            use(d, onChange);
            setTimeout(fill, 15000); // well after someone has started using the page
          })
          .catch(function (e) {
            console.warn("Crema: couldn't load the latest cafes, showing the saved list.", e);
          });
      };
      run();
      clearInterval(timer);
      timer = setInterval(function () {
        if (!document.hidden) run();
      }, 3 * 3600e3);
      document.addEventListener("visibilitychange", function () {
        var c = readCache();
        if (!document.hidden && (!c || Date.now() - c.at > 3 * 3600e3)) run();
      });
    }
  };
  return api;
})();
live.boot();

// Star rating to show and sort by. Unrated cafes use visitors' average, if any.
function ratingOf(c) {
  return c.unrated ? community(c.id).avg || 0 : c.rating;
}
// For ranking: a few perfect reviews shouldn't beat thousands of great ones. Each rating is
// pulled towards 4.4 as if it also had 150 average reviews; our own picks count as 150 reviews.
function rankOf(c) {
  var g = live.googleRating(c),
    hasG = !!(g && g.rating),
    r = hasG ? g.rating : ratingOf(c);
  if (!r) return 0;
  var n = hasG ? g.count || 0 : c.unrated ? community(c.id).count : 150;
  return (r * n + 4.4 * 150) / (n + 150);
}
// "Top pick" is the best few in each city: one for every six cafes, five at most.
function isTopPick(c) {
  var here = CAFES.filter(function (x) {
      return x.city === c.city;
    }),
    most = Math.min(5, Math.floor(here.length / 6));
  return (
    here
      .filter(function (x) {
        var g = live.googleRating(x);
        return ((g && g.rating) || ratingOf(x)) >= 4.5;
      })
      .sort(function (a, b) {
        return rankOf(b) - rankOf(a) || a.name.localeCompare(b.name);
      })
      .slice(0, most)
      .indexOf(c) > -1
  );
}
function ratingLabel(c) {
  var r = ratingOf(c);
  return r ? r.toFixed(1) : "New";
}
function timeAgo(iso) {
  var s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (!isFinite(s)) return "";
  if (s < 3600) return Math.max(1, Math.round(s / 60)) + " min ago";
  if (s < 86400) return Math.round(s / 3600) + " h ago";
  var d = Math.round(s / 86400);
  return d + (d === 1 ? " day ago" : " days ago");
}
// After new data arrives: refresh counts and pickers on the page without reloading it.
function refreshLiveViews() {
  cremaUI.redraw();
  if (currentPage() === "explore") renderExplore();
  else refreshCurrentPage();
  if (cafeOnItsWay) openLinkedCafe();
  if (!$("#gate").hidden) gateGreeting();
}
