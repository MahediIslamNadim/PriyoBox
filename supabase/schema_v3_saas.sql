-- ============================================================================
-- PriyoBox v3.0 Industrial SaaS Migration
-- Server-side PIN/Midnight Lock privacy, Single Box Pass credits, Promo Code
-- Redemption RPC, Abuse Moderation, Storage Hardening & Admin SaaS Controls.
-- Safe & idempotent — run in Supabase SQL Editor after schema_v2.sql.
-- ============================================================================

-- 1. Extend existing tables with SaaS columns
alter table public.pages add column if not exists is_suspended boolean not null default false;
alter table public.pages add column if not exists first_opened_at timestamp with time zone;
alter table public.pages add column if not exists updated_at timestamp with time zone default timezone('utc'::text, now()) not null;

alter table public.user_profiles add column if not exists box_credits integer not null default 0;
alter table public.user_profiles add column if not exists partner_name text;
alter table public.user_profiles add column if not exists partner_logo_url text;

alter table public.premium_codes add column if not exists used_by uuid references auth.users on delete set null;

-- 2. Helper: safely check if a slug belongs to an active (non-expired, non-suspended) page
create or replace function public.page_is_active(p_slug text)
returns boolean
language plpgsql
set search_path = public
security definer
as $$
begin
  return exists (
    select 1 from public.pages p
    where p.slug = p_slug
      and p.is_suspended = false
      and (
        (p.is_premium = false and p.expires_at > timezone('utc'::text, now()))
        or (p.is_premium = true and (p.premium_expires_at is null or p.premium_expires_at > timezone('utc'::text, now())))
      )
  );
end;
$$;

-- 3. Lock down direct anonymous SELECT on `public.pages` so secret PINs,
-- letters, photos, and scheduled locked boxes cannot be scraped from REST API.
-- Recipients unlock boxes securely via get_page_public_meta() & unlock_surprise_page().
drop policy if exists "Public read active pages" on public.pages;

drop policy if exists "Admins manage all pages" on public.pages;
create policy "Admins manage all pages"
  on public.pages for all
  using (public.is_admin());

-- Update box_reactions INSERT policy to use security-definer page_is_active()
drop policy if exists "Public insert box reactions" on public.box_reactions;
create policy "Public insert box reactions"
  on public.box_reactions for insert
  with check (
    public.page_is_active(page_slug)
    and char_length(coalesce(emoji, '')) <= 16
    and char_length(coalesce(message, '')) <= 1000
  );

