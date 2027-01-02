/* ==========================================================================
   Crema · suggest.js  ·  Help shape Crema (at the end of My journal, and on #/feedback)
   - A short welcome line each time you open your journal (once per visit),
     inviting ideas and feedback.
   - "Suggest a cafe": a cafe Crema hasn't listed. It's checked on Google
     straight away (open, in that city, 4★+ from 30+ people); if it qualifies it
     goes live for everyone, otherwise it says why. If Google's daily limit is
     used up, it waits and is checked on a later visit.
   - "Ideas and feedback": a note to the Crema team (table public.feedback).
   Tables and rules: supabase/suggestions.sql
   ========================================================================== */
var suggest = (function () {
  var mine = [],
    welcomed = false,
    reviewing = false;
  var REASONS = {
    not_found: "We couldn't find it on Google Maps. Check the name and city?",
    low_rating: "It's rated under 4★ on Google for now.",
    few_reviews: "It needs at least 30 Google reviews first. We'll love it when it gets there.",
    closed: "Google lists it as closed.",
    not_cafe: "Google doesn't list it as a cafe.",
    other_city: "Google places it outside that city. Try the city it's in."
  };
  function sb() {
    return typeof cloud !== "undefined" && cloud.client ? cloud.client() : null;
  }
  function me() {
    var u = currentUser();
    return u && u.uid ? u : null;
  }
  function q(p) {
    return p.then(function (r) {
      if (r.error) throw r.error;
      return r.data;
    });
  }

  /* ---------- The welcome line, like the quote on Home ---------- */
  // A small card at the bottom of the screen (no blur), once per visit.
  function welcome() {
    if (welcomed || !currentUser()) return;
    welcomed = true;
    var el = document.createElement("div");
    el.className = "hc-nudge";
    el.setAttribute("role", "status");
    el.innerHTML =
      '<span class="hc-nudge-ic" aria-hidden="true">' + LI("cup") + '</span><div class="hc-nudge-txt"><b>Help us brew a <em>better Crema</em></b><span>Share an idea, or a cafe we\'ve missed.</span></div>' +
      '<button type="button" class="hc-nudge-x" data-x aria-label="Close">×</button>' +
      '<div class="hc-nudge-btns"><button type="button" class="btn btn-ghost btn-sm" data-go>Scroll down ↓</button><button type="button" class="btn btn-primary btn-sm" data-fb>Share feedback</button></div>';
    document.body.appendChild(el);
    setTimeout(function () {
      el.classList.add("in");
    }, 700);
    var gone = false,
      t = setTimeout(close, 9000);
    function close() {
      if (gone) return;
      gone = true;
      clearTimeout(t);
      el.classList.remove("in");
      setTimeout(function () {
        el.remove();
      }, 400);
    }
    el.onclick = function (e) {
      if (e.target.closest("[data-go]")) {
        var s = $("#helpCrema");
        if (s) s.scrollIntoView({ behavior: "smooth", block: "start" });
        close();
      } else if (e.target.closest("[data-fb]")) {
        var f = $("#hcFeedback");
        if (f) {
          f.scrollIntoView({ behavior: "smooth", block: "center" });
          setTimeout(function () {
            $("#hcMsg").focus({ preventScroll: true });
          }, 600);
        }
        close();
      } else if (e.target.closest("[data-x]")) close();
    };
    window.addEventListener("hashchange", close, { once: true });
  }

  /* ---------- Your suggestions ---------- */
  function load() {
    var c = sb(),
      u = me();
    if (!c || !u) {
      mine = [];
      return Promise.resolve();
    }
    return q(
      c
        .from("cafe_suggestions")
        .select("id,cafe_name,city,area,status,reason,cafe_id,created_at")
        .eq("user_id", u.uid)
        .order("created_at", { ascending: false })
        .limit(30)
    ).then(function (d) {
      mine = d || [];
    });
  }
  function review(s) {
    return live.checkCafe(s.cafe_name, s.area, s.city).then(function (res) {
      if (res.wait) return null;
      return q(
        sb().rpc("crema_review_suggestion", {
          p_id: s.id,
          p_row: res.row || null,
          p_reason: res.reason || ""
        })
      ).then(function (status) {
        s.status = status;
        s.reason = res.reason || "";
        if (res.row) s.cafe_id = res.row.id;
        return status;
      });
    });
  }
  // Check any of yours still waiting (say, from a day Google's limit was used up).
  function reviewPending() {
    if (reviewing || !live.checkCafe) return Promise.resolve();
    var waiting = mine
      .filter(function (s) {
        return s.status === "pending";
      })
      .slice(0, 3);
    if (!waiting.length) return Promise.resolve();
    reviewing = true;
    return waiting
      .reduce(function (ch, s) {
        return ch.then(function () {
          return review(s);
        });
      }, Promise.resolve())
      .then(
        function () {
          reviewing = false;
          paintList();
          if (
            mine.some(function (s) {
              return s.status === "listed";
            })
          )
            live.refresh();
        },
        function (e) {
          reviewing = false;
          console.warn("Crema suggestions:", e);
        }
      );
  }
  // Anyone's suggestions still waiting: this browser checks a few on Google, so a
  // suggestion never depends on its sender coming back. Only the cafe's name, city and
  // area come down, nothing about who sent it.
  var othersDone = false;
  function reviewOthers() {
    var c = sb();
    if (othersDone || !c || !me() || !live.checkCafe || !(typeof googleKey === "function" && googleKey()))
      return;
    othersDone = true;
    q(c.rpc("crema_claim_suggestions", { p_limit: 5 }))
      .then(function (list) {
        list = list || [];
        var listed = 0;
        return list
          .reduce(function (ch, s) {
            return ch.then(function () {
              return review(s).then(function (st) {
                if (st === "listed") listed++;
              });
            });
          }, Promise.resolve())
          .then(function () {
            if (listed) live.refresh();
          });
      })
      .catch(function (e) {
        console.warn("Crema suggestions:", e);
      });
  }
  function pill(s) {
    if (s.status === "listed") return '<span class="hc-pill ok">Listed</span>';
    if (s.status === "not_listed") return '<span class="hc-pill no">Not listed</span>';
    return '<span class="hc-pill wait">Reviewing</span>';
  }
  function paintList() {
    var box = $("#hcMine");
    if (!box) return;
    if (!mine.length) {
      box.innerHTML = "";
      return;
    }
    box.innerHTML =
      '<p class="hc-mine-h">Your suggestions</p>' +
      mine
        .map(function (s) {
          var why =
            s.status === "not_listed"
              ? REASONS[s.reason] || REASONS.not_found
              : s.status === "pending"
                ? "We'll check it on Google soon."
                : "Live on Crema for everyone. Thank you!";
          var open = s.status === "listed" && s.cafe_id ? ' data-open="' + esc(s.cafe_id) + '"' : "";
          return (
            '<div class="hc-row"' +
            open +
            "><div><b>" +
            esc(s.cafe_name) +
            "</b><small>" +
            esc([s.area, s.city].filter(Boolean).join(", ")) +
            '</small><small class="hc-why">' +
            esc(why) +
            "</small></div>" +
            pill(s) +
            "</div>"
          );
        })
        .join("");
  }

  /* ---------- The section at the end of the journal ---------- */
  function cityOptions() {
    var all = live.cityNames ? live.cityNames() : [];
    if (!all.length)
      all = CITY_LIST.map(function (c) {
        return { city: c.city, state: c.state };
      });
    return (
      '<option value="">Choose a city</option>' +
      all
        .map(function (c) {
          return '<option value="' + esc(c.city) + '">' + esc(c.city) + "</option>";
        })
        .join("")
    );
  }
  function render() {
    var sec = $("#helpCrema");
    if (!sec) return;
    var sel = $("#hcCity");
    if (sel && sel.options.length < 2) {
      sel.innerHTML = cityOptions();
      var near = typeof lastCity === "function" ? lastCity() : "";
      if (
        near &&
        [].some.call(sel.options, function (o) {
          return o.value === near;
        })
      )
        sel.value = near;
      if (typeof fancySelect === "function")
        fancySelect(sel, { search: "Search cities", className: "cdrop--field", hideEmpty: true });
    }
    load()
      .then(function () {
        paintList();
        return reviewPending();
      })
      .catch(function (e) {
        console.warn("Crema suggestions:", e);
      });
  }
  // Opened from a link that names one of the two forms
  function point(id) {
    var f = $("#" + id), phone = innerWidth < 761;
    $$(".hc-card").forEach(function (c) { c.classList.toggle("here", c === f); });
    if (f && phone) setTimeout(function () { f.scrollIntoView({ block: "start" }); }, 60);
  }
  // Why a note can't go out right now, if it can't
  function stuck() {
    if (!cloud.configured()) return "This is a preview, so nothing is sent. On the live site this goes to the Crema team.";
    return sb() && me() ? "" : "Couldn't reach Crema. Check your internet and try again.";
  }
  // A note to the Crema inbox
  function send(message, page) {
    if (stuck()) return Promise.reject(new Error(stuck()));
    return q(sb().from("feedback").insert({ message: message, page: page })).catch(function (e) {
      console.warn("Crema feedback:", e);
      throw new Error("Couldn't send it. Try again.");
    });
  }
  function sent() {
    if (api.onSent) api.onSent();
  }
  function err(id, msg) {
    var e = $("#" + id);
    e.textContent = msg;
    e.hidden = !msg;
  }

  function bind() {
    var f = $("#hcSuggest"),
      fb = $("#hcFeedback");
    if (!f || !fb) return;
    f.onsubmit = function (e) {
      e.preventDefault();
      var name = $("#hcName").value.trim().replace(/\s+/g, " "),
        city = $("#hcCity").value,
        area = $("#hcArea").value.trim(),
        note = $("#hcNote").value.trim();
      if (name.length < 2) {
        err("hcErr", "Tell us the cafe's name");
        $("#hcName").focus();
        return;
      }
      if (!city) {
        err("hcErr", "Pick the city it's in");
        return;
      }
      err("hcErr", "");
      var listed = CAFES.filter(function (c) {
        return (
          c.city === city &&
          live &&
          c.name.toLowerCase().replace(/[^a-z0-9]/g, "") === name.toLowerCase().replace(/[^a-z0-9]/g, "")
        );
      })[0];
      if (listed) {
        toast("Good news: " + listed.name + " is already on Crema");
        return;
      }
      if (stuck()) return err("hcErr", stuck());
      var btn = f.querySelector("button[type=submit]");
      if (btn.disabled) return;
      btn.disabled = true;
      btn.textContent = "Checking…";
      q(
        sb()
          .from("cafe_suggestions")
          .insert({
            cafe_name: name.slice(0, 120),
            city: city,
            area: area.slice(0, 120),
            note: note.slice(0, 500)
          })
          .select("id,cafe_name,city,area,status,reason,cafe_id,created_at")
          .single()
      )
        .then(function (s) {
          mine.unshift(s);
          sent();
          paintList();
          f.reset();
          $("#hcCity").value = city;
          return review(s).then(function (status) {
            paintList();
            if (status === "listed") {
              toast(s.cafe_name + " is now on Crema. Thank you!");
              live.refresh();
            } else if (status === "not_listed") toast("Thanks! It doesn't qualify yet. See why below.");
            else toast("Thanks! We'll check it on Google soon.");
          });
        })
        .catch(function (e) {
          if (e && (e.code === "23505" || /duplicate|unique/i.test(e.message || "")))
            toast("You've already suggested this cafe");
          else {
            console.warn("Crema suggestions:", e);
            toast("Couldn't send it. Try again.");
          }
        })
        .then(function () {
          btn.disabled = false;
          btn.textContent = "Suggest this cafe";
        });
    };
    $("#hcMine").onclick = function (e) {
      var r = e.target.closest("[data-open]");
      if (r && typeof social !== "undefined" && cafeById(r.dataset.open)) {
        goExplore(cafeById(r.dataset.open).city, "all");
        setTimeout(function () {
          openCafe(r.dataset.open);
        }, 450);
      }
    };
    fb.onsubmit = function (e) {
      e.preventDefault();
      var t = $("#hcMsg").value.trim();
      if (t.length < 3) {
        err("hcFbErr", "Write a few words first");
        $("#hcMsg").focus();
        return;
      }
      err("hcFbErr", "");
      var btn = fb.querySelector("button[type=submit]");
      if (btn.disabled) return;
      btn.disabled = true;
      send(t.slice(0, 2000), currentPage() === "feedback" ? "feedback" : "journal")
        .then(function () {
          fb.reset();
          sent();
          toast("Thank you! Your note reached the Crema team.");
        })
        .catch(function (e) {
          err("hcFbErr", e.message);
        })
        .then(function () {
          btn.disabled = false;
        });
    };
    $("#hcMsg").oninput = function () {
      err("hcFbErr", "");
    };
    $("#hcName").oninput = function () {
      err("hcErr", "");
    };
  }
  // A little after the app opens (once the city list from the database is in), check others' waiting suggestions.
  setTimeout(function tryOthers() {
    if (live.cityNames && live.cityNames().length && sb() && me()) reviewOthers();
    else if (!othersDone) setTimeout(tryOthers, 15000);
  }, 12000);
  var api = { welcome: welcome, render: render, bind: bind, point: point, send: send, reviewOthers: reviewOthers };
  return api;
})();
