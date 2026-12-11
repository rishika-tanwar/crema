/* ==========================================================================
   Crema · inbox.js  ·  The Crema inbox (#/inbox), for the owner only
   A reading list of every idea and piece of feedback people send, plus the
   cafe suggestions with what the app decided (it checks and lists them by
   itself). The page isn't in the site at all: it's built here only after the
   database confirms the signed-in person is the owner (supabase/inbox.sql:
   crema_admins, crema_is_admin, crema_inbox). For everyone else #/inbox is
   just Home, there's no menu link, and the database refuses the data anyway.
   ========================================================================== */
var inbox = (function(){
  var admin = false, data = null, tab = "feedback", show = "all";
  var REASON = {
    not_found: "Not found on Google under that name", low_rating: "Under 4★ on Google", few_reviews: "Fewer than 30 Google reviews",
    closed: "Closed on Google", not_cafe: "Not a cafe on Google", other_city: "Google places it outside that city"
  };
  function sb(){ return typeof cloud !== "undefined" && cloud.client ? cloud.client() : null; }
  function uid(){ var u = typeof currentUser === "function" && currentUser(); return u && u.uid ? u.uid : null; }
  function when(t){
    var d = new Date(t); if (isNaN(d)) return "";
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) + ", " + d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  }

  // Ask the database whether this person owns Crema (once per sign-in).
  var checkedFor = null, asking = null;
  function check(){
    var c = sb(), who = uid();
    if (who === checkedFor && !asking) return Promise.resolve(admin);
    if (who === checkedFor && asking) return asking;
    checkedFor = who; admin = false; data = null; removePage();
    if (!c || !who) return Promise.resolve(false);
    asking = c.rpc("crema_is_admin").then(function(r){ admin = !r.error && r.data === true; asking = null; if (admin) buildPage(); return admin; },
                                         function(){ asking = null; return false; });
    return asking;
  }

  /* ---------- The page, built only for the owner ---------- */
  function buildPage(){
    if ($("#page-inbox")) return;
    var main = document.querySelector("main"); if (!main) return;
    var sec = document.createElement("section");
    sec.className = "page narrow"; sec.id = "page-inbox"; sec.hidden = true;
    sec.innerHTML = '<div class="journal-head"><div><p class="eyebrow">Only you can see this</p><h1>Crema <em>inbox</em></h1>' +
      '<p class="muted">Every idea and note people send from the app, newest first.</p></div>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="inboxRefresh">Refresh</button></div>' +
      '<div class="ib-tabs" id="inboxTabs"></div><div class="ib-body" id="inboxBody"></div>';
    main.appendChild(sec);
    sec.addEventListener("click", function(e){
      var t;
      if ((t = e.target.closest("[data-tab]"))) { tab = t.dataset.tab; paint(); }
      else if ((t = e.target.closest("[data-show]"))) { show = t.dataset.show; paint(); }
      else if (e.target.closest("#inboxRefresh")) { data = null; paint(); load().then(paint).catch(function(){ toast("Couldn't refresh"); }); }
    });
    // Opened straight at #/inbox: now that the page exists, show it.
    if ((location.hash.slice(1) || "/").split("?")[0] === "/inbox" && typeof route === "function") route();
  }
  function removePage(){ var p = $("#page-inbox"); if (p) p.remove(); var l = $("#inboxLink"); if (l) l.remove(); }

  function load(){
    var c = sb(); if (!c) return Promise.reject(new Error("offline"));
    return c.rpc("crema_inbox").then(function(r){ if (r.error) throw r.error; data = r.data || { feedback: [], suggestions: [] }; return data; });
  }

  function pill(s){
    return s.status === "listed" ? '<span class="hc-pill ok">Listed</span>'
         : s.status === "not_listed" ? '<span class="hc-pill no">Not listed</span>'
         : '<span class="hc-pill wait">Being checked</span>';
  }
  function who(x){ return esc(x.who || "Someone") + (x.email ? ' · <a href="mailto:' + esc(x.email) + '">' + esc(x.email) + "</a>" : ""); }
  function paint(){
    var box = $("#inboxBody"); if (!box) return;
    if (!data) { box.innerHTML = '<p class="ib-muted">Loading…</p>'; return; }
    var fb = data.feedback || [], sg = data.suggestions || [];
    var counts = { all: sg.length, pending: 0, listed: 0, not_listed: 0 };
    sg.forEach(function(s){ counts[s.status] = (counts[s.status] || 0) + 1; });
    $("#inboxTabs").innerHTML =
      '<button type="button" data-tab="feedback" class="' + (tab === "feedback" ? "active" : "") + '">Ideas &amp; feedback <span>' + fb.length + "</span></button>" +
      '<button type="button" data-tab="suggestions" class="' + (tab === "suggestions" ? "active" : "") + '">Cafe suggestions <span>' + sg.length + "</span></button>";
    if (tab === "feedback") {
      box.innerHTML = fb.length ? fb.map(function(f){
        return '<article class="ib-card"><p class="ib-msg">' + esc(f.message).replace(/\n/g, "<br>") + '</p><p class="ib-meta">' + who(f) + " · " + esc(when(f.created_at)) + "</p></article>";
      }).join("") : '<p class="ib-muted">No feedback yet. It shows up here the moment someone sends some.</p>';
      return;
    }
    var list = sg.filter(function(s){ return show === "all" || s.status === show; });
    box.innerHTML = '<p class="ib-note">The app handles these by itself: it checks each one on Google and lists the ones that pass. Nothing to do here.</p>' +
      '<div class="ib-filter">' + [["all", "All"], ["listed", "Listed"], ["not_listed", "Not listed"], ["pending", "Being checked"]].map(function(x){
        return '<button type="button" data-show="' + x[0] + '" class="' + (show === x[0] ? "active" : "") + '">' + x[1] + " (" + (counts[x[0]] || 0) + ")</button>";
      }).join("") + "</div>" +
      (list.length ? list.map(function(s){
        var why = s.status === "not_listed" ? (REASON[s.reason] || "Didn't qualify") + (["few_reviews", "low_rating", "closed"].indexOf(s.reason) > -1 ? " · checked again every week" : "")
                : s.status === "listed" ? "Passed every check and added to Crema" + (s.reviewed_at ? " · " + when(s.reviewed_at) : "")
                : "Checked on Google by the app, usually within a day";
        return '<article class="ib-card"><div class="ib-top"><div><b>' + esc(s.cafe_name) + "</b><small>" + esc([s.area, s.city].filter(Boolean).join(" · ")) + "</small></div>" + pill(s) + "</div>" +
          (s.note ? '<p class="ib-msg">“' + esc(s.note) + "”</p>" : "") +
          '<p class="ib-why">' + esc(why) + '</p><p class="ib-meta">' + who(s) + " · " + esc(when(s.created_at)) + "</p></article>";
      }).join("") : '<p class="ib-muted">Nothing here.</p>');
  }

  function render(){
    if (!isAdmin() || !$("#page-inbox")) { location.replace("#/"); return; }
    if (!data) paint();
    load().then(paint).catch(function(e){ console.warn("Crema inbox:", e); var b = $("#inboxBody"); if (b) b.innerHTML = '<p class="ib-muted">Couldn\'t load the inbox. Check your internet and try again.</p>'; });
  }

  function bind(){
    // Find out who's signed in (the sign-in is restored a moment after load) and, for the owner, build the page.
    var tries = 0, t = setInterval(function(){
      if (uid() && sb()) { clearInterval(t); check(); }
      else if (++tries > 60) clearInterval(t);
    }, 500);
    // Someone typing #/inbox who isn't the owner simply lands on Home (the router already shows Home).
    window.addEventListener("hashchange", function(){
      if ((location.hash.slice(1) || "/").split("?")[0] === "/inbox" && !isAdmin()) location.replace("#/");
    });
    // "Crema inbox" in the profile menu, for the owner only. Re-check on each open (sign-in may have changed).
    var m = $("#profileMenu"); if (!m) return;
    new MutationObserver(function(){
      if (m.hidden) return;
      check().then(function(ok){
        var l = m.querySelector("#inboxLink");
        if (!ok) { if (l) l.remove(); return; }
        if (l) return;
        var j = m.querySelector("#signOutBtn"); if (!j) return;
        var a = document.createElement("a"); a.id = "inboxLink"; a.href = "#/inbox"; a.textContent = "Crema inbox";
        j.insertAdjacentElement("beforebegin", a);
      });
    }).observe(m, { childList: true, attributes: true, attributeFilter: ["hidden"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind); else bind();
  // Signed out or switched account since the check: not the owner any more.
  function isAdmin(){ if (admin && uid() !== checkedFor) { admin = false; removePage(); check(); } return admin; }
  return { render: render, isAdmin: isAdmin };
})();
