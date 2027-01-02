// Crema · build.mjs
// Makes the version of the site that goes online, in dist/:
//   - all of Crema's own JavaScript in one scrambled file (hard to read or reuse)
//   - all of Crema's own CSS in one minified file
//   - index.html pointing at those two files, comments removed
// Third-party libraries (Leaflet, Supabase) are copied as they are.
// Run it with: npm run build      (Vercel runs it for you on every deploy)
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync } from "node:fs";
import { createHash } from "node:crypto";
import JavaScriptObfuscator from "javascript-obfuscator";
import { transform } from "esbuild";

const OUT = "dist";
const hash = (s) => createHash("sha256").update(s).digest("hex").slice(0, 10);
let html = readFileSync("index.html", "utf8");

// Our own files, in the order index.html loads them (vendor/ files stay separate).
const ownJs = [...html.matchAll(/<script src="(js\/(?!vendor\/)[^"?]+)(?:\?[^"]*)?"><\/script>\s*/g)];
const ownCss = [...html.matchAll(/<link rel="stylesheet" href="(css\/(?!vendor\/)[^"?]+)(?:\?[^"]*)?">\s*/g)];
if (!ownJs.length || !ownCss.length) throw new Error("build: couldn't find Crema's script or style tags in index.html");

// One script; each file keeps its own top-level names so they still see each other.
const js = ownJs.map((m) => "/* " + m[1] + " */\n" + readFileSync(m[1], "utf8")).join("\n;\n");
const scrambled = JavaScriptObfuscator.obfuscate(js, {
  compact: true,
  renameGlobals: false,               // files call each other's functions by name
  identifierNamesGenerator: "hexadecimal",
  stringArray: true, stringArrayEncoding: ["base64"], stringArrayThreshold: 0.75,
  splitStrings: true, splitStringsChunkLength: 8,
  controlFlowFlattening: false,       // keeps the site fast on phones
  deadCodeInjection: false, selfDefending: false, debugProtection: false,
  sourceMap: false, unicodeEscapeSequence: false
}).getObfuscatedCode();

const css = (await transform(ownCss.map((m) => readFileSync(m[1], "utf8")).join("\n"), { loader: "css", minify: true })).code;

const jsName = "assets/app." + hash(scrambled) + ".js", cssName = "assets/app." + hash(css) + ".css";
let firstJs = true, firstCss = true;
html = html
  .replace(/<script src="js\/(?!vendor\/)[^"]+"><\/script>\s*/g, () => (firstJs ? ((firstJs = false), '<script src="' + jsName + '"></script>\n') : ""))
  .replace(/<link rel="stylesheet" href="css\/(?!vendor\/)[^"]+">\s*/g, () => (firstCss ? ((firstCss = false), '<link rel="stylesheet" href="' + cssName + '">\n  ') : ""))
  .replace(/<!--(?!\[if)[\s\S]*?-->/g, "")
  .replace(/\n\s*\n+/g, "\n");

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT + "/assets", { recursive: true });
cpSync("js/vendor", OUT + "/js/vendor", { recursive: true });
cpSync("css/vendor", OUT + "/css/vendor", { recursive: true });
// Installable app: manifest, icons and the offline helper keep their names (the browser looks for them).
cpSync("icons", OUT + "/icons", { recursive: true });
cpSync("manifest.webmanifest", OUT + "/manifest.webmanifest");
cpSync("sw.js", OUT + "/sw.js");
// Proves to Android that the Play Store app belongs to this website (no browser bar in the app).
cpSync(".well-known", OUT + "/.well-known", { recursive: true });
// Photos for the four reels on the home page
cpSync("reels", OUT + "/reels", { recursive: true });
// The drinks at the top of the home page
cpSync("stage", OUT + "/stage", { recursive: true });
cpSync("privacy.html", OUT + "/privacy.html");
// Crema for Cafes: what cafe owners see after logging in, at /cafes/. It needs no build step,
// but it shares the Supabase project and the form messages with the main site.
cpSync("cafes", OUT + "/cafes", { recursive: true });
cpSync("js/supabase-config.js", OUT + "/js/supabase-config.js");
cpSync("js/notes.js", OUT + "/js/notes.js");
const NOTICE = "/*! Crema \u00a9 2026 Rishika Tanwar. MIT License. */\n";
writeFileSync(OUT + "/" + jsName, NOTICE + scrambled);
writeFileSync(OUT + "/" + cssName, css);
writeFileSync(OUT + "/index.html", html);
console.log("build: " + ownJs.length + " scripts -> " + jsName + " (" + Math.round(scrambled.length / 1024) + " KB), " +
  ownCss.length + " stylesheets -> " + cssName + " (" + Math.round(css.length / 1024) + " KB)");
