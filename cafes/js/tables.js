/* ==========================================================================
   Crema · tables.js
   The drawings on the mood tiles: eight cafe tables, seen from above. Each one
   is set for its mood, like two cups and a candle for a date.
   Every drawing sits on a 240 × 240 sheet with the table filling it.
   ========================================================================== */

const TABLES = (() => {
  // Crockery and coffee, from milk to dark roast. Each table top has its own colour, below.
  const C = {
    milk: "#fbf3e7",
    cream: "#efe2d0",
    latte: "#cdb69b",
    biscuit: "#b3967a",
    cocoa: "#7d5f52",
    roast: "#5b3a2d",
    bean: "#2b1d16",
    leaf: "#566a4c",
    rose: "#9a6464"
  };

  /* ---------- Pieces ---------- */
  const disc = (x, y, r, fill, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
  const ring = (x, y, r, colour, width = 1.5) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${colour}" stroke-width="${width}"/>`;
  const shape = (d, fill, more = "") => `<path d="${d}" fill="${fill}" ${more}/>`;
  const line = (d, colour, width = 2) =>
    `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const slab = (x, y, w, h, r, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const shade = (x, y, r) => disc(x + 4, y + 6, r, C.bean, 'opacity=".2"');
  const place = (x, y, turn, inner) => `<g transform="translate(${x} ${y}) rotate(${turn})">${inner}</g>`;

  // A table, lit from the top left
  const table = (top, edge, inner) => disc(120, 120, 118, edge) + disc(120, 120, 112, top) + inner;

  const plate = (x, y, r, fill = C.milk) => shade(x, y, r) + disc(x, y, r, fill) + ring(x, y, r * 0.72, C.latte, 1.2);

  const ART = {
    heart: r => shape(`M0 ${r * 0.5}C${-r * 0.9} ${-r * 0.1} ${-r * 0.45} ${-r * 0.75} 0 ${-r * 0.25}C${r * 0.45} ${-r * 0.75} ${r * 0.9} ${-r * 0.1} 0 ${r * 0.5}Z`, C.milk),
    leaf: r =>
      [0.5, 0.15, -0.2]
        .map((y, i) => line(`M${-r * (0.5 - i * 0.1)} ${r * (y - 0.25)}Q0 ${r * (y + 0.25)} ${r * (0.5 - i * 0.1)} ${r * (y - 0.25)}`, C.milk, r * 0.14))
        .join("") + line(`M0 ${-r * 0.6}V${r * 0.6}`, C.cocoa, r * 0.06),
    black: r => line(`M${-r * 0.5} ${-r * 0.3}A${r * 0.6} ${r * 0.6} 0 0 1 ${r * 0.05} ${-r * 0.6}`, C.cocoa, 2)
  };

  // A cup on its saucer; `turn` points the handle
  function cup(x, y, r, { art = "leaf", turn = 0, saucer = C.milk, coffee = C.cocoa } = {}) {
    return (
      plate(x, y, r * 1.62, saucer) +
      place(
        x,
        y,
        turn,
        slab(r * 0.8, -r * 0.17, r * 0.68, r * 0.34, r * 0.17, C.cream) +
          disc(0, 0, r, C.cream) +
          disc(0, 0, r * 0.84, art === "black" ? C.bean : coffee) +
          ART[art](r * 0.84)
      )
    );
  }

  // Cutting chai in a small glass
  const chai = (x, y, r) =>
    shade(x, y, r) + disc(x, y, r, C.cream) + disc(x, y, r * 0.8, C.biscuit) + ring(x, y, r * 0.58, C.latte, 1.5);

  const bean = (x, y, turn) =>
    place(x, y, turn, `<ellipse rx="7" ry="4.6" fill="${C.roast}"/>` + line("M-6 0Q-2 -2 0 0T6 0", C.latte, 1.1));

  const fork = (x, y, turn) =>
    place(x, y, turn, line("M0 0V46", C.cream, 4) + line("M-6 -20V-7Q-6 0 0 0T6 -7V-20M0 -20V0", C.cream, 2.4));

  const spoon = (x, y, turn) =>
    place(x, y, turn, `<ellipse cy="-8" rx="6.5" ry="9" fill="${C.cream}"/>` + line("M0 0V36", C.cream, 3));

  /* ---------- The tables ---------- */
  const candle = (x, y) =>
    disc(x, y, 27, C.milk, 'opacity=".18"') + shade(x, y, 15) + disc(x, y, 15, C.latte) + disc(x, y, 11, C.milk) +
    shape(`M${x} ${y - 7}C${x + 6} ${y - 1} ${x + 3} ${y + 5} ${x} ${y + 5}S${x - 6} ${y - 1} ${x} ${y - 7}Z`, C.biscuit);

  const laptop =
    slab(-55, -34, 118, 80, 7, "rgb(43 29 22 / .2)") + slab(-60, -42, 120, 82, 7, C.latte) +
    slab(-58, -52, 116, 14, 4, C.bean) + slab(-50, -30, 100, 36, 3, C.roast) +
    [-24, -15, -6].map(y => line(`M-45 ${y}H45`, C.cocoa, 5)).join("") + slab(-17, 12, 34, 21, 3, C.cream);

  // Late sun, so everything on the rooftop table throws a long shadow
  const iced = (x, y, r) =>
    shape(`M${x - r * 0.7} ${y + r * 0.7}L${x + r * 0.7} ${y - r * 0.7}L${x + r * 0.7 + 52} ${y - r * 0.7 + 58}L${x - r * 0.7 + 52} ${y + r * 0.7 + 58}Z`, C.bean, 'opacity=".16"') +
    disc(x, y, r, C.milk) + disc(x, y, r * 0.86, C.roast) +
    place(x, y, 18, slab(-r * 0.6, -r * 0.45, r * 0.55, r * 0.55, 3, "rgb(251 243 231 / .5)") + slab(r * 0.05, -r * 0.1, r * 0.5, r * 0.5, 3, "rgb(251 243 231 / .38)")) +
    line(`M${x + r * 0.1} ${y + r * 0.1}L${x - r * 1.05} ${y - r * 1.25}`, C.cream, 4.5);

  const sunglasses =
    shape("M-38 5q0 24 19 24t18-24ZM3 5q0 24 19 24t18-24Z", C.bean, 'opacity=".18"') +
    shape("M-40 0q0 24 19 24t18-24ZM1 0q0 24 19 24t18-24Z", C.bean) + line("M-3 3Q-1 0 1 3M-40 0L-34 -20M38 0L32 -20", C.bean, 3.5);

  const cake =
    shape("M-34 24L38 -4L-26 -30Z", C.bean, 'opacity=".16" transform="translate(4 7)"') +
    shape("M-34 20L38 -8L40 2L-32 32Z", C.roast) + shape("M-33 25L39 -4L39.5 -1L-32.5 28Z", C.cream) +
    shape("M-34 20L38 -8L-26 -34Q-40 -8 -34 20Z", C.cream) + line("M-28 -30Q-41 -6 -35 18", C.milk, 5) + disc(-12, -8, 7.5, C.rose) + disc(-14, -10, 2, C.milk, 'opacity=".6"');

  // Enamel, so it stands out on the dark table
  const teapot =
    shape("M-52 -8L-34 -14V14L-52 6Z", C.latte) + line("M30 -16Q60 -16 58 2T30 16", C.latte, 7) +
    disc(4, 6, 36, C.bean, 'opacity=".2"') + disc(0, 0, 36, C.latte) + ring(0, 0, 25, C.biscuit, 2) + disc(0, 0, 7, C.roast);

  const biscuit = (x, y, turn) =>
    place(x, y, turn, slab(-15, -9, 30, 18, 3, C.biscuit) + [-8, 0, 8].map(dx => disc(dx, -3, 1.2, C.roast) + disc(dx, 4, 1.2, C.roast)).join(""));

  const pourOver =
    slab(-55, -48, 122, 122, 12, "rgb(43 29 22 / .18)") + slab(-61, -57, 122, 122, 12, C.bean) + slab(18, 45, 32, 11, 2, C.cocoa) +
    disc(0, -4, 51, C.milk) +
    Array.from({ length: 16 }, (_, i) => place(0, -4, i * 22.5, line("M0 -30V-46", C.latte, 1.6))).join("") +
    disc(0, -4, 31, C.roast) + disc(0, -4, 21, C.cocoa) + disc(3, -2, 9, C.latte, 'opacity=".55"') + slab(47, -14, 24, 18, 7, C.milk);

  const sprig = (turn, long) =>
    place(0, 0, turn, line(`M0 -6V${-long}`, C.leaf, 2) +
      [0.35, 0.55, 0.75].map(at => `<ellipse cx="-8" cy="${-long * at}" rx="9" ry="5.5" fill="${C.leaf}" transform="rotate(35 -8 ${-long * at})"/><ellipse cx="8" cy="${-long * at - 5}" rx="9" ry="5.5" fill="#6d8061" transform="rotate(-35 8 ${-long * at - 5})"/>`).join("") +
      `<ellipse cy="${-long - 4}" rx="5.5" ry="9" fill="${C.leaf}"/>`);

  const vase = [10, 62, 118, 175, 232, 292].map((t, i) => sprig(t, i % 2 ? 46 : 56)).join("") + disc(0, 0, 15, C.milk) + disc(0, 0, 9, C.roast);

  const phone =
    slab(-17, -30, 40, 70, 7, "rgb(43 29 22 / .2)") + slab(-21, -36, 42, 72, 7, C.bean) + slab(-17, -31, 34, 62, 4, C.latte) + disc(0, -3, 11, C.milk) + disc(0, -3, 7, C.cocoa) + disc(0, 23, 4, C.milk);

  const bun =
    disc(3, 5, 27, C.bean, 'opacity=".16"') + disc(0, 0, 27, C.biscuit) + shape("M-27 0A27 27 0 0 0 27 0Q0 9 -27 0Z", C.cocoa) + shape("M-26 -1Q0 9 26 -1Q0 3 -26 -1Z", C.milk) + line("M-14 -14Q-6 -21 4 -20", C.latte, 3);

  const coin = (x, y, r) => shade(x, y, r) + disc(x, y, r, C.latte) + ring(x, y, r * 0.72, C.biscuit) +
    line(`M${x - r * 0.3} ${y - r * 0.3}H${x + r * 0.3}M${x - r * 0.3} ${y - r * 0.05}H${x + r * 0.3}M${x - r * 0.2} ${y - r * 0.3}q${r * 0.45} ${r * 0.3} 0 ${r * 0.4}l${r * 0.35} ${r * 0.35}`, C.roast, 1.4);

  const bill = slab(-19, -30, 42, 66, 2, "rgb(43 29 22 / .16)") + slab(-22, -34, 42, 66, 2, C.milk) +
    line("M-14 -23H12M-14 -13H4M-14 -4H8M-14 5H2", C.latte, 2.4) + line("M-14 19H12", C.roast, 3);

  const drawings = {
    romantic: table("#ecc4c0", "#cf9c9a", candle(120, 52) + cup(74, 122, 26, { art: "heart", turn: 150 }) + cup(166, 122, 26, { art: "heart", turn: 30 }) + spoon(120, 160, 12)),
    work: table("#dcc08a", "#b89a62", place(98, 104, -10, laptop) + cup(178, 164, 21, { turn: 40 }) + place(88, 184, 74, line("M0 -26V20", C.bean, 5) + line("M0 20V26", C.latte, 3))),
    rooftop: table("#e3c46c", "#bc9c48", iced(84, 86, 28) + iced(152, 72, 25) + place(118, 164, -12, sunglasses)),
    dessert: table("#f3dcd6", "#d9b1ad", plate(104, 112, 62) + place(104, 114, -8, cake) + fork(178, 66, 14) + cup(172, 172, 19, { turn: 20 })),
    heritage: table("#5c8480", "#3f625f", place(100, 86, 14, teapot) + chai(172, 118, 19) + chai(150, 162, 19) + plate(88, 172, 34, C.cream) + biscuit(80, 166, 28) + biscuit(96, 178, -12)),
    coffee: table("#d2ab4f", "#a9863a", place(108, 106, -8, pourOver) + [[186, 92, 20], [198, 112, 80], [178, 180, -30], [160, 196, 40], [192, 164, 5], [66, 196, 60]].map(b => bean(...b)).join("")),
    aesthetic: table("#e4b3ad", "#c18d88", place(98, 90, 0, vase) + place(176, 100, 16, phone) + cup(132, 178, 20, { turn: 200, saucer: C.latte })),
    budget: table("#9db39a", "#76907a", plate(94, 100, 48) + place(94, 100, -14, bun) + chai(170, 86, 20) + place(164, 164, 10, bill) + coin(108, 182, 14) + coin(82, 172, 11))
  };

  return Object.fromEntries(
    Object.entries(drawings).map(([kind, art]) => [
      kind,
      `<svg class="mood-table" viewBox="0 0 240 240" aria-hidden="true">${art}</svg>`
    ])
  );
})();
