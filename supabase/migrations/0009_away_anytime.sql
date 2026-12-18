-- Cactus: away hours can start any time (Andrew, Dec 18). No more 12 hours'
-- notice, and members can simply switch Away on (until they switch it off).
--
-- Safe to run more than once.

-- Sets away hours starting now or later.
create or replace function public.set_away(starts_at timestamptz, ends_at timestamptz) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  id uuid;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if starts_at is null or ends_at is null or ends_at <= starts_at then raise exception 'the end has to be after the start'; end if;
  if ends_at <= now() then raise exception 'pick a time that hasn''t passed'; end if;
  if ends_at > greatest(now(), starts_at) + interval '30 days' then raise exception 'away hours can be at most 30 days long'; end if;
  if (select count(*) from public.away_times a where a.user_id = uid and a.ends_at > now()) >= 10 then
    raise exception 'you already have 10 away times set';
  end if;
  insert into public.away_times (user_id, starts_at, ends_at)
    values (uid, greatest(now(), set_away.starts_at), set_away.ends_at) returning away_times.id into id;
  return id;
end $$;

-- Switches Away on now, until you switch it off (stored as ending in 2100).
create or replace function public.go_away() returns uuid
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  id uuid;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select a.id into id from public.away_times a where a.user_id = uid and a.starts_at <= now() and a.ends_at >= '2100-01-01' limit 1;
  if id is not null then return id; end if;
  insert into public.away_times (user_id, starts_at, ends_at) values (uid, now(), '2100-01-01') returning away_times.id into id;
  return id;
end $$;

-- Switches Away off: ends every away time going on now.
create or replace function public.come_back() returns void
language sql security definer set search_path = public as $$
  update public.away_times set ends_at = now() where user_id = auth.uid() and starts_at <= now() and ends_at > now()
$$;

do $$
declare f text;
begin
  foreach f in array array['public.set_away(timestamptz, timestamptz)', 'public.go_away()', 'public.come_back()'] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
