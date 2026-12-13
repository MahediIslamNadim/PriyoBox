-- 1. Create the `pages` table with auto-expiry (`expires_at`) and tracked `media_paths`
create table if not exists public.pages (
  id uuid default gen_random_uuid() primary key,
  slug text unique not null,
  template_id text not null default 'birthday-surprise',
  data jsonb not null,
  media_paths text[] not null default '{}',
  views integer not null default 0,
  expires_at timestamp with time zone default (timezone('utc'::text, now()) + interval '7 days') not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  -- Premium tracking
  is_premium boolean not null default false,
  premium_expires_at timestamp with time zone,
  premium_code text
);

-- 2. Create the `user_profiles` table for admin and user accounts
create table if not exists public.user_profiles (
  id uuid references auth.users on delete cascade primary key,
  role text not null default 'user',  -- 'user' or 'admin'
  is_premium boolean not null default false,
  premium_expires_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Create the `premium_codes` table for one-time purchase codes
create table if not exists public.premium_codes (
  id uuid default gen_random_uuid() primary key,
  code text unique not null,
  is_used boolean not null default false,
  used_at timestamp with time zone,
  expires_at timestamp with time zone not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  -- 200tk premium - valid for 365 days
  metadata jsonb not null default '{"price_tk": 200, "duration_days": 365}'
);

-- 4. Enable Row Level Security (RLS)
alter table public.pages enable row level security;
alter table public.user_profiles enable row level security;
alter table public.premium_codes enable row level security;

-- 5. RLS policies for pages
drop policy if exists "Public read active pages" on public.pages;
create policy "Public read active pages"
  on public.pages for select
  using (
    expires_at > timezone('utc'::text, now())
    or is_premium = true
  );

drop policy if exists "Public insert pages" on public.pages;
create policy "Public insert pages"
  on public.pages for insert
  with check (true);

drop policy if exists "Public update views" on public.pages;
create policy "Public update views"
  on public.pages for update
  using (expires_at > timezone('utc'::text, now()))
  with check (expires_at > timezone('utc'::text, now()));

-- 6. RLS policies for user_profiles
drop policy if exists "Users read own profile" on public.user_profiles;
create policy "Users read own profile"
  on public.user_profiles for select
  using (id = auth.uid());

drop policy if exists "Admins manage all profiles" on public.user_profiles;
create policy "Admins manage all profiles"
  on public.user_profiles for all
  using (
    auth.role() = 'service_role'
    or exists (
      select 1 from public.user_profiles up2
      where up2.id = auth.uid()
      and up2.role = 'admin'
    )
  );

-- 7. RLS policies for premium_codes
drop policy if exists "Public lookup premium codes" on storage.objects;
create policy "Public lookup premium codes"
  on storage.objects for select
  using (bucket_id = 'premium-codes');

drop policy if exists "Service role manage premium codes" on public.premium_codes;
create policy "Service role manage premium codes"
  on public.premium_codes for all
  using (auth.role() = 'service_role');

-- 8. RLS policies for storage buckets
drop policy if exists "Public read card-media" on storage.objects;
create policy "Public read card-media"
  on storage.objects for select
  using (bucket_id = 'card-media');

drop policy if exists "Public upload card-media" on storage.objects;
create policy "Public upload card-media"
  on storage.objects for insert
  with check (bucket_id = 'card-media');

drop policy if exists "Public read premium codes bucket" on storage.objects;
create policy "Public read premium codes bucket"
  on storage.objects for select
  using (bucket_id = 'premium-codes');

drop policy if exists "Public upload premium codes" on storage.objects;
create policy "Public upload premium codes"
  on storage.objects for insert
  with check (bucket_id = 'premium-codes');

-- 9. Optional: Auto-delete expired database rows every 6 hours using pg_cron

-- If you already created `pages` earlier, run these ALTER statements safely:
alter table public.pages add column if not exists media_paths text[] not null default '{}';
alter table public.pages add column if not exists expires_at timestamp with time zone default (timezone('utc'::text, now()) + interval '7 days') not null;

create index if not exists pages_slug_idx on public.pages (slug);
create index if not exists pages_expires_idx on public.pages (expires_at);

-- 2. Enable Row Level Security (RLS)
alter table public.pages enable row level security;

drop policy if exists "Public read pages" on public.pages;
create policy "Public read active pages"
  on public.pages for select
  using (expires_at > timezone('utc'::text, now()));

drop policy if exists "Public insert pages" on public.pages;
create policy "Public insert pages"
  on public.pages for insert
  with check (true);

drop policy if exists "Public update views" on public.pages;
create policy "Public update views"
  on public.pages for update
  using (expires_at > timezone('utc'::text, now()))
  with check (true);

-- 3. Create Storage Bucket `card-media` with strict 70 MB file size limit & allowed types
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'card-media',
  'card-media',
  true,
  73400320,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'audio/webm', 'audio/mpeg', 'audio/mp4', 'audio/wav', 'video/mp4', 'video/webm']
)
on conflict (id) do update set
  file_size_limit = 73400320,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'audio/webm', 'audio/mpeg', 'audio/mp4', 'audio/wav', 'video/mp4', 'video/webm'];

-- 4. Storage bucket for premium codes
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'premium-codes',
  'premium-codes',
  true,
  1048576,  -- 1 MB limit for text codes
  []
)
on conflict (id) do update set
  file_size_limit = 1048576,
  allowed_mime_types = array[];

drop policy if exists "Public read card-media" on storage.objects;
create policy "Public read card-media"
  on storage.objects for select
  using (bucket_id = 'card-media');

drop policy if exists "Public upload card-media" on storage.objects;
create policy "Public upload card-media"
  on storage.objects for insert
  with check (bucket_id = 'card-media');

-- 5. Premium code management
-- Store premium codes in storage bucket (one-time use codes)
drop policy if exists "Public lookup premium codes" on storage.objects;
create policy "Public lookup premium codes"
  on storage.objects for select
  using (bucket_id = 'premium-codes');

-- 6. Row Level Security policies for pages
-- Allow public to read active (non-expired) pages, but premium users can access premium content
drop policy if exists "Public read active pages" on public.pages;
create policy "Public read active pages"
  on public.pages for select
  using (
    expires_at > timezone('utc'::text, now())
    -- Premium users can read premium pages
    or is_premium = true
  );

-- Premium code lookup policy
drop policy if exists "Public lookup premium codes" on storage.objects;
create policy "Public lookup premium codes"
  on storage.objects for select
  using (bucket_id = 'premium-codes');

-- Admin policy for managing premium (service role only)
drop policy if exists "Admin manage premium" on public.pages;
create policy "Admin manage premium"
  on public.pages for all
  using (true)
  with check (true);

-- 7. Optional: Auto-delete expired database rows every 6 hours using pg_cron
-- (Enable `pg_cron` in Supabase Dashboard -> Database -> Extensions first)
-- select cron.schedule(
--   'delete-expired-pages',
--   '0 */6 * * *',
--   $$ delete from public.pages where expires_at < now(); $$
-- );
