/* ==========================================================================
   Crema · drawer.js
   Price, want-to-try list and the cafe details drawer
   ========================================================================== */

/* ---------- Price per person & menu highlights ---------- */
var PRICE_PP = { 0: "", 1: "₹150 – 300", 2: "₹300 – 600", 3: "₹600 – 1,200", 4: "₹1,200+" };
function perPerson(c) {
  return c.price ? PRICE_PP[c.price] + " per person" : "";
}

/* ---------- Want to try (wishlist) ---------- */
function isWish(id) {
  var u = currentUser();
  return !!(u && (u.wish || []).indexOf(id) > -1);
}
function toggleWish(id, done) {
  var u = currentUser();
  if (!u) {
    openAuth("Sign in to keep a list of cafes you want to try.", function () {
      toggleWish(id, done);
    });
    return;
  }
  var all = users(),
    me = all[u.email];
  me.wish = me.wish || [];
  var i = me.wish.indexOf(id),
    c = cafeById(id);
  if (i > -1) {
    me.wish.splice(i, 1);
    toast("Removed from Want to try");
  } else {
    me.wish.unshift(id);
    toast(c.name + " added to Want to try");
  }
  saveUsers(all);
  renderProfile();
  $$('[data-wish="' + id + '"], #dWish').forEach(function (h) {
    h.classList.remove("pop");
    void h.offsetWidth;
    h.classList.add("pop");
  });
  if (done) done();
}

/* ---------------- Cafe details ---------------- */
function openCafe(id) {
  var c = cafeById(id);
  if (!c) return;
  if (loginFirst(c.name + " opens", () => openCafe(id))) return;
  state.activeId = id;
  finder.remember(id);
  $$(".cafe-card").forEach(function (el) {
    el.classList.toggle("hl", el.dataset.id === id);
  });
  highlightPin(id);
  if (mapMode === "google" && !(googleKey() && gState === "ready") && currentPage() === "explore")
    drawMarkers(lastList);
  renderDrawer(c);
  realPhotos.hydrate($("#drawerContent"));
  showDrawer();
}
var drawerFrom = null; // what had the focus before the cafe opened
function showDrawer() {
  if (!$("#drawer").classList.contains("open")) drawerFrom = document.activeElement;
  $("#drawer").classList.add("open");
  $("#drawer").setAttribute("aria-hidden", "false");
  $("#scrim").hidden = false;
  $("#drawer").scrollTop = 0;
  setTimeout(function () {
    // once it is showing, unless something inside already has the cursor
    if ($("#drawer").classList.contains("open") && !$("#drawer").contains(document.activeElement)) $("#drawer").focus({ preventScroll: true });
  }, 60);
  play.fly();
  // An open cafe gets its own step in the browser's history, so the phone's Back
  // button closes the cafe and leaves you on Explore instead of leaving the page.
  if (!(history.state && history.state.crDrawer)) {
    try {
      history.pushState({ crDrawer: 1 }, "", location.href);
    } catch (e) {}
  }
}
function copyCafeLink(c) {
  var link = cafeLink(c);
  function byHand() {
    notes.link(link);
  }
  if (!navigator.clipboard) return byHand();
  navigator.clipboard.writeText(link).then(function () {
    toast("Link copied. It opens " + c.name + " on Crema.");
  }, byHand);
}
function closeDrawer(fromHistory) {
  var wasOpen = $("#drawer").classList.contains("open");
  $("#drawer").classList.remove("open");
  $("#drawer").setAttribute("aria-hidden", "true");
  $("#scrim").hidden = true;
  // Keyboard users go back to the card they opened
  if (wasOpen && $("#drawer").contains(document.activeElement)) {
    var back = drawerFrom && drawerFrom !== document.body && drawerFrom.isConnected ? drawerFrom : $('.cafe-card[data-id="' + state.activeId + '"]');
    if (back && back !== document.body) back.focus({ preventScroll: true });
    else document.activeElement.blur();
  }
  // Closed with the X, the backdrop or Esc: take back the history step the cafe added.
  if (wasOpen && fromHistory !== true && history.state && history.state.crDrawer) history.back();
}
// On phones the cafe is a sheet: pull it down from the top to close it
function pullToClose() {
  var d = $("#drawer"),
    y0 = null,
    x0 = 0,
    pull = 0,
    t0 = 0;
  function end() {
    if (y0 === null) return;
    y0 = null;
    d.classList.remove("pulled");
    d.style.removeProperty("--pull");
    if (pull > 120 || (pull > 40 && pull / (Date.now() - t0) > 0.5)) closeDrawer();
    pull = 0;
  }
  d.addEventListener(
    "touchstart",
    function (e) {
      y0 = null;
      if (innerWidth > 760 || e.touches.length > 1 || d.scrollTop > 0 || e.target.closest("input, textarea")) return;
      y0 = e.touches[0].clientY;
      x0 = e.touches[0].clientX;
      t0 = Date.now();
      pull = 0;
    },
    { passive: true }
  );
  d.addEventListener(
    "touchmove",
    function (e) {
      if (y0 === null) return;
      var dy = e.touches[0].clientY - y0;
      // Scrolling up the page, or swiping sideways: not a pull
      if (!pull && (dy < 0 || Math.abs(e.touches[0].clientX - x0) > dy)) {
        if (Math.abs(dy) > 6 || Math.abs(e.touches[0].clientX - x0) > 6) y0 = null;
        return;
      }
      if (!pull && dy < 6) return;
      e.preventDefault();
      pull = Math.max(1, dy);
      d.classList.add("pulled");
      d.style.setProperty("--pull", pull + "px");
    },
    { passive: false }
  );
  d.addEventListener("touchend", end);
  d.addEventListener("touchcancel", function () {
    pull = 0;
    end();
  });
}
window.addEventListener("popstate", function () {
  if ($("#drawer").classList.contains("open") && !(history.state && history.state.crDrawer))
    closeDrawer(true);
});

