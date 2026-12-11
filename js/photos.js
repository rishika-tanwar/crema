/* ==========================================================================
   Crema · photos.js
   Real cafe photos (yours, Google or Wikipedia)
   ========================================================================== */

/* ---------- Real cafe photos ----------
   Order: your own journal photo (only you see it) → Google photo of the place (with a Map key)
   → Wikipedia photo for famous old cafes → a mood photo, clearly labelled. */
var WIKI_TITLES = { "mb-leopold":"Leopold_Cafe", "mb-mondegar":"Café_Mondegar", "mb-kyani":"Kyani_%26_Co.", "mb-britannia":"Britannia_%26_Co.", "mb-yazdani":"Yazdani_Bakery",
  "kl-flurys":"Flurys", "kl-ich":"Indian_Coffee_House_(Kolkata)", "kl-nahoums":"Nahoum_and_Sons", "kl-trincas":"Trincas", "kl-mitra":"Mitra_Cafe",
  "bl-koshys":"Koshy's", "bl-mtr":"Mavalli_Tiffin_Room", "bl-vidyarthi":"Vidyarthi_Bhavan", "hy-niloufer":"Cafe_Niloufer", "jp-lassiwala":"Lassiwala_(Jaipur)" };
var realPhotos = (function(){
  var wikiCache = store.get("wikiPhotos", {}), mem = {}, mine = {}, pending = {};
  function wiki(id){
    var t = WIKI_TITLES[id]; if (!t) return Promise.resolve(null);
    if (id in wikiCache && Date.now() - (wikiCache[id].at || 0) < 7 * 864e5) return Promise.resolve(wikiCache[id].url);
    return fetch("https://en.wikipedia.org/api/rest_v1/page/summary/" + t).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){
      var url = j && j.type === "standard" && j.originalimage && /\.(jpe?g)$/i.test(j.originalimage.source) ? (j.thumbnail && j.thumbnail.source ? j.thumbnail.source.replace(/\/\d+px-/, "/800px-") : j.originalimage.source) : null;
      wikiCache[id] = { url: url, at: Date.now() }; store.set("wikiPhotos", wikiCache); return url;
    }).catch(function(){ return null; });
  }
  var gData = {};
  function fromGoogle(c){
    if (!googleKey() || gState === "failed") return Promise.resolve(null);
    if (gData[c.id]) return gData[c.id];
    gData[c.id] = loadGoogle().then(function(){ return window.google.maps.importLibrary("places"); }).then(function(lib){
      return lib.Place.searchByText({ textQuery: c.name + ", " + c.area + ", " + c.city, fields: ["photos", "rating", "userRatingCount"], maxResultCount: 1, locationBias: { lat: c.lat, lng: c.lng } });
    }).then(function(res){
      var p = res && res.places && res.places[0]; if (!p) return null;
      return { url: p.photos && p.photos.length ? p.photos[0].getURI({ maxWidth: 900 }) : null, rating: p.rating || null, count: p.userRatingCount || 0 };
    }).catch(function(){ return null; });
    return gData[c.id];
  }
  function find(c){
    if (mine[c.id]) return Promise.resolve({ url: mine[c.id], src: "mine" });
    if (mem[c.id] !== undefined) return Promise.resolve(mem[c.id]);
    if (pending[c.id]) return pending[c.id];
    pending[c.id] = (GOOGLE_PER_CAFE_LOOKUPS ? fromGoogle(c) : Promise.resolve(null)).then(function(g){ return g && g.url ? { url: g.url, src: "google" } : wiki(c.id).then(function(w){ return w ? { url: w, src: "wiki" } : null; }); })
      .then(function(r){ mem[c.id] = r; delete pending[c.id]; return r; });
    return pending[c.id];
  }
  var LABEL = { mine: "Your photo · private", google: "Photo · Google", wiki: "Photo · Wikipedia" };
  function apply(img, r){
    var tag = img.parentNode.querySelector(".photo-src");
    if (!r) return;
    var pre = new Image();
    pre.onload = function(){ img.classList.add("swap"); img.src = r.url; img.hidden = false; if (tag) tag.classList.remove("stock"); requestAnimationFrame(function(){ img.classList.remove("swap"); });
      if (tag) { tag.hidden = false; tag.textContent = LABEL[r.src]; tag.classList.toggle("mine", r.src === "mine"); tag.title = r.src === "mine" ? "Only you can see your photos" : "Real photo of this cafe"; } };
    pre.src = r.url;
  }
  function loadMine(){
    var u = currentUser(); mine = {};
    if (!u) return Promise.resolve();
    return photoDB.list(u.email).then(function(all){ all.slice().reverse().forEach(function(p){ if (p.owner.indexOf(u.email + "|") === 0) mine[p.owner.split("|")[1]] = p.data; }); }).catch(function(){});
  }
  function fillRatings(root){
    $$("[data-grating]", root).forEach(function(el){
      var c = cafeById(el.dataset.grating); if (!c) return;
      // Google cafes already show their Google rating in the drawer's first box.
      if (c.live && !el.classList.contains("g-pill")) return;
      var shared = live.googleRating(c);
      (shared ? Promise.resolve(shared) : GOOGLE_PER_CAFE_LOOKUPS ? fromGoogle(c) : Promise.resolve(null)).then(function(g){
        if (!g || !g.rating) return;
        var n = g.count >= 1000 ? (g.count / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(g.count);
        if (el.classList.contains("g-pill")) el.innerHTML = '<b>G</b> ' + g.rating.toFixed(1) + " <small>(" + n + ")</small>";
        else el.querySelector("div").innerHTML = g.rating.toFixed(1) + " <span>★ · " + g.count.toLocaleString("en-IN") + " Google reviews</span>";
        el.hidden = false;
      });
    });
  }
  return {
    hydrate: function(root){
      fillRatings(root);
      var imgs = $$("img[data-photo]", root); if (!imgs.length) return;
      loadMine().then(function(){ imgs.forEach(function(img){ var c = cafeById(img.dataset.photo); if (c) find(c).then(function(r){ apply(img, r); }); }); });
    }
  };
})();
function photoHtml(c, w, h, lazy){
  // A vibe photo shows first; Crema swaps in the cafe's real photo when it has one.
  return '<img src="' + unsplash(cafePhoto(c), w, h) + '" alt="" ' + (lazy ? 'loading="lazy" ' : "") + 'data-photo="' + c.id + '" onerror="this.hidden=true"><span class="photo-src stock" title="A photo for the feel. Add a Google key in Map settings for this cafe\'s real photos.">Vibe photo</span>';
}
var googleLoadP = null;
function loadGoogle(){
  if (googleLoadP) return googleLoadP;
  googleLoadP = new Promise(function(res, rej){
    window.__cremaGoogleLoaded = function(){ res(); };
    window.gm_authFailure = function(){ googleFailed(); };
    var s = document.createElement("script");
    s.src = "https://maps.googleapis.com/maps/api/js?key=" + encodeURIComponent(googleKey()) + "&v=weekly&callback=__cremaGoogleLoaded";
    s.async = true; s.onerror = function(){ rej(); googleFailed(); }; document.head.appendChild(s);
  });
  return googleLoadP;
}
function drawGoogle(list){
  if (gState === "ready") return drawGoogleMarkers(list);
  if (gState === "loading") return;
  gState = "loading";
  loadGoogle().then(function(){
    try {
      gmap = new google.maps.Map($("#mapGoogle"), { center: { lat: 22.5, lng: 79 }, zoom: 5, mapTypeControl: false, streetViewControl: false, styles: CREMA_MAP_STYLE });
      gInfo = new google.maps.InfoWindow(); gState = "ready"; drawGoogleMarkers(lastList);
    } catch (e) { googleFailed(); }
  }).catch(function(){});
}
