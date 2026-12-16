-- Cactus: trades, clubs, join requests and votes on the server.
--
-- Every change to money goes through a function here, inside one
-- transaction, so two taps at once can't spend the same cash twice.
--
-- Prices: until the live price feed exists, the app sends the price it
-- shows (Finnhub, as on screen) with each request, as `price_cents` or as
-- `prices` ({"AAPL": 32768, ...} in cents). The order worker replaces this
-- later with the next real trade.
--
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- Each member's part of the club, 0-1. Members' stakes add up to 1.
alter table public.club_members add column if not exists stake numeric not null default 0;

-- Money into and out of a club that isn't a trade: the starting cash, a new
-- member's buy-in, and what a leaving member takes out.
create table if not exists public.club_flows (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('start', 'join', 'leave')),
  -- Positive into the club, negative out of it.
  amount_cents bigint not null,
  at timestamptz not null default now()
);
create index if not exists club_flows_club on public.club_flows (club_id, at);
create index if not exists club_flows_user on public.club_flows (user_id, at);

-- Why a passed proposal couldn't be carried out (e.g. not enough cash by then).
alter table public.proposals add column if not exists result text;
-- The price a passed trade filled at.
alter table public.proposals add column if not exists filled_price_cents bigint;

alter table public.club_flows enable row level security;
drop policy if exists "club_flows own or members" on public.club_flows;
create policy "club_flows own or members" on public.club_flows for select to authenticated
  using (user_id = auth.uid() or public.is_member(club_id));
grant select on public.club_flows to authenticated;

-- Former members still see the club's name (for "Back from ..." in their
-- activity), but nothing else about it.
create or replace function public.was_member(club uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.club_members m where m.club_id = club and m.user_id = auth.uid())
$$;
grant execute on function public.was_member(uuid) to authenticated;
drop policy if exists "clubs members" on public.clubs;
create policy "clubs members" on public.clubs for select to authenticated using (public.was_member(id));

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.club_rule(s jsonb, k text, dflt text) returns text
language sql immutable as $$ select coalesce(nullif(s ->> k, ''), dflt) $$;

-- How long a vote stays open ("30m", "2h", or custom "h:mm").
create or replace function public.voting_time(s jsonb) returns interval
language plpgsql immutable as $$
declare
  v text := public.club_rule(s, 'club.votingTime', '30m');
  c text := coalesce(s ->> 'club.votingTime.custom', '1:00');
  m text[];
begin
  if v = 'custom' then
    return make_interval(mins => greatest(1, coalesce(nullif(split_part(c, ':', 1), '')::int, 0) * 60 + coalesce(nullif(split_part(c, ':', 2), '')::int, 0)));
  end if;
  m := regexp_match(v, '^(\d+)(m|h)$');
  if m is null then return interval '30 minutes'; end if;
  return case when m[2] = 'h' then make_interval(hours => m[1]::int) else make_interval(mins => m[1]::int) end;
end $$;

-- Yes votes reach the bar ("75", "majority", "unanimous").
create or replace function public.meets_bar(yes numeric, no numeric, bar text) returns boolean
language sql immutable as $$
  select case
    when yes + no <= 0 or yes <= 0 then false
    when bar = 'unanimous' then no = 0
    when bar = 'majority' then yes * 2 > yes + no
    else yes / (yes + no) >= coalesce(nullif(bar, '')::numeric, 75) / 100 - 1e-9
  end
$$;

-- The least stake a member needs to vote, from "Stake to vote".
create or replace function public.min_stake(s jsonb, members int) returns numeric
language sql immutable as $$
  select (1.0 / greatest(1, members)) * case public.club_rule(s, 'club.stakeToVote', 'n-over-3')
    when '0' then 0 when 'n-over-2' then 0.5 when 'n-over-4' then 0.25 else 1.0 / 3 end
$$;

-- A club's holdings: shares of each stock, from its trades.
create or replace function public.club_holdings(club uuid) returns table (symbol text, shares numeric)
language sql stable security definer set search_path = public as $$
  select t.symbol, sum(t.shares) from public.trades t where t.club_id = club group by t.symbol having sum(t.shares) > 0.000001
$$;

-- Cents for a symbol from the prices the app sent; an error if it's missing.
create or replace function public.price_of(prices jsonb, sym text) returns bigint
language plpgsql immutable as $$
declare p bigint := (prices ->> sym)::bigint;
begin
  if p is null or p <= 0 then raise exception 'missing price for %', sym; end if;
  return p;
