/* ==========================================================================
   Crema · journal.js
   My journal and the gentle reveal on scroll
   ========================================================================== */

/* ---------------- Favourites: a little cafe journal ----------------
   Each saved cafe can hold your own photos, a "visited" mark, your rating,
   the date you went and a note. Photos are shrunk and kept in this browser
   (IndexedDB), so they never leave your computer. */
var favFilter = "all";
var MAX_PHOTOS = 12;

var photoDB = (function () {
  var dbp = null,
    mem = {}; // mem = fallback if the browser blocks IndexedDB
  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (res) {
      try {
        var r = indexedDB.open("crema", 1);
        r.onupgradeneeded = function () {
          var s = r.result.createObjectStore("photos", { keyPath: "id", autoIncrement: true });
          s.createIndex("owner", "owner");
        };
        r.onsuccess = function () {
          res(r.result);
        };
        r.onerror = function () {
          res(null);
        };
      } catch (e) {
        res(null);
      }
    });
    return dbp;
  }
  function tx(mode, fn) {
    return open().then(function (db) {
      if (!db) return fn(null);
      return new Promise(function (res, rej) {
        var t = db.transaction("photos", mode);
        var out = fn(t.objectStore("photos"));
        t.oncomplete = function () {
          res(out && out.result !== undefined ? out.result : out);
        };
        t.onerror = function () {
          rej(t.error);
        };
      });
    });
  }
  return {
    // All photos for one person (owner keys look like "email|cafeId").
    list: function (email) {
      var lo = email + "|",
        hi = email + "|\uffff";
      return tx("readonly", function (s) {
        if (!s) return null;
        return s.index("owner").getAll(IDBKeyRange.bound(lo, hi));
      }).then(function (r) {
        if (r) return r;
        var out = [];
        Object.keys(mem).forEach(function (k) {
          if (k.indexOf(lo) === 0) out = out.concat(mem[k]);
        });
        return out;
      });
    },
    add: function (rec) {
      return tx("readwrite", function (s) {
        if (!s) {
          (mem[rec.owner] = mem[rec.owner] || []).push(
            Object.assign({ id: Date.now() + Math.random() }, rec)
          );
          return null;
        }
        return s.add(rec);
      });
    },
    remove: function (id, owner) {
      return tx("readwrite", function (s) {
        if (!s) {
          mem[owner] = (mem[owner] || []).filter(function (p) {
            return p.id !== id;
          });
          return null;
        }
        return s.delete(id);
      });
    }
  };
})();

function ownerKey(u, cafeId) {
  return u.email + "|" + cafeId;
}
function memoryOf(u, id) {
  return (u.memories && u.memories[id]) || { visited: false, rating: 0, date: "", note: "" };
}
function saveMemory(id, patch) {
  var all = users(),
    u = currentUser();
  if (!u) return;
  var me = all[u.email];
  me.memories = me.memories || {};
  me.memories[id] = Object.assign(memoryOf(me, id), patch);
  saveUsers(all);
  book.soon();
}

