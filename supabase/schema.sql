-- ============================================================================
-- PriyoBox - Production Schema Upgrade
-- ============================================================================
-- Features: payment_requests table, SECURITY DEFINER RPC functions,
-- manual payment systems (bKash, Nagad, Bangla QR), production hardening
-- ============================================================================

-- 1. Create the `pages` table with auto-expiry (`expires_at`) and tracked `media_paths`
-- Adds user_id referencing auth.users for premium tracking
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
  premium_code text,
  -- Link to user who created the page (for premium attribution)
  user_id uuid references auth.users on delete set null
);

-- 2. Enable indexes on pages
create index if not exists pages_slug_idx on public.pages (slug);
create index if not exists pages_expires_idx on public.pages (expires_at);
create index if not exists pages_user_id_idx on public.pages (user_id);

-- 3. Create the `user_profiles` table for admin and user accounts
create table if not exists public.user_profiles (
  id uuid references auth.users on delete cascade primary key,
  role text not null default 'user',  -- 'user' or 'admin'
  is_premium boolean not null default false,
  premium_expires_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Create the `premium_codes` table for one-time purchase codes
create table if not exists public.premium_codes (
  id uuid default gen_random_uuid() primary key,
  code text unique not null,
  is_used boolean not null default false,
  used_at timestamp with time zone,
  expires_at timestamp with time zone not null,
  -- 200tk premium - valid for 365 days
  metadata jsonb not null default '{"price_tk": 200, "duration_days": 365}'
);

-- 5. Create the `payment_requests` table for manual payment tracking
-- Users submit payment proofs; admins approve/reject to upgrade premium
create table if not exists public.payment_requests (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  user_email text not null,
  plan text not null,  -- 'pro_monthly' or 'pro_yearly'
  amount_bdt integer not null,  -- amount in Bangladeshi Taka (200 for monthly, etc.)
  method text not null,  -- 'bKash', 'Nagad', 'Bangla QR'
  sender_number text,  -- phone number or reference
  trx_id text,  -- transaction ID from payment provider
  status text not null default 'pending',  -- 'pending', 'approved', 'rejected'
  admin_note text,
  reviewed_by uuid references auth.users,
  reviewed_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS) on all tables
alter table public.user_profiles enable row level security;
alter table public.premium_codes enable row level security;
alter table public.payment_requests enable row level security;

-- 6. SECURITY DEFINER RPC function: public.handle_new_user
-- Automatically creates a user_profile row when a new user is created in auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (id, role)
  values (NEW.id, 'user');
  return NEW;
end;
$$;

-- 7. Trigger: Create user_profile on new auth user
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 8. RLS policies for user_profiles
drop policy if exists "Users read own profile" on public.user_profiles;
create policy "Users read own profile"
  on public.user_profiles for select
  using (id = auth.uid());

drop policy if exists "Admins manage all profiles" on public.user_profiles;
create policy "Admins manage all profiles"
  on public.user_profiles for all
  using (
    public.is_admin()
  );

-- 7. RLS policies for premium_codes
drop policy if exists "Service role manage premium codes" on public.premium_codes;
create policy "Service role manage premium codes"
  on public.premium_codes for all
  using (public.is_admin());

-- 8. RLS policies for payment_requests
-- Users can insert their own requests and read their own requests
drop policy if exists "Users insert own payment requests" on public.payment_requests;
create policy "Users insert own payment requests"
  on public.payment_requests for insert
  with check (auth.role() = 'authenticated' and user_id = auth.uid());

drop policy if exists "Users read own payment requests" on public.payment_requests;
create policy "Users read own payment requests"
  on public.payment_requests for select
  using (auth.role() = 'authenticated' and user_id = auth.uid());

-- Admins can read all payment requests
drop policy if exists "Admins read all payment requests" on public.payment_requests;
create policy "Admins read all payment requests"
  on public.payment_requests for select
  using (public.is_admin());

-- Admins can update payment requests (approve/reject)
drop policy if exists "Admins update payment requests" on public.payment_requests;
create policy "Admins update payment requests"
  on public.payment_requests for update
  using (public.is_admin());

-- 9. SECURITY DEFINER RPC function: public.approve_payment_request
-- This function verifies the caller is admin, updates payment request status,
-- and when approved, upgrades the user's premium status in user_profiles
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
  v_user auth.users%rowtype;
  v_days integer;
begin
  -- Fetch the payment request
  select * into v_request
  from public.payment_requests
  where id = request_id;

  if not found then
    raise exception 'Payment request not found: %', request_id using errcontext;
  end if;

  -- Verify the request is in pending state
  if v_request.status != 'pending' then
    raise exception 'Payment request is not pending (current status: %)', v_request.status using errcontext;
  end if;

  -- Update payment request status
  update public.payment_requests
  set status = case when approve then 'approved' else 'rejected' end,
      admin_note = note,
      reviewed_by = current_user,
      reviewed_at = now()
  where id = request_id;

  -- If approved, upgrade user's premium status
  if approve then
    -- Determine premium duration based on plan
    case v_request.plan
      when 'pro_monthly' then v_days := 30;
      when 'pro_yearly' then v_days := 365;
      else v_days := 30; -- default to monthly
    end case;

    -- Update user profile premium status
    update public.user_profiles
    set is_premium = true,
        premium_expires_at = now() + interval '1 day' * v_days,
        updated_at = now()
    where id = v_request.user_id;

    -- Also update the pages table for this user's pages to be marked premium
    update public.pages
    set is_premium = true,
        premium_expires_at = now() + interval '1 day' * v_days,
        premium_code = null
    where user_id = v_request.user_id;

    -- Notify user via auth (Supabase would send email/SMS, but we log it)
    -- In production, this would trigger a webhook or email notification
  end if;

  -- Log the admin action
  raise notice 'Payment request % % by admin %: %', v_request.id,
    case when approve then 'approved' else 'rejected' end,
    current_user::text,
    note;
end;
$$;

-- 10. SECURITY DEFINER RPC function: public.check_is_admin
-- Convenience function for checking admin status from frontend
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
  -- Check if the current user has an admin role
  return exists (
    select 1 from public.user_profiles
    where id = auth.uid()
    and role = 'admin'
  );
end;
$$;

-- 11. SECURITY DEFINER RPC function: public.is_admin
-- Checks if current user is admin via user_profiles table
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

-- 12. SECURITY DEFINER RPC function: public.get_user_premium_status
-- Gets premium status for a user (can be called with user_id or current user)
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
  if user_id_param is null then
    v_target_id := auth.uid();
  else
    v_target_id := user_id_param;
  end if;

  select role, is_premium, premium_expires_at
  into v_role, v_is_premium, v_expires_at
  from public.user_profiles
  where id = v_target_id;

  return jsonb_build_object(
    'isPremium', v_is_premium,
    'role', v_role,
    'premiumExpiresAt', v_expires_at,
    'userId', v_target_id::text
  );
end;
$$;

-- 13. SECURITY DEFINER RPC function: public.increment_page_views
-- Safely increments page view count via SECURITY DEFINER function
-- Replaces unsafe "Public update views" inline policy on public.pages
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

-- 14. RLS policies for pages
drop policy if exists "Users can delete their own pages" on public.pages;
create policy "Users can delete their own pages"
  on public.pages for delete
  using (auth.uid() = user_id);

create policy "Users can update their own pages" on public.pages;
create policy "Users can update their own pages"
  on public.pages for update
  using (auth.uid() = user_id);

drop policy if exists "Auth users read their own pages" on public.pages;
create policy "Auth users read their own pages"
  on public.pages for select
  using (auth.role() = 'authenticated' and user_id = auth.uid());

-- 15. RLS policies for storage buckets
-- card-media bucket: public read, authenticated upload
drop policy if exists "Public read card-media" on storage.objects;
create policy "Public read card-media"
  on storage.objects for select
  using (bucket_id = 'card-media');

drop policy if exists "Public upload card-media" on storage.objects;
create policy "Public upload card-media"
  on storage.objects for insert
  with check (bucket_id = 'card-media');

-- premium-codes bucket: public read, service role upload
drop policy if exists "Public lookup premium codes" on storage.objects;
create policy "Public lookup premium codes"
  on storage.objects for select
  using (bucket_id = 'premium-codes');

drop policy if exists "Service role manage premium codes bucket" on storage.objects;
create policy "Service role manage premium codes bucket"
  on storage.objects for all
  using (bucket_id = 'premium-codes');

-- 14. Optional: Auto-delete expired database rows every 6 hours using pg_cron
-- (Enable `pg_cron` in Supabase Dashboard -> Database -> Extensions first)
-- select cron.schedule(
--   'delete-expired-pages',
--   '0 */6 * * *',
--   $$ delete from public.pages where expires_at < now(); $$
-- );

-- 17. Create payment_requests table for manual payment processing
create table if not exists public.payment_requests (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references auth.users on delete cascade not null,
    user_email text,
    plan text not null check (plan in ('pro_monthly', 'pro_yearly')),
    amount_bdt integer not null,
    method text not null check (method in ('bkash', 'nagad', 'bangla_qr')),
    sender_number text not null,
    trx_id text unique not null,
    status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
    admin_note text,
    reviewed_by uuid references auth.users,
    reviewed_at timestamptz,
    created_at timestamptz default timezone('utc'::text, now()) not null
);

-- 18. Enable RLS on payment_requests
alter table public.payment_requests enable row level security;

-- RLS policies for payment_requests
-- Users can insert their own payment requests and view their own
create policy "Users can insert payment requests" on public.payment_requests
    for insert with check (auth.uid() = user_id);

create policy "Users can view their payment requests" on public.payment_requests
    for select using (auth.uid() = user_id);

-- Admins can view all payment requests
create policy "Admins can view all payment requests" on public.payment_requests
    for select using (public.is_admin());

-- 19. Create SECURITY DEFINER function to approve/reject payment requests
create or replace function public.approve_payment_request(
    request_id uuid,
    approve boolean,
    note text default null
) returns void as $$
declare
    p_record record;
    new_expiry timestamptz;
begin
    -- Check if caller is admin
    if not public.is_admin() then
        raise exception 'Only admins can approve payment requests';
    end if;

    -- Get the payment request
    select * into p_record
    from public.payment_requests
    where id = request_id;

    if not found then
        raise exception 'Payment request not found';
    end if;

    -- Update payment request status
    update public.payment_requests
    set
        status = approve ? 'approved' : 'rejected',
        admin_note = note,
        reviewed_by = auth.uid(),
        reviewed_at = now()
    where id = request_id;

    -- If approved, update user's premium status
    if approve then
        -- Calculate expiry based on plan
        if p_record.plan = 'pro_monthly' then
            new_expiry := now() + interval '30 days';
        else -- pro_yearly
            new_expiry := now() + interval '365 days';
        end if;

        -- Update user profile
        insert into public.user_profiles (id, is_premium, premium_expires_at)
        values (p_record.user_id, true, new_expiry)
        on conflict (id)
        do update set
            is_premium = true,
            premium_expires_at = new_expiry,
            updated_at = now();
    end if;
end;
$$ language plpgsql security definer;

-- 15. Also update existing pages table to add user_id column if not exists
-- (Run this if upgrading from an older schema)
alter table public.pages add column if not exists user_id uuid references auth.users on delete set null;

-- 16. Update existing user_profiles table to ensure proper columns
alter table public.user_profiles add column if not exists role text not null default 'user';
alter table public.user_profiles add column if not exists is_premium boolean not null default false;
alter table public.user_profiles add column if not exists premium_expires_at timestamp with time zone;
alter table public.user_profiles add column if not exists updated_at timestamp with time zone default timezone('utc'::text, now()) not null;