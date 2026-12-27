/* ==========================================================================
   Crema · share.js
   Instagram-story share cards
   ========================================================================== */

/* ---------- Shareable cafe card ---------- */
function loadImg(src) {
  return new Promise(function (res) {
    if (!src) return res(null);
    var i = new Image();
    i.onload = function () {
      res(i);
    };
    i.onerror = function () {
      res(null);
    };
    i.src = src;
  });
}
function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
  var words = text.split(" "),
    line = "",
    lines = [];
  words.forEach(function (w) {
    var t = line ? line + " " + w : w;
    if (ctx.measureText(t).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = t;
  });
  if (line) lines.push(line);
  lines = lines.slice(0, maxLines);
  lines.forEach(function (l, i) {
    ctx.fillText(l, x, y + i * lh);
  });
  return y + lines.length * lh;
}
/* ---------- Share card: Instagram-story cards in four designs, all signed by Crema ---------- */
var SHARE_TPLS = [
  { id: "polaroid", name: "Polaroid" },
  { id: "espresso", name: "Espresso night" },
  { id: "receipt", name: "Cafe receipt" },
  { id: "stamp", name: "Postcard stamp" }
];
var shareData = null,
  shareTpl = store.get("shareTpl", "polaroid");
// Card type: an editorial serif, a handwritten marker and a typewriter mono, so cards feel made by hand.
var SERIF = '"Instrument Serif", "DM Serif Display", Georgia, serif',
  HAND = 'Caveat, "Segoe Print", cursive',
  MONO = '"DM Mono", "Courier New", monospace',
  SANS = 'Inter, "Segoe UI", Arial, sans-serif',
  PF = SERIF;
function shareFonts() {
  if (!document.getElementById("shareFontCss")) {
    var l = document.createElement("link");
    l.id = "shareFontCss";
    l.rel = "stylesheet";
    l.href =
      "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Caveat:wght@500;700&family=DM+Mono:wght@400;500&display=swap";
    document.head.appendChild(l);
  }
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  var want = [
    '400 80px "Instrument Serif"',
    'italic 400 80px "Instrument Serif"',
    "700 60px Caveat",
    "500 60px Caveat",
    '400 28px "DM Mono"',
    '500 28px "DM Mono"',
    "400 28px Inter"
  ];
  var wait = function () {
    return Promise.all(
      want.map(function (f) {
        return document.fonts.load(f);
      })
    );
  };
  // The stylesheet may still be on its way the first time; try again once it has loaded.
  return new Promise(function (res) {
    setTimeout(res, 2500);
    wait().then(function (r) {
      if (
        r.every(function (a) {
          return a.length;
        })
      )
        res();
      else
        setTimeout(function () {
          wait().then(res, res);
        }, 600);
    }, res);
  });
}

