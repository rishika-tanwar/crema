/* ==========================================================================
   Crema · config.js
   Settings you may want to change. Everything else works without touching code.

   SUPABASE_URL / SUPABASE_KEY  Your Supabase project (Project Settings > API).
                                Use the publishable / anon key only, never the
                                secret or service_role key.
   GOOGLE_MAPS_KEY              Optional. A key with "Maps JavaScript API" and
                                "Places API (New)" adds real cafe photos and
                                Google ratings. Leave it empty if you don't have one.
   ========================================================================== */

// One Google search per cafe card, for real photos. Off with a free / demo key, whose small
// daily allowance it would use up; Google ratings are shared through the database instead.
// Turn on once the key has billing.
var GOOGLE_PER_CAFE_LOOKUPS = false;
var GOOGLE_MAPS_KEY = "AIzaSyBT3qFc5Fvt7T6MV3boOJLv9p3Rxj4xnGE";
// Supabase (optional): paste your Project URL and anon/publishable key to share accounts and reviews.
var SUPABASE_URL = "https://fkvjncikymtbdpfgorvk.supabase.co";
var SUPABASE_KEY = "sb_publishable_6Q2qnbpfl5NBXvNRTVAWLA_eEfUHJYp";
