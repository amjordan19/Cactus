-- Cactus: a new member's money buys into every stock the club holds.
--
-- Before, a buy-in sat in club cash, so every existing member ended up with
-- less stock and more cash. Now the money is split in the same mix as the
-- club: if the club is 70% AAPL and 30% cash, 70% of the new money buys AAPL
-- and 30% stays cash. Everyone keeps the same stock exposure, and leaving
-- (which sells your slice of each stock) is the exact reverse.
--
-- Safe to run more than once.

create or replace function public.execute_join(pid uuid, prices jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  p public.proposals;
  v bigint;
  a bigint;
  h record;
  px bigint;
  buy numeric;
  spent bigint := 0;
  bought text := '';
begin
  select * into p from public.proposals where id = pid;
  a := p.amount_cents;
  perform 1 from public.clubs where id = p.club_id for update;
  v := public.club_value(p.club_id, prices);
  update public.club_members set stake = stake * v / (v + a) where club_id = p.club_id and left_at is null;
  insert into public.club_members (club_id, user_id, paid_in_cents, stake, joined_at, left_at)
    values (p.club_id, p.proposer, a, a::numeric / (v + a), now(), null)
    on conflict (club_id, user_id) do update set paid_in_cents = excluded.paid_in_cents, stake = excluded.stake, joined_at = now(), left_at = null;
  insert into public.club_flows (club_id, user_id, kind, amount_cents) values (p.club_id, p.proposer, 'join', a);
  -- Each stock gets the new money in proportion to its part of the club's value.
  if v > 0 then
    for h in select * from public.club_holdings(p.club_id) order by symbol loop
      px := public.price_of(prices, h.symbol);
      buy := round(h.shares * a / v, 6);
      if buy > 0 then
        insert into public.trades (club_id, symbol, shares, price_cents, proposal_id) values (p.club_id, h.symbol, buy, px, pid);
        spent := spent + round(buy * px);
        bought := bought || case when bought = '' then '' else ', ' end || h.symbol;
      end if;
    end loop;
  end if;
  -- What isn't spent on stock stays as club cash (the club's cash share of it).
  update public.clubs set cash_cents = cash_cents + a - spent where id = p.club_id;
  perform public.club_say(p.club_id, p.proposer, 'trade', public.name_of(p.proposer) || ' joined with ' || public.usd(a)
    || case when bought = '' then '' else ', which bought more ' || bought end);
end $$;
