-- Crema · one-time Supabase setup
-- Paste all of this into Supabase → SQL Editor → New query, then click "Run".
-- It is safe to run more than once.

-- 1. Each person's saved cafes, want-to-try list and journal (private to them)
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  name        text not null default '',
  favs        jsonb not null default '[]'::jsonb,
  wish        jsonb not null default '[]'::jsonb,
  memories    jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);
alter table public.profiles enable row level security;

drop policy if exists "profiles: read own"   on public.profiles;
drop policy if exists "profiles: insert own" on public.profiles;
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: read own"   on public.profiles for select using (auth.uid() = id);
create policy "profiles: insert own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles: update own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- 2. Favourite-dish reviews: everyone can read them, people edit only their own
create table if not exists public.dish_posts (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cafe_id     text not null,
  name        text not null check (char_length(name) between 1 and 60),
  rating      int  not null check (rating between 1 and 5),
  dish        text not null check (char_length(dish) between 2 and 60),
  note        text not null default '' check (char_length(note) <= 300),
  created_at  date not null default current_date,
  unique (user_id, cafe_id)
);
alter table public.dish_posts enable row level security;

drop policy if exists "dish_posts: anyone can read" on public.dish_posts;
drop policy if exists "dish_posts: insert own"      on public.dish_posts;
drop policy if exists "dish_posts: update own"      on public.dish_posts;
drop policy if exists "dish_posts: delete own"      on public.dish_posts;
create policy "dish_posts: anyone can read" on public.dish_posts for select using (true);
create policy "dish_posts: insert own"      on public.dish_posts for insert with check (auth.uid() = user_id);
create policy "dish_posts: update own"      on public.dish_posts for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "dish_posts: delete own"      on public.dish_posts for delete using (auth.uid() = user_id);

grant select on public.dish_posts to anon, authenticated;
grant insert, update, delete on public.dish_posts to authenticated;
grant select, insert, update on public.profiles to authenticated;
