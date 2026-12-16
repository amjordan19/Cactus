-- Cactus: accounts and shared data, first migration.
--
-- Every table has row-level security on. The app talks to the database with
-- the public (publishable) key, so these policies are the only thing that
-- decides who can read or change a row. Money and votes are never written
-- straight from the phone: those changes go through the functions at the
-- bottom, which check the rules inside one transaction.
--
-- Money is stored in cents (bigint) so totals never drift.
--
-- Safe to run more than once.

create extension if not exists citext;

-- ---------------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle citext not null unique check (handle ~ '^[a-z0-9_]{3,20}$'),
  name text not null check (char_length(name) between 1 and 40),
  -- Small square photo (192px JPEG data URL) until photos move to Storage.
  avatar text check (avatar is null or char_length(avatar) < 120000),
  bio text not null default '' check (char_length(bio) <= 160),
  created_at timestamptz not null default now()
);

-- Handles the sample people in the preview already use.
create or replace function public.reserved_handle(h text) returns boolean
language sql immutable as $$
  select lower(h) = any (array['you','new','leo','sam','maya','omar','nina','priya','jordan','grace','alex','theo','ivy','marcus','cactus','admin','support'])
$$;

-- A new sign-up gets a profile right away: name from the sign-up form, handle
-- from the name (letters and digits), with a number added when it's taken.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  display text := coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1));
  base text := left(regexp_replace(lower(display), '[^a-z0-9]', '', 'g'), 15);
  candidate text;
  n int := 0;
begin
  if char_length(base) < 3 then base := base || 'trader'; end if;
  candidate := base;
  while public.reserved_handle(candidate) or exists (select 1 from public.profiles where handle = candidate) loop
    n := n + 1;
    candidate := base || (10 + floor(random() * 990))::int;
    if n > 50 then candidate := base || floor(random() * 100000)::int; end if;
  end loop;
  insert into public.profiles (id, handle, name) values (new.id, candidate, left(display, 40));
  insert into public.accounts (user_id) values (new.id);
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Money: individual accounts and the paper-money code
-- ---------------------------------------------------------------------------

create table if not exists public.accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  cash_cents bigint not null default 0 check (cash_cents >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.redemptions (
  -- One row per account: the $10,000 can only be added once.
  user_id uuid primary key references auth.users (id) on delete cascade,
  code text not null,
  amount_cents bigint not null,
  redeemed_at timestamptz not null default now()
);

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table if not exists public.watchlist (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  symbol text not null check (symbol ~ '^[A-Z0-9.\-]{1,12}$'),
  name text not null default '',
  added_at timestamptz not null default now(),
  primary key (user_id, symbol)
);

-- ---------------------------------------------------------------------------
-- Clubs
-- ---------------------------------------------------------------------------

create table if not exists public.clubs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  name text not null check (char_length(name) between 1 and 40),
  code text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  created_by uuid not null references auth.users (id),
  start_cents bigint not null check (start_cents >= 0),
  cash_cents bigint not null default 0 check (cash_cents >= 0),
  -- The club's rules (same ids as the app's settings-schema).
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.club_members (
  club_id uuid not null references public.clubs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  paid_in_cents bigint not null default 0,
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  primary key (club_id, user_id)
);
create index if not exists club_members_user on public.club_members (user_id);

-- True when the signed-in person is a current member of the club. Security
-- definer so policies on club tables can use it without checking themselves.
create or replace function public.is_member(club uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.club_members m
    where m.club_id = club and m.user_id = auth.uid() and m.left_at is null
  )
$$;

-- Every buy and sell, for a person's own account or for a club.
create table if not exists public.trades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  club_id uuid references public.clubs (id) on delete cascade,
  symbol text not null,
  shares numeric(18, 6) not null check (shares <> 0),
  price_cents bigint not null check (price_cents > 0),
  proposal_id uuid,
  at timestamptz not null default now(),
  check ((user_id is null) <> (club_id is null))
);
create index if not exists trades_user on public.trades (user_id, at);
create index if not exists trades_club on public.trades (club_id, at);

