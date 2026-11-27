alter table public.analytics add column country_code text check (country_code ~ '^[A-Z]{2}$');

create function public.portfolio_insights_countries(profile_handle text, since timestamptz, until_time timestamptz)
returns table(country_code text, views bigint, clicks bigint)
language sql stable security invoker set search_path = '' as $$
  select analytics.country_code, count(*) filter (where link_id is null), count(*) filter (where link_id is not null)
  from public.analytics
  where handle = profile_handle and created_at >= since and created_at < until_time
  group by analytics.country_code
  order by count(*) desc, analytics.country_code nulls last;
$$;

revoke all on function public.portfolio_insights_countries(text, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.portfolio_insights_countries(text, timestamptz, timestamptz) to service_role;
