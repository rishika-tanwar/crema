// Crema · sync-cafes (Supabase Edge Function)
//
// Once a day (see supabase/schedule.sql) this asks Google Places for the cafes in
// the Crema cities that were refreshed longest ago, keeps the ones rated 4.0 or
// more, and saves them in the public "cafes" table. Each run uses at most
// MAX_REQUESTS Google requests, so every city comes round every few days. The Explore page reads that table, so new cafes appear
// on their own and closed / low-rated ones drop off.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   GOOGLE_PLACES_KEY   a Google key with "Places API (New)" turned on (server key, never put it in the site)
//   CREMA_SYNC_SECRET   any long random text; the daily job sends it so strangers can't run the sync
// Optional:
//   MIN_RATING   default 4.0
//   MIN_REVIEWS  default 30 (skips places with a handful of 5★ reviews)
//   PAGES        default 3: the most pages for any city (20 cafes a page). Each city's own
//                limit is the "pages" column in the cities table.
//   MAX_REQUESTS default 90: Google requests per run. Google's free demo key allows 100 a day;
//                with your own billed key and more budget you can raise it (250 covers every city daily).
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.

// Cities come from the public "cities" table (add a row there and the next sync covers it,
// and the site shows it). This list is only a fallback if that table can't be read.
// "span" is how far (in degrees) around the centre to look.
type City = { city: string; state: string; center: number[]; span: number; pages?: number };
export const CITIES: City[] = [
  { city: "Jaipur",     state: "Rajasthan",   center: [26.912, 75.800], span: 0.25 },
  { city: "Delhi",      state: "Delhi",       center: [28.600, 77.215], span: 0.30 },
  { city: "Mumbai",     state: "Maharashtra", center: [19.050, 72.870], span: 0.25 },
  { city: "Pune",       state: "Maharashtra", center: [18.525, 73.860], span: 0.25 },
  { city: "Goa",        state: "Goa",         center: [15.400, 73.950], span: 0.45 },
  { city: "Bengaluru",  state: "Karnataka",   center: [12.960, 77.610], span: 0.25 },
  { city: "Hyderabad",  state: "Telangana",   center: [17.405, 78.460], span: 0.25 },
  { city: "Chennai",    state: "Tamil Nadu",  center: [13.045, 80.240], span: 0.25 },
  { city: "Kolkata",    state: "West Bengal", center: [22.540, 88.355], span: 0.25 },
  { city: "Chandigarh", state: "Chandigarh",  center: [30.730, 76.780], span: 0.15 },
  { city: "Ahmedabad",  state: "Gujarat",     center: [23.030, 72.570], span: 0.25 }
];

const CAFE_TYPES = ["cafe", "coffee_shop", "tea_house", "bakery", "dessert_shop", "cat_cafe", "dog_cafe", "confectionery", "chocolate_shop"];
const CAFE_WORDS = /caf[eé]|coffee|chai|roaster|brew|bakery|bakehouse|patisserie|tea room|tea house/i;
const PRICE: Record<string, number> = { PRICE_LEVEL_FREE: 1, PRICE_LEVEL_INEXPENSIVE: 1, PRICE_LEVEL_MODERATE: 2, PRICE_LEVEL_EXPENSIVE: 3, PRICE_LEVEL_VERY_EXPENSIVE: 4 };
const FIELDS = [
  "places.id", "places.displayName", "places.shortFormattedAddress", "places.formattedAddress", "places.addressComponents",
  "places.location", "places.rating", "places.userRatingCount", "places.priceLevel", "places.types", "places.primaryType",
  "places.businessStatus", "places.regularOpeningHours.weekdayDescriptions", "places.googleMapsUri", "nextPageToken"
].join(",");

type Place = Record<string, any>;

function env(k: string, d = ""): string { return (globalThis as any).Deno?.env.get(k) ?? d; }

