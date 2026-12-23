-- Cactus: add money to a club any time, and start a club with nothing in it (Dec 23).
--
-- 1. New: add money to a club you're in. It buys more of every stock in the
--    club portfolio, in the same mix as now (the cash part stays cash), like
--    joining does. Your stake goes up; everyone else's stocks don't change.
-- 2. A club can start at $0. Friends can join it with $0 too, until someone
--    puts money in. Before that everyone can vote (on members and settings);
--    after that only members with money in can.
--
-- One paste. If any step fails, nothing is saved. Safe to run again.
begin;

alter table public.club_flows drop constraint if exists club_flows_kind_check;
alter table public.club_flows add constraint club_flows_kind_check check (kind in ('start', 'join', 'add', 'leave', 'withdraw'));
-- What the club was worth just before money went in, so a member's gain today
-- doesn't count what the club made before they added more.
alter table public.club_flows add column if not exists value_cents bigint;

-- ---------------------------------------------------------------------------
-- Who can vote
-- ---------------------------------------------------------------------------

-- True once any member has money in the club.
create or replace function public.club_funded(club uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.club_members m where m.club_id = club and m.left_at is null and m.stake > 0)
$$;

-- Enough stake to vote. With no money in the club yet, everyone can.
create or replace function public.can_vote(m public.club_members, least_stake numeric) returns boolean
language sql stable security definer set search_path = public as $$
  select (m.stake > 0 and m.stake + 1e-9 >= least_stake) or not public.club_funded(m.club_id)
$$;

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
  -- Who this vote waits on: members with enough stake (everyone, before any
  -- money is in), not the member being
  -- removed, and not anyone away during the vote (unless they voted anyway).
  select coalesce(array_agg(m.user_id), '{}') into who
    from public.club_members m
    where m.club_id = p.club_id and m.left_at is null and public.can_vote(m, mn)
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
-- Putting money in
-- ---------------------------------------------------------------------------

-- A member's money goes in: stakes move to match, and each stock gets its part
-- of the money, so the club's mix stays the same. Returns the stocks bought.
-- Taking the money from their account is the caller's job.
create or replace function public.put_in(club uuid, uid uuid, amount bigint, flow text, pid uuid, prices jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare
  v bigint;
  h record;
  px bigint;
  buy numeric;
  spent bigint := 0;
  bought text := '';
begin
  perform 1 from public.clubs where id = club for update;
  v := public.club_value(club, prices);
  if public.club_funded(club) then
    update public.club_members m set stake = (m.stake * v + case when m.user_id = uid then amount else 0 end) / (v + amount)
      where m.club_id = club and m.left_at is null;
  else
    -- The first money in: all of it is theirs.
    update public.club_members m set stake = 1 where m.club_id = club and m.user_id = uid;
  end if;
  update public.club_members m set paid_in_cents = m.paid_in_cents + amount where m.club_id = club and m.user_id = uid;
  insert into public.club_flows (club_id, user_id, kind, amount_cents, value_cents) values (club, uid, flow, amount, v);
  if v > 0 then
    for h in select * from public.club_holdings(club) order by symbol loop
      px := public.price_of(prices, h.symbol);
      -- Rounded down, so the stocks never cost more than the money put in.
      buy := trunc(h.shares * amount / v, 6);
      if buy > 0 then
        insert into public.trades (club_id, symbol, shares, price_cents, proposal_id) values (club, h.symbol, buy, px, pid);
        spent := spent + round(buy * px);
        bought := bought || case when bought = '' then '' else ', ' end || h.symbol;
      end if;
    end loop;
  end if;
  -- What isn't spent on stock stays as cash (the club's cash part of it).
  update public.clubs set cash_cents = greatest(0, cash_cents + amount - spent) where id = club;
  return bought;
end $$;

