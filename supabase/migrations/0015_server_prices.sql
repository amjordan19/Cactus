-- Cactus: the server sets every price (Dec 21).
--
-- Before, the phone sent the price of each trade, so anyone could buy at 1
-- cent and sell at $1,000. Now every fill (your trades, club trades, joining,
-- leaving, payouts) uses the latest real price, looked up here from Finnhub
-- and kept for up to a minute. The prices the app sends are ignored.
--
-- Needs the Finnhub key saved in Vault under the name 'finnhub_key' (see the
-- paste file). Safe to run more than once.

create extension if not exists http with schema extensions;

-- Latest prices, shared by everyone, for up to a minute.
create table if not exists public.quotes (
  symbol text primary key,
  price_cents bigint not null check (price_cents > 0),
  fetched_at timestamptz not null default now()
);
alter table public.quotes enable row level security;
-- Nobody reads or writes it directly; only the functions below.

-- The latest real price of a stock, in cents. `prices` (from the app) is ignored.
create or replace function public.price_of(prices jsonb, sym text) returns bigint
language plpgsql volatile security definer set search_path = public, extensions as $$
declare
  s text := upper(trim(coalesce(sym, '')));
  q public.quotes;
  key text;
  res record;
  c numeric;
begin
  if s !~ '^[A-Z0-9.\-]{1,12}$' then raise exception 'unknown stock %', s; end if;
  select * into q from public.quotes where symbol = s;
  if q.symbol is not null and q.fetched_at > now() - interval '60 seconds' then return q.price_cents; end if;
  begin
    select decrypted_secret into key from vault.decrypted_secrets where name = 'finnhub_key' limit 1;
    perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '4000');
    select status, content into res from extensions.http((
      'GET', 'https://finnhub.io/api/v1/quote?symbol=' || s,
      array[extensions.http_header('X-Finnhub-Token', coalesce(key, ''))], null, null
    )::extensions.http_request);
    if res.status = 200 then c := (res.content::jsonb ->> 'c')::numeric; end if;
  exception when others then
    c := null;
  end;
  if c is not null and c > 0 then
    insert into public.quotes (symbol, price_cents, fetched_at) values (s, round(c * 100), now())
      on conflict (symbol) do update set price_cents = excluded.price_cents, fetched_at = excluded.fetched_at;
    return round(c * 100);
  end if;
  -- Finnhub didn't answer: a price from the last few days still works.
  if q.symbol is not null and q.fetched_at > now() - interval '4 days' then return q.price_cents; end if;
  raise exception 'couldn''t get a price for % right now. Try again in a minute', s;
end $$;
revoke execute on function public.price_of(jsonb, text) from public, anon, authenticated;
-- It can now save a fresh price, so the club value that calls it may too.
alter function public.club_value(uuid, jsonb) volatile;

-- Your own trades fill at the latest price (the price sent is ignored).
create or replace function public.place_trade(symbol text, shares numeric, price_cents bigint) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  sym text := upper(trim(symbol));
  px bigint;
  cost bigint;
  cash bigint;
  held numeric;
  id uuid;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if shares is null or shares = 0 or sym !~ '^[A-Z0-9.\-]{1,12}$' then raise exception 'bad order'; end if;
  px := public.price_of('{}'::jsonb, sym);
  cost := round(shares * px);
  select a.cash_cents into cash from public.accounts a where a.user_id = uid for update;
  if shares > 0 and cost > cash then raise exception 'not enough buying power at today''s price of %', public.usd(px); end if;
  if shares < 0 then
    select coalesce(sum(t.shares), 0) into held from public.trades t where t.user_id = uid and t.symbol = sym;
    if -shares > held + 0.000001 then raise exception 'you don''t own that many shares'; end if;
  end if;
  update public.accounts set cash_cents = cash_cents - cost, updated_at = now() where user_id = uid;
  insert into public.trades (user_id, symbol, shares, price_cents) values (uid, sym, shares, px) returning trades.id into id;
  return id;
end $$;

-- ---------------------------------------------------------------------------
-- Renaming a club: a passed rule change to "club.name" renames it.
-- ---------------------------------------------------------------------------
create or replace function public.on_club_rename() returns trigger
language plpgsql as $$
declare n text := left(trim(coalesce(new.settings ->> 'club.name', '')), 40);
begin
  if char_length(n) >= 2 and n is distinct from coalesce(old.settings ->> 'club.name', '') then
    new.name := n;
  end if;
  return new;
end $$;
revoke execute on function public.on_club_rename() from public, anon, authenticated;
drop trigger if exists clubs_rename on public.clubs;
create trigger clubs_rename before update of settings on public.clubs
  for each row execute function public.on_club_rename();
