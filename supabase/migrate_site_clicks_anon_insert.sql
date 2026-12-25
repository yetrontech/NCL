-- Allow the website to record public button clicks with the anon key
-- (least privilege) instead of the service role. Safe to re-run.

alter table public.site_clicks enable row level security;

revoke all on table public.site_clicks from anon, authenticated, public;

drop policy if exists "Allow anonymous site click inserts" on public.site_clicks;
create policy "Allow anonymous site click inserts"
  on public.site_clicks
  for insert
  to anon
  with check (click_key in ('calculate_offer', 'offer_fit'));

grant insert on table public.site_clicks to anon;
