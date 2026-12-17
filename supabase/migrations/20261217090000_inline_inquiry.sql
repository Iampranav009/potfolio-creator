alter table public.portfolio_enquiries
  alter column name drop not null,
  alter column email drop not null,
  add column phone text check (char_length(phone) between 7 and 30);

create function public.portfolio_submit_inquiry(profile_handle text, sender_name text, sender_email text, body text, project_budget text, requested_service text, sender_phone text)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  settings jsonb;
  receipt uuid;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('portfolio-enquiry:' || profile_handle, 0));
  select document into settings from public.published_profiles
  where handle = profile_handle and not suspended and document->'enquiriesEnabled' = 'true'::jsonb;
  if not found then return 'closed'; end if;
  if (select count(*) from public.portfolio_enquiries
      where handle = profile_handle and created_at > now() - interval '1 hour' and
          (email = lower(sender_email) or (sender_email is null and phone = sender_phone))) >= 3
    or (select count(*) from public.portfolio_enquiries
        where handle = profile_handle and created_at > now() - interval '1 hour') >= 100
  then return 'limited'; end if;
  insert into public.portfolio_enquiries(handle, name, email, message, budget, service, phone)
  values (profile_handle, sender_name, lower(sender_email), body,
    case when settings->'enquiryAskBudget' = 'true'::jsonb then nullif(btrim(project_budget), '') end,
    case when settings->'enquiryAskService' = 'true'::jsonb then nullif(btrim(requested_service), '') end,
    sender_phone) returning id into receipt;
  return receipt::text;
end;
$$;

revoke all on function public.portfolio_submit_inquiry(text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.portfolio_submit_inquiry(text, text, text, text, text, text, text) to service_role;
