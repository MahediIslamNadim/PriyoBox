-- ============================================================================
-- PriyoBox - Production Schema (Clean & Idempotent)
-- ============================================================================

-- 1. Create `pages` table & ensure all columns exist on older schemas
create table if not exists public.pages (
  id uuid default gen_random_uuid() primary key,
  slug text unique not null,
  template_id text not null default 'birthday-surprise',
  data jsonb not null,
  media_paths text[] not null default '{}',
  views integer not null default 0,
  expires_at timestamp with time zone default (timezone('utc'::text, now()) + interval '7 days') not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  is_premium boolean not null default false,
  premium_expires_at timestamp with time zone,
  premium_code text,
  user_id uuid references auth.users on delete set null
);

alter table public.pages add column if not exists media_paths text[] not null default '{}';
alter table public.pages add column if not exists expires_at timestamp with time zone default (timezone('utc'::text, now()) + interval '7 days') not null;
alter table public.pages add column if not exists is_premium boolean not null default false;
alter table public.pages add column if not exists premium_expires_at timestamp with time zone;
alter table public.pages add column if not exists premium_code text;
alter table public.pages add column if not exists user_id uuid references auth.users on delete set null;

create index if not exists pages_slug_idx on public.pages (slug);
create index if not exists pages_expires_idx on public.pages (expires_at);
create index if not exists pages_user_id_idx on public.pages (user_id);

