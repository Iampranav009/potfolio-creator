-- Apply after creating portfolio_webhook_url and portfolio_webhook_secret in Supabase Vault.
create extension if not exists pg_net;

create or replace function portfolio_private.portfolio_notify_publish()
returns trigger language plpgsql security definer set search_path = '' as $$
declare endpoint text;
declare secret text;
begin
  select decrypted_secret into endpoint from vault.decrypted_secrets where name = 'portfolio_webhook_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'portfolio_webhook_secret';
  if endpoint is not null and secret is not null then
    perform net.http_post(
      url := endpoint,
      headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || secret),
      body := jsonb_build_object('type', 'INSERT', 'table', 'activity', 'schema', 'public', 'record', to_jsonb(new))
    );
  end if;
  return new;
exception when others then
  raise warning 'Portfolio Link publish webhook could not be queued for %', new.id;
  return new;
end;
$$;
revoke all on function portfolio_private.portfolio_notify_publish() from public, anon, authenticated;
drop trigger if exists portfolio_publish_webhook on public.activity;
create trigger portfolio_publish_webhook after insert on public.activity
for each row when (new.kind = 'publish') execute function portfolio_private.portfolio_notify_publish();
