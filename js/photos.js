/* ==========================================================================
   Crema · photos.js
   Real cafe photos (yours, Google or Wikipedia)
   ========================================================================== */

/* ---------- Real cafe photos ----------
   Order: your own journal photo (only you see it) → Google photo of the place (with a Map key)
   → Wikipedia photo for famous old cafes → a mood photo, clearly labelled. */
var WIKI_TITLES = {
  "mb-leopold": "Leopold_Cafe",
  "mb-mondegar": "Café_Mondegar",
  "mb-kyani": "Kyani_%26_Co.",
  "mb-britannia": "Britannia_%26_Co.",
  "mb-yazdani": "Yazdani_Bakery",
  "kl-flurys": "Flurys",
  "kl-ich": "Indian_Coffee_House_(Kolkata)",
  "kl-nahoums": "Nahoum_and_Sons",
  "kl-trincas": "Trincas",
  "kl-mitra": "Mitra_Cafe",
  "bl-koshys": "Koshy's",
  "bl-mtr": "Mavalli_Tiffin_Room",
  "bl-vidyarthi": "Vidyarthi_Bhavan",
  "hy-niloufer": "Cafe_Niloufer",
  "jp-lassiwala": "Lassiwala_(Jaipur)"
};
var realPhotos = (function () {
  var wikiCache = store.get("wikiPhotos", {}),
    mem = {},
    mine = {},
    pending = {};
  function wiki(id) {
    var t = WIKI_TITLES[id];
    if (!t) return Promise.resolve(null);
    if (id in wikiCache && Date.now() - (wikiCache[id].at || 0) < 7 * 864e5)
      return Promise.resolve(wikiCache[id].url);
    return fetch("https://en.wikipedia.org/api/rest_v1/page/summary/" + t)
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (j) {
        var url =
          j && j.type === "standard" && j.originalimage && /\.(jpe?g)$/i.test(j.originalimage.source)
            ? j.thumbnail && j.thumbnail.source
              ? j.thumbnail.source.replace(/\/\d+px-/, "/800px-")
              : j.originalimage.source
            : null;
        wikiCache[id] = { url: url, at: Date.now() };
        store.set("wikiPhotos", wikiCache);
        return url;
      })
      .catch(function () {
        return null;
      });
  }
  var gData = {};
  function fromGoogle(c) {
    if (!googleKey() || gState === "failed") return Promise.resolve(null);
    if (gData[c.id]) return gData[c.id];
    gData[c.id] = loadGoogle()
      .then(function () {
        return window.google.maps.importLibrary("places");
      })
      .then(function (lib) {
        return lib.Place.searchByText({
          textQuery: c.name + ", " + c.area + ", " + c.city,
          fields: ["photos", "rating", "userRatingCount"],
          maxResultCount: 1,
          locationBias: { lat: c.lat, lng: c.lng }
        });
      })
      .then(function (res) {
        var p = res && res.places && res.places[0];
        if (!p) return null;
        return {
          url: p.photos && p.photos.length ? p.photos[0].getURI({ maxWidth: 900 }) : null,
          rating: p.rating || null,
          count: p.userRatingCount || 0
        };
      })
      .catch(function () {
        return null;
      });
    return gData[c.id];
  }
  function find(c) {
    if (mine[c.id]) return Promise.resolve({ url: mine[c.id], src: "mine" });
    if (mem[c.id] !== undefined) return Promise.resolve(mem[c.id]);
    if (pending[c.id]) return pending[c.id];
    pending[c.id] = (GOOGLE_PER_CAFE_LOOKUPS ? fromGoogle(c) : Promise.resolve(null))
      .then(function (g) {
        return g && g.url
          ? { url: g.url, src: "google" }
          : wiki(c.id).then(function (w) {
              return w ? { url: w, src: "wiki" } : null;
            });
      })
      .then(function (r) {
        mem[c.id] = r;
        delete pending[c.id];
        return r;
      });
    return pending[c.id];
  }
  var LABEL = { mine: "Your photo · private", google: "Photo · Google", wiki: "Photo · Wikipedia" };
  function apply(img, r) {
    var tag = img.parentNode.querySelector(".photo-src");
    if (!r) return;
    var pre = new Image();
    pre.onload = function () {
      img.classList.add("swap");
      img.src = r.url;
      img.hidden = false;
      if (tag) tag.classList.remove("stock");
      requestAnimationFrame(function () {
        img.classList.remove("swap");
      });
      if (tag) {
        tag.hidden = false;
        tag.textContent = LABEL[r.src];
        tag.classList.toggle("mine", r.src === "mine");
        tag.title = r.src === "mine" ? "Only you can see your photos" : "Real photo of this cafe";
      }
    };
    pre.src = r.url;
  }
  function loadMine() {
    var u = currentUser();
    mine = {};
    if (!u) return Promise.resolve();
    return photoDB
      .list(u.email)
      .then(function (all) {
        all
          .slice()
          .reverse()
          .forEach(function (p) {
            if (p.owner.indexOf(u.email + "|") === 0) mine[p.owner.split("|")[1]] = p.data;
          });
      })
      .catch(function () {});
  }
  function fillRatings(root) {
    $$("[data-grating]", root).forEach(function (el) {
      var c = cafeById(el.dataset.grating);
      if (!c) return;
      // Google cafes already show their Google rating in the drawer's first box.
      if (c.live && !el.classList.contains("g-pill")) return;
      var shared = live.googleRating(c);
      (shared
        ? Promise.resolve(shared)
        : GOOGLE_PER_CAFE_LOOKUPS
          ? fromGoogle(c)
          : Promise.resolve(null)
      ).then(function (g) {
        if (!g || !g.rating) return;
        var n = g.count >= 1000 ? (g.count / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(g.count);
        if (el.classList.contains("g-pill"))
          el.innerHTML = "<b>G</b> " + g.rating.toFixed(1) + " <small>(" + n + ")</small>";
        else
          el.querySelector("div").innerHTML =
            g.rating.toFixed(1) + " <span>★ · " + g.count.toLocaleString("en-IN") + " Google reviews</span>";
        el.hidden = false;
      });
    });
  }
  return {
    hydrate: function (root) {
      fillRatings(root);
      var imgs = $$("img[data-photo]", root);
      if (!imgs.length) return;
      loadMine().then(function () {
        imgs.forEach(function (img) {
          var c = cafeById(img.dataset.photo);
          if (c)
            find(c).then(function (r) {
              apply(img, r);
            });
        });
      });
    }
  };
})();
/* Until Crema has a cafe's real photo, it shows a cafe photo that suits its mood, labelled
   "Vibe photo". A city uses every photo once before any of them repeats. */
