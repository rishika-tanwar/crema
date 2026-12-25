/* ==========================================================================
   Crema for Cafes · data.js
   The demo cafes, the made-up log, and what's saved in this browser.
   Everything is invented and nothing is sent anywhere. The cafes, offers and QR
   code match the customer site, so a code from one makes sense in the other.
   ========================================================================== */

const PAY_PER_CUP = 120;   // Rupees Crema pays for a Brew Pass coffee (an estimate to test with cafes)
const CUP_COST = 60;       // Rough cost of the ingredients in one cup
const CUSTOMER_SITE = "https://crema-git-claude-project-thread-eugiuq-rt-a869.vercel.app";

/* ---------- Small helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const rupees = n => "₹" + Math.round(n).toLocaleString("en-IN");
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const isoDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const midnight = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const monday = d => addDays(midnight(d), -((d.getDay() + 6) % 7));
const sayDay = (d, o) => d.toLocaleDateString("en-IN", o || { weekday: "long", day: "numeric", month: "long" });
const sayTime = t => new Date(t).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase();

const store = {
  get(k, d) { try { const v = localStorage.getItem("cremaCafes." + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("cremaCafes." + k, JSON.stringify(v)); } catch { /* private mode: the demo still works until it's closed */ } }
};

/* ---------- Cafes and offers ---------- */
const CAFES = [
  { id: "s1", art: "coffee", name: "Sample Street Coffee", pours: "Cappuccino, latte or filter coffee", offer: { id: "o1", kind: "off", value: 10, days: "montothu", hours: "all", on: true } },
  { id: "s2", art: "work", name: "The Example Roastery", pours: "Any black coffee or flat white" },
  { id: "s3", art: "romantic", name: "Placeholder & Sons", pours: "Any hot coffee" },
  { id: "s4", art: "rooftop", name: "Cafe Demo", pours: "Hot or iced latte", offer: { id: "o3", kind: "two", value: "Iced latte", days: "weekends", hours: "noon", on: true } },
  { id: "s5", art: "dessert", name: "Test Kitchen Coffee", pours: "Cappuccino or cold brew", offer: { id: "o2", kind: "free", value: "Cookie", days: "all", hours: "quiet", on: true } },
  { id: "s6", art: "heritage", name: "Pretend Tea House", pours: "Masala chai or filter coffee" },
  { id: "s7", art: "aesthetic", name: "Mock Mocha Bar", pours: "Mocha or hot chocolate" },
  { id: "s8", art: "budget", name: "The Trial Roast", pours: "Filter coffee or cutting chai" },
  { id: "s9", art: "coffee", name: "Draft & Drip", pours: "Pour-over or cold brew" },
  { id: "s10", art: "romantic", name: "Cafe Not Yet", pours: "Any coffee, hot or iced" }
];
const DAYS = {
  all: { name: "Every day", fits: () => true },
  montothu: { name: "Monday to Thursday", fits: d => d >= 1 && d <= 4 },
  weekdays: { name: "Weekdays", fits: d => d >= 1 && d <= 5 },
  weekends: { name: "Weekends", fits: d => d === 0 || d === 6 }
};
const HOURS = {
  all: { name: "All day", from: 0, to: 24 },
  noon: { name: "Until noon", from: 0, to: 12 },
  quiet: { name: "3 to 6 pm", from: 15, to: 18 },
  evening: { name: "After 6 pm", from: 18, to: 24 }
};

const cafe = () => CAFES.find(c => c.id === store.get("cafe", "s1")) || CAFES[0];
const brewPassOn = (c = cafe()) => store.get("pass:" + c.id, true);
const offerOf = (c = cafe()) => store.get("offer:" + c.id, c.offer || null);
const lower = s => s.charAt(0).toLowerCase() + s.slice(1);

// An offer in words: a short tag, what the guest gets, and what the person at the counter does
function offerWords(o) {
  const days = (DAYS[o.days] || DAYS.all).name, hours = HOURS[o.hours] || HOURS.all;
  const when = o.hours === "all" ? days : `${days}, ${lower(hours.name)}`;
  if (o.kind === "free") return { tag: `Free ${lower(o.value)}`, what: `Free ${lower(o.value)} with any coffee`, todo: `Give them a ${lower(o.value)} with their coffee. They pay for the coffee.`, when };
  if (o.kind === "two") return { tag: "2 for 1", what: `Two for one: ${lower(o.value)}`, todo: `Make two, charge for one (${lower(o.value)}).`, when };
  return { tag: `${o.value}% off`, what: `${o.value}% off the bill`, todo: `Take ${o.value}% off the whole bill. They pay you the rest.`, when };
}
function offerRunsNow(o, now = new Date()) {
  const h = now.getHours(), t = HOURS[o.hours] || HOURS.all;
  return (DAYS[o.days] || DAYS.all).fits(now.getDay()) && h >= t.from && h < t.to;
}

/* ---------- The guest's code ----------
   In the QR: CREMA-DEMO/1/003718/s1/pass/Asha/9/1798185000
   which is the number, the cafe, "pass" or an offer id, the first name, the coffees left
   after this one ("-" for an offer) and when it runs out (Unix seconds).
   The number says enough to be typed on its own: cafe, pass or offer, three random
   digits and a check digit that catches typing mistakes. */
