/* ==========================================================================
   Crema · cloud.js
   Supabase: accounts, journal and dish reviews in the cloud
   ========================================================================== */

/* ---------------- Supabase: shared accounts, journal and dish reviews ----------------
   When SUPABASE_URL and SUPABASE_KEY are filled in, sign-in, favourites, want-to-try,
   journal notes and everyone's dish reviews are kept in Supabase, so they work on any
   device. Your journal photos still stay private on your own device.
   Without them, Crema keeps everything in this browser like before. */
var cloud = (function () {
  var sb = null,
    uid = null,
    pushTimer = null,
    ready = false;
  var on = !!(SUPABASE_URL && SUPABASE_KEY);
  function load() {
    return new Promise(function (res, rej) {
      if (window.supabase && window.supabase.createClient) return res();
      var s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.110.1/dist/umd/supabase.js";
      s.onload = function () {
        res();
      };
      s.onerror = function () {
        rej(new Error("load"));
      };
      document.head.appendChild(s);
    });
  }
  // Which side of Crema this account opens: "cafe" for Crema for Cafes, anything else for Crema.
  // It lives in the account's own details in Supabase, so it needs no table.
  function sideOf(user) {
    return user.user_metadata && user.user_metadata.side === "cafe" ? "cafe" : "coffee";
  }
  function setSide(side) {
    return sb.auth.updateUser({ data: { side: side } }).then(function (r) {
      if (r.error) throw r.error;
      return r.data.user;
    });
  }
  function cacheUser(email, row, side) {
    var all = users();
    all[email] = {
      name: row.name || email.split("@")[0],
      email: email,
      side: side,
      pass: "",
      uid: row.id,
      favs: row.favs || [],
      wish: row.wish || [],
      memories: row.memories || {}
    };
    store.set("users", all);
    store.set("session", email);
    uid = row.id;
  }
  function loadProfile(user) {
    return sb
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle()
      .then(function (r) {
        if (r.error) throw r.error;
        var row = r.data,
          email = user.email.toLowerCase(),
          local = users()[email];
        var hasLocal =
          local &&
          ((local.favs || []).length ||
            (local.wish || []).length ||
            Object.keys(local.memories || {}).length);
        if (!row) {
          row = {
            id: user.id,
            email: email,
            name:
              (user.user_metadata && user.user_metadata.name) || (local && local.name) || email.split("@")[0],
            favs: (local && local.favs) || [],
            wish: (local && local.wish) || [],
            memories: (local && local.memories) || {}
          };
          return sb
            .from("profiles")
            .insert(row)
            .then(function (ins) {
              if (!ins.error) return row;
              // Older database without the email column: save without it rather than fail the sign-in.
              var plain = {
                id: row.id,
                name: row.name,
                favs: row.favs,
                wish: row.wish,
                memories: row.memories
              };
              return sb
                .from("profiles")
                .insert(plain)
                .then(function (r2) {
                  if (r2.error) throw r2.error;
                  return row;
                });
            });
        }
        // The server makes an empty profile at sign-up; keep anything saved in this browser before that.
        var empty =
          !(row.favs || []).length && !(row.wish || []).length && !Object.keys(row.memories || {}).length;
        if (empty && hasLocal) {
          row.favs = local.favs || [];
          row.wish = local.wish || [];
          row.memories = local.memories || {};
        }
        var patch = { last_seen_at: new Date().toISOString(), email: email };
        if (empty && hasLocal) {
          patch.favs = row.favs;
          patch.wish = row.wish;
          patch.memories = row.memories;
        }
        sb.from("profiles")
          .update(patch)
          .eq("id", user.id)
          .then(function (u) {
            if (u.error) console.warn("Supabase:", u.error);
          });
        return row;
      })
      .then(function (row) {
        cacheUser(user.email.toLowerCase(), row, sideOf(user));
      });
  }
  function loadPosts() {
    return sb
      .from("dish_posts")
      .select("user_id,cafe_id,name,rating,dish,note,created_at")
      .order("id", { ascending: true })
      .limit(5000)
      .then(function (r) {
        if (r.error) throw r.error;
        var map = {},
          me = currentUser();
        r.data.forEach(function (p) {
          var email = me && me.uid === p.user_id ? me.email : "uid:" + p.user_id;
          (map[p.cafe_id] = map[p.cafe_id] || []).push({
            email: email,
            name: p.name,
            rating: p.rating,
            dish: p.dish,
            note: p.note || "",
            date: String(p.created_at || "").slice(0, 10)
          });
        });
        store.set("posts", map);
      });
  }
  // Live updates: when anyone adds or changes a dish review, every open page refreshes it.
  var liveTimer = null,
    cafeTimer = null,
    channel = null;
  function listen() {
    if (channel || !sb.channel) return;
    channel = sb
      .channel("crema-dish-posts")
      .on("postgres_changes", { event: "*", schema: "public", table: "dish_posts" }, function () {
        clearTimeout(liveTimer);
        liveTimer = setTimeout(function () {
          loadPosts()
            .then(function () {
              refreshCurrentPage();
            })
            .catch(function () {});
        }, 800);
      })
      // ...and when any visitor's browser adds or refreshes a city's cafes.
      .on("postgres_changes", { event: "*", schema: "public", table: "cafes" }, function () {
        clearTimeout(cafeTimer);
        cafeTimer = setTimeout(function () {
          if (typeof live !== "undefined") live.refresh();
        }, 2000);
      })
      .subscribe();
  }
  function fail(msg) {
    return function (e) {
      console.warn("Supabase:", e);
      toast(msg);
    };
  }
  return {
    on: function () {
      return on && !!sb;
    },
    client: function () {
      return sb;
    }, // used by social.js (alerts, leaderboard, lists)
    configured: function () {
      return on;
    },
    start: function (done) {
      if (!on) return done();
      load()
        .then(function () {
          sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
          console.info("Crema: using Supabase project", SUPABASE_URL);
          return sb.auth.getSession();
        })
        .then(function (r) {
          var s = r && r.data && r.data.session;
          if (!s) {
            store.set("session", null);
            return;
          }
          return loadProfile(s.user);
        })
        .then(loadPosts)
        .then(function () {
          ready = true;
          listen();
          done();
        })
        .catch(function (e) {
          console.warn("Supabase:", e);
          toast("Couldn't reach the Crema database. Check your internet and refresh the page.");
          done();
        });
    },
    signUp: function (name, email, pass, side) {
      return sb.auth
        .signUp({ email: email, password: pass, options: { data: { name: name, side: side || "coffee" } } })
        .then(function (r) {
          if (r.error) throw r.error;
          if (!r.data.session) return { confirm: true };
          return loadProfile(r.data.user)
            .then(loadPosts)
            .then(function () {
              return { ok: true };
            });
        });
    },
    // Picking the other side while signing in moves the account there
    signIn: function (email, pass, side) {
      return sb.auth.signInWithPassword({ email: email, password: pass }).then(function (r) {
        if (r.error) throw r.error;
        var user = r.data.user,
          moved = side && side !== sideOf(user) ? setSide(side) : Promise.resolve(user);
        return moved.then(loadProfile)
          .then(loadPosts)
          .then(function () {
            return { ok: true };
          });
      });
    },
    moveTo: function (side) {
      return setSide(side).then(function () {
        var all = users(),
          me = currentUser();
        if (me) all[me.email].side = side;
        store.set("users", all);
      });
    },
    signOut: function () {
      uid = null;
      return sb ? sb.auth.signOut().catch(function () {}) : Promise.resolve();
    },
    pushProfile: function () {
      if (!sb || !uid) return;
      clearTimeout(pushTimer);
      pushTimer = setTimeout(function () {
        var u = currentUser();
        if (!u || u.uid !== uid) return;
        sb.from("profiles")
          .update({
            name: u.name,
            favs: u.favs || [],
            wish: u.wish || [],
            memories: u.memories || {},
            updated_at: new Date().toISOString()
          })
          .eq("id", uid)
          .then(function (r) {
            if (r.error) fail("Couldn't save to the Crema database. Check your internet.")(r.error);
          });
      }, 400);
    },
    savePost: function (c, entry) {
      if (!sb || !uid) return Promise.resolve();
      return sb
        .from("dish_posts")
        .upsert(
          {
            user_id: uid,
            cafe_id: c.id,
            name: entry.name,
            rating: entry.rating,
            dish: entry.dish,
            note: entry.note
          },
          { onConflict: "user_id,cafe_id" }
        )
        .then(function (r) {
          if (r.error) throw r.error;
        })
        .catch(fail("Your review is saved here, but couldn't reach the database. Try again later."));
    }
  };
})();
function friendlyAuthError(e) {
  var m = ((e && (e.code || "")) + " " + ((e && e.message) || "")).toLowerCase();
  if (m.indexOf("invalid login") > -1 || m.indexOf("invalid_credentials") > -1)
    return { field: "authPassword", msg: "Wrong email or password. Please try again." };
  if (
    m.indexOf("already registered") > -1 ||
    m.indexOf("already exists") > -1 ||
    m.indexOf("user_already_exists") > -1
  )
    return { field: "authEmail", msg: 'An account with this email already exists. Tap "Sign in" below.' };
  if (m.indexOf("not confirmed") > -1)
    return { field: "authEmail", msg: "Please confirm your email first. Check your inbox for the link." };
  // Supabase's built-in mailer only sends to the project team, so other emails are refused.
  if (
    m.indexOf("not authorized") > -1 ||
    m.indexOf("sending confirmation") > -1 ||
    m.indexOf("error sending") > -1
  )
    return {
      field: "authEmail",
      msg: 'We couldn\'t send a confirmation email to this address. The site owner needs to turn off "Confirm email" in Supabase.'
    };
  if (m.indexOf("rate limit") > -1 || m.indexOf("rate_limit") > -1 || m.indexOf("too many") > -1)
    return {
      field: "authEmail",
      msg: "Too many sign-ups in a short time. Please wait a few minutes and try again."
    };
  if (m.indexOf("signups not allowed") > -1 || m.indexOf("signup_disabled") > -1)
    return {
      field: "authEmail",
      msg: "New accounts are switched off right now. The site owner can turn sign-ups on in Supabase."
    };
  if (m.indexOf("email") > -1 && (m.indexOf("invalid") > -1 || m.indexOf("validation") > -1))
    return {
      field: "authEmail",
      msg: "This email wasn't accepted. Please use a real address you can open, like you@gmail.com."
    };
  if (m.indexOf("password") > -1 || m.indexOf("weak_password") > -1)
    return {
      field: "authPassword",
      msg: "Please choose a stronger password (at least 6 characters with a number)."
    };
  if (m.indexOf("failed to fetch") > -1 || m.indexOf("network") > -1)
    return {
      field: "authEmail",
      msg: "Couldn't reach the Crema database. Check your internet and try again."
    };
  var raw = e && e.message && e.message !== "{}" ? e.message : "";
  return {
    field: "authEmail",
    msg: raw
      ? "Sign-up didn't work: " + raw
      : "Something went wrong on the database side. Please try again in a minute."
  };
}

function hashPass(email, pass) {
  // Simple one-way scramble so the password isn't stored as plain text.
  var s = email + "|crema|" + pass,
    h1 = 0xdeadbeef,
    h2 = 0x41c6ce57;
  for (var i = 0; i < s.length; i++) {
    var ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16);
}

function community(id) {
  var p = postsFor(id);
  if (!p.length) return { avg: null, count: 0, top: null };
  var sum = 0,
    dishes = {};
  p.forEach(function (x) {
    sum += x.rating;
    var k = x.dish.toLowerCase();
    dishes[k] = dishes[k] || { dish: x.dish, votes: 0, total: 0 };
    dishes[k].votes++;
    dishes[k].total += x.rating;
  });
  var list = Object.keys(dishes)
    .map(function (k) {
      var d = dishes[k];
      return { dish: d.dish, votes: d.votes, avg: d.total / d.votes };
    })
    .sort(function (a, b) {
      return b.votes - a.votes || b.avg - a.avg;
    });
  return { avg: sum / p.length, count: p.length, top: list[0].dish, dishes: list };
}