-- 4. Abuse Reporting & Content Moderation table
create table if not exists public.page_reports (
  id uuid default gen_random_uuid() primary key,
  page_slug text not null references public.pages(slug) on delete cascade,
  reason text not null default 'inappropriate',
  details text not null default '',
  status text not null default 'open', -- open | resolved | dismissed
  reviewed_by uuid references auth.users on delete set null,
  reviewed_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists page_reports_status_idx on public.page_reports (status, created_at desc);

alter table public.page_reports enable row level security;

drop policy if exists "Public insert page reports" on public.page_reports;
create policy "Public insert page reports"
  on public.page_reports for insert
  with check (
    public.page_is_active(page_slug)
    and char_length(coalesce(reason, '')) <= 80
    and char_length(coalesce(details, '')) <= 1000
  );

drop policy if exists "Admins manage page reports" on public.page_reports;
create policy "Admins manage page reports"
  on public.page_reports for all
  using (public.is_admin());

-- 5. RPC: Safe aggregate public stats (does not expose row data)
create or replace function public.get_public_stats()
returns jsonb
language plpgsql
set search_path = public
security definer
as $$
declare
  v_total integer := 0;
begin
  select count(*) into v_total from public.pages;
  return jsonb_build_object('totalPages', coalesce(v_total, 0));
end;
$$;

-- 6. RPC: Fetch ONLY safe public metadata before PIN / Midnight Lock unlock
create or replace function public.get_page_public_meta(p_slug text)
returns jsonb
language plpgsql
set search_path = public
security definer
as $$
declare
  v_page public.pages%rowtype;
  v_pin text;
  v_unlock_raw text;
  v_is_owner boolean := false;
  v_is_admin boolean := false;
begin
  select * into v_page from public.pages where slug = p_slug;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  v_is_owner := (auth.uid() is not null and auth.uid() = v_page.user_id);
  v_is_admin := public.is_admin();

  if v_page.is_suspended and not v_is_admin then
    return jsonb_build_object('status', 'suspended');
  end if;

  if not v_is_owner and not v_is_admin then
    if (not v_page.is_premium and v_page.expires_at < timezone('utc'::text, now()))
       or (v_page.is_premium and v_page.premium_expires_at is not null and v_page.premium_expires_at < timezone('utc'::text, now())) then
      return jsonb_build_object('status', 'expired');
    end if;
  end if;

  v_pin := coalesce(nullif(trim(v_page.data->>'pin'), ''), '1234');
  v_unlock_raw := case when v_page.is_premium then coalesce(v_page.data->>'unlockAt', '') else '' end;

  return jsonb_build_object(
    'status', 'ok',
    'slug', v_page.slug,
    'template_id', v_page.template_id,
    'is_premium', v_page.is_premium,
    'expires_at', v_page.expires_at,
    'recipient', coalesce(v_page.data->>'recipient', 'Someone Special'),
    'theme', coalesce(v_page.data->>'theme', 'crimson'),
    'lang', coalesce(v_page.data->>'lang', 'en'),
    'hideWatermark', (v_page.is_premium and coalesce((v_page.data->>'hideWatermark')::boolean, false)),
    'unlockAt', v_unlock_raw,
    'pinLength', greatest(4, char_length(v_pin)),
    'isOwner', v_is_owner,
    'isAdmin', v_is_admin
  );
end;
$$;

-- 7. RPC: Verify Midnight Lock & Secret PIN server-side before returning full card data
create or replace function public.unlock_surprise_page(p_slug text, p_pin text default '')
returns jsonb
language plpgsql
set search_path = public
security definer
as $$
declare
  v_page public.pages%rowtype;
  v_expected_pin text;
  v_unlock_raw text;
  v_unlock_ts timestamp with time zone;
  v_bypass boolean := false;
begin
  select * into v_page from public.pages where slug = p_slug;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  v_bypass := (auth.uid() is not null and auth.uid() = v_page.user_id) or public.is_admin();

  if v_page.is_suspended and not public.is_admin() then
    return jsonb_build_object('status', 'suspended');
  end if;

  if not v_bypass then
    if (not v_page.is_premium and v_page.expires_at < timezone('utc'::text, now()))
       or (v_page.is_premium and v_page.premium_expires_at is not null and v_page.premium_expires_at < timezone('utc'::text, now())) then
      return jsonb_build_object('status', 'expired');
    end if;

    if v_page.is_premium then
      v_unlock_raw := coalesce(v_page.data->>'unlockAt', '');
      if v_unlock_raw <> '' then
        begin
          v_unlock_ts := v_unlock_raw::timestamptz;
          if v_unlock_ts > timezone('utc'::text, now()) then
            return jsonb_build_object('status', 'locked_time', 'unlockAt', v_unlock_raw);
          end if;
        exception when others then
          null;
        end;
      end if;
    end if;

    v_expected_pin := coalesce(nullif(trim(v_page.data->>'pin'), ''), '1234');
    if trim(coalesce(p_pin, '')) <> v_expected_pin then
      return jsonb_build_object('status', 'wrong_pin');
    end if;

    -- Record authentic recipient view & first_opened_at timestamp
    update public.pages
    set views = coalesce(views, 0) + 1,
        first_opened_at = coalesce(first_opened_at, timezone('utc'::text, now()))
    where id = v_page.id;
  end if;

  return jsonb_build_object(
    'status', 'unlocked',
    'page', jsonb_build_object(
      'id', v_page.id,
      'slug', v_page.slug,
      'template_id', v_page.template_id,
      'is_premium', v_page.is_premium,
      'expires_at', v_page.expires_at,
      'views', v_page.views,
      'data', v_page.data
    )
  );
end;
$$;

-- 8. RPC: Redeem Promo / Gift Code (works for any signed-in user securely)
create or replace function public.redeem_premium_code(p_code text)
returns jsonb
language plpgsql
set search_path = public
security definer
as $$
declare
  v_uid uuid := auth.uid();
  v_code_row public.premium_codes%rowtype;
  v_days integer := 365;
  v_new_expiry timestamp with time zone;
begin
  if v_uid is null then
    raise exception 'Please sign in first to redeem a promo code.';
  end if;

  select * into v_code_row
  from public.premium_codes
  where upper(code) = upper(trim(coalesce(p_code, '')))
  for update;

  if not found then
    return jsonb_build_object('valid', false, 'error', 'Invalid promo code.');
  end if;

  if v_code_row.is_used then
    return jsonb_build_object('valid', false, 'error', 'This promo code has already been used.');
  end if;

  if v_code_row.expires_at is not null and v_code_row.expires_at < now() then
    return jsonb_build_object('valid', false, 'error', 'This promo code has expired.');
  end if;

  v_days := greatest(1, coalesce((v_code_row.metadata->>'duration_days')::integer, 365));

  update public.premium_codes
  set is_used = true,
      used_by = v_uid,
      used_at = now()
  where id = v_code_row.id;

  insert into public.user_profiles (id, role, is_premium, premium_expires_at, updated_at)
  values (v_uid, 'user', true, now() + (v_days || ' days')::interval, now())
  on conflict (id) do update
    set is_premium = true,
        premium_expires_at = greatest(coalesce(public.user_profiles.premium_expires_at, now()), now()) + (v_days || ' days')::interval,
        updated_at = now()
  returning premium_expires_at into v_new_expiry;

  return jsonb_build_object(
    'valid', true,
    'days', v_days,
    'expiresAt', v_new_expiry
  );
end;
$$;

-- 9. Update approve_payment_request() to support Single Box Pass (৳39) + Pro Monthly + Pro Yearly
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
    if v_request.plan = 'single_box_pass' then
      -- Grant +1 Pro Box Credit
      insert into public.user_profiles (id, role, box_credits, updated_at)
      values (v_request.user_id, 'user', 1, now())
      on conflict (id) do update
        set box_credits = coalesce(public.user_profiles.box_credits, 0) + 1,
            updated_at = now();
    else
      case v_request.plan
        when 'pro_monthly' then v_days := 30;
        when 'pro_yearly' then v_days := 365;
        else v_days := 30;
      end case;

      insert into public.user_profiles (id, role, is_premium, premium_expires_at, updated_at)
      values (v_request.user_id, 'user', true, now() + (v_days || ' days')::interval, now())
      on conflict (id) do update
        set is_premium = true,
            premium_expires_at = greatest(coalesce(public.user_profiles.premium_expires_at, now()), now()) + (v_days || ' days')::interval,
            updated_at = now();

      update public.pages
      set is_premium = true,
          premium_expires_at = greatest(coalesce(premium_expires_at, now()), now()) + (v_days || ' days')::interval
      where user_id = v_request.user_id;
    end if;
  end if;
end;
$$;

-- 10. Admin RPC: Moderate / Suspend / Restore a page and resolve reports
create or replace function public.moderate_page(
  p_slug text,
  p_suspend boolean,
  p_report_id uuid default null
)
returns void
language plpgsql
set search_path = public
security definer
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can moderate pages';
  end if;

  update public.pages
  set is_suspended = coalesce(p_suspend, true),
      updated_at = now()
  where slug = p_slug;

  if p_report_id is not null then
    update public.page_reports
    set status = case when p_suspend then 'resolved' else 'dismissed' end,
        reviewed_by = auth.uid(),
        reviewed_at = now()
    where id = p_report_id;
  end if;
end;
$$;

-- 11. Admin RPC: Grant / Adjust Single Box Pass Credits
create or replace function public.grant_box_credits(
  target_user_id uuid,
  delta integer default 1
)
returns integer
language plpgsql
set search_path = public
security definer
as $$
declare
  v_credits integer;
begin
  if not public.is_admin() then
    raise exception 'Only admins can adjust box credits';
  end if;

  update public.user_profiles
  set box_credits = greatest(0, coalesce(box_credits, 0) + coalesce(delta, 0)),
      updated_at = now()
  where id = target_user_id
  returning box_credits into v_credits;

  return coalesce(v_credits, 0);
end;
$$;

-- 12. Upgrade enforce_page_tier_limits() to support Single Box Pass credits & Pro box editing
create or replace function public.enforce_page_tier_limits()
returns trigger
language plpgsql
set search_path = public
security definer
as $$
declare
  v_is_pro boolean := false;
  v_recent_count integer := 0;
  v_uploaded_photos integer := 0;
  v_consumed_credit boolean := false;
begin
  if current_user = 'postgres' or public.is_admin() then
    return NEW;
  end if;

  if TG_OP = 'INSERT' then
    if auth.uid() is not null then
      NEW.user_id := auth.uid();
    else
      NEW.user_id := null;
    end if;
  else
    NEW.user_id := OLD.user_id;
    NEW.updated_at := timezone('utc'::text, now());
  end if;

  v_is_pro := public.user_has_pro(NEW.user_id);

  -- Allow editing an existing Pro box even after subscription/credit was used
  if not v_is_pro and TG_OP = 'UPDATE' and OLD.is_premium = true
     and (OLD.premium_expires_at is null or OLD.premium_expires_at > now()) then
    v_is_pro := true;
    NEW.is_premium := true;
    NEW.premium_expires_at := OLD.premium_expires_at;
    NEW.expires_at := OLD.expires_at;
  end if;

  -- Consume 1 Single Box Pass credit on INSERT if requested & available
  if not v_is_pro and TG_OP = 'INSERT' and NEW.user_id is not null and NEW.is_premium = true then
    update public.user_profiles
    set box_credits = box_credits - 1,
        updated_at = now()
    where id = NEW.user_id
      and coalesce(box_credits, 0) > 0;

    if found then
      v_consumed_credit := true;
      v_is_pro := true;
      NEW.is_premium := true;
      NEW.premium_expires_at := now() + interval '365 days';
      if NEW.expires_at is null or NEW.expires_at > (now() + interval '366 days') then
        NEW.expires_at := now() + interval '365 days';
      end if;
    end if;
  end if;

  if not v_is_pro then
    NEW.is_premium := false;
    NEW.premium_expires_at := null;

    if NEW.expires_at is null or NEW.expires_at > (now() + interval '73 hours') then
      NEW.expires_at := now() + interval '72 hours';
    end if;

    if NEW.data is not null and jsonb_typeof(NEW.data) = 'object' then
      NEW.data := NEW.data
        - 'unlockAt'
        - 'bgmUrl'
        - 'hideWatermark'
        - 'envelopes'
        - 'voiceUrl'
        - 'videoUrl';

      if NEW.data ? 'photos' and jsonb_typeof(NEW.data->'photos') = 'array' then
        select count(*) into v_uploaded_photos
        from jsonb_array_elements(NEW.data->'photos') elem
        where coalesce(elem->>'url', '') <> '';

        if v_uploaded_photos > 3 then
          NEW.data := jsonb_set(
            NEW.data,
            '{photos}',
            coalesce((
              select jsonb_agg(
                case
                  when uploaded_rank <= 3 then elem
                  else elem || '{"url": ""}'::jsonb
                end
                order by idx
              )
              from (
                select
                  elem,
                  idx,
                  sum(case when coalesce(elem->>'url', '') <> '' then 1 else 0 end)
                    over (order by idx) as uploaded_rank
                from jsonb_array_elements(NEW.data->'photos') with ordinality as t(elem, idx)
              ) ranked
            ), '[]'::jsonb)
          );
        end if;
      end if;
    end if;

    if TG_OP = 'INSERT' and NEW.user_id is not null then
      select count(*) into v_recent_count
      from public.pages
      where user_id = NEW.user_id
        and created_at > (now() - interval '1 hour');

      if v_recent_count >= 3 then
        raise exception 'Free tier rate limit exceeded (max 3 pages per hour). Upgrade to Pro or buy a Single Box Pass.';
      end if;
    end if;
  else
    -- Pro / Single Box Pass: cap photos array at 10 items max
    if NEW.data is not null and jsonb_typeof(NEW.data) = 'object'
       and NEW.data ? 'photos' and jsonb_typeof(NEW.data->'photos') = 'array'
       and jsonb_array_length(NEW.data->'photos') > 10 then
      NEW.data := jsonb_set(
        NEW.data,
        '{photos}',
        coalesce((
          select jsonb_agg(elem order by idx)
          from (
            select elem, idx
            from jsonb_array_elements(NEW.data->'photos') with ordinality as t(elem, idx)
            where idx <= 10
          ) capped
        ), '[]'::jsonb)
      );
    end if;
  end if;

  return NEW;
end;
$$;

drop trigger if exists trg_enforce_page_tier_limits on public.pages;
create trigger trg_enforce_page_tier_limits
  before insert or update on public.pages
  for each row execute function public.enforce_page_tier_limits();

-- 13. Harden card-media storage bucket (70 MB limit + strict safe MIME types)
update storage.buckets
set
  file_size_limit = 73400320,
  allowed_mime_types = array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'audio/mpeg',
    'audio/mp3',
    'audio/webm',
    'audio/ogg',
    'audio/wav',
    'audio/mp4',
    'audio/aac',
    'video/mp4',
    'video/webm'
  ]
where id = 'card-media';
