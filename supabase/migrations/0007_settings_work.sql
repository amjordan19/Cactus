-- Cactus: the club and personal settings that were saved but did nothing.
--
--   1. Away mode: members set away hours (at least 12 hours ahead). While
--      you're away, a vote doesn't wait on you: you aren't counted as a voter
--      unless you vote anyway.
--   2. Privacy: public clubs can be found in a list; private ones only by code.
--   3. Removing a member: a proposal decided by the "Big decisions" rule. The
--      member being removed doesn't vote, and is paid out like leaving.
--   4. Notifications: votes, results, orders, money and chat messages.
--
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- 1. Away mode
-- ---------------------------------------------------------------------------

create table if not exists public.away_times (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists away_times_user on public.away_times (user_id, starts_at);

-- True when the signed-in person and `other` are in a club together now.
create or replace function public.shares_club(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.club_members a join public.club_members b on b.club_id = a.club_id
    where a.user_id = auth.uid() and a.left_at is null and b.user_id = other and b.left_at is null
  )
$$;

alter table public.away_times enable row level security;
drop policy if exists "away_times own or clubmates" on public.away_times;
create policy "away_times own or clubmates" on public.away_times for select to authenticated
  using (user_id = auth.uid() or public.shares_club(user_id));
grant select on public.away_times to authenticated;

-- True when the member is away at any point between the two times.
create or replace function public.away_between(uid uuid, t0 timestamptz, t1 timestamptz) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.away_times a where a.user_id = uid and a.starts_at < t1 and a.ends_at > t0)
$$;

-- Sets away hours. They must start at least 12 hours from now.
create or replace function public.set_away(starts_at timestamptz, ends_at timestamptz) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  id uuid;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if starts_at is null or ends_at is null or ends_at <= starts_at then raise exception 'the end has to be after the start'; end if;
  if starts_at < now() + interval '12 hours' - interval '2 minutes' then raise exception 'away hours have to start at least 12 hours from now'; end if;
  if ends_at > starts_at + interval '30 days' then raise exception 'away hours can be at most 30 days long'; end if;
  if (select count(*) from public.away_times a where a.user_id = uid and a.ends_at > now()) >= 10 then
    raise exception 'you already have 10 away times set';
  end if;
  insert into public.away_times (user_id, starts_at, ends_at) values (uid, set_away.starts_at, set_away.ends_at) returning away_times.id into id;
  return id;
end $$;

