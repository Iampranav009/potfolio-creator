alter table public.portfolio_enquiries add column status text not null default 'new'
  check (status in ('new', 'in_progress', 'closed'));

grant update (status) on public.portfolio_enquiries to service_role;

create index portfolio_enquiries_status_recent on public.portfolio_enquiries(handle, status, created_at desc, id desc);
