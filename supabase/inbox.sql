-- Crema · inbox.sql
-- 1. Every cafe suggestion gets checked on Google, not only by the person who sent it:
--    any signed-in visitor's browser can pick up a few waiting ones (just the cafe's
--    name, city and area: nothing about who sent it) and check them.
-- 2. The Crema inbox: the owner can read all feedback and all cafe suggestions in the app.
--    Who counts as the owner is kept in crema_admins, filled in by hand from the
--    Supabase dashboard or CLI (never from the site), so no one can add themselves.

alter table public.cafe_suggestions add column if not exists claimed_by uuid;
alter table public.cafe_suggestions add column if not exists claimed_at timestamptz;

create table if not exists public.crema_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.crema_admins enable row level security;   -- no policies: nobody reads or writes it through the site

create or replace function public.crema_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.crema_admins where user_id = auth.uid());
$$;
revoke all on function public.crema_is_admin() from public;
grant execute on function public.crema_is_admin() to authenticated;

-- Hand a few waiting suggestions to this browser to check on Google (for 15 minutes).
create or replace function public.crema_claim_suggestions(p_limit int default 3)
returns table (id uuid, cafe_name text, city text, area text)
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  return query
  with pick as (
    select s.id from public.cafe_suggestions s
    where (s.claimed_at is null or s.claimed_at < now() - interval '15 minutes')
      and (s.status = 'pending'
           -- Ones that might pass later (more reviews, better rating, reopened) get checked again weekly.
           or (s.status = 'not_listed' and s.reason in ('few_reviews', 'low_rating', 'closed') and s.reviewed_at < now() - interval '7 days'))
    order by (s.status = 'pending') desc, s.created_at
    limit least(greatest(coalesce(p_limit, 5), 1), 10)
    for update skip locked
  )
  update public.cafe_suggestions s set claimed_by = auth.uid(), claimed_at = now()
  from pick where s.id = pick.id
  returning s.id, s.cafe_name, s.city, s.area;
end $$;
revoke all on function public.crema_claim_suggestions(int) from public;
grant execute on function public.crema_claim_suggestions(int) to authenticated;

-- The review result, now also from the browser that claimed it (or the owner).
create or replace function public.crema_review_suggestion(p_id uuid, p_row jsonb, p_reason text)
returns text language plpgsql security definer set search_path = public as $$
declare
  s public.cafe_suggestions%rowtype;
  c public.cities%rowtype;
  r jsonb := p_row;
  ok boolean;
begin
  select * into s from public.cafe_suggestions where id = p_id for update;
  if not found then raise exception 'Unknown suggestion'; end if;
  if not (s.user_id = auth.uid()
          or (s.claimed_by = auth.uid() and s.claimed_at > now() - interval '15 minutes')
          or public.crema_is_admin()) then
    raise exception 'Unknown suggestion';
  end if;
  -- A finished one is only looked at again by the browser that claimed it for its weekly re-check.
  if s.status = 'listed' then return s.status; end if;
  if s.status = 'not_listed' and not (s.claimed_by = auth.uid() and s.claimed_at > now() - interval '15 minutes') then return s.status; end if;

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

-- Everything people sent, newest first. Only for the owner.
create or replace function public.crema_inbox()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.crema_is_admin() then raise exception 'Not allowed'; end if;
  return jsonb_build_object(
    'feedback', coalesce((select jsonb_agg(x order by x.created_at desc) from (
        select f.id, f.message, f.page, f.created_at, coalesce(nullif(p.name, ''), split_part(u.email, '@', 1)) as who, u.email
        from public.feedback f left join public.profiles p on p.id = f.user_id left join auth.users u on u.id = f.user_id
        order by f.created_at desc) x), '[]'::jsonb),
    'suggestions', coalesce((select jsonb_agg(x order by x.created_at desc) from (
        select s.id, s.cafe_name, s.city, s.area, s.note, s.status, s.reason, s.cafe_id, s.created_at, s.reviewed_at,
               coalesce(nullif(p.name, ''), split_part(u.email, '@', 1)) as who, u.email
        from public.cafe_suggestions s left join public.profiles p on p.id = s.user_id left join auth.users u on u.id = s.user_id
        order by s.created_at desc) x), '[]'::jsonb)
  );
end $$;
revoke all on function public.crema_inbox() from public;
grant execute on function public.crema_inbox() to authenticated;
