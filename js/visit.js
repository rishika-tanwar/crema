/* ==========================================================================
   Crema · visit.js
   "Plan a visit" on a cafe's page: pick a day and a time, see if it will be
   open, then send it to a friend on WhatsApp or drop it in your calendar.
   Nothing is saved or sent by Crema; your own apps do that part.
   ========================================================================== */

const visit = (() => {
  let cafe = null;

  const pad = n => String(n).padStart(2, "0");
  const dayValue = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const chosenTime = () => new Date(`${$("#visitDay").value}T${$("#visitTime").value}`);
  const mapsLink = c => c.mapsUrl || mapsSearchLink(`${c.name}, ${c.address}, ${c.city}`);

  // The next full hour, but never the middle of the night
  function sensibleStart() {
    const d = new Date();
    d.setHours(d.getHours() + 1, 0, 0, 0);
    if (d.getHours() >= 21 || d.getHours() < 9) {
      if (d.getHours() >= 21) d.setDate(d.getDate() + 1);
      d.setHours(11);
    }
    return d;
  }

  function dialog() {
    let d = $("#visitModal");
    if (d) return d;
    d = document.createElement("dialog");
    d.id = "visitModal";
    d.className = "modal wide";
    d.setAttribute("aria-labelledby", "visitTitle");
    d.innerHTML = `
      <form class="modal-card" id="visitForm" novalidate>
        <div class="modal-head">
          <h2 id="visitTitle"></h2>
          <button type="button" class="icon-btn" data-close aria-label="Close">${ICON.close}</button>
        </div>
        <div class="visit-when">
          <label class="field"><span>Day</span><input type="date" id="visitDay" required></label>
          <label class="field"><span>Time</span><input type="time" id="visitTime" step="900" required></label>
        </div>
        <p class="visit-status" id="visitStatus" role="status"></p>
        <label class="field"><span>Message</span><textarea id="visitText" rows="5" maxlength="600"></textarea></label>
        <div class="visit-acts">
          <button type="submit" class="btn btn-primary">Send on WhatsApp</button>
          <button type="button" class="btn btn-ghost" data-copy>Copy message</button>
          <button type="button" class="btn btn-ghost" data-calendar>Add to calendar</button>
        </div>
      </form>`;
    document.body.appendChild(d);

    d.addEventListener("click", e => {
      if (e.target === d || e.target.closest("[data-close]")) d.close();
      else if (e.target.closest("[data-copy]")) copy();
      else if (e.target.closest("[data-calendar]") && isValid()) addToCalendar();
    });
    $("#visitDay").addEventListener("input", refresh);
    $("#visitTime").addEventListener("input", refresh);
    $("#visitForm").addEventListener("submit", e => {
      e.preventDefault();
      if (isValid()) window.open("https://wa.me/?text=" + encodeURIComponent($("#visitText").value), "_blank", "noopener");
    });
    return d;
  }

  function isValid() {
    const at = chosenTime();
    const problem = isNaN(at) ? "Pick a day and a time first." : at < new Date() ? "That’s already gone by. Pick a later time." : "";
    if (problem) setStatus(problem, "bad");
    return !problem;
  }

  function setStatus(text, tone) {
    $("#visitStatus").textContent = text;
    $("#visitStatus").className = "visit-status " + (tone || "");
  }

  function message(at) {
    const day = at.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
    const time = clockText(at.getHours() * 60 + at.getMinutes());
    return `Coffee at ${cafe.name}?\n${day}, ${time}\n${cafe.area}, ${cafe.city}\n\nMap: ${mapsLink(cafe)}`;
  }

  // The day or time changed: say if it will be open, and rewrite the message
  function refresh() {
    const at = chosenTime();
    if (!isValid()) return;
    const open = openStatus(cafe, at);
    if (open === null) setStatus("We don’t have the hours for that day. Give them a call before you go.");
    else if (open) setStatus(`They should be open then. Usual hours: ${cafe.hours}.`, "ok");
    else setStatus(`They’re usually closed then. Usual hours: ${cafe.hours}.`, "bad");
    $("#visitText").value = message(at);
  }

  function copy() {
    const box = $("#visitText");
    const done = () => toast("Copied. Paste it wherever your friends are.");
    const byHand = () => {
      box.select();
      toast("Press Ctrl + C to copy the message.");
    };
    if (navigator.clipboard) navigator.clipboard.writeText(box.value).then(done, byHand);
    else byHand();
  }

  // A small .ics file: every calendar app can open one
  function addToCalendar() {
    const start = chosenTime();
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const stamp = d => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
    const text = s => String(s).replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Crema//Plan a visit//EN",
      "BEGIN:VEVENT",
      `UID:${cafe.id}-${start.getTime()}@crema`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${text("Coffee at " + cafe.name)}`,
      `LOCATION:${text(`${cafe.name}, ${cafe.address}, ${cafe.city}`)}`,
      `DESCRIPTION:${text(mapsLink(cafe))}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "coffee.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Open the file to add it to your calendar.");
  }

  function plan(id) {
    cafe = cafeById(id);
    if (!cafe) return;
    const d = dialog();
    const start = sensibleStart();
    $("#visitTitle").textContent = `Coffee at ${cafe.name}`;
    $("#visitDay").min = dayValue(new Date());
    $("#visitDay").value = dayValue(start);
    $("#visitTime").value = `${pad(start.getHours())}:${pad(start.getMinutes())}`;
    refresh();
    d.showModal();
  }

  return { plan };
})();
