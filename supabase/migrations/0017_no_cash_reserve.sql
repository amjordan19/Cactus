-- Cactus: no more cash reserve. A club can invest all of its cash; a buy still
-- can't cost more than the cash the club has. Safe to run more than once.

-- Same as in 0016, without the reserve check.
create or replace function public.settle(pid uuid, prices jsonb default '{}'::jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare
  p public.proposals;
  c public.clubs;
  t jsonb;
  st text;
  px bigint;
  cost bigint;
  held numeric;
  why text;
begin
  select * into p from public.proposals where id = pid for update;
  if not found or p.status <> 'open' then return coalesce(p.status, 'missing'); end if;
  select * into c from public.clubs where id = p.club_id for update;
  t := public.count_votes(pid);
  st := t ->> 'status';
  if st = 'open' then return st; end if;
  if st = 'passed' then
    if p.kind = 'trade' then
      px := public.price_of(prices, p.symbol);
      cost := round(p.shares * px) * case when p.action = 'Buy' then 1 else -1 end;
      select coalesce(sum(tr.shares), 0) into held from public.trades tr where tr.club_id = p.club_id and tr.symbol = p.symbol;
      if p.action = 'Buy' and cost > c.cash_cents then
        why := 'not enough cash left by the time it passed';
      elsif p.action = 'Sell' and p.shares > held + 0.000001 then
        why := 'not enough shares left by the time it passed';
      else
        insert into public.trades (club_id, symbol, shares, price_cents, proposal_id)
          values (p.club_id, p.symbol, case when p.action = 'Buy' then p.shares else -p.shares end, px, pid);
        update public.clubs set cash_cents = cash_cents - cost where id = c.id;
        perform public.club_say(c.id, p.proposer, 'trade',
          'Vote passed: ' || case when p.action = 'Buy' then 'bought ' else 'sold ' end || trim_scale(p.shares)::text || ' ' || p.symbol || ' at ' || public.usd(px), pid);
      end if;
      if why is not null then st := 'failed'; end if;
    elsif p.kind = 'setting' then
      update public.clubs set settings = settings
        || jsonb_build_object(p.change ->> 'settingId', p.change ->> 'value')
        || case when p.change ? 'custom' then jsonb_build_object((p.change ->> 'settingId') || '.custom', p.change ->> 'custom') else '{}'::jsonb end
        where id = c.id;
      perform public.club_say(c.id, p.proposer, 'trade', 'Rule changed: ' || coalesce(p.change ->> 'label', 'setting') || ' is now ' || coalesce(p.change ->> 'to', p.change ->> 'value'), pid);
    elsif p.kind = 'join' then
      perform public.execute_join(pid, prices);
    elsif p.kind = 'remove' then
      if (select count(*) from public.club_members m where m.club_id = p.club_id and m.left_at is null) < 3 then
        st := 'failed';
        why := 'the club has fewer than 3 members now';
      elsif exists (select 1 from public.club_members m where m.club_id = p.club_id and m.user_id = p.target and m.left_at is null) then
        perform public.pay_out(p.club_id, p.target, prices, true);
      else
        st := 'failed';
        why := 'they already left';
      end if;
    end if;
  end if;
  if st = 'failed' and p.kind = 'join' then
    update public.accounts set cash_cents = cash_cents + p.amount_cents, updated_at = now() where user_id = p.proposer;
  end if;
  update public.proposals set status = st, decided_at = now(), result = why,
    filled_price_cents = case when p.kind = 'trade' and st = 'passed' then px end
    where id = pid;
  return st;
end $$;

-- Open votes on the old rule have nothing left to change.
update public.proposals set status = 'canceled', decided_at = now()
  where status = 'open' and kind = 'setting' and change ->> 'settingId' = 'club.cashMaintenance';

-- Forget the saved values.
update public.clubs set settings = settings - 'club.cashMaintenance'
  where settings ? 'club.cashMaintenance';