function makeShareCard(cafeId) {
  var c = cafeById(cafeId),
    u = currentUser();
  var mem = u ? memoryOf(u, cafeId) : {};
  var post = u
    ? postsFor(cafeId).filter(function (p) {
        return p.email === u.email;
      })[0]
    : null;
  var photoP = u
    ? photoDB
        .list(u.email)
        .then(function (all) {
          var mine = all.filter(function (p) {
            return p.owner === ownerKey(u, cafeId);
          });
          return mine.length ? mine[mine.length - 1].data : null;
        })
        .catch(function () {
          return null;
        })
    : Promise.resolve(null);
  var fontsP = shareFonts().catch(function () {});
  Promise.all([photoP, fontsP])
    .then(function (r) {
      return loadImg(r[0]);
    })
    .then(function (img) {
      var kind = c.kinds && c.kinds[0],
        mood = MOODS.filter(function (m) {
          return m.kind === kind;
        })[0];
      shareData = {
        c: c,
        img: img,
        mem: mem,
        stars: mem.rating || (post && post.rating) || 0,
        dish: (post && post.dish) || c.dishes[0] || "",
        loved: !!(post && post.dish),
        note: mem.note || "",
        mood: mood ? mood.title : KINDS[kind] || "Good vibes",
        who: u ? u.name.split(" ")[0] : "",
        date: mem.date ? new Date(mem.date + "T00:00") : new Date()
      };
      shareData.baseImg = img;
      renderShareTabs();
      drawShare();
      sharePhotoUi();
      $("#shareModal").showModal();
    });
}
function renderShareTabs() {
  $("#shareTpls").innerHTML = SHARE_TPLS.map(function (t) {
    return (
      '<button type="button" role="tab" data-tpl="' +
      t.id +
      '" aria-selected="' +
      (t.id === shareTpl) +
      '" class="' +
      (t.id === shareTpl ? "active" : "") +
      '"><i class="sw sw-' +
      t.id +
      '"></i>' +
      esc(t.name) +
      "</button>"
    );
  }).join("");
}
function drawShare() {
  if (!shareData) return;
  var W = 1080,
    H = 1920,
    cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  var x = cv.getContext("2d");
  (
    ({ polaroid: tplPolaroid, espresso: tplEspresso, receipt: tplReceipt, stamp: tplStamp })[shareTpl] ||
    tplPolaroid
  )(x, W, H, shareData);
  addGrain(x, W, H, shareTpl === "espresso" ? 0.09 : 0.07);
  var url = cv.toDataURL("image/png");
  $("#shareImg").src = url;
  var a = $("#shareDownload");
  a.href = url;
  a.download = "crema-" + shareData.c.id + "-" + shareTpl + ".png";
  shareData.url = url;
}
/* ---- Your own photo on the card (from the phone's gallery or camera). It stays on the device. ---- */
function sharePhotoUi() {
  var own = !!(shareData && shareData.own);
  $("#sharePhotoBtn span").textContent = own ? "Change photo" : "Add photo";
  $("#sharePhotoRemove").hidden = !own;
}
function sharePickPhoto(file) {
  if (!file || !shareData) return;
  if (!/^image\//.test(file.type)) {
    toast("Please pick a photo");
    return;
  }
  var r = new FileReader();
  r.onload = function () {
    loadImg(r.result).then(function (img) {
      if (!img) {
        toast("Couldn't open that photo. Try another one.");
        return;
      }
      // Shrink big phone photos so the card draws quickly.
      var max = 1600,
        s = Math.min(1, max / Math.max(img.width, img.height));
      var cv = document.createElement("canvas");
      cv.width = Math.round(img.width * s);
      cv.height = Math.round(img.height * s);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      return loadImg(cv.toDataURL("image/jpeg", 0.9)).then(function (small) {
        shareData.img = small || img;
        shareData.own = true;
        drawShare();
        sharePhotoUi();
        toast("Photo added to your card");
      });
    });
  };
  r.readAsDataURL(file);
}
function shareRemovePhoto() {
  if (!shareData) return;
  shareData.img = shareData.baseImg || null;
  shareData.own = false;
  drawShare();
  sharePhotoUi();
}
function shareNative() {
  if (!shareData || !shareData.url) return;
  fetch(shareData.url)
    .then(function (r) {
      return r.blob();
    })
    .then(function (b) {
      var f = new File([b], "crema-" + shareData.c.id + ".png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [f] }))
        return navigator.share({ files: [f], title: shareData.c.name + " · Crema" });
      $("#shareDownload").click();
      toast("Saved. Add it to your story from your photos.");
    })
    .catch(function () {});
}

/* ---- drawing helpers ---- */
function starText(n, rating) {
  return n ? "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n) : rating ? "★ " + rating.toFixed(1) : "A new find";
}
// Fine film grain, so the card reads like a print rather than a flat graphic.
var grainTile = null;
function addGrain(x, W, H, a) {
  if (!grainTile) {
    grainTile = document.createElement("canvas");
    grainTile.width = grainTile.height = 220;
    var g = grainTile.getContext("2d"),
      im = g.createImageData(220, 220);
    for (var i = 0; i < im.data.length; i += 4) {
      var v = (Math.random() * 255) | 0;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
      im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }
  x.save();
  x.globalAlpha = a;
  x.globalCompositeOperation = "overlay";
  x.fillStyle = x.createPattern(grainTile, "repeat");
  x.fillRect(0, 0, W, H);
  x.restore();
}
// "12 11 '26", like the date a film camera burns into the corner
function camDate(d) {
  var p = function (n) {
    return (n < 10 ? "0" : "") + n;
  };
  return p(d.getMonth() + 1) + " " + p(d.getDate()) + " '" + String(d.getFullYear()).slice(2);
}
function fmtDate(d) {
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
function spaced(x, text, cx, y, gap) {
  // letter-spaced text centred on cx
  var w = 0,
    i;
  for (i = 0; i < text.length; i++) w += x.measureText(text[i]).width + (i < text.length - 1 ? gap : 0);
  var px = cx - w / 2,
    al = x.textAlign;
  x.textAlign = "left";
  for (i = 0; i < text.length; i++) {
    x.fillText(text[i], px, y);
    px += x.measureText(text[i]).width + gap;
  }
  x.textAlign = al;
}
function drawLogo(x, cx, cy, r) {
  x.save();
  x.translate(cx, cy);
  x.scale(r / 24, r / 24);
  function circ(rad, fill) {
    x.beginPath();
    x.arc(0, 0, rad, 0, Math.PI * 2);
    x.fillStyle = fill;
    x.fill();
  }
  circ(23, "#efe5d6");
  circ(17, "#fcfaf6");
  circ(13.5, "#6f4e37");
  circ(12, "#b07d52");
  x.translate(-24, -24);
  x.fillStyle = "#f7f1e8";
  x.fill(
    new Path2D(
      "M24 31.5c-4.6-3-7.2-5.7-7.2-8.7a3.7 3.7 0 0 1 7.2-1.2 3.7 3.7 0 0 1 7.2 1.2c0 3-2.6 5.7-7.2 8.7Z"
    )
  );
  x.restore();
}
function drawBrandRow(x, cx, y, color, accent) {
  // logo + "Crema" wordmark, centred
  x.font = "400 62px " + SERIF;
  var w = x.measureText("Crema").width,
    total = 64 + 16 + w,
    left = cx - total / 2;
  drawLogo(x, left + 32, y - 17, 32);
  x.textAlign = "left";
  x.fillStyle = color;
  x.fillText("Cr", left + 80, y);
  var crw = x.measureText("Cr").width;
  x.font = "italic 400 62px " + SERIF;
  x.fillStyle = accent;
  x.fillText("e", left + 80 + crw, y);
  var ew = x.measureText("e").width;
  x.font = "400 62px " + SERIF;
  x.fillStyle = color;
  x.fillText("ma", left + 80 + crw + ew, y);
  x.textAlign = "center";
}
// A photo, or a drawn coffee illustration when there's no photo of your own
function drawPicture(x, img, l, t, w, h, c) {
  if (img) {
    var k = Math.max(w / img.width, h / img.height),
      iw = img.width * k,
      ih = img.height * k;
    x.drawImage(img, l + (w - iw) / 2, t + (h - ih) / 2, iw, ih);
    return;
  }
  var tint = ["#8f6e58", "#5b4332"];
  var g = x.createLinearGradient(l, t, l + w, t + h);
  g.addColorStop(0, tint[0]);
  g.addColorStop(1, tint[1]);
  x.fillStyle = g;
  x.fillRect(l, t, w, h);
  var rg = x.createRadialGradient(l + w * 0.75, t + h * 0.15, 10, l + w * 0.75, t + h * 0.15, w * 0.8);
  rg.addColorStop(0, "rgba(255,236,200,.45)");
  rg.addColorStop(1, "rgba(255,236,200,0)");
  x.fillStyle = rg;
  x.fillRect(l, t, w, h);
  // soft sunburst rings
  x.save();
  x.beginPath();
  x.rect(l, t, w, h);
  x.clip();
  var cx = l + w / 2,
    cy = t + h * 0.62,
    s = Math.min(w, h) / 600;
  x.strokeStyle = "rgba(255,255,255,.09)";
  x.lineWidth = 2;
  for (var i = 1; i < 9; i++) {
    x.beginPath();
    x.arc(cx, cy, 70 * i * s, 0, Math.PI * 2);
    x.stroke();
  }
  // saucer
  x.fillStyle = "rgba(255,248,238,.95)";
  x.beginPath();
  x.ellipse(cx, cy + 92 * s, 210 * s, 40 * s, 0, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = "rgba(0,0,0,.08)";
  x.beginPath();
  x.ellipse(cx, cy + 92 * s, 120 * s, 18 * s, 0, 0, Math.PI * 2);
  x.fill();
  // cup body + handle
  x.fillStyle = "#fffaf3";
  x.beginPath();
  x.moveTo(cx - 130 * s, cy - 40 * s);
  x.lineTo(cx + 130 * s, cy - 40 * s);
  x.bezierCurveTo(cx + 125 * s, cy + 60 * s, cx + 80 * s, cy + 95 * s, cx, cy + 95 * s);
  x.bezierCurveTo(cx - 80 * s, cy + 95 * s, cx - 125 * s, cy + 60 * s, cx - 130 * s, cy - 40 * s);
  x.fill();
  x.strokeStyle = "#fffaf3";
  x.lineWidth = 22 * s;
  x.beginPath();
  x.arc(cx + 140 * s, cy + 2 * s, 40 * s, -Math.PI / 2.2, Math.PI / 2.2);
  x.stroke();
  // coffee + latte heart
  x.fillStyle = "#6f4e37";
  x.beginPath();
  x.ellipse(cx, cy - 40 * s, 122 * s, 24 * s, 0, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = "#e9cfa9";
  x.beginPath();
  x.moveTo(cx, cy - 26 * s);
  x.bezierCurveTo(cx - 60 * s, cy - 44 * s, cx - 30 * s, cy - 70 * s, cx, cy - 52 * s);
  x.bezierCurveTo(cx + 30 * s, cy - 70 * s, cx + 60 * s, cy - 44 * s, cx, cy - 26 * s);
  x.fill();
  // steam
  x.strokeStyle = "rgba(255,255,255,.6)";
  x.lineWidth = 9 * s;
  x.lineCap = "round";
  [-50, 0, 50].forEach(function (dx, j) {
    var sx = cx + dx * s,
      sy = cy - 90 * s;
    x.beginPath();
    x.moveTo(sx, sy);
    x.bezierCurveTo(sx - 30 * s, sy - 50 * s, sx + 30 * s, sy - 80 * s, sx, sy - (130 + (j % 2) * 20) * s);
    x.stroke();
  });
  x.restore();
}

// A small rounded label, centred on cx
function drawPill(x, text, cx, cy, fg, bg, border) {
  x.font = "400 23px " + MONO;
  var w = x.measureText(text.toUpperCase()).width + text.length * 5 + 70;
  roundRect(x, cx - w / 2, cy - 25, w, 50, 25);
  x.fillStyle = bg;
  x.fill();
  x.strokeStyle = border;
  x.lineWidth = 1.5;
  x.stroke();
  x.fillStyle = fg;
  spaced(x, text.toUpperCase(), cx, cy + 8, 5);
}

/* ---- 1. Polaroid: cream paper, taped instant photo ---- */
function tplPolaroid(x, W, H, d) {
  var c = d.c;
  x.fillStyle = "#f3eadd";
  x.fillRect(0, 0, W, H);
  [
    [160, 260, 520, "rgba(214,160,110,.30)"],
    [960, 1500, 640, "rgba(190,120,90,.22)"],
    [900, 220, 380, "rgba(240,200,140,.35)"]
  ].forEach(function (b) {
    var g = x.createRadialGradient(b[0], b[1], 0, b[0], b[1], b[2]);
    g.addColorStop(0, b[3]);
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
  });
  x.fillStyle = "rgba(111,78,55,.10)";
  for (var gx = 40; gx < W; gx += 44)
    for (var gy = 40; gy < H; gy += 44) {
      x.beginPath();
      x.arc(gx, gy, 2, 0, 7);
      x.fill();
    }
  x.textAlign = "center";
  drawBrandRow(x, W / 2, 190, "#2b1d16", "#b07d52");
  x.fillStyle = "#9a7b62";
  x.font = "400 22px " + MONO;
  spaced(x, "CAFES WORTH THE SIP", W / 2, 248, 8);
  // polaroid
  x.save();
  x.translate(W / 2, 900);
  x.rotate(-0.045);
  x.shadowColor = "rgba(43,29,22,.28)";
  x.shadowBlur = 60;
  x.shadowOffsetY = 26;
  x.fillStyle = "#fffdf9";
  x.fillRect(-400, -520, 800, 1000);
  x.shadowColor = "transparent";
  x.save();
  x.beginPath();
  x.rect(-360, -480, 720, 720);
  x.clip();
  drawPicture(x, d.img, -360, -480, 720, 720, c);
  x.font = "500 34px " + MONO;
  x.textAlign = "right";
  x.shadowColor = "rgba(255,120,30,.8)";
  x.shadowBlur = 14;
  x.fillStyle = "#ffa04a";
  x.fillText(camDate(d.date), 325, 200);
  x.shadowColor = "transparent";
  x.textAlign = "center";
  x.restore();
  x.fillStyle = "#2a2320";
  x.font = "700 82px " + HAND;
  var nm = c.name;
  while (x.measureText(nm).width > 700 && nm.length > 6) nm = nm.slice(0, -2).trim() + "…";
  x.save();
  x.translate(0, 352);
  x.rotate(-0.015);
  x.fillText(nm.replace(/…+$/, "…"), 0, 0);
  x.restore();
  x.fillStyle = "#c99a3e";
  x.font = "400 40px " + SANS;
  x.fillText(starText(d.stars, c.rating), 0, 425);
  x.restore();
  drawPill(x, d.mood, W / 2, 1452, "#6f4e37", "rgba(255,253,249,.7)", "rgba(111,78,55,.25)");
  // tape
  [
    [-330, 375, -0.5],
    [330, 395, 0.45]
  ].forEach(function (t) {
    x.save();
    x.translate(W / 2 + t[0], t[1]);
    x.rotate(t[2]);
    x.fillStyle = "rgba(232,214,182,.78)";
    x.fillRect(-90, -26, 180, 52);
    x.fillStyle = "rgba(255,255,255,.25)";
    x.fillRect(-90, -26, 180, 10);
    x.restore();
  });
  // lines under
  x.fillStyle = "#5a3e2c";
  x.font = "italic 400 60px " + SERIF;
  var y = wrapText(x, (d.loved ? "Loved the " : "Must try: ") + d.dish, W / 2, 1556, 860, 64, 2);
  x.fillStyle = "#9a7b62";
  x.font = "400 23px " + MONO;
  spaced(x, (c.area + "  ·  " + c.city).toUpperCase(), W / 2, y + 30, 6);
  // badge
  x.font = "400 22px " + MONO;
  var label = "FOUND ON CREMA",
    bw = x.measureText(label).width + label.length * 4 + 110;
  x.strokeStyle = "rgba(43,29,22,.35)";
  x.lineWidth = 1.5;
  roundRect(x, W / 2 - bw / 2, 1736, bw, 64, 32);
  x.stroke();
  drawLogo(x, W / 2 - bw / 2 + 42, 1768, 18);
  x.fillStyle = "#2b1d16";
  x.textAlign = "left";
  var lx = W / 2 - bw / 2 + 74;
  for (var li = 0; li < label.length; li++) {
    x.fillText(label[li], lx, 1776);
    lx += x.measureText(label[li]).width + 4;
  }
  x.textAlign = "center";
}

/* ---- 2. Espresso night: dark, gold and an arched window ---- */
function tplEspresso(x, W, H, d) {
  var c = d.c,
    gold = "#e2b26a";
  x.fillStyle = "#18110d";
  x.fillRect(0, 0, W, H);
  var g = x.createRadialGradient(W / 2, 520, 0, W / 2, 520, 900);
  g.addColorStop(0, "rgba(176,110,60,.45)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  x.strokeStyle = "rgba(226,178,106,.55)";
  x.lineWidth = 3;
  roundRect(x, 50, 50, W - 100, H - 100, 44);
  x.stroke();
  x.strokeStyle = "rgba(226,178,106,.22)";
  x.lineWidth = 1.5;
  roundRect(x, 70, 70, W - 140, H - 140, 32);
  x.stroke();
  x.textAlign = "center";
  drawBrandRow(x, W / 2, 205, "#f6ead9", gold);
  // arch
  var aw = 740,
    ah = 900,
    al = (W - aw) / 2,
    at = 290;
  function arch() {
    x.beginPath();
    x.moveTo(al, at + aw / 2);
    x.arc(al + aw / 2, at + aw / 2, aw / 2, Math.PI, 0);
    x.lineTo(al + aw, at + ah);
    x.lineTo(al, at + ah);
    x.closePath();
  }
  x.save();
  arch();
  x.clip();
  drawPicture(x, d.img, al, at, aw, ah, c);
  var sh = x.createLinearGradient(0, at + ah - 260, 0, at + ah);
  sh.addColorStop(0, "rgba(24,17,13,0)");
  sh.addColorStop(1, "rgba(24,17,13,.55)");
  x.fillStyle = sh;
  x.fillRect(al, at, aw, ah);
  x.restore();
  x.strokeStyle = gold;
  x.lineWidth = 3;
  x.beginPath();
  x.moveTo(al - 18, at + aw / 2);
  x.arc(al + aw / 2, at + aw / 2, aw / 2 + 18, Math.PI, 0);
  x.lineTo(al + aw + 18, at + ah + 18);
  x.lineTo(al - 18, at + ah + 18);
  x.closePath();
  x.stroke();
  x.fillStyle = gold;
  x.font = "400 30px " + SANS;
  x.fillText("✦", W / 2, 1262);
  x.fillStyle = gold;
  x.font = "400 23px " + MONO;
  spaced(x, (c.area + "  ·  " + c.city).toUpperCase(), W / 2, 1316, 8);
  x.fillStyle = "#f6ead9";
  x.font = "400 116px " + SERIF;
  var y = wrapText(x, c.name, W / 2, 1424, 920, 106, 2);
  x.fillStyle = gold;
  x.font = "400 46px " + SANS;
  x.fillText(starText(d.stars, c.rating), W / 2, y + 20);
  x.fillStyle = "rgba(246,234,217,.85)";
  x.font = "italic 400 54px " + SERIF;
  wrapText(x, (d.loved ? "Loved the " : "Must try: ") + d.dish, W / 2, y + 100, 860, 60, 2);
  x.fillStyle = "rgba(226,178,106,.8)";
  x.font = "400 20px " + MONO;
  spaced(x, "A CREMA FIND  ·  CAFES WORTH THE SIP", W / 2, H - 120, 5);
}

/* ---- 3. Cafe receipt: a till slip of your visit ---- */
function tplReceipt(x, W, H, d) {
  var c = d.c;
  x.fillStyle = "#cdb193";
  x.fillRect(0, 0, W, H);
  var g = x.createRadialGradient(W * 0.3, H * 0.2, 0, W * 0.3, H * 0.2, 1100);
  g.addColorStop(0, "rgba(255,240,220,.45)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  // coffee rings
  [
    [150, 1720, 110],
    [930, 240, 90]
  ].forEach(function (r) {
    x.strokeStyle = "rgba(111,70,40,.16)";
    x.lineWidth = 10;
    x.beginPath();
    x.arc(r[0], r[1], r[2], 0.3, Math.PI * 1.85);
    x.stroke();
    x.lineWidth = 3;
    x.beginPath();
    x.arc(r[0] + 4, r[1] + 3, r[2] - 14, 0, Math.PI * 2);
    x.stroke();
  });
  x.save();
  x.translate(W / 2, H / 2);
  x.rotate(0.018);
  x.translate(-W / 2, -H / 2);
  var l = 150,
    t = 120,
    w = W - 300,
    h = 1680,
    z = 18;
  x.shadowColor = "rgba(60,35,20,.35)";
  x.shadowBlur = 40;
  x.shadowOffsetY = 16;
  x.fillStyle = "#fbf9f2";
  x.beginPath();
  x.moveTo(l, t);
  for (var i = 0; i < w / z; i++)
    (x.lineTo(l + i * z + z / 2, t + (i % 2 ? 0 : z)), x.lineTo(l + (i + 1) * z, t));
  x.lineTo(l + w, t + h);
  for (i = 0; i < w / z; i++)
    (x.lineTo(l + w - i * z - z / 2, t + h - (i % 2 ? 0 : z)), x.lineTo(l + w - (i + 1) * z, t + h));
  x.closePath();
  x.fill();
  x.shadowColor = "transparent";
  x.textAlign = "center";
  drawBrandRow(x, W / 2, t + 120, "#2b1d16", "#b07d52");
  x.fillStyle = "#6b5d52";
  x.font = "400 23px " + MONO;
  x.fillText("CAFES WORTH THE SIP", W / 2, t + 170);
  x.fillText(
    "TABLE FOR " + (d.who ? d.who.toUpperCase() : "ONE") + "  ·  " + fmtDate(d.date).toUpperCase(),
    W / 2,
    t + 206
  );
  function dash(y) {
    x.strokeStyle = "#bfb2a3";
    x.lineWidth = 2;
    x.setLineDash([10, 8]);
    x.beginPath();
    x.moveTo(l + 50, y);
    x.lineTo(l + w - 50, y);
    x.stroke();
    x.setLineDash([]);
  }
  dash(t + 240);
  x.save();
  roundRect(x, l + 60, t + 270, w - 120, 520, 18);
  x.clip();
  drawPicture(x, d.img, l + 60, t + 270, w - 120, 520, c);
  x.restore();
  var rows = [
    ["CAFE", c.name],
    ["AREA", c.area],
    ["CITY", c.city],
    ["ORDERED", d.dish],
    ["VIBE", d.mood],
    ["PRICE", (PRICE_PP[c.price] || "—").replace(/\s/g, " ")],
    ["RATING", starText(d.stars, c.rating)]
  ];
  var y = t + 860;
  x.font = "500 29px " + MONO;
  rows.forEach(function (r) {
    var v = r[1];
    x.font = "500 29px " + MONO;
    while (x.measureText(v).width > w - 330 && v.length > 4) v = v.slice(0, -2) + "…";
    x.fillStyle = "#9a8b7e";
    x.textAlign = "left";
    x.fillText(r[0], l + 60, y);
    x.fillStyle = "#2b1d16";
    x.textAlign = "right";
    x.fillText(v.replace("……", "…"), l + w - 60, y);
    y += 56;
  });
  x.textAlign = "center";
  dash(y - 18);
  x.font = "500 40px " + MONO;
  x.fillStyle = "#2b1d16";
  x.textAlign = "left";
  x.fillText("TOTAL", l + 60, y + 44);
  x.textAlign = "right";
  x.fillText("1 GOOD DAY", l + w - 60, y + 44);
  x.textAlign = "center";
  // circled by hand, in pen
  var tw = x.measureText("1 GOOD DAY").width,
    ecx = l + w - 60 - tw / 2,
    ecy = y + 30;
  x.strokeStyle = "rgba(176,58,46,.85)";
  x.lineWidth = 4;
  x.lineCap = "round";
  x.beginPath();
  x.ellipse(ecx, ecy, tw / 2 + 34, 44, -0.05, 0.15, Math.PI * 2.08);
  x.stroke();
  // barcode
  var bx = l + 120,
    bw = w - 240,
    by = y + 100;
  x.fillStyle = "#2b1d16";
  for (var b = 0, px = bx, seed = hashStr(c.id); px < bx + bw; b++) {
    var bar = 2 + ((seed >> (b % 24)) & 3) * 2;
    x.fillRect(px, by, bar, 110);
    px += bar + 3 + ((seed >> ((b + 5) % 24)) & 1) * 4;
  }
  x.fillStyle = "#6b5d52";
  x.font = "400 23px " + MONO;
  x.fillText("THANK YOU FOR SIPPING WITH CREMA", W / 2, by + 160);
  x.restore();
}

/* ---- 4. Postcard stamp: "Greetings from" the city ---- */
// The card's colour for each city, light to dark. Other cities get coffee brown.
var POSTCARD_TINT = {
  Jaipur: ["#b9765f", "#8a4c3c"],
  Mumbai: ["#7f8f79", "#52604e"],
  Bengaluru: ["#8c7c5c", "#5c5037"],
  Hyderabad: ["#b48383", "#83575a"],
  Kolkata: ["#93715a", "#5b4332"],
  Delhi: ["#a8705f", "#6e443a"],
  Pune: ["#a0825c", "#6a5134"],
  Goa: ["#5f8c8a", "#3c5e5d"],
  Chennai: ["#b38d5c", "#7a5933"],
  Chandigarh: ["#7e8798", "#525a6b"],
  Ahmedabad: ["#8c7aa2", "#5c4f72"],
  Noida: ["#7d8a8f", "#505d63"],
  Alwar: ["#b08a62", "#7a5a3c"],
  Nashik: ["#8a4a5c", "#5a2c3a"]
};
function tplStamp(x, W, H, d) {
  var c = d.c,
    tint = POSTCARD_TINT[c.city] || ["#93715a", "#5b4332"];
  var g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, tint[0]);
  g.addColorStop(1, tint[1]);
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  var rg = x.createRadialGradient(W * 0.85, 120, 0, W * 0.85, 120, 900);
  rg.addColorStop(0, "rgba(255,236,205,.42)");
  rg.addColorStop(1, "rgba(255,236,205,0)");
  x.fillStyle = rg;
  x.fillRect(0, 0, W, H);
  x.strokeStyle = "rgba(255,255,255,.07)";
  x.lineWidth = 2;
  for (var r = 120; r < 1400; r += 90) {
    x.beginPath();
    x.arc(W * 0.85, 120, r, 0, Math.PI * 2);
    x.stroke();
  }
  x.textAlign = "center";
  drawBrandRow(x, W / 2, 170, "#fff8ef", "#f6d7a8");
  // stamp with perforated edge
  var sw = 760,
    sh = 900,
    sl = (W - sw) / 2,
    st = 270,
    p = 16;
  // the stamp is drawn on its own sheet so the perforations punch clean holes
  var sc = document.createElement("canvas");
  sc.width = sw + 2 * p;
  sc.height = sh + 2 * p;
  var y2 = sc.getContext("2d"),
    o = p;
  y2.fillStyle = "#fffaf2";
  y2.fillRect(o, o, sw, sh);
  y2.globalCompositeOperation = "destination-out";
  for (var i = o + p; i < o + sw; i += p * 2.2) {
    y2.beginPath();
    y2.arc(i, o, p * 0.62, 0, 7);
    y2.fill();
    y2.beginPath();
    y2.arc(i, o + sh, p * 0.62, 0, 7);
    y2.fill();
  }
  for (i = o + p; i < o + sh; i += p * 2.2) {
    y2.beginPath();
    y2.arc(o, i, p * 0.62, 0, 7);
    y2.fill();
    y2.beginPath();
    y2.arc(o + sw, i, p * 0.62, 0, 7);
    y2.fill();
  }
  y2.globalCompositeOperation = "source-over";
  y2.save();
  y2.beginPath();
  y2.rect(o + 40, o + 40, sw - 80, sh - 180);
  y2.clip();
  drawPicture(y2, d.img, o + 40, o + 40, sw - 80, sh - 180, c);
  y2.restore();
  y2.textAlign = "center";
  y2.fillStyle = "#2a2320";
  y2.font = "700 64px " + HAND;
  wrapText(y2, c.name, o + sw / 2, o + sh - 78, sw - 110, 60, 1);
  x.save();
  x.translate(W / 2, st + sh / 2);
  x.rotate(0.03);
  x.shadowColor = "rgba(0,0,0,.3)";
  x.shadowBlur = 40;
  x.shadowOffsetY = 18;
  x.drawImage(sc, -sc.width / 2, -sc.height / 2);
  x.shadowColor = "transparent";
  x.restore();
  // postmark
  x.save();
  x.translate(sl + sw - 110, st + 30);
  x.rotate(-0.2);
  x.strokeStyle = "rgba(43,29,22,.75)";
  x.fillStyle = "rgba(43,29,22,.75)";
  x.lineWidth = 4;
  x.beginPath();
  x.arc(0, 0, 118, 0, 7);
  x.stroke();
  x.lineWidth = 2;
  x.beginPath();
  x.arc(0, 0, 100, 0, 7);
  x.stroke();
  x.font = "500 22px " + MONO;
  spaced(x, "CREMA", 0, -38, 8);
  x.font = "400 46px " + SERIF;
  x.fillText(c.city.toUpperCase().slice(0, 9), 0, 16);
  x.font = "400 18px " + MONO;
  spaced(x, fmtDate(d.date).toUpperCase(), 0, 54, 2);
  x.lineWidth = 4;
  for (var k = 0; k < 4; k++) {
    x.beginPath();
    x.moveTo(-300, 60 + k * 26);
    x.bezierCurveTo(-250, 36 + k * 26, -200, 84 + k * 26, -130, 60 + k * 26);
    x.stroke();
  }
  x.restore();
  // greeting
  drawPill(x, d.mood, W / 2, 1238, "#fff8ef", "rgba(255,255,255,.12)", "rgba(255,248,239,.45)");
  x.fillStyle = "rgba(255,248,239,.92)";
  x.font = "700 76px " + HAND;
  x.fillText("Greetings from", W / 2, 1344);
  x.fillStyle = "#fff8ef";
  x.font = "italic 400 178px " + SERIF;
  var cf = 178;
  while (x.measureText(c.city).width > 940 && cf > 90) {
    cf -= 8;
    x.font = "italic 400 " + cf + "px " + SERIF;
  }
  x.fillText(c.city, W / 2, 1486);
  x.fillStyle = "#f6d7a8";
  x.font = "400 44px " + SANS;
  x.fillText(starText(d.stars, c.rating), W / 2, 1565);
  x.fillStyle = "rgba(255,248,239,.92)";
  x.font = "italic 400 52px " + SERIF;
  wrapText(x, (d.loved ? "Loved the " : "Must try: ") + d.dish, W / 2, 1650, 880, 58, 2);
  x.fillStyle = "rgba(255,248,239,.8)";
  x.font = "400 20px " + MONO;
  spaced(x, "SENT WITH CREMA  ·  CAFES WORTH THE SIP", W / 2, H - 90, 5);
}

function roundRect(x, l, t, w, h, r) {
  x.beginPath();
  x.moveTo(l + r, t);
  x.arcTo(l + w, t, l + w, t + h, r);
  x.arcTo(l + w, t + h, l, t + h, r);
  x.arcTo(l, t + h, l, t, r);
  x.arcTo(l, t, l + w, t, r);
  x.closePath();
}
