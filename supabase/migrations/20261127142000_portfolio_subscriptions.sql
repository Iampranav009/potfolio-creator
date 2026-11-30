create table public.portfolio_subscriptions (
  subscription_id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.accounts(id) on delete cascade,
  mode text not null check (mode in ('sandbox', 'production')),
  plan_id text not null,
  amount numeric(12,2) not null check (amount > 0),
  billing_interval text not null check (billing_interval in ('month', 'year')),
  status text not null default 'CREATING',
  closed boolean not null default false,
  status_checked_at timestamptz not null default '-infinity',
  created_at timestamptz not null default now()
);
create unique index portfolio_subscriptions_open on public.portfolio_subscriptions(owner_id, mode) where not closed;
create index portfolio_subscriptions_owner on public.portfolio_subscriptions(owner_id, mode, created_at desc);

create table public.portfolio_subscription_payments (
  subscription_id uuid not null references public.portfolio_subscriptions(subscription_id) on delete cascade,
  cf_payment_id text not null,
  access_until timestamptz not null,
  primary key (subscription_id, cf_payment_id)
);

create table public.portfolio_subscription_refunds (
  mode text not null check (mode in ('sandbox', 'production')),
  refund_id text not null,
  cf_payment_id text not null,
  amount numeric(12,2) not null check (amount > 0),
  primary key (mode, refund_id)
);
create index portfolio_subscription_refunds_payment on public.portfolio_subscription_refunds(mode, cf_payment_id);

alter table public.portfolio_subscriptions enable row level security;
alter table public.portfolio_subscription_payments enable row level security;
alter table public.portfolio_subscription_refunds enable row level security;
revoke all on public.portfolio_subscriptions, public.portfolio_subscription_payments, public.portfolio_subscription_refunds from public, anon, authenticated;
grant select, insert, update on public.portfolio_subscriptions, public.portfolio_subscription_payments, public.portfolio_subscription_refunds to service_role;

create function public.portfolio_subscription_access_until(account uuid, environment text)
returns timestamptz language sql stable security invoker set search_path = '' as $$
  select max(payment.access_until)
  from public.portfolio_subscriptions subscription
  join public.portfolio_subscription_payments payment using (subscription_id)
  where subscription.owner_id = account
    and subscription.mode = environment
    and payment.access_until > now()
    and subscription.amount > coalesce((
      select sum(refund.amount) from public.portfolio_subscription_refunds refund
      where refund.mode = environment and refund.cf_payment_id = payment.cf_payment_id
    ), 0);
$$;
revoke all on function public.portfolio_subscription_access_until(uuid, text) from public, anon, authenticated;
grant execute on function public.portfolio_subscription_access_until(uuid, text) to service_role;
