-- Count live voice calls per user per day, so guests (anonymous users) can be held to a short daily allowance.
alter table public.usage_daily add column if not exists voice_calls int not null default 0;

-- Atomically count one voice call; returns the new count for today.
create or replace function public.bump_voice(p_user uuid)
returns int
language sql
security definer
set search_path = ''
as $$
  insert into public.usage_daily (user_id, day, voice_calls)
  values (p_user, (now() at time zone 'utc')::date, 1)
  on conflict (user_id, day) do update set voice_calls = public.usage_daily.voice_calls + 1
  returning voice_calls;
$$;
revoke execute on function public.bump_voice(uuid) from public, anon, authenticated;
