/* ==========================================================================
   Crema · config.js
   Settings you may want to change. Everything else works without touching code.

   (The Supabase address and key are in supabase-config.js.)
   GOOGLE_MAPS_KEY              Optional. A key with "Maps JavaScript API" and
                                "Places API (New)" adds real cafe photos and
                                Google ratings. Leave it empty if you don't have one.
   ========================================================================== */

// One Google search per cafe card, for real photos. Off with a free / demo key, whose small
// daily allowance it would use up; Google ratings are shared through the database instead.
// Turn on once the key has billing.
var GOOGLE_PER_CAFE_LOOKUPS = false;
var GOOGLE_MAPS_KEY = "AIzaSyBT3qFc5Fvt7T6MV3boOJLv9p3Rxj4xnGE";