-- Trade ideas, rule changes and join requests a club votes on.
create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  proposer uuid not null references auth.users (id),
  kind text not null check (kind in ('trade', 'setting', 'join')),
  action text check (action in ('Buy', 'Sell')),
  symbol text,
  shares numeric(18, 6),
  price_cents bigint,
  -- For a rule change: { settingId, label, from, to, value }.
  change jsonb,
  -- For a join request: how much the new member puts in.
  amount_cents bigint,
  note text not null default '' check (char_length(note) <= 500),
  status text not null default 'open' check (status in ('open', 'passed', 'failed', 'canceled')),
  closes_at timestamptz not null,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index if not exists proposals_club on public.proposals (club_id, created_at);

create table if not exists public.votes (
  proposal_id uuid not null references public.proposals (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  choice text not null check (choice in ('yes', 'no', 'skip')),
  at timestamptz not null default now(),
  primary key (proposal_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Chat: club chats and direct messages
-- ---------------------------------------------------------------------------

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('club', 'dm')),
  club_id uuid unique references public.clubs (id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((kind = 'club') = (club_id is not null))
);

-- Who is in a DM. Club chats go by club membership instead.
create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (conversation_id, user_id)
);

create or replace function public.in_conversation(conv uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.conversations c
    where c.id = conv and (
      (c.kind = 'club' and public.is_member(c.club_id))
      or (c.kind = 'dm' and exists (
        select 1 from public.conversation_members m where m.conversation_id = c.id and m.user_id = auth.uid()))
    )
  )
$$;

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender uuid not null references auth.users (id) on delete cascade default auth.uid(),
  kind text not null default 'msg' check (kind in ('msg', 'post', 'proposal', 'trade')),
  body text not null default '' check (char_length(body) <= 2000),
  post_id uuid,
  proposal_id uuid,
  at timestamptz not null default now()
);
create index if not exists messages_conv on public.messages (conversation_id, at);

