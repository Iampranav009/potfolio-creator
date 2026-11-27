alter table public.portfolio_subscribers add column unsubscribed_at timestamptz;
grant update (unsubscribed_at) on public.portfolio_subscribers to service_role;
