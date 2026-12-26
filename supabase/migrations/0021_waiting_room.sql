-- Cactus: the waiting room, before the test starts (Dec 26).
--
-- Until trading opens, people can make an account, start or join a club,
-- invite friends and use their club's chat. Nothing else: the rules below
-- hold in the database, whatever screen someone finds.
--
-- Nothing changes for existing accounts. The lock is off for everyone until
-- it's switched on (mod_set_launch). Before that, only accounts made on the
-- private test version are held in the waiting room, so it can be tried out.
--
-- One paste. If any step fails, nothing is saved. Safe to run again.
begin;

-- ---------------------------------------------------------------------------
-- Who's waiting
-- ---------------------------------------------------------------------------

-- One row: whether the lock is on, and when trading opens (null = not picked).
create table if not exists public.launch (
  one boolean primary key default true check (one),
  locked boolean not null default false,
  opens_at timestamptz
);
insert into public.launch (one) values (true) on conflict do nothing;

-- Accounts that skip the waiting room.
create table if not exists public.full_access (
  user_id uuid primary key references auth.users (id) on delete cascade
);
insert into public.full_access (user_id)
  select p.id from public.profiles p where p.handle in ('andrewjordan', 'amj101', 'qianwang01')
  union select m.user_id from public.moderators m
  on conflict do nothing;

