alter table public.analytics add column referrer_host text
  check (char_length(referrer_host) <= 253);

create function public.portfolio_insights_referrers(profile_handle text, since timestamptz, until_time timestamptz)
returns table(referrer_host text, views bigint)
language sql stable security invoker set search_path = '' as $$
  select analytics.referrer_host, count(*) as views
  from public.analytics
  where handle = profile_handle and created_at >= since and created_at < until_time and link_id is null
  group by analytics.referrer_host
  order by views desc, analytics.referrer_host nulls last
  limit 20;
$$;

revoke all on function public.portfolio_insights_referrers(text, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.portfolio_insights_referrers(text, timestamptz, timestamptz) to service_role;
