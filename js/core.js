/* ==========================================================================
   Crema · core.js
   Small helpers and browser storage
   ========================================================================== */

/* ---------------- Helpers ---------------- */
var GRADS = [
  ["#5b3a2d", "#5b3a2d"],
  ["#7a4a3f", "#7a4a3f"],
  ["#5d7058", "#5d7058"],
  ["#6d5647", "#6d5647"],
  ["#7c663d", "#7c663d"],
  ["#6f5f88", "#6f5f88"]
];
var ICON = {
  star: '<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/></svg>',
  heart:
    '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-6-5.3-6-11a6 6 0 0 1 12 0c0 5.7-6 11-6 11Z"/><circle cx="12" cy="10" r="2.2"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  route:
    '<svg viewBox="0 0 24 24"><circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7"/></svg>',
  cup: '<svg viewBox="0 0 24 24"><path d="M4 8h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6V8Zm13 2h1.5a2.5 2.5 0 0 1 0 5H17"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6"/></svg>',
  bookmark: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21V3Z"/></svg>'
};

function $(s, r) {
  return (r || document).querySelector(s);
}
function $$(s, r) {
  return Array.prototype.slice.call((r || document).querySelectorAll(s));
}
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function hashStr(s) {
  var h = 7;
  for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
function grad(s) {
  var g = GRADS[hashStr(s) % GRADS.length];
  return "linear-gradient(135deg," + g[0] + "," + g[1] + ")";
}
function initials(n) {
  return (
    (n || "?")
      .split(/\s+/)
      .filter(function (w) {
        return /^[A-Za-z]/.test(w);
      })
      .slice(0, 2)
      .map(function (w) {
        return w[0];
      })
      .join("")
      .toUpperCase() || "C"
  );
}
function unsplash(id, w, h) {
  return (
    "https://images.unsplash.com/" + id + "?auto=format&fit=crop&w=" + w + (h ? "&h=" + h : "") + "&q=70"
  );
}
function priceText(n) {
  return n ? '<span class="price">' + "₹".repeat(n) + "</span>" : "";
}
function stars(n) {
  return "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);
}
function km(a, b) {
  var R = 6371,
    r = function (d) {
      return (d * Math.PI) / 180;
    };
  var x =
    Math.pow(Math.sin(r(b.lat - a.lat) / 2), 2) +
    Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.pow(Math.sin(r(b.lng - a.lng) / 2), 2);
  return 2 * R * Math.asin(Math.sqrt(x));
}
function cafeById(id) {
  for (var i = 0; i < CAFES.length; i++) if (CAFES[i].id === id) return CAFES[i];
  return null;
}
function stateOf(city) {
  var c = cityInfo(city);
  return c ? c.state : null;
}

var toastTimer;
function toast(msg) {
  var t = $("#toast");
  t.textContent = msg;
  if (t.showPopover) {
    // Shown last, so it sits above an open cafe or box
    t.popover = "manual";
    if (t.matches(":popover-open")) t.hidePopover();
    t.showPopover();
    void t.offsetWidth;
  }
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    t.classList.remove("show");
  }, 3000);
}

/* ---------------- Storage (this browser) ---------------- */
var store = {
  get: function (k, d) {
    try {
      var v = localStorage.getItem("crema." + k);
      return v ? JSON.parse(v) : d;
    } catch (e) {
      return d;
    }
  },
  set: function (k, v) {
    try {
      localStorage.setItem("crema." + k, JSON.stringify(v));
    } catch (e) {
      toast("Your browser blocked saving. Check it isn't in private mode.");
    }
  }
};
// users: { email: {name, email, pass, favs:[ids]} }, session: email, posts: { cafeId: [ {email, name, rating, dish, note, date} ] }
function users() {
  return store.get("users", {});
}
function saveUsers(u) {
  store.set("users", u);
  if (typeof cloud !== "undefined" && cloud.on()) cloud.pushProfile();
}
function currentUser() {
  var e = store.get("session", null);
  var u = users();
  return e && u[e] ? u[e] : null;
}
function posts() {
  return store.get("posts", {});
}
function postsFor(id) {
  return posts()[id] || [];
}
