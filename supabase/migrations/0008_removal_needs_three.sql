-- Cactus: removing a member needs a club of at least 3 members (Andrew, Dec 18).
-- In a 2-person club the member being removed doesn't vote, so one person
-- could remove the other alone. Now a removal can't be proposed with fewer
-- than 3 members, and one that passes after the club shrank below 3 fails.
--
-- Safe to run more than once.

create or replace function public.propose_removal(club uuid, member uuid, note text default '', prices jsonb default '{}'::jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  c public.clubs;
  lim text;
  today int;
  pid uuid;
begin
  if not public.is_member(club) then raise exception 'you''re not in this club'; end if;
  if member = uid then raise exception 'to leave, use Leave club'; end if;
  if not exists (select 1 from public.club_members m where m.club_id = club and m.user_id = member and m.left_at is null) then
    raise exception 'they''re not in this club';
  end if;
  if (select count(*) from public.club_members m where m.club_id = club and m.left_at is null) < 3 then
    raise exception 'a club needs at least 3 members to remove someone';
  end if;
  if exists (select 1 from public.proposals p where p.club_id = club and p.kind = 'remove' and p.target = member and p.status = 'open') then
    raise exception 'there''s already a vote to remove them';
  end if;
  select * into c from public.clubs where id = club;
  lim := public.club_rule(c.settings, 'club.proposalLimit', 'none');
  if lim ~ '^\d-day$' then
    select count(*) into today from public.proposals p
      where p.club_id = club and p.proposer = uid and p.kind <> 'join' and p.created_at >= date_trunc('day', now() at time zone 'America/New_York') at time zone 'America/New_York';
    if today >= left(lim, 1)::int then raise exception 'you''ve hit the club''s proposal limit for today'; end if;
  end if;
  insert into public.proposals (club_id, proposer, kind, target, note, closes_at)
    values (club, uid, 'remove', member, left(coalesce(note, ''), 500), now() + public.voting_time(c.settings))
    returning id into pid;
  insert into public.votes (proposal_id, user_id, choice) values (pid, uid, 'yes');
  perform public.club_say(club, uid, 'proposal', '', pid);
  perform public.settle(pid, prices);
  return pid;
end $$;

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
  reserve numeric;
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
      reserve := coalesce(nullif(public.club_rule(c.settings, 'club.cashMaintenance', '15'), '')::numeric, 15) / 100;
      if p.action = 'Buy' and cost > c.cash_cents - round(reserve * public.club_value(c.id, prices)) then
        why := 'not enough club cash by the time it passed';
      elsif p.action = 'Sell' and p.shares > held + 0.000001 then
        why := 'the club no longer owns that many shares';
      else
        insert into public.trades (club_id, symbol, shares, price_cents, proposal_id)
          values (p.club_id, p.symbol, case when p.action = 'Buy' then p.shares else -p.shares end, px, pid);
        update public.clubs set cash_cents = cash_cents - cost where id = c.id;
        perform public.club_say(c.id, p.proposer, 'trade',
          'Club ' || case when p.action = 'Buy' then 'bought ' else 'sold ' end || trim(to_char(p.shares, 'FM999999990.######')) || ' ' || p.symbol || ' at ' || public.usd(px), pid);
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
