-- 9. Shared Google lookups from visitors' browsers.
--    With a browser-only (demo) Google key the nightly server sync can't run, so the
--    first visitor to open a city each day searches Google in their browser and saves
--    the 4★+ cafes here for everyone. Checks below keep the data sane: known cities
--    only, inside the city's area, 4.0–5.0★ with 30+ reviews, at most 60 per city,
--    and only one refresh per city per 20 hours. Safe to run again.
alter table public.cities add column if not exists claimed_at timestamptz;

-- A browser asks "may I refresh this city?" Only one browser gets a yes, and only
-- when the city hasn't been refreshed for 20 hours.
create or replace function public.crema_claim_city(p_city text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update public.cities set claimed_at = now()
   where city = p_city and active
     and (last_synced_at is null or last_synced_at < now() - interval '20 hours')
     and (claimed_at is null or claimed_at < now() - interval '3 minutes');
  return found;
end $$;

-- The browser that claimed the city saves what Google returned.
create or replace function public.crema_save_city_cafes(p_city text, p_rows jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare
  c public.cities%rowtype;
  r jsonb;
  ok boolean;
  n int := 0;
begin
  select * into c from public.cities where city = p_city and active;
  if not found then raise exception 'Unknown city'; end if;
  if c.claimed_at is null or c.claimed_at < now() - interval '5 minutes' then raise exception 'City is not due for a refresh'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) > 60 then raise exception 'Bad list'; end if;

  for r in select value from jsonb_array_elements(p_rows) loop
    begin
      ok := r->>'id' ~ '^g-[A-Za-z0-9_-]{10,250}$' and r->>'id' = 'g-' || (r->>'place_id')
        and length(coalesce(r->>'name', '')) between 1 and 120
        and (r->>'rating')::numeric between 4 and 5
        and (r->>'rating_count')::int between 30 and 10000000
        and (r->>'price')::int between 1 and 4
        and abs((r->>'lat')::float8 - c.lat) <= c.span * 1.2
        and abs((r->>'lng')::float8 - c.lng) <= c.span * 1.2
        and length(coalesce(r->>'area', '')) <= 120
        and length(coalesce(r->>'address', '')) <= 250
        and jsonb_typeof(r->'hours_week') = 'array' and jsonb_array_length(r->'hours_week') in (0, 7)
        and length((r->'hours_week')::text) <= 800
        and jsonb_typeof(r->'kinds') = 'array' and (r->'kinds') <@ '["coffee","dessert","rooftop","budget"]'::jsonb
        and coalesce(r->>'maps_url', '') ~ '^(https://(maps\.google\.com|www\.google\.com/maps)/[^[:space:]"<>]{0,250})?$';
    exception when others then ok := false;
    end;
    continue when not coalesce(ok, false);

    insert into public.cafes (id, place_id, city, name, area, address, lat, lng, rating, rating_count, price, hours_week, kinds, maps_url, last_seen, source)
    values (r->>'id', r->>'place_id', p_city, r->>'name', coalesce(r->>'area', ''), coalesce(r->>'address', ''),
            (r->>'lat')::float8, (r->>'lng')::float8, round((r->>'rating')::numeric, 1), (r->>'rating_count')::int,
            (r->>'price')::int, r->'hours_week', r->'kinds', coalesce(r->>'maps_url', ''), now(), 'google')
    on conflict (id) do update set
      name = excluded.name, area = excluded.area, address = excluded.address, lat = excluded.lat, lng = excluded.lng,
      rating = excluded.rating, rating_count = excluded.rating_count, price = excluded.price,
      hours_week = excluded.hours_week, kinds = excluded.kinds, maps_url = excluded.maps_url, last_seen = now();
    n := n + 1;
  end loop;

  update public.cities set last_synced_at = now(), claimed_at = null where city = p_city;
  -- Cafes Google hasn't listed for a week (closed, or below 4★) drop off.
  delete from public.cafes where city = p_city and source = 'google' and last_seen < now() - interval '7 days';
  return n;
end $$;

revoke all on function public.crema_claim_city(text) from public;
revoke all on function public.crema_save_city_cafes(text, jsonb) from public;
grant execute on function public.crema_claim_city(text) to anon, authenticated;
grant execute on function public.crema_save_city_cafes(text, jsonb) to anon, authenticated;

-- Live updates: new cafes reach pages that are already open.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'cafes') then
    alter publication supabase_realtime add table public.cafes;
  end if;
end $$;
