/* ==========================================================================
   Crema · social.js  ·  Saved lists
   Make lists of cafes ("Date spots", "Work cafes") and share them with a link.
   Lists live in Supabase (supabase/social.sql); a shared link (#/list/<id>)
   opens for anyone, signed in or not.
   ========================================================================== */
var social = (function () {
  var sb = null,
    lists = [],
    items = {};
  var ICONS = {
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19.2L4 20Z"/></svg>'
  };
  var LIST = '<svg viewBox="0 0 24 24"><path d="M5 6h10M5 12h10M5 18h6"/><path d="M18 15v6M15 18h6"/></svg>';

  function cafes(n) {
    return n + (n === 1 ? " cafe" : " cafes");
  }
  function cap(s) {
    s = String(s || "");
    return s.charAt(0).toUpperCase() + s.slice(1);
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
  function oops(e) {
    console.warn("Crema social:", e);
    toast("Couldn't reach the Crema database. Try again.");
  }
  function needSignIn(why, then) {
    if (me()) return false;
    openAuth(why, then);
    return true;
  }
  function dialog(id, title) {
    var d = document.getElementById(id);
    if (!d) {
      d = document.createElement("dialog");
      d.className = "modal wide soc-modal";
      d.id = id;
      d.innerHTML =
        '<div class="modal-card"><div class="modal-head"><h2></h2><button type="button" class="icon-btn" data-x aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="soc-body"></div></div>';
      document.body.appendChild(d);
      d.querySelector("[data-x]").onclick = function () {
        d.close();
      };
      d.addEventListener("click", function (e) {
        if (e.target === d) d.close();
      });
    }
    d.querySelector("h2").textContent = title;
    return d;
  }
  function cafeRow(c, extra) {
    return (
      '<button type="button" class="soc-row" data-cafe="' +
      esc(c.id) +
      '"><span class="soc-av" aria-hidden="true">' +
      esc(String(c.name).charAt(0).toUpperCase()) +
      '</span><span class="soc-name">' +
      esc(c.name) +
      "<small>" +
      esc([c.area, c.city].filter(Boolean).join(", ")) +
      '</small></span><span class="soc-pill">' +
      (c.live ? "G " : "★ ") +
      Number(ratingOf ? ratingOf(c) : c.rating).toFixed(1) +
      "</span>" +
      (extra || "") +
      "</button>"
    );
  }
  function openFrom(id) {
    var c = cafeById(id);
    if (!c) {
      toast("This cafe isn't on Crema any more");
      return;
    }
    $$("dialog.soc-modal[open]").forEach(function (d) {
      d.close();
    });
    if (currentPage() !== "explore" || state.city !== c.city) {
      goExplore(c.city, "all");
      setTimeout(function () {
        openCafe(id);
      }, 450);
    } else openCafe(id);
  }

  /* ---------- 3. Saved lists ---------- */
  function loadLists() {
    var u = me();
    if (!sb || !u) {
      lists = [];
      items = {};
      return Promise.resolve();
    }
    return q(
      sb
        .from("saved_lists")
        .select("id,name,created_at,saved_list_items(cafe_id)")
        .eq("user_id", u.uid)
        .order("created_at", { ascending: false })
    ).then(function (d) {
      lists = d;
      items = {};
      d.forEach(function (l) {
        items[l.id] = (l.saved_list_items || []).map(function (x) {
          return x.cafe_id;
        });
      });
    });
  }
  function shareUrl(id) {
    return location.origin + location.pathname + "#/list/" + id;
  }
  // "Date", "date" and " date " are the same list.
  function sameName(a, b) {
    return (
      String(a).trim().replace(/\s+/g, " ").toLowerCase() ===
      String(b).trim().replace(/\s+/g, " ").toLowerCase()
    );
  }
  function findList(name) {
    return (
      lists.filter(function (l) {
        return sameName(l.name, name);
      })[0] || null
    );
  }
  function newList(name) {
    var u = me();
    name = String(name || "")
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 60);
    if (!name) return Promise.reject(new Error("empty"));
    var have = findList(name);
    if (have) {
      have.existed = true;
      return Promise.resolve(have);
    }
    return q(
      sb
        .from("saved_lists")
        .insert({
          name: name,
          owner_name: String(u.name || "")
            .split(" ")[0]
            .slice(0, 40)
        })
        .select("id,name,created_at")
        .single()
    )
      .then(function (l) {
        lists.unshift(l);
        items[l.id] = [];
        return l;
      })
      .catch(function (e) {
        // Made already (say, in another tab): the database keeps one list per name, so use that one.
        if (e && (e.code === "23505" || /duplicate|unique/i.test(e.message || "")))
          return loadLists().then(function () {
            var l = findList(name);
            if (l) {
              l.existed = true;
              return l;
            }
            throw e;
          });
        throw e;
      });
  }
  function toggleItem(listId, cafeId, on) {
    var job = on
      ? sb.from("saved_list_items").insert({ list_id: listId, cafe_id: cafeId })
      : sb.from("saved_list_items").delete().eq("list_id", listId).eq("cafe_id", cafeId);
    return q(job).then(function () {
      var a = (items[listId] = items[listId] || []),
        i = a.indexOf(cafeId);
      if (on && i < 0) a.unshift(cafeId);
      if (!on && i > -1) a.splice(i, 1);
    });
  }
  function openPicker(cafeId) {
    if (
      needSignIn("Sign in to save cafes to your lists.", function () {
        start().then(function () {
          openPicker(cafeId);
        });
      })
    )
      return;
    var c = cafeById(cafeId),
      d = dialog("pickModal", "Save " + (c ? c.name : "cafe") + " to a list");
    var body = d.querySelector(".soc-body");
    function paint() {
      body.innerHTML =
        (lists.length
          ? '<div class="soc-picks">' +
            lists
              .map(function (l) {
                var on = (items[l.id] || []).indexOf(cafeId) > -1;
                return (
                  '<label class="soc-pick"><input type="checkbox" data-list="' +
                  l.id +
                  '"' +
                  (on ? " checked" : "") +
                  "><span>" +
                  esc(l.name) +
                  "</span><small>" +
                  cafes((items[l.id] || []).length) +
                  "</small></label>"
                );
              })
              .join("") +
            "</div>"
          : '<p class="soc-muted">You have no lists yet. Make your first one.</p>') +
        '<form class="soc-new"><input maxlength="60" placeholder="Date spots" aria-label="New list name"><button class="btn btn-primary btn-sm">Create list</button></form><p class="soc-err" role="alert" hidden>Enter a list name first</p>';
      body.querySelector(".soc-new").onsubmit = function (e) {
        e.preventDefault();
        var inp = body.querySelector(".soc-new input");
        if (!inp.value.trim()) {
          body.querySelector(".soc-err").hidden = false;
          inp.focus();
          return;
        }
        var btn = body.querySelector(".soc-new button");
        if (btn.disabled) return;
        btn.disabled = true;
        newList(inp.value)
          .then(function (l) {
            var had = l.existed;
            delete l.existed;
            if ((items[l.id] || []).indexOf(cafeId) > -1) {
              toast("Already in your list " + l.name);
              paint();
              return;
            }
            return toggleItem(l.id, cafeId, true).then(function () {
              toast(
                had ? "You already have a list called " + l.name + ". Saved it there." : "Saved to " + l.name
              );
              paint();
              paintListBtn();
            });
          })
          .catch(function (e) {
            btn.disabled = false;
            oops(e);
          });
      };
      body.querySelector(".soc-new input").oninput = function () {
        body.querySelector(".soc-err").hidden = true;
      };
      $$("[data-list]", body).forEach(function (x) {
        x.onchange = function () {
          var l = lists.filter(function (y) {
            return y.id === x.dataset.list;
          })[0];
          toggleItem(x.dataset.list, cafeId, x.checked)
            .then(function () {
              toast((x.checked ? "Saved to " : "Removed from ") + l.name);
              paint();
              paintListBtn();
            })
            .catch(function (e) {
              x.checked = !x.checked;
              oops(e);
            });
        };
      });
    }
    paint();
    if (!d.open) d.showModal();
    loadLists().then(paint).catch(oops);
  }
  function inAnyList(id) {
    return Object.keys(items).some(function (k) {
      return items[k].indexOf(id) > -1;
    });
  }
  function paintListBtn() {
    var b = $("#dList");
    if (b) b.classList.toggle("on", inAnyList(state.activeId));
  }
  function setupDrawerButton() {
    var box = $("#drawerContent");
    if (!box) return;
    new MutationObserver(function () {
      var acts = box.querySelector(".d-actions");
      if (!acts || acts.querySelector("#dList")) return;
      var b = document.createElement("button");
      b.className = "icon-btn";
      b.id = "dList";
      b.type = "button";
      b.title = "Save to a list";
      b.setAttribute("aria-label", "Save to a list");
      b.innerHTML = LIST;
      b.onclick = function () {
        openPicker(state.activeId);
      };
      acts.insertBefore(b, acts.querySelector("#dClose"));
      paintListBtn();
    }).observe(box, { childList: true });
  }
  function openMyLists() {
    if (
      needSignIn("Sign in to see your lists.", function () {
        start().then(openMyLists);
      })
    )
      return;
    var d = dialog("listsModal", "Your lists"),
      body = d.querySelector(".soc-body");
    function paint() {
      if (!lists.length) {
        body.innerHTML =
          '<div class="soc-empty"><span class="soc-empty-ic" aria-hidden="true">' +
          LIST +
          '</span><b>Start your first list</b><p class="soc-muted">Open any cafe and tap the list button to save it, like "Date spots" or "Work cafes".</p></div>';
        return;
      }
      var total = lists.reduce(function (n, l) {
        return n + (items[l.id] || []).length;
      }, 0);
      body.innerHTML =
        '<p class="soc-intro">' +
        lists.length +
        (lists.length === 1 ? " list" : " lists") +
        " · " +
        cafes(total) +
        " saved</p>" +
        lists
          .map(function (l, i) {
            var cs = (items[l.id] || []).map(cafeById).filter(Boolean);
            var cities = cs
              .map(function (c) {
                return c.city;
              })
              .filter(function (c, j, a) {
                return a.indexOf(c) === j;
              });
            return (
              '<section class="soc-list tone-' +
              (i % 4) +
              '"><header class="soc-list-head"><div><h3>' +
              esc(l.name) +
              "</h3><p>" +
              (cities.length
                ? esc(cities.slice(0, 3).join(", ")) + (cities.length > 3 ? " +" + (cities.length - 3) : "")
                : "No cafes yet") +
              '</p></div><span class="soc-count-pill">' +
              cafes(cs.length) +
              "</span></header>" +
              (cs.length
                ? '<div class="soc-rows">' +
                  cs
                    .slice(0, 5)
                    .map(function (c) {
                      return cafeRow(c);
                    })
                    .join("") +
                  "</div>" +
                  (cs.length > 5 ? '<p class="soc-more">and ' + (cs.length - 5) + " more</p>" : "")
                : '<p class="soc-more">Open any cafe and tap the list button to add it here.</p>') +
              '<div class="soc-acts"><button type="button" class="soc-btn" data-copy="' +
              l.id +
              '">' +
              ICONS.link +
              'Copy link</button><a class="soc-btn" target="_blank" rel="noopener" href="https://wa.me/?text=' +
              encodeURIComponent(l.name + " on Crema: " + shareUrl(l.id)) +
              '">' +
              ICONS.chat +
              'WhatsApp</a><button type="button" class="soc-link danger" data-del="' +
              l.id +
              '">Delete</button></div></section>'
            );
          })
          .join("");
    }
    body.onclick = function (e) {
      var t = e.target.closest("button");
      if (!t) return;
      if (t.dataset.cafe) openFrom(t.dataset.cafe);
      if (t.dataset.copy) {
        (navigator.clipboard
          ? navigator.clipboard.writeText(shareUrl(t.dataset.copy))
          : Promise.reject()
        ).then(
          function () {
            toast("Link copied");
          },
          function () {
            notes.link(shareUrl(t.dataset.copy));
          }
        );
      }
      if (t.dataset.del)
        notes.confirm("Delete this list?", "The cafes stay on Crema, but the list can't be brought back.", "Delete it").then(function (yes) {
          if (!yes) return;
          q(sb.from("saved_lists").delete().eq("id", t.dataset.del))
            .then(loadLists)
            .then(paint)
            .then(function () {
              toast("List deleted");
            })
            .catch(oops);
        });
    };
    body.innerHTML = '<p class="soc-muted">Loading…</p>';
    if (!d.open) d.showModal();
    loadLists().then(paint).catch(oops);
  }
  function openShared(id) {
    if (!/^[0-9a-f-]{36}$/i.test(id) || !sb) return;
    var d = dialog("sharedModal", "Shared list"),
      body = d.querySelector(".soc-body");
    body.innerHTML = '<p class="soc-muted">Loading…</p>';
    if (!d.open) d.showModal();
    q(
      sb
        .from("saved_lists")
        .select("name,owner_name,saved_list_items(cafe_id,added_at)")
        .eq("id", id)
        .maybeSingle()
    )
      .then(function (l) {
        if (!l) {
          body.innerHTML =
            '<div class="soc-empty"><b>This list isn\'t available</b><p class="soc-muted">Its owner may have deleted it.</p></div>';
          return;
        }
        d.querySelector("h2").textContent = l.name;
        var cs = (l.saved_list_items || [])
          .map(function (x) {
            return cafeById(x.cafe_id);
          })
          .filter(Boolean);
        var cities = cs
          .map(function (c) {
            return c.city;
          })
          .filter(function (c, i, a) {
            return a.indexOf(c) === i;
          });
        body.innerHTML =
          '<p class="soc-intro">' +
          (l.owner_name ? "A list by " + esc(l.owner_name) + " · " : "") +
          cafes(cs.length) +
          (cities.length ? " · " + esc(cities.join(", ")) : "") +
          "</p>" +
          '<section class="soc-list tone-0">' +
          (cs.length
            ? '<div class="soc-rows">' +
              cs
                .map(function (c) {
                  return cafeRow(c);
                })
                .join("") +
              "</div>"
            : '<p class="soc-more">No cafes in this list yet.</p>') +
          "</section>";
        body.onclick = function (e) {
          var t = e.target.closest("[data-cafe]");
          if (t) openFrom(t.dataset.cafe);
        };
      })
      .catch(function (e) {
        console.warn(e);
        body.innerHTML =
          '<p class="soc-muted">Couldn\'t load this list. Check your internet and try again.</p>';
      });
  }
  function checkHash() {
    var m = location.hash.match(/^#\/list\/([0-9a-f-]{36})/i);
    if (!m || loginFirst("the list opens", checkHash)) return;
    openShared(m[1]);
  }
  function setupProfileItem() {
    var m = $("#profileMenu");
    if (!m) return;
    new MutationObserver(function () {
      if (m.hidden || m.querySelector("#myListsBtn")) return;
      var j = m.querySelector('a[href="#/favourites"]');
      if (!j) return;
      var b = document.createElement("button");
      b.type = "button";
      b.id = "myListsBtn";
      b.innerHTML = LI("heart") + 'My lists <span class="count">' + lists.length + "</span>";
      b.onclick = function () {
        m.hidden = true;
        openMyLists();
      };
      j.insertAdjacentElement("afterend", b);
    }).observe(m, { childList: true, attributes: true, attributeFilter: ["hidden"] });
  }

  /* ---------- Start ---------- */
  function start() {
    sb = cloud.client && cloud.client();
    if (!sb) return Promise.resolve();
    return loadLists()
      .then(paintListBtn)
      .catch(function (e) {
        console.warn("Crema lists:", e);
      });
  }
  function boot() {
    setupDrawerButton();
    setupProfileItem();
    window.addEventListener("hashchange", checkHash);
    var tries = 0,
      t = setInterval(function () {
        if ((cloud.client && cloud.client()) || ++tries > 40) {
          clearInterval(t);
          start().then(checkHash);
        }
      }, 500);
    // Load the right lists after signing in or out.
    var last = (me() || {}).uid;
    setInterval(function () {
      var now = (me() || {}).uid;
      if (now !== last) {
        last = now;
        start();
      }
    }, 2000);
  }
  boot();
  return { openLists: openMyLists, saveTo: openPicker, inAnyList: inAnyList, refresh: start };
})();
