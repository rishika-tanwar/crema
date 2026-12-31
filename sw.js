/* Crema · sw.js
   Lets the installed app open fast and still show the last-seen pages with no signal.
   - The page itself: always try the internet first, fall back to the saved copy when offline.
   - Crema's own files, icons and Google Fonts: show the saved copy, refresh it in the background.
   - Everything else (Supabase accounts, Google Maps and Places): never saved, always live.
   Change VERSION to throw away every saved file on the next visit. */
var VERSION = "crema-v12";
var SHELL = ["./", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(VERSION).then(function(c){ return c.addAll(SHELL); }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k !== VERSION; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

function saveCopy(req, res){
  if (res && (res.ok || res.type === "opaque")) { var copy = res.clone(); caches.open(VERSION).then(function(c){ c.put(req, copy); }); }
  return res;
}

self.addEventListener("fetch", function(e){
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  var ownSite = url.origin === self.location.origin;
  var fonts = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (!ownSite && !fonts) return;
  // Crema for Cafes keeps its own copies (cafes/sw.js)
  if (ownSite && url.pathname.indexOf("/cafes/") === 0) return;

  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(function(res){ return saveCopy("./", res); })
      .catch(function(){ return caches.match("./"); }));
    return;
  }
  e.respondWith(caches.match(req).then(function(hit){
    var fresh = fetch(req).then(function(res){ return saveCopy(req, res); });
    if (hit) { fresh.catch(function(){}); return hit; }
    return fresh;
  }));
});
