create schema portfolio_private;
revoke all on schema portfolio_private from public;

create table public.accounts (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.profiles (
  owner_id uuid primary key references public.accounts(id) on delete cascade,
  handle text not null unique check (length(handle) between 3 and 32 and handle ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  draft jsonb not null check (jsonb_typeof(draft) = 'object'),
  revision integer not null default 0,
  suspended boolean not null default false
);

create table public.published_profiles (
  handle text primary key references public.profiles(handle) on delete cascade,
  revision integer not null,
  document jsonb not null check (jsonb_typeof(document) = 'object'),
  suspended boolean not null default false,
  published_at timestamptz not null default now()
);

create table public.activity (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.accounts(id) on delete set null,
  subject_id uuid references public.accounts(id) on delete set null,
  kind text not null check (kind in ('signup', 'publish', 'plan', 'suspend', 'restore')),
  detail text not null,
  created_at timestamptz not null default now()
);

create table public.analytics (
  id bigint generated always as identity primary key,
  handle text not null references public.published_profiles(handle) on delete cascade,
  link_id uuid,
  created_at timestamptz not null default now()
);
create index analytics_handle_link on public.analytics(handle, link_id);
create index activity_recent on public.activity(created_at desc);
create table public.webhook_receipts (id uuid primary key references public.activity(id) on delete cascade);

alter table public.accounts enable row level security;
alter table public.profiles enable row level security;
alter table public.published_profiles enable row level security;
alter table public.activity enable row level security;
alter table public.analytics enable row level security;
alter table public.webhook_receipts enable row level security;
revoke all on public.accounts, public.profiles, public.published_profiles, public.activity, public.analytics, public.webhook_receipts from anon, authenticated;
grant select on public.published_profiles to anon, authenticated;
grant select on public.accounts, public.profiles to authenticated;
create policy account_owner_read on public.accounts for select to authenticated using (id = (select auth.uid()));
create policy profile_owner_read on public.profiles for select to authenticated using (owner_id = (select auth.uid()));
grant all on public.accounts, public.profiles, public.published_profiles, public.activity, public.analytics, public.webhook_receipts to service_role;
grant usage, select on sequence public.analytics_id_seq to service_role;
create policy published_visibility on public.published_profiles for select to anon, authenticated using (not suspended);

create function portfolio_private.portfolio_signup() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.accounts(id, email) values (new.id, coalesce(new.email, ''));
  insert into public.activity(actor_id, subject_id, kind, detail) values (new.id, new.id, 'signup', 'Account created');
  return new;
end;
$$;
revoke all on function portfolio_private.portfolio_signup() from public, anon, authenticated;
create trigger portfolio_signup after insert on auth.users for each row execute function portfolio_private.portfolio_signup();
insert into public.accounts(id, email) select id, coalesce(email, '') from auth.users on conflict do nothing;

create function public.portfolio_publish(owner uuid, expected integer, snapshot jsonb)
returns text language plpgsql set search_path = '' as $$
declare current_profile public.profiles%rowtype;
begin
  select * into current_profile from public.profiles where owner_id = owner for update;
  if not found or current_profile.revision <> expected then return 'conflict'; end if;
  if current_profile.suspended then return 'suspended'; end if;
  insert into public.published_profiles(handle, revision, document)
    values (current_profile.handle, expected, snapshot)
    on conflict (handle) do update set revision = excluded.revision, document = excluded.document, published_at = now()
    where published_profiles.revision <> excluded.revision;
  if found then
    insert into public.activity(actor_id, subject_id, kind, detail) values (owner, owner, 'publish', current_profile.handle);
  end if;
  return 'published';
end;
$$;

create function public.portfolio_moderate(actor uuid, subject uuid, action text, value text)
returns text language plpgsql set search_path = '' as $$
begin
  if not exists(select 1 from public.accounts where id = actor and is_admin) then return 'forbidden'; end if;
  if action = 'plan' then
    update public.accounts set plan = value where id = subject and plan is distinct from value;
    if not found then return 'unchanged'; end if;
  elsif action in ('suspend', 'restore') then
    update public.profiles set suspended = action = 'suspend' where owner_id = subject and suspended is distinct from (action = 'suspend');
    if not found then return 'unchanged'; end if;
    update public.published_profiles set suspended = action = 'suspend'
      where handle = (select handle from public.profiles where owner_id = subject);
  else
    return 'invalid';
  end if;
  insert into public.activity(actor_id, subject_id, kind, detail) values (actor, subject, action, value);
  return 'updated';
end;
$$;

create function public.portfolio_insights(profile_handle text)
returns table(link_id uuid, total bigint) language sql stable set search_path = '' as $$
  select analytics.link_id, count(*) from public.analytics where handle = profile_handle group by analytics.link_id;
$$;
revoke all on function public.portfolio_publish(uuid, integer, jsonb), public.portfolio_moderate(uuid, uuid, text, text), public.portfolio_insights(text) from public, anon, authenticated;
grant execute on function public.portfolio_publish(uuid, integer, jsonb), public.portfolio_moderate(uuid, uuid, text, text), public.portfolio_insights(text) to service_role;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-avatars', 'portfolio-avatars', false, 2097152, array['image/png', 'image/jpeg', 'image/webp']);

create policy portfolio_avatar_upload on storage.objects for insert to authenticated
with check (bucket_id = 'portfolio-avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy portfolio_avatar_owner_read on storage.objects for select to authenticated
using (bucket_id = 'portfolio-avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
