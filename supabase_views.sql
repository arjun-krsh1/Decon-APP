-- ════════════════════════════════════════════════════════════════════════
-- Deconstruct — Phase 3: dashboard aggregate VIEWS
-- Run AFTER supabase_schema.sql. Safe to re-run (create or replace).
--
-- These power the internal Next.js dashboard. They are READ-ONLY aggregates
-- and are deliberately NOT exposed to the app (anon/authenticated) — only the
-- service_role key (used server-side by the dashboard) may read them. The
-- final DO block enforces that.
-- ════════════════════════════════════════════════════════════════════════

-- ── Headline KPIs ─────────────────────────────────────────────────────────
create or replace view public.v_kpi_overview with (security_invoker = true) as
select
  (select count(*) from public.profiles)                                              as signups,
  (select count(*) from public.profiles where onboarded_at is not null)               as onboarded,
  (select count(distinct user_id) from public.events
     where occurred_at > now() - interval '7 days')                                    as active_7d,
  (select count(distinct user_id) from public.events
     where occurred_at > now() - interval '30 days')                                   as active_30d,
  (select count(*) from public.routines)                                              as total_routines,
  (select count(*) from public.events where type = 'checkin_completed')               as total_checkins;

-- ── Onboarding funnel ─────────────────────────────────────────────────────
create or replace view public.v_onboarding_funnel with (security_invoker = true) as
select
  count(*)                                              as signed_up,
  count(*) filter (where name is not null)              as entered_name,
  count(*) filter (where skin_type is not null)         as chose_skin_type,
  count(*) filter (where onboarded_at is not null)      as completed
from public.profiles;

-- ── Demographics ──────────────────────────────────────────────────────────
create or replace view public.v_skin_type_distribution with (security_invoker = true) as
select coalesce(skin_type, 'unknown') as skin_type, count(*) as users
from public.profiles where onboarded_at is not null
group by 1 order by users desc;

create or replace view public.v_gender_distribution with (security_invoker = true) as
select coalesce(gender, 'unknown') as gender, count(*) as users
from public.profiles where onboarded_at is not null
group by 1 order by users desc;

create or replace view public.v_age_distribution with (security_invoker = true) as
select bucket, count(*) as users from (
  select case
    when dob is null then 'unknown'
    when extract(year from age(dob)) < 18 then 'Under 18'
    when extract(year from age(dob)) < 25 then '18-24'
    when extract(year from age(dob)) < 35 then '25-34'
    when extract(year from age(dob)) < 45 then '35-44'
    when extract(year from age(dob)) < 55 then '45-54'
    else '55+' end as bucket
  from public.profiles where onboarded_at is not null
) t group by bucket order by bucket;

-- ── Concerns / goals / sensitivities (unnested arrays) ─────────────────────
create or replace view public.v_concern_distribution with (security_invoker = true) as
select concern, count(*) as users from (
  select unnest(concerns) as concern from public.profiles where onboarded_at is not null
) t group by concern order by users desc;

create or replace view public.v_goal_distribution with (security_invoker = true) as
select goal, count(*) as users from (
  select unnest(goals) as goal from public.profiles where onboarded_at is not null
) t group by goal order by users desc;

create or replace view public.v_sensitivity_distribution with (security_invoker = true) as
select sensitivity, count(*) as users from (
  select unnest(sensitivities) as sensitivity from public.profiles where onboarded_at is not null
) t group by sensitivity order by users desc;

-- ── Product usage — OUR catalogue (hero vs ignored SKUs) ───────────────────
create or replace view public.v_product_usage with (security_invoker = true) as
select
  product_id,
  max(product_name)        as product_name,
  max(category)            as category,
  count(distinct user_id)  as users,
  count(*)                 as placements
from public.routine_items
where product_id is not null
group by product_id
order by users desc;

-- ── Competitor / non-catalogue products users actually run (R&D intel) ─────
create or replace view public.v_competitor_products with (security_invoker = true) as
select
  lower(trim(name))        as key,
  max(name)                as product_name,
  max(category)            as category,
  count(distinct user_id)  as users,
  count(*)                 as mentions
from (
  select coalesce(custom_product_name, product_name) as name, category, user_id
  from public.routine_items where product_id is null
  union all
  select coalesce(custom_product_name, product_name) as name, category, user_id
  from public.shelf_items where product_id is null
) t
where name is not null and trim(name) <> ''
group by 1
order by users desc;

-- ── Category demand ────────────────────────────────────────────────────────
create or replace view public.v_category_usage with (security_invoker = true) as
select coalesce(category, 'unknown') as category,
       count(distinct user_id) as users,
       count(*) as placements
from public.routine_items
group by 1 order by users desc;

-- ── Wishlist intent (demand you can act on) ────────────────────────────────
create or replace view public.v_wishlist_demand with (security_invoker = true) as
select
  payload->>'productId' as product_id,
  count(*) filter (where (payload->>'added')::boolean is true)  as adds,
  count(*) filter (where (payload->>'added')::boolean is false) as removes,
  count(distinct user_id) as users
from public.events
where type = 'wishlist_toggled'
group by 1 order by adds desc;

-- ── Adherence: daily check-ins ─────────────────────────────────────────────
create or replace view public.v_checkin_daily with (security_invoker = true) as
select date(occurred_at) as day,
       count(*) as checkins,
       count(distinct user_id) as users
from public.events
where type = 'checkin_completed'
group by 1 order by 1;

-- ── Retention: at-risk users (had a habit, gone quiet 3+ days) ─────────────
create or replace view public.v_at_risk_users with (security_invoker = true) as
select p.id as user_id, p.name, p.email, p.streak, p.check_ins, p.skin_type,
       last_e.last_checkin
from public.profiles p
join lateral (
  select max(occurred_at) as last_checkin
  from public.events e
  where e.user_id = p.id and e.type = 'checkin_completed'
) last_e on true
where p.check_ins > 0
  and (last_e.last_checkin is null or last_e.last_checkin < now() - interval '3 days')
order by last_e.last_checkin nulls first;

-- ── Geo / climate demand ───────────────────────────────────────────────────
create or replace view public.v_geo_demand with (security_invoker = true) as
select coalesce(city, 'unknown') as city,
       count(distinct user_id) as users,
       round(avg(uv_index), 1) as avg_uv
from public.location_snapshots
group by 1 order by users desc;

-- ════════════════════════════════════════════════════════════════════════
-- Lock the views down: dashboard (service_role) only — never app clients.
-- ════════════════════════════════════════════════════════════════════════
do $$
declare v text;
begin
  for v in
    select table_name from information_schema.views
    where table_schema = 'public' and table_name like 'v\_%'
  loop
    execute format('revoke all on public.%I from anon, authenticated;', v);
    execute format('grant select on public.%I to service_role;', v);
  end loop;
end $$;
