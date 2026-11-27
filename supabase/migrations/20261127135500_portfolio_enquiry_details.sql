alter table public.portfolio_enquiries
  add column budget text check (char_length(budget) between 1 and 80),
  add column service text check (char_length(service) between 1 and 120);

create function public.portfolio_submit_enquiry(profile_handle text, sender_name text, sender_email text, body text, project_budget text, requested_service text)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  settings jsonb;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('portfolio-enquiry:' || profile_handle, 0));
  select document into settings from public.published_profiles
  where handle = profile_handle and not suspended and document->'enquiriesEnabled' = 'true'::jsonb;
  if not found then return 'closed'; end if;
  if (select count(*) from public.portfolio_enquiries
      where handle = profile_handle and created_at > now() - interval '1 hour' and email = lower(sender_email)) >= 3
    or (select count(*) from public.portfolio_enquiries
        where handle = profile_handle and created_at > now() - interval '1 hour') >= 100
  then return 'limited'; end if;
  insert into public.portfolio_enquiries(handle, name, email, message, budget, service)
  values (profile_handle, sender_name, lower(sender_email), body,
    case when settings->'enquiryAskBudget' = 'true'::jsonb then nullif(btrim(project_budget), '') end,
    case when settings->'enquiryAskService' = 'true'::jsonb then nullif(btrim(requested_service), '') end);
  return 'sent';
end;
$$;

revoke all on function public.portfolio_submit_enquiry(text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.portfolio_submit_enquiry(text, text, text, text, text, text) to service_role;

create or replace function public.portfolio_submit_enquiry(profile_handle text, sender_name text, sender_email text, body text)
returns text language sql security invoker set search_path = '' as $$
  select public.portfolio_submit_enquiry(profile_handle, sender_name, sender_email, body, null, null);
$$;