-- Removes away hours that haven't started, or ends ones that have.
create or replace function public.cancel_away(away uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.away_times a where a.id = away and a.user_id = auth.uid() and a.starts_at > now();
  update public.away_times a set ends_at = now() where a.id = away and a.user_id = auth.uid() and a.starts_at <= now() and a.ends_at > now();
end $$;

-- ---------------------------------------------------------------------------
-- 3. Removing a member (table changes first; counting below uses them)
-- ---------------------------------------------------------------------------

-- For a removal: the member the club is voting to remove.
alter table public.proposals add column if not exists target uuid references auth.users (id);
alter table public.proposals drop constraint if exists proposals_kind_check;
alter table public.proposals add constraint proposals_kind_check check (kind in ('trade', 'setting', 'join', 'remove'));

-- ---------------------------------------------------------------------------
-- Counting votes: away members and the member being removed don't count
-- ---------------------------------------------------------------------------

create or replace function public.count_votes(pid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  p public.proposals;
  s jsonb;
  n int;
  mn numeric;
  away_on boolean;
  who uuid[];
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
  away_on := public.club_rule(s, 'club.awayMode', 'on') <> 'off';
  -- Who this vote waits on: members with enough stake, not the member being
  -- removed, and not anyone away during the vote (unless they voted anyway).
  select coalesce(array_agg(m.user_id), '{}') into who
    from public.club_members m
    where m.club_id = p.club_id and m.left_at is null and m.stake + 1e-9 >= mn
      and m.user_id is distinct from p.target
      and not (away_on
        and not exists (select 1 from public.votes v where v.proposal_id = pid and v.user_id = m.user_id)
        and public.away_between(m.user_id, p.created_at, p.closes_at));
  voters := coalesce(array_length(who, 1), 0);
  select count(*) filter (where v.choice = 'yes'), count(*) filter (where v.choice = 'no'), count(*) filter (where v.choice = 'skip')
    into y, no_, sk
    from public.votes v where v.proposal_id = pid and v.user_id = any (who);
  lft := greatest(0, voters - (y + no_ + sk)::int);
  bar := case when p.kind in ('setting', 'join', 'remove') and public.club_rule(s, 'club.bigDecisions', 'match-proposal') = 'unanimous' then 'unanimous'
              else public.club_rule(s, 'club.approval', '75') end;
  ab := public.club_rule(s, 'club.abstains', 'removed');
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

-- ---------------------------------------------------------------------------
-- Paying a member out (leaving, or being removed)
-- ---------------------------------------------------------------------------

-- The member gets their stake of every stock (sold at the price shown) plus
-- the same part of club cash. Everyone else keeps the same share of what's left.
create or replace function public.pay_out(club uuid, uid uuid, prices jsonb, removed boolean default false) returns bigint
language plpgsql security definer set search_path = public as $$
declare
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
  if not found then raise exception 'not in this club'; end if;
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
  -- Their open proposals and votes go with them, and so does any vote to
  -- remove them (unless that vote is what's paying them out now).
  update public.proposals set status = 'canceled', decided_at = now()
    where club_id = club and status = 'open' and (proposer = uid or (not removed and kind = 'remove' and target = uid));
  delete from public.votes v using public.proposals p where v.proposal_id = p.id and p.club_id = club and p.status = 'open' and v.user_id = uid;
  perform public.club_say(club, uid, 'trade', public.name_of(uid)
    || case when removed then ' was removed from the club and paid out ' else ' left the club and took ' end
    || public.usd(cash_part + proceeds));
  return cash_part + proceeds;
end $$;

create or replace function public.leave_club(club uuid, prices jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.club_members m where m.club_id = club and m.user_id = auth.uid() and m.left_at is null) then
    raise exception 'you''re not in this club';
  end if;
  return public.pay_out(club, auth.uid(), prices, false);
end $$;

-- Proposes removing a member. Proposing counts as your yes.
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

-- Votes yes, no or skip (you can change it until the vote closes).
create or replace function public.cast_vote(pid uuid, choice text, prices jsonb default '{}'::jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare p public.proposals;
begin
  if choice not in ('yes', 'no', 'skip') then raise exception 'bad vote'; end if;
  select * into p from public.proposals where id = pid;
  if not found or not public.is_member(p.club_id) then raise exception 'you''re not in this club'; end if;
  if p.kind = 'remove' and p.target = auth.uid() then raise exception 'you don''t vote on your own removal'; end if;
  if p.status <> 'open' or now() >= p.closes_at then return public.settle(pid, prices); end if;
  insert into public.votes (proposal_id, user_id, choice) values (pid, auth.uid(), choice)
    on conflict (proposal_id, user_id) do update set choice = excluded.choice, at = now();
  return public.settle(pid, prices);
end $$;

-- ---------------------------------------------------------------------------
-- 2. Public clubs
-- ---------------------------------------------------------------------------

-- Clubs set to Public, newest first. Private clubs are only found by code.
create or replace function public.find_clubs() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x ->> 'created_at' desc), '[]'::jsonb) from (
    select jsonb_build_object(
      'slug', c.slug, 'name', c.name, 'code', c.code, 'created_at', c.created_at,
      'open', public.club_rule(c.settings, 'club.visibility', 'public-request') = 'public-open',
      'members', (select count(*) from public.club_members m where m.club_id = c.id and m.left_at is null),
      'member', exists (select 1 from public.club_members m where m.club_id = c.id and m.user_id = auth.uid() and m.left_at is null)
    ) as x
    from public.clubs c
    where public.club_rule(c.settings, 'club.visibility', 'public-request') in ('public-open', 'public-request')
      and exists (select 1 from public.club_members m where m.club_id = c.id and m.left_at is null)
    order by c.created_at desc
    limit 200
  ) q
$$;

-- ---------------------------------------------------------------------------
-- 4. Notifications
-- ---------------------------------------------------------------------------
-- Rows in public.notifications (from 0001): kind is one of
--   vote   - a proposal waiting for your vote
--   result - a vote was decided
--   order  - a trade filled (yours or your club's)
--   money  - money in or out
--   chat   - new chat messages (one per chat until you open it)
-- data holds { text, href }. The app hides kinds you've switched off.

create or replace function public.notify(uid uuid, k text, txt text, href text, conv text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if uid is null then return; end if;
  if conv is not null then
    -- One unread line per chat: the newest message replaces the last one.
    update public.notifications set data = jsonb_build_object('text', txt, 'href', href, 'conv', conv), at = now()
      where user_id = uid and kind = k and read_at is null and data ->> 'conv' = conv;
    if found then return; end if;
  end if;
  insert into public.notifications (user_id, kind, data)
    values (uid, k, jsonb_build_object('text', txt, 'href', href) || case when conv is null then '{}'::jsonb else jsonb_build_object('conv', conv) end);
end $$;

-- Plain words for what a proposal asks.
create or replace function public.proposal_words(p public.proposals) returns text
language sql stable security definer set search_path = public as $$
  select case p.kind
    when 'trade' then case when p.action = 'Buy' then 'buying ' else 'selling ' end || trim(to_char(p.shares, 'FM999999990.######')) || ' ' || p.symbol || ' in'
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
          c.name || ' ' || case when new.action = 'Buy' then 'bought ' else 'sold ' end || trim(to_char(new.shares, 'FM999999990.######')) || ' ' || new.symbol
          || ' at ' || public.usd(new.filled_price_cents) || '.', href);
      elsif new.kind = 'remove' and m.user_id = new.target then
        if new.status = 'passed' then
          perform public.notify(m.user_id, 'result', 'You were removed from ' || c.name || ' and paid out your share.', '/individual');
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

drop trigger if exists proposals_notify on public.proposals;
create trigger proposals_notify after insert or update of status on public.proposals
  for each row execute function public.on_proposal_change();

-- Your own trades.
create or replace function public.on_trade() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.user_id is not null then
    perform public.notify(new.user_id, 'order',
      case when new.shares > 0 then 'Bought ' else 'Sold ' end || trim(to_char(abs(new.shares), 'FM999999990.######')) || ' ' || new.symbol
      || ' at ' || public.usd(new.price_cents) || '.', '/stocks/' || new.symbol);
  end if;
  return new;
end $$;

drop trigger if exists trades_notify on public.trades;
create trigger trades_notify after insert on public.trades for each row execute function public.on_trade();

-- Paper money added with a code.
create or replace function public.on_redemption() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.notify(new.user_id, 'money', public.usd(new.amount_cents) || ' was added to your account.', '/individual');
  return new;
end $$;

drop trigger if exists redemptions_notify on public.redemptions;
create trigger redemptions_notify after insert on public.redemptions for each row execute function public.on_redemption();

-- Money back from a club you left (or were removed from).
create or replace function public.on_club_flow() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'leave' then
    perform public.notify(new.user_id, 'money',
      public.usd(-new.amount_cents) || ' from ' || (select name from public.clubs where id = new.club_id) || ' is back in your account.', '/individual');
  end if;
  return new;
end $$;

drop trigger if exists club_flows_notify on public.club_flows;
create trigger club_flows_notify after insert on public.club_flows for each row execute function public.on_club_flow();

-- Chat messages from people (not the club's own trade and vote lines).
create or replace function public.on_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  conv public.conversations;
  c public.clubs;
  m record;
  who text := public.name_of(new.sender);
  said text := case when new.kind = 'post' then 'shared a post' else left(regexp_replace(new.body, '\s+', ' ', 'g'), 90) end;
begin
  if new.kind not in ('msg', 'post') then return new; end if;
  select * into conv from public.conversations where id = new.conversation_id;
  if conv.kind = 'club' then
    select * into c from public.clubs where id = conv.club_id;
    for m in select user_id from public.club_members where club_id = c.id and left_at is null and user_id <> new.sender loop
      perform public.notify(m.user_id, 'chat', who || ' in ' || c.name || ': ' || said, '/messages/' || c.slug, conv.id::text);
    end loop;
  else
    for m in select user_id from public.conversation_members where conversation_id = conv.id and user_id <> new.sender loop
      perform public.notify(m.user_id, 'chat', who || ': ' || said,
        '/messages/' || coalesce((select handle from public.profiles where id = new.sender), ''), conv.id::text);
    end loop;
  end if;
  return new;
end $$;

drop trigger if exists messages_notify on public.messages;
create trigger messages_notify after insert on public.messages for each row execute function public.on_message();

-- Marks every notification read (opening Notifications).
create or replace function public.read_notifications() returns void
language sql security definer set search_path = public as $$
  update public.notifications set read_at = now() where user_id = auth.uid() and read_at is null
$$;

-- Marks one chat's line read (opening that chat), by its link (/messages/...).
create or replace function public.read_chat_notifications(link text) returns void
language sql security definer set search_path = public as $$
  update public.notifications set read_at = now() where user_id = auth.uid() and read_at is null and kind = 'chat' and data ->> 'href' = link
$$;

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------

do $$
declare f text;
begin
  foreach f in array array[
    'public.set_away(timestamptz, timestamptz)',
    'public.cancel_away(uuid)',
    'public.shares_club(uuid)',
    'public.propose_removal(uuid, uuid, text, jsonb)',
    'public.find_clubs()',
    'public.read_notifications()',
    'public.read_chat_notifications(text)',
    'public.count_votes(uuid)',
    'public.settle(uuid, jsonb)',
    'public.cast_vote(uuid, text, jsonb)',
    'public.leave_club(uuid, jsonb)'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  -- Internal steps: only the functions above may run these.
  foreach f in array array[
    'public.pay_out(uuid, uuid, jsonb, boolean)',
    'public.away_between(uuid, timestamptz, timestamptz)',
    'public.notify(uuid, text, text, text, text)',
    'public.proposal_words(public.proposals)',
    'public.on_proposal_change()',
    'public.on_trade()',
    'public.on_redemption()',
    'public.on_club_flow()',
    'public.on_message()'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
end $$;

-- Live updates: away times and notifications.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'away_times') then
    alter publication supabase_realtime add table public.away_times;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications') then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;
