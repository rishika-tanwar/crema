/* ==========================================================================
   Crema · live.js
   Cities and cafes kept up to date by the daily Google sync (Supabase tables
   "cities" and "cafes"). The hand-picked cafes in data.js always stay; Google
   finds are added next to them. The last download is kept in this browser so
   pages open instantly and still work offline.
   ========================================================================== */
var live = (function(){
  var KEY = "crema.live.v1", HANDPICKED = CAFES.slice(), BASE_CITIES = CITY_LIST.slice();
  var lastSync = null;

  function norm(s){ return String(s || "").toLowerCase().replace(/&/g, "and").replace(/\b(the|cafe|café|coffee|and|co)\b/g, "").replace(/[^a-z0-9]/g, ""); }
  // Is this Google place really the same as hand-picked cafe c?
  function sameCafe(c, r){
    if (c.city !== r.city) return false;
    var d = km(c, r), n = norm(r.name), cn = norm(c.name);
    return d < 0.06 || (d < 1.5 && !!n && !!cn && (n === cn || n.indexOf(cn) > -1 || cn.indexOf(n) > -1));
  }
  // A Google find that's really one of our hand-picked cafes is not listed twice;
  // its Google rating is shown on the hand-picked cafe instead.
  function handpickedFor(r){ for (var i = 0; i < HANDPICKED.length; i++) if (sameCafe(HANDPICKED[i], r)) return HANDPICKED[i]; return null; }
  function isHandpicked(r){ return !!handpickedFor(r); }
  var meta = {}, gRating = {};
  function toCafe(r){
    var week = Array.isArray(r.hours_week) ? r.hours_week : [];
    var count = Number(r.rating_count) || 0;
    return {
      id: r.id, city: r.city, name: r.name, area: r.area || r.city, address: r.address || r.area || "",
      lat: Number(r.lat), lng: Number(r.lng), price: Math.min(4, Math.max(1, Number(r.price) || 2)), rating: Number(r.rating) || 4,
      hours: week[new Date().getDay()] || "", kinds: Array.isArray(r.kinds) ? r.kinds.filter(function(k){ return KINDS[k]; }) : [],
      dishes: [], about: "Rated " + (Number(r.rating) || 4).toFixed(1) + " on Google by " + count.toLocaleString("en-IN") + (count === 1 ? " person." : " people."),
      live: true, mapsUrl: r.maps_url || "", ratingCount: count
    };
  }
  function apply(data){
    if (!data) return;
    // Cities: the built-in list first, then every active city from the database.
    var seen = {}, cities = [];
    BASE_CITIES.concat((data.cities || []).map(function(c){ return { city: c.city, state: c.state, center: [Number(c.lat), Number(c.lng)] }; }))
      .forEach(function(c){ if (c && c.city && c.state && !seen[c.city]) { seen[c.city] = true; cities.push(c); } });
    meta = {};
    (data.cities || []).forEach(function(c){
      meta[c.city] = { city: c.city, state: c.state, center: [Number(c.lat), Number(c.lng)], span: Number(c.span) || 0.2,
                       synced: c.last_synced_at ? Date.parse(c.last_synced_at) : 0 };
    });
    gRating = {};
    var extra = (data.cafes || []).filter(function(r){
      if (!(r && r.id && r.name && seen[r.city] && isFinite(r.lat) && isFinite(r.lng) && Number(r.rating) >= 4)) return false;
      var hp = handpickedFor(r);
      if (hp) { gRating[hp.id] = { rating: Number(r.rating), count: Number(r.rating_count) || 0 }; return false; }
      return true;
    }).map(toCafe);
    CAFES.length = 0; Array.prototype.push.apply(CAFES, HANDPICKED.concat(extra));
    // Only list cities that have cafes. The others appear on their own once the nightly sync fills them.
    var hasCafes = {}; CAFES.forEach(function(c){ hasCafes[c.city] = true; });
    CITY_LIST.length = 0; Array.prototype.push.apply(CITY_LIST, cities.filter(function(c){ return hasCafes[c.city]; }));
    lastSync = data.cafes && data.cafes.length ? data.cafes.reduce(function(m, r){ return r.last_seen > m ? r.last_seen : m; }, "") : null;
  }
  function readCache(){ try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function writeCache(d){ try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* full storage: we just download again next time */ } }

  function rest(path){
    return fetch(SUPABASE_URL + "/rest/v1/" + path, { headers: { apikey: SUPABASE_KEY, Accept: "application/json" } })
      .then(function(r){ if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }
  function allRows(path){
    var out = [], size = 1000;
    function page(from){
      return rest(path + "&limit=" + size + "&offset=" + from).then(function(rows){
        out = out.concat(rows);
        return rows.length === size && from < 20000 ? page(from + size) : out;
      });
    }
    return page(0);
  }
  function download(){
    return Promise.all([
      rest("cities?select=city,state,lat,lng,span,last_synced_at&active=eq.true&order=sort.asc,city.asc").catch(function(){ return null; }),
      allRows("cafes?select=id,city,name,area,address,lat,lng,rating,rating_count,price,hours_week,kinds,maps_url,last_seen&rating=gte.4&order=rating.desc,id.asc")
    ]).then(function(r){
      var old = readCache() || {};
      var data = { at: Date.now(), cities: r[0] && r[0].length ? r[0] : (old.cities || []), cafes: r[1] };
      writeCache(data);
      return data;
    });
  }
  /* ---------- Filling cities from visitors' browsers ----------
     The Google key in config.js only works from a browser, so the server's nightly
     sync can't use it. Instead, while someone browses, their browser refreshes up to
     two cities that are due (never filled, or older than 20 hours) and saves the 4★+
     cafes in the database for everyone. The database lets only one browser refresh a
     city at a time and checks every cafe (see supabase/browser-lookups.sql). */
  var DUE = 20 * 3600e3, PER_VISIT = 2, QUOTA_KEY = "crema.gquota";
  var busy = null, filling = false, doneThisVisit = 0, onChangeCb = function(){};
  var CAFE_TYPES = ["cafe", "coffee_shop", "tea_house", "bakery", "dessert_shop", "cat_cafe", "dog_cafe", "confectionery", "chocolate_shop"];
  var CAFE_WORDS = /caf[eé]|coffee|chai|roaster|brew|bakery|bakehouse|patisserie|tea room|tea house/i;
  var PRICE = { FREE: 1, INEXPENSIVE: 1, MODERATE: 2, EXPENSIVE: 3, VERY_EXPENSIVE: 4 };
  var FULL = ["id", "displayName", "formattedAddress", "addressComponents", "location", "rating", "userRatingCount", "priceLevel",
              "types", "primaryType", "businessStatus", "regularOpeningHours", "googleMapsURI"];
  var SAFE = ["id", "displayName", "formattedAddress", "location", "rating", "userRatingCount", "priceLevel", "regularOpeningHours"];
  var fields = FULL;

  function quotaOut(){ return Date.now() < (Number(localStorage.getItem(QUOTA_KEY)) || 0); }
  function isQuota(e){
    if (!/RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|quota/i.test(String((e && e.message) || e))) return false;
    try { localStorage.setItem(QUOTA_KEY, String(Date.now() + 3 * 3600e3)); } catch (x) {}
    return true;
  }
  function rpc(name, args){
    return fetch(SUPABASE_URL + "/rest/v1/rpc/" + name, { method: "POST", headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" }, body: JSON.stringify(args) })
      .then(function(r){ if (!r.ok) throw new Error(name + ": HTTP " + r.status); return r.json(); });
  }
  function search(req){
    return loadGoogle().then(function(){ return google.maps.importLibrary("places"); })
      .then(function(lib){ return lib.Place.searchByText(Object.assign({ fields: fields, language: "en", region: "in" }, req)); })
      .then(function(r){ return (r && r.places) || []; }, function(e){
        // Some keys don't allow every detail: retry once with the basic ones.
        if (isQuota(e) || fields === SAFE) throw e;
        fields = SAFE; return search(req);
      });
  }
  // "Monday: 8:00 AM – 11:00 PM" -> "8 AM – 11 PM"; Google lists Monday first, Crema wants Sunday first.
  function tidyHours(line){
    return String(line).replace(/^[^:]+:\s*/, "").replace(/[\u202f\u2009\u00a0]/g, " ").replace(/:00\b/g, "")
      .replace(/\s*[–-]\s*/g, " – ").replace(/\s+/g, " ").trim().slice(0, 60);
  }
  function weekHours(d){ if (!d || d.length !== 7) return []; var t = d.map(tidyHours); return [t[6], t[0], t[1], t[2], t[3], t[4], t[5]]; }
  function shortAddress(full, m){
    var parts = String(full || "").split(/,\s*/).filter(function(x){
      return x && !/^india$/i.test(x) && x !== m.city && x.indexOf(m.state) !== 0 && !/^\d{6}$/.test(x);
    });
    return parts.join(", ").slice(0, 240);
  }
  function areaOf(p, m, addr){
    var comps = p.addressComponents || [];
    var want = ["sublocality_level_1", "sublocality", "neighborhood", "sublocality_level_2"];
    for (var i = 0; i < want.length; i++) {
      var c = comps.filter(function(x){ return (x.types || []).indexOf(want[i]) > -1; })[0];
      if (c && c.longText && c.longText !== m.city) return c.longText.slice(0, 110);
    }
    var bits = addr.split(", "); return (bits[bits.length - 1] || m.city).slice(0, 110);
  }
  function kindsOf(name, types, price){
    var n = name.toLowerCase(), k = [];
    if (types.indexOf("coffee_shop") > -1 || /coffee|roaster|brew|espresso/.test(n)) k.push("coffee");
    if (types.some(function(x){ return ["bakery", "dessert_shop", "confectionery", "chocolate_shop"].indexOf(x) > -1; }) || /bake|patisserie|dessert|cake|chocolate/.test(n)) k.push("dessert");
    if (/rooftop|roof top|terrace|sky/.test(n)) k.push("rooftop");
    if (price === 1) k.push("budget");
    return k;
  }
  function keep(p, m, anyKind){
    if (!p || !p.id || !p.location || typeof p.rating !== "number" || p.rating < 4 || (p.userRatingCount || 0) < 30) return false;
    if (p.businessStatus && p.businessStatus !== "OPERATIONAL") return false;
    if (Math.abs(p.location.lat() - m.center[0]) > m.span * 1.2 || Math.abs(p.location.lng() - m.center[1]) > m.span * 1.2) return false;
    if (anyKind || !p.types) return true;
    return CAFE_TYPES.indexOf(p.primaryType) > -1 || p.types.some(function(x){ return CAFE_TYPES.indexOf(x) > -1; }) || CAFE_WORDS.test(String(p.displayName || ""));
  }
  function toRow(p, m){
    var name = String(p.displayName || "Cafe").slice(0, 120), types = p.types || [];
    var price = PRICE[String(p.priceLevel || "").replace(/^PRICE_LEVEL_/, "")] || 2, addr = shortAddress(p.formattedAddress, m);
    var url = /^https:\/\/(maps\.google\.com|www\.google\.com\/maps)\//.test(p.googleMapsURI || "") ? p.googleMapsURI : "https://www.google.com/maps/place/?q=place_id:" + p.id;
    return { id: "g-" + p.id, place_id: p.id, city: m.city, name: name, area: areaOf(p, m, addr), address: addr,
             lat: p.location.lat(), lng: p.location.lng(), rating: Math.round(p.rating * 10) / 10, rating_count: p.userRatingCount || 0,
             price: price, hours_week: weekHours(p.regularOpeningHours && p.regularOpeningHours.weekdayDescriptions),
             kinds: kindsOf(name, types, price), maps_url: url.slice(0, 280) };
  }
  function refreshCity(m){
    return rpc("crema_claim_city", { p_city: m.city }).then(function(mine){
      if (!mine) return 0;                       // another visitor is on it, or it's fresh
      busy = m.city; onChangeCb("busy");
      var box = { south: m.center[0] - m.span, west: m.center[1] - m.span, north: m.center[0] + m.span, east: m.center[1] + m.span };
      var rows = {};
      return search({ textQuery: "cafes in " + m.city + ", " + m.state, maxResultCount: 20, minRating: 4, locationRestriction: box })
        .then(function(places){
          places.forEach(function(p){ if (keep(p, m)) { var r = toRow(p, m); rows[r.id] = r; } });
          // Google ratings for our hand-picked cafes here that the search didn't bring back.
          // Only those without one yet: a saved rating lasts about a week (the database drops
          // it after 7 days unseen), so each one costs a search once a week, not daily.
          var have = Object.keys(rows).map(function(k){ return rows[k]; }), stop = false;
          var missing = HANDPICKED.filter(function(c){ return c.city === m.city && !gRating[c.id] && !have.some(function(r){ return sameCafe(c, r); }); });
          return missing.reduce(function(chain, c){
            return chain.then(function(){
              if (stop) return;
              return search({ textQuery: c.name + ", " + c.area + ", " + c.city, maxResultCount: 1, locationBias: { lat: c.lat, lng: c.lng } })
                .then(function(ps){ var p = ps[0]; if (keep(p, m, true) && km(c, { lat: p.location.lat(), lng: p.location.lng() }) < 1.5) { var r = toRow(p, m); rows[r.id] = r; } })
                .catch(function(e){ if (isQuota(e)) stop = true; });
            });
          }, Promise.resolve());
        })
        .then(function(){ return rpc("crema_save_city_cafes", { p_city: m.city, p_rows: Object.keys(rows).map(function(k){ return rows[k]; }) }); });
    }).then(function(n){ busy = null; return n; }, function(e){ busy = null; throw e; });
  }
  function currentCity(){ return typeof state !== "undefined" && currentPage() === "explore" ? state.city : null; }
  function fill(){
    if (filling || doneThisVisit >= PER_VISIT || document.hidden || quotaOut() || !(typeof googleKey === "function" && googleKey())) return;
    var now = Date.now(), cur = currentCity();
    var due = Object.keys(meta).map(function(k){ return meta[k]; })
      .filter(function(m){ return !m.tried && (!m.synced || now - m.synced > DUE); })
      .sort(function(a, b){ return (b.city === cur) - (a.city === cur) || (a.synced || 0) - (b.synced || 0) || 0; });
    if (!due.length) return;
    var m = due[0]; m.tried = true; filling = true; doneThisVisit++;
    refreshCity(m).then(function(n){
      filling = false;
      if (n) return api.refresh();
    }).catch(function(e){
      filling = false; onChangeCb("busy");
      console.warn("Crema: couldn't refresh " + m.city + " from Google.", e && e.message ? e.message : e);
    }).then(function(){ setTimeout(fill, 1500); });
  }

  var timer = null;
  var api = {
    busyCity: function(){ return busy; },
    // Google rating for any cafe: Google finds carry their own; hand-picked ones are matched.
    googleRating: function(c){ return !c ? null : c.live ? { rating: c.rating, count: c.ratingCount || 0 } : gRating[c.id] || null; },
    // Download again (used by live updates when another visitor adds cafes).
    refresh: function(){ return download().then(function(d){ apply(d); onChangeCb(); }).catch(function(){}); },
    // Before the first paint: use what we downloaded last time.
    boot: function(){ apply(readCache()); },
    lastSync: function(){ return lastSync; },
    // Download fresh data now, then again every few hours while the page stays open.
    // Look up one cafe someone suggested. Resolves { row } when it qualifies, { reason } when
    // it doesn't, or { wait: true } when Google can't be asked right now (daily limit).
    checkCafe: function(name, area, city){
      var m = meta[city];
      if (!m) return Promise.resolve({ reason: "other_city" });
      if (quotaOut() || !(typeof googleKey === "function" && googleKey())) return Promise.resolve({ wait: true });
      var want = norm(name);
      return search({ textQuery: [name, area, m.city, m.state].filter(Boolean).join(", "), maxResultCount: 5, locationBias: { lat: m.center[0], lng: m.center[1] } })
        .then(function(ps){
          ps = ps.filter(function(p){ return p && p.id && p.location; });
          var p = ps.filter(function(x){ var n = norm(x.displayName); return n && want && (n.indexOf(want) > -1 || want.indexOf(n) > -1); })[0] || ps[0];
          if (!p) return { reason: "not_found" };
          if (p.businessStatus && p.businessStatus !== "OPERATIONAL") return { reason: "closed" };
          if (Math.abs(p.location.lat() - m.center[0]) > m.span * 1.5 || Math.abs(p.location.lng() - m.center[1]) > m.span * 1.5) return { reason: "other_city" };
          if (typeof p.rating !== "number" || p.rating < 4) return { reason: "low_rating" };
          if ((p.userRatingCount || 0) < 30) return { reason: "few_reviews" };
          var types = p.types || [];
          if (types.length && !(CAFE_TYPES.indexOf(p.primaryType) > -1 || types.some(function(x){ return CAFE_TYPES.indexOf(x) > -1 || /restaurant|food|meal_takeaway/.test(x); }) || CAFE_WORDS.test(String(p.displayName || "")))) return { reason: "not_cafe" };
          return { row: toRow(p, m) };
        }, function(e){ isQuota(e); return { wait: true }; });
    },
    cityNames: function(){ return Object.keys(meta).sort(function(a, b){ return a.localeCompare(b); }).map(function(k){ return { city: k, state: meta[k].state }; }); },
    start: function(onChange){
      if (!(SUPABASE_URL && SUPABASE_KEY)) return;
      onChangeCb = function(why){ onChange(why); };
      var run = function(){
        download().then(function(d){ apply(d); onChange(); setTimeout(fill, 4000); })
          .catch(function(e){ console.warn("Crema: couldn't load the latest cafes, showing the saved list.", e); });
      };
      run();
      clearInterval(timer);
      timer = setInterval(function(){ if (!document.hidden) run(); }, 3 * 3600e3);
      document.addEventListener("visibilitychange", function(){
        var c = readCache();
        if (!document.hidden && (!c || Date.now() - c.at > 3 * 3600e3)) run();
      });
    }
  };
  return api;
})();
live.boot();

// Star rating to show and sort by. Unrated cafes use visitors' average, if any.
function ratingOf(c){ return c.unrated ? (community(c.id).avg || 0) : c.rating; }
function ratingLabel(c){ var r = ratingOf(c); return r ? r.toFixed(1) : "New"; }
function timeAgo(iso){
  var s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (!isFinite(s)) return "";
  if (s < 3600) return Math.max(1, Math.round(s / 60)) + " min ago";
  if (s < 86400) return Math.round(s / 3600) + " h ago";
  var d = Math.round(s / 86400); return d + (d === 1 ? " day ago" : " days ago");
}
// After new data arrives: refresh counts and pickers on the page without reloading it.
function refreshLiveViews(){
  $$("#cityCards [data-city]").forEach(function(t){
    var n = CAFES.filter(function(x){ return x.city === t.dataset.city; }).length, s = t.querySelector(".ct-text > span");
    if (s) s.textContent = n + " cafes rated 4★+";
  });
  $$("#moodGrid [data-mood]").forEach(function(m){
    var n = CAFES.filter(function(c){ return c.kinds.indexOf(m.dataset.mood) > -1; }).length, s = m.querySelector(".mood-foot small");
    if (s) s.textContent = n + " cafes";
  });
  var ss = $("#stateSelect");
  if (ss) {
    var cur = ss.value, first = ss.options[0] ? ss.options[0].outerHTML : "";
    ss.innerHTML = first + allStates().map(function(s){ return "<option>" + esc(s) + "</option>"; }).join("");
    ss.value = cur; if (ss.value === cur && cur) { var cc = $("#citySelect").value; fillCities(); $("#citySelect").value = cc; }
  }
  if (currentPage() === "explore") renderExplore(); else refreshCurrentPage();
}
