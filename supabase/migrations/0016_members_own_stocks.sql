-- Cactus: members own their stocks (Dec 23).
--
-- 1. Leaving a club (or being removed) no longer sells anything. Your part of
--    each stock moves into your own account, fractions included, and your part
--    of the cash goes to your buying power.
-- 2. New: withdraw any amount and stay in the club. That part of each stock and
--    of the cash moves to you, and your stake shrinks to match. One a day in
--    each club. The club chat says you did, not how much.
-- 3. Chat lines, alerts and errors no longer say the club buys or owns stock.
--
-- One paste. If any step fails, nothing is saved. Safe to run again.
begin;

-- Set when shares moved from a club to a member's own account rather than
-- being bought or sold: on the club's row (out) and the member's row (in).
alter table public.trades add column if not exists moved_club uuid references public.clubs (id) on delete set null;

-- Money rows can now also be a withdrawal.
alter table public.club_flows drop constraint if exists club_flows_kind_check;
alter table public.club_flows add constraint club_flows_kind_check check (kind in ('start', 'join', 'leave', 'withdraw'));

-- ---------------------------------------------------------------------------
-- Withdrawing, leaving, or being removed
-- ---------------------------------------------------------------------------

-- Moves a part (0-1) of everything in the club to one member's own account:
-- that part of each stock, fractions included, and of the cash. The price only
-- records what the shares were worth, so charts don't jump. Stakes are the
-- caller's job.
create or replace function public.move_out(club uuid, uid uuid, part numeric, flow text, prices jsonb, want bigint default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  h record;
  n numeric;
  px bigint;
  worth bigint := 0;
  stocks boolean := false;
  cash_part bigint;
begin
  for h in select * from public.club_holdings(club) loop
    n := round(h.shares * part, 6);
    if n > 0 then
      px := public.price_of(prices, h.symbol);
      insert into public.trades (club_id, symbol, shares, price_cents, moved_club) values (club, h.symbol, -n, px, club);
      insert into public.trades (user_id, symbol, shares, price_cents, moved_club) values (uid, h.symbol, n, px, club);
      worth := worth + round(n * px);
      stocks := true;
    end if;
  end loop;
  -- With an exact amount asked for, the cash makes up the rounding.
  select case when want is null then round(c.cash_cents * part) else least(c.cash_cents, greatest(0, want - worth)) end
    into cash_part from public.clubs c where c.id = club;
  update public.clubs set cash_cents = cash_cents - cash_part where id = club;
  update public.accounts set cash_cents = cash_cents + cash_part, updated_at = now() where user_id = uid;
  insert into public.club_flows (club_id, user_id, kind, amount_cents) values (club, uid, flow, -(cash_part + worth));
  return jsonb_build_object('stocks', stocks, 'cash', cash_part, 'total', cash_part + worth);
end $$;

-- Leaving, or being removed: all of it. Everyone else keeps the same share of
-- what's left.
create or replace function public.pay_out(club uuid, uid uuid, prices jsonb, removed boolean default false) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  me public.club_members;
  m jsonb;
begin
  perform 1 from public.clubs where id = club for update;
  select * into me from public.club_members x where x.club_id = club and x.user_id = uid and x.left_at is null for update;
  if not found then raise exception 'not in this club'; end if;
  m := public.move_out(club, uid, me.stake, 'leave', prices);
  update public.club_members set left_at = now(), stake = 0 where club_id = club and user_id = uid;
  if me.stake < 1 then
    update public.club_members set stake = stake / (1 - me.stake) where club_id = club and left_at is null;
  end if;
  -- Their open proposals and votes go with them, and so does any vote to
  -- remove them (unless that vote is what's paying them out now).
  update public.proposals set status = 'canceled', decided_at = now()
    where club_id = club and status = 'open' and (proposer = uid or (not removed and kind = 'remove' and target = uid));
  delete from public.votes v using public.proposals p where v.proposal_id = p.id and p.club_id = club and p.status = 'open' and v.user_id = uid;
  perform public.club_say(club, uid, 'trade', public.name_of(uid)
    || case when removed then ' was removed and got ' else ' left the club with ' end
    || case when (m ->> 'stocks')::boolean then 'their stocks and cash' else 'their cash' end);
  return (m ->> 'total')::bigint;
end $$;

-- Taking out part of your money and staying in the club. Your stake shrinks to
-- match, and what everyone else has stays worth the same.
create or replace function public.withdraw(club uuid, amount_cents bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  me public.club_members;
  v bigint;
  part numeric;
  m jsonb;
begin
  if amount_cents is null or amount_cents < 1 then raise exception 'type an amount'; end if;
  perform 1 from public.clubs where id = club for update;
  select * into me from public.club_members x where x.club_id = club and x.user_id = uid and x.left_at is null for update;
  if not found then raise exception 'you''re not in this club'; end if;
  -- One a day in each club (New York time). Leaving always works, so nobody is stuck.
  if exists (select 1 from public.club_flows f where f.club_id = club and f.user_id = uid and f.kind = 'withdraw'
      and f.at >= date_trunc('day', now() at time zone 'America/New_York') at time zone 'America/New_York') then
    raise exception 'you already withdrew from this club today. Try again tomorrow, or leave the club to take out everything';
  end if;
  v := public.club_value(club, '{}'::jsonb);
  if amount_cents >= round(v * me.stake) then
    raise exception 'you have % in this club. To take out all of it, leave the club', public.usd(round(v * me.stake)::bigint);
  end if;
  part := amount_cents::numeric / v;
  m := public.move_out(club, uid, part, 'withdraw', '{}'::jsonb, amount_cents);
  if (m ->> 'total')::bigint <= 0 then raise exception 'that''s too small to move'; end if;
  update public.club_members set stake = (stake - case when user_id = uid then part else 0 end) / (1 - part)
    where club_id = club and left_at is null;
  perform public.club_say(club, uid, 'trade', public.name_of(uid) || ' moved some of their money to their own portfolio');
  return (m ->> 'total')::bigint;
end $$;

revoke execute on function public.move_out(uuid, uuid, numeric, text, jsonb, bigint) from public, anon, authenticated;
revoke execute on function public.pay_out(uuid, uuid, jsonb, boolean) from public, anon, authenticated;
revoke execute on function public.withdraw(uuid, bigint) from public, anon;
grant execute on function public.withdraw(uuid, bigint) to authenticated;

-- ---------------------------------------------------------------------------
-- Wording
-- ---------------------------------------------------------------------------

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

create or replace function public.propose(
  club uuid, kind text, action text default null, symbol text default null, shares numeric default null,
  price_cents bigint default null, change jsonb default null, note text default '', prices jsonb default '{}'::jsonb
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  c public.clubs;
  lim text;
  today int;
  held numeric;
  pid uuid;
  sym text := upper(trim(coalesce(symbol, '')));
begin
  if not public.is_member(club) then raise exception 'you''re not in this club'; end if;
  select * into c from public.clubs where id = club;
  if kind not in ('trade', 'setting') then raise exception 'bad proposal'; end if;
  lim := public.club_rule(c.settings, 'club.proposalLimit', 'none');
  if lim ~ '^\d-day$' then
    select count(*) into today from public.proposals p
      where p.club_id = club and p.proposer = uid and p.kind <> 'join' and p.created_at >= date_trunc('day', now() at time zone 'America/New_York') at time zone 'America/New_York';
    if today >= left(lim, 1)::int then raise exception 'you''ve hit the club''s proposal limit for today'; end if;
  end if;
  if kind = 'trade' then
    if action not in ('Buy', 'Sell') or coalesce(shares, 0) <= 0 or coalesce(price_cents, 0) <= 0 or sym !~ '^[A-Z0-9.\-]{1,12}$' then raise exception 'bad trade'; end if;
    if action = 'Buy' and round(shares * price_cents) > c.cash_cents then raise exception 'that''s more than the cash ready to invest'; end if;
    if action = 'Sell' then
      select coalesce(sum(t.shares), 0) into held from public.trades t where t.club_id = club and t.symbol = sym;
      if shares > held + 0.000001 then raise exception 'the club portfolio doesn''t have that many shares'; end if;
    end if;
  else
    if change ->> 'settingId' is null or change ->> 'value' is null then raise exception 'bad rule change'; end if;
    if coalesce(c.settings ->> (change ->> 'settingId'), '') = change ->> 'value' and not (change ? 'custom') then raise exception 'that''s already the rule'; end if;
  end if;
  insert into public.proposals (club_id, proposer, kind, action, symbol, shares, price_cents, change, note, closes_at)
    values (club, uid, kind, case when kind = 'trade' then action end, nullif(sym, ''), shares, price_cents, change, left(coalesce(note, ''), 500), now() + public.voting_time(c.settings))
    returning id into pid;
  insert into public.votes (proposal_id, user_id, choice) values (pid, uid, 'yes');
  perform public.club_say(club, uid, 'proposal', '', pid);
  -- A one-person club (or a rule that's already met) decides right away.
  perform public.settle(pid, prices);
  return pid;
end $$;

-- Share counts show fractions in full (2.5, not 3).
create or replace function public.proposal_words(p public.proposals) returns text
language sql stable security definer set search_path = public as $$
  select case p.kind
    when 'trade' then case when p.action = 'Buy' then 'buying ' else 'selling ' end || trim_scale(p.shares)::text || ' ' || p.symbol || ' in'
    when 'setting' then 'changing ' || coalesce(p.change ->> 'label', 'a rule') || ' to ' || coalesce(p.change ->> 'to', p.change ->> 'value') || ' in'
    when 'remove' then 'removing ' || public.name_of(p.target) || ' from'
    else 'letting ' || public.name_of(p.proposer) || ' join'
  end
  || ' ' || coalesce((select name from public.clubs where id = p.club_id), 'the club')
$$;

create or replace function public.on_proposal_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  c public.clubs;
  m record;
  href text;
  words text := public.proposal_words(new);
begin
  select * into c from public.clubs where id = new.club_id;
  href := '/messages/' || c.slug;
  if tg_op = 'INSERT' then
    -- Open clubs let people in right away: nothing to vote on.
    if new.status <> 'open' or (new.kind = 'join' and public.club_rule(c.settings, 'club.visibility', 'public-request') = 'public-open') then
      return new;
    end if;
    for m in select user_id from public.club_members where club_id = new.club_id and left_at is null and user_id <> new.proposer loop
      perform public.notify(m.user_id, 'vote',
        case
          when new.kind = 'join' then public.name_of(new.proposer) || ' asked to join ' || c.name || ' with ' || public.usd(new.amount_cents) || '. Vote now.'
          when new.kind = 'remove' and m.user_id = new.target then public.name_of(new.proposer) || ' proposed removing you from ' || c.name || '.'
          else public.name_of(new.proposer) || ' proposed ' || words || '. Vote now.'
        end, href);
    end loop;
  elsif old.status = 'open' and new.status in ('passed', 'failed') then
    for m in select user_id from public.club_members where club_id = new.club_id and (left_at is null or user_id = new.target) loop
      continue when new.kind = 'join' and m.user_id = new.proposer;
      if new.kind = 'trade' and new.status = 'passed' then
        perform public.notify(m.user_id, 'order',
          'Vote passed in ' || c.name || ': ' || case when new.action = 'Buy' then 'bought ' else 'sold ' end || trim_scale(new.shares)::text || ' ' || new.symbol
          || ' at ' || public.usd(new.filled_price_cents) || '.', href);
      elsif new.kind = 'remove' and m.user_id = new.target then
        if new.status = 'passed' then
          perform public.notify(m.user_id, 'result', 'You were removed from ' || c.name || '. Your stocks and cash are in your account.', '/individual');
        end if;
      elsif new.kind = 'join' then
        perform public.notify(m.user_id, 'result',
          public.name_of(new.proposer) || case when new.status = 'passed' then ' joined ' || c.name || '.' else '''s request to join ' || c.name || ' didn''t pass.' end, href);
      else
        perform public.notify(m.user_id, 'result',
          upper(left(words, 1)) || substr(words, 2) || case when new.status = 'passed' then ' passed.' else ' didn''t pass' || coalesce(': ' || new.result, '') || '.' end, href);
      end if;
    end loop;
    if new.kind = 'join' then
      perform public.notify(new.proposer, 'result',
        case when new.status = 'passed' and public.club_rule(c.settings, 'club.visibility', 'public-request') = 'public-open' then 'You joined ' || c.name || '.'
             when new.status = 'passed' then 'You''re in! ' || c.name || ' approved your request to join.'
             else c.name || ' didn''t approve your request to join. Your ' || public.usd(new.amount_cents) || ' is back in your account.' end,
        case when new.status = 'passed' then '/clubs/' || c.slug else '/clubs' end);
    end if;
  end if;
  return new;
end $$;

-- Your own trades. Shares that moved in from a club aren't a purchase.
create or replace function public.on_trade() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.user_id is not null and new.moved_club is null then
    perform public.notify(new.user_id, 'order',
      case when new.shares > 0 then 'Bought ' else 'Sold ' end || trim_scale(abs(new.shares))::text || ' ' || new.symbol
      || ' at ' || public.usd(new.price_cents) || '.', '/stocks/' || new.symbol);
  end if;
  return new;
end $$;

-- What came back from a club: a withdrawal, leaving, or being removed.
create or replace function public.on_club_flow() returns trigger
language plpgsql security definer set search_path = public as $$
declare n text := (select name from public.clubs where id = new.club_id);
begin
  if new.kind = 'leave' then
    perform public.notify(new.user_id, 'money',
      case when exists (select 1 from public.trades t where t.user_id = new.user_id and t.moved_club = new.club_id and t.at = new.at)
        then 'Your stocks and cash from ' || n || ' (' || public.usd(-new.amount_cents) || ') are in your account.'
        else public.usd(-new.amount_cents) || ' from ' || n || ' is back in your account.' end, '/individual');
  elsif new.kind = 'withdraw' then
    perform public.notify(new.user_id, 'money', public.usd(-new.amount_cents) || ' from ' || n || ' moved to your own portfolio.', '/individual');
  end if;
  return new;
end $$;

-- Trade lines already in club chats.
update public.messages set body = regexp_replace(body, '^Club (bought|sold) ', 'Vote passed: \1 ')
  where kind = 'trade' and body ~ '^Club (bought|sold) ';

notify pgrst, 'reload schema';
commit;