// "Monday: 8:00 AM – 11:00 PM" -> "8 AM – 11 PM" (the format js/features.js understands)
export function tidyHours(line: string): string {
  return line.replace(/^[^:]+:\s*/, "").replace(/[   ]/g, " ").replace(/:00\b/g, "")
    .replace(/\s*[–-]\s*/g, " – ").replace(/\s+/g, " ").trim();
}
// Google lists Monday first; Crema wants Sunday first to match Date.getDay().
export function weekHours(p: Place): string[] {
  const d: string[] = p.regularOpeningHours?.weekdayDescriptions || [];
  if (d.length !== 7) return [];
  const t = d.map(tidyHours);
  return [t[6], t[0], t[1], t[2], t[3], t[4], t[5]];
}
export function areaOf(p: Place, city: string): string {
  const comps: Place[] = p.addressComponents || [];
  for (const want of ["sublocality_level_1", "sublocality", "neighborhood", "sublocality_level_2", "locality"]) {
    const c = comps.find((x) => (x.types || []).includes(want));
    if (c && c.longText && c.longText !== city) return c.longText;
  }
  return city;
}
export function kindsOf(p: Place, price: number): string[] {
  const t: string[] = p.types || [], n = (p.displayName?.text || "").toLowerCase(), k: string[] = [];
  if (t.includes("coffee_shop") || /coffee|roaster|brew|espresso/.test(n)) k.push("coffee");
  if (t.some((x) => ["bakery", "dessert_shop", "confectionery", "chocolate_shop"].includes(x)) || /bake|patisserie|dessert|cake|chocolate/.test(n)) k.push("dessert");
  if (/rooftop|roof top|terrace|sky/.test(n)) k.push("rooftop");
  if (price === 1) k.push("budget");
  return k;
}
export function isCafe(p: Place): boolean {
  const t: string[] = p.types || [];
  return CAFE_TYPES.includes(p.primaryType) || t.some((x) => CAFE_TYPES.includes(x)) || CAFE_WORDS.test(p.displayName?.text || "");
}
export function toRow(p: Place, city: string, now: string) {
  const price = PRICE[p.priceLevel] || 2;
  return {
    id: "g-" + p.id, place_id: p.id, city, name: p.displayName?.text || "Cafe",
    area: areaOf(p, city), address: p.shortFormattedAddress || p.formattedAddress || "",
    lat: p.location.latitude, lng: p.location.longitude,
    rating: Math.round(p.rating * 10) / 10, rating_count: p.userRatingCount || 0, price,
    hours_week: weekHours(p), kinds: kindsOf(p, price), maps_url: p.googleMapsUri || "", last_seen: now
  };
}
export function keep(p: Place, minRating: number, minReviews: number): boolean {
  return !!p.location && typeof p.rating === "number" && p.rating >= minRating && (p.userRatingCount || 0) >= minReviews &&
    (!p.businessStatus || p.businessStatus === "OPERATIONAL") && isCafe(p);
}

async function searchCity(c: City, key: string, pages: number, minRating: number): Promise<Place[]> {
  const out: Place[] = [];
  let token = "";
  for (let i = 0; i < pages; i++) {
    const body: Record<string, unknown> = {
      textQuery: "cafes in " + c.city + ", " + c.state, languageCode: "en", regionCode: "IN", pageSize: 20, minRating,
      locationRestriction: { rectangle: {
        low:  { latitude: c.center[0] - c.span, longitude: c.center[1] - c.span },
        high: { latitude: c.center[0] + c.span, longitude: c.center[1] + c.span } } }
    };
    if (token) body.pageToken = token;
    const r = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST", headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": FIELDS }, body: JSON.stringify(body)
    });
    if (!r.ok) throw new Error(c.city + ": Google said " + r.status + " " + (await r.text()).replace(/AIza[\w-]{20,}/g, "<key>").slice(0, 1500));
    const j = await r.json();
    out.push(...(j.places || []));
    token = j.nextPageToken || "";
    if (!token) break;
  }
  return out;
}

async function db(path: string, init: RequestInit = {}): Promise<any> {
  const url = env("SUPABASE_URL"), k = env("SUPABASE_SERVICE_ROLE_KEY");
  const h: Record<string, string> = { apikey: k, "Content-Type": "application/json", ...(init.headers as Record<string, string> || {}) };
  if (k.startsWith("eyJ")) h.Authorization = "Bearer " + k;
  const r = await fetch(url + "/rest/v1/" + path, { ...init, headers: h });
  if (!r.ok) throw new Error("Database said " + r.status + " " + (await r.text()).slice(0, 300));
  return (init.method || "GET") === "GET" ? r.json() : null;
}

