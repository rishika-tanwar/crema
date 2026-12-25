/* ==========================================================================
   Crema for Cafes · welcome.js
   The first page: what a cafe does, what it earns, and what owners ask.
   ========================================================================== */
function welcomePage() {
  const steps = [
    { art: "aesthetic", title: "Scan", text: "A guest shows one code on their phone. Point your camera at it." },
    { art: "coffee", title: "Confirm", text: "You see what they get: a Brew Pass coffee, or your offer. Tap once." },
    { art: "budget", title: "Get paid", text: "It’s in your log at once. Crema pays for the week’s coffees every Monday." }
  ];
  const ways = [
    [rupees(PAY_PER_CUP), "for every Brew Pass coffee", "The guest has already paid Crema, so Crema pays you."],
    ["100%", "of everything else they order", "The sandwich, the cake, the second cup: that money is all yours."],
    ["3 to 6 pm", "or whenever you’re quiet", "Put up an offer for those hours and give people a reason to come."]
  ];
  const asks = [
    [`My cappuccino costs more than ${rupees(PAY_PER_CUP)}. Why would I say yes?`, `Because it’s for a guest you may not have had. A cup costs roughly ₹50 to ₹60 in ingredients, so about ${rupees(PAY_PER_CUP - CUP_COST)} is left, plus anything else they buy. You also choose which drinks count.`],
    ["What does it cost me?", "The app and Brew Pass are free for cafes. An offer is free for the first month. After that the plan is a small monthly fee, somewhere between ₹299 and ₹499. You’d be asked first."],
    ["Do I need a machine?", "No. Any phone with a camera works. You can also type the six-digit number under their code."],
    ["Can I stop?", "Yes. Brew Pass and your offer each have an on and off switch."]
  ];
  return `<div class="welcome">
    <section class="w-hero">
      <div><h1>New faces at your counter. Every coffee paid for.</h1>
        <p class="lead">Crema sends coffee lovers to your cafe. You scan their code, pour the coffee, and see what you’ve earned.</p>
        <div class="row"><a class="btn btn-primary" href="#/counter">Open the demo cafe</a><a class="btn btn-ghost" href="#earn" data-jump="earn">How you earn</a></div></div>
      <div class="w-art" aria-hidden="true"><span class="w-table">${TABLES.coffee}</span>
        <div class="roll"><b class="roll-name">Your cafe</b><p>A morning with Crema</p><ul><li><span>9:10</span><b>Brew Pass coffee</b><em>+₹120</em></li><li><span>9:45</span><b>10% off the bill</b><em>Used</em></li><li><span>10:20</span><b>Brew Pass coffee</b><em>+₹120</em></li></ul><p class="roll-total"><span>Crema pays you</span><b>₹240</b></p></div></div>
    </section>
    <section class="block" aria-labelledby="howTitle"><h2 id="howTitle">Three steps, at the counter you already have</h2>
      <ol class="w-steps">${steps.map(s => `<li class="mood-${s.art}"><div><h3>${s.title}</h3><p>${s.text}</p></div>${TABLES[s.art]}</li>`).join("")}</ol></section>
    <section class="block" id="earn" aria-labelledby="earnTitle"><h2 id="earnTitle">How you earn</h2>
      <ul class="w-ways">${ways.map(w => `<li><b>${w[0]}</b><h3>${w[1]}</h3><p>${w[2]}</p></li>`).join("")}</ul>
      <div class="w-sum"><label for="perDay">If <output id="perDayOut" for="perDay">5</output> Brew Pass guests come each day</label><input type="range" id="perDay" min="1" max="20" value="5"><p id="sumOut" aria-live="polite"></p></div></section>
    <section class="block" aria-labelledby="askTitle"><h2 id="askTitle">What owners ask</h2>
      <div class="w-asks">${asks.map(a => `<details><summary>${a[0]}</summary><p>${a[1]}</p></details>`).join("")}</div>
      <p class="small">These prices are estimates. No cafe has joined yet.</p></section>
    <section class="w-end"><h2>See it from behind the counter.</h2><a class="btn btn-cream" href="#/counter">Open the demo cafe</a></section>
    <p class="w-foot">Here for the coffee, not the counter? <a href="${CUSTOMER_SITE}">Open Crema for coffee lovers</a></p></div>`;
}
function paintSum() {
  const box = $("#perDay"); if (!box) return;
  const n = Number(box.value), month = n * PAY_PER_CUP * 30;
  $("#perDayOut").textContent = n;
  $("#sumOut").innerHTML = `Crema pays you about <b>${rupees(month)}</b> a month. After ingredients, that’s about <b>${rupees(month - n * CUP_COST * 30)}</b>, before anything else they order.`;
}
