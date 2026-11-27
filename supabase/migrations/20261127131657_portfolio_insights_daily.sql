create index analytics_handle_created_at on public.analytics(handle, created_at);

create function public.portfolio_insights_daily(profile_handle text, since timestamptz, until_time timestamptz)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with totals as (
    select (created_at at time zone 'UTC')::date as day, link_id,
      grouping((created_at at time zone 'UTC')::date) as link_total,
      count(*) filter (where link_id is null) as views,
      count(*) filter (where link_id is not null) as clicks
    from public.analytics
    where handle = profile_handle and created_at >= since and created_at < until_time
    group by grouping sets (((created_at at time zone 'UTC')::date), (link_id))
  )
  select jsonb_build_object(
    'days', coalesce(jsonb_agg(jsonb_build_object('day', day, 'views', views, 'clicks', clicks)
      order by day) filter (where link_total = 0), '[]'::jsonb),
    'links', coalesce(jsonb_agg(jsonb_build_object('link_id', link_id, 'clicks', clicks)
      order by clicks desc, link_id) filter (where link_total = 1 and link_id is not null), '[]'::jsonb)
  )
  from totals;
$$;
revoke all on function public.portfolio_insights_daily(text, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.portfolio_insights_daily(text, timestamptz, timestamptz) to service_role;
