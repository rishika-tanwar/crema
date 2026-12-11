-- Crema · run the Google cafe sync every 24 hours
-- Run this once in Supabase → SQL Editor AFTER you have deployed the "sync-cafes"
-- Edge Function and set its secrets (see README → "Live cafes from Google").
-- Replace the two values marked <<< below, then click Run. Safe to run again.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Keep the project URL and sync secret in Supabase Vault, not in plain SQL.
do $$
begin
  delete from vault.secrets where name in ('crema_project_url', 'crema_sync_secret');
  perform vault.create_secret('https://fkvjncikymtbdpfgorvk.supabase.co', 'crema_project_url');   -- <<< your Project URL
  perform vault.create_secret('PASTE-THE-SAME-CREMA_SYNC_SECRET-HERE', 'crema_sync_secret');      -- <<< same text as the function secret
end $$;

-- Calls the Edge Function. You can also run it by hand: select public.crema_run_cafe_sync();
create or replace function public.crema_run_cafe_sync()
returns bigint
language sql
security definer
set search_path = public, extensions
as $$
  select net.http_post(
    url     := (select decrypted_secret from vault.decrypted_secrets where name = 'crema_project_url') || '/functions/v1/sync-cafes',
    headers := jsonb_build_object('Content-Type', 'application/json',
                 'x-crema-sync', (select decrypted_secret from vault.decrypted_secrets where name = 'crema_sync_secret')),
    body    := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
$$;
-- Only the database owner may start a sync (not visitors through the API).
revoke all on function public.crema_run_cafe_sync() from public, anon, authenticated;

-- Every day at 3:00 AM India time (21:30 UTC).
select cron.unschedule('crema-daily-cafe-sync') where exists (select 1 from cron.job where jobname = 'crema-daily-cafe-sync');
select cron.schedule('crema-daily-cafe-sync', '30 21 * * *', 'select public.crema_run_cafe_sync();');

-- Fill the list right now instead of waiting for tonight:
select public.crema_run_cafe_sync();

-- To check how runs went:
--   select * from cron.job_run_details order by start_time desc limit 5;
--   select status_code, content from net._http_response order by created desc limit 5;
