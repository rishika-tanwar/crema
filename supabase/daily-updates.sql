-- Crema · daily-updates.sql
-- The "Daily updates" tab in the Crema inbox: each day, how many cafes were added,
-- updated or dropped, and in which cities. Run this once in Supabase → SQL Editor,
-- after inbox.sql. Safe to run again. Counting starts from the moment you run it.
--
-- Every change to public.cafes is noted in cafe_changes by a trigger, whoever made it
-- (the nightly Google sync, a visitor's browser lookup, or a suggestion that passed).
-- "Updated" means something people see changed: name, area, address, pin, rating,
-- price, opening hours, mood tags, map link or website. A new review count on its own
-- doesn't count, or nearly every cafe would show as updated every night.

create table if not exists public.cafe_changes (
  id         bigint generated always as identity primary key,
  at         timestamptz not null default now(),
  city       text not null,
  cafe_id    text not null,
  cafe_name  text not null default '',
  change     text not null check (change in ('added', 'updated', 'removed'))
);
create index if not exists cafe_changes_at_idx on public.cafe_changes (at);
alter table public.cafe_changes enable row level security;   -- no policies: only read through crema_daily_updates()
revoke all on public.cafe_changes from public, anon, authenticated;

create or replace function public.crema_note_cafe_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.cafe_changes (city, cafe_id, cafe_name, change) values (new.city, new.id, new.name, 'added');
  elsif tg_op = 'DELETE' then
    insert into public.cafe_changes (city, cafe_id, cafe_name, change) values (old.city, old.id, old.name, 'removed');
  elsif (new.name, new.area, new.address, new.lat, new.lng, new.rating, new.price, new.hours_week, new.kinds, new.maps_url, new.website, new.city)
        is distinct from
        (old.name, old.area, old.address, old.lat, old.lng, old.rating, old.price, old.hours_week, old.kinds, old.maps_url, old.website, old.city) then
    -- One "updated" per cafe per day is enough (the sync and browser lookups can both touch it).
    if not exists (select 1 from public.cafe_changes
                   where cafe_id = new.id and change = 'updated'
                     and at >= date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata') then
      insert into public.cafe_changes (city, cafe_id, cafe_name, change) values (new.city, new.id, new.name, 'updated');
    end if;
  end if;
  return null;
end $$;
revoke all on function public.crema_note_cafe_change() from public, anon, authenticated;

drop trigger if exists crema_cafe_changes on public.cafes;
create trigger crema_cafe_changes after insert or update or delete on public.cafes
  for each row execute function public.crema_note_cafe_change();

-- The last p_days days (India time), newest first, with a line per city. Only for the owner.
create or replace function public.crema_daily_updates(p_days int default 14)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  since timestamptz;
begin
  if not public.crema_is_admin() then raise exception 'Not allowed'; end if;
  -- Keep about three months of history.
  delete from public.cafe_changes where at < now() - interval '90 days';
  since := (date_trunc('day', now() at time zone 'Asia/Kolkata') - make_interval(days => least(greatest(coalesce(p_days, 14), 1), 90) - 1)) at time zone 'Asia/Kolkata';
  return coalesce((
    select jsonb_agg(d order by d.day desc) from (
      select x.day,
             sum(x.added)::int as added, sum(x.updated)::int as updated, sum(x.removed)::int as removed,
             jsonb_agg(jsonb_build_object('city', x.city, 'added', x.added, 'updated', x.updated, 'removed', x.removed,
                                          'new_names', x.new_names)
                       order by x.added + x.updated + x.removed desc, x.city) as cities
      from (
        select (c.at at time zone 'Asia/Kolkata')::date as day, c.city,
               count(*) filter (where c.change = 'added')   as added,
               count(*) filter (where c.change = 'updated') as updated,
               count(*) filter (where c.change = 'removed') as removed,
               coalesce(jsonb_agg(c.cafe_name order by c.at) filter (where c.change = 'added'), '[]'::jsonb) as new_names
        from public.cafe_changes c
        where c.at >= since
        group by 1, 2
      ) x
      group by x.day
    ) d), '[]'::jsonb);
end $$;
revoke all on function public.crema_daily_updates(int) from public;
grant execute on function public.crema_daily_updates(int) to authenticated;
