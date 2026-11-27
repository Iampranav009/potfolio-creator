create table public.portfolio_subscribers (
  handle text not null references public.profiles(handle) on delete cascade,
  email text not null check (char_length(email) between 3 and 254),
  created_at timestamptz not null default now(),
  primary key (handle, email)
);
create index portfolio_subscribers_recent on public.portfolio_subscribers(handle, created_at desc, email);
alter table public.portfolio_subscribers enable row level security;
revoke all on public.portfolio_subscribers from public, anon, authenticated;
grant select, insert on public.portfolio_subscribers to service_role;

create function public.portfolio_subscribe(profile_handle text, subscriber_email text)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  normalized_email text := lower(btrim(subscriber_email));
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('portfolio-subscribe:' || profile_handle, 0));
  if not exists (select 1 from public.published_profiles where handle = profile_handle
    and not suspended and document->'subscribersEnabled' = 'true'::jsonb) then return 'closed'; end if;
  if (select count(*) from public.portfolio_subscribers where handle = profile_handle
    and created_at > now() - interval '1 hour') >= 100 then return 'limited'; end if;
  insert into public.portfolio_subscribers(handle, email) values (profile_handle, normalized_email)
  on conflict (handle, email) do nothing;
  return 'received';
end;
$$;
revoke all on function public.portfolio_subscribe(text, text) from public, anon, authenticated;
grant execute on function public.portfolio_subscribe(text, text) to service_role;
