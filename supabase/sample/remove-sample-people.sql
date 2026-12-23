-- Cactus: removes every sample account and everything they posted.
-- Real accounts, their clubs and their money stay. A real member of a sample
-- club gets their share paid back first.

begin;

do $$
declare r record;
begin
  for r in select m.club_id, m.user_id from public.club_members m
           where m.club_id in (select id from public.clubs where created_by in (select id from auth.users where email like '%@sample.cactus.invalid')) and m.left_at is null and m.user_id not in (select id from auth.users where email like '%@sample.cactus.invalid') loop
    -- The club's last trade prices, used only when the server doesn't look prices up itself (before 0015).
    perform public.pay_out(r.club_id, r.user_id, coalesce((select jsonb_object_agg(t.symbol, t.price_cents) from
      (select distinct on (symbol) symbol, price_cents from public.trades where club_id = r.club_id order by symbol, at desc) t), '{}'::jsonb), false);
  end loop;
  -- Money held by a join request that's still waiting goes back too.
  for r in select p.proposer, p.amount_cents from public.proposals p
           where p.club_id in (select id from public.clubs where created_by in (select id from auth.users where email like '%@sample.cactus.invalid')) and p.kind = 'join' and p.status = 'open' loop
    update public.accounts set cash_cents = cash_cents + r.amount_cents, updated_at = now() where user_id = r.proposer;
  end loop;
end $$;

-- Direct chats with a sample person.
delete from public.conversations c where c.kind = 'dm'
  and exists (select 1 from public.conversation_members m where m.conversation_id = c.id and m.user_id in (select id from auth.users where email like '%@sample.cactus.invalid'));
delete from public.clubs where id in (select id from public.clubs where created_by in (select id from auth.users where email like '%@sample.cactus.invalid'));
delete from auth.users where id in (select id from auth.users where email like '%@sample.cactus.invalid');

commit;

-- Check: should say 0.
select count(*) as sample_people_left from auth.users where email like '%@sample.cactus.invalid';