-- ---------------------------------------------------------------------------
-- Social
-- ---------------------------------------------------------------------------

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author uuid not null references auth.users (id) on delete cascade default auth.uid(),
  body text not null default '' check (char_length(body) <= 1000),
  sentiment text check (sentiment in ('bullish', 'bearish')),
  stock text,
  -- A copy of a shared news story, so it still shows after it rolls off.
  news jsonb,
  repost_of uuid references public.posts (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists posts_time on public.posts (created_at desc);
create index if not exists posts_author on public.posts (author, created_at desc);
-- One repost of a post per person.
create unique index if not exists posts_one_repost on public.posts (author, repost_of) where repost_of is not null;

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author uuid not null references auth.users (id) on delete cascade default auth.uid(),
  reply_to uuid references public.comments (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists comments_post on public.comments (post_id, created_at);

create table if not exists public.likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.follows (
  follower uuid not null references auth.users (id) on delete cascade default auth.uid(),
  followee uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (follower, followee),
  check (follower <> followee)
);

create table if not exists public.ticker_follows (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  symbol text not null,
  at timestamptz not null default now(),
  primary key (user_id, symbol)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  data jsonb not null default '{}'::jsonb,
  at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists notifications_user on public.notifications (user_id, at desc);

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.redemptions enable row level security;
alter table public.watchlist enable row level security;
alter table public.clubs enable row level security;
alter table public.club_members enable row level security;
alter table public.trades enable row level security;
alter table public.proposals enable row level security;
alter table public.votes enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.follows enable row level security;
alter table public.ticker_follows enable row level security;
alter table public.notifications enable row level security;

do $$
declare p record;
begin
  -- Start from a clean set of policies so re-running this file is safe.
  for p in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- Profiles: public to everyone signed in; you edit only your own.
create policy "profiles readable" on public.profiles for select to authenticated using (true);
create policy "profiles own update" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and not public.reserved_handle(handle));

-- Money: only you can see your own; changes go through functions.
create policy "accounts own" on public.accounts for select to authenticated using (user_id = auth.uid());
create policy "redemptions own" on public.redemptions for select to authenticated using (user_id = auth.uid());

create policy "watchlist own read" on public.watchlist for select to authenticated using (user_id = auth.uid());
create policy "watchlist own add" on public.watchlist for insert to authenticated with check (user_id = auth.uid());
create policy "watchlist own remove" on public.watchlist for delete to authenticated using (user_id = auth.uid());

-- Clubs: members see everything about their club. Joining is by code through
-- a function, so the code itself never has to be readable.
create policy "clubs members" on public.clubs for select to authenticated using (public.is_member(id));
create policy "club_members members" on public.club_members for select to authenticated
  using (user_id = auth.uid() or public.is_member(club_id));

create policy "trades own or club" on public.trades for select to authenticated
  using (user_id = auth.uid() or (club_id is not null and public.is_member(club_id)));

create policy "proposals members" on public.proposals for select to authenticated
  using (public.is_member(club_id) or proposer = auth.uid());
create policy "votes members" on public.votes for select to authenticated
  using (exists (select 1 from public.proposals p where p.id = proposal_id and public.is_member(p.club_id)));

-- Chat: only people in the conversation.
create policy "conversations in" on public.conversations for select to authenticated using (public.in_conversation(id));
create policy "conversation_members in" on public.conversation_members for select to authenticated
  using (public.in_conversation(conversation_id));
create policy "messages read" on public.messages for select to authenticated using (public.in_conversation(conversation_id));
create policy "messages send" on public.messages for insert to authenticated
  with check (sender = auth.uid() and kind in ('msg', 'post') and public.in_conversation(conversation_id));

-- Social: public to everyone signed in; you add and remove only your own.
create policy "posts read" on public.posts for select to authenticated using (true);
create policy "posts add" on public.posts for insert to authenticated with check (author = auth.uid());
create policy "posts remove" on public.posts for delete to authenticated using (author = auth.uid());
create policy "comments read" on public.comments for select to authenticated using (true);
create policy "comments add" on public.comments for insert to authenticated with check (author = auth.uid());
create policy "comments remove" on public.comments for delete to authenticated using (author = auth.uid());
create policy "likes read" on public.likes for select to authenticated using (true);
create policy "likes add" on public.likes for insert to authenticated with check (user_id = auth.uid());
create policy "likes remove" on public.likes for delete to authenticated using (user_id = auth.uid());
create policy "follows read" on public.follows for select to authenticated using (true);
create policy "follows add" on public.follows for insert to authenticated with check (follower = auth.uid());
create policy "follows remove" on public.follows for delete to authenticated using (follower = auth.uid());
create policy "ticker_follows own read" on public.ticker_follows for select to authenticated using (user_id = auth.uid());
create policy "ticker_follows add" on public.ticker_follows for insert to authenticated with check (user_id = auth.uid());
create policy "ticker_follows remove" on public.ticker_follows for delete to authenticated using (user_id = auth.uid());

create policy "notifications own" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "notifications mark read" on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Only these columns of a profile can be changed by its owner.
revoke update on public.profiles from authenticated;
grant update (handle, name, avatar, bio) on public.profiles to authenticated;
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

-- ---------------------------------------------------------------------------
-- Functions the app calls (rules checked on the server)
-- ---------------------------------------------------------------------------

-- The tester code: adds $10,000 to your account, once per account ever.
create or replace function public.redeem_code(code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  clean text := upper(regexp_replace(coalesce(code, ''), '\s', '', 'g'));
  amount bigint := 1000000;
  done public.redemptions;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into done from public.redemptions r where r.user_id = uid;
  if found then return jsonb_build_object('status', 'used', 'redeemed_at', done.redeemed_at); end if;
  if clean <> 'CACTUS10K' then return jsonb_build_object('status', 'invalid'); end if;
  insert into public.redemptions (user_id, code, amount_cents) values (uid, clean, amount) returning * into done;
  insert into public.accounts (user_id, cash_cents) values (uid, amount)
    on conflict (user_id) do update set cash_cents = public.accounts.cash_cents + amount, updated_at = now();
  return jsonb_build_object('status', 'ok', 'redeemed_at', done.redeemed_at);
end $$;

revoke execute on function public.redeem_code(text) from public, anon;
grant execute on function public.redeem_code(text) to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Live updates
-- ---------------------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['messages', 'votes', 'proposals', 'posts', 'comments', 'likes', 'notifications', 'club_members', 'trades'] loop
    if not exists (
      select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
