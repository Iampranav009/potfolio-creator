create table public.portfolio_versions (
  handle text not null references public.profiles(handle) on delete cascade,
  revision integer not null,
  draft jsonb not null check (jsonb_typeof(draft) = 'object'),
  published_at timestamptz not null,
  primary key (handle, revision)
);
alter table public.portfolio_versions enable row level security;
revoke all on public.portfolio_versions from public, anon, authenticated;
grant select, insert on public.portfolio_versions to service_role;

insert into public.portfolio_versions(handle, revision, draft, published_at)
select p.handle, p.revision, p.draft, live.published_at
from public.profiles p join public.published_profiles live using (handle, revision);

create or replace function public.portfolio_publish(owner uuid, expected integer, snapshot jsonb)
returns text language plpgsql set search_path = '' as $$
declare
  current_profile public.profiles%rowtype;
  published_time timestamptz;
begin
  select * into current_profile from public.profiles where owner_id = owner for update;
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
