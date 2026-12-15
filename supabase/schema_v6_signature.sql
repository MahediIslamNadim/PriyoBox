-- ============================================================================
-- PriyoBox v6.0 Migration: Server-Side Signature Edition Enforcement
-- - Blocks Free tier inserts from spoofing Signature Edition template_ids
-- - Preserves v4 Free Trial (3 lifetime credits, 12-hour link), Event Pass (৳79),
--   Pro Monthly (৳199), Pro Yearly (৳499), and photo/JSONB tier guards.
-- Safe & idempotent — run in Supabase SQL Editor after schema_v4_trial_credits.sql.
-- ============================================================================

create or replace function public.enforce_page_tier_limits()
returns trigger
language plpgsql
set search_path = public
security definer
as $$
declare
  v_is_pro boolean := false;
  v_uploaded_photos integer := 0;
  v_signature_templates text[] := array[
    'royal-nikah-walima',
    'gaye-holud-mehendi',
    'wedding-invite',
    'eid-salami-box',
    'cassette-mixtape-love',
    'experience-voucher-box',
    'probashi-airmail-keepsake',
    'corporate-boutique-gift',
    'aqiqah-naming-ceremony',
    'new-baby-welcome',
    'proposal-card',
    'graduation-celebration',
    'rosy-us',
    'secret-wish'
  ];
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
    -- Block Free tier from spoofing Signature Edition templates directly via API
    if TG_OP = 'INSERT' and NEW.template_id = any(v_signature_templates) then
      raise exception 'Signature Edition template (%) requires an Event Pass (৳79) or Pro plan.', NEW.template_id;
    end if;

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

-- 2. Return safe visual stationery metadata (frameStyle, atmosphere, crestStyle, waxSeal)
--    in get_page_public_meta() so server-locked PIN screens match the template design.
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
    'frameStyle', coalesce(v_page.data->>'frameStyle', 'editorial_linen'),
    'atmosphere', coalesce(v_page.data->>'atmosphere', 'gold_dust'),
    'crestStyle', coalesce(v_page.data->>'crestStyle', 'wax_stamp'),
    'waxSeal', coalesce(v_page.data->>'waxSeal', ''),
    'hideWatermark', (v_page.is_premium and coalesce((v_page.data->>'hideWatermark')::boolean, false)),
    'unlockAt', v_unlock_raw,
    'pinLength', greatest(4, char_length(v_pin)),
    'isOwner', v_is_owner,
    'isAdmin', v_is_admin
  );
end;
$$;

-- 3. Server-side validation on manual bKash & Nagad payment_requests
--    Prevents client-side tampering with payment method or amount_bdt.
create or replace function public.validate_payment_request()
returns trigger
language plpgsql
set search_path = public
security definer
as $$
begin
  if current_user = 'postgres' or public.is_admin() then
    return NEW;
  end if;

  NEW.method := lower(trim(coalesce(NEW.method, '')));
  if NEW.method not in ('bkash', 'nagad') then
    raise exception 'Unsupported payment method. Only manual bKash and Nagad are accepted.';
  end if;

  NEW.plan := lower(trim(coalesce(NEW.plan, '')));
  case NEW.plan
    when 'event_pass' then NEW.amount_bdt := 79;
    when 'single_box_pass' then NEW.amount_bdt := 79;
    when 'pro_monthly' then NEW.amount_bdt := 199;
    when 'pro_yearly' then NEW.amount_bdt := 499;
    else
      raise exception 'Invalid plan selected: %', NEW.plan;
  end case;

  NEW.status := 'pending';
  NEW.trx_id := upper(trim(coalesce(NEW.trx_id, '')));
  if char_length(NEW.trx_id) < 4 then
    raise exception 'Please enter a valid bKash or Nagad Transaction ID (TrxID).';
  end if;

  return NEW;
end;
$$;

drop trigger if exists trg_validate_payment_request on public.payment_requests;
create trigger trg_validate_payment_request
  before insert on public.payment_requests
  for each row execute function public.validate_payment_request();
