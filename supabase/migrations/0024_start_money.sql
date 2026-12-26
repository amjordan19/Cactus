-- Cactus: $10,000 for everyone when trading opens (Dec 26).
--
-- Once trading has opened, each account gets its $10,000 in practice money:
-- everyone at once when a moderator opens trading, and on their next visit
-- (dated from the opening) when the start date passes by itself. People who
-- join later get it when they sign up. It uses the same one-per-account
-- record as the old code, so nobody gets it twice.
begin;

create or replace function public.give_start_money(uid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  opened timestamptz := (select l.opens_at from public.launch l where l.one);
  amount bigint := 1000000;
begin
  -- No date, or not there yet: trading hasn't opened.
  if uid is null or opened is null or now() < opened then return; end if;
  insert into public.redemptions (user_id, code, amount_cents, redeemed_at)
    select u.id, 'START', amount, greatest(opened, u.created_at) from auth.users u where u.id = uid
    on conflict (user_id) do nothing;
  if not found then return; end if;
  insert into public.accounts as a (user_id, cash_cents) values (uid, amount)
    on conflict (user_id) do update set cash_cents = a.cash_cents + amount, updated_at = now();
end $$;
revoke execute on function public.give_start_money(uuid) from public, anon, authenticated;

-- What the app asks on every visit. Same answer as before.
create or replace function public.waiting_room() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
begin
  perform public.give_start_money(auth.uid());
  return jsonb_build_object('waiting', public.is_waiting(auth.uid()), 'opens_at', (select l.opens_at from public.launch l));
end $$;
revoke execute on function public.waiting_room() from public, anon;
grant execute on function public.waiting_room() to authenticated;

create or replace function public.mod_set_launch(locked boolean, opens_at timestamptz) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'moderators only'; end if;
  update public.launch l set locked = coalesce(mod_set_launch.locked, false), opens_at = mod_set_launch.opens_at where l.one;
  -- Does nothing for a date that's still to come.
  perform public.give_start_money(p.id) from public.profiles p;
end $$;
revoke execute on function public.mod_set_launch(boolean, timestamptz) from public, anon;
grant execute on function public.mod_set_launch(boolean, timestamptz) to authenticated;

notify pgrst, 'reload schema';
commit;
