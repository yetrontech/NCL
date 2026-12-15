-- Move-in obstacles on the schedule form, and a log so reminder emails send once.
-- Safe to re-run.

alter table public.applications
  add column if not exists move_in_obstacles text;

alter table public.referrals
  add column if not exists move_in_obstacles text;

create table if not exists public.reminder_log (
  slot text primary key,
  sent_at timestamptz not null default now()
);

alter table public.reminder_log enable row level security;
revoke all on table public.reminder_log from anon, authenticated, public;

create or replace function public.public_request_move_in(
  p_token text,
  p_date text,
  p_time text,
  p_obstacles text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  rec record;
  v_end date;
  v_time text;
  span tstzrange;
  name text;
  obstacles text;
  updated integer;
begin
  select * into rec from public._schedule_link_lookup(p_token) limit 1;
  if rec.source_id is null then
    return jsonb_build_object('ok', false, 'error', 'This link is no longer open.');
  end if;

  if rec.status is distinct from 'accepted' or rec.accepted_at is null then
    return jsonb_build_object('ok', false, 'error', 'This link is no longer open.');
  end if;

  v_end := public._schedule_window_end(rec.accepted_at);
  if ((now() at time zone 'America/New_York')::date) > v_end then
    return jsonb_build_object('ok', false, 'error', 'This link is no longer open.');
  end if;

  v_time := left(coalesce(p_time, ''), 5);
  if v_time not in (
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
    '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
    '18:00', '18:30', '19:00', '19:30'
  ) then
    return jsonb_build_object('ok', false, 'error', 'Pick a time between 9:00 AM and 7:30 PM.');
  end if;

  span := public.house_eastern_range(p_date, v_time, 60);
  if span is null then
    return jsonb_build_object('ok', false, 'error', 'Pick a move-in date and time.');
  end if;

  if (p_date::date) > v_end then
    return jsonb_build_object('ok', false, 'error', 'Please pick a date within 35 days.');
  end if;

  if lower(span) < now() + interval '24 hours' then
    return jsonb_build_object(
      'ok', false,
      'error', 'Move-in must be at least 24 hours out. If this is urgent, call (404) 731-2371.'
    );
  end if;

  if public.house_calendar_booked_conflict(lower(span), upper(span)) then
    return jsonb_build_object('ok', false, 'error', 'That time is not available. Pick another slot.');
  end if;

  obstacles := left(btrim(coalesce(p_obstacles, '')), 500);
  if obstacles = '' then
    return jsonb_build_object(
      'ok', false,
      'error', 'Tell us if anything would get in the way. Type None if nothing would.'
    );
  end if;

  name := coalesce(public._staff_person_name(rec.source_kind, rec.source_id), rec.first_name, 'Incoming');

  if rec.source_table = 'applications' then
    update public.applications
    set requested_move_in_at = lower(span),
        move_in_obstacles = obstacles
    where id = rec.source_id
      and status = 'accepted';
  else
    update public.referrals
    set requested_move_in_at = lower(span),
        move_in_obstacles = obstacles
    where id = rec.source_id
      and status = 'accepted';
  end if;

  get diagnostics updated = row_count;
  if updated = 0 then
    return jsonb_build_object('ok', false, 'error', 'This link is no longer open.');
  end if;

  delete from public.house_calendar_events
  where source_kind = rec.source_kind
    and source_id = rec.source_id
    and kind = 'move_in_requested';

  insert into public.house_calendar_events (
    kind, title, starts_at, ends_at, created_by, source_kind, source_id
  ) values (
    'move_in_requested',
    'Incoming request · ' || name,
    lower(span),
    upper(span),
    null,
    rec.source_kind,
    rec.source_id
  );

  return jsonb_build_object('ok', true, 'requestedAt', lower(span));
end;
$$;

drop function if exists public.public_request_move_in(text, text, text);

revoke all on function public.public_request_move_in(text, text, text, text) from public;
grant execute on function public.public_request_move_in(text, text, text, text) to anon, authenticated;
