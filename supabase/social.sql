-- 11. Saved lists: people make lists of cafes and share them with a link.
--     Everything here is new; to take it out again run supabase/social-remove.sql.

-- Saved lists. Anyone with the link can read a list; only its owner can change it.
create table if not exists public.saved_lists (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade default auth.uid(),
  owner_name text not null default '' check (length(owner_name) <= 40),
  name       text not null check (length(btrim(name)) between 1 and 60),
  created_at timestamptz not null default now()
);
create index if not exists saved_lists_user_idx on public.saved_lists (user_id);
alter table public.saved_lists enable row level security;
drop policy if exists "saved_lists: anyone can read" on public.saved_lists;
drop policy if exists "saved_lists: owner writes" on public.saved_lists;
create policy "saved_lists: anyone can read" on public.saved_lists for select using (true);
create policy "saved_lists: owner writes" on public.saved_lists for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.saved_list_items (
  list_id  uuid not null references public.saved_lists(id) on delete cascade,
  cafe_id  text not null check (length(cafe_id) between 1 and 320),
  added_at timestamptz not null default now(),
  primary key (list_id, cafe_id)
);
alter table public.saved_list_items enable row level security;
drop policy if exists "saved_list_items: anyone can read" on public.saved_list_items;
drop policy if exists "saved_list_items: owner writes" on public.saved_list_items;
create policy "saved_list_items: anyone can read" on public.saved_list_items for select using (true);
create policy "saved_list_items: owner writes" on public.saved_list_items for all
  using (exists (select 1 from public.saved_lists l where l.id = list_id and l.user_id = auth.uid()))
  with check (exists (select 1 from public.saved_lists l where l.id = list_id and l.user_id = auth.uid()));

-- Who may use the tables (the policies above still decide which rows).
grant select on public.saved_lists, public.saved_list_items to anon, authenticated;
grant insert, update, delete on public.saved_lists, public.saved_list_items to authenticated;

-- Live updates for lists.
do $$ begin
  begin alter publication supabase_realtime add table public.saved_list_items; exception when duplicate_object then null; end;
end $$;