-- 2. Create `user_profiles` table & ensure columns exist
create table if not exists public.user_profiles (
  id uuid references auth.users on delete cascade primary key,
  role text not null default 'user',
  is_premium boolean not null default false,
  premium_expires_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.user_profiles add column if not exists role text not null default 'user';
alter table public.user_profiles add column if not exists is_premium boolean not null default false;
alter table public.user_profiles add column if not exists premium_expires_at timestamp with time zone;
alter table public.user_profiles add column if not exists updated_at timestamp with time zone default timezone('utc'::text, now()) not null;

-- 3. Create `premium_codes` table
create table if not exists public.premium_codes (
  id uuid default gen_random_uuid() primary key,
  code text unique not null,
  is_used boolean not null default false,
  used_at timestamp with time zone,
  expires_at timestamp with time zone not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  metadata jsonb not null default '{"price_tk": 200, "duration_days": 365}'
);

-- 4. Create `payment_requests` table for manual bKash / Nagad / Bangla QR
create table if not exists public.payment_requests (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  user_email text not null,
  plan text not null,
  amount_bdt integer not null,
  method text not null,
  sender_number text,
  trx_id text not null,
  status text not null default 'pending',
  admin_note text,
  reviewed_by uuid references auth.users,
  reviewed_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create unique index if not exists payment_requests_trx_id_idx on public.payment_requests (trx_id);

-- 5. Enable Row Level Security (RLS)
alter table public.pages enable row level security;
alter table public.user_profiles enable row level security;
alter table public.premium_codes enable row level security;
alter table public.payment_requests enable row level security;

-- 6. Helper functions (defined BEFORE RLS policies)
create or replace function public.is_admin()
returns boolean
language plpgsql
set search_path = public
security definer
as $$
begin
  return exists (
    select 1 from public.user_profiles
    where id = auth.uid()
    and role = 'admin'
  );
end;
$$;

create or replace function public.check_is_admin()
returns boolean
language plpgsql
set search_path = public
security definer
as $$
begin
  if current_user = 'postgres' then
    return true;
  end if;
  return public.is_admin();
end;
$$;

-- 7. Auto-create user_profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (id, role)
  values (NEW.id, 'user')
  on conflict (id) do nothing;
  return NEW;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 8. RLS policies for `user_profiles`
drop policy if exists "Users read own profile" on public.user_profiles;
create policy "Users read own profile"
  on public.user_profiles for select
  using (id = auth.uid());

drop policy if exists "Admins manage all profiles" on public.user_profiles;
create policy "Admins manage all profiles"
  on public.user_profiles for all
  using (public.is_admin());

-- 9. RLS policies for `premium_codes`
drop policy if exists "Service role manage premium codes" on public.premium_codes;
create policy "Service role manage premium codes"
  on public.premium_codes for all
  using (public.is_admin());

-- 10. RLS policies for `payment_requests`
drop policy if exists "Users insert own payment requests" on public.payment_requests;
create policy "Users insert own payment requests"
  on public.payment_requests for insert
  with check (auth.role() = 'authenticated' and user_id = auth.uid());

drop policy if exists "Users read own payment requests" on public.payment_requests;
create policy "Users read own payment requests"
  on public.payment_requests for select
  using (auth.role() = 'authenticated' and user_id = auth.uid());

drop policy if exists "Admins read all payment requests" on public.payment_requests;
create policy "Admins read all payment requests"
  on public.payment_requests for select
  using (public.is_admin());

drop policy if exists "Admins update payment requests" on public.payment_requests;
create policy "Admins update payment requests"
  on public.payment_requests for update
  using (public.is_admin());

-- 11. RLS policies for `pages`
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

drop policy if exists "Auth users read their own pages" on public.pages;
create policy "Auth users read their own pages"
  on public.pages for select
  using (auth.role() = 'authenticated' and user_id = auth.uid());

drop policy if exists "Users can update their own pages" on public.pages;
create policy "Users can update their own pages"
  on public.pages for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete their own pages" on public.pages;
create policy "Users can delete their own pages"
  on public.pages for delete
  using (auth.uid() = user_id);

-- 12. RPC: Approve / Reject manual payment request
create or replace function public.approve_payment_request(
  request_id uuid,
  approve boolean,
  note text default null
)
returns void
language plpgsql
set search_path = public
security definer
as $$
declare
  v_request public.payment_requests%rowtype;
  v_days integer;
begin
  if not public.is_admin() then
    raise exception 'Only admins can approve payment requests';
  end if;

  select * into v_request
  from public.payment_requests
  where id = request_id;

  if not found then
    raise exception 'Payment request not found: %', request_id;
  end if;

  if v_request.status != 'pending' then
    raise exception 'Payment request is not pending (current status: %)', v_request.status;
  end if;

  update public.payment_requests
  set status = case when approve then 'approved' else 'rejected' end,
      admin_note = note,
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = request_id;

  if approve then
    case v_request.plan
      when 'pro_monthly' then v_days := 30;
      when 'pro_yearly' then v_days := 365;
      else v_days := 30;
    end case;

    insert into public.user_profiles (id, role, is_premium, premium_expires_at, updated_at)
    values (v_request.user_id, 'user', true, now() + (v_days || ' days')::interval, now())
    on conflict (id) do update
      set is_premium = true,
          premium_expires_at = now() + (v_days || ' days')::interval,
          updated_at = now();

    update public.pages
    set is_premium = true,
        premium_expires_at = now() + (v_days || ' days')::interval
    where user_id = v_request.user_id;
  end if;
end;
$$;

-- 13. RPC: Get user premium status
create or replace function public.get_user_premium_status(
  user_id_param uuid default null
)
returns jsonb
language plpgsql
set search_path = public
security definer
as $$
declare
  v_target_id uuid;
  v_is_premium boolean;
  v_expires_at timestamp with time zone;
  v_role text;
begin
  v_target_id := coalesce(user_id_param, auth.uid());

  select role, is_premium, premium_expires_at
  into v_role, v_is_premium, v_expires_at
  from public.user_profiles
  where id = v_target_id;

  return jsonb_build_object(
    'isPremium', coalesce(v_is_premium, false),
    'role', coalesce(v_role, 'user'),
    'premiumExpiresAt', v_expires_at,
    'userId', v_target_id::text
  );
end;
$$;

-- 14. RPC: Safely increment page views
create or replace function public.increment_page_views(page_slug text)
returns void
language plpgsql
set search_path = public
security definer
as $$
begin
  update public.pages
  set views = coalesce(views, 0) + 1
  where slug = page_slug;
end;
$$;

-- 15. Storage bucket policies
drop policy if exists "Public read card-media" on storage.objects;
create policy "Public read card-media"
  on storage.objects for select
  using (bucket_id = 'card-media');

drop policy if exists "Public upload card-media" on storage.objects;
create policy "Public upload card-media"
  on storage.objects for insert
  with check (bucket_id = 'card-media');

drop policy if exists "Public lookup premium codes" on storage.objects;
create policy "Public lookup premium codes"
  on storage.objects for select
  using (bucket_id = 'premium-codes');

drop policy if exists "Service role manage premium codes bucket" on storage.objects;
create policy "Service role manage premium codes bucket"
  on storage.objects for all
  using (bucket_id = 'premium-codes' and public.is_admin());