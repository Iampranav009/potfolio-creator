create table public.portfolio_enquiries (
  id uuid primary key default gen_random_uuid(),
  handle text not null references public.profiles(handle) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  message text not null check (char_length(message) between 10 and 2000),
  created_at timestamptz not null default now()
);
create index portfolio_enquiries_recent on public.portfolio_enquiries(handle, created_at desc);
alter table public.portfolio_enquiries enable row level security;
revoke all on public.portfolio_enquiries from public, anon, authenticated;
grant select, insert on public.portfolio_enquiries to service_role;

create function public.portfolio_submit_enquiry(profile_handle text, sender_name text, sender_email text, body text)
returns text language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('portfolio-enquiry:' || profile_handle, 0));
  if not exists (
    select 1 from public.published_profiles
    where handle = profile_handle and not suspended and document->'enquiriesEnabled' = 'true'::jsonb
  ) then return 'closed'; end if;
  if (select count(*) from public.portfolio_enquiries
      where handle = profile_handle and created_at > now() - interval '1 hour'
        and email = lower(sender_email)) >= 3
    or (select count(*) from public.portfolio_enquiries
        where handle = profile_handle and created_at > now() - interval '1 hour') >= 100
  then return 'limited'; end if;
  insert into public.portfolio_enquiries(handle, name, email, message)
  values (profile_handle, sender_name, lower(sender_email), body);
  return 'sent';
end;
$$;
revoke all on function public.portfolio_submit_enquiry(text, text, text, text) from public, anon, authenticated;
grant execute on function public.portfolio_submit_enquiry(text, text, text, text) to service_role;
