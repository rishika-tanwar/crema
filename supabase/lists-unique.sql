-- One list per name per person: "Date" and "date " count as the same list.
-- Merges any duplicates already saved (their cafes move into the oldest list),
-- then adds a rule so a second list with the same name can't be made.
begin;
with ranked as (
  select id, first_value(id) over (partition by user_id, lower(btrim(name)) order by created_at, id) keep_id
  from public.saved_lists
), dupes as (select id, keep_id from ranked where id <> keep_id)
insert into public.saved_list_items (list_id, cafe_id, added_at)
select d.keep_id, i.cafe_id, i.added_at from public.saved_list_items i join dupes d on d.id = i.list_id
on conflict (list_id, cafe_id) do nothing;

with ranked as (
  select id, first_value(id) over (partition by user_id, lower(btrim(name)) order by created_at, id) keep_id
  from public.saved_lists
)
delete from public.saved_lists l using ranked r where l.id = r.id and r.id <> r.keep_id;

update public.saved_lists set name = btrim(name) where name <> btrim(name);
create unique index if not exists saved_lists_one_name_idx on public.saved_lists (user_id, lower(btrim(name)));
commit;
