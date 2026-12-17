begin;
alter table public.portfolio_enquiries
  add column if not exists answers jsonb not null default '[]'::jsonb
    check (jsonb_typeof(answers) = 'array' and jsonb_array_length(answers) <= 30);
-- Short and optional messages are now supported by the form builder.
alter table public.portfolio_enquiries drop constraint if exists portfolio_enquiries_message_check;
alter table public.portfolio_enquiries add constraint portfolio_enquiries_message_check
  check (char_length(message) between 1 and 2000);
grant update (answers) on public.portfolio_enquiries to service_role;

create or replace function public.portfolio_submit_custom_inquiry(
  profile_handle text, sender_name text, sender_email text, body text,
  project_budget text, requested_service text, sender_phone text, field_answers jsonb
) returns text language plpgsql security invoker set search_path = '' as $$
declare receipt text;
begin
  if jsonb_typeof(field_answers) <> 'array' or jsonb_array_length(field_answers) > 30
    or octet_length(field_answers::text) > 100000 then
    raise exception 'Invalid form answers';
  end if;
  receipt := public.portfolio_submit_inquiry(profile_handle, sender_name, sender_email,
    body, project_budget, requested_service, sender_phone);
  if receipt in ('closed', 'limited') then return receipt; end if;
  update public.portfolio_enquiries set answers = field_answers where id = receipt::uuid;
  return receipt;
end;
$$;
revoke all on function public.portfolio_submit_custom_inquiry(text,text,text,text,text,text,text,jsonb)
  from public, anon, authenticated;
grant execute on function public.portfolio_submit_custom_inquiry(text,text,text,text,text,text,text,jsonb)
  to service_role;
commit;