var MOOD_PHOTOS = {
  rooftop: [
    "1559339352-11d035aa65de",
    "1559925393-8be0ec4767c8",
    "1600093463592-8e36ae95ef56",
    "1537047902294-62a40c20a6ae",
    "1445116572660-236099ec97a0",
    "1528605248644-14dd04022da1"
  ],
  cozy: [
    "1445116572660-236099ec97a0",
    "1481833761820-0509d3217039",
    "1501339847302-ac426a4a7cbb",
    "1463797221720-6b07e6426c24",
    "1559925393-8be0ec4767c8",
    "1509042239860-f550ce710b93",
    "1534040385115-33dcb3acba5b",
    "1544148103-0773bf10d330",
    "1504630083234-14187a9df0f5",
    "1590846406792-0adc7f938f1d"
  ],
  romantic: [
    "1481833761820-0509d3217039",
    "1590846406792-0adc7f938f1d",
    "1517248135467-4c7edcad34c4",
    "1537047902294-62a40c20a6ae",
    "1509042239860-f550ce710b93",
    "1445116572660-236099ec97a0",
    "1533777857889-4be7c70b33f7",
    "1559925393-8be0ec4767c8"
  ],
  work: [
    "1534040385115-33dcb3acba5b",
    "1555396273-367ea4eb4db5",
    "1567880905822-56f8e06fe630",
    "1521017432531-fbd92d768814",
    "1493857671505-72967e2e2760",
    "1485182708500-e8f1f318ba72",
    "1453614512568-c4024d13c247",
    "1544148103-0773bf10d330",
    "1554118811-1e0d58224f24"
  ],
  aesthetic: [
    "1600093463592-8e36ae95ef56",
    "1537047902294-62a40c20a6ae",
    "1567880905822-56f8e06fe630",
    "1554118811-1e0d58224f24",
    "1555396273-367ea4eb4db5",
    "1509042239860-f550ce710b93",
    "1445116572660-236099ec97a0",
    "1485182708500-e8f1f318ba72",
    "1552566626-52f8b828add9"
  ],
  heritage: [
    "1559925393-8be0ec4767c8",
    "1525610553991-2bede1a236e2",
    "1514933651103-005eec06c04b",
    "1463797221720-6b07e6426c24",
    "1501339847302-ac426a4a7cbb",
    "1544148103-0773bf10d330",
    "1552566626-52f8b828add9"
  ],
  dessert: [
    "1565958011703-44f9829ba187",
    "1578985545062-69928b1d9587",
    "1563729784474-d77dbb933a9e",
    "1488477181946-6428a0291777",
    "1517433670267-08bbd4be890f",
    "1515823662972-da6a2e4d3002",
    "1551024506-0bccd828d307",
    "1509440159596-0249088772ff"
  ],
  coffee: [
    "1442512595331-e89e73853f31",
    "1513267048331-5611cad62e41",
    "1495474472287-4d71bcdd2085",
    "1507133750040-4a8f57021571",
    "1511920170033-f8396924c348",
    "1541167760496-1628856ab772",
    "1572442388796-11668a67e53d",
    "1514432324607-a09d9b4aefdd",
    "1522992319-0365e5f11656",
    "1570968915860-54d5c301fa9f",
    "1497515114629-f71d768fd07c",
    "1498804103079-a6351b050096",
    "1461023058943-07fcbe16d735",
    "1447933601403-0c6688de566e",
    "1453614512568-c4024d13c247",
    "1504630083234-14187a9df0f5"
  ],
  budget: [
    "1533089860892-a7c6f0a88666",
    "1424847651672-bf20a4b0982b",
    "1504754524776-8f4f37790ca0",
    "1515823662972-da6a2e4d3002",
    "1570968915860-54d5c301fa9f",
    "1498804103079-a6351b050096",
    "1525610553991-2bede1a236e2",
    "1554118811-1e0d58224f24"
  ]
};
var ALL_PHOTOS = Object.keys(MOOD_PHOTOS).reduce(function (all, k) {
  return all.concat(
    MOOD_PHOTOS[k].filter(function (p) {
      return all.indexOf(p) < 0;
    })
  );
}, []);
var cityPhotos = {}; // city -> { n: how many cafes it was worked out for, of: { cafe id: photo } }
function vibePhoto(c) {
  var here = CAFES.filter(function (x) {
      return x.city === c.city;
    }),
    got = cityPhotos[c.city];
  if (!got || got.n !== here.length || !got.of[c.id]) {
    var used = {},
      of = {};
    // Best rated first, the same order as the list, so cafes near each other look different.
    here
      .sort(function (a, b) {
        return rankOf(b) - rankOf(a) || a.name.localeCompare(b.name);
      })
      .forEach(function (x) {
        var mood = x.kinds.reduce(function (l, k) {
            return l.concat(MOOD_PHOTOS[k] || []);
          }, []),
          start = hashStr(x.id),
          best = null,
          low = Infinity;
        ALL_PHOTOS.forEach(function (p, i) {
          var score =
            (used[p] || 0) * 10 +
            (mood.indexOf(p) > -1 ? 0 : 5) +
            ((start + i * 7) % ALL_PHOTOS.length) / ALL_PHOTOS.length;
          if (score < low) {
            low = score;
            best = p;
          }
        });
        used[best] = (used[best] || 0) + 1;
        of[x.id] = best;
      });
    got = cityPhotos[c.city] = { n: here.length, of: of };
  }
  return "photo-" + (got.of[c.id] || ALL_PHOTOS[hashStr(c.id) % ALL_PHOTOS.length]);
}
function photoHtml(c, w, h, lazy) {
  // A vibe photo shows first; Crema swaps in the cafe's real photo when it has one.
  return (
    '<img src="' +
    unsplash(vibePhoto(c), w, h) +
    '" alt="" ' +
    (lazy ? 'loading="lazy" ' : "") +
    'data-photo="' +
    c.id +
    '" onerror="this.hidden=true"><span class="photo-src stock" title="A photo for the feel. Add a Google key in Map settings for this cafe\'s real photos.">Vibe photo</span>'
  );
}
var googleLoadP = null;
function loadGoogle() {
  if (googleLoadP) return googleLoadP;
  googleLoadP = new Promise(function (res, rej) {
    window.__cremaGoogleLoaded = function () {
      res();
    };
    window.gm_authFailure = function () {
      googleFailed();
    };
    var s = document.createElement("script");
    s.src =
      "https://maps.googleapis.com/maps/api/js?key=" +
      encodeURIComponent(googleKey()) +
      "&v=weekly&callback=__cremaGoogleLoaded";
    s.async = true;
    s.onerror = function () {
      rej();
      googleFailed();
    };
    document.head.appendChild(s);
  });
  return googleLoadP;
}
function drawGoogle(list) {
  if (gState === "ready") return drawGoogleMarkers(list);
  if (gState === "loading") return;
  gState = "loading";
  loadGoogle()
    .then(function () {
      try {
        gmap = new google.maps.Map($("#mapGoogle"), {
          center: { lat: 22.5, lng: 79 },
          zoom: 5,
          mapTypeControl: false,
          streetViewControl: false,
          styles: CREMA_MAP_STYLE
        });
        gInfo = new google.maps.InfoWindow();
        gState = "ready";
        drawGoogleMarkers(lastList);
      } catch (e) {
        googleFailed();
      }
    })
    .catch(function () {});
}
