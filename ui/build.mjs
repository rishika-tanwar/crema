// Crema's React pieces -> js/vendor/crema-ui.js and css/vendor/crema-ui.css
// Run `npm install` and `npm run build` in this folder after changing anything in src/.
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

// The 3D pop-up book is a file of its own, fetched only when it's needed
await build({ entryPoints: ["src/three.js"], outfile: "../js/vendor/crema-pop.js", bundle: true, minify: true, format: "esm", target: "es2022", legalComments: "none" });
const POP_V = JSON.stringify(createHash("sha256").update(readFileSync("../js/vendor/crema-pop.js")).digest("hex").slice(0, 8));

await build({
  entryPoints: ["src/main.jsx"], outfile: "../js/vendor/crema-ui.js",
  bundle: true, minify: true, jsx: "automatic", target: "es2022", legalComments: "none",
  define: { "process.env.NODE_ENV": '"production"', POP_V }
});
const js = readFileSync("../js/vendor/crema-ui.js", "utf8");
const words = new Set(js.match(/[\w-]+/g));

// Astryx ships one stylesheet for every component. Keep only the rules whose classes the
// bundle names, and take them out of their @layer so Crema's plain `button {}` rules don't win.
function blocks(css) {
  const out = [];
  let depth = 0, from = 0, quote = "";
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (quote) { if (c === "\\") i++; else if (c === quote) quote = ""; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) { out.push(css.slice(from, i + 1).trim()); from = i + 1; }
    else if (c === ";" && depth === 0) from = i + 1;
  }
  return out;
}
const inside = b => b.slice(b.indexOf("{") + 1, b.lastIndexOf("}"));
const used = sel => (sel.match(/\.(-?[_a-zA-Z][\w-]*)/g) || []).every(c => words.has(c.slice(1)));
function keep(css) {
  return blocks(css).map(b => {
    const head = b.slice(0, b.indexOf("{")).trim();
    if (/^@layer/.test(head)) return keep(inside(b));
    if (/^@(media|supports|container|starting-style|scope)/.test(head)) {
      const k = keep(inside(b));
      return k && `${head}{${k}}`;
    }
    return head[0] === "@" || used(head) ? b : "";
  }).filter(Boolean).join("\n");
}
const astryx = readFileSync("node_modules/@astryxdesign/core/dist/astryx.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

// Astryx makes its rules very strong (up to twelve ids each). Crema's own rules get thirteen,
// so what src/crema.css says always wins.
const STRONG = `:not(${"#a".repeat(13)})`;
const strong = css => blocks(css).map(b => {
  const head = b.slice(0, b.indexOf("{")).trim();
  if (/^@(media|supports)/.test(head)) return `${head}{${strong(inside(b))}}`;
  if (head[0] === "@") return b;
  return head.split(/,(?![^(]*\))/).map(s => s.trim().replace(/^(?:[.#:][\w-]+|\[[^\]]+\])/, m => m + STRONG)).join(",") + `{${inside(b)}}`;
}).join("\n");
const own = readFileSync("src/crema.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
writeFileSync("/tmp/ui-all.css", keep(astryx) + "\n" + strong(own));
await build({ entryPoints: ["/tmp/ui-all.css"], outfile: "../css/vendor/crema-ui.css", minify: true, legalComments: "none" });

// Draw the page once into ../index.html, so visitors (and search engines) see it before any script runs
await build({ entryPoints: ["src/app.jsx"], outfile: "node_modules/.cache/crema-shell.mjs", bundle: true, format: "esm", platform: "node", jsx: "automatic", packages: "external" });
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
const [{ App, START }, { renderToStaticMarkup }, { createElement }] = await Promise.all([import("./node_modules/.cache/crema-shell.mjs?" + Date.now()), import("react-dom/server"), import("react")]);
const page = renderToStaticMarkup(createElement(App, { v: START }));
writeFileSync("../index.html", readFileSync("../index.html", "utf8").replace(/<!--ui-->[\s\S]*<!--\/ui-->/, () => "<!--ui-->" + page + "<!--/ui-->"));
for (const f of ["../js/vendor/crema-ui.js", "../css/vendor/crema-ui.css"]) console.log(f, Math.round(readFileSync(f).length / 1024) + " KB");
