-- Crema · suggestions.sql
-- 1. Feedback: ideas to make Crema better, from signed-in people.
-- 2. Cafe suggestions: "you're missing this cafe". Each one is checked against
--    Google by the suggester's browser (the same way cities are filled). If Google
--    has it as an open cafe in that city with 4★+ from 30+ people, it's listed for
--    everyone; otherwise it's marked "not listed" with the reason.
-- Only the person who wrote a row can read it back; nobody else can.

create table if not exists public.feedback (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  message    text not null check (length(btrim(message)) between 3 and 2000),
  page       text not null default '' check (length(page) <= 40),
  created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
drop policy if exists "feedback: write own" on public.feedback;
drop policy if exists "feedback: read own" on public.feedback;
create policy "feedback: write own" on public.feedback for insert to authenticated with check (user_id = auth.uid());
create policy "feedback: read own" on public.feedback for select to authenticated using (user_id = auth.uid());
grant select, insert on public.feedback to authenticated;

create table if not exists public.cafe_suggestions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  cafe_name   text not null check (length(btrim(cafe_name)) between 2 and 120),
  city        text not null check (length(city) between 1 and 80),
  area        text not null default '' check (length(area) <= 120),
  note        text not null default '' check (length(note) <= 500),
  status      text not null default 'pending' check (status in ('pending', 'listed', 'not_listed')),
  reason      text not null default '' check (length(reason) <= 60),
  cafe_id     text,
  created_at  timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index if not exists cafe_suggestions_once_idx on public.cafe_suggestions (user_id, lower(btrim(cafe_name)), city);
alter table public.cafe_suggestions enable row level security;
drop policy if exists "cafe_suggestions: write own" on public.cafe_suggestions;
drop policy if exists "cafe_suggestions: read own" on public.cafe_suggestions;
create policy "cafe_suggestions: write own" on public.cafe_suggestions for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and cafe_id is null and reviewed_at is null and reason = '');
create policy "cafe_suggestions: read own" on public.cafe_suggestions for select to authenticated using (user_id = auth.uid());
grant select, insert on public.cafe_suggestions to authenticated;

-- The review result. p_row is the cafe as Google has it (same shape as the city fill),
-- or null with p_reason when Google says it doesn't qualify.
create or replace function public.crema_review_suggestion(p_id uuid, p_row jsonb, p_reason text)
returns text language plpgsql security definer set search_path = public as $$
declare
  s public.cafe_suggestions%rowtype;
  c public.cities%rowtype;
  r jsonb := p_row;
  ok boolean;
begin
  select * into s from public.cafe_suggestions where id = p_id and user_id = auth.uid() for update;
  if not found then raise exception 'Unknown suggestion'; end if;
  if s.status <> 'pending' then return s.status; end if;

  if r is null then
    update public.cafe_suggestions set status = 'not_listed', reviewed_at = now(),
      reason = case when p_reason in ('not_found', 'low_rating', 'few_reviews', 'closed', 'not_cafe', 'other_city') then p_reason else 'not_found' end
    where id = p_id;
    return 'not_listed';
  end if;

  select * into c from public.cities where city = s.city and active;
  if not found then raise exception 'Unknown city'; end if;
  begin
    ok := r->>'id' ~ '^g-[A-Za-z0-9_-]{10,250}$' and r->>'id' = 'g-' || (r->>'place_id')
      and length(coalesce(r->>'name', '')) between 1 and 120
      and (r->>'rating')::numeric between 4 and 5
      and (r->>'rating_count')::int between 30 and 10000000
      and (r->>'price')::int between 1 and 4
      and abs((r->>'lat')::float8 - c.lat) <= c.span * 1.5
      and abs((r->>'lng')::float8 - c.lng) <= c.span * 1.5
      and length(coalesce(r->>'area', '')) <= 120
      and length(coalesce(r->>'address', '')) <= 250
      and jsonb_typeof(r->'hours_week') = 'array' and jsonb_array_length(r->'hours_week') in (0, 7)
      and length((r->'hours_week')::text) <= 800
      and jsonb_typeof(r->'kinds') = 'array' and (r->'kinds') <@ '["coffee","dessert","rooftop","budget"]'::jsonb
      and coalesce(r->>'maps_url', '') ~ '^(https://(maps\.google\.com|www\.google\.com/maps)/[^[:space:]"<>]{0,250})?$';
  exception when others then ok := false;
  end;
  if not coalesce(ok, false) then raise exception 'Bad cafe'; end if;

  -- 'suggested' cafes stay even if the city's top-20 search doesn't bring them back.
  insert into public.cafes (id, place_id, city, name, area, address, lat, lng, rating, rating_count, price, hours_week, kinds, maps_url, last_seen, source)
  values (r->>'id', r->>'place_id', s.city, r->>'name', coalesce(r->>'area', ''), coalesce(r->>'address', ''),
          (r->>'lat')::float8, (r->>'lng')::float8, round((r->>'rating')::numeric, 1), (r->>'rating_count')::int,
          (r->>'price')::int, r->'hours_week', r->'kinds', coalesce(r->>'maps_url', ''), now(), 'suggested')
  on conflict (id) do update set last_seen = now(), rating = excluded.rating, rating_count = excluded.rating_count;

  update public.cafe_suggestions set status = 'listed', reviewed_at = now(), cafe_id = r->>'id', reason = '' where id = p_id;
  return 'listed';
end $$;
revoke all on function public.crema_review_suggestion(uuid, jsonb, text) from public;
grant execute on function public.crema_review_suggestion(uuid, jsonb, text) to authenticated;
