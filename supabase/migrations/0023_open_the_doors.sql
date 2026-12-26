-- Cactus: the waiting room goes live (Dec 26).
--
-- Turns the lock on: everyone waits in their club until trading opens, except
-- the accounts listed at the end. Also adds what Settings > Waiting room needs
-- to show the lock, open trading, and let someone in early.
--
-- One paste. If any step fails, nothing is saved. Safe to run again: it won't
-- lock the app again once trading has opened.
begin;

update public.launch l set locked = true where l.one and l.opens_at is null;

-- Moderators: how things stand.
create or replace function public.mod_launch() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'moderators only'; end if;
  return (select jsonb_build_object(
    'locked', l.locked and (l.opens_at is null or now() < l.opens_at),
    'opens_at', l.opens_at,
    'waiting', (select count(*) from public.profiles p where public.is_waiting(p.id)),
    'full_access', coalesce((select jsonb_agg(jsonb_build_object('handle', p.handle, 'name', p.name,
        'moderator', exists (select 1 from public.moderators m where m.user_id = p.id)) order by p.handle)
      from public.full_access f join public.profiles p on p.id = f.user_id), '[]'::jsonb))
    from public.launch l where l.one);
end $$;

-- Moderators: let one account into the full app early, or put it back.
create or replace function public.mod_full_access(handle text, allow boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  who uuid;
begin
  if not public.is_moderator() then raise exception 'moderators only'; end if;
  select p.id into who from public.profiles p where p.handle::text = lower(ltrim(trim(mod_full_access.handle), '@'));
  if who is null then raise exception 'Nobody has that username.'; end if;
  if mod_full_access.allow then
    insert into public.full_access (user_id) values (who) on conflict do nothing;
  elsif exists (select 1 from public.moderators m where m.user_id = who) then
    raise exception 'Moderators always have the full app.';
  else
    delete from public.full_access f where f.user_id = who;
  end if;
end $$;

revoke execute on function public.mod_launch(), public.mod_full_access(text, boolean) from public, anon;
grant execute on function public.mod_launch(), public.mod_full_access(text, boolean) to authenticated;

notify pgrst, 'reload schema';
commit;

-- Should list the accounts that keep the full app, with the email each one signs in with.
select '@' || p.handle as keeps_the_full_app, u.email as signs_in_with, (select l.locked from public.launch l) as everyone_else_waits
from public.full_access f join public.profiles p on p.id = f.user_id join auth.users u on u.id = f.user_id
order by 1;
