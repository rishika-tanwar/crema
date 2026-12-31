/* ==========================================================================
   Crema · monuments.js
   The landmark behind "Cafes in ..." on Explore, built up from arches, domes and
   balconies. The light comes from the right, where the moon is.
     monument(city)   what goes inside an <svg viewBox="0 0 300 140">
   Tones, lightest to deepest: a b c d; "w" is a window, lit after dark; "l" is a
   fine light line and "k" a fine dark one. Colours are in css/monuments.css.
   ========================================================================== */
const monument = (() => {
  const n = v => +v.toFixed(2);
  const p = (tone, d) => `<path class="${tone}" d="${d}"/>`;
  const box = (tone, x, y, w, h) => p(tone, `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z`);
  const each = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join("");
  const GROUND = 134;

  // A pointed arch standing on y
  const arch = (tone, cx, y, w, h) => p(tone, `M${n(cx - w / 2)} ${n(y)}V${n(y - h + w * 0.62)}Q${n(cx - w / 2)} ${n(y - h + w * 0.2)} ${n(cx)} ${n(y - h)}Q${n(cx + w / 2)} ${n(y - h + w * 0.2)} ${n(cx + w / 2)} ${n(y - h + w * 0.62)}V${n(y)}Z`);
  const round = (tone, cx, y, w, h) => p(tone, `M${n(cx - w / 2)} ${n(y)}V${n(y - h + w / 2)}a${n(w / 2)} ${n(w / 2)} 0 0 1 ${n(w)} 0V${n(y)}Z`);
  // An opening with some depth: its left side catches the light
  const gate = (shape, cx, y, w, h, deep = 0.12) => shape("b", cx, y, w * 1.16, h + w * 0.09) + shape("d", cx, y, w, h) + `<g>${shape("a", cx, y, w, h)}</g>` + shape("d", cx + w * deep, y, w * (1 - deep * 0.9) - w * deep * 0.1, h - w * deep * 0.5);
  // A wall: shaded at its left, lit at its right edge
  const wall = (x, y, w, h, edge = Math.min(5, w * 0.08)) => box("b", x, y, w, h) + box("c", x, y, edge * 1.4, h) + box("a", x + w - edge, y, edge, h);
  // A ledge, with the shadow it drops
  const ledge = (x, y, w, h = 2) => box("a", x, y, w, h) + box("d", x + 1, y + h, w - 2, 1);
  const finial = (cx, y, h = 6) => p("a", `M${n(cx - 0.45)} ${n(y)}V${n(y - h)}h.9V${n(y)}Z`) + `<circle class="a" cx="${n(cx)}" cy="${n(y - h * 0.45)}" r="${n(Math.max(0.8, h * 0.15))}"/>`;
  // A dome with a lit side; "swell" makes it an onion
  function dome(cx, y, w, h, swell = 0.08, top = h * 0.45) {
    const half = (s, r) => `C${n(cx + s * r * (1 + swell * 2))} ${n(y - h * 0.5)} ${n(cx + s * r * 0.62)} ${n(y - h * 0.8)} ${n(cx)} ${n(y - h)}`;
    const r = w / 2;
    return finial(cx, y - h + 0.6, top) + p("c", `M${n(cx - r)} ${n(y)}${half(-1, r)}C${n(cx + r * 0.62)} ${n(y - h * 0.8)} ${n(cx + r * (1 + swell * 2))} ${n(y - h * 0.5)} ${n(cx + r)} ${n(y)}Z`)
      + p("b", `M${n(cx - r * 0.45)} ${n(y)}C${n(cx - r * 0.55)} ${n(y - h * 0.5)} ${n(cx - r * 0.3)} ${n(y - h * 0.8)} ${n(cx)} ${n(y - h)}C${n(cx + r * 0.62)} ${n(y - h * 0.8)} ${n(cx + r * (1 + swell * 2))} ${n(y - h * 0.5)} ${n(cx + r)} ${n(y)}Z`)
      + p("a", `M${n(cx + r * 0.42)} ${n(y)}C${n(cx + r * 0.6)} ${n(y - h * 0.5)} ${n(cx + r * 0.34)} ${n(y - h * 0.8)} ${n(cx)} ${n(y - h)}C${n(cx + r * 0.62)} ${n(y - h * 0.8)} ${n(cx + r * (1 + swell * 2))} ${n(y - h * 0.5)} ${n(cx + r)} ${n(y)}Z`)
      + box("a", cx - r - 0.8, y - 0.4, w + 1.6, 1.3);
  }
  // A little open pavilion with a dome, as on Rajput and Mughal roofs
  const kiosk = (cx, y, w, h) => box("d", cx - w * 0.42, y - h * 0.5, w * 0.84, h * 0.5)
    + each(4, i => box(i > 1 ? "a" : "b", cx - w * 0.44 + i * w * 0.27, y - h * 0.5, w * 0.08, h * 0.5))
    + box("a", cx - w * 0.58, y - h * 0.55, w * 1.16, h * 0.08) + dome(cx, y - h * 0.55, w * 0.88, h * 0.45, 0.08, h * 0.24);
  const merlons = (x, y, w, size = 5, h = 5) => each(Math.floor(w / (size * 1.5)), i => p("b", `M${n(x + i * size * 1.5)} ${n(y)}v${-n(h * 0.6)}q0 ${-n(h * 0.4)} ${n(size / 2)} ${-n(h * 0.4)}q${n(size / 2)} 0 ${n(size / 2)} ${n(h * 0.4)}v${n(h * 0.6)}Z`));
  const ground = (x = 14, w = 272) => box("c", x, GROUND, w, 6) + box("a", x, GROUND, w, 0.8);
  const palm = (x, y, h, lean = 4) => p("trunk", `M${x} ${y}q${lean * 0.2} ${-h * 0.6} ${lean} ${-h}h1.6q${-lean * 0.6} ${h * 0.5} ${-lean + 1.4} ${h}Z`)
    + [[-17, 3, -8, -8], [-13, 11, -9, -3], [-9, -8, -5, -9], [17, 3, 8, -8], [13, 11, 9, -3], [9, -8, 5, -9], [1, -13, -2, -8]].map(([dx, dy, qx, qy], i) => p(i > 2 ? "leaf lit" : "leaf", `M${x + lean + 0.8} ${y - h}q${qx} ${qy} ${dx} ${dy}q${-dx * 0.38} ${-Math.abs(dy) * 0.25 - 2.5} ${-dx} ${-dy}Z`)).join("");
  const tree = (x, y, r) => { const blob = (tone, dx, dy, q) => `<circle class="leaf${tone}" cx="${n(x + dx * r)}" cy="${n(y + dy * r)}" r="${n(q * r)}"/>`; return box("trunk", x - r * 0.12, y - r * 0.8, r * 0.24, r * 0.8) + blob("", -0.75, -1, 0.62) + blob("", 0.7, -1, 0.62) + blob("", 0, -1.45, 0.85) + blob(" lit", 0.78, -1.12, 0.4) + blob(" lit", 0.26, -1.72, 0.45); };

  const CITY = {
    /* Hawa Mahal: five storeys of small domed balconies, one tucked behind the next */
    Jaipur() {
      // One balcony: three sides of an octagon, its windows, a sill and a curved roof
      const bay = (cx, y, w, h) => {
        const side = w * 0.24, face = w - side * 2, l = cx - w / 2;
        return box("c", l, y - h, side, h) + box("b", l + side, y - h, face, h) + box("a", l + w - side, y - h, side, h)
          + arch("w", cx, y - h * 0.24, face * 0.62, h * 0.5) + arch("d", l + side * 0.5, y - h * 0.26, side * 0.52, h * 0.42) + arch("w dim", l + w - side * 0.5, y - h * 0.26, side * 0.52, h * 0.42)
          + p("k", `M${n(cx)} ${n(y - h * 0.24)}v${-n(h * 0.42)}M${n(cx - face * 0.31)} ${n(y - h * 0.4)}h${n(face * 0.62)}`)
          + box("a", l - 0.5, y - h * 0.2, w + 1, 0.9) + p("l", `M${n(l + 1)} ${n(y - h * 0.08)}h${n(w - 2)}`)
          + box("a", l - 0.8, y - h - 0.6, w + 1.6, 1.2) + dome(cx, y - h - 0.6, w * 0.9, w * 0.4, 0.05, w * 0.24);
      };
      const storey = (y, h, count, w) => {
        const wide = count * w, l = 150 - wide / 2;
        return box("c", l - 2, y - h, wide + 4, h) + each(count, i => bay(l + w * (i + 0.5), y, w * 0.86, h - 1.5)) + ledge(l - 3, y - 1.4, wide + 6, 1.4);
      };
      // Curved shoulders carry the eye from the wide storeys to the crown
      const crown = [[150, 17.5, 14], [133.5, 24, 10], [166.5, 24, 10]].map(([x, y, w]) => dome(x, y, w, w * 0.62, 0.06, w * 0.46)).join("");
      return kiosk(50, 98, 13, 24) + kiosk(250, 98, 13, 24)
        + storey(41, 17, 3, 16.5) + crown + storey(59, 18.5, 5, 16.5) + storey(79, 20, 8, 16.5) + storey(100, 21, 11, 17)
        + wall(44, 100, 212, GROUND - 100, 4) + ledge(42, 100, 216, 1.6)
        + each(10, i => i === 4 || i === 5 ? "" : arch("d", 58 + i * 20.45, 127, 10, 20) + arch("w dim", 58 + i * 20.45, 127, 7.4, 16.5) + p("k", `M${n(58 + i * 20.45)} 127v-14`))
        + box("b", 133, 103, 34, 31) + ledge(131, 102, 38, 1.8) + gate(arch, 150, GROUND, 18, 26) + box("a", 44, 128, 87, 1) + box("a", 169, 128, 87, 1);
    },

    /* India Gate */
    Delhi() {
      const lamp = x => box("c", x, 104, 1.6, 30) + `<circle class="w" cx="${x + 0.8}" cy="102" r="2.6"/>`;
      return tree(34, GROUND, 9) + tree(52, GROUND, 6.5) + tree(250, GROUND, 6.5) + tree(268, GROUND, 9) + lamp(70) + lamp(228)
        + wall(94, 52, 112, 82, 7) + wall(88, 122, 124, 12, 6) + ledge(86, 121, 128, 1.6)
        + ledge(89, 50, 122, 3) + ledge(92, 55, 116, 1.4) + wall(97, 34, 106, 16, 6) + ledge(94, 32, 112, 2.4)
        + wall(108, 24, 84, 8, 5) + ledge(106, 22.5, 88, 1.8) + wall(122, 17, 56, 5.5, 4) + ledge(120, 15.5, 60, 1.6)
        + p("b", "M137 15.500q2-7 13-7t13 7Z") + p("a", "M152 8.600q9 1 11 6.900h-7Z") + box("a", 135, 14.8, 30, 1.2)
        + [103, 197].map(x => `<circle class="d" cx="${x}" cy="42" r="3.6"/><circle class="a" cx="${x}" cy="42" r="2"/>`).join("")
        + p("l", "M112 36.5h76M112 48.4h76") + `<text class="a" x="150" y="46.8" text-anchor="middle" font-size="10.5" letter-spacing="5">INDIA</text>`
        + round("a", 150, GROUND, 58, 75) + round("b", 150, GROUND, 54, 72.5) + gate(round, 150, GROUND, 46, 67, 0.1)
        + p("l", "M121 88h-3M179 88h3") + ledge(119, 90, 8, 1.6) + ledge(173, 90, 8, 1.6)
        + [107.5, 192.5].map(x => box("c", x - 7, 70, 14, 34) + box("d", x - 5.5, 72, 11, 30) + box("b", x - 3.5, 74, 7, 28) + p("l", `M${x - 5} 110h10M${x - 5} 114h10`)).join("")
        + `<path class="w" d="M150 124q-4-5 0-10q4 5 0 10Z"/>` + box("a", 146, 125, 8, 9);
    },

    /* Gateway of India, on the water */
    Mumbai() {
      const tower = (x, w) => wall(x, 40, w, 90, 3) + ledge(x - 2, 60, w + 4, 1.6) + ledge(x - 2, 38, w + 4, 2)
        + arch("d", x + w / 2, 57, w * 0.46, 14) + arch("w", x + w / 2, 57, w * 0.32, 11.5) + kiosk(x + w / 2, 38, w * 0.78, 24)
        + arch("c", x + w / 2, 92, w * 0.6, 24) + arch("d", x + w / 2, 92, w * 0.42, 20) + p("l", `M${x + 3} 98h${w - 6}M${x + 3} 102h${w - 6}`) + arch("d", x + w / 2, 124, w * 0.4, 14);
      const wing = x => wall(x, 78, 46, 52, 3) + ledge(x - 2, 76, 50, 2) + merlons(x + 1, 76, 46, 3.6, 4) + each(3, i => gate(arch, x + 9 + i * 14, 130, 9, 34, 0.14));
      const boat = (x, y, s) => `<g transform="translate(${x} ${y})scale(${s})">${p("d", "M0 0h30l-5 7H6Z")}${p("a", "M0 0h30l-.8 1.400H.8Z")}${box("b", 8, -6, 13, 6)}${box("w", 10, -4.5, 3, 2.5)}${box("w", 15, -4.5, 3, 2.5)}${p("l", "M22 0V-13")}</g>`;
      return wing(34) + wing(220) + wall(96, 44, 108, 86, 3) + ledge(93, 42, 114, 2.4) + merlons(118, 42, 64, 4, 5) + p("l", "M118 50h64M118 53h64")
        + `<g>${dome(150, 41, 30, 12, 0.04, 6)}</g>` + arch("a", 150, 130, 54, 74) + arch("b", 150, 130, 50.5, 71.5) + gate(arch, 150, 130, 42, 65, 0.11)
        + tower(80, 22) + tower(198, 22) + tower(104, 16) + tower(180, 16) + box("a", 20, 129, 260, 1.8) + box("c", 20, 130.8, 260, 2.4)
        + box("water", 0, 133, 300, 8) + p("l", "M12 137h26M54 135.500h20M96 138h34M168 136h26M214 138h20M250 135.500h30") + boat(6, 128.5, 0.9) + boat(262, 130, 0.72);
    },

    /* Shaniwar Wada: the Delhi gate between its bastions */
    Pune() {
      const bastion = x => p("b", `M${x} 134L${x + 4} 60H${x + 36}L${x + 40} 134Z`) + p("c", `M${x} 134L${x + 4} 60h9L${x + 11} 134Z`) + p("a", `M${x + 32} 134L${x + 29} 60h7l4 74Z`)
        + ledge(x + 1.5, 58, 37, 2.2) + merlons(x + 3, 58, 36, 4.2, 6) + p("k", `M${x + 3} 84h34M${x + 2} 104h36`) + each(3, i => arch("d", x + 11 + i * 9, 78, 3.4, 9)) + each(2, i => box("d", x + 15 + i * 9, 94, 1.6, 6));
      return wall(8, 84, 284, 50, 4) + ledge(6, 82, 288, 2) + merlons(10, 82, 284, 4.2, 6) + p("k", "M10 98h70M10 112h70M220 98h70M220 112h70M24 98v14M40 84v14M54 98v14M236 98v14M252 84v14M270 98v14")
        + bastion(62) + bastion(198) + wall(98, 52, 104, 82, 5) + ledge(95, 50, 110, 2)
        // The wooden balcony above the gate
        + box("d", 104, 34, 92, 15) + each(9, i => p("a", `M${n(104 + i * 11.3)} 49V34h1.600v15Z`) + (i < 8 ? p("b", `M${n(105.6 + i * 11.3)} 38q4.85-6 9.7 0V34h-9.700Z`) + box("w dim", 107.6 + i * 11.3, 40.5, 5.6, 5) : "")) + box("a", 102, 44.5, 96, 1) + each(24, i => box("b", 104 + i * 4, 45.5, 1, 4))
        + p("b", "M97 34L106 24H194L203 34Z") + p("a", "M180 24h14l9 10h-14Z") + p("k", "M118 24l-5 10M132 24l-3 10M146 24l-1 10M160 24l1 10M174 24l4 10") + box("a", 96, 33.5, 108, 1.4)
        + arch("a", 150, 134, 58, 76) + arch("b", 150, 134, 54, 73) + arch("d", 150, 134, 46, 67) + arch("c", 150, 134, 40, 58) + p("k", "M150 134V76")
        + each(5, r => each(6, i => p("a", `M${n(133 + i * 6.8 - 0.8)} ${n(90 + r * 9.2)}l.8-2.6.8 2.600Z`))) + box("d", 154, 116, 9, 18) + box("w dim", 155.2, 117.5, 6.6, 16.5)
        + p("l", "M104 62h14M182 62h14M104 66h10M186 66h10") + [110, 190].map(x => `<circle class="c" cx="${x}" cy="76" r="4.6"/><circle class="a" cx="${x}" cy="76" r="1.8"/>`).join("");
    },

    /* The church in Panaji, up its zigzag steps, between palms */
    Goa() {
      const tower = x => wall(x, 34, 27, 72, 3.2) + ledge(x - 2, 32, 31, 2) + ledge(x - 1.5, 60, 30, 1.6) + ledge(x - 1.5, 84, 30, 1.4)
        + round("c", x + 13.5, 57, 12, 19) + round("d", x + 13.5, 57, 9, 16.5) + p("a", `M${x + 13.5} 42v3M${x + 10.5} 51q3-7 6 0l.8 2h-7.600Z`)
        + round("d", x + 13.5, 80, 7.6, 14) + round("w", x + 13.5, 80, 5.4, 12) + round("d", x + 13.5, 104, 7.6, 14) + round("w", x + 13.5, 104, 5.4, 12)
        + p("b", `M${x} 32q2-9 13.5-11q11.5 2 13.5 11Z`) + p("a", `M${x + 13.5} 21q11.5 2 13.5 11h-6q-1-7-7.5-11Z`) + p("a", `M${x + 13} 21v-10h1v10ZM${x + 10.5} 13.500h6v1h-6Z`) + finial(x + 1.5, 32, 5) + finial(x + 25.5, 32, 5);
      const flight = i => { const w = 78 + i * 27, y = 106 + i * 7; return box("b", 150 - w / 2, y, w, 7) + box("a", 150 - w / 2, y, w, 1) + p("c", `M150 ${y + 1}L${150 - w * 0.36} ${y + 7}h7L150 ${y + 3}ZM150 ${y + 1}L${n(150 + w * 0.36)} ${y + 7}h-7L150 ${y + 3}Z`) + p("k", each(3, r => `M${n(150 - w / 2)} ${y + 2.5 + r * 1.6}h${n(w * 0.12)}M${n(150 + w * 0.38)} ${y + 2.5 + r * 1.6}h${n(w * 0.12)}`)); };
      return palm(40, 134, 64, 7) + palm(66, 134, 42, -5) + each(4, flight) + tower(92) + tower(181)
        + wall(118, 52, 64, 54, 1) + p("b", "M118 52q6-1 9-8t10-8q3-10 13-12q10 2 13 12q7 1 10 8t9 8Z") + p("a", "M150 24q10 2 13 12q7 1 10 8t9 8h-5q-7-2-9-8t-9-6q-2-9-9-12Z")
        + p("a", "M149.4 24V9h1.200v15ZM146 13h8v1.200h-8Z") + ledge(117, 52, 66, 1.8) + ledge(117, 78, 66, 1.6)
        + round("d", 150, 49, 9, 13) + p("a", "M150 39.500v2.500M147.3 46q2.7-6 5.4 0l.7 1.600h-6.800Z")
        + [132, 150, 168].map(x => round("d", x, 74, 8.4, 16) + round("w", x, 74, 6, 13.5) + p("k", `M${x} 74v-13M${x - 3} 68h6`)).join("")
        + [131, 169].map(x => round("d", x, 104, 8.4, 16) + round("w dim", x, 104, 6, 13.5)).join("") + gate(round, 150, 106, 13, 23)
        + palm(232, 134, 56, -6) + palm(262, 134, 72, 6);
    },

    /* Vidhana Soudha */
    Bengaluru() {
      const columns = (x, y, count, gap, h) => box("d", x - 1, y - h, count * gap - gap + 5, h) + each(count, i => box("b", x + i * gap, y - h, 2.6, h) + box("a", x + i * gap + 1.7, y - h, 1, h) + box("a", x + i * gap - 0.6, y - h, 3.8, 1) + (i < count - 1 ? box("w dim", x + i * gap + gap * 0.52, y - h * 0.72, gap * 0.26, h * 0.46) : ""));
      const wing = x => wall(x, 80, 84, 46, 4) + ledge(x - 2, 78, 88, 2) + p("l", `M${x + 2} 82.500h80`) + each(2, r => each(6, i => (r ? round : arch)("d", x + (x < 150 ? 21 : 15.5) + i * 9.7, 100 + r * 22, 5.6, 15) + (r ? round : arch)("w", x + (x < 150 ? 21 : 15.5) + i * 9.7, 100 + r * 22, 3.8, 12.5))) + ledge(x - 1, 102.5, 86, 1.4);
      const corner = x => wall(x, 72, 22, 54, 2.6) + ledge(x - 2, 70, 26, 2) + each(2, i => arch("w", x + 6.5 + i * 9, 96, 4, 14) + arch("w", x + 6.5 + i * 9, 120, 4, 14)) + kiosk(x + 11, 70, 17, 25);
      return tree(12, GROUND, 6) + tree(288, GROUND, 6) + wing(24) + wing(192) + corner(18) + corner(260)
        + wall(98, 60, 104, 66, 4) + ledge(94, 57.5, 112, 2.6) + wall(104, 44, 92, 14, 4) + ledge(101, 42, 98, 2) + each(9, i => arch("w", 112 + i * 9.5, 55.5, 4, 8))
        + kiosk(110, 42, 13, 19) + kiosk(190, 42, 13, 19) + wall(130, 33, 40, 9, 3) + ledge(128, 31.5, 44, 1.8) + each(6, i => arch("w dim", 135 + i * 6, 41, 3, 6.5))
        + dome(150, 31.5, 33, 19, 0.1, 9) + p("k", "M150 13q-7 6-7.5 18M150 13q7 6 7.5 18") + columns(107, 112, 9, 10.3, 48) + ledge(102, 112, 96, 1.6)
        + each(5, i => box(i % 2 ? "b" : "a", 98 - i * 4, 114 + i * 4, 104 + i * 8, 4) + box("c", 98 - i * 4, 117 + i * 4, 104 + i * 8, 1)) + ground(6, 288);
    },

    /* Charminar */
    Hyderabad() {
      const minar = (x, near) => {
        const w = near ? 13 : 9, foot = near ? 134 : 128;
        const ring = (y, r) => p("b", `M${n(x - r)} ${y}h${n(r * 2)}l${-n(r * 0.24)} 3.600h${-n(r * 1.52)}Z`) + box("a", x - r, y - 1.6, r * 2, 1.8) + each(6, i => box("b", x - r + 0.6 + i * (r * 2 - 1.8) / 5, y - 4.2, 0.7, 2.8)) + box("a", x - r, y - 4.7, r * 2, 0.8);
        return box("b", x - w / 2, 30, w, foot - 30) + box("c", x - w / 2, 30, w * 0.3, foot - 30) + box("a", x + w * 0.24, 30, w * 0.26, foot - 30)
          + each(4, i => arch("d", x, 48 + i * 21, w * 0.42, 9.5) + (near ? arch("w", x, 48 + i * 21, w * 0.26, 7.5) : "")) + ring(33, w * 0.76) + ring(54, w * 0.72) + ring(75, w * 0.72) + ring(96, w * 0.68)
          + box("d", x - w * 0.36, 19, w * 0.72, 10) + each(3, i => box(i > 1 ? "a" : "b", x - w * 0.38 + i * w * 0.32, 19, w * 0.13, 10)) + box("a", x - w * 0.52, 18, w * 1.04, 1.4) + dome(x, 18, w * 0.86, w * 0.86, 0.12, 5);
      };
      return minar(119, false) + minar(181, false) + wall(98, 60, 104, 74, 3) + ledge(96, 58, 108, 2) + ledge(98, 74, 104, 1.6)
        + box("b", 104, 47, 92, 11) + each(13, i => arch("d", 108.5 + i * 6.92, 57.5, 4.8, 9) + arch("w dim", 108.5 + i * 6.92, 57.5, 3.2, 7.5)) + ledge(102, 45.5, 96, 1.6) + merlons(104, 45.5, 94, 3, 4)
        + kiosk(150, 42.5, 16, 18) + each(15, i => arch("d", 105 + i * 6.42, 72.5, 4.4, 9.5) + arch("b", 105 + i * 6.42, 72.5, 2.2, 7))
        + arch("a", 150, 134, 58, 56.5) + arch("b", 150, 134, 54, 54) + gate(arch, 150, 134, 45, 48, 0.12)
        + p("l", "M112 84h12M176 84h12M112 88h7M181 88h7") + `<circle class="a" cx="150" cy="82" r="4.4"/><circle class="w" cx="150" cy="82" r="3.3"/>` + p("k", "M150 82v-2.300M150 82l1.7 1")
        + minar(93, true) + minar(207, true) + ground(60, 180);
    },

    /* The Kapaleeshwarar temple tower */
    Chennai() {
      const rows = 7;
      const level = r => { // r = 0 is the lowest of the carved storeys
        const y = 100 - r * 11, w = 96 - r * 9, l = 150 - w / 2, count = 9 - r, gap = w / count;
        return p("b", `M${n(l)} ${y}L${n(l + 3)} ${y - 9.5}h${n(w - 6)}l3 9.500Z`) + p("c", `M${n(l)} ${y}l3-9.500h${n(w * 0.12)}l-1 9.500Z`) + p("a", `M${n(l + w)} ${y}l-3-9.500h${-n(w * 0.09)}l1 9.500Z`)
          // Small shrines, each with its own rounded roof, and the figures between them
          + each(count, i => { const cx = l + gap * (i + 0.5), s = Math.min(gap * 0.66, 7.5); return i === (count - 1) / 2 ? "" : box(i > count / 2 ? "a" : "b", cx - s / 2, y - 6.5, s, 6) + round("d", cx, y - 0.7, s * 0.5, 4.8) + p(i > count / 2 ? "a" : "b", `M${n(cx - s * 0.62)} ${y - 6.3}q${n(s * 0.62)} -5.4 ${n(s * 1.24)} 0Z`) + p("k", `M${n(cx - s * 0.6)} ${y - 6.3}h${n(s * 1.2)}`); })
          + each(count - 1, i => `<circle class="a" cx="${n(l + gap * (i + 1))}" cy="${y - 5.6}" r=".9"/>` + box("a", l + gap * (i + 1) - 0.7, y - 4.5, 1.4, 4))
          + box("d", 145.5, y - 8, 9, 8) + round("w", 150, y - 0.3, 5.4, 7) + ledge(l - 1.5, y - 0.6, w + 3, 1.2);
      };
      const top = 100 - rows * 11, vault = "M124 " + (top + 1.5) + "q-1-13 8-13h36q9 0 8 13Z";
      return palm(44, 134, 58, 6) + palm(70, 134, 40, -4) + palm(236, 134, 50, -5) + palm(264, 134, 66, 5)
        + wall(94, 102, 112, 32, 5) + ledge(91, 100.5, 118, 2) + ledge(92, 116, 116, 1.4) + each(6, i => i === 2 || i === 3 ? "" : [box("b", 99 + i * 18, 104, 11, 11), box("d", 101.5 + i * 18, 106, 6, 9), box("w dim", 102.7 + i * 18, 107.5, 3.6, 7.5), box("c", 100 + i * 18, 119, 9, 13)].join(""))
        + box("b", 134, 102, 32, 32) + ledge(131, 101, 38, 2) + box("a", 138, 107, 24, 27) + box("d", 140.5, 109.5, 19, 24.5) + box("w dim", 145, 114, 10, 20)
        + each(rows, r => level(rows - 1 - r)) + p("b", vault) + p("a", `M160 ${top - 11.5}h8q9 0 8 13h-10q1-9-6-13Z`) + p("k", each(6, i => `M${131 + i * 7.5} ${top + 1}q-1.5-9 1-12`)) + round("d", 150, top + 1.5, 11, 9.5) + round("w", 150, top + 1.5, 7, 7)
        + each(5, i => finial(134 + i * 8, top - 11, 6.5)) + ground(20, 260);
    },

    /* Howrah Bridge */
    Kolkata() {
      const S = (d, tone = "b", w = 2.4) => `<path class="beam ${tone}" stroke-width="${w}" d="${d}"/>`;
      // Steelwork that is deep at the towers and slim in the middle; the deck hangs from it
      const T = 72, away = x => Math.abs(x - 150);
      const crest = x => { const d = away(x); return d <= T ? 14 + 30 * Math.pow(1 - d / T, 0.72) : 14 + 74 * Math.pow((d - T) / 72, 1.15); };
      const low = x => { const d = away(x); return d <= T ? 60 + 28 * Math.pow(d / T, 1.8) : 88; };
      const xs = Array.from({ length: 25 }, (_, i) => 6 + i * 12), line = f => "M" + xs.map(x => `${x} ${n(f(x))}`).join("L");
      const mid = x => (crest(x) + low(x)) / 2;
      // Each panel is braced with a K, as on the real one
      const web = xs.slice(0, -1).map((x, i) => { const [near, far] = away(x) < away(x + 12) === (away(x) < T) ? [x + 12, x] : [x, x + 12]; return `M${near} ${n(crest(near))}L${far} ${n(mid(far))}L${near} ${n(low(near))}`; }).join("");
      const tower = x => S(`M${x - 5} 14L${x - 9} 122M${x + 5} 14L${x + 9} 122`, "b", 4) + S(`M${x + 6} 14L${x + 10} 122`, "a", 1.4) + S(`M${x - 5} 24L${x + 7} 42M${x + 6} 24L${x - 7} 42M${x - 7} 42L${x + 8} 64M${x + 7} 42L${x - 8} 64M${x - 8} 100L${x + 9} 118M${x + 8} 100L${x - 9} 118M${x - 6} 42h13M${x - 7} 64h15`, "b", 1.4) + box("a", x - 7, 11.5, 14, 2.6) + finial(x, 12, 6) + box("c", x - 15, 120, 30, 14) + box("a", x - 15, 120, 30, 1.6) + box("b", x + 6, 121.6, 9, 12);
      return S(xs.map(x => `M${x} ${n(low(x))}V92`).join(""), "c", 1) + S(web, "c", 1.3) + S(xs.map(x => `M${x} ${n(crest(x))}V${n(low(x))}`).join(""), "b", 1.1) + S(line(low), "b", 2.4) + S(line(crest), "a", 2.8)
        + box("b", 0, 92, 300, 5) + box("a", 0, 91, 300, 1.5) + box("d", 0, 97, 300, 1.4) + S("M0 100h300", "c", 1) + each(24, i => p("k", `M${6 + i * 12.5} 92v5`)) + tower(78) + tower(222)
        + each(12, i => `<circle class="w" cx="${12 + i * 25}" cy="87.5" r="1.3"/>` + box("c", 11.6 + i * 25, 88, 0.8, 4))
        + `<g transform="translate(118 84.5)">${box("c", 0, 0, 23, 6.5)}${each(5, i => box("w", 1.5 + i * 4.3, 1.5, 2.8, 2.4))}${p("a", "M0 0h23v-.9H0Z")}</g>`
        + box("water", 0, 130, 300, 11) + p("l", "M12 134h26M108 133h30M156 136.500h26M250 134h34M30 138h20M200 138h24")
        + p("d", "M126 124h42l-7 8h-29Z") + p("a", "M126 124h42l-1 1.400h-40Z") + box("b", 135, 116, 22, 8) + each(4, i => box("w", 137 + i * 5, 118, 3, 3)) + box("a", 133, 115, 26, 1.4) + box("c", 150, 108, 3.5, 7);
    },

    /* The Open Hand, and the Assembly with its great scoop of a porch */
    Chandigarh() {
      return tree(16, GROUND, 7) + tree(286, GROUND, 7)
        // Assembly
        + wall(150, 84, 128, 50, 4) + each(12, i => box("d", 158 + i * 9.6, 92, 6.2, 38) + box("a", 163 + i * 9.6, 92, 1.4, 38) + box(i % 3 ? "w dim" : "w", 158.6 + i * 9.6, 96, 3.6, 7) + box(i % 4 ? "w dim" : "w", 158.6 + i * 9.6, 110, 3.6, 7) + box("b", 158 + i * 9.6, 105, 6.2, 2)) + ledge(148, 82, 132, 2.4)
        + p("b", "M222 82L227 44Q238 36 249 44L254 82Z") + p("a", "M243 82L242 40.500Q247 41.5 249 44L254 82Z") + p("c", "M222 82L227 44l4-2.600L229 82Z") + p("d", "M227 44Q238 36 249 44Q238 50 227 44Z") + p("l", "M238 40V28M238 30h7")
        + p("b", "M176 82L190 52L206 82Z") + p("a", "M190 52L206 82H198Z") + p("c", "M176 82L190 52L184 82Z")
        + p("a", "M140 80Q176 98 292 78V72Q176 88 140 72Z") + p("c", "M140 80Q176 98 292 78V80.500Q176 101 140 83Z") + each(5, i => box("b", 174.2 + i * 19.2, 88, 2.4, 46) + box("a", 175.8 + i * 19.2, 88, 0.9, 46))
        // Open Hand: metal, turning on its post
        + p("c", "M58 134L74 118H106L122 134Z") + p("a", "M106 118l16 16h-8l-13-16Z") + box("b", 86, 84, 8, 36) + box("a", 91.5, 84, 2.5, 36) + box("a", 82, 82, 16, 2.6)
        + p("b", "M88 82C62 78 48 58 50 38C51 31 58 32 60 38L64 50C63 38 62 24 64 16C66 10 72 11 73 17L76 40C77 28 79 14 82 8C85 3 91 5 91 11L91 40C94 28 97 18 101 13C105 9 110 12 109 18L104 44C108 38 114 32 120 31C127 30 129 36 125 41C117 52 114 78 92 82Z")
        + p("a", "M92 82C104 74 104 58 106 47L109 18C110 12 105 9 103 11.500C107 14 105 20 104 26L104 44C108 38 114 32 120 31C127 30 129 36 125 41C117 52 114 78 92 82Z") + p("c", "M88 82C62 78 48 58 50 38C51 31 55 31.5 57 33C54 50 64 72 88 82Z")
        + p("k", "M76 40C77 50 78 54 80 58M91 40C91 48 91 52 92 57M104 44C101 50 100 54 100 59M64 50C67 57 70 60 74 63") + p("l", "M72 68Q88 78 104 64") + ground(4, 292);
    },

    /* Teen Darwaza, between two shaking minarets */
    Ahmedabad() {
      const minaret = x => box("b", x - 7, 34, 14, 100) + box("c", x - 7, 34, 4.2, 100) + box("a", x + 3.5, 34, 3.5, 100)
        + [58, 84, 110].map((y, i) => p("b", `M${x - 11} ${y}h22l-3 4.600h-16Z`) + box("a", x - 11.5, y - 1.2, 23, 1.6) + each(8, j => box("b", x - 10.8 + j * 2.95, y - 5, 0.9, 4)) + box("a", x - 11.5, y - 5.6, 23, 0.9) + arch("d", x, y - 6.5, 5.4, 11) + arch("w", x, y - 6.5, 3.6, 9) + p("l", `M${x - 6} ${y + 10}h12M${x - 6} ${y + 12.5}h12`)).join("")
        + box("a", x - 10, 32.5, 20, 1.8) + box("d", x - 5, 21, 10, 11.5) + each(3, i => box(i > 1 ? "a" : "b", x - 5.5 + i * 4.6, 21, 1.8, 11.5)) + box("a", x - 7.5, 19.8, 15, 1.5) + dome(x, 19.8, 11.5, 9.5, 0.1, 6);
      const buttress = x => wall(x - 5.5, 48, 11, 86, 2) + [64, 82, 100, 118].map(y => ledge(x - 7, y, 14, 1.6)).join("") + arch("d", x, 80, 4.6, 11) + arch("d", x, 98, 4.6, 11) + box("a", x - 7, 46.5, 14, 1.8);
      const door = (x, w, h) => arch("a", x, GROUND, w + 11, h + 8) + arch("b", x, GROUND, w + 8, h + 6) + gate(arch, x, GROUND, w, h, 0.12);
      const window = (x, w) => box("c", x - w / 2 - 2, 53, w + 4, 15) + each(3, i => arch("d", x - w / 3 + i * w / 3, 66.5, w / 3 - 2, 11.5) + arch("w", x - w / 3 + i * w / 3, 66.5, w / 3 - 4, 9.5)) + ledge(x - w / 2 - 3.5, 68, w + 7, 1.5) + p("b", `M${x - w / 2 - 4} 53l3-4h${w + 2}l3 4Z`) + box("a", x - w / 2 - 4, 52.5, w + 8, 1);
      return minaret(36) + minaret(264) + wall(66, 46, 168, 88, 3) + ledge(63, 44, 174, 2.4) + merlons(66, 44, 170, 4.2, 6) + door(92, 24, 44) + door(150, 32, 54) + door(208, 24, 44)
        + window(92, 21) + window(150, 27) + window(208, 21) + [70, 120, 180, 230].map(buttress).join("") + ground(16, 268);
    }
  };

  // Every other city: a street in the evening, with a cafe open in the middle
  function street() {
    const awning = each(9, i => p(i % 2 ? "a" : "c", `M${n(97 + i * 11.8)} 82h11.800l${n((i - 4) * 0.7 + 0.35)} 9q-5.9 6-11.8 0Z`));
    const sash = (x, y, w, h, tone = "w") => box("a", x - 1, y - 1, w + 2, h + 2) + box(tone, x, y, w, h) + p("k", `M${x + w / 2} ${y}v${h}M${x} ${y + h * 0.42}h${w}`) + box("a", x - 2, y + h + 1, w + 4, 1.4);
    return tree(20, GROUND, 8) + wall(30, 66, 58, 68, 4) + p("c", "M25 67L59 42L93 67Z") + p("a", "M59 42l34 25h-9L55 45Z") + box("b", 72, 42, 7, 14) + box("a", 71, 41, 9, 2)
      + sash(39, 76, 14, 17) + sash(65, 76, 14, 17, "w dim") + sash(38, 106, 16, 17, "w dim") + box("a", 63, 103, 18, 31) + box("d", 65, 105, 14, 29) + box("w", 67, 107, 10, 7) + `<circle class="a" cx="76.5" cy="121" r="1"/>`
      + wall(94, 36, 112, 98, 5) + ledge(90, 33.5, 120, 2.6) + p("b", "M126 33.500q0-14 24-16q24 2 24 16Z") + p("a", "M150 17.500q24 2 24 16h-10q0-10-14-16Z")
      + p("a", "M143 22h12v4.500a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5Z") + p("l", "M155 23.500h1.800a2 2 0 0 1 0 4H155") + each(4, i => sash(106 + i * 24, 44, 15, 21, i % 3 ? "w" : "w dim"))
      + box("c", 98, 71, 104, 10) + `<text class="a" x="150" y="78.8" text-anchor="middle" font-size="8" letter-spacing="3">Cafe</text>` + box("a", 101, 92, 98, 42) + box("d", 103, 94, 94, 40) + box("w", 105, 96, 34, 27) + box("w", 161, 96, 34, 27) + box("w dim", 143, 96, 14, 38) + p("k", "M122 96v27M178 96v27M143 116h14") + awning
      + p("d", "M110 134v-9h-4v-1.500h12v1.500h-4v9ZM182 134v-9h-4v-1.500h12v1.500h-4v9Z") + `<circle class="w" cx="112" cy="104" r="2"/><circle class="w" cx="188" cy="104" r="2"/>`
      + wall(212, 56, 56, 78, 4) + ledge(209, 54, 62, 2) + dome(240, 54, 30, 17, 0.06, 7) + [224, 240, 256].map(x => arch("a", x, 86, 11, 21) + arch(x === 240 ? "w" : "w dim", x, 86, 8.5, 18.5) + p("k", `M${x} 86v-17`)).join("") + ledge(210, 90, 60, 1.6)
      + arch("a", 225, 122, 12, 22) + arch("w", 225, 122, 9, 19.5) + gate(arch, 250, GROUND, 15, 31) + tree(282, GROUND, 9) + ground(8, 284);
  }

  const drawn = {};
  const draw = city => (drawn[city] = drawn[city] || (CITY[city] || street)());
  // js/places.js adds the other cities with the same parts
  draw.more = make => Object.assign(CITY, make({ n, p, box, each, GROUND, arch, round, gate, wall, ledge, finial, dome, kiosk, merlons, ground, palm, tree }));
  return draw;
})();
