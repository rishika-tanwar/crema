/* ==========================================================================
   Crema · qr.js
   Draws a QR code as an SVG, in the browser (js/vendor/qrcode.js does the maths).
   Nothing is sent anywhere. While Brew Pass and the offers are a demo, every
   code says so in plain words to whoever scans it.
   ========================================================================== */
function qrSvg(text, label) {
  const qr = qrcode(0, "M"); // 0: the smallest size that fits the text
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  // Four empty squares all round, which scanners need
  return `<svg class="qr" viewBox="-4 -4 ${n + 8} ${n + 8}" role="img" aria-label="${esc(label)}" shape-rendering="crispEdges"><path d="M-4-4h${n + 8}v${n + 8}h-${n + 8}z" fill="#fffdfa"/><path d="${d}" fill="#2b1d16"/></svg>`;
}