async function loadCities(): Promise<City[]> {
  try {
    const rows = await db("cities?select=city,state,lat,lng,span,pages&active=eq.true&order=last_synced_at.asc.nullsfirst,sort.asc");
    if (Array.isArray(rows) && rows.length) return rows.map((r: any) => ({ city: r.city, state: r.state, center: [r.lat, r.lng], span: Number(r.span) || 0.25, pages: Number(r.pages) || 1 }));
  } catch (e) { console.warn("sync-cafes: using built-in city list,", (e as Error).message); }
  return CITIES;
}

export async function sync() {
  const key = env("GOOGLE_PLACES_KEY");
  if (!key) throw new Error("GOOGLE_PLACES_KEY secret is missing");
  const minRating = Number(env("MIN_RATING", "4")), minReviews = Number(env("MIN_REVIEWS", "30")), pages = Number(env("PAGES", "3"));
  const now = new Date().toISOString();
  const rows = new Map<string, ReturnType<typeof toRow>>(), perCity: Record<string, number> = {}, errors: string[] = [], done: string[] = [];
  // Oldest-refreshed cities first, until this run's request budget is used up.
  const maxRequests = Math.max(1, Number(env("MAX_REQUESTS", "90")) || 90);
  const cities: City[] = [];
  let budget = maxRequests;
  for (const c of await loadCities()) {
    const need = Math.min(pages, c.pages || pages);
    if (need > budget) continue;
    cities.push({ ...c, pages: need }); budget -= need;
    if (!budget) break;
  }
  // At most 8 cities at a time, so Google's per-minute limits are never hit.
  const results: PromiseSettledResult<{ c: City; ps: Place[] }>[] = new Array(cities.length);
  let next = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (next < cities.length) {
      const i = next++, c = cities[i];
      results[i] = await searchCity(c, key, c.pages || 1, minRating)
        .then((ps) => ({ status: "fulfilled" as const, value: { c, ps } }), (e) => ({ status: "rejected" as const, reason: e }));
    }
  }));
  for (const r of results) {
    if (r.status === "rejected") { errors.push(String(r.reason?.message || r.reason)); continue; }
    const { c, ps } = r.value;
    perCity[c.city] = 0; done.push(c.city);
    for (const p of ps) if (keep(p, minRating, minReviews) && !rows.has(p.id)) { rows.set(p.id, toRow(p, c.city, now)); perCity[c.city]++; }
  }
  const list = [...rows.values()];
  for (let i = 0; i < list.length; i += 500) {
    await db("cafes?on_conflict=id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(list.slice(i, i + 500)) });
  }
  const inList = (names: string[]) => "in.(" + names.map((c) => '"' + c.replace(/"/g, "") + '"').join(",") + ")";
  // Mark the cities Google answered for, so the next run moves on to others.
  if (done.length) await db("cities?city=" + encodeURIComponent(inList(done)), { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ last_synced_at: now }) }).catch((e) => errors.push(String(e.message || e)));
  // Drop cafes Google hasn't listed for 7 days (about two refreshes in a row: closed, or fell below 4★),
  // but only in cities refreshed fine this run.
  const okCities = Object.keys(perCity).filter((c) => perCity[c] > 0);
  if (okCities.length) {
    const cutoff = new Date(Date.now() - 7 * 864e5).toISOString();
    await db("cafes?last_seen=lt." + encodeURIComponent(cutoff) + "&city=" + encodeURIComponent(inList(okCities)), { method: "DELETE", headers: { Prefer: "return=minimal" } });
  }
  await db("sync_runs", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ saved: list.length, per_city: perCity, errors }) }).catch(() => {});
  return { saved: list.length, perCity, errors, at: now, cities: cities.length, requestBudget: maxRequests };
}

(globalThis as any).Deno?.serve(async (req: Request) => {
  const secret = env("CREMA_SYNC_SECRET");
  if (!secret || req.headers.get("x-crema-sync") !== secret) return new Response("Not allowed", { status: 401 });
  const run = sync().then((res) => console.log("sync-cafes", JSON.stringify(res)))
    .catch((e) => {
      console.error("sync-cafes failed", e);
      return db("sync_runs", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ errors: [String((e as Error).message || e)] }) }).catch(() => {});
    });
  // Answer straight away and keep working in the background (a run takes a minute or two).
  const rt = (globalThis as any).EdgeRuntime;
  if (rt?.waitUntil) { rt.waitUntil(run); return Response.json({ started: true }, { status: 202 }); }
  await run;
  return Response.json({ done: true });
});
