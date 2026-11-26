alter table public.activity drop constraint activity_kind_check;
alter table public.activity add constraint activity_kind_check
  check (kind in ('signup', 'publish', 'plan', 'suspend', 'restore', 'report'));

-- Collapse identical reports so repeated submissions do not flood the activity feed.
create unique index activity_unique_profile_report on public.activity
  (detail, ((created_at at time zone 'UTC')::date)) where kind = 'report';