end $$;

-- What a club is worth: its cash plus its holdings at the given prices.
create or replace function public.club_value(club uuid, prices jsonb) returns bigint
language sql stable security definer set search_path = public as $$
  select c.cash_cents + coalesce((select sum(round(h.shares * public.price_of(prices, h.symbol)))::bigint from public.club_holdings(club) h), 0)
  from public.clubs c where c.id = club
$$;

-- Posts a line into a club's chat (trade fills, joins, proposals).
create or replace function public.club_say(club uuid, who uuid, k text, txt text, prop uuid default null) returns void
language sql security definer set search_path = public as $$
  insert into public.messages (conversation_id, sender, kind, body, proposal_id)
  select c.id, who, k, txt, prop from public.conversations c where c.club_id = club
$$;

create or replace function public.name_of(uid uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select split_part(name, ' ', 1) from public.profiles where id = uid), 'Someone')
$$;

create or replace function public.usd(cents bigint) returns text
language sql immutable as $$ select '$' || to_char(cents / 100.0, 'FM999,999,990.00') $$;

-- ---------------------------------------------------------------------------
-- Your own account
-- ---------------------------------------------------------------------------

-- Buys (shares > 0) or sells (shares < 0) in your own account at the price shown.
create or replace function public.place_trade(symbol text, shares numeric, price_cents bigint) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  sym text := upper(trim(symbol));
  cost bigint := round(shares * price_cents);
  cash bigint;
  held numeric;
  id uuid;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if shares = 0 or price_cents <= 0 or sym !~ '^[A-Z0-9.\-]{1,12}$' then raise exception 'bad order'; end if;
  select a.cash_cents into cash from public.accounts a where a.user_id = uid for update;
  if shares > 0 and cost > cash then raise exception 'not enough buying power'; end if;
  if shares < 0 then
    select coalesce(sum(t.shares), 0) into held from public.trades t where t.user_id = uid and t.symbol = sym;
    if -shares > held + 0.000001 then raise exception 'you don''t own that many shares'; end if;
  end if;
  update public.accounts set cash_cents = cash_cents - cost, updated_at = now() where user_id = uid;
  insert into public.trades (user_id, symbol, shares, price_cents) values (uid, sym, shares, price_cents) returning trades.id into id;
  return id;
end $$;

-- ---------------------------------------------------------------------------
-- Clubs: start, look up by code, join, leave
-- ---------------------------------------------------------------------------

create or replace function public.create_club(name text, start_cents bigint, settings jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  base text := trim(both '-' from regexp_replace(lower(coalesce(name, '')), '[^a-z0-9]+', '-', 'g'));
  new_slug text;
  new_code text;
  club uuid;
  cash bigint;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if char_length(trim(coalesce(name, ''))) < 2 then raise exception 'name the club'; end if;
  if start_cents <= 0 then raise exception 'put in some cash'; end if;
  select a.cash_cents into cash from public.accounts a where a.user_id = uid for update;
  if start_cents > cash then raise exception 'not enough buying power'; end if;
  if char_length(base) < 2 then base := 'club'; end if;
  base := left(base, 40);
  loop
    new_slug := base || '-' || substr(md5(random()::text), 1, 4);
    exit when not exists (select 1 from public.clubs where slug = new_slug);
  end loop;
  loop
    -- 6 letters and numbers, leaving out ones that look alike (0/O, 1/I/L).
    select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1), '') into new_code from generate_series(1, 6);
    exit when not exists (select 1 from public.clubs where code = new_code);
  end loop;
  update public.accounts set cash_cents = cash_cents - start_cents, updated_at = now() where user_id = uid;
  insert into public.clubs (slug, name, code, created_by, start_cents, cash_cents, settings)
    values (new_slug, left(trim(name), 40), new_code, uid, start_cents, start_cents, coalesce(settings, '{}'::jsonb))
    returning id into club;
  insert into public.club_members (club_id, user_id, paid_in_cents, stake) values (club, uid, start_cents, 1);
  insert into public.club_flows (club_id, user_id, kind, amount_cents) values (club, uid, 'start', start_cents);
  insert into public.conversations (kind, club_id) values ('club', club);
  perform public.club_say(club, uid, 'trade', public.name_of(uid) || ' started the club with ' || public.usd(start_cents));
  return jsonb_build_object('slug', new_slug, 'code', new_code);
