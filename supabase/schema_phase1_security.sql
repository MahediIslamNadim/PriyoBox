-- ============================================================================
-- PriyoBox Phase 1: Server-Side Pro/Free Guards & Auto-Cleanup Migration
-- Safe to run on top of existing schema.sql in Supabase SQL Editor
-- ============================================================================

-- 1. Helper: check if a specific user_id currently has active Pro or Admin access
create or replace function public.user_has_pro(p_user_id uuid)
returns boolean
language plpgsql
set search_path = public
security definer
as $$
declare
  v_ok boolean;
begin
  if p_user_id is null then
    return false;
  end if;

  select exists (
    select 1 from public.user_profiles
    where id = p_user_id
      and (
        role = 'admin'
        or (
          is_premium = true
          and (premium_expires_at is null or premium_expires_at > now())
        )
      )
  ) into v_ok;

  return coalesce(v_ok, false);
end;
$$;

-- 2. Trigger: enforce Free vs Pro limits server-side on `public.pages` insert
create or replace function public.enforce_page_tier_limits()
returns trigger
language plpgsql
set search_path = public
security definer
as $$
declare
  v_is_pro boolean := false;
  v_recent_count integer := 0;
begin
  -- Allow direct postgres/dashboard administrative inserts
  if current_user = 'postgres' then
    return NEW;
  end if;

  -- Always bind user_id to auth.uid() when authenticated
  if auth.uid() is not null then
    NEW.user_id := auth.uid();
  else
    NEW.user_id := null;
  end if;

  v_is_pro := public.user_has_pro(NEW.user_id);

  if not v_is_pro then
    -- Prevent client spoofing of is_premium
    NEW.is_premium := false;
    NEW.premium_expires_at := null;

    -- Cap Free expiry to 72 hours (+1h buffer for clock skew)
    if NEW.expires_at is null or NEW.expires_at > (now() + interval '73 hours') then
      NEW.expires_at := now() + interval '72 hours';
    end if;

    -- Enforce 3 pages/hour per authenticated free user
    if NEW.user_id is not null then
      select count(*) into v_recent_count
      from public.pages
      where user_id = NEW.user_id
        and created_at > (now() - interval '1 hour');

      if v_recent_count >= 3 then
        raise exception 'Free tier rate limit exceeded (max 3 pages per hour). Upgrade to Pro for unlimited pages.';
      end if;
    end if;
  end if;

  return NEW;
end;
$$;

drop trigger if exists trg_enforce_page_tier_limits on public.pages;
create trigger trg_enforce_page_tier_limits
  before insert on public.pages
  for each row execute function public.enforce_page_tier_limits();

-- 3. Auto-Cleanup function: removes expired pages & orphaned storage media
create or replace function public.cleanup_expired_pages()
returns integer
language plpgsql
set search_path = public, storage
security definer
as $$
declare
  v_deleted_count integer := 0;
  v_media_paths text[] := '{}';
begin
  -- Collect media_paths from expired pages
  select coalesce(array_agg(p_path), '{}')
  into v_media_paths
  from (
    select unnest(media_paths) as p_path
    from public.pages
    where (is_premium = false and expires_at < now())
       or (is_premium = true and premium_expires_at is not null and premium_expires_at < now())
  ) sub
  where p_path is not null and p_path <> '';

  -- Delete expired page rows
  delete from public.pages
  where (is_premium = false and expires_at < now())
     or (is_premium = true and premium_expires_at is not null and premium_expires_at < now());

  get diagnostics v_deleted_count = row_count;

  -- Delete associated storage objects from card-media bucket
  if array_length(v_media_paths, 1) > 0 then
    delete from storage.objects
    where bucket_id = 'card-media'
      and name = any(v_media_paths);
  end if;

  return v_deleted_count;
end;
$$;

-- 4. Optional: schedule hourly cleanup automatically if pg_cron is installed
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('priyobox-cleanup-expired-pages');
    perform cron.schedule(
      'priyobox-cleanup-expired-pages',
      '0 * * * *',
      'select public.cleanup_expired_pages();'
    );
  end if;
exception when others then
  -- pg_cron not enabled; cleanup_expired_pages() can still be called via SQL or Edge Function
  null;
end $$;