// Shrink a photo to at most 1200px on the long side, as a JPEG.
function compressImage(file) {
  return new Promise(function (res, rej) {
    var url = URL.createObjectURL(file),
      img = new Image();
    img.onload = function () {
      var max = 1200,
        w = img.naturalWidth,
        h = img.naturalHeight,
        k = Math.min(1, max / Math.max(w, h));
      var c = document.createElement("canvas");
      c.width = Math.round(w * k);
      c.height = Math.round(h * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      rej(new Error("That file isn't a picture we can open"));
    };
    img.src = url;
  });
}

function starPicker(name, value) {
  return (
    '<div class="star-input sm" data-stars="' +
    name +
    '" role="radiogroup" aria-label="Your rating">' +
    [1, 2, 3, 4, 5]
      .map(function (n) {
        return (
          '<button type="button" data-v="' +
          n +
          '" class="' +
          (n <= value ? "on" : "") +
          '" role="radio" aria-checked="' +
          (n === value) +
          '" aria-label="' +
          n +
          " star" +
          (n > 1 ? "s" : "") +
          '">' +
          ICON.star +
          "</button>"
        );
      })
      .join("") +
    "</div>"
  );
}

function memoryHtml(c, m) {
  var today = new Date().toISOString().slice(0, 10);
  return (
    '<article class="memory reveal" data-mem="' +
    c.id +
    '">' +
    '<div class="memory-cover" style="background:' +
    grad(c.name) +
    '"><span class="memory-initials">' +
    esc(initials(c.name)) +
    "</span>" +
    '<img class="memory-cover-img" alt="" data-cover="' +
    c.id +
    '" hidden>' +
    '<span class="memory-stamp' +
    (m.visited ? " on" : "") +
    '">' +
    (m.visited ? "Visited" : "Want to go") +
    "</span>" +
    "</div>" +
    '<div class="memory-body">' +
    '<div class="memory-top"><div><div class="cafe-name"><button type="button" class="linklike" data-open="' +
    c.id +
    '">' +
    esc(c.name) +
    '</button></div><div class="cafe-area">' +
    esc(c.area + ", " + c.city) +
    " ★ " +
    ratingLabel(c) +
    "</div></div>" +
    '<button type="button" class="heart on inline" data-heart="' +
    c.id +
    '" aria-label="Remove from favourites" title="Remove from favourites">' +
    ICON.heart +
    "</button></div>" +
    '<label class="toggle">I\'ve been here<input type="checkbox" data-visited="' +
    c.id +
    '"' +
    (m.visited ? " checked" : "") +
    "><span></span></label>" +
    '<div class="memory-visit"' +
    (m.visited ? "" : " hidden") +
    ">" +
    '<div class="memory-row"><div class="field"><span>My rating</span>' +
    starPicker(c.id, m.rating) +
    "</div>" +
    '<label class="field"><span>Visited on</span><input type="date" data-date="' +
    c.id +
    '" max="' +
    today +
    '" value="' +
    esc(m.date) +
    '"><small class="field-error" role="alert"></small></label></div>' +
    '<label class="field"><span>How did it feel?</span><textarea rows="2" maxlength="500" data-note="' +
    c.id +
    '" placeholder="The window seat, the rain outside, that first sip…">' +
    esc(m.note) +
    '</textarea><small class="field-error" role="alert"></small></label>' +
    "</div>" +
    '<div class="memory-photos"><div class="photo-strip" data-strip="' +
    c.id +
    '"></div>' +
    '<label class="add-photo" title="Add your photos"><input type="file" accept="image/*" multiple data-upload="' +
    c.id +
    '" hidden>' +
    '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><span>Add photos</span></label></div>' +
    '<p class="private-note">' +
    LI("lock") +
    " Only you can see your photos. They stay on this device, in your account.</p>" +
    '<div class="memory-foot"><div class="saved-note" data-saved="' +
    c.id +
    '"></div><button type="button" class="btn btn-ghost btn-sm" data-share="' +
    c.id +
    '">' +
    ICON.share +
    "Share card</button></div>" +
    "</div></article>"
  );
}

// Nothing saved yet: three good cafes in your city hang on a string, one tap away from being the first
function pegs(title, text, button, kind) {
  var city = lastCity(),
    list = cafesIn(city)
      .slice()
      .sort(function (a, b) {
        return rankOf(b) - rankOf(a);
      })
      .slice(0, 3);
  return (
    '<section class="pegs"><h3>' + title + "</h3><p>" + text + "</p>" +
    '<div class="peg-line"><svg viewBox="0 0 900 44" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4Q450 60 900 4"/></svg>' +
    list
      .map(function (c, i) {
        return (
          '<article class="peg" style="--i:' + i + '"><button type="button" class="peg-photo" data-open="' + c.id + '" aria-label="Open ' + esc(c.name) + '" style="background:' + grad(c.name) + '">' +
          photoHtml(c, 420, 420, true) +
          '</button><div class="peg-name"><span><b>' + esc(c.name) + "</b><small>" + esc(c.area) + "</small></span>" +
          (kind
            ? '<button type="button" class="heart inline" data-' + kind + '="' + c.id + '" aria-label="Save ' + esc(c.name) + '" title="Save ' + esc(c.name) + '">' + (kind === "wish" ? ICON.bookmark : ICON.heart) + "</button>"
            : "") +
          "</div></article>"
        );
      })
      .join("") +
    "</div>" + button + "</section>"
  );
}
var FIND = '<a class="btn btn-primary" href="#/explore">See more cafes</a>';
var journalTab = "fav";
function renderWishlist(u) {
  var grid = $("#favGrid"),
    list = (u.wish || []).map(cafeById).filter(Boolean);
  $("#passport").hidden = true;
  $("#favFilters").hidden = true;
  $("#favStats").innerHTML = "";
  grid.innerHTML = list.length
    ? compare.promptHtml() +
      '<div class="fav-grid">' +
      list
        .map(function (c) {
          return cardHtml(c, true).replace("cafe-card", "cafe-card reveal");
        })
        .join("") +
      "</div>"
    : pegs("Nothing on your list yet", "Three good ones in " + esc(lastCity()) + " to start with. Tap the bookmark, and try it when you can.", FIND, "wish");
  if ($("#compareOpen")) $("#compareOpen").onclick = compare.open;
  observeReveals();
}
function renderFavourites() {
  var u = currentUser(),
    grid = $("#favGrid");
  if (typeof suggest !== "undefined") suggest.render();
  book.render();
  desk.render();
  $$("#journalSwitch button").forEach(function (b) {
    b.classList.toggle("active", b.dataset.js === journalTab);
    b.setAttribute("aria-pressed", b.dataset.js === journalTab);
  });
  $("#wishCount").textContent = u && u.wish && u.wish.length ? "(" + u.wish.length + ")" : "";
  if (u && journalTab === "wish") return renderWishlist(u);
  $("#favStats").innerHTML = "";
  $("#favFilters").hidden = true;
  $("#passport").hidden = true;
  if (!u) {
    $("#favTitle").textContent = "Your cafe journal";
    grid.innerHTML =
      pegs("Your first page is waiting", "Sign in to save cafes, add your own photos and remember how each visit felt.", '<button class="btn btn-primary" id="favSignin" type="button">Sign in</button>');
    $("#favSignin").onclick = function () {
      openAuth("Sign in to open your own cafe journal.", renderFavourites);
    };
    return;
  }
  $("#favTitle").textContent = u.name.split(" ")[0] + "'s cafe journal";
  if (journalTab === "book") return void (grid.innerHTML = ""); // js/book.js and js/desk.js fill this tab
  var list = u.favs.map(cafeById).filter(Boolean);
  if (!list.length) {
    grid.innerHTML =
      pegs("Your first page is waiting", "Been to one of these in " + esc(lastCity()) + "? Tap the heart, and it gets a page in your notebook.", FIND, "heart");
    realPhotos.hydrate(grid);
    return;
  }
  var visited = list.filter(function (c) {
    return memoryOf(u, c.id).visited;
  }).length;
  $("#favFilters").hidden = false;
  $$("#favFilters button").forEach(function (b) {
    b.classList.toggle("active", b.dataset.ff === favFilter);
  });
  var shown = list.filter(function (c) {
    var v = memoryOf(u, c.id).visited;
    return favFilter === "all" || (favFilter === "visited" ? v : !v);
  });
  grid.innerHTML = shown.length
    ? shown
        .map(function (c) {
          return memoryHtml(c, memoryOf(u, c.id));
        })
        .join("")
    : '<div class="empty"><h3>' +
      (favFilter === "visited" ? "No visits marked yet" : "You've been to every one of them") +
      "</h3></div>";
  photoDB.list(u.email).then(function (photos) {
    var by = {};
    photos.forEach(function (p) {
      var id = p.owner.split("|")[1];
      (by[id] = by[id] || []).push(p);
    });
    var total = photos.filter(function (p) {
      return u.favs.indexOf(p.owner.split("|")[1]) > -1;
    }).length;
    if (journalTab !== "fav") return; // another tab was opened meanwhile
    renderPassport(u, total);
    observeReveals();
    $("#favStats").innerHTML =
      '<div class="stat"><b>' +
      list.length +
      '</b><span>saved</span></div><div class="stat"><b>' +
      visited +
      '</b><span>visited</span></div><div class="stat"><b>' +
      total +
      "</b><span>photos</span></div>";
    shown.forEach(function (c) {
      drawStrip(c.id, by[c.id] || []);
    });
  });
  observeReveals();
}

// photos is the full list for this cafe; ownership is checked when reading
function drawStrip(id, photos) {
  var strip = $('[data-strip="' + id + '"]');
  if (!strip) return;
  strip.innerHTML = photos
    .map(function (p) {
      return (
        '<button type="button" class="thumb" data-photo="' +
        p.id +
        '" data-cafe="' +
        id +
        '"><img src="' +
        p.data +
        '" alt="Your photo"><span class="thumb-x" data-del="' +
        p.id +
        '" title="Remove photo" aria-label="Remove photo">×</span></button>'
      );
    })
    .join("");
  strip.dataset.count = photos.length;
  var cover = $('[data-cover="' + id + '"]');
  if (cover) {
    if (photos.length) {
      cover.src = photos[photos.length - 1].data;
      cover.hidden = false;
    } else cover.hidden = true;
  }
}
function refreshStrip(id) {
  var u = currentUser();
  if (!u) return;
  photoDB.list(u.email).then(function (all) {
    drawStrip(
      id,
      all.filter(function (p) {
        return p.owner === ownerKey(u, id);
      })
    );
    renderFavStatsOnly(all);
  });
}
function refreshPassport() {
  var u = currentUser();
  if (!u) return;
  photoDB.list(u.email).then(function (all) {
    renderPassport(
      u,
      all.filter(function (p) {
        return u.favs.indexOf(p.owner.split("|")[1]) > -1;
      }).length
    );
    var v = visitedList(u).length,
      el = $("#favStats .stat:nth-child(2) b");
    if (el) el.textContent = v;
  });
}
function renderFavStatsOnly(all) {
  var u = currentUser(),
    el = $("#favStats .stat:last-child b");
  if (!u || !el) return;
  el.textContent = all.filter(function (p) {
    return u.favs.indexOf(p.owner.split("|")[1]) > -1;
  }).length;
}

var savedTimers = {};
function flashSaved(id) {
  var el = $('[data-saved="' + id + '"]');
  if (!el) return;
  el.textContent = "Saved";
  el.classList.add("show");
  clearTimeout(savedTimers[id]);
  savedTimers[id] = setTimeout(function () {
    el.classList.remove("show");
  }, 1400);
}

function bindJournal() {
  var grid = $("#favGrid"),
    noteTimers = {};
  $("#favFilters").onclick = function (e) {
    var b = e.target.closest("[data-ff]");
    if (b) {
      favFilter = b.dataset.ff;
      renderFavourites();
    }
  };
  grid.addEventListener("click", function (e) {
    var open = e.target.closest("[data-open]");
    if (open) {
      openCafe(open.dataset.open);
      return;
    }
    var sh = e.target.closest("[data-share]");
    if (sh) {
      makeShareCard(sh.dataset.share);
      return;
    }
    var del = e.target.closest("[data-del]");
    if (del) {
      e.stopPropagation();
      var cafe = del.closest("[data-cafe]").dataset.cafe,
        u = currentUser();
      photoDB.remove(Number(del.dataset.del) || del.dataset.del, ownerKey(u, cafe)).then(function () {
        refreshStrip(cafe);
        refreshPassport();
        toast("Photo removed");
      });
      return;
    }
    var th = e.target.closest("[data-photo]");
    if (th) {
      openLightbox(th.querySelector("img").src);
      return;
    }
    var star = e.target.closest("[data-stars] button");
    if (star) {
      var id = star.closest("[data-stars]").dataset.stars,
        v = +star.dataset.v;
      $$('[data-stars="' + id + '"] button').forEach(function (b) {
        b.classList.toggle("on", +b.dataset.v <= v);
        b.setAttribute("aria-checked", String(+b.dataset.v === v));
      });
      saveMemory(id, { rating: v });
      flashSaved(id);
      refreshPassport();
    }
  });
  grid.addEventListener("change", function (e) {
    var t = e.target;
    if (t.dataset.visited) {
      var id = t.dataset.visited,
        on = t.checked;
      saveMemory(
        id,
        on
          ? { visited: true, date: memoryOf(currentUser(), id).date || new Date().toISOString().slice(0, 10) }
          : { visited: false }
      );
      var card = t.closest(".memory");
      card.querySelector(".memory-visit").hidden = !on;
      var stamp = card.querySelector(".memory-stamp");
      stamp.textContent = on ? "Visited" : "Want to go";
      stamp.classList.toggle("on", on);
      if (on) {
        card.querySelector("[data-date]").value = memoryOf(currentUser(), id).date;
        toast("New stamp in your coffee passport. Rate it and add a photo.");
      }
      refreshPassport();
      flashSaved(id);
    }
    if (t.dataset.date) {
      var d = t.value,
        err = t.parentNode.querySelector(".field-error");
      var bad =
        d && d > new Date().toISOString().slice(0, 10)
          ? "The date can't be in the future"
          : d && d < "2000-01-01"
            ? "Please check the year"
            : "";
      err.textContent = bad;
      t.closest(".field").classList.toggle("invalid", !!bad);
      if (!bad) {
        saveMemory(t.dataset.date, { date: d });
        flashSaved(t.dataset.date);
      }
    }
    if (t.dataset.upload) uploadPhotos(t.dataset.upload, t.files, t);
  });
  grid.addEventListener("input", function (e) {
    var t = e.target;
    if (!t.dataset.note) return;
    var id = t.dataset.note,
      err = t.parentNode.querySelector(".field-error");
    if (t.value.length > 500) {
      err.textContent = "Keep it under 500 characters";
      return;
    }
    err.textContent = "";
    clearTimeout(noteTimers[id]);
    noteTimers[id] = setTimeout(function () {
      saveMemory(id, { note: t.value.trim() });
      flashSaved(id);
    }, 500);
  });
}

function uploadPhotos(id, files, input) {
  var u = currentUser();
  if (!u || !files || !files.length) return;
  var strip = $('[data-strip="' + id + '"]'),
    have = Number((strip && strip.dataset.count) || 0);
  var list = Array.prototype.slice.call(files);
  var bad = list.filter(function (f) {
    return !/^image\//.test(f.type);
  });
  var big = list.filter(function (f) {
    return f.size > 15 * 1024 * 1024;
  });
  list = list.filter(function (f) {
    return /^image\//.test(f.type) && f.size <= 15 * 1024 * 1024;
  });
  if (bad.length)
    toast("Only pictures can be added (" + bad.length + " file" + (bad.length > 1 ? "s" : "") + " skipped)");
  else if (big.length) toast("Pictures must be under 15 MB (" + big.length + " skipped)");
  if (have + list.length > MAX_PHOTOS) {
    toast("You can keep up to " + MAX_PHOTOS + " photos per cafe");
    list = list.slice(0, Math.max(0, MAX_PHOTOS - have));
  }
  input.value = "";
  if (!list.length) return;
  var label = input.closest(".add-photo");
  label.classList.add("busy");
  Promise.all(
    list.map(function (f) {
      return compressImage(f).then(function (data) {
        return photoDB.add({ owner: ownerKey(u, id), data: data, added: new Date().toISOString() });
      });
    })
  )
    .then(function () {
      toast(
        list.length === 1 ? "Photo added to your memories" : list.length + " photos added to your memories"
      );
      refreshStrip(id);
      refreshPassport();
    })
    .catch(function (e) {
      toast(e.message || "Couldn't save that photo. Your browser storage may be full.");
    })
    .then(function () {
      label.classList.remove("busy");
    });
}

function openLightbox(src) {
  var lb = $("#lightbox");
  $("#lightboxImg").src = src;
  lb.hidden = false;
  requestAnimationFrame(function () {
    lb.classList.add("show");
  });
}
function closeLightbox() {
  var lb = $("#lightbox");
  lb.classList.remove("show");
  setTimeout(function () {
    lb.hidden = true;
  }, 250);
}

/* ---------------- Gentle reveal on scroll ---------------- */
var revealObs =
  "IntersectionObserver" in window
    ? new IntersectionObserver(
        function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) {
              en.target.classList.add("in");
              revealObs.unobserve(en.target);
            }
          });
        },
        { threshold: 0.08 }
      )
    : null;
function observeReveals() {
  $$(".reveal:not(.in)").forEach(function (el, i) {
    el.style.transitionDelay = Math.min(i, 8) * 45 + "ms";
    if (revealObs) revealObs.observe(el);
    else el.classList.add("in");
  });
}