end $$;

-- What you see before joining by code: name, members, cash, holdings, rules.
create or replace function public.club_preview(code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'slug', c.slug, 'name', c.name, 'cash_cents', c.cash_cents, 'settings', c.settings,
    'member', exists (select 1 from public.club_members m where m.club_id = c.id and m.user_id = auth.uid() and m.left_at is null),
    'pending', exists (select 1 from public.proposals p where p.club_id = c.id and p.proposer = auth.uid() and p.kind = 'join' and p.status = 'open'),
    'members', coalesce((select jsonb_agg(public.name_of(m.user_id) order by m.joined_at) from public.club_members m where m.club_id = c.id and m.left_at is null), '[]'::jsonb),
    'holdings', coalesce((select jsonb_agg(jsonb_build_object('symbol', h.symbol, 'shares', h.shares)) from public.club_holdings(c.id) h), '[]'::jsonb)
  )
  from public.clubs c where c.code = upper(trim(club_preview.code))
$$;

-- Asks to join with an amount. Open clubs let you in now; otherwise members
-- vote and your money is held until they decide.
create or replace function public.request_join(code text, amount_cents bigint, prices jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  c public.clubs;
  cash bigint;
  pid uuid;
  st text;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into c from public.clubs where clubs.code = upper(trim(request_join.code)) for update;
  if not found then raise exception 'no club with that code'; end if;
  if exists (select 1 from public.club_members m where m.club_id = c.id and m.user_id = uid and m.left_at is null) then raise exception 'you''re already in this club'; end if;
  if exists (select 1 from public.proposals p where p.club_id = c.id and p.proposer = uid and p.kind = 'join' and p.status = 'open') then raise exception 'your request is already waiting'; end if;
  if amount_cents <= 0 then raise exception 'put in some cash'; end if;
  select a.cash_cents into cash from public.accounts a where a.user_id = uid for update;
  if amount_cents > cash then raise exception 'not enough buying power'; end if;
  -- Held now; it goes into the club when you're approved, or back if not.
  update public.accounts set cash_cents = cash_cents - amount_cents, updated_at = now() where user_id = uid;
  insert into public.proposals (club_id, proposer, kind, amount_cents, note, closes_at)
    values (c.id, uid, 'join', amount_cents, '', now() + public.voting_time(c.settings)) returning id into pid;
  if public.club_rule(c.settings, 'club.visibility', 'public-request') = 'public-open' then
    perform public.execute_join(pid, prices);
    update public.proposals set status = 'passed', decided_at = now() where id = pid;
    st := 'joined';
  else
    perform public.club_say(c.id, uid, 'proposal', public.name_of(uid) || ' asked to join with ' || public.usd(amount_cents), pid);
    st := 'pending';
  end if;
  return jsonb_build_object('status', st, 'slug', c.slug, 'proposal', pid);
end $$;

-- Lets an approved member in: their money goes into club cash and everyone's
-- stake shrinks in proportion, so the new member owns what they paid for.
create or replace function public.execute_join(pid uuid, prices jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  p public.proposals;
  v bigint;
  a bigint;
begin
  select * into p from public.proposals where id = pid;
  a := p.amount_cents;
  v := public.club_value(p.club_id, prices);
  update public.club_members set stake = stake * v / (v + a) where club_id = p.club_id and left_at is null;
  insert into public.club_members (club_id, user_id, paid_in_cents, stake, joined_at, left_at)
    values (p.club_id, p.proposer, a, a::numeric / (v + a), now(), null)
    on conflict (club_id, user_id) do update set paid_in_cents = excluded.paid_in_cents, stake = excluded.stake, joined_at = now(), left_at = null;
  update public.clubs set cash_cents = cash_cents + a where id = p.club_id;
  insert into public.club_flows (club_id, user_id, kind, amount_cents) values (p.club_id, p.proposer, 'join', a);
  perform public.club_say(p.club_id, p.proposer, 'trade', public.name_of(p.proposer) || ' joined with ' || public.usd(a));
end $$;

-- Withdraws your join request; your money comes back.
create or replace function public.cancel_join(pid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare p public.proposals;
begin
  select * into p from public.proposals where id = pid and proposer = auth.uid() and kind = 'join' for update;
  if not found or p.status <> 'open' then return; end if;
  update public.proposals set status = 'canceled', decided_at = now() where id = pid;
  update public.accounts set cash_cents = cash_cents + p.amount_cents, updated_at = now() where user_id = p.proposer;
end $$;

-- Leaving: you get your stake of every stock (sold at the price shown) plus
-- the same part of club cash. Everyone else keeps the same share of what's left.
create or replace function public.leave_club(club uuid, prices jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  me public.club_members;
  c public.clubs;
  h record;
  sell numeric;
  proceeds bigint := 0;
  cash_part bigint;
  px bigint;
begin
  select * into c from public.clubs where id = club for update;
  select * into me from public.club_members m where m.club_id = club and m.user_id = uid and m.left_at is null for update;
  if not found then raise exception 'you''re not in this club'; end if;
  for h in select * from public.club_holdings(club) loop
    sell := round(h.shares * me.stake, 6);
    if sell > 0 then
      px := public.price_of(prices, h.symbol);
      insert into public.trades (club_id, symbol, shares, price_cents) values (club, h.symbol, -sell, px);
      proceeds := proceeds + round(sell * px);
    end if;
  end loop;
  cash_part := round(c.cash_cents * me.stake);
  update public.clubs set cash_cents = cash_cents - cash_part where id = club;
  update public.club_members set left_at = now(), stake = 0 where club_id = club and user_id = uid;
  if me.stake < 1 then
    update public.club_members set stake = stake / (1 - me.stake) where club_id = club and left_at is null;
  end if;
  update public.accounts set cash_cents = cash_cents + cash_part + proceeds, updated_at = now() where user_id = uid;
  insert into public.club_flows (club_id, user_id, kind, amount_cents) values (club, uid, 'leave', -(cash_part + proceeds));
  -- Your open trade ideas and votes go with you.
  update public.proposals set status = 'canceled', decided_at = now() where club_id = club and proposer = uid and status = 'open';
  delete from public.votes v using public.proposals p where v.proposal_id = p.id and p.club_id = club and p.status = 'open' and v.user_id = uid;
  perform public.club_say(club, uid, 'trade', public.name_of(uid) || ' left the club and took ' || public.usd(cash_part + proceeds));
  return cash_part + proceeds;
end $$;

-- ---------------------------------------------------------------------------
-- Proposals and votes
-- ---------------------------------------------------------------------------

-- Counts a proposal under its club's rules right now.
create or replace function public.count_votes(pid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p public.proposals;
  s jsonb;
  n int;
  mn numeric;
  voters int;
  y numeric := 0;
  no_ numeric := 0;
  sk numeric := 0;
  lft int;
  bar text;
  ab text;
  res boolean;
  a boolean; b boolean; c boolean;
begin
  select * into p from public.proposals where id = pid;
  select cl.settings into s from public.clubs cl where cl.id = p.club_id;
  select count(*) into n from public.club_members m where m.club_id = p.club_id and m.left_at is null;
  mn := public.min_stake(s, n);
  select count(*) into voters from public.club_members m where m.club_id = p.club_id and m.left_at is null and m.stake + 1e-9 >= mn;
  select count(*) filter (where v.choice = 'yes'), count(*) filter (where v.choice = 'no'), count(*) filter (where v.choice = 'skip')
    into y, no_, sk
    from public.votes v join public.club_members m on m.club_id = p.club_id and m.user_id = v.user_id and m.left_at is null and m.stake + 1e-9 >= mn
    where v.proposal_id = pid;
  lft := greatest(0, voters - (y + no_ + sk)::int);
  bar := case when p.kind in ('setting', 'join') and public.club_rule(s, 'club.bigDecisions', 'match-proposal') = 'unanimous' then 'unanimous'
              else public.club_rule(s, 'club.approval', '75') end;
  ab := public.club_rule(s, 'club.abstains', 'removed');
  -- outcome(yes, no, skipped) with skips counted per the club's rule
  if lft = 0 then
    res := public.meets_bar(y + case when ab = 'yes' then sk else 0 end, no_ + case when ab = 'no' then sk else 0 end, bar);
  elsif public.club_rule(s, 'club.endEarly', 'on') <> 'off' then
    a := public.meets_bar(y + lft + case when ab = 'yes' then sk else 0 end, no_ + case when ab = 'no' then sk else 0 end, bar);
    b := public.meets_bar(y + case when ab = 'yes' then sk else 0 end, no_ + lft + case when ab = 'no' then sk else 0 end, bar);
    c := public.meets_bar(y + case when ab = 'yes' then sk + lft else 0 end, no_ + case when ab = 'no' then sk + lft else 0 end, bar);
    res := case when a = b and b = c then a else null end;
  end if;
  -- Time's up: anyone who hasn't voted counts as skipped.
  if res is null and now() >= p.closes_at then
    sk := sk + lft;
    res := public.meets_bar(y + case when ab = 'yes' then sk else 0 end, no_ + case when ab = 'no' then sk else 0 end, bar);
  end if;
  return jsonb_build_object('yes', y, 'no', no_, 'skipped', sk, 'left', lft, 'voters', voters, 'bar', bar,
    'status', case when res is null then 'open' when res then 'passed' else 'failed' end);
end $$;

-- Decides a proposal if its votes (or the clock) say so, and carries it out.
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

-- Proposes a trade or a rule change. Proposing counts as your yes.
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
    if action = 'Buy' and round(shares * price_cents) > c.cash_cents then raise exception 'that''s more than the club''s cash'; end if;
    if action = 'Sell' then
      select coalesce(sum(t.shares), 0) into held from public.trades t where t.club_id = club and t.symbol = sym;
      if shares > held + 0.000001 then raise exception 'the club doesn''t own that many shares'; end if;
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

-- Votes yes, no or skip (you can change it until the vote closes).
create or replace function public.cast_vote(pid uuid, choice text, prices jsonb default '{}'::jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare p public.proposals;
begin
  if choice not in ('yes', 'no', 'skip') then raise exception 'bad vote'; end if;
  select * into p from public.proposals where id = pid;
  if not found or not public.is_member(p.club_id) then raise exception 'you''re not in this club'; end if;
  if p.status <> 'open' or now() >= p.closes_at then return public.settle(pid, prices); end if;
  insert into public.votes (proposal_id, user_id, choice) values (pid, auth.uid(), choice)
    on conflict (proposal_id, user_id) do update set choice = excluded.choice, at = now();
  return public.settle(pid, prices);
end $$;

-- Takes back your own proposal, when the club's Canceling rule allows it.
create or replace function public.cancel_proposal(pid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  p public.proposals;
  rule text;
begin
  select * into p from public.proposals where id = pid and proposer = auth.uid() for update;
  if not found or p.status <> 'open' then return; end if;
  select public.club_rule(settings, 'club.cancellation', 'none') into rule from public.clubs where id = p.club_id;
  if rule = 'none' then raise exception 'this club doesn''t allow canceling'; end if;
  if rule = 'no-votes' and exists (select 1 from public.votes v where v.proposal_id = pid and v.user_id <> auth.uid()) then
    raise exception 'someone already voted';
  end if;
  update public.proposals set status = 'canceled', decided_at = now() where id = pid;
end $$;

-- Club chat: members can post messages and shared posts (other kinds come from the functions above).
-- (The "messages send" policy in 0001 already covers this.)

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------

do $$
declare f text;
begin
  foreach f in array array[
    'public.place_trade(text, numeric, bigint)',
    'public.create_club(text, bigint, jsonb)',
    'public.club_preview(text)',
    'public.request_join(text, bigint, jsonb)',
    'public.cancel_join(uuid)',
    'public.leave_club(uuid, jsonb)',
    'public.count_votes(uuid)',
    'public.settle(uuid, jsonb)',
    'public.propose(uuid, text, text, text, numeric, bigint, jsonb, text, jsonb)',
    'public.cast_vote(uuid, text, jsonb)',
    'public.cancel_proposal(uuid)'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  -- Internal steps: only the functions above may run these.
  foreach f in array array[
    'public.execute_join(uuid, jsonb)',
    'public.club_say(uuid, uuid, text, text, uuid)',
    'public.club_holdings(uuid)',
    'public.club_value(uuid, jsonb)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
end $$;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'club_flows') then
    alter publication supabase_realtime add table public.club_flows;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'clubs') then
    alter publication supabase_realtime add table public.clubs;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'accounts') then
    alter publication supabase_realtime add table public.accounts;
  end if;
end $$;
