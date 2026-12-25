/* ==========================================================================
   Crema · soon.js  ·  What's coming: Brew Pass and offers from cafes
   Nothing here can be bought or used yet, and no cafe is named, because none has
   joined. The working version of both is kept on the "phase-2" branch.
   The "Would you use it?" answer goes to the Crema inbox (public.feedback).
   ========================================================================== */
var soon = (function(){
  // The picture on the pass: a cafe table by the window, with your coffee on it
  var SCENE = (function(){
    var o = function(x, y, r, fill, more){ return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '" ' + (more || "") + "/>"; };
    var leaf = [0, 1, 2, 3].map(function(i){ var w = 34 - i * 7, y = 176 - i * 17; return '<path d="M' + (356 - w) + " " + (y - 14) + "Q356 " + (y + 16) + " " + (356 + w) + " " + (y - 14) + '" fill="none" stroke="#fbf3e7" stroke-width="8" stroke-linecap="round"/>'; }).join("");
    var bean = function(x, y, t){ return '<g transform="translate(' + x + " " + y + ") rotate(" + t + ')"><ellipse rx="9" ry="6" fill="#3a241b"/><path d="M-8 0Q-2-3 0 0t8 0" fill="none" stroke="#b3967a" stroke-width="1.4"/></g>'; };
    return '<svg class="cp-scene" viewBox="0 0 480 300" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">' +
      o(424, 158, 164, "#28382f") + o(424, 158, 152, "#b9877d") + o(424, 158, 145, "#d3a398") + '<g transform="translate(60 8)">' +
      o(362, 159, 88, "#2b1d16", 'opacity=".16"') + o(356, 150, 88, "#fbf3e7") + '<circle cx="356" cy="150" r="75" fill="none" stroke="#d9b46f" stroke-width="2"/>' +
      '<g transform="rotate(-60 356 150)"><rect x="410" y="139" width="34" height="22" rx="11" fill="#efe2d0" stroke="#cdb69b" stroke-width="2"/></g>' + o(356, 150, 63, "#efe2d0") + o(356, 150, 55, "#7d4f3a") + leaf +
      '<path d="M356 196V100" stroke="#fbf3e7" stroke-width="3.5" stroke-linecap="round"/></g>' +
      bean(318, 92, 30) + bean(306, 112, -40) + bean(330, 246, 70) + bean(350, 262, -10) + "</svg>";
  })();

  var NAME = '<span class="cp-name">Br<i>e</i>w Pass</span>';
  var IDEA = ["Buy one pass", "Show it at any cafe that joins", "Sip, then try the next one"];
  var ANSWERS = ["Yes, count me in", "Maybe, if my favourite cafes join", "Only if the price is right", "Not for me"];
  function toldKey(){ return "brewPassTold:" + (currentUser() ? currentUser().email : "guest"); }

  // The pass: a card you tap to turn over
  function card(){
    return '<button type="button" class="cp-flip" aria-pressed="false" aria-label="Brew Pass, coming soon. Turn it over."><span class="cp-turn">' +
      '<span class="cp-card cp-front">' + SCENE + '<span class="cp-maker">Cr<i>e</i>ma</span><span class="cp-card-mid">' + NAME + '<span class="cp-card-soon">Coming soon</span></span></span>' +
      '<span class="cp-card cp-back"><span class="cp-back-steps">' + NAME + IDEA.map(function(t, i){ return "<span><i>" + (i + 1) + "</i>" + t + "</span>"; }).join("") + "</span></span></span></button>" +
      '<p class="cp-hint">Tap the pass to turn it over</p>';
  }
  function ask(){
    if (currentUser() && store.get(toldKey(), false)) return '<p class="cp-thanks"><b>Thanks for telling us.</b> Your answer is with the Crema team.</p>';
    return '<form id="cpAsk" class="cp-ask"><fieldset><legend>Would you use it?</legend>' + ANSWERS.map(function(t, i){
        return '<label class="tile"><input type="radio" name="cpWould" value="' + esc(t) + '"' + (i ? "" : " required") + "><span>" + esc(t) + "</span></label>";
      }).join("") + '</fieldset><button type="submit" class="btn btn-primary">Tell us</button><p class="note">Your answer goes to the Crema team with your name and email. You aren’t signing up for anything.</p></form>';
  }
  function paintAsk(){ $("#cpSoonAsk").innerHTML = ask(); }
  function send(answer){
    var c = cloud.client && cloud.client(), u = currentUser(), btn = $("#cpAsk button");
    if (!c || !u || !u.uid) { toast("Couldn't reach Crema. Try again in a moment."); return; }
    if (btn) btn.disabled = true;
    c.from("feedback").insert({ message: "Brew Pass: " + answer + ". City: " + lastCity() + ".", page: "brew-pass" }).then(function(r){
      if (r.error) throw r.error;
      store.set(toldKey(), true); paintAsk(); toast("Thank you. That helps.");
    }).catch(function(err){ console.warn("Brew Pass:", err); if (btn) btn.disabled = false; toast("Couldn't send it. Try again."); });
  }

  var home = $("#brewPass");
  home.innerHTML = '<div><p class="eyebrow">Coming soon</p><h2 id="cpHomeTitle">' + NAME + '</h2><p class="cp-tag">One pass. Coffee at cafes across your city.</p>' +
    '<p>A reason to try the cafe you keep walking past. It starts once enough cafes join, so tell us if you’d want it.</p><div id="cpSoonAsk"></div></div><div>' + card() + "</div>";
  paintAsk();
  home.addEventListener("submit", function(e){
    e.preventDefault();
    var pick = e.target.querySelector("input:checked"); if (!pick) return;
    var answer = pick.value;
    if (!loginFirst("your answer goes", function(){ send(answer); })) send(answer);
  });
  home.addEventListener("click", function(e){
    var b = e.target.closest(".cp-flip"); if (!b) return;
    b.setAttribute("aria-pressed", b.classList.toggle("over"));
  });

  $("#offersSoon").innerHTML = '<span class="of-art" aria-hidden="true">' + TABLES.coffee + '</span><div><h2>A little something off</h2><p>Offers from cafes you’ll love, right here. Coming soon.</p></div>';

  return { render: paintAsk };
})();
