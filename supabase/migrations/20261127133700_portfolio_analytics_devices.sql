alter table public.analytics add column device text not null default 'unknown'
  check (device in ('unknown', 'desktop', 'mobile', 'tablet'));

create function public.portfolio_insights_devices(profile_handle text, since timestamptz, until_time timestamptz)
returns table(device text, views bigint, clicks bigint)
language sql stable security invoker set search_path = '' as $$
  select analytics.device, count(*) filter (where link_id is null), count(*) filter (where link_id is not null)
  from public.analytics
  where handle = profile_handle and created_at >= since and created_at < until_time
  group by analytics.device
  order by count(*) desc, analytics.device;
$$;

revoke all on function public.portfolio_insights_devices(text, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.portfolio_insights_devices(text, timestamptz, timestamptz) to service_role;
