/* ==========================================================================
   Crema · dropdown.js
   Dropdowns drawn in Crema's own style. Browsers draw the open list of a
   normal <select> themselves (system font, blue highlight), so this keeps the
   <select> for its value and "change" event, hides it, and shows a styled
   button and list in its place.
   ========================================================================== */
function coarse() {
  return !!(window.matchMedia && matchMedia("(pointer: coarse)").matches);
}
function fancySelect(sel, opts) {
  if (!sel || sel._fancy) return;
  opts = opts || {};
  var wrap = document.createElement("div");
  wrap.className = "cdrop " + (opts.className || "");
  wrap.innerHTML =
    '<button type="button" class="cdrop-btn" aria-haspopup="listbox" aria-expanded="false"><span class="cdrop-label"></span>' +
    '<svg class="cdrop-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg></button>' +
    '<div class="cdrop-menu" hidden>' +
    (opts.search
      ? '<div class="cdrop-search"><input type="search" autocomplete="off" placeholder="' +
        esc(opts.search) +
        '" aria-label="' +
        esc(opts.search) +
        '"></div>'
      : "") +
    '<div class="cdrop-list" role="listbox"></div></div>';
  sel.parentNode.insertBefore(wrap, sel.nextSibling);
  sel.classList.add("cdrop-native");
  sel.tabIndex = -1;
  sel.setAttribute("aria-hidden", "true");

  var btn = wrap.querySelector(".cdrop-btn"),
    label = wrap.querySelector(".cdrop-label"),
    menu = wrap.querySelector(".cdrop-menu"),
    list = wrap.querySelector(".cdrop-list"),
    search = wrap.querySelector(".cdrop-search input"),
    active = -1;
  btn.setAttribute("aria-label", sel.getAttribute("aria-label") || "Choose");
  if (opts.buttonIcon)
    btn.insertAdjacentHTML(
      "afterbegin",
      '<span class="cdrop-ic cdrop-btn-ic">' + opts.buttonIcon + "</span>"
    );
  var uid = "cdrop" + Math.random().toString(36).slice(2, 8);
  list.id = uid;
  btn.setAttribute("aria-controls", uid);

  function options() {
    return Array.prototype.slice.call(sel.options);
  }
  function itemText(o) {
    return opts.itemLabel
      ? opts.itemLabel(o.value, o.textContent)
      : o.value === "" && opts.emptyItem
        ? opts.emptyItem
        : o.textContent;
  }
  function sync() {
    var o = sel.options[sel.selectedIndex];
    label.textContent = o ? o.textContent : "";
    wrap.classList.toggle("is-set", !!(o && o.value) && o.value !== opts.unsetValue);
    btn.disabled = sel.disabled;
    wrap.classList.toggle("is-disabled", sel.disabled);
    if (sel.disabled) close();
  }
  function items() {
    return Array.prototype.slice.call(list.querySelectorAll(".cdrop-item"));
  }
  function render() {
    var q = search ? search.value.trim().toLowerCase() : "";
    var html = options()
      .filter(function (o) {
        return (!opts.hideEmpty || o.value !== "") && (!q || o.textContent.toLowerCase().indexOf(q) > -1);
      })
      .map(function (o) {
        var on = o.value === sel.value;
        return (
          '<div class="cdrop-item' +
          (on ? " is-on" : "") +
          '" role="option" aria-selected="' +
          on +
          '" data-value="' +
          esc(o.value) +
          '">' +
          (opts.icon ? '<span class="cdrop-ic">' + (opts.icon(o.value) || "") + "</span>" : "") +
          "<span>" +
          esc(itemText(o)) +
          "</span>" +
          (on
            ? '<svg class="cdrop-tick" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>'
            : "") +
          "</div>"
        );
      })
      .join("");
    list.innerHTML = html || '<div class="cdrop-none">No matches</div>';
    var all = items(),
      cur = all.filter(function (el) {
        return el.classList.contains("is-on");
      })[0];
    highlight(cur ? all.indexOf(cur) : q && all.length ? 0 : -1);
  }
  function highlight(i) {
    var all = items();
    all.forEach(function (el, j) {
      el.classList.toggle("is-active", j === i);
    });
    active = i;
    if (all[i]) all[i].scrollIntoView({ block: "nearest" });
  }
  function open() {
    if (!menu.hidden) return;
    if (search) search.value = "";
    render();
    menu.hidden = false;
    wrap.classList.add("is-open");
    btn.setAttribute("aria-expanded", "true");
    // On phones, focusing the search box would pop up the keyboard over the list; tap it to search.
    if (search && !coarse()) search.focus();
    else menu.focus({ preventScroll: true });
    var cur = list.querySelector(".is-on");
    if (cur) cur.scrollIntoView({ block: "center" });
  }
  function close(focusBtn) {
    if (menu.hidden) return;
    menu.hidden = true;
    wrap.classList.remove("is-open");
    btn.setAttribute("aria-expanded", "false");
    if (focusBtn) btn.focus();
  }
  function choose(v) {
    close(true);
    if (v === sel.value) return;
    sel.value = v;
    sel.dispatchEvent(new Event("change", { bubbles: true }));
  }

  btn.addEventListener("click", function () {
    menu.hidden ? open() : close();
  });
  btn.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open();
    }
  });
  list.addEventListener("mousedown", function (e) {
    e.preventDefault();
  }); // keep focus in the search box
  list.addEventListener("click", function (e) {
    var it = e.target.closest(".cdrop-item");
    if (it) choose(it.dataset.value);
  });
  list.addEventListener("mousemove", function (e) {
    var it = e.target.closest(".cdrop-item");
    if (it) {
      var i = items().indexOf(it);
      if (i !== active) highlight(i);
    }
  });
  menu.addEventListener("keydown", function (e) {
    var all = items();
    if (e.key === "ArrowDown") {
      e.preventDefault();
      highlight(Math.min(all.length - 1, active + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      highlight(Math.max(0, active - 1));
    } else if (e.key === "Home" && !search) {
      e.preventDefault();
      highlight(0);
    } else if (e.key === "End" && !search) {
      e.preventDefault();
      highlight(all.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (all[active]) choose(all[active].dataset.value);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close(true);
    } else if (e.key === "Tab") close();
    else if (!search && e.key.length === 1) {
      // type a letter to jump
      var k = e.key.toLowerCase(),
        from = active + 1;
      for (var n = 0; n < all.length; n++) {
        var el = all[(from + n) % all.length];
        if (el.textContent.trim().toLowerCase().indexOf(k) === 0) {
          highlight(all.indexOf(el));
          break;
        }
      }
    }
  });
  if (search) search.addEventListener("input", render);
  else menu.tabIndex = -1;
  document.addEventListener("mousedown", function (e) {
    if (!wrap.contains(e.target)) close();
  });
  // Close when the window really changes size, but not when a phone's keyboard opens or
  // its address bar slides away (those only change the height).
  var lastW = window.innerWidth;
  window.addEventListener("resize", function () {
    if (Math.abs(window.innerWidth - lastW) > 40) close();
    lastW = window.innerWidth;
  });

  // Keep the button in step when code changes the <select>'s value or its options.
  var proto = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
  Object.defineProperty(sel, "value", {
    configurable: true,
    get: function () {
      return proto.get.call(this);
    },
    set: function (v) {
      proto.set.call(this, v);
      sync();
    }
  });
  new MutationObserver(function () {
    sync();
    if (!menu.hidden) render();
  }).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] });
  // Code that focuses the <select> (for example to point at a form error) focuses the button instead.
  sel.focus = function () {
    btn.focus();
  };
  sel.addEventListener("change", sync);
  sel._fancy = { sync: sync, open: open, close: close };
  sync();
}