function renderDrawer(c) {
  var com = community(c.id),
    u = currentUser(),
    list = postsFor(c.id).slice().reverse();
  var mine = u
    ? postsFor(c.id).filter(function (p) {
        return p.email === u.email;
      })[0]
    : null;
  var dir = directionsLink(c);
  var gmap =
    c.mapsUrl ||
    "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent(c.name + ", " + c.address + ", " + c.city);
  $("#drawerContent").innerHTML =
    '<div class="d-hero" style="background:' +
    grad(c.name) +
    '">' +
    esc(initials(c.name)) +
    photoHtml(c, 1000, 480) +
    '<span class="d-grip" aria-hidden="true"></span><div class="d-actions"><button class="icon-btn' +
    (isWish(c.id) ? " on wish-on" : "") +
    '" id="dWish" aria-label="Want to try" title="Want to try">' +
    ICON.bookmark +
    '</button><button class="icon-btn' +
    (isFav(c.id) ? " on" : "") +
    '" id="dHeart" aria-label="Favourite">' +
    ICON.heart +
    '</button><button class="icon-btn" id="dClose" aria-label="Close">' +
    ICON.close +
    "</button></div></div>" +
    '<div class="drawer-body">' +
    "<div><h2>" +
    esc(c.name) +
    '</h2><p class="d-place">' +
    esc(c.area + ", " + c.city) +
    '</p><p class="d-about">' +
    esc(c.about) +
    "</p></div>" +
    '<div class="tags">' +
    c.kinds
      .map(function (k) {
        return '<span class="tag">' + esc(KINDS[k]) + "</span>";
      })
      .join("") +
    "</div>" +
    '<div class="score-row">' +
    (c.unrated
      ? '<div class="score"><small>Rating</small><div><span>Not rated yet</span></div></div>'
      : '<div class="score"><small>' +
        (c.live ? "Google rating" : "Crema guide rating") +
        "</small><div>" +
        c.rating.toFixed(1) +
        " <span>★ out of 5</span></div></div>") +
    '<div class="score"><small>People\'s rating</small><div>' +
    (com.count
      ? com.avg.toFixed(1) + " <span>★ from " + plural(com.count, "person").replace("persons", "people") + "</span>"
      : "<span>Be the first to rate</span>") +
    "</div></div>" +
    '<div class="score g-score" data-grating="' +
    c.id +
    '" hidden><small>Google rating</small><div></div></div>' +
    "</div>" +
    '<div><div class="d-go"><a class="btn btn-primary" href="' +
    dir +
    '" target="_blank" rel="noopener">' +
    ICON.route +
    'Directions</a><button type="button" class="btn btn-ghost" id="dVisit">' +
    ICON.clock +
    'Plan a visit</button></div><div class="d-more"><a href="' +
    gmap +
    '" target="_blank" rel="noopener">' +
    ICON.pin +
    'Open in Google Maps</a><button type="button" id="dShare">' +
    ICON.share +
    'Share card</button><button type="button" id="dLink"><svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>Copy link</button></div></div>' +
    '<div class="info-list"><div>' +
    ICON.pin +
    "<span>" +
    esc(c.address + ", " + c.city) +
    "</span></div><div>" +
    ICON.clock +
    "<span>" +
    esc(c.hours || "Hours not listed") +
    " " +
    openBadge(c) +
    ' <span class="note">(check before you go)</span></span></div>' +
    (c.price
      ? '<div><span style="width:18px;text-align:center;color:var(--caramel)">₹</span><span>' +
        ["", "Budget", "Moderate", "Premium", "Luxury"][c.price] +
        " " +
        priceText(c.price) +
        " (" +
        perPerson(c) +
        ")" +
        "</span></div>"
      : "") +
    (c.website
      ? '<div><span style="width:18px;text-align:center;color:var(--caramel)">↗</span><span><a href="' +
        esc(c.website) +
        '" target="_blank" rel="noopener nofollow">Website</a></span></div>'
      : "") +
    "</div>" +
    cupCheck.html(c.id) +
    dishMenu.html(c) +
    "<section><h3>Favourite dishes here</h3>" +
    (com.count
      ? '<div class="dish-board">' +
        com.dishes
          .slice(0, 6)
          .map(function (d, i) {
            return (
              '<div class="dish-row"><span>' +
              (i + 1) +
              "</span><b>" +
              esc(d.dish) +
              "</b><span>" +
              d.votes +
              (d.votes === 1 ? " vote" : " votes") +
              ", ★ " +
              d.avg.toFixed(1) +
              "</span></div>"
            );
          })
          .join("") +
        "</div>"
      : '<p class="muted" style="margin:0">No one has shared a favourite yet. ' +
        "Been here? Share what you loved." +
        "</p>") +
    "</section>" +
    "<section><h3>" +
    (mine ? "Update your pick" : "Been here? Share your favourite dish") +
    "</h3>" +
    '<form class="dish-form" id="dishForm" novalidate>' +
    '<div class="field"><span>Your rating</span><div class="star-input" role="radiogroup" aria-label="Your rating">' +
    [1, 2, 3, 4, 5]
      .map(function (n) {
        return (
          '<button type="button" data-v="' +
          n +
          '" role="radio" aria-checked="false" aria-label="' +
          n +
          " star" +
          (n > 1 ? "s" : "") +
          '">' +
          ICON.star +
          "</button>"
        );
      })
      .join("") +
    '</div><small class="field-error" role="alert" id="ratingError"></small></div>' +
    '<label class="field"><span>Favourite dish</span><input id="dishInput" maxlength="60" list="dishSuggest" placeholder="e.g. ' +
    esc(c.dishes[0] || "Cappuccino") +
    '" value="' +
    esc(mine ? mine.dish : "") +
    '"><datalist id="dishSuggest">' +
    c.dishes
      .map(function (d) {
        return '<option value="' + esc(d) + '">';
      })
      .join("") +
    '</datalist><small class="field-error" role="alert" id="dishInputError"></small></label>' +
    '<label class="field"><span>A short note (optional)</span><textarea id="noteInput" rows="2" maxlength="300" placeholder="What made it good?">' +
    esc(mine ? mine.note : "") +
    '</textarea><small class="field-error" role="alert" id="noteInputError"></small></label>' +
    '<button class="btn btn-primary" type="submit">' +
    (mine ? "Update my pick" : "Post my pick") +
    "</button>" +
    "</form></section>" +
    "<section><h3>What people loved</h3>" +
    (list.length
      ? '<div class="posts">' +
        list
          .map(function (p) {
            return (
              '<div class="post"><span class="avatar">' +
              esc(initials(p.name)) +
              '</span><div class="post-body"><div class="post-head"><b>' +
              esc(p.name) +
              (u && p.email === u.email ? " (you)" : "") +
              "</b><small>" +
              esc(p.date) +
              '</small></div><div class="stars-line" aria-label="' +
              p.rating +
              ' out of 5">' +
              stars(p.rating) +
              '</div><div class="loved">Loved: <b>' +
              esc(p.dish) +
              "</b></div>" +
              (p.note ? "<p>" + esc(p.note) + "</p>" : "") +
              "</div></div>"
            );
          })
          .join("") +
        "</div>"
      : '<p class="muted" style="margin:0">No posts yet. Yours could be the first.</p>') +
    "</section>" +
    nearbyHtml(c) +
    "</div>";

  $("#dClose").onclick = closeDrawer;
  $("#dVisit").onclick = function () {
    visit.plan(c.id);
  };
  $$("#drawerContent [data-near]").forEach(function (b) {
    b.onclick = function () {
      openCafe(b.dataset.near);
    };
  });
  $("#dShare").onclick = function () {
    makeShareCard(c.id);
  };
  $("#dLink").onclick = function () {
    copyCafeLink(c);
  };
  $("#dWish").onclick = function () {
    toggleWish(c.id, function () {
      $("#dWish").classList.toggle("on", isWish(c.id));
      $("#dWish").classList.toggle("wish-on", isWish(c.id));
      refreshCurrentPage();
    });
  };
  $("#dHeart").onclick = function () {
    toggleFav(c.id, function () {
      $("#dHeart").classList.toggle("on", isFav(c.id));
      refreshCurrentPage();
    });
  };
  bindDishForm(c, mine ? mine.rating : 0);
}

