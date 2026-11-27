alter table public.analytics add column browser_hash text
  check (browser_hash is null or (link_id is null and browser_hash ~ '^[0-9a-f]{64}$'));

create function public.portfolio_insights_browsers(profile_handle text, since timestamptz, until_time timestamptz)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('unique', count(distinct browser_hash), 'measured_views', count(browser_hash))
  from public.analytics
  where handle = profile_handle and created_at >= since and created_at < until_time and link_id is null;
$$;

revoke all on function public.portfolio_insights_browsers(text, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.portfolio_insights_browsers(text, timestamptz, timestamptz) to service_role;