function checkDigit(d) { return (10 - (3 * d[0] + d[1] + 3 * d[2] + d[3] + 3 * d[4]) % 10) % 10; }
function readNumber(text) {
  const d = String(text).replace(/\D/g, "").split("").map(Number);
  if (d.length !== 6 || checkDigit(d) !== d[5] || d[1] > 1) return null;
  return { number: d.join(""), cafe: CAFES[d[0]], use: d[1] ? "offer" : "pass", name: "Guest", left: null, until: null };
}
function readCode(text) {
  const p = String(text || "").trim().split("/");
  if (p[0] !== "CREMA-DEMO" || p[1] !== "1" || p.length !== 8) return null;
  const code = readNumber(p[2]);
  if (!code || p[3] !== code.cafe.id || (p[4] === "pass") !== (code.use === "pass")) return null;
  try { code.name = decodeURIComponent(p[5]).trim().slice(0, 24) || "Guest"; } catch { return null; }
  code.left = /^\d{1,2}$/.test(p[6]) ? Number(p[6]) : null;
  code.until = Number(p[7]) * 1000 || null;
  return code;
}
// A pretend guest's code, for trying the demo without a second phone
function pretendCode(name, use) {
  const d = [CAFES.indexOf(cafe()), use === "pass" ? 0 : 1, ...Array.from({ length: 3 }, () => Math.floor(Math.random() * 10))];
  return ["CREMA-DEMO", 1, d.join("") + checkDigit(d), cafe().id, use, encodeURIComponent(name), use === "pass" ? 6 : "-", Math.floor(Date.now() / 1000) + 300].join("/");
}

/* ---------- The log ----------
   Eight made-up weeks, the same on every visit, plus whatever you confirm yourself. */
const NAMES = "Asha Rohan Meera Kabir Ananya Dev Isha Arjun Nisha Vikram Tara Aman Kavya Neel Pooja Sameer Ritu Farhan Diya Karan Simran Yash Leela Imran Sana Aditya Naina Harsh Maya Tarun Zoya Manav Gauri Rahul Alia Nikhil Jaya Omar Sneha Varun Priya Kunal Esha Mohit Radhika Sahil Tanvi Uday Avni Parth Rhea Shiv Anika Faiz Mira Jai".split(" ");
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
function dice(seed) { let a = hash(seed); return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Today's made-up guests stop at the moment the demo was first opened today, so nobody appears by magic
function openedToday() {
  const today = isoDay(new Date()), saved = store.get("opened", {});
  if (saved.day === today) return saved.at;
  const at = Date.now();
  store.set("opened", { day: today, at });
  return at;
}
function madeUpDay(c, day, week) {
  const roll = dice(c.id + isoDay(day)), wd = day.getDay(), weekend = wd === 0 || wd === 6;
  const guests = 3 + Math.floor(roll() * 4) + (weekend ? 2 : 0), seen = new Set(), out = [], o = c.offer;
  for (let i = 0; i < guests; i++) {
    // A few regulars, and more and more new faces as the weeks go by
    const pool = Math.min(NAMES.length, 14 + week * 6);
    const name = NAMES[(Math.floor(roll() * (roll() < 0.45 ? 10 : pool)) + hash(c.id)) % NAMES.length];
    const wants = roll() < 0.45, spot = roll();
    if (seen.has(name)) continue;
    seen.add(name);
    const isOffer = o && wants && DAYS[o.days].fits(wd), t = isOffer ? HOURS[o.hours] : HOURS.all;
    const from = Math.max(8.5, t.from), to = Math.min(21, t.to);
    const at = day.getTime() + Math.floor((from + spot * (to - from)) * 60) * 6e4;
    out.push({ at, name, use: isOffer ? "offer" : "pass", what: isOffer ? offerWords(o).tag : "Brew Pass coffee", pay: isOffer ? 0 : PAY_PER_CUP });
  }
  return out;
}
let logCache = null;
function log() {
  const c = cafe();
  if (logCache && logCache.id === c.id && logCache.day === isoDay(new Date())) return logCache.list;
  const today = midnight(), first = addDays(monday(today), -49), opened = openedToday();
  let list = [];
  for (let d = first; d <= today; d = addDays(d, 1)) list.push(...madeUpDay(c, d, Math.floor((d - first) / 6048e5)));
  list = list.filter(x => x.at <= opened).concat(store.get("log:" + c.id, [])).sort((a, b) => a.at - b.at);
  const met = new Set();
  list.forEach(x => { x.first = x.name !== "Guest" && !met.has(x.name); met.add(x.name); });
  logCache = { id: c.id, day: isoDay(new Date()), list };
  return list;
}
function addToLog(entry) { const k = "log:" + cafe().id; store.set(k, store.get(k, []).concat(entry)); logCache = null; }
function removeFromLog(at) { const k = "log:" + cafe().id; store.set(k, store.get(k, []).filter(x => x.at !== at)); logCache = null; }

const between = (from, to) => log().filter(x => x.at >= +from && x.at < +to);
const onDay = d => between(midnight(d), addDays(midnight(d), 1));
const earned = list => list.reduce((sum, x) => sum + x.pay, 0);
const cups = list => list.filter(x => x.use === "pass").length;
const alreadyUsed = number => log().some(x => x.number === number && Date.now() - x.at < 6e5);
