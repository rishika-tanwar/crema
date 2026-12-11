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

-- 3. Cafes found on Google by the daily sync (see supabase/functions/sync-cafes).
--    Everyone can read them; only the sync (service role) writes.
create table if not exists public.cafes (
  id            text primary key,              -- "g-" + Google place id
  place_id      text not null unique,
  city          text not null,
  name          text not null,
  area          text not null default '',
  address       text not null default '',
  lat           double precision not null,
  lng           double precision not null,
  rating        numeric(2,1) not null,
  rating_count  int not null default 0,
  price         int not null default 2 check (price between 1 and 4),
  hours_week    jsonb not null default '[]'::jsonb,  -- 7 strings, Sunday first, e.g. "8 AM – 11 PM"
  kinds         jsonb not null default '[]'::jsonb,
  maps_url      text not null default '',
  last_seen     timestamptz not null default now()
);
create index if not exists cafes_city_idx on public.cafes (city);
alter table public.cafes enable row level security;
drop policy if exists "cafes: anyone can read" on public.cafes;
create policy "cafes: anyone can read" on public.cafes for select using (true);
grant select on public.cafes to anon, authenticated;
grant all on public.cafes to service_role;   -- the daily sync writes here

-- 4. Cities Crema covers. The daily sync and the site both read this, so a new row
--    here is all it takes to add a city (the list below is filled in for you).
create table if not exists public.cities (
  city    text primary key,
  state   text not null,
  lat     double precision not null,
  lng     double precision not null,
  span    numeric not null default 0.25,   -- how far around the centre to look, in degrees
  pages   int not null default 1 check (pages between 1 and 3),  -- 20 cafes a page; big cities 3, small towns 1
  active  boolean not null default true,
  sort    int not null default 100
);
alter table public.cities add column if not exists pages int not null default 1;
alter table public.cities add column if not exists last_synced_at timestamptz;   -- the sync refreshes the oldest cities first
alter table public.cities enable row level security;
drop policy if exists "cities: anyone can read" on public.cities;
create policy "cities: anyone can read" on public.cities for select using (true);
grant select on public.cities to anon, authenticated;
grant all on public.cities to service_role;
insert into public.cities (city, state, lat, lng, span, pages, sort) values
  ('Jaipur','Rajasthan',26.912,75.800,0.20,3,1),
  ('Jodhpur','Rajasthan',26.238,73.024,0.12,2,2),
  ('Udaipur','Rajasthan',24.585,73.712,0.12,2,3),
  ('Kota','Rajasthan',25.180,75.833,0.10,1,4),
  ('Ajmer','Rajasthan',26.449,74.639,0.10,1,5),
  ('Bikaner','Rajasthan',28.022,73.312,0.10,1,6),
  ('Alwar','Rajasthan',27.553,76.635,0.08,1,7),
  ('Jaisalmer','Rajasthan',26.915,70.908,0.08,1,8),
  ('Delhi','Delhi',28.610,77.210,0.15,3,9),
  ('Gurugram','Haryana',28.459,77.027,0.10,3,10),
  ('Faridabad','Haryana',28.408,77.317,0.07,1,11),
  ('Karnal','Haryana',29.686,76.990,0.08,1,12),
  ('Hisar','Haryana',29.149,75.721,0.08,1,13),
  ('Noida','Uttar Pradesh',28.560,77.400,0.08,2,14),
  ('Lucknow','Uttar Pradesh',26.850,80.950,0.15,2,15),
  ('Agra','Uttar Pradesh',27.177,78.008,0.10,1,16),
  ('Varanasi','Uttar Pradesh',25.318,82.990,0.10,1,17),
  ('Kanpur','Uttar Pradesh',26.449,80.331,0.10,1,18),
  ('Prayagraj','Uttar Pradesh',25.436,81.846,0.10,1,19),
  ('Mumbai','Maharashtra',19.050,72.870,0.25,3,20),
  ('Pune','Maharashtra',18.525,73.860,0.20,3,21),
  ('Nagpur','Maharashtra',21.146,79.088,0.12,2,22),
  ('Nashik','Maharashtra',19.998,73.790,0.10,1,23),
  ('Chhatrapati Sambhajinagar','Maharashtra',19.876,75.343,0.10,1,24),
  ('Kolhapur','Maharashtra',16.705,74.243,0.08,1,25),
  ('Goa','Goa',15.400,73.950,0.45,3,26),
  ('Ahmedabad','Gujarat',23.030,72.570,0.20,3,27),
  ('Surat','Gujarat',21.170,72.831,0.12,2,28),
  ('Vadodara','Gujarat',22.307,73.181,0.10,2,29),
  ('Rajkot','Gujarat',22.303,70.802,0.10,1,30),
  ('Indore','Madhya Pradesh',22.720,75.860,0.12,2,31),
  ('Bhopal','Madhya Pradesh',23.259,77.413,0.12,2,32),
  ('Gwalior','Madhya Pradesh',26.218,78.183,0.10,1,33),
  ('Jabalpur','Madhya Pradesh',23.181,79.987,0.10,1,34),
  ('Ujjain','Madhya Pradesh',23.179,75.785,0.07,1,35),
  ('Raipur','Chhattisgarh',21.251,81.630,0.10,1,36),
  ('Bilaspur','Chhattisgarh',22.080,82.140,0.08,1,37),
  ('Chandigarh','Chandigarh',30.730,76.780,0.15,3,38),
  ('Amritsar','Punjab',31.634,74.872,0.10,1,39),
  ('Ludhiana','Punjab',30.901,75.857,0.10,2,40),
  ('Jalandhar','Punjab',31.326,75.576,0.08,1,41),
  ('Patiala','Punjab',30.340,76.386,0.08,1,42),
  ('Shimla','Himachal Pradesh',31.104,77.173,0.08,1,43),
  ('Manali','Himachal Pradesh',32.240,77.189,0.08,1,44),
  ('Dharamshala','Himachal Pradesh',32.219,76.323,0.08,1,45),
  ('Kasol','Himachal Pradesh',32.010,77.315,0.05,1,46),
  ('Dehradun','Uttarakhand',30.316,78.032,0.10,2,47),
  ('Mussoorie','Uttarakhand',30.459,78.064,0.04,1,48),
  ('Rishikesh','Uttarakhand',30.087,78.268,0.08,1,49),
  ('Haridwar','Uttarakhand',29.945,78.164,0.05,1,50),
  ('Nainital','Uttarakhand',29.380,79.463,0.06,1,51),
  ('Srinagar','Jammu and Kashmir',34.084,74.797,0.10,1,52),
  ('Jammu','Jammu and Kashmir',32.727,74.857,0.08,1,53),
  ('Leh','Ladakh',34.164,77.585,0.06,1,54),
  ('Bengaluru','Karnataka',12.960,77.610,0.25,3,55),
  ('Mysuru','Karnataka',12.300,76.650,0.10,2,56),
  ('Mangaluru','Karnataka',12.914,74.856,0.10,1,57),
  ('Hubballi','Karnataka',15.364,75.124,0.08,1,58),
  ('Coorg','Karnataka',12.421,75.739,0.12,1,59),
  ('Kochi','Kerala',9.980,76.280,0.15,2,60),
  ('Thiruvananthapuram','Kerala',8.524,76.936,0.10,2,61),
  ('Kozhikode','Kerala',11.258,75.780,0.08,1,62),
  ('Thrissur','Kerala',10.527,76.214,0.08,1,63),
  ('Munnar','Kerala',10.089,77.060,0.06,1,64),
  ('Chennai','Tamil Nadu',13.045,80.240,0.20,3,65),
  ('Coimbatore','Tamil Nadu',11.017,76.956,0.12,2,66),
  ('Madurai','Tamil Nadu',9.925,78.120,0.10,1,67),
  ('Tiruchirappalli','Tamil Nadu',10.790,78.705,0.08,1,68),
  ('Ooty','Tamil Nadu',11.411,76.695,0.06,1,69),
  ('Puducherry','Puducherry',11.934,79.830,0.08,1,70),
  ('Hyderabad','Telangana',17.405,78.460,0.25,3,71),
  ('Warangal','Telangana',17.968,79.594,0.08,1,72),
  ('Visakhapatnam','Andhra Pradesh',17.687,83.218,0.12,2,73),
  ('Vijayawada','Andhra Pradesh',16.506,80.648,0.10,1,74),
  ('Guntur','Andhra Pradesh',16.306,80.436,0.07,1,75),
  ('Tirupati','Andhra Pradesh',13.629,79.419,0.08,1,76),
  ('Kolkata','West Bengal',22.540,88.355,0.20,3,77),
  ('Siliguri','West Bengal',26.727,88.395,0.08,1,78),
  ('Darjeeling','West Bengal',27.041,88.266,0.06,1,79),
  ('Bhubaneswar','Odisha',20.296,85.825,0.10,2,80),
  ('Cuttack','Odisha',20.470,85.883,0.05,1,81),
  ('Puri','Odisha',19.813,85.831,0.06,1,82),
  ('Patna','Bihar',25.594,85.138,0.10,2,83),
  ('Gaya','Bihar',24.796,85.008,0.07,1,84),
  ('Ranchi','Jharkhand',23.344,85.310,0.10,1,85),
  ('Jamshedpur','Jharkhand',22.805,86.203,0.08,1,86),
  ('Guwahati','Assam',26.144,91.736,0.10,2,87),
  ('Dibrugarh','Assam',27.472,94.912,0.06,1,88),
  ('Shillong','Meghalaya',25.578,91.893,0.08,1,89),
  ('Gangtok','Sikkim',27.339,88.607,0.06,1,90),
  ('Itanagar','Arunachal Pradesh',27.084,93.605,0.06,1,91),
  ('Kohima','Nagaland',25.675,94.110,0.06,1,92),
  ('Imphal','Manipur',24.817,93.937,0.08,1,93),
  ('Aizawl','Mizoram',23.727,92.718,0.06,1,94),
  ('Agartala','Tripura',23.831,91.287,0.08,1,95),
  ('Port Blair','Andaman and Nicobar Islands',11.623,92.726,0.06,1,96),
  ('Daman','Dadra and Nagar Haveli and Daman and Diu',20.414,72.833,0.06,1,97),
  ('Kavaratti','Lakshadweep',10.566,72.642,0.04,1,98),
  ('Mount Abu','Rajasthan',24.593,72.708,0.05,1,99),
  ('Bhilwara','Rajasthan',25.347,74.640,0.06,1,100),
  ('Sikar','Rajasthan',27.610,75.139,0.06,1,101),
  ('Chittorgarh','Rajasthan',24.879,74.630,0.05,1,102),
  ('Sri Ganganagar','Rajasthan',29.904,73.877,0.06,1,103),
  ('Bharatpur','Rajasthan',27.217,77.490,0.05,1,104),
  ('Ambala','Haryana',30.378,76.776,0.06,1,105),
  ('Panipat','Haryana',29.391,76.968,0.06,1,106),
  ('Rohtak','Haryana',28.895,76.607,0.06,1,107),
  ('Sonipat','Haryana',28.994,77.019,0.05,1,108),
  ('Kurukshetra','Haryana',29.969,76.878,0.05,1,109),
  ('Ghaziabad','Uttar Pradesh',28.669,77.454,0.05,1,110),
  ('Meerut','Uttar Pradesh',28.984,77.706,0.07,1,111),
  ('Mathura','Uttar Pradesh',27.492,77.673,0.06,1,112),
  ('Gorakhpur','Uttar Pradesh',26.760,83.373,0.07,1,113),
  ('Bareilly','Uttar Pradesh',28.367,79.430,0.07,1,114),
  ('Aligarh','Uttar Pradesh',27.897,78.088,0.06,1,115),
  ('Ayodhya','Uttar Pradesh',26.799,82.204,0.05,1,116),
  ('Lonavala','Maharashtra',18.754,73.407,0.05,1,117),
  ('Solapur','Maharashtra',17.660,75.906,0.07,1,118),
  ('Amravati','Maharashtra',20.937,77.779,0.07,1,119),
  ('Mahabaleshwar','Maharashtra',17.925,73.658,0.04,1,120),
  ('Alibag','Maharashtra',18.641,72.872,0.04,1,121),
  ('Bhavnagar','Gujarat',21.764,72.152,0.06,1,122),
  ('Jamnagar','Gujarat',22.470,70.058,0.06,1,123),
  ('Junagadh','Gujarat',21.522,70.457,0.05,1,124),
  ('Anand','Gujarat',22.556,72.951,0.05,1,125),
  ('Bhuj','Gujarat',23.242,69.667,0.05,1,126),
  ('Sagar','Madhya Pradesh',23.838,78.738,0.05,1,127),
  ('Satna','Madhya Pradesh',24.580,80.833,0.05,1,128),
  ('Rewa','Madhya Pradesh',24.534,81.304,0.05,1,129),
  ('Pachmarhi','Madhya Pradesh',22.468,78.433,0.04,1,130),
  ('Khajuraho','Madhya Pradesh',24.832,79.920,0.04,1,131),
  ('Bhilai','Chhattisgarh',21.209,81.428,0.06,1,132),
  ('Durg','Chhattisgarh',21.190,81.285,0.05,1,133),
  ('Korba','Chhattisgarh',22.350,82.680,0.05,1,134),
  ('Jagdalpur','Chhattisgarh',19.082,82.021,0.05,1,135),
  ('Bathinda','Punjab',30.211,74.945,0.06,1,136),
  ('Pathankot','Punjab',32.274,75.652,0.05,1,137),
  ('Hoshiarpur','Punjab',31.532,75.912,0.05,1,138),
  ('Kullu','Himachal Pradesh',31.958,77.109,0.04,1,139),
  ('Solan','Himachal Pradesh',30.905,77.097,0.05,1,140),
  ('Kasauli','Himachal Pradesh',30.900,76.965,0.03,1,141),
  ('Mandi','Himachal Pradesh',31.708,76.932,0.04,1,142),
  ('Dalhousie','Himachal Pradesh',32.539,75.971,0.04,1,143),
  ('Haldwani','Uttarakhand',29.219,79.513,0.06,1,144),
  ('Roorkee','Uttarakhand',29.854,77.888,0.05,1,145),
  ('Almora','Uttarakhand',29.597,79.659,0.04,1,146),
  ('Gulmarg','Jammu and Kashmir',34.048,74.380,0.04,1,147),
  ('Pahalgam','Jammu and Kashmir',34.016,75.318,0.04,1,148),
  ('Anantnag','Jammu and Kashmir',33.730,75.150,0.05,1,149),
  ('Kargil','Ladakh',34.553,76.131,0.04,1,150),
  ('Belagavi','Karnataka',15.849,74.497,0.07,1,151),
  ('Davanagere','Karnataka',14.464,75.921,0.06,1,152),
  ('Kalaburagi','Karnataka',17.329,76.835,0.06,1,153),
  ('Udupi','Karnataka',13.341,74.747,0.05,1,154),
  ('Hampi','Karnataka',15.335,76.460,0.04,1,155),
  ('Chikkamagaluru','Karnataka',13.316,75.772,0.05,1,156),
  ('Shivamogga','Karnataka',13.929,75.568,0.05,1,157),
  ('Kollam','Kerala',8.893,76.614,0.06,1,158),
  ('Kannur','Kerala',11.875,75.370,0.06,1,159),
  ('Alappuzha','Kerala',9.498,76.339,0.05,1,160),
  ('Kottayam','Kerala',9.592,76.522,0.05,1,161),
  ('Varkala','Kerala',8.734,76.716,0.04,1,162),
  ('Wayanad','Kerala',11.609,76.083,0.08,1,163),
  ('Salem','Tamil Nadu',11.664,78.146,0.07,1,164),
  ('Tirunelveli','Tamil Nadu',8.714,77.757,0.06,1,165),
  ('Vellore','Tamil Nadu',12.916,79.133,0.06,1,166),
  ('Kodaikanal','Tamil Nadu',10.238,77.489,0.04,1,167),
  ('Thanjavur','Tamil Nadu',10.787,79.138,0.05,1,168),
  ('Erode','Tamil Nadu',11.341,77.717,0.05,1,169),
  ('Karaikal','Puducherry',10.925,79.838,0.04,1,170),
  ('Karimnagar','Telangana',18.439,79.128,0.05,1,171),
  ('Nizamabad','Telangana',18.672,78.094,0.05,1,172),
  ('Khammam','Telangana',17.247,80.151,0.05,1,173),
  ('Nellore','Andhra Pradesh',14.443,79.986,0.06,1,174),
  ('Kakinada','Andhra Pradesh',16.989,82.247,0.05,1,175),
  ('Rajahmundry','Andhra Pradesh',17.000,81.804,0.06,1,176),
  ('Kurnool','Andhra Pradesh',15.828,78.037,0.06,1,177),
  ('Anantapur','Andhra Pradesh',14.682,77.600,0.05,1,178),
  ('Durgapur','West Bengal',23.520,87.312,0.06,1,179),
  ('Asansol','West Bengal',23.684,86.983,0.06,1,180),
  ('Shantiniketan','West Bengal',23.681,87.685,0.04,1,181),
  ('Kalimpong','West Bengal',27.060,88.470,0.04,1,182),
  ('Rourkela','Odisha',22.260,84.854,0.06,1,183),
  ('Sambalpur','Odisha',21.466,83.982,0.05,1,184),
  ('Berhampur','Odisha',19.315,84.792,0.05,1,185),
  ('Muzaffarpur','Bihar',26.120,85.364,0.06,1,186),
  ('Bhagalpur','Bihar',25.244,86.972,0.06,1,187),
  ('Darbhanga','Bihar',26.152,85.897,0.05,1,188),
  ('Dhanbad','Jharkhand',23.796,86.430,0.06,1,189),
  ('Bokaro','Jharkhand',23.669,86.151,0.06,1,190),
  ('Deoghar','Jharkhand',24.482,86.695,0.05,1,191),
  ('Silchar','Assam',24.833,92.779,0.05,1,192),
  ('Jorhat','Assam',26.757,94.203,0.05,1,193),
  ('Tezpur','Assam',26.633,92.800,0.05,1,194),
  ('Tura','Meghalaya',25.514,90.203,0.04,1,195),
  ('Sohra','Meghalaya',25.300,91.700,0.04,1,196),
  ('Namchi','Sikkim',27.166,88.363,0.04,1,197),
  ('Pelling','Sikkim',27.300,88.233,0.03,1,198),
  ('Tawang','Arunachal Pradesh',27.586,91.866,0.04,1,199),
  ('Pasighat','Arunachal Pradesh',28.066,95.326,0.04,1,200),
  ('Dimapur','Nagaland',25.906,93.727,0.05,1,201),
  ('Churachandpur','Manipur',24.333,93.683,0.04,1,202),
  ('Lunglei','Mizoram',22.888,92.734,0.04,1,203),
  ('Dharmanagar','Tripura',24.367,92.167,0.04,1,204),
  ('Swaraj Dweep','Andaman and Nicobar Islands',12.010,92.990,0.04,1,205),
  ('Silvassa','Dadra and Nagar Haveli and Daman and Diu',20.274,73.017,0.05,1,206),
  ('Diu','Dadra and Nagar Haveli and Daman and Diu',20.714,70.987,0.04,1,207)