function bindDishForm(c, initial) {
  var rating = initial,
    btns = $$("#dishForm .star-input button");
  function paint(v) {
    btns.forEach(function (b) {
      b.classList.toggle("on", +b.dataset.v <= v);
      b.setAttribute("aria-checked", String(+b.dataset.v === rating));
    });
  }
  paint(rating);
  btns.forEach(function (b) {
    b.onclick = function () {
      rating = +b.dataset.v;
      paint(rating);
      $("#ratingError").textContent = "";
    };
    b.onmouseenter = function () {
      paint(+b.dataset.v);
    };
  });
  $("#dishForm .star-input").onmouseleave = function () {
    paint(rating);
  };
  $("#dishInput").oninput = function () {
    setErr("dishInput", "");
  };
  $("#dishForm").onsubmit = function (e) {
    e.preventDefault();
    var dish = $("#dishInput").value.trim().replace(/\s+/g, " "),
      note = $("#noteInput").value.trim(),
      ok = true;
    if (!rating) {
      $("#ratingError").textContent = "Please tap a star to rate";
      ok = false;
    }
    var dErr = !dish
      ? "Please tell us your favourite dish"
      : dish.length < 2
        ? "Dish name is too short"
        : !/[A-Za-zऀ-ॿ]/.test(dish)
          ? "Please enter a real dish name"
          : /https?:|www\./i.test(dish + note)
            ? "Links aren't allowed"
            : "";
    setErr("dishInput", dErr);
    if (dErr) ok = false;
    if (note.length > 300) {
      setErr("noteInput", "Keep the note under 300 characters");
      ok = false;
    }
    if (!ok) return;
    var u = currentUser();
    if (!u) {
      openAuth("Sign in so people know who recommended this dish.", function () {
        savePost(c, rating, dish, note);
      });
      return;
    }
    savePost(c, rating, dish, note);
  };
}
function savePost(c, rating, dish, note) {
  var u = currentUser();
  if (!u) return;
  var all = posts(),
    list = all[c.id] || [];
  dish = dish.replace(/\b\w/g, function (ch) {
    return ch.toUpperCase();
  });
  var entry = {
    email: u.email,
    name: u.name,
    rating: rating,
    dish: dish,
    note: note,
    date: new Date().toISOString().slice(0, 10)
  };
  var i = list.findIndex(function (p) {
    return p.email === u.email;
  });
  if (i > -1) list.splice(i, 1);
  list.push(entry);
  all[c.id] = list;
  store.set("posts", all);
  cloud.savePost(c, entry);
  toast("Thanks! Your favourite dish is now on this cafe's page");
  renderDrawer(c);
  realPhotos.hydrate($("#drawerContent"));
  refreshCurrentPage();
}
