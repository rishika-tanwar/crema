/* ==========================================================================
   Crema · inbox.js  ·  The Crema inbox (#/inbox), for the owner only
   Every idea and piece of feedback people send, and every cafe they suggest
   with what Google said about it. The database decides who may read it
   (supabase/inbox.sql: crema_admins + crema_inbox); for anyone else this page
   shows nothing and the menu link never appears.
   ========================================================================== */
var inbox = (function(){
  var admin = false, data = null, tab = "feedback", show = "all";
  var REASON = {
    not_found: "Not found on Google under that name", low_rating: "Under 4★ on Google", few_reviews: "Fewer than 30 Google reviews",
    closed: "Closed on Google", not_cafe: "Not a cafe on Google", other_city: "Google places it outside that city"
  };
  function sb(){ return typeof cloud !== "undefined" && cloud.client ? cloud.client() : null; }
  function signedIn(){ var u = typeof currentUser === "function" && currentUser(); return !!(u && u.uid); }
  function when(t){
    var d = new Date(t); if (isNaN(d)) return "";
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) + ", " + d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  }

  // Ask the database once per sign-in whether this person owns Crema.
  var checkedFor = null;
  function check(){
    var c = sb(), u = typeof currentUser === "function" && currentUser();
    var who = u && u.uid ? u.uid : null;
    if (who === checkedFor) return Promise.resolve(admin);
    checkedFor = who; admin = false; data = null;
    if (!c || !who) return Promise.resolve(false);
    return c.rpc("crema_is_admin").then(function(r){ admin = !r.error && r.data === true; return admin; }, function(){ return false; });
  }

  function load(){
    var c = sb(); if (!c) return Promise.reject(new Error("offline"));
    return c.rpc("crema_inbox").then(function(r){ if (r.error) throw r.error; data = r.data || { feedback: [], suggestions: [] }; return data; });
  }

  function pill(s){
    return s.status === "listed" ? '<span class="hc-pill ok">Listed</span>'
         : s.status === "not_listed" ? '<span class="hc-pill no">Not listed</span>'
         : '<span class="hc-pill wait">Waiting for Google</span>';
  }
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
        return '<article class="ib-card"><p class="ib-msg">' + esc(f.message).replace(/\n/g, "<br>") + "</p>" +
          '<p class="ib-meta">' + esc(f.who || "Someone") + (f.email ? ' · <a href="mailto:' + esc(f.email) + '">' + esc(f.email) + "</a>" : "") + " · " + esc(when(f.created_at)) + "</p></article>";
      }).join("") : '<p class="ib-muted">No feedback yet. It shows up here the moment someone sends some.</p>';
      return;
    }
    var list = sg.filter(function(s){ return show === "all" || s.status === show; });
    box.innerHTML = '<div class="ib-filter">' + [["all", "All"], ["pending", "Waiting"], ["listed", "Listed"], ["not_listed", "Not listed"]].map(function(x){
        return '<button type="button" data-show="' + x[0] + '" class="' + (show === x[0] ? "active" : "") + '">' + x[1] + " (" + (counts[x[0]] || 0) + ")</button>";
      }).join("") + "</div>" +
      (list.length ? list.map(function(s){
        var why = s.status === "not_listed" ? (REASON[s.reason] || "Didn't qualify") : s.status === "listed" ? "Checked on Google and added to Crema" + (s.reviewed_at ? " · " + when(s.reviewed_at) : "") : "Gets checked on Google on the next visit with Google lookups available";
        var act = s.status === "listed" && s.cafe_id ? '<button type="button" class="btn btn-ghost btn-sm" data-open="' + esc(s.cafe_id) + '">Open cafe</button>'
                : s.status === "pending" ? '<button type="button" class="btn btn-primary btn-sm" data-check="' + esc(s.id) + '">Check on Google now</button>' : "";
        return '<article class="ib-card"><div class="ib-top"><div><b>' + esc(s.cafe_name) + "</b><small>" + esc([s.area, s.city].filter(Boolean).join(" · ")) + "</small></div>" + pill(s) + "</div>" +
          (s.note ? '<p class="ib-msg">“' + esc(s.note) + "”</p>" : "") +
          '<p class="ib-why">' + esc(why) + "</p>" +
          '<div class="ib-foot"><p class="ib-meta">' + esc(s.who || "Someone") + (s.email ? ' · <a href="mailto:' + esc(s.email) + '">' + esc(s.email) + "</a>" : "") + " · " + esc(when(s.created_at)) + "</p>" + act + "</div></article>";
      }).join("") : '<p class="ib-muted">Nothing here.</p>');
  }

  function checkNow(id, btn){
    var s = (data.suggestions || []).filter(function(x){ return x.id === id; })[0]; if (!s) return;
    btn.disabled = true; btn.textContent = "Checking…";
    live.checkCafe(s.cafe_name, s.area, s.city).then(function(res){
      if (res.wait) { toast("Google lookups are paused for now (daily limit). Try again later."); return; }
      return sb().rpc("crema_review_suggestion", { p_id: s.id, p_row: res.row || null, p_reason: res.reason || "" }).then(function(r){
        if (r.error) throw r.error;
        toast(r.data === "listed" ? "☕ " + s.cafe_name + " passed and is now on Crema" : "Checked: " + (REASON[res.reason] || "it doesn't qualify"));
        if (r.data === "listed") live.refresh();
        return load();
      });
    }).catch(function(e){ console.warn("Crema inbox:", e); toast("Couldn't check it. Try again."); })
      .then(function(){ paint(); });
  }

  function render(){
    var page = $("#page-inbox"); if (!page) return;
    if (!signedIn()) { $("#inboxBody").innerHTML = '<p class="ib-muted">Sign in to see the inbox.</p>'; $("#inboxTabs").innerHTML = ""; return; }
    $("#inboxBody").innerHTML = '<p class="ib-muted">Loading…</p>';
    check().then(function(ok){
      if (!ok) { $("#inboxTabs").innerHTML = ""; $("#inboxBody").innerHTML = '<p class="ib-muted">This page is only for the Crema team.</p>'; return; }
      return load().then(paint);
    }).catch(function(e){ console.warn("Crema inbox:", e); $("#inboxBody").innerHTML = '<p class="ib-muted">Couldn\'t load the inbox. Check your internet and try again.</p>'; });
  }

  function bind(){
    var page = $("#page-inbox"); if (!page) return;
    // Opened straight at #/inbox: the router ran before this file loaded, so draw it now,
    // and again once the sign-in has been restored.
    if (currentPage() === "inbox") { render(); setTimeout(function(){ if (currentPage() === "inbox") render(); }, 2500); }
    page.addEventListener("click", function(e){
      var t;
      if ((t = e.target.closest("[data-tab]"))) { tab = t.dataset.tab; paint(); }
      else if ((t = e.target.closest("[data-show]"))) { show = t.dataset.show; paint(); }
      else if ((t = e.target.closest("[data-check]"))) checkNow(t.dataset.check, t);
      else if ((t = e.target.closest("[data-open]")) && cafeById(t.dataset.open)) { var c = cafeById(t.dataset.open); goExplore(c.city, "all"); setTimeout(function(){ openCafe(c.id); }, 450); }
      else if (e.target.closest("#inboxRefresh")) { data = null; paint(); load().then(paint).catch(function(){ toast("Couldn't refresh"); }); }
    });
    // "Crema inbox" in the profile menu, for the owner only.
    var m = $("#profileMenu"); if (!m) return;
    new MutationObserver(function(){
      if (m.hidden || m.querySelector("#inboxLink")) return;
      check().then(function(ok){
        if (!ok || m.querySelector("#inboxLink")) return;
        var j = m.querySelector("#signOutBtn"); if (!j) return;
        var a = document.createElement("a"); a.id = "inboxLink"; a.href = "#/inbox"; a.textContent = "Crema inbox";
        j.insertAdjacentElement("beforebegin", a);
      });
    }).observe(m, { childList: true, attributes: true, attributeFilter: ["hidden"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind); else bind();
  return { render: render, isAdmin: function(){ return admin; } };
})();
