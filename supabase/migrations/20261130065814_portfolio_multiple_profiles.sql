alter table public.profiles add column created_at timestamptz not null default now();
alter table public.profiles drop constraint profiles_pkey;
alter table public.profiles add primary key (owner_id, handle);

create function public.portfolio_claim(owner uuid, profile_handle text, draft jsonb, environment text)
returns text language plpgsql set search_path = '' as $$
declare account_plan text;
begin
  select plan into account_plan from public.accounts where id = owner for update;
  if not found then return 'missing_account'; end if;
  if account_plan = 'free'
    and public.portfolio_subscription_access_until(owner, environment) is null
    and (select count(*) from public.profiles where owner_id = owner) >= 3
  then return 'limit'; end if;

  insert into public.profiles(owner_id, handle, draft, suspended)
  values (owner, profile_handle, draft, exists (
    select 1 from public.profiles where owner_id = owner and suspended
  ))
  on conflict (handle) do nothing;
  if not found then return 'taken'; end if;
  return 'created';
end;
$$;
revoke all on function public.portfolio_claim(uuid, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.portfolio_claim(uuid, text, jsonb, text) to service_role;

create function public.portfolio_publish(owner uuid, profile_handle text, expected integer, snapshot jsonb)
returns text language plpgsql set search_path = '' as $$
declare
  current_profile public.profiles%rowtype;
  published_time timestamptz;
begin
  select * into current_profile from public.profiles where owner_id = owner and handle = profile_handle for update;
  if not found or current_profile.revision <> expected then return 'conflict'; end if;
  if current_profile.suspended then return 'suspended'; end if;
  insert into public.published_profiles(handle, revision, document)
    values (current_profile.handle, expected, snapshot)
    on conflict (handle) do update set revision = excluded.revision, document = excluded.document, published_at = now()
    where published_profiles.revision <> excluded.revision
    returning published_at into published_time;
  if found then
    insert into public.portfolio_versions(handle, revision, draft, published_at)
      values (current_profile.handle, expected, current_profile.draft, published_time);
    insert into public.activity(actor_id, subject_id, kind, detail) values (owner, owner, 'publish', current_profile.handle);
  end if;
  return 'published';
end;
$$;
revoke all on function public.portfolio_publish(uuid, text, integer, jsonb) from public, anon, authenticated;
grant execute on function public.portfolio_publish(uuid, text, integer, jsonb) to service_role;

create or replace function public.portfolio_publish(owner uuid, expected integer, snapshot jsonb)
returns text language sql set search_path = '' as $$
  select public.portfolio_publish(owner, (
    select handle from public.profiles where owner_id = owner order by created_at, handle limit 1
  ), expected, snapshot);
$$;

create or replace function public.portfolio_moderate(actor uuid, subject uuid, action text, value text)
returns text language plpgsql set search_path = '' as $$
begin
  if not exists(select 1 from public.accounts where id = actor and is_admin) then return 'forbidden'; end if;
  if action = 'plan' then
    update public.accounts set plan = value where id = subject and plan is distinct from value;
    if not found then return 'unchanged'; end if;
  elsif action in ('suspend', 'restore') then
    perform 1 from public.accounts where id = subject for update;
    update public.profiles set suspended = action = 'suspend' where owner_id = subject and suspended is distinct from (action = 'suspend');
    if not found then return 'unchanged'; end if;
    update public.published_profiles set suspended = action = 'suspend'
      where handle in (select handle from public.profiles where owner_id = subject);
  else
    return 'invalid';
  end if;
  insert into public.activity(actor_id, subject_id, kind, detail) values (actor, subject, action, value);
  return 'updated';
end;
$$;
