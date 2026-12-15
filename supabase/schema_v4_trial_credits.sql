-- ============================================================================
-- PriyoBox v4.0 Migration: Free Trial Credit System & 4-Tier Pricing
-- - Free accounts receive 3 lifetime trial credits & 12-hour link validity
-- - Event Pass (৳79 one-time) grants +1 Pro box credit (365-day validity)
-- - Pro Monthly (৳199 / 30d) & Pro Yearly (৳499 / 365d) unlock unlimited Pro
-- Safe & idempotent — run in Supabase SQL Editor after schema_v3_saas.sql.
-- ============================================================================

-- 1. Add lifetime free trial credits column (default 3 per account)
alter table public.user_profiles
  add column if not exists free_trial_credits integer not null default 3;

-- Ensure new user signups explicitly start with 3 lifetime free trial credits
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (id, role, free_trial_credits, box_credits)
  values (NEW.id, 'user', 3, 0)
  on conflict (id) do nothing;
  return NEW;
end;
$$;

-- 2. Update default expires_at on public.pages to 12 hours for Free tier
alter table public.pages
  alter column expires_at set default (timezone('utc'::text, now()) + interval '12 hours');

-- 3. Update approve_payment_request() for Event Pass (৳79), Pro Monthly (৳199), Pro Yearly (৳499)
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
    if v_request.plan in ('event_pass', 'single_box_pass') then
      -- Grant +1 Pro Event Pass credit
      insert into public.user_profiles (id, role, box_credits, free_trial_credits, updated_at)
      values (v_request.user_id, 'user', 1, 3, now())
      on conflict (id) do update
        set box_credits = coalesce(public.user_profiles.box_credits, 0) + 1,
            updated_at = now();
    else
      case v_request.plan
        when 'pro_monthly' then v_days := 30;
        when 'pro_yearly' then v_days := 365;
        else v_days := 30;
      end case;

      insert into public.user_profiles (id, role, is_premium, premium_expires_at, free_trial_credits, updated_at)
      values (v_request.user_id, 'user', true, now() + (v_days || ' days')::interval, 3, now())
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

-- 4. Admin RPC: Reset or adjust a user's Free Trial credits
create or replace function public.reset_free_trial_credits(
  target_user_id uuid,
  new_credits integer default 3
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
    raise exception 'Only admins can update trial credits';
  end if;

  update public.user_profiles
  set free_trial_credits = greatest(0, coalesce(new_credits, 3)),
      updated_at = now()
  where id = target_user_id
  returning free_trial_credits into v_credits;

  return coalesce(v_credits, 0);
end;
$$;

-- 5. Enforce 3 Lifetime Free Trial Credits + 12-Hour Validity + Event Pass Credits server-side
create or replace function public.enforce_page_tier_limits()
returns trigger
language plpgsql
set search_path = public
security definer
as $$
declare
  v_is_pro boolean := false;
  v_uploaded_photos integer := 0;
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

  -- Allow editing an existing Pro / Event Pass card without consuming another credit
  if not v_is_pro and TG_OP = 'UPDATE' and OLD.is_premium = true
     and (OLD.premium_expires_at is null or OLD.premium_expires_at > now()) then
    v_is_pro := true;
    NEW.is_premium := true;
    NEW.premium_expires_at := OLD.premium_expires_at;
    NEW.expires_at := OLD.expires_at;
  end if;

  -- Consume 1 Event Pass credit (box_credits) on INSERT if requested & available
  if not v_is_pro and TG_OP = 'INSERT' and NEW.user_id is not null and NEW.is_premium = true then
    update public.user_profiles
    set box_credits = box_credits - 1,
        updated_at = now()
    where id = NEW.user_id
      and coalesce(box_credits, 0) > 0;

    if found then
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

    if TG_OP = 'UPDATE' then
      -- Never allow extending a Free card's 12-hour window on edit
      NEW.expires_at := least(coalesce(NEW.expires_at, OLD.expires_at), OLD.expires_at);
    else
      -- Cap Free Trial link validity to 12 hours (+15m clock skew buffer)
      if NEW.expires_at is null or NEW.expires_at > (now() + interval '12 hours 15 minutes') then
        NEW.expires_at := now() + interval '12 hours';
      end if;

      -- Enforce 3 lifetime Free Trial credits for authenticated Free users
      if NEW.user_id is not null then
        -- Ensure profile row exists before checking credits
        insert into public.user_profiles (id, role, free_trial_credits, box_credits)
        values (NEW.user_id, 'user', 3, 0)
        on conflict (id) do nothing;

        update public.user_profiles
        set free_trial_credits = free_trial_credits - 1,
            updated_at = now()
        where id = NEW.user_id
          and coalesce(free_trial_credits, 0) > 0;

        if not found then
          raise exception 'Free trial credits exhausted (3/3 lifetime credits used). Purchase an Event Pass (৳79) or upgrade to Pro.';
        end if;
      end if;
    end if;

    -- Strip Pro-only JSONB fields so Free users cannot spoof them
    if NEW.data is not null and jsonb_typeof(NEW.data) = 'object' then
      NEW.data := NEW.data
        - 'unlockAt'
        - 'bgmUrl'
        - 'hideWatermark'
        - 'envelopes'
        - 'voiceUrl'
        - 'videoUrl'
        - 'partnerBrand';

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
  else
    -- Pro / Event Pass: cap photos array at 10 items max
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
