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
  // A Google find that's really one of our hand-picked cafes is skipped.
  function isHandpicked(r){
    var n = norm(r.name);
    return HANDPICKED.some(function(c){
      if (c.city !== r.city) return false;
      var d = km(c, r), cn = norm(c.name);
      return d < 0.06 || (d < 1.5 && n && cn && (n === cn || n.indexOf(cn) > -1 || cn.indexOf(n) > -1));
    });
  }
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
    var extra = (data.cafes || []).filter(function(r){ return r && r.id && r.name && seen[r.city] && isFinite(r.lat) && isFinite(r.lng) && Number(r.rating) >= 4 && !isHandpicked(r); }).map(toCafe);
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
      rest("cities?select=city,state,lat,lng&active=eq.true&order=sort.asc,city.asc").catch(function(){ return null; }),
      allRows("cafes?select=id,city,name,area,address,lat,lng,rating,rating_count,price,hours_week,kinds,maps_url,last_seen&rating=gte.4&order=rating.desc,id.asc")
    ]).then(function(r){
      var old = readCache() || {};
      var data = { at: Date.now(), cities: r[0] && r[0].length ? r[0] : (old.cities || []), cafes: r[1] };
      writeCache(data);
      return data;
    });
  }
  var timer = null;
  return {
    // Before the first paint: use what we downloaded last time.
    boot: function(){ apply(readCache()); },
    lastSync: function(){ return lastSync; },
    // Download fresh data now, then again every few hours while the page stays open.
    start: function(onChange){
      if (!(SUPABASE_URL && SUPABASE_KEY)) return;
      var run = function(){
        download().then(function(d){ apply(d); onChange(); })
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