-- Adding money to a club you're already in. Any amount, any time.
create or replace function public.add_money(club uuid, amount_cents bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cash bigint;
  bought text;
begin
  if amount_cents is null or amount_cents < 1 then raise exception 'type an amount'; end if;
  perform 1 from public.clubs where id = club for update;
  perform 1 from public.club_members x where x.club_id = club and x.user_id = uid and x.left_at is null for update;
  if not found then raise exception 'you''re not in this club'; end if;
  select a.cash_cents into cash from public.accounts a where a.user_id = uid for update;
  if amount_cents > coalesce(cash, 0) then raise exception 'not enough buying power'; end if;
  update public.accounts a set cash_cents = a.cash_cents - add_money.amount_cents, updated_at = now() where a.user_id = uid;
  bought := public.put_in(club, uid, amount_cents, 'add', null, '{}'::jsonb);
  -- Like a withdrawal, the chat says you did, not how much.
  perform public.club_say(club, uid, 'trade', public.name_of(uid) || ' added money'
    || case when bought = '' then '' else ', which bought more ' || bought end);
  return amount_cents;
end $$;

-- Lets an approved member in.
create or replace function public.execute_join(pid uuid, prices jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  p public.proposals;
  bought text := '';
begin
  select * into p from public.proposals where id = pid;
  perform 1 from public.clubs where id = p.club_id for update;
  insert into public.club_members (club_id, user_id, paid_in_cents, stake, joined_at, left_at)
    values (p.club_id, p.proposer, 0, 0, now(), null)
    on conflict (club_id, user_id) do update set paid_in_cents = 0, stake = 0, joined_at = now(), left_at = null;
  if p.amount_cents > 0 then
    bought := public.put_in(p.club_id, p.proposer, p.amount_cents, 'join', pid, prices);
  else
    insert into public.club_flows (club_id, user_id, kind, amount_cents) values (p.club_id, p.proposer, 'join', 0);
  end if;
  perform public.club_say(p.club_id, p.proposer, 'trade', public.name_of(p.proposer) || ' joined'
    || case when p.amount_cents > 0 then ' with ' || public.usd(p.amount_cents) else ' the club' end
    || case when bought = '' then '' else ', which bought more ' || bought end);
end $$;

-- ---------------------------------------------------------------------------
-- Starting at $0, and joining a club with no money in it yet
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
  if start_cents is null or start_cents < 0 then raise exception 'type an amount, or 0'; end if;
  select a.cash_cents into cash from public.accounts a where a.user_id = uid for update;
  if start_cents > coalesce(cash, 0) then raise exception 'not enough buying power'; end if;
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
  insert into public.club_members (club_id, user_id, paid_in_cents, stake) values (club, uid, start_cents, case when start_cents > 0 then 1 else 0 end);
  insert into public.club_flows (club_id, user_id, kind, amount_cents) values (club, uid, 'start', start_cents);
  insert into public.conversations (kind, club_id) values ('club', club);
  perform public.club_say(club, uid, 'trade', public.name_of(uid) || ' started the club' || case when start_cents > 0 then ' with ' || public.usd(start_cents) else '' end);
  return jsonb_build_object('slug', new_slug, 'code', new_code);
end $$;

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
  if amount_cents is null or amount_cents < 0 then raise exception 'type an amount'; end if;
  if amount_cents = 0 and public.club_funded(c.id) then raise exception 'this club has money in it, so put some in to join'; end if;
  select a.cash_cents into cash from public.accounts a where a.user_id = uid for update;
  if amount_cents > coalesce(cash, 0) then raise exception 'not enough buying power'; end if;
  -- Held now; it goes into the club when you're approved, or back if not.
  update public.accounts set cash_cents = cash_cents - amount_cents, updated_at = now() where user_id = uid;
  insert into public.proposals (club_id, proposer, kind, amount_cents, note, closes_at)
    values (c.id, uid, 'join', amount_cents, '', now() + public.voting_time(c.settings)) returning id into pid;
  if public.club_rule(c.settings, 'club.visibility', 'public-request') = 'public-open' then
    perform public.execute_join(pid, prices);
    update public.proposals set status = 'passed', decided_at = now() where id = pid;
    st := 'joined';
  else
    perform public.club_say(c.id, uid, 'proposal', public.name_of(uid) || ' asked to join' || case when amount_cents > 0 then ' with ' || public.usd(amount_cents) else '' end, pid);
    st := 'pending';
  end if;
  return jsonb_build_object('status', st, 'slug', c.slug, 'proposal', pid);
end $$;

-- ---------------------------------------------------------------------------
-- Wording when there's no money to mention
-- ---------------------------------------------------------------------------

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
    || case when removed then ' was removed' else ' left the club' end
    || case when (m ->> 'total')::bigint <= 0 then '' else case when removed then ' and got ' else ' with ' end
      || case when (m ->> 'stocks')::boolean then 'their stocks and cash' else 'their cash' end end);
  return (m ->> 'total')::bigint;
end $$;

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
          when new.kind = 'join' then public.name_of(new.proposer) || ' asked to join ' || c.name || case when new.amount_cents > 0 then ' with ' || public.usd(new.amount_cents) else '' end || '. Vote now.'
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
          perform public.notify(m.user_id, 'result', 'You were removed from ' || c.name || '.'
            || case when exists (select 1 from public.club_flows f where f.club_id = c.id and f.user_id = new.target and f.kind = 'leave' and f.at = now() and f.amount_cents <> 0)
              then ' Your stocks and cash are in your account.' else '' end, '/individual');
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
             else c.name || ' didn''t approve your request to join.' || case when new.amount_cents > 0 then ' Your ' || public.usd(new.amount_cents) || ' is back in your account.' else '' end end,
        case when new.status = 'passed' then '/clubs/' || c.slug else '/clubs' end);
    end if;
  end if;
  return new;
end $$;

create or replace function public.on_club_flow() returns trigger
language plpgsql security definer set search_path = public as $$
declare n text := (select name from public.clubs where id = new.club_id);
begin
  if new.amount_cents = 0 then return new; end if;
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

revoke execute on function public.put_in(uuid, uuid, bigint, text, uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.club_funded(uuid) from public, anon, authenticated;
revoke execute on function public.can_vote(public.club_members, numeric) from public, anon, authenticated;
revoke execute on function public.add_money(uuid, bigint) from public, anon;
grant execute on function public.add_money(uuid, bigint) to authenticated;

notify pgrst, 'reload schema';
commit;