on conflict (city) do nothing;

-- 5. A log of every sync run (only you can see it, in Table Editor → sync_runs).
create table if not exists public.sync_runs (
  id        bigint generated always as identity primary key,
  ran_at    timestamptz not null default now(),
  saved     int not null default 0,
  per_city  jsonb not null default '{}'::jsonb,
  errors    jsonb not null default '[]'::jsonb
);
alter table public.sync_runs enable row level security;   -- no policies: hidden from visitors
grant all on public.sync_runs to service_role;

-- 6. Accounts: the server creates each profile the moment someone signs up, and
--    remembers their email, when they joined and when they were last on the site.
alter table public.profiles add column if not exists email        text not null default '';
alter table public.profiles add column if not exists created_at   timestamptz not null default now();
alter table public.profiles add column if not exists last_seen_at timestamptz;

create or replace function public.crema_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, email)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'name', ''), split_part(new.email, '@', 1)), coalesce(new.email, ''))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists crema_on_signup on auth.users;
create trigger crema_on_signup after insert on auth.users for each row execute function public.crema_new_user();

-- Make a profile for anyone who signed up before this existed and has none.
insert into public.profiles (id, name, email)
select u.id, coalesce(nullif(u.raw_user_meta_data->>'name', ''), split_part(u.email, '@', 1)), coalesce(u.email, '')
from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;

-- Fill in email for anyone who signed up before this existed.
update public.profiles p set email = u.email from auth.users u where u.id = p.id and p.email = '';

-- 7. Live updates: new reviews and cafe changes reach open pages without a refresh.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'dish_posts') then
    alter publication supabase_realtime add table public.dish_posts;
  end if;
end $$;

-- 8. Where each cafe came from (google), and its website if known.
alter table public.cafes add column if not exists source text not null default 'google';
alter table public.cafes alter column rating drop not null;
alter table public.cafes add column if not exists website text not null default '';
create index if not exists cafes_source_city_idx on public.cafes (source, city);