-- Accounts made on the private test version: held back even with the lock off.
create table if not exists public.waiting_testers (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.launch enable row level security;
alter table public.full_access enable row level security;
alter table public.waiting_testers enable row level security;
revoke all on public.launch, public.full_access, public.waiting_testers from public, anon, authenticated;

create or replace function public.is_waiting(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select uid is not null
    and not exists (select 1 from public.full_access f where f.user_id = uid)
    and exists (select 1 from public.launch l
      where (l.opens_at is null or now() < l.opens_at)
        and (l.locked or exists (select 1 from public.waiting_testers t where t.user_id = uid)))
$$;
revoke execute on function public.is_waiting(uuid) from public, anon, authenticated;

create or replace function public.am_waiting() returns boolean
language sql stable security definer set search_path = public as $$ select public.is_waiting(auth.uid()) $$;
revoke execute on function public.am_waiting() from public, anon;
grant execute on function public.am_waiting() to authenticated;

-- What the app asks after sign-in.
create or replace function public.waiting_room() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('waiting', public.is_waiting(auth.uid()), 'opens_at', (select l.opens_at from public.launch l))
$$;
revoke execute on function public.waiting_room() from public, anon;
grant execute on function public.waiting_room() to authenticated;

-- Moderators: switch the lock on or off, and set when trading opens.
create or replace function public.mod_set_launch(locked boolean, opens_at timestamptz) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'moderators only'; end if;
  update public.launch l set locked = coalesce(mod_set_launch.locked, false), opens_at = mod_set_launch.opens_at where l.one;
end $$;
revoke execute on function public.mod_set_launch(boolean, timestamptz) from public, anon;
grant execute on function public.mod_set_launch(boolean, timestamptz) to authenticated;

create or replace function public.on_waiting_signup() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.raw_user_meta_data ->> 'waiting' = 'true' then
    insert into public.waiting_testers (user_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.on_waiting_signup() from public, anon, authenticated;
drop trigger if exists on_auth_user_waiting on auth.users;
create trigger on_auth_user_waiting after insert on auth.users for each row execute function public.on_waiting_signup();

-- ---------------------------------------------------------------------------
-- The lock: nothing but clubs and club chat while you wait
-- ---------------------------------------------------------------------------

create or replace function public.stop_if_waiting() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_waiting(auth.uid()) then raise exception 'Trading isn''t open yet.'; end if;
  return new;
end $$;
revoke execute on function public.stop_if_waiting() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['trades', 'redemptions', 'proposals', 'votes', 'posts', 'comments', 'likes', 'follows', 'ticker_follows', 'watchlist'] loop
    execute format('drop trigger if exists waiting_room_stop on public.%I', t);
    execute format('create trigger waiting_room_stop before insert on public.%I for each row execute function public.stop_if_waiting()', t);
  end loop;
end $$;

-- Private messages wait too. Club chats don't, but only for plain messages.
create or replace function public.stop_dm_if_waiting() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_waiting(auth.uid()) then
    if tg_table_name = 'conversations' then
      if new.kind = 'dm' then raise exception 'Private messages aren''t open yet.'; end if;
    elsif new.kind = 'post' or exists (select 1 from public.conversations c where c.id = new.conversation_id and c.kind = 'dm') then
      raise exception 'Private messages aren''t open yet.';
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.stop_dm_if_waiting() from public, anon, authenticated;
drop trigger if exists waiting_room_stop on public.conversations;
create trigger waiting_room_stop before insert on public.conversations for each row execute function public.stop_dm_if_waiting();
drop trigger if exists waiting_room_stop on public.messages;
create trigger waiting_room_stop before insert on public.messages for each row execute function public.stop_dm_if_waiting();

-- Reading: no feed, and only yourself and your clubmates. (No subqueries in
-- these: "posts add" reads posts, and Postgres would call it a loop.)
do $$
declare t text;
begin
  foreach t in array array['posts', 'comments', 'likes', 'follows'] loop
    execute format('drop policy if exists "waiting room" on public.%I', t);
    execute format('create policy "waiting room" on public.%I as restrictive for select to authenticated using (not public.am_waiting())', t);
  end loop;
end $$;
drop policy if exists "waiting room" on public.profiles;
create policy "waiting room" on public.profiles as restrictive for select to authenticated
  using (not public.am_waiting() or id = auth.uid() or public.shares_club(id));

-- The public club list and a club's portfolio (holdings and past prices).
create or replace function public.find_clubs() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x ->> 'created_at' desc), '[]'::jsonb) from (
    select jsonb_build_object(
      'slug', c.slug, 'name', c.name, 'code', c.code, 'created_at', c.created_at,
      'description', left(coalesce(c.settings ->> 'club.description', ''), 280),
      'open', public.club_rule(c.settings, 'club.visibility', 'public-request') = 'public-open',
      'members', (select count(*) from public.club_members m where m.club_id = c.id and m.left_at is null),
      'member', exists (select 1 from public.club_members m where m.club_id = c.id and m.user_id = auth.uid() and m.left_at is null),
      'cash_cents', c.cash_cents,
      'paid_in_cents', coalesce((select sum(f.amount_cents) from public.club_flows f where f.club_id = c.id), c.start_cents),
      'holdings', coalesce((select jsonb_agg(jsonb_build_object('symbol', h.symbol, 'shares', h.shares)) from public.club_holdings(c.id) h), '[]'::jsonb)
    ) as x
    from public.clubs c
    where not public.am_waiting() and public.club_rule(c.settings, 'club.visibility', 'public-request') in ('public-open', 'public-request')
      and exists (select 1 from public.club_members m where m.club_id = c.id and m.left_at is null)
    order by c.created_at desc
    limit 200
  ) q
$$;

create or replace function public.club_preview(code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'slug', c.slug, 'name', c.name, 'cash_cents', c.cash_cents, 'settings', c.settings,
    'member', exists (select 1 from public.club_members m where m.club_id = c.id and m.user_id = auth.uid() and m.left_at is null),
    'pending', exists (select 1 from public.proposals p where p.club_id = c.id and p.proposer = auth.uid() and p.kind = 'join' and p.status = 'open'),
    'members', coalesce((
      select jsonb_agg(
        case
          when m.user_id <> auth.uid() and public.is_private(m.user_id) and not public.is_member(c.id) then 'Private member'
          else public.name_of(m.user_id)
        end
        order by m.joined_at)
      from public.club_members m where m.club_id = c.id and m.left_at is null), '[]'::jsonb),
    'holdings', coalesce((select jsonb_agg(jsonb_build_object('symbol', h.symbol, 'shares', h.shares)) from public.club_holdings(c.id) h), '[]'::jsonb),
    'paid_in_cents', coalesce((select sum(f.amount_cents) from public.club_flows f where f.club_id = c.id), c.start_cents),
    'created_at', c.created_at,
    'history', jsonb_build_object(
      'start_cents', c.start_cents,
      'trades', coalesce((select jsonb_agg(jsonb_build_object('symbol', t.symbol, 'shares', t.shares, 'price_cents', t.price_cents, 'at', t.at) order by t.at) from public.trades t where t.club_id = c.id), '[]'::jsonb),
      'flows', coalesce((select jsonb_agg(jsonb_build_object('amount_cents', f.amount_cents, 'at', f.at) order by f.at) from public.club_flows f where f.club_id = c.id and f.kind <> 'start'), '[]'::jsonb)
    )
  )
  from public.clubs c where c.code = upper(trim(club_preview.code)) and not public.am_waiting()
$$;

-- ---------------------------------------------------------------------------
-- Club photos, and editing a club before it has money in it
-- ---------------------------------------------------------------------------

alter table public.clubs add column if not exists photo text;
alter table public.clubs drop constraint if exists clubs_photo_check;
alter table public.clubs add constraint clubs_photo_check check (photo is null or (char_length(photo) < 150000 and photo like 'data:image/%'));

-- Who looks after a club before trading: whoever started it, or whoever has
-- been in it longest if they left.
create or replace function public.club_starter(club uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select m.user_id from public.club_members m join public.clubs c on c.id = m.club_id
  where m.club_id = club and m.left_at is null
  order by (m.user_id is not distinct from c.created_by) desc, m.joined_at, m.user_id limit 1
$$;
revoke execute on function public.club_starter(uuid) from public, anon, authenticated;

-- Name, photo and description, by the club's starter, in the waiting room
-- only. Once trading opens, changes go to a vote.
create or replace function public.set_club_info(club uuid, name text, about text, photo text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.am_waiting() then raise exception 'Changes go to a club vote now.'; end if;
  if public.club_starter(set_club_info.club) is distinct from auth.uid() then raise exception 'Only the person who started the club can change this.'; end if;
  if char_length(trim(coalesce(set_club_info.name, ''))) < 2 then raise exception 'Give the club a name.'; end if;
  update public.clubs c set
    name = left(trim(set_club_info.name), 40),
    photo = nullif(set_club_info.photo, ''),
    settings = case when trim(coalesce(set_club_info.about, '')) = '' then c.settings - 'club.description'
      else jsonb_set(c.settings, '{club.description}', to_jsonb(left(trim(set_club_info.about), 280))) end
  where c.id = set_club_info.club;
end $$;
revoke execute on function public.set_club_info(uuid, text, text, text) from public, anon;
grant execute on function public.set_club_info(uuid, text, text, text) to authenticated;

create or replace function public.mod_remove(kind text, target uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'moderators only'; end if;
  if mod_remove.kind = 'post' then delete from public.posts p where p.id = mod_remove.target;
  elsif mod_remove.kind = 'comment' then delete from public.comments c where c.id = mod_remove.target;
  elsif mod_remove.kind = 'message' then delete from public.messages x where x.id = mod_remove.target and x.kind in ('msg', 'post');
  elsif mod_remove.kind = 'person' then update public.profiles p set name = 'Member', avatar = null, bio = '' where p.id = mod_remove.target;
  elsif mod_remove.kind = 'club' then update public.clubs c set name = 'Club', settings = c.settings - 'club.description', photo = null where c.id = mod_remove.target;
  else raise exception 'bad kind'; end if;
  update public.reports r set status = 'removed', handled_by = auth.uid(), handled_at = now() where r.target = mod_remove.target and r.status = 'open';
end $$;

-- ---------------------------------------------------------------------------
-- Invites
-- ---------------------------------------------------------------------------

-- What a friend's invite link shows, before you have an account: the club's
-- name, photo, description and members, and who invited you. No money.
create or replace function public.club_invite(code text, by_handle text default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'slug', c.slug, 'name', c.name, 'photo', c.photo, 'about', left(coalesce(c.settings ->> 'club.description', ''), 280),
    'member', public.is_member(c.id),
    'count', (select count(*) from public.club_members m where m.club_id = c.id and m.left_at is null),
    'members', coalesce((
      select jsonb_agg(case when q.hidden then jsonb_build_object('name', 'Private member', 'photo', null)
          else jsonb_build_object('name', public.name_of(q.user_id), 'photo', q.avatar) end order by q.joined_at)
      from (select m.user_id, m.joined_at, p.avatar, public.is_private(m.user_id) and not public.is_member(c.id) as hidden
        from public.club_members m left join public.profiles p on p.id = m.user_id
        where m.club_id = c.id and m.left_at is null order by m.joined_at limit 6) q), '[]'::jsonb),
    'by', (select jsonb_build_object('name', public.name_of(p.id), 'photo', p.avatar)
      from public.profiles p join public.club_members m on m.user_id = p.id and m.club_id = c.id and m.left_at is null
      where p.handle::text = lower(club_invite.by_handle)))
  from public.clubs c where c.code = upper(trim(club_invite.code))
$$;
revoke execute on function public.club_invite(text, text) from public;
grant execute on function public.club_invite(text, text) to anon, authenticated;

-- Joining from an invite before trading opens: no money and no vote.
create or replace function public.join_waiting_club(code text) returns text
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  c public.clubs;
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  if public.is_banned() then raise exception 'You can''t join clubs.'; end if;
  select * into c from public.clubs x where x.code = upper(trim(join_waiting_club.code)) for update;
  if not found then raise exception 'That invite didn''t work. Ask your friend for a new one.'; end if;
  if exists (select 1 from public.club_members m where m.club_id = c.id and m.user_id = uid and m.left_at is null) then return c.slug; end if;
  if public.club_funded(c.id) or not (public.is_waiting(uid) or public.is_waiting(public.club_starter(c.id))) then
    raise exception 'This club already started. Ask to join it from the Clubs page.';
  end if;
  insert into public.club_members (club_id, user_id, paid_in_cents, stake, joined_at, left_at) values (c.id, uid, 0, 0, now(), null)
    on conflict (club_id, user_id) do update set paid_in_cents = 0, stake = 0, joined_at = now(), left_at = null;
  insert into public.club_flows (club_id, user_id, kind, amount_cents) values (c.id, uid, 'join', 0);
  perform public.club_say(c.id, uid, 'trade', public.name_of(uid) || ' joined the club');
  return c.slug;
end $$;
revoke execute on function public.join_waiting_club(text) from public, anon;
grant execute on function public.join_waiting_club(text) to authenticated;

notify pgrst, 'reload schema';
commit;

-- Should say: locked = false, and list your accounts.
select l.locked, l.opens_at, (select string_agg('@' || p.handle, ', ') from public.full_access f join public.profiles p on p.id = f.user_id) as skips_the_waiting_room
from public.launch l;
