-- ============================================================================
-- PriyoBox v2.0 Migration: Thank-You Reactions & Strict Pro/Free Tier Guards
-- Safe & idempotent — run in Supabase SQL Editor after schema.sql & schema_phase1_security.sql
-- ============================================================================

-- 1. Ensure helper exists: check if a user_id currently has active Pro or Admin access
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

-- 2. Create `public.box_reactions` table for Recipient Thank-You Inbox
create table if not exists public.box_reactions (
  id uuid default gen_random_uuid() primary key,
  page_slug text not null references public.pages(slug) on delete cascade,
  emoji text not null default '🥰',
  message text not null default '',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists box_reactions_page_slug_idx
  on public.box_reactions (page_slug, created_at desc);

alter table public.box_reactions enable row level security;

-- Recipients can submit a Thank-You reaction without signing up (for active/pro pages)
drop policy if exists "Public insert box reactions" on public.box_reactions;
create policy "Public insert box reactions"
  on public.box_reactions for insert
  with check (
    exists (
      select 1 from public.pages p
      where p.slug = page_slug
        and (p.is_premium = true or p.expires_at > timezone('utc'::text, now()))
    )
    and char_length(coalesce(emoji, '')) <= 16
    and char_length(coalesce(message, '')) <= 1000
  );

-- Card owners (user_id = auth.uid()) and admins can read reactions for their own boxes
drop policy if exists "Owners read own box reactions" on public.box_reactions;
create policy "Owners read own box reactions"
  on public.box_reactions for select
  using (
    exists (
      select 1 from public.pages p
      where p.slug = box_reactions.page_slug
        and p.user_id = auth.uid()
    )
    or public.is_admin()
  );

-- Card owners can optionally delete reactions on their own boxes
drop policy if exists "Owners delete own box reactions" on public.box_reactions;
create policy "Owners delete own box reactions"
  on public.box_reactions for delete
  using (
    exists (
      select 1 from public.pages p
      where p.slug = box_reactions.page_slug
        and p.user_id = auth.uid()
    )
    or public.is_admin()
  );

-- 3. Updated Trigger: enforce Free vs Pro limits server-side on `public.pages`
-- Prevents Free users from spoofing unlockAt, bgmUrl, hideWatermark, envelopes,
-- voiceUrl, videoUrl, is_premium, extended expiry, or >3 uploaded photos.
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
begin
  -- Allow direct postgres/dashboard administrative operations & admin RPCs
  if current_user = 'postgres' or public.is_admin() then
    return NEW;
  end if;

  if TG_OP = 'INSERT' then
    -- Always bind user_id to auth.uid() when authenticated
    if auth.uid() is not null then
      NEW.user_id := auth.uid();
    else
      NEW.user_id := null;
    end if;
  else
    -- On UPDATE, prevent changing ownership
    NEW.user_id := OLD.user_id;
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

    -- Strip Pro-only JSONB fields so Free users cannot spoof them from browser
    if NEW.data is not null and jsonb_typeof(NEW.data) = 'object' then
      NEW.data := NEW.data
        - 'unlockAt'
        - 'bgmUrl'
        - 'hideWatermark'
        - 'envelopes'
        - 'voiceUrl'
        - 'videoUrl';

      -- Enforce max 3 uploaded photos for Free users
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

    -- Enforce 3 pages/hour per authenticated free user on INSERT
    if TG_OP = 'INSERT' and NEW.user_id is not null then
      select count(*) into v_recent_count
      from public.pages
      where user_id = NEW.user_id
        and created_at > (now() - interval '1 hour');

      if v_recent_count >= 3 then
        raise exception 'Free tier rate limit exceeded (max 3 pages per hour). Upgrade to Pro for unlimited pages.';
      end if;
    end if;
  else
    -- Pro users: cap photos array at 10 items max for safety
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
