-- Run against a disposable database with the Portfolio Link migration applied.
begin;

insert into auth.users(id, email) values
  ('5d988db1-3b71-4ae7-a04e-1aee368ecf81', 'qa-creator@example.test'),
  ('ee56d42d-01cb-45f4-bcc2-dd200a80eb79', 'qa-operator@example.test');

insert into public.profiles(owner_id, handle, draft)
values ('5d988db1-3b71-4ae7-a04e-1aee368ecf81', 'qa-portfolio', '{"name":"private draft"}');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'ee56d42d-01cb-45f4-bcc2-dd200a80eb79', true);
do $$
begin
  if exists(select 1 from public.profiles where handle = 'qa-portfolio') then
    raise exception 'A user can read another creator draft';
  end if;
  if exists(select 1 from public.accounts where email = 'qa-creator@example.test') then
    raise exception 'A user can read another creator account';
  end if;
  if has_function_privilege('public.portfolio_publish(uuid,integer,jsonb)', 'execute') then
    raise exception 'Authenticated callers can bypass the publish API';
  end if;
end $$;

select set_config('request.jwt.claim.sub', '5d988db1-3b71-4ae7-a04e-1aee368ecf81', true);
do $$ begin
  if not exists(select 1 from public.profiles where handle = 'qa-portfolio') then
    raise exception 'Creator cannot read own draft';
  end if;
end $$;
reset role;

update public.accounts set is_admin = true where email = 'qa-operator@example.test';
set local role service_role;

do $$
declare creator uuid := '5d988db1-3b71-4ae7-a04e-1aee368ecf81';
declare operator uuid := 'ee56d42d-01cb-45f4-bcc2-dd200a80eb79';
begin
  if public.portfolio_publish(creator, 10, '{}') <> 'conflict' then
    raise exception 'A stale revision published';
  end if;
  if public.portfolio_publish(creator, 0, '{
    "name":"public version",
    "nameFont":"classic",
    "banner":"5d988db1-3b71-4ae7-a04e-1aee368ecf81/52ec6fa2-1a37-497f-8c92-053bbb66a04e.webp",
    "design":{"gradient":"lilac"},
    "links":[{"icon":"youtube","iconColor":"brand"}]
  }') <> 'published' then
    raise exception 'Publication failed';
  end if;
  perform public.portfolio_publish(creator, 0, '{"name":"duplicated revision"}');
  if (select count(*) from public.activity where subject_id = creator and kind = 'publish') <> 1 then
    raise exception 'Duplicate publication activity';
  end if;
  update public.profiles set revision = 1, draft = '{"name":"draft version 2"}' where owner_id = creator;
  if (select document->>'name' from public.published_profiles where handle = 'qa-portfolio') <> 'public version' then
    raise exception 'Draft overwrote the public snapshot';
  end if;
  if public.portfolio_moderate(creator, creator, 'suspend', 'Test') <> 'forbidden' then
    raise exception 'A creator moderated a page';
  end if;
  if public.portfolio_moderate(operator, creator, 'plan', 'pro') <> 'updated' then
    raise exception 'Could not assign plan';
  end if;
  if public.portfolio_moderate(operator, creator, 'suspend', 'Test') <> 'updated' then
    raise exception 'Could not suspend page';
  end if;
  if public.portfolio_publish(creator, 1, '{}') <> 'suspended' then
    raise exception 'Suspended creator can publish';
  end if;
end $$;
reset role;

set local role anon;
do $$ begin
  if exists(select 1 from public.published_profiles where handle = 'qa-portfolio') then
    raise exception 'Suspended page is public';
  end if;
  if has_table_privilege('public.profiles', 'select') then
    raise exception 'Anonymous visitors can query drafts';
  end if;
end $$;
reset role;

set local role service_role;
select public.portfolio_moderate('ee56d42d-01cb-45f4-bcc2-dd200a80eb79', '5d988db1-3b71-4ae7-a04e-1aee368ecf81', 'restore', 'Test complete');
insert into public.analytics(handle, link_id)
values ('qa-portfolio', null), ('qa-portfolio', '52ec6fa2-1a37-497f-8c92-053bbb66a04e');
do $$ begin
  if (select sum(total) from public.portfolio_insights('qa-portfolio')) <> 2 then
    raise exception 'Insights events missing';
  end if;
end $$;
reset role;

set local role anon;
do $$ begin
  if not exists (
    select 1 from public.published_profiles
    where handle = 'qa-portfolio'
      and document @> '{
        "name":"public version",
        "nameFont":"classic",
        "banner":"5d988db1-3b71-4ae7-a04e-1aee368ecf81/52ec6fa2-1a37-497f-8c92-053bbb66a04e.webp",
        "design":{"gradient":"lilac"},
        "links":[{"icon":"youtube","iconColor":"brand"}]
      }'
  ) then
    raise exception 'Restore did not preserve the last publication';
  end if;
end $$;
reset role;

set local role service_role;
do $$
declare
  creator uuid := '5d988db1-3b71-4ae7-a04e-1aee368ecf81';
  operator uuid := 'ee56d42d-01cb-45f4-bcc2-dd200a80eb79';
begin
  perform public.portfolio_moderate(operator, creator, 'plan', 'free');
  if public.portfolio_claim(creator, 'qa-business', '{"name":"Business"}', null) <> 'created'
    or public.portfolio_claim(creator, 'qa-team', '{"name":"Team"}', null) <> 'created'
    or public.portfolio_claim(creator, 'qa-fourth', '{}', null) <> 'limit' then
    raise exception 'Free accounts must be limited to three profiles including existing ones';
  end if;
  if public.portfolio_claim(operator, 'qa-business', '{}', null) <> 'taken'
    or public.portfolio_publish(operator, 'qa-business', 0, '{}') <> 'conflict' then
    raise exception 'Another account accessed an existing handle';
  end if;
  if public.portfolio_publish(creator, 'qa-business', 0, '{"name":"Business"}') <> 'published'
    or (select document->>'name' from public.published_profiles where handle = 'qa-portfolio') <> 'public version' then
    raise exception 'Publishing a second profile changed the original';
  end if;
  if not exists (select 1 from public.portfolio_versions where handle = 'qa-business' and revision = 0) then
    raise exception 'Version history was not written for the selected profile';
  end if;
  perform public.portfolio_moderate(operator, creator, 'plan', 'pro');
  perform public.portfolio_moderate(operator, creator, 'suspend', 'Test');
  if public.portfolio_claim(creator, 'qa-fourth', '{}', null) <> 'created'
    or public.portfolio_publish(creator, 'qa-fourth', 0, '{}') <> 'suspended'
    or exists (select 1 from public.published_profiles where handle in ('qa-business', 'qa-portfolio') and not suspended) then
    raise exception 'Pro profile creation or account moderation failed';
  end if;
end $$;
reset role;

rollback;
