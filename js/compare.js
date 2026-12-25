/* ==========================================================================
   Crema · compare.js
   Two pieces that help you choose between cafes:
   - compare: your "Want to try" cafes side by side, three at a time
   - nearbyHtml: the closest other cafes, shown on a cafe's page
   ========================================================================== */

const compare = (() => {
  const COLUMNS = 3;
  let shown = []; // cafe ids, one per column

  const choices = () => {
    const u = currentUser();
    const ids = u ? [...(u.wish || []), ...u.favs] : [];
    return [...new Set(ids)].map(cafeById).filter(Boolean);
  };

  const ROWS = [
    ["Rating", c => (ratingOf(c) ? `★ ${ratingLabel(c)}` : "Not rated yet")],
    ["Cost for one", c => PRICE_PP[c.price] || "Not known"],
    ["Right now", c => hoursLine(c) || "Hours not listed"],
    ["Order", c => (c.dishes || []).slice(0, 2).join(", ") || "Ask them"],
    ["Good for", c => c.kinds.slice(0, 3).map(k => KINDS[k]).join(", ")],
    ["Where", c => `${c.area}, ${c.city}`]
  ];

  // Say which one wins, in words, and only where there is a real winner
  function winners(cafes) {
    const only = (label, value, word) => {
      const values = cafes.map(value);
      const best = word === "Highest" ? Math.max(...values) : Math.min(...values);
      const i = values.indexOf(best);
      return best > 0 && best < 9 && values.lastIndexOf(best) === i ? { [label + i]: word } : {};
    };
    return { ...only("Rating", ratingOf, "Highest"), ...only("Cost for one", c => c.price || 9, "Lowest") };
  }

  function pickerHtml(id, column) {
    const options = choices()
      .map(c => `<option value="${c.id}"${c.id === id ? " selected" : ""}>${esc(c.name)}</option>`)
      .join("");
    return `<select data-column="${column}" aria-label="Cafe ${column + 1}">${options}</select>`;
  }

  // The pickers are drawn once, when the dialog opens. Changing one only redraws the rows.
  function draw() {
    $("#compareBody").innerHTML = `
      <table class="compare">
        <thead><tr><td></td>${shown.map((id, i) => `<th scope="col">${pickerHtml(id, i)}</th>`).join("")}</tr></thead>
        <tbody></tbody>
      </table>`;
    $$("#compareBody select").forEach(select => fancySelect(select));
    drawRows();
  }

  function drawRows() {
    const cafes = shown.map(cafeById);
    const best = winners(cafes);
    const cell = (label, value, i) => esc(value) + (best[label + i] ? ` <mark>${best[label + i]}</mark>` : "");
    $("#compareBody tbody").innerHTML = `
      ${ROWS.map(([label, value]) => `<tr><th scope="row">${label}</th>${cafes.map((c, i) => `<td>${cell(label, value(c), i)}</td>`).join("")}</tr>`).join("")}
      <tr><td></td>${cafes.map(c => `<td><button type="button" class="btn btn-primary btn-sm" data-view="${c.id}">View cafe</button></td>`).join("")}</tr>`;
  }

  // Picking a cafe that's already in another column swaps the two
  function pick(column, id) {
    const other = shown.indexOf(id);
    if (other > -1 && other !== column) {
      shown[other] = shown[column];
      $(`#compareBody [data-column="${other}"]`).value = shown[other];
    }
    shown[column] = id;
    drawRows();
  }

  function dialog() {
    let d = $("#compareModal");
    if (d) return d;
    d = document.createElement("dialog");
    d.id = "compareModal";
    d.className = "modal compare-modal";
    d.setAttribute("aria-labelledby", "compareTitle");
    d.innerHTML = `
      <div class="modal-card">
        <div class="modal-head">
          <h2 id="compareTitle">Which one, then?</h2>
          <button type="button" class="icon-btn" data-close aria-label="Close">${ICON.close}</button>
        </div>
        <div class="compare-scroll" id="compareBody" tabindex="0" role="region" aria-label="Cafes side by side"></div>
      </div>`;
    document.body.appendChild(d);
    d.addEventListener("click", e => {
      if (e.target === d || e.target.closest("[data-close]")) return d.close();
      const view = e.target.closest("[data-view]");
      if (view) {
        d.close();
        openCafe(view.dataset.view);
      }
    });
    d.addEventListener("change", e => {
      const column = e.target.dataset.column;
      if (column !== undefined) pick(Number(column), e.target.value);
    });
    return d;
  }

  function open() {
    shown = choices().slice(0, COLUMNS).map(c => c.id);
    const d = dialog();
    draw();
    d.showModal();
  }

  // The strip above the "Want to try" list, once there are two cafes to choose between
  function promptHtml() {
    if (choices().length < 2) return "";
    return `
      <div class="compare-prompt">
        <p><b>Can’t pick one?</b> Put them side by side: price, hours, what to order.</p>
        <button type="button" class="btn btn-primary btn-sm" id="compareOpen">Compare</button>
      </div>`;
  }

  return { open, promptHtml };
})();

/* ---------- Close by ---------- */
function nearbyHtml(cafe) {
  const WALKABLE_KM = 6;
  const near = cafesIn(cafe.city)
    .filter(c => c.id !== cafe.id)
    .map(c => ({ c, km: km(cafe, c) }))
    .filter(x => x.km <= WALKABLE_KM)
    .sort((a, b) => a.km - b.km)
    .slice(0, 3);
  if (!near.length) return "";
  // Pins can be a street or two off, so distances are rounded, never exact
  const about = d => (d < 1 ? `about ${Math.max(100, Math.round(d * 10) * 100)} m` : `about ${d.toFixed(1)} km`);
  return `
    <section>
      <h3>If it’s full, try next door</h3>
      <div class="nearby">
        ${near
          .map(
            x => `
          <button type="button" class="tile" data-near="${x.c.id}">
            <b>${esc(x.c.name)}</b><span>${esc(x.c.area)}, ${about(x.km)} away</span><em>★ ${ratingLabel(x.c)}</em>
          </button>`
          )
          .join("")}
      </div>
    </section>`;
}
