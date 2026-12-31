/* ==========================================================================
   Crema · places.js
   A famous place for every other city, drawn with the same parts and tones as
   js/monuments.js (which has the eleven largest cities).
   ========================================================================== */
monument.more(({ n, p, box, each, GROUND, arch, round, gate, wall, ledge, finial, dome, kiosk, merlons, ground, palm, tree }) => {
  const S = (d, tone = "b", w = 1.6) => `<path class="beam ${tone}" stroke-width="${w}" d="${d}"/>`;
  const dot = (tone, cx, cy, r) => `<circle class="${tone}" cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}"/>`;
  const put = (x, y, s, what) => `<g transform="translate(${x} ${y})scale(${s})">${what}</g>`;
  const windows = (count, x, y, gap, w, h, shape = arch) => each(count, i => shape("d", x + i * gap, y, w * 1.4, h * 1.18) + shape(i % 3 === 1 ? "w dim" : "w", x + i * gap, y, w, h));
  const water = (y = 128) => box("water", 0, y, 300, 141 - y) + p("l", `M10 ${y + 4}h30M64 ${y + 8}h24M112 ${y + 4}h36M176 ${y + 8}h28M222 ${y + 4}h22M262 ${y + 8}h26`);
  const hill = (tone, d) => p(tone, d);
  const peaks = () => p("c", "M0 134V84L34 52L58 74L98 30L132 68L164 42L206 82L242 48L300 92V134Z")
    + p("a", "M34 52l-10 9 7-1 5 5 6-4 5 1ZM98 30L82 48l9-2 6 7 8-6 9 1ZM164 42l-12 10 8 0 5 6 6-5 6 1ZM242 48l-13 13 8-2 6 6 6-6 8 1Z");
  const cypress = (x, y, h) => p("leaf", `M${x} ${y}Q${n(x - h * 0.16)} ${n(y - h * 0.3)} ${x} ${y - h}Q${n(x + h * 0.16)} ${n(y - h * 0.3)} ${x} ${y}Z`) + p("leaf lit", `M${x} ${y}Q${n(x + h * 0.04)} ${n(y - h * 0.4)} ${x} ${y - h}Q${n(x + h * 0.16)} ${n(y - h * 0.3)} ${x} ${y}Z`);
  const pine = (x, y, h) => box("trunk", x - h * 0.025, y - h * 0.14, h * 0.05, h * 0.14) + each(4, i => { const top = y - h + i * h * 0.17, w = h * (0.12 + i * 0.055), b = top + h * 0.33; return p("leaf", `M${n(x)} ${n(top)}L${n(x + w)} ${n(b)}Q${n(x)} ${n(b - 2)} ${n(x - w)} ${n(b)}Z`) + p("leaf lit", `M${n(x)} ${n(top)}L${n(x + w)} ${n(b)}l${n(-w * 0.6)} -1Z`); });
  const clock = (cx, cy, r) => dot("a", cx, cy, r) + dot("w", cx, cy, r * 0.8) + p("k", `M${cx} ${cy}v${n(-r * 0.55)}M${cx} ${cy}l${n(r * 0.4)} ${n(r * 0.25)}`);
  const spire = (cx, y, w, h) => p("b", `M${n(cx - w / 2)} ${y}L${cx} ${y - h}L${n(cx + w / 2)} ${y}Z`) + p("a", `M${n(cx + w * 0.14)} ${y}L${cx} ${y - h}L${n(cx + w / 2)} ${y}Z`) + p("c", `M${n(cx - w / 2)} ${y}L${cx} ${y - h}L${n(cx - w * 0.3)} ${y}Z`);
  const cross = (cx, y, h = 9) => box("a", cx - 0.6, y - h, 1.2, h) + box("a", cx - h * 0.28, y - h * 0.72, h * 0.56, 1.2);
  const flag = (x, y, h = 10) => box("a", x - 0.4, y - h, 0.8, h) + p("a", `M${x} ${y - h}q4-2 8 0t0 5q-4-2-8 0Z`);
  const boat = (x, y, s) => put(x, y, s, p("d", "M0 0q20 6 40 0l-5 7H6Z") + p("a", "M0 0q20 6 40 0v1.200q-20 6-40 0Z"));
  const steps = (cx, y, w, count, grow = 12, h = 3) => each(count, i => box("b", cx - w / 2 - i * grow / 2, y + i * h, w + i * grow, h) + box("a", cx - w / 2 - i * grow / 2, y + i * h, w + i * grow, 0.8));

  // The curved tower of a northern temple, ribbed, with its round stone and pot on top
  function shikhara(cx, y, w, h, bands = 6) {
    const r = w / 2, side = s => `C${n(cx + s * r)} ${n(y - h * 0.5)} ${n(cx + s * r * 0.62)} ${n(y - h * 0.82)} ${n(cx + s * r * 0.3)} ${n(y - h * 0.9)}`;
    return p("b", `M${n(cx - r)} ${y}${side(-1)}H${n(cx + r * 0.3)}C${n(cx + r * 0.62)} ${n(y - h * 0.82)} ${n(cx + r)} ${n(y - h * 0.5)} ${n(cx + r)} ${y}Z`)
      + p("c", `M${n(cx - r)} ${y}${side(-1)}h${n(r * 0.12)}C${n(cx - r * 0.45)} ${n(y - h * 0.8)} ${n(cx - r * 0.7)} ${n(y - h * 0.5)} ${n(cx - r * 0.7)} ${y}Z`)
      + p("a", `M${n(cx + r * 0.62)} ${y}C${n(cx + r * 0.62)} ${n(y - h * 0.5)} ${n(cx + r * 0.4)} ${n(y - h * 0.8)} ${n(cx + r * 0.18)} ${n(y - h * 0.9)}h${n(r * 0.12)}C${n(cx + r * 0.62)} ${n(y - h * 0.82)} ${n(cx + r)} ${n(y - h * 0.5)} ${n(cx + r)} ${y}Z`)
      + p("k", each(bands, i => { const t = (i + 1) / (bands + 1), half = r * (1 - 0.55 * t * t); return `M${n(cx - half)} ${n(y - h * 0.86 * t)}h${n(half * 2)}`; }) + `M${n(cx - r * 0.24)} ${y}Q${n(cx - r * 0.26)} ${n(y - h * 0.6)} ${n(cx - r * 0.1)} ${n(y - h * 0.9)}M${n(cx + r * 0.24)} ${y}Q${n(cx + r * 0.26)} ${n(y - h * 0.6)} ${n(cx + r * 0.1)} ${n(y - h * 0.9)}`)
      + `<ellipse class="a" cx="${cx}" cy="${n(y - h * 0.92)}" rx="${n(r * 0.42)}" ry="${n(h * 0.03 + 0.6)}"/>` + finial(cx, y - h * 0.94, h * 0.13 + 2);
  }
  // The stepped gate tower of a southern temple
  function gopuram(cx, y, w, h, rows = 6) {
    const step = h * 0.62 / rows, foot = h * 0.24;
    const level = r => { const b = y - foot - r * step, half = w / 2 * (0.94 - r * 0.42 / rows), count = Math.max(3, rows + 1 - r), gap = half * 2 / count;
      return p("b", `M${n(cx - half)} ${n(b)}l1.600${n(-step)}h${n(half * 2 - 3.2)}l1.600 ${n(step)}Z`) + box("a", cx + half * 0.84, b - step, half * 0.12, step) + box("c", cx - half * 0.97, b - step, half * 0.16, step)
        + each(count, i => { const x = cx - half + gap * (i + 0.5); return dot(i > count / 2 ? "a" : "b", x, b - step * 0.62, Math.min(gap * 0.34, step * 0.36)) + round("d", x, b - 0.4, Math.min(gap * 0.4, step * 0.5), step * 0.62); })
        + round("w", cx, b - 0.4, Math.min(gap * 0.46, step * 0.52), step * 0.66) + ledge(cx - half - 1, b - 0.6, half * 2 + 2, 1); };
    const t = y - foot - rows * step, v = w * 0.26;
    return wall(cx - w / 2, y - foot, w, foot, w * 0.05) + ledge(cx - w / 2 - 2, y - foot - 1, w + 4, 1.6) + box("a", cx - w * 0.11, y - foot * 0.86, w * 0.22, foot * 0.86) + box("d", cx - w * 0.085, y - foot * 0.78, w * 0.17, foot * 0.78) + box("w dim", cx - w * 0.05, y - foot * 0.62, w * 0.1, foot * 0.62)
      + each(rows, r => level(rows - 1 - r)) + p("b", `M${n(cx - v)} ${n(t)}q-1 ${n(-h * 0.12)} ${n(v * 0.3)} ${n(-h * 0.12)}h${n(v * 1.4)}q${n(v * 0.3)} 0 ${n(v * 0.3)} ${n(h * 0.12)}Z`) + p("a", `M${n(cx + v * 0.5)} ${n(t)}q0 ${n(-h * 0.1)} -${n(v * 0.2)} ${n(-h * 0.12)}h${n(v * 0.4)}q${n(v * 0.3)} 0 ${n(v * 0.3)} ${n(h * 0.12)}Z`)
      + each(5, i => finial(cx - v * 0.7 + i * v * 0.35, t - h * 0.115, h * 0.055 + 1));
  }
  const minaret = (x, foot, h, w = 7) => box("b", x - w / 2, foot - h, w, h) + box("c", x - w / 2, foot - h, w * 0.3, h) + box("a", x + w * 0.24, foot - h, w * 0.26, h)
    + [0.36, 0.7, 1].map(t => ledge(x - w * 0.75, foot - h * t, w * 1.5, 1.4)).join("") + kiosk(x, foot - h, w * 1.25, w * 2.1);
  // A wide palace front: two rows of arches
  const front = (x, y, w, h, count) => wall(x, y, w, h, 3) + ledge(x - 2, y - 2, w + 4, 2) + windows(count, x + w / count / 2, y + h * 0.46, w / count, w / count * 0.42, h * 0.32) + ledge(x - 1, y + h * 0.52, w + 2, 1.2) + windows(count, x + w / count / 2, y + h - 1, w / count, w / count * 0.42, h * 0.34);

  return {
    /* Rumi Darwaza */
    Lucknow: () => wall(38, 84, 62, 50, 3) + wall(200, 84, 62, 50, 3) + ledge(36, 82, 66) + ledge(198, 82, 66) + windows(4, 48, 106, 14, 5.5, 14) + windows(4, 48, 131, 14, 5.5, 16) + windows(4, 210, 106, 14, 5.5, 14) + windows(4, 210, 131, 14, 5.5, 16) + kiosk(46, 82, 14, 24) + kiosk(254, 82, 14, 24)
      + p("b", "M92 134V72Q94 30 150 20Q206 30 208 72V134Z") + p("c", "M92 134V72Q94 30 150 20Q104 36 102 72V134Z") + p("a", "M208 134V72Q206 30 150 20Q198 36 200 72V134Z")
      + each(13, i => { const a = Math.PI * (i + 0.5) / 13, x = 150 - Math.cos(a) * 57, y = 76 - Math.sin(a) * 54; return p(i > 6 ? "a" : "b", `M${n(x - 3.4)} ${n(y + 2)}Q${n(x - 4)} ${n(y - 5)} ${n(x - Math.cos(a) * 5)} ${n(y - Math.sin(a) * 8 - 2)}Q${n(x + 4)} ${n(y - 5)} ${n(x + 3.4)} ${n(y + 2)}Z`); })
      + arch("a", 150, 134, 88, 94) + arch("c", 150, 134, 83, 90) + arch("b", 150, 134, 72, 80) + p("l", each(9, i => `M150 58L${108 + i * 10.5} ${96 - Math.abs(4 - i) * -3}`)) + gate(arch, 150, 134, 34, 48) + windows(2, 121, 104, 58, 6, 13) + kiosk(150, 24, 15, 21) + ground(30, 240),

    /* Rajwada */
    Indore: () => wall(18, 92, 70, 42, 3) + wall(212, 92, 70, 42, 3) + ledge(16, 90, 74) + ledge(210, 90, 74) + windows(5, 27, 112, 13, 5, 13) + windows(5, 27, 132, 13, 5, 14) + windows(5, 221, 112, 13, 5, 13) + windows(5, 221, 132, 13, 5, 14)
      + wall(88, 36, 124, 98, 4) + each(4, r => ledge(85, 34 + r * 19, 130, 1.8) + each(9, i => i === 4 ? "" : box("c", 92 + i * 13, 37.5 + r * 19, 11, 14) + arch(i % 3 ? "w dim" : "w", 97.5 + i * 13, 51 + r * 19, 6.6, 11.5) + box("a", 92 + i * 13, 48 + r * 19, 11, 0.9)))
      + wall(134, 22, 32, 90, 3) + each(4, r => arch("d", 150, 50 + r * 18, 17, 15) + arch("w", 150, 50 + r * 18, 13, 13) + box("a", 138, 46 + r * 18, 24, 1) + ledge(132, 51 + r * 18, 36, 1.2)) + ledge(130, 20.5, 40) + dome(150, 20.5, 26, 11, 0.04, 6) + kiosk(96, 34, 15, 22) + kiosk(204, 34, 15, 22) + gate(arch, 150, 134, 21, 26) + ground(10, 280),

    /* Taj-ul-Masajid */
    Bhopal: () => minaret(72, 134, 92, 13) + minaret(228, 134, 92, 13) + wall(82, 78, 136, 56, 4) + ledge(80, 76, 140) + merlons(84, 76, 134, 4, 4)
      + dome(110, 72, 34, 27, 0.14, 10) + dome(190, 72, 34, 27, 0.14, 10) + dome(150, 66, 44, 37, 0.14, 12) + box("b", 133, 65, 34, 10) + box("a", 163, 65, 4, 10)
      + each(6, i => gate(arch, [94, 109, 124, 176, 191, 206][i], 134, 9, 34)) + wall(131, 72, 38, 62, 2) + ledge(129, 70, 42) + gate(arch, 150, 134, 24, 50) + p("l", "M84 92h46M170 92h46") + ground(40, 220),

    /* Chinese fishing nets */
    Kochi: () => { const net = (x, s) => put(x, 0, s, S("M0 132L34 92M10 132L34 92M34 92L70 20M34 92L104 48M34 92L4 66", "b", 2.6) + S("M34 92L70 20", "a", 1) + S("M70 20L50 78M70 20L112 74M104 48L50 78M104 48L112 74M4 66L70 20", "a", 0.8)
      + p("l", each(8, i => `M${50 + i * 7.75} ${n(78 - i * 0.5)}Q${n(66 + i * 3.6)} ${n(108 - Math.abs(4 - i))} 82 110`) + "M50 78Q81 92 112 74M56 90Q81 102 106 87M66 101Q82 108 97 99") + each(4, i => box("c", 2 + i * 4, 66 + i * 4 + 0, 0.8, 9) + dot("d", 2.4 + i * 4, 77 + i * 4, 2.2)) + box("c", -4, 118, 30, 3) + box("a", -4, 118, 30, 0.9));
      return palm(28, 130, 62, -6) + palm(50, 130, 44, 5) + net(176, 1) + net(66, 1.06) + water(126) + boat(20, 126, 0.9); },

    /* Padmanabhaswamy Temple */
    Thiruvananthapuram: () => palm(30, 134, 70, -6) + palm(54, 134, 48, 5) + palm(250, 134, 52, -5) + palm(274, 134, 74, 6) + wall(62, 108, 176, 26, 3) + ledge(60, 106, 180) + gopuram(150, 134, 128, 114, 7) + steps(150, 131, 62, 3, 14) + ground(14, 272),

    /* The towers of Cyber City */
    Gurugram: () => { const tower = (x, y, w, slope) => p("b", `M${x} 134V${y + slope}L${x + w} ${y}V134Z`) + p("c", `M${x} 134V${y + slope}l${n(w * 0.22)} ${n(-slope * 0.22)}V134Z`) + p("a", `M${n(x + w * 0.86)} 134V${n(y + slope * 0.14)}L${x + w} ${y}V134Z`) + each(Math.floor((126 - y - slope) / 7), r => box(r % 3 === 1 ? "w dim" : "w", x + w * 0.28, y + slope + 6 + r * 7, w * 0.24, 3.6) + box(r % 4 === 2 ? "w" : "w dim", x + w * 0.56, y + slope + 6 + r * 7, w * 0.24, 3.6)) + p("k", `M${n(x + w * 0.54)} 134V${y + slope}`);
      return tower(20, 78, 26, 0) + tower(52, 40, 30, 10) + tower(196, 26, 32, 14) + tower(250, 70, 28, 0) + tower(90, 62, 26, 0) + tower(170, 58, 24, 8)
        + p("b", "M118 134V30Q142 8 166 30V134Z") + p("c", "M118 134V30Q124 23 130 20V134Z") + p("a", "M160 134V25Q164 28 166 30V134Z") + each(13, r => box(r % 3 ? "w" : "w dim", 133, 32 + r * 7, 11, 4) + box(r % 4 ? "w dim" : "w", 147, 32 + r * 7, 11, 4)) + S("M142 20V6", "a", 1.2)
        + box("b", 0, 113, 300, 4) + box("a", 0, 112, 300, 1.2) + each(7, i => box("c", 18 + i * 44, 117, 5, 17)) + put(196, 104.5, 1, box("a", 0, 0, 68, 7) + box("w", 3, 1.6, 62, 3)) + tree(48, GROUND, 6) + tree(238, GROUND, 6) + ground(6, 288); },

    /* Ghanta Ghar, the six-sided clock tower */
    Dehradun: () => p("c", "M0 134V96Q40 74 80 90T160 82T236 86T300 80V134Z") + tree(40, GROUND, 11) + tree(66, GROUND, 8) + tree(236, GROUND, 8) + tree(262, GROUND, 11)
      + p("c", "M122 134V32h14V134Z") + box("b", 136, 32, 28, 102) + box("a", 164, 32, 14, 102) + [32, 62, 98].map(y => ledge(119, y - 2, 62, 2.4)).join("") + clock(150, 47, 10.5) + `<ellipse class="w dim" cx="129" cy="47" rx="4" ry="8.500"/><ellipse class="w" cx="171" cy="47" rx="4" ry="8.500"/>`
      + windows(1, 150, 92, 1, 11, 23) + windows(1, 129, 92, 1, 5, 20) + arch("d", 171, 92, 6, 22) + gate(arch, 150, 134, 16, 28) + arch("d", 129, 134, 7, 23) + arch("d", 171, 134, 7, 23)
      + p("b", "M126 30L136 16H164L174 30Z") + p("a", "M160 16h4l10 14h-9Z") + kiosk(150, 16, 18, 14) + steps(150, 128, 84, 2, 16) + ground(20, 260),

    /* Kamakhya Temple on its hill */
    Guwahati: () => hill("c", "M0 134V112Q60 84 150 88T300 108V134Z") + tree(24, 116, 9) + tree(276, 112, 10) + palm(48, 112, 40, -4)
      + wall(166, 88, 86, 46, 3) + p("b", "M160 88Q208 66 258 88Z") + p("a", "M214 77.500Q240 80 258 88h-14Z") + finial(208, 78, 7) + windows(5, 176, 131, 17, 7, 22) + [186, 230].map(x => dome(x, 82, 15, 11, 0.06, 6)).join("")
      + wall(74, 82, 84, 52, 4) + ledge(71, 80, 90, 2.4) + p("b", "M78 80Q74 34 116 22Q158 34 154 80Z") + p("c", "M78 80Q74 34 116 22Q88 36 90 80Z") + p("a", "M144 80Q148 38 116 22Q158 34 154 80Z")
      + p("k", "M97 80Q94 44 116 22M108 80Q108 46 116 22M124 80Q124 46 116 22M135 80Q138 44 116 22") + each(5, i => S(`M${n(79 + i * i * 0.9)} ${72 - i * 9}Q116 ${n(78 - i * 9)} ${n(153 - i * i * 0.9)} ${72 - i * 9}`, "a", 0.8)) + finial(116, 23, 13)
      + [82, 150].map(x => dome(x, 80, 13, 15, 0.08, 6)).join("") + gate(arch, 116, 134, 18, 32) + windows(2, 90, 124, 52, 8, 20) + ground(16, 268),

    /* The cathedral, up its stairs among the pines */
    Shillong: () => hill("c", "M0 134V108Q70 92 150 104T300 100V134Z") + pine(26, 128, 62) + pine(50, 132, 44) + pine(252, 132, 46) + pine(276, 128, 66) + wall(84, 74, 132, 44, 3) + ledge(82, 72, 136) + windows(3, 96, 108, 13, 6, 22) + windows(3, 178, 108, 13, 6, 22)
      + [112, 188].map(x => wall(x - 9, 48, 18, 70, 2.4) + spire(x, 48, 20, 26) + cross(x, 23, 8) + windows(1, x, 70, 1, 6, 15)).join("") + wall(121, 56, 58, 62, 3) + p("b", "M118 56L150 26L182 56Z") + p("a", "M150 26L182 56h-8L150 33Z") + cross(150, 27, 13) + dot("a", 150, 60, 9.5) + dot("w", 150, 60, 7.6) + p("k", "M150 52.400v15.200M142.4 60h15.200M144.6 54.600l10.800 10.800M155.4 54.600l-10.800 10.800")
      + gate(arch, 150, 118, 17, 30) + arch("d", 130, 118, 9, 23) + arch("d", 170, 118, 9, 23) + steps(150, 118, 70, 5, 16, 3.4) + ground(10, 280),

    /* Lingaraj Temple */
    Bhubaneswar: () => palm(26, 134, 58, -5) + palm(276, 134, 62, 5) + wall(36, 112, 228, 22, 3) + ledge(34, 110, 232)
      + shikhara(66, 112, 22, 38, 4) + shikhara(246, 112, 20, 34, 4) + wall(148, 98, 46, 36, 3) + each(5, i => box("b", 150 + i * 4.4, 94 - i * 5, 42 - i * 8.8, 5) + box("a", 149 + i * 4.4, 93 - i * 5, 44 - i * 8.8, 1.3)) + finial(171, 71, 9) + wall(196, 104, 36, 30, 3) + each(4, i => box("b", 198 + i * 4.4, 100 - i * 4, 32 - i * 8.8, 4) + box("a", 197 + i * 4.4, 99 - i * 4, 34 - i * 8.8, 1.2)) + finial(214, 85, 7)
      + wall(86, 98, 60, 36, 4) + shikhara(116, 99, 58, 90, 11) + flag(116, 8, 6) + windows(1, 116, 92, 1, 9, 17) + gate(arch, 171, 134, 13, 24) + gate(arch, 214, 134, 11, 20) + windows(2, 101, 130, 30, 7, 18) + ground(10, 280),

    /* Golghar, with a stair winding up each side */
    Patna: () => tree(32, GROUND, 11) + tree(270, GROUND, 11) + p("b", "M72 134Q70 46 150 32Q230 46 228 134Z") + p("c", "M72 134Q70 46 150 32Q90 54 92 134Z") + p("a", "M208 134Q212 54 150 32Q230 46 228 134Z")
      + S("M80 132Q92 82 148 39", "a", 3.4) + S("M80 130Q92 80 148 37", "d", 0.8) + S("M220 132Q208 82 152 39", "a", 3.4) + S("M220 130Q208 80 152 37", "d", 0.8) + p("k", "M112 60Q150 68 188 60M98 84Q150 94 202 84M90 108Q150 120 210 108")
      + box("b", 141, 25, 18, 9) + box("a", 139, 23.5, 22, 1.8) + box("a", 155, 25, 4, 9) + box("w", 147, 27, 5, 7) + finial(150, 24, 7) + gate(round, 150, 134, 20, 34) + ground(24, 252),

    /* The submarine museum on the beach */
    Visakhapatnam: () => hill("c", "M176 112Q214 62 244 66T300 84V112Z") + palm(26, 126, 62, -5) + palm(50, 126, 44, 5) + palm(278, 126, 50, 4)
      + p("b", "M44 98Q52 84 82 82H222Q250 84 262 96Q250 112 220 113H78Q52 112 44 98Z") + p("a", "M44 98Q52 84 82 82H222Q250 84 262 96Q246 87 220 86H82Q56 88 44 98Z") + p("c", "M50 104Q62 112 78 113H220Q244 112 256 103Q240 107 220 107H78Q60 107 50 104Z")
      + p("b", "M128 82L132 56H172L180 82Z") + p("a", "M164 56h8l8 26h-9Z") + p("c", "M128 82L132 56h7L136 82Z") + box("a", 130, 55, 44, 1.6) + S("M142 55V34M150 55V26M158 55V40", "a", 1.6) + box("a", 148, 26, 7, 2) + each(3, i => box("w", 142 + i * 8, 62, 4.6, 4)) + each(14, i => dot("d", 82 + i * 10.4, 97, 1)) + p("c", "M44 98l-8-14h10l8 8ZM44 98l-8 14h10l8-7Z") + S("M36 90V106", "a", 2)
      + [84, 150, 214].map(x => p("d", `M${x - 9} 112h18l4 14h-26Z`) + box("a", x - 12, 124.5, 24, 1.2)).join("") + S("M182 126L196 112M188 126L202 112", "a", 1) + box("b", 0, 126, 300, 15) + box("a", 0, 126, 300, 1.2) + p("l", "M20 133h34M88 136h40M160 132h30M220 136h44"),

    /* The tall flag at Marine Drive, Telibandha lake */
    Raipur: () => tree(24, 126, 12) + tree(52, 126, 9) + tree(248, 126, 10) + tree(276, 126, 13) + S("M150 126V10", "a", 2.2) + S("M149 126V10", "c", 0.8) + dot("a", 150, 8.5, 2.2) + p("b", "M151 13Q172 6 190 13T232 12V22Q212 27 190 22T151 23Z") + p("a", "M151 23Q172 16 190 22T232 22V32Q212 37 190 32T151 33Z") + p("b", "M151 33Q172 26 190 32T232 32V42Q212 47 190 42T151 43Z") + `<circle class="beam c" cx="191" cy="27.500" r="4" stroke-width="1"/>`
      + steps(150, 114, 32, 4, 14) + each(13, i => box("b", 6 + i * 24, 119, 1.8, 8)) + box("a", 0, 118, 300, 1.4) + each(6, i => i === 2 || i === 3 ? "" : box("c", 78 + i * 28, 92, 1.4, 34) + dot("w", 78.7 + i * 28, 90, 2.6)) + box("b", 0, 126, 300, 3) + water(129) + boat(60, 131, 0.7) + boat(210, 131, 0.8),

    /* Christ Church on the Ridge */
    Shimla: () => peaks() + pine(24, 134, 68) + pine(48, 134, 48) + pine(256, 134, 52) + pine(280, 134, 74) + wall(134, 80, 92, 54, 3) + p("b", "M128 82L140 56H222L232 82Z") + p("a", "M212 56h10l10 26h-12Z") + p("k", "M146 62h74M142 70h82") + windows(4, 160, 126, 17, 7.5, 28)
      + wall(84, 52, 44, 82, 4) + ledge(81, 50, 50, 2.2) + [86, 126].map(x => spire(x, 50, 7, 16)).join("") + merlons(91, 50, 32, 4, 5) + windows(2, 98, 78, 16, 6.5, 19) + clock(106, 91, 7) + gate(arch, 106, 134, 16, 27) + p("b", "M130 134V92L146 74L162 92V134Z") + p("a", "M146 74L162 92h-6L146 80Z") + arch("a", 146, 122, 17, 32) + arch("w", 146, 122, 14, 29) + p("k", "M146 122v-29M139 108h14") + cross(146, 75, 8) + ground(8, 284),

    /* A houseboat and a shikara on Dal Lake */
    Srinagar: () => peaks() + p("c", "M0 112Q60 98 130 106T300 100V122H0Z") + cypress(20, 118, 40) + cypress(34, 118, 50) + cypress(278, 118, 46) + cypress(264, 118, 36) + water(116)
      + p("d", "M66 122H230L220 131H78Z") + p("a", "M66 122H230l-1.500 1.600H68Z") + wall(82, 88, 134, 34, 3) + p("b", "M74 88L88 74H210L224 88Z") + p("a", "M198 74h12l14 14h-14Z") + each(24, i => p("a", `M${74 + i * 6.25} 88h6.250l-3.125 4Z`)) + windows(6, 112, 114, 18, 9, 17, round) + box("d", 82, 92, 16, 30) + S("M84 122V92M91 122V92M98 122V92", "a", 1.4) + box("a", 82, 109, 16, 1.2)
      + put(16, 122, 1, p("b", "M0 6Q30 16 70 2Q56 14 36 14H16Z") + p("a", "M0 6Q30 16 70 2q-34 11-70 6Z") + S("M16 9V-8M42 9V-8", "a", 1.4) + p("a", "M10-8Q29-20 48-8Z") + p("b", "M10-8Q29-20 30-13L24-8Z")),

    /* The falls that give the city its name */
    Ranchi: () => p("b", "M0 134V48Q30 38 62 44L112 46V134Z") + p("c", "M0 134V48q14-6 22-6L30 134ZM52 44l12 90H50L42 60Z") + p("a", "M96 45l16 1V134H100Z") + p("b", "M188 134V46L238 42Q270 36 300 50V134Z") + p("c", "M188 134V46h12l6 88ZM246 41l10 93h-14L232 60Z") + p("a", "M284 42l16 8V134H288Z")
      + p("c", "M112 134V46H188V134Z") + p("a", "M116 46Q150 40 184 46L190 128H110Z") + p("k", "M124 48L120 126M132 46L129 126M141 45L140 126M150 44V126M159 45L160 126M168 46L171 126M177 48L180 126") + p("l", "M112 46Q150 38 188 46") + each(9, i => dot("a", 106 + i * 11, 125 + (i % 2) * 3, 6 - (i % 3))) + tree(22, 46, 10) + tree(48, 44, 13) + tree(82, 46, 9) + tree(214, 46, 10) + tree(246, 42, 13) + tree(278, 45, 9) + water(130) + p("d", "M70 134q6-12 20-10t14 10ZM196 134q8-13 22-9t14 9Z"),

    /* Deekshabhoomi */
    Nagpur: () => tree(24, GROUND, 9) + tree(276, GROUND, 9) + wall(44, 96, 212, 30, 4) + ledge(40, 94, 220, 2.4) + each(12, i => box("d", 53 + i * 17, 99, 9, 27) + box("a", 62 + i * 17, 98, 2, 28)) + p("b", "M78 94Q74 30 150 26Q226 30 222 94Z") + p("c", "M78 94Q74 30 150 26Q96 38 98 94Z") + p("a", "M202 94Q204 38 150 26Q226 30 222 94Z") + S("M82 80Q150 88 218 80M80 87Q150 95 220 87", "a", 1)
      + box("b", 141, 18, 18, 9) + box("a", 139, 17, 22, 1.6) + S("M150 17V3", "a", 1.6) + [13, 9.5, 6].map((y, i) => box("a", 144 + i * 1.6, y, 12 - i * 3.2, 1.3)).join("") + wall(130, 82, 40, 44, 3) + p("b", "M126 82Q150 60 174 82Z") + ledge(126, 81, 48) + gate(round, 150, 126, 20, 34) + steps(150, 126, 84, 3, 20) + ground(12, 276),

    /* Matrimandir, the golden globe at Auroville */
    Puducherry: () => tree(30, GROUND, 15) + tree(62, GROUND, 9) + tree(240, GROUND, 9) + tree(270, GROUND, 15) + `<ellipse class="b" cx="150" cy="78" rx="60" ry="51"/>` + p("c", "M150 27A60 51 0 0 0 150 129A74 60 0 0 1 150 27Z") + p("a", "M176 32A60 51 0 0 1 176 124A64 60 0 0 0 176 32Z")
      + each(7, r => { const y = 40 + r * 12.6, half = 60 * Math.sqrt(1 - ((y - 78) / 51) ** 2) - 5, count = Math.round(half / 6.2); return each(count, i => { const u = ((i + 0.5) / count) * 2 - 1, x = 150 + Math.sin(u * 1.35) * half; return `<ellipse class="${(i + r) % 4 === 0 ? "w" : u > 0.2 ? "a" : "c"}" cx="${n(x)}" cy="${n(y)}" rx="${n(4.2 * Math.cos(u * 1.2))}" ry="4.300"/>`; }); })
      + p("b", "M78 134Q88 108 118 116L126 134ZM222 134Q212 108 182 116L174 134Z") + p("a", "M222 134Q212 108 182 116q24-2 30 18Z") + gate(round, 150, 134, 18, 20) + ground(12, 276),

    /* Marudhamalai Temple on its hill */
    Coimbatore: () => p("c", "M0 134V104L40 84L78 96L120 66L186 62L232 86L264 78L300 98V134Z") + p("b", "M58 134Q90 96 150 92T252 134Z") + tree(38, 122, 9) + tree(262, 122, 9) + palm(76, 112, 36, -4) + palm(226, 112, 36, 4) + gopuram(150, 96, 62, 84, 6) + wall(100, 82, 20, 16, 2) + wall(180, 82, 20, 16, 2) + dome(110, 82, 13, 9, 0.05, 5) + dome(190, 82, 13, 9, 0.05, 5) + each(10, i => box("a", 140 - i * 1.7, 97 + i * 3.8, 20 + i * 3.4, 1.4) + box("d", 140 - i * 1.7, 98.4 + i * 3.8, 20 + i * 3.4, 2.2)) + ground(0, 300),

    /* The Golden Temple in its pool */
    Amritsar: () => box("b", 0, 108, 300, 14) + box("a", 0, 107, 300, 1.4) + each(22, i => arch("d", 8 + i * 13.6, 121, 7, 10)) + kiosk(22, 107, 15, 26) + kiosk(278, 107, 15, 26)
      + wall(94, 70, 112, 52, 4) + ledge(90, 94, 120, 2.2) + ledge(91, 68, 118, 2.2) + windows(7, 104, 91, 15.3, 7, 16) + windows(3, 104, 119, 15.3, 8, 18) + windows(3, 165, 119, 15.3, 8, 18) + wall(118, 56, 64, 12, 3) + ledge(116, 54.5, 68, 1.8) + windows(6, 126, 66, 9.6, 4.4, 8)
      + [98, 202].map(x => kiosk(x, 68, 15, 23)).join("") + [122, 178].map(x => kiosk(x, 54.5, 9, 14)).join("") + dome(150, 54.5, 40, 29, 0.16, 11) + p("k", "M150 26q-9 9-10 28M150 26q9 9 10 28M150 26V54") + gate(arch, 150, 122, 17, 25) + water(122) + p("a", "M136 122h28l8 19h-44Z") + p("b", "M140 122h20l5 19h-30Z") + p("k", "M137 128h26M135 134h30"),

    /* Rumtek Monastery */
    Gangtok: () => { const roof = (cx, y, w, h) => p("a", `M${cx - w / 2 - 6} ${y}q8-2 12${-h}H${cx + w / 2 - 6}q4 ${h - 2} 12 ${h}l-3 2.500H${cx - w / 2 - 3}Z`) + p("b", `M${cx - w / 2 - 6} ${y}q8-2 12${-h}h${n(w * 0.7)}l-8 ${h}Z`);
      return peaks() + S("M34 134V40M52 134V54M266 134V40M248 134V54", "a", 1) + [34, 52, 248, 266].map((x, i) => p(i % 2 ? "b" : "a", `M${x} ${i === 1 || i === 2 ? 56 : 42}h7v52l-7 3Z`)).join("") + wall(66, 88, 168, 46, 4) + box("c", 66, 88, 168, 7) + each(16, i => dot("a", 73 + i * 10.3, 91.5, 1.7)) + ledge(63, 86, 174) + windows(3, 82, 124, 17, 9, 18, box2) + windows(3, 184, 124, 17, 9, 18, box2)
        + wall(96, 58, 108, 28, 4) + box("c", 96, 58, 108, 6) + ledge(93, 56.5, 114) + windows(6, 110, 82, 16, 8, 14, box2) + roof(150, 55, 90, 13) + wall(128, 32, 44, 11, 2) + roof(150, 32, 42, 11) + finial(150, 21, 9) + each(2, i => dot("a", 142 + i * 16, 60.5, 2.2)) + box("d", 134, 98, 32, 36) + S("M134 134V98M145 134V98M155 134V98M166 134V98", "a", 2) + box("w", 147, 106, 6, 28) + ground(10, 280); },

    /* Shanti Stupa */
    Leh: () => peaks() + p("b", "M0 134V120Q80 100 150 108T300 118V134Z") + steps(150, 112, 132, 5, 18, 4.6) + wall(92, 92, 116, 20, 4) + ledge(88, 90, 124, 2.2) + each(11, i => box("c", 98 + i * 10, 95, 6, 12) + dot("a", 101 + i * 10, 101, 1.8)) + wall(104, 76, 92, 14, 3) + ledge(101, 74, 98, 2)
      + p("b", "M108 74Q104 34 150 32Q196 34 192 74Z") + p("c", "M108 74Q104 34 150 32Q118 38 120 74Z") + p("a", "M180 74Q182 38 150 32Q196 34 192 74Z") + round("a", 150, 74, 26, 30) + round("d", 150, 74, 21, 26.5) + dot("w", 150, 57, 4) + p("w", "M142 72q1-10 8-11q7 1 8 11Z") + box("b", 139, 24, 22, 9) + box("a", 137, 23, 26, 1.6) + spire(150, 23, 13, 17) + finial(150, 7, 6),

    /* Mysore Palace */
    Mysuru: () => front(22, 86, 256, 44, 18) + wall(128, 60, 44, 74, 4) + wall(16, 74, 24, 60, 3) + wall(260, 74, 24, 60, 3) + ledge(14, 72, 28) + ledge(258, 72, 28) + windows(1, 28, 92, 1, 9, 15) + windows(1, 272, 92, 1, 9, 15) + dome(28, 72, 24, 18, 0.1, 8) + dome(272, 72, 24, 18, 0.1, 8)
      + [70, 100, 200, 230].map((x, i) => wall(x - 9, 70, 18, 16, 2) + ledge(x - 11, 68.5, 22, 1.6) + windows(2, x - 4, 83, 8, 4, 9) + dome(x, 68.5, i % 3 ? 20 : 17, i % 3 ? 16 : 13, 0.1, 7)).join("") + ledge(125, 58, 50) + windows(3, 138, 80, 12, 6.5, 16) + wall(137, 36, 26, 22, 2) + ledge(134, 34.5, 32) + windows(3, 143, 55, 7, 4, 13) + dome(150, 34.5, 28, 22, 0.12, 9) + gate(arch, 150, 134, 24, 42) + ground(6, 288),

    /* Trimbakeshwar */
    Nashik: () => p("c", "M0 134V88L36 62L70 58L96 84L190 78L226 50L262 54L300 86V134Z") + wall(150, 94, 86, 40, 3) + ledge(148, 92, 90) + each(4, i => p("b", `M${158 + i * 4} ${92 - i * 5}h${70 - i * 8}l-4-5h${-62 + i * 8}Z`) + box("a", 160 + i * 4, 87 - i * 5, 66 - i * 8, 1.2)) + finial(193, 73, 10) + windows(2, 166, 126, 54, 9, 22) + gate(arch, 193, 134, 17, 32)
      + wall(72, 90, 82, 44, 4) + [[84, 44, 24], [142, 44, 24], [98, 60, 28], [128, 60, 28]].map(([x, h, w]) => shikhara(x, 91, w, h, 5)).join("") + shikhara(113, 91, 42, 82, 9) + flag(113, 9, 6) + windows(3, 90, 126, 23, 9, 22) + steps(113, 128, 90, 2, 10) + ground(20, 260),

    /* The domes of the Dalit Prerna Sthal */
    Noida: () => tree(18, GROUND, 9) + tree(282, GROUND, 9) + wall(42, 104, 216, 30, 4) + ledge(39, 102, 222) + each(12, i => i === 5 || i === 6 ? "" : box("d", 50 + i * 17.6, 107, 10, 27) + box("a", 60 + i * 17.6, 106, 2, 28)) + [70, 230].map(x => wall(x - 20, 84, 40, 18, 3) + ledge(x - 22, 82, 44) + windows(3, x - 11, 101, 11, 5.5, 13) + dome(x, 82, 34, 25, 0.02, 7)).join("")
      + wall(112, 72, 76, 62, 4) + ledge(109, 70, 82, 2.4) + windows(4, 124, 92, 17.3, 7, 15) + dome(150, 70, 66, 44, 0.02, 11) + p("k", "M150 26Q130 40 128 70M150 26Q170 40 172 70M150 26V70") + gate(arch, 150, 134, 24, 34) + [28, 272].map(x => box("c", x - 10, 122, 20, 12) + p("b", `M${x - 8} 122v-8q0-7 8-7h3q5 0 5 5v10h-3v-6h-6v6Z`) + dot("a", x + 6, 111, 3.6)).join("") + ground(8, 284),

    /* The ghats at Varanasi */
    Varanasi: () => shikhara(46, 86, 24, 56, 6) + shikhara(86, 84, 32, 76, 8) + shikhara(222, 86, 28, 66, 7) + flag(86, 9, 6) + wall(104, 52, 50, 40, 3) + ledge(102, 50, 54) + windows(4, 111, 68, 12, 5, 12) + windows(4, 111, 88, 12, 5, 12) + kiosk(110, 50, 12, 20) + kiosk(148, 50, 12, 20) + wall(158, 62, 44, 30, 3) + ledge(156, 60, 48) + windows(3, 167, 84, 13, 6, 15) + merlons(159, 60, 42, 4, 5) + wall(240, 64, 48, 28, 3) + ledge(238, 62, 52) + windows(4, 247, 84, 11.4, 5, 14) + wall(10, 76, 24, 16, 2)
      + each(9, i => box(i % 2 ? "c" : "b", 0, 90 + i * 4.2, 300, 4.2) + box("a", 0, 90 + i * 4.2, 300, 0.9)) + [[28, 112, 9], [70, 118, 10], [128, 108, 9], [186, 116, 10], [244, 110, 9]].map(([x, y, r]) => S(`M${x} ${y}V${y - 9}`, "d", 1) + p("a", `M${x - r} ${y - 8}Q${x} ${y - 18} ${x + r} ${y - 8}Z`) + p("b", `M${x - r} ${y - 8}Q${x} ${y - 18} ${x} ${y - 13}L${x - 3} ${y - 8}Z`)).join("") + water(127) + boat(34, 126, 1) + boat(150, 128, 1.1) + boat(236, 126, 0.8),

    /* The Taj Mahal */
    Agra: () => cypress(18, 134, 34) + cypress(38, 134, 28) + cypress(262, 134, 28) + cypress(282, 134, 34) + minaret(56, 120, 84, 7.5) + minaret(244, 120, 84, 7.5) + wall(92, 70, 116, 50, 5) + ledge(90, 68, 120) + merlons(94, 68, 40, 3, 3.4) + merlons(168, 68, 40, 3, 3.4)
      + kiosk(112, 68, 17, 24) + kiosk(188, 68, 17, 24) + box("b", 129, 54, 42, 12) + box("a", 164, 54, 7, 12) + box("c", 129, 54, 6, 12) + dome(150, 54, 45, 41, 0.17, 12) + wall(128, 60, 44, 60, 3) + ledge(126, 58, 48) + finial(128, 58, 8) + finial(172, 58, 8) + p("l", "M132 120V64H168V120") + gate(arch, 150, 120, 27, 48) + [102, 119, 181, 198].map(x => gate(arch, x, 92, 8.5, 18) + gate(arch, x, 119, 8.5, 21)).join("")
      + wall(44, 120, 212, 10, 3) + ledge(42, 119, 216) + each(20, i => arch("c", 52 + i * 10.4, 130, 5, 7)) + p("water", "M136 130h28l10 11h-48Z") + box("b", 0, 130, 134, 4) + box("b", 166, 130, 134, 4),

    /* Laxmi Vilas Palace */
    Vadodara: () => tree(14, GROUND, 8) + tree(288, GROUND, 8) + front(26, 88, 250, 46, 17) + wall(172, 26, 28, 108, 4) + [46, 68].map(y => ledge(169, y, 34, 1.6)).join("") + windows(2, 180, 64, 12, 5, 13) + windows(2, 180, 43, 12, 5, 12) + windows(2, 180, 86, 12, 5, 13) + ledge(168, 24.5, 36) + kiosk(186, 24.5, 21, 20)
      + wall(94, 66, 48, 68, 3) + ledge(91, 64, 54) + windows(4, 102, 82, 11, 5, 13) + dome(118, 64, 38, 25, 0.06, 9) + kiosk(94, 64, 11, 18) + kiosk(142, 64, 11, 18) + gate(arch, 118, 134, 24, 40) + [44, 68, 226, 256].map((x, i) => dome(x, 86, 18, 13, 0.08, 7) + (i % 3 ? "" : kiosk(x + (i ? 14 : -14), 86, 10, 16))).join("") + ground(6, 288),

    /* The Meenakshi Temple and its towers */
    Madurai: () => palm(18, 134, 40, -4) + palm(284, 134, 42, 4) + gopuram(82, 126, 40, 74, 6) + gopuram(220, 126, 40, 74, 6) + wall(22, 114, 256, 20, 3) + ledge(20, 112, 260) + each(18, i => i > 5 && i < 12 ? "" : box(i % 2 ? "c" : "a", 26 + i * 14.4, 116, 6, 18)) + gopuram(44, 134, 48, 88, 7) + gopuram(258, 134, 48, 88, 7) + gopuram(150, 134, 84, 124, 9) + ground(6, 288),

    /* The lighthouse at Surathkal */
    Mangaluru: () => p("c", "M66 126Q92 92 150 90T244 126Z") + p("b", "M92 126Q120 98 150 97T214 126Z") + palm(34, 128, 74, -6) + palm(60, 128, 50, 6) + palm(238, 128, 54, -6) + palm(268, 128, 78, 6) + p("b", "M134 98L140 36H160L166 98Z") + p("c", "M134 98L140 36h5L142 98Z") + p("a", "M160 98L156 36h4l6 62Z") + [48, 66, 84].map((y, i) => p("d", `M${139 - i * 1.7} ${y}h${22 + i * 3.4}l.8 8h${-23.6 - i * 3.4}Z`)).join("") + box("b", 135, 33, 30, 3) + box("a", 134, 32, 32, 1.4) + each(8, i => box("a", 135 + i * 4.1, 27, 0.8, 5)) + box("a", 134.5, 26.6, 31, 0.8) + box("w", 142, 18, 16, 14) + p("k", "M147.3 18v14M152.6 18v14") + dome(150, 18, 18, 9, 0, 6) + box("d", 146, 86, 8, 12)
      + wall(172, 88, 28, 18, 2) + p("b", "M168 88l8-9h20l8 9Z") + windows(2, 180, 102, 11, 5, 9) + box("a", 0, 126, 300, 2) + water(128) + boat(206, 128, 0.9),

    /* Lakshman Jhula over the Ganga */
    Rishikesh: () => p("c", "M0 134V60L40 34L88 66L130 48L176 70L232 28L300 72V134Z") + p("b", "M0 134V88L36 78L64 100V134ZM300 134V84L266 76L238 100V134Z")
      + wall(238, 88, 50, 24, 3) + each(5, r => wall(242 + r * 4, 76 - r * 11, 42 - r * 8, 12, 2) + ledge(240 + r * 4, 75 - r * 11, 46 - r * 8, 1.2) + windows(4 - (r >> 1), 263 - (3 - (r >> 1)) * 4.5, 87 - r * 11, 9, 4, 8)) + shikhara(263, 32, 14, 26, 4)
      + S("M66 112V46M76 112V46M224 112V46M234 112V46", "a", 3) + box("a", 62, 44, 18, 3) + box("a", 220, 44, 18, 3) + box("b", 64, 60, 14, 2.4) + box("b", 222, 60, 14, 2.4) + S("M0 88L71 46Q150 128 229 46L300 88", "a", 1.8) + S(each(23, i => { const t = (i + 0.5) / 23, x = 71 + t * 158; return `M${n(x)} ${n(46 + 82 * 2 * t * (1 - t))}V100`; }), "b", 0.7) + box("b", 40, 100, 220, 3) + box("a", 40, 99, 220, 1.2) + box("d", 40, 103, 220, 1) + each(7, i => box("d", 100 + i * 15, 94, 1.8, 5) + dot("d", 100.9 + i * 15, 92.6, 1.4)) + water(118) + put(120, 122, 1, p("a", "M0 0q18 8 38-1l-3 6H5Z") + each(4, i => dot("d", 9 + i * 6, -1, 1.8))),

    /* Bedi Naka, the clock tower gate */
    Rajkot: () => tree(26, GROUND, 9) + tree(274, GROUND, 9) + wall(44, 90, 212, 44, 3) + ledge(42, 88, 216) + merlons(46, 88, 208, 4.2, 6) + windows(3, 60, 126, 18, 9, 24) + windows(3, 204, 126, 18, 9, 24) + wall(104, 74, 92, 60, 4) + ledge(101, 72, 98) + kiosk(110, 72, 14, 22) + kiosk(190, 72, 14, 22) + wall(130, 24, 40, 50, 4) + ledge(127, 50, 46, 1.8) + ledge(127, 22, 46) + clock(150, 37, 9.5) + windows(2, 142, 70, 16, 7, 15) + p("b", "M128 22L139 9H161L172 22Z") + p("a", "M156 9h5l11 13h-9Z") + finial(150, 10, 8) + gate(arch, 150, 134, 34, 50) + windows(2, 115, 122, 70, 8, 20) + ground(18, 264),

    /* Marble Rocks at Bhedaghat */
    Jabalpur: () => p("b", "M0 134V40L18 28L34 36L52 24L74 44L88 40L104 72L98 100L112 134Z") + p("c", "M0 134V40l18-12 6 44-8 62ZM34 36L52 24L56 70L46 134H34L40 74Z") + p("a", "M74 44l14-4 16 32-6 28 14 34H94L84 98l4-26Z") + p("b", "M300 134V34L280 22L262 34L246 28L222 50L206 48L190 84L198 106L186 134Z") + p("c", "M222 50L206 48L190 84l8 22-12 28h16l6-30-4-20Z") + p("a", "M300 134V34L280 22l4 48-6 64ZM262 34l-16-6 2 46 8 60h12l-8-62Z") + p("k", "M10 60l12 6M44 52l14 8M60 84l16 6M20 98l16 6M250 56l14 6M226 78l12 8M270 92l16 6M236 108l14 6")
      + p("a", "M128 74Q150 68 170 74L176 118H122Z") + p("k", "M134 76l-4 40M142 74l-2 42M150 73v43M158 74l2 42M165 76l4 40") + p("c", "M96 82Q118 66 130 74L122 120H100ZM204 80Q182 66 168 74l8 46h24Z") + box("water", 0, 117, 300, 24) + p("l", "M96 122h34M156 121h44M60 128h40M196 130h48M20 136h50M120 137h40") + put(126, 124, 1.1, p("d", "M0 0h44l-6 7H6Z") + p("a", "M0 0h44l-1 1.400H1Z") + each(5, i => dot("b", 9 + i * 6.5, -3, 2) + box("d", 7.4 + i * 6.5, -1.4, 3.2, 2)) + S("M36-4L50 8", "a", 1)),

    /* Man Singh Palace, Gwalior Fort */
    Gwalior: () => p("c", "M0 134V120L30 108H270L300 118V134Z") + p("k", "M20 126l18-10M70 130l12-16M130 130l-8-14M190 130l10-16M250 128l-12-14") + wall(24, 58, 252, 54, 3) + ledge(22, 56, 256) + merlons(26, 56, 250, 4, 5) + box("c", 24, 66, 252, 6) + each(28, i => p("a", `M${26 + i * 9} 71l2.500-4 2.500 4Z`)) + ledge(23, 84, 254, 1.4) + each(4, i => windows(3, 57 + i * 53, 81, 9, 4, 8) + windows(2, 61 + i * 53, 104, 11, 5, 12))
      + [36, 89, 142, 195, 248].map(x => p("b", `M${x - 9} 112L${x - 8} 42h18L${x + 11} 112Z`) + p("c", `M${x - 9} 112L${x - 8} 42h5L${x - 4} 112Z`) + p("a", `M${x + 7} 112L${x + 6} 42h4l1 70Z`) + ledge(x - 10, 40.5, 22, 1.8) + box("d", x - 8, 50, 18, 4) + each(4, i => p("a", `M${x - 7 + i * 4.4} 54l1.600-3.400 1.600 3.400Z`)) + arch("w", x + 1, 74, 5, 11) + arch("w dim", x + 1, 100, 5, 12) + kiosk(x + 1, 40.5, 17, 25)).join(""),

    /* JK Temple */
    Kanpur: () => tree(20, GROUND, 9) + tree(280, GROUND, 9) + wall(50, 96, 200, 32, 4) + ledge(47, 94, 206, 2.4) + each(11, i => i === 5 ? "" : gate(arch, 60 + i * 18, 128, 10, 24)) + [[68, 48, 28], [232, 48, 28], [106, 62, 32], [194, 62, 32]].map(([x, h, w]) => wall(x - w / 2, 84, w, 10, 2) + shikhara(x, 85, w, h, 6)).join("") + wall(127, 76, 46, 52, 3) + shikhara(150, 77, 46, 74, 9) + flag(150, 6, 5) + gate(arch, 150, 128, 20, 36) + steps(150, 128, 100, 2, 24) + ground(10, 280),

    /* Raghunath Temple */
    Jammu: () => p("c", "M0 134V92L50 66L96 84L150 58L214 82L254 64L300 90V134Z") + wall(28, 104, 244, 30, 4) + ledge(26, 102, 248) + windows(5, 42, 129, 17, 8, 19) + windows(5, 190, 129, 17, 8, 19) + [[48, 40, 22], [80, 54, 25], [220, 54, 25], [252, 40, 22], [114, 66, 28], [186, 66, 28]].map(([x, h, w]) => wall(x - w / 2, 88, w, 14, 2) + arch("w dim", x, 101, 6, 10) + spire(x, 88, w, h) + p("k", each(4, i => `M${n(x - w / 2 * (1 - (i + 1) / 5.5))} ${n(88 - h * (i + 1) / 5.5)}h${n(w * (1 - (i + 1) / 5.5))}`)) + finial(x, 88 - h + 1, 7)).join("")
      + wall(130, 80, 40, 54, 3) + spire(150, 80, 44, 68) + p("k", each(7, i => `M${n(150 - 22 * (1 - (i + 1) / 8.5))} ${n(80 - 8 * (i + 1))}h${n(44 * (1 - (i + 1) / 8.5))}`)) + finial(150, 13, 8) + ledge(127, 79, 46) + gate(arch, 150, 134, 20, 38) + ground(10, 280),

    /* Coronation Bridge over the Teesta */
    Siliguri: () => p("c", "M0 134V44L36 30L82 66L112 90L150 74L186 92L226 58L264 28L300 46V134Z") + p("b", "M0 134V72L34 66L62 92L70 134ZM300 134V70L268 64L240 92L230 134Z") + pine(18, 74, 34) + pine(38, 72, 26) + pine(264, 70, 26) + pine(284, 72, 36)
      + S("M58 124Q150 -4 242 124", "b", 7) + S("M60 121Q150 -7 240 121", "a", 2) + S(each(13, i => { const t = (i + 2) / 16, x = 58 + 184 * t, y = 124 - 256 * t * (1 - t); return `M${n(x)} ${n(y)}V82`; }), "b", 2) + box("b", 26, 80, 248, 5) + box("a", 26, 79, 248, 1.6) + box("d", 26, 85, 248, 1.2) + each(24, i => box("a", 30 + i * 10.5, 74, 1, 5)) + box("a", 28, 73.4, 244, 0.9) + [40, 260].map(x => wall(x - 7, 60, 14, 26, 2) + ledge(x - 9, 58, 18) + p("b", `M${x - 6} 58q0-7 6-8q6 1 6 8Z`)).join("") + water(120),

    /* The toy train below Kangchenjunga */
    Darjeeling: () => p("b", "M0 134V78L38 58L64 72L112 26L132 40L152 14L178 44L198 36L240 74L266 62L300 84V134Z") + p("a", "M112 26L88 50l12-3 8 8 10-9 8 7 8-12ZM152 14l-20 26 8 8 8-6 6 14 10-10 12 6 2-8ZM198 36l-12 12 10 0 4 10 8-8 12 4Z") + p("c", "M0 134V98Q60 78 120 94T220 92T300 96V134Z") + pine(20, 122, 50) + pine(42, 124, 36) + pine(258, 124, 38) + pine(282, 122, 54)
      + box("b", 0, 126, 300, 15) + box("d", 0, 124, 300, 1.6) + box("a", 0, 123, 300, 1.2) + each(30, i => box("c", 2 + i * 10, 125.6, 5, 2)) + [0, 1].map(i => put(142 + i * 58, 0, 1, wall(0, 94, 52, 24, 2) + p("a", "M-2 94Q26 84 54 94Z") + each(4, j => box("d", 4 + j * 12, 98, 9, 10) + box("w", 5 + j * 12, 99, 7, 8)) + box("a", 0, 110, 52, 1) + [10, 42].map(x => dot("d", x, 120, 4) + dot("a", x, 120, 1.4)).join("") + box("d", -6, 115, 6, 1.6))).join("")
      + p("b", "M72 118V100H112V90H136V118Z") + box("a", 72, 99, 40, 2) + p("a", "M108 90h32l-3-4h-26Z") + box("w", 116, 94, 14, 9) + p("d", "M80 99l-2-14h10l-2 14Z") + box("a", 76, 83, 14, 2.4) + dot("a", 101, 98, 4) + dot("w", 72, 107, 3.4) + [82, 98, 126].map(x => dot("d", x, 119, 5.4) + dot("a", x, 119, 2)).join("") + S("M82 119H126", "a", 1.4) + p("d", "M72 118l-8 6h10Z") + [[78, 72, 6], [68, 62, 8], [54, 54, 9.5], [38, 50, 8]].map(([x, y, r]) => dot("a", x, y, r)).join(""),

    /* Hidimba Devi Temple among the deodars */
    Manali: () => { const eave = (y, w, h) => p("b", `M${150 - w / 2} ${y}L${n(150 - w * 0.27)} ${y - h}H${n(150 + w * 0.27)}L${150 + w / 2} ${y}Z`) + p("a", `M${n(150 + w * 0.17)} ${y - h}h${n(w * 0.1)}L${150 + w / 2} ${y}h${n(-w * 0.16)}Z`) + p("k", each(9, i => `M${n(150 - w * 0.22 + i * w * 0.055)} ${y - h}L${n(150 - w * 0.4 + i * w * 0.1)} ${y}`)) + box("a", 150 - w / 2, y, w, 1.6);
      return peaks() + pine(18, 134, 104) + pine(50, 134, 78) + pine(254, 134, 82) + pine(284, 134, 108) + wall(104, 100, 92, 32, 4) + each(3, i => box("d", 104, 107 + i * 8, 92, 1.6)) + eave(98, 128, 17) + box("d", 124, 74, 52, 8) + eave(75, 90, 16) + box("d", 135, 52, 30, 8) + eave(53, 60, 15) + box("d", 142, 32, 16, 7) + spire(150, 34, 38, 22) + finial(150, 13, 8) + box("a", 138, 106, 24, 26) + box("d", 141, 109, 18, 23) + box("w dim", 145, 112, 10, 20) + box("w", 113, 110, 12, 10) + box("w", 175, 110, 12, 10) + steps(150, 129, 104, 2, 12) + ground(4, 292); },

    /* Kangla: the gate and its two guardians */
    Imphal: () => { const lion = (x, s) => `<g transform="translate(${x} 134)scale(${s} 1)">${box("c", -17, -14, 36, 14) + box("a", -17, -15, 36, 1.6) + p("b", "M-12-15V-30Q-12-44 0-46L4-54Q12-60 17-52L16-44Q10-40 10-32V-15H4V-26H-4V-15Z") + p("a", "M8-15V-32Q9-42 16-44l1-8q3 8-2 13-3 4-3 9v15Z") + S("M6-54Q2-66-6-68M12-56Q14-66 8-72", "a", 1.8) + S("M-12-22Q-22-28-16-40", "b", 2.4) + dot("d", 11, -51, 1.3)}</g>`;
      return tree(16, GROUND, 9) + tree(284, GROUND, 9) + wall(86, 84, 128, 50, 4) + ledge(83, 82, 134) + gate(arch, 150, 134, 32, 40) + windows(2, 106, 122, 88, 12, 26) + p("b", "M74 84Q90 78 98 64H202Q210 78 226 84Z") + p("a", "M190 64h12q8 14 24 20h-20Z") + wall(112, 50, 76, 14, 3) + windows(5, 122, 62, 14, 6, 9) + p("b", "M98 52Q112 46 120 32H180Q188 46 202 52Z") + p("a", "M170 32h10q8 14 22 20h-18Z") + S("M120 32L108 18M180 32L192 18", "a", 2.4) + box("a", 118, 30.5, 64, 2) + finial(150, 31, 9) + lion(52, 1) + lion(248, -1) + ground(6, 288); },

    /* Solomon's Temple */
    Aizawl: () => p("c", "M0 134V84Q40 58 86 76T170 70T250 62T300 78V134Z") + pine(20, 134, 40) + pine(280, 134, 42) + wall(58, 78, 184, 50, 4) + ledge(55, 76, 190) + each(12, i => i > 3 && i < 8 ? "" : gate(arch, 68 + i * 15, 126, 8, 36)) + [66, 234, 112, 188].map((x, i) => wall(x - 7, i < 2 ? 54 : 44, 14, i < 2 ? 74 : 84, 2) + ledge(x - 9, i < 2 ? 53 : 43, 18, 1.6) + arch("w", x, (i < 2 ? 54 : 44) + 18, 5, 12) + spire(x, i < 2 ? 53 : 43, 14, 17) + finial(x, i < 2 ? 37 : 27, 5)).join("")
      + wall(120, 62, 60, 66, 3) + p("b", "M116 62L150 34L184 62Z") + p("a", "M150 34L184 62h-8L150 41Z") + p("a", "M150 43l3.200 6h6.600l-4.200 4.800 2.200 6.400-7.800-3-7.800 3 2.200-6.400-4.200-4.800h6.600Z") + finial(150, 35, 9) + each(4, i => box("a", 124 + i * 16, 74, 3.4, 54)) + gate(arch, 150, 128, 14, 42) + steps(150, 128, 130, 2, 24) + ground(10, 280),

    /* A Naga village gate, with its carved front and crossed horns */
    Kohima: () => p("c", "M0 134V82L46 52L92 78L146 50L210 80L256 54L300 80V134Z") + tree(24, GROUND, 11) + tree(276, GROUND, 11) + box("b", 44, 112, 60, 22) + box("b", 196, 112, 60, 22) + p("k", "M44 119h60M44 126h60M58 112v7M78 112v7M68 119v7M88 119v7M196 119h60M196 126h60M210 112v7M230 112v7M220 119v7M240 119v7") + box("a", 44, 111, 60, 1.4) + box("a", 196, 111, 60, 1.4)
      + wall(98, 74, 104, 60, 4) + p("b", "M72 88L150 28L228 88H212L150 42L88 88Z") + p("a", "M150 28L228 88h-9L150 35Z") + p("c", "M96 82L150 42L204 82Z") + S("M150 32Q138 24 124 8M150 32Q162 24 176 8", "a", 4) + p("a", "M112 74L150 48L188 74Z") + p("d", "M124 74L150 56L176 74Z") + dot("a", 150, 67, 4) + S("M150 62Q142 62 140 57M150 62Q158 62 160 57", "a", 1.4)
      + box("d", 126, 82, 48, 52) + box("a", 122, 79, 56, 3) + box("c", 128, 85, 22, 49) + box("b", 151, 85, 21, 49) + dot("a", 139, 96, 5) + dot("a", 161, 96, 5) + dot("d", 139, 96, 2.4) + dot("d", 161, 96, 2.4) + S("M133 112Q139 106 145 112M155 112Q161 106 167 112", "a", 1.6) + p("l", "M133 122h12M155 122h12") + [110, 190].map(x => S(`M${x} 132V90`, "a", 1.4) + p("a", `M${x} 80l3 11h-6Z`) + dot("w dim", x, 106, 4)).join("") + ground(18, 264),

    /* Ujjayanta Palace */
    Agartala: () => tree(12, GROUND, 7) + tree(290, GROUND, 7) + front(28, 86, 244, 42, 16) + [48, 252].map(x => wall(x - 14, 72, 28, 56, 3) + ledge(x - 16, 70, 32) + windows(2, x - 5, 92, 10, 5, 14) + dome(x, 70, 27, 21, 0.06, 8)).join("") + wall(120, 60, 60, 68, 4) + ledge(117, 58, 66) + windows(4, 129, 78, 14, 6, 14) + wall(130, 44, 40, 14, 3) + ledge(128, 42.5, 44) + windows(4, 137, 56, 9, 4, 9) + dome(150, 42.5, 40, 28, 0.06, 9) + kiosk(122, 58, 10, 16) + kiosk(178, 58, 10, 16)
      + p("b", "M114 90L150 76L186 90Z") + p("a", "M150 76L186 90h-9L150 80Z") + each(6, i => box("a", 118 + i * 12, 90, 4, 38)) + gate(arch, 150, 128, 14, 32) + steps(150, 128, 76, 2, 14) + water(133) + ground(6, 288),

    /* The hilltop monastery */
    Itanagar: () => p("c", "M0 134V78Q46 44 96 70T196 62T300 72V134Z") + p("b", "M0 134V116Q80 92 150 96T300 114V134Z") + tree(28, 126, 12) + tree(56, 124, 8) + tree(246, 124, 8) + tree(274, 126, 12) + wall(100, 80, 100, 36, 4) + box("c", 100, 80, 100, 6) + each(9, i => dot("a", 106 + i * 11, 83, 1.6)) + windows(2, 114, 109, 14, 8, 15, box2) + windows(2, 172, 109, 14, 8, 15, box2) + box("a", 140, 92, 20, 24) + box("d", 142.5, 94, 15, 22)
      + p("a", "M84 82Q98 78 104 66H196Q202 78 216 82l-4 2.500H88Z") + p("b", "M84 82Q98 78 104 66H172L182 84H88Z") + wall(120, 48, 60, 18, 3) + windows(4, 130, 63, 13, 6, 11, box2) + p("a", "M106 50Q120 46 126 32H174Q180 46 194 50l-4 2.500H110Z") + p("b", "M106 50Q120 46 126 32H158L166 52H110Z") + dot("a", 150, 25, 6) + p("d", "M150 20.500v9M145.5 25h9") + S("M136 32q2-8 8-9M164 32q-2-8-8-9", "a", 1.6)
      + S("M68 116L104 60M232 116L196 60", "a", 0.6) + each(7, i => p(i % 2 ? "a" : "b", `M${n(70 + i * 5)} ${n(113 - i * 7.8)}h5l-1 5h-5Z`) + p(i % 2 ? "b" : "a", `M${n(226 - i * 5)} ${n(113 - i * 7.8)}h5l1 5h-5Z`)) + steps(150, 116, 60, 5, 18, 3.8) + ground(0, 300),

    /* The cable bridge over the Tapi */
    Surat: () => each(9, i => box(i % 2 ? "b" : "c", 6 + i * 34, 84 - (i * 17) % 26, 20, 44 + (i * 17) % 26) + each(3, r => box("w dim", 10 + i * 34, 90 - (i * 17) % 26 + r * 8, 4, 3) + box("w", 17 + i * 34, 90 - (i * 17) % 26 + r * 8, 4, 3))) + [92, 208].map(x => S(each(7, i => `M${x} ${26 + i * 5}L${x - 10 - (6 - i) * 7.6} 103M${x} ${26 + i * 5}L${x + 10 + (6 - i) * 7.6} 103`), "a", 0.9) + p("b", `M${x - 4} 130L${x - 2.5} 12h5L${x + 4} 130Z`) + p("a", `M${x + 1} 130L${x + 0.6} 12h2L${x + 4} 130Z`) + box("c", x - 11, 122, 22, 10) + box("a", x - 11, 121, 22, 1.6)).join("") + box("b", 0, 103, 300, 5) + box("a", 0, 102, 300, 1.6) + box("d", 0, 108, 300, 1.4) + each(10, i => box("a", 14 + i * 30, 92, 1, 10) + dot("w", 14.5 + i * 30, 91, 1.7)) + water(126) + boat(136, 126, 0.8),

    /* Moosi Maharani ki Chhatri */
    Alwar: () => p("c", "M0 134V70L34 50L82 66L124 44L190 62L244 40L300 66V134Z") + wall(54, 108, 192, 26, 4) + ledge(51, 106, 198, 2.4) + each(11, i => i === 5 ? "" : gate(arch, 64 + i * 17.2, 134, 9, 20)) + box("d", 86, 76, 128, 30) + each(9, i => box(i > 5 ? "a" : "b", 86 + i * 15.5, 76, 4, 30) + (i < 8 ? p("b", `M${90 + i * 15.5} 86q2-7 5.750-7t5.750 7V76h-11.500Z`) : "")) + ledge(82, 73, 136, 2.8)
      + p("b", "M96 73Q150 30 204 73Z") + p("a", "M150 51Q184 52 204 73h-12Q174 56 150 53Z") + p("c", "M96 73Q128 46 150 51Q122 54 110 73Z") + dome(150, 53, 32, 26, 0.12, 9) + kiosk(94, 73, 16, 26) + kiosk(206, 73, 16, 26) + kiosk(122, 60, 10, 16) + kiosk(178, 60, 10, 16) + p("b", "M130 134L142 106h16l12 28Z") + p("k", each(6, i => `M${n(140 - i * 2)} ${111 + i * 4.4}h${n(20 + i * 4)}`)) + ground(10, 280),

    /* The Radha Krishna temple */
    Ghaziabad: () => tree(18, GROUND, 9) + tree(282, GROUND, 9) + wall(56, 92, 188, 36, 4) + ledge(53, 90, 194, 2.4) + windows(4, 70, 120, 16, 8, 22) + windows(4, 182, 120, 16, 8, 22) + [84, 216].map(x => wall(x - 17, 76, 34, 14, 3) + windows(3, x - 9, 89, 9, 4.5, 10) + shikhara(x, 77, 34, 54, 6) + flag(x, 23, 5)).join("") + wall(122, 72, 56, 56, 4) + ledge(119, 70, 62) + shikhara(150, 71, 50, 64, 8) + flag(150, 8, 5) + kiosk(122, 70, 11, 18) + kiosk(178, 70, 11, 18) + gate(arch, 150, 128, 22, 40) + p("l", "M128 80h44") + steps(150, 128, 96, 2, 26) + ground(8, 284)
  };

  // A square window that can stand where an arch does
  function box2(tone, cx, y, w, h) { return box(tone, cx - w / 2, y - h, w, h); }
});
