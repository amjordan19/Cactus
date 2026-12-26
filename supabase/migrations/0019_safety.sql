-- Cactus: account deletion, reports, blocking and moderation (Dec 25).
--
-- 1. Delete my account. Your part of each club moves out first, then the
--    account and everything personal in it is deleted. Clubs keep their trades
--    and past votes, with no name on them.
-- 2. Block someone: neither of you sees the other's posts and comments, and
--    you can't message or follow each other. Clubs you share keep working.
-- 3. Report a post, comment, message, person or club. A copy of what was
--    reported is kept, so it can still be looked at if it's deleted.
-- 4. Moderators can remove things and ban or unban people.
-- 5. Remembers who agreed to the Terms at sign-up, and which version.
--
-- One paste. If any step fails, nothing is saved. Safe to run again.
begin;

-- ---------------------------------------------------------------------------
-- What a club keeps after a member deletes their account (without the name)
-- ---------------------------------------------------------------------------

alter table public.clubs alter column created_by drop not null;
alter table public.clubs drop constraint if exists clubs_created_by_fkey;
alter table public.clubs add constraint clubs_created_by_fkey foreign key (created_by) references auth.users (id) on delete set null;

alter table public.proposals alter column proposer drop not null;
alter table public.proposals drop constraint if exists proposals_proposer_fkey;
alter table public.proposals add constraint proposals_proposer_fkey foreign key (proposer) references auth.users (id) on delete set null;
alter table public.proposals drop constraint if exists proposals_target_fkey;
alter table public.proposals add constraint proposals_target_fkey foreign key (target) references auth.users (id) on delete set null;

alter table public.club_flows alter column user_id drop not null;
alter table public.club_flows drop constraint if exists club_flows_user_id_fkey;
alter table public.club_flows add constraint club_flows_user_id_fkey foreign key (user_id) references auth.users (id) on delete set null;

-- Only a club's own lines (votes and trades) are ever kept without a sender.
alter table public.messages alter column sender drop not null;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.agreements (
  user_id uuid not null references auth.users (id) on delete cascade,
  version text not null,
  at timestamptz not null default now(),
  primary key (user_id, version)
);

create table if not exists public.blocks (
  blocker uuid not null references auth.users (id) on delete cascade,
  blocked uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index if not exists blocks_blocked on public.blocks (blocked);

create table if not exists public.moderators (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table if not exists public.bans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  by_user uuid references auth.users (id) on delete set null,
  at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid references auth.users (id) on delete set null,
  kind text not null check (kind in ('post', 'comment', 'message', 'person', 'club')),
  target uuid not null,
  -- Whose it is (for a club: nobody in particular).
  person uuid references auth.users (id) on delete set null,
  reason text not null check (char_length(reason) between 1 and 60),
  note text not null default '' check (char_length(note) <= 500),
  copy text not null default '',
  at timestamptz not null default now(),
  status text not null default 'open' check (status in ('open', 'dismissed', 'removed', 'banned')),
  handled_by uuid references auth.users (id) on delete set null,
  handled_at timestamptz
);
create index if not exists reports_open on public.reports (status, at desc);

alter table public.agreements enable row level security;
alter table public.blocks enable row level security;
alter table public.moderators enable row level security;
alter table public.bans enable row level security;
alter table public.reports enable row level security;
revoke all on public.agreements, public.blocks, public.moderators, public.bans, public.reports from anon, authenticated;

-- You can read your own list of blocked people. Everything else here goes
-- through the functions below.
drop policy if exists "blocks own" on public.blocks;
create policy "blocks own" on public.blocks for select to authenticated using (blocker = auth.uid());
grant select on public.blocks to authenticated;

-- ---------------------------------------------------------------------------
-- Who can see and do what
-- ---------------------------------------------------------------------------

create or replace function public.is_moderator() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.moderators m where m.user_id = auth.uid())
$$;

create or replace function public.is_banned() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.bans b where b.user_id = auth.uid())
$$;

-- A block in either direction between you and someone.
create or replace function public.blocked_with(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks b where b.blocker = auth.uid() and b.blocked = other)
      or exists (select 1 from public.blocks b where b.blocker = other and b.blocked = auth.uid())
$$;

-- Their posts and comments don't show to you: a block, or they're banned.
create or replace function public.hidden_from_me(author uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select author is distinct from auth.uid() and (
    public.blocked_with(author) or exists (select 1 from public.bans b where b.user_id = author))
$$;

-- A one-on-one chat with someone there's a block with.
create or replace function public.chat_blocked(conv uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.conversations c
    join public.conversation_members m on m.conversation_id = c.id and m.user_id <> auth.uid()
    where c.id = conv and c.kind = 'dm' and public.blocked_with(m.user_id))
$$;

revoke execute on function public.is_moderator(), public.is_banned(), public.blocked_with(uuid), public.hidden_from_me(uuid), public.chat_blocked(uuid) from public, anon;
grant execute on function public.is_moderator(), public.is_banned(), public.blocked_with(uuid), public.hidden_from_me(uuid), public.chat_blocked(uuid) to authenticated;

drop policy if exists "posts read" on public.posts;
create policy "posts read" on public.posts for select to authenticated using (not public.hidden_from_me(author));
drop policy if exists "posts add" on public.posts;
create policy "posts add" on public.posts for insert to authenticated with check (author = auth.uid() and not public.is_banned()
  and (repost_of is null or exists (select 1 from public.posts p where p.id = repost_of)));
drop policy if exists "comments read" on public.comments;
create policy "comments read" on public.comments for select to authenticated using (not public.hidden_from_me(author));
-- The post has to be one you can see.
drop policy if exists "comments add" on public.comments;
create policy "comments add" on public.comments for insert to authenticated with check (author = auth.uid() and not public.is_banned()
  and exists (select 1 from public.posts p where p.id = post_id));
drop policy if exists "likes add" on public.likes;
create policy "likes add" on public.likes for insert to authenticated with check (user_id = auth.uid() and not public.is_banned()
  and exists (select 1 from public.posts p where p.id = post_id));
drop policy if exists "follows add" on public.follows;
create policy "follows add" on public.follows for insert to authenticated with check (follower = auth.uid() and not public.is_banned()
  and not public.blocked_with(followee));
drop policy if exists "messages send" on public.messages;
create policy "messages send" on public.messages for insert to authenticated
  with check (sender = auth.uid() and kind in ('msg', 'post') and public.in_conversation(conversation_id)
    and not public.is_banned() and not public.chat_blocked(conversation_id));

create or replace function public.start_dm(other uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  conv uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  if other is null or other = me then raise exception 'pick someone else'; end if;
  if not exists (select 1 from public.profiles where id = other) then raise exception 'no such person'; end if;
  if public.is_banned() or public.blocked_with(other) then raise exception 'You can''t message this person.'; end if;
  -- One chat per pair: serialize so two first messages at once don't make two.
  perform pg_advisory_xact_lock(hashtextextended(least(me, other)::text || greatest(me, other)::text, 0));
  select c.id into conv
  from public.conversations c
  where c.kind = 'dm'
    and exists (select 1 from public.conversation_members m where m.conversation_id = c.id and m.user_id = me)
    and exists (select 1 from public.conversation_members m where m.conversation_id = c.id and m.user_id = other)
  limit 1;
  if conv is null then
    insert into public.conversations (kind) values ('dm') returning id into conv;
    insert into public.conversation_members (conversation_id, user_id) values (conv, me), (conv, other);
  end if;
  return conv;
end $$;
revoke execute on function public.start_dm(uuid) from public, anon;
grant execute on function public.start_dm(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Blocking
-- ---------------------------------------------------------------------------

create or replace function public.set_block(person uuid, blocked boolean) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in'; end if;
  if person is null or person = me then raise exception 'pick someone else'; end if;
  if set_block.blocked then
    insert into public.blocks (blocker, blocked) values (me, person) on conflict do nothing;
    delete from public.follows f where (f.follower = me and f.followee = person) or (f.follower = person and f.followee = me);
  else
    delete from public.blocks b where b.blocker = me and b.blocked = person;
  end if;
end $$;
revoke execute on function public.set_block(uuid, boolean) from public, anon;
grant execute on function public.set_block(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Reporting
-- ---------------------------------------------------------------------------

create or replace function public.report(kind text, target uuid, reason text, note text default '') returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  who uuid;
  words text;
  m record;
begin
  if me is null then raise exception 'not signed in'; end if;
  if (select count(*) from public.reports r where r.reporter = me and r.at > now() - interval '1 day') >= 30 then
    raise exception 'That''s a lot of reports for one day. Email us instead.';
  end if;
  if report.kind = 'post' then
    select p.author, p.body || coalesce(' [news: ' || (p.news ->> 'headline') || ']', '') into who, words from public.posts p where p.id = report.target;
  elsif report.kind = 'comment' then
    select c.author, c.body into who, words from public.comments c where c.id = report.target;
  elsif report.kind = 'message' then
    -- Only a message in a chat you're in.
    select x.sender, x.body into who, words from public.messages x where x.id = report.target and x.kind in ('msg', 'post') and public.in_conversation(x.conversation_id);
  elsif report.kind = 'person' then
    select p.id, p.name || ' @' || p.handle into who, words from public.profiles p where p.id = report.target;
  elsif report.kind = 'club' then
    select c.name || coalesce(': ' || nullif(c.settings ->> 'club.description', ''), '') into words from public.clubs c where c.id = report.target;
  end if;
  if words is null then raise exception 'That isn''t there any more.'; end if;
  if who = me then raise exception 'That''s yours.'; end if;
  -- Reporting the same thing twice does nothing new.
  if exists (select 1 from public.reports r where r.reporter = me and r.target = report.target and r.status = 'open') then return; end if;
  insert into public.reports (reporter, kind, target, person, reason, note, copy)
    values (me, report.kind, report.target, who, report.reason, left(coalesce(report.note, ''), 500), left(words, 2000));
  for m in select user_id from public.moderators loop
    perform public.notify(m.user_id, 'result', 'New report: ' || report.reason || '.', '/settings/reports');
  end loop;
end $$;
revoke execute on function public.report(text, uuid, text, text) from public, anon;
grant execute on function public.report(text, uuid, text, text) to authenticated;

-- A club's id from its code, so someone looking at it can report it.
create or replace function public.report_club(code text, reason text, note text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.report('club', (select c.id from public.clubs c where c.code = upper(trim(report_club.code))), reason, note);
end $$;
revoke execute on function public.report_club(text, text, text) from public, anon;
grant execute on function public.report_club(text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Moderating
-- ---------------------------------------------------------------------------

-- Open reports, newest first, and everyone who's banned.
create or replace function public.mod_reports() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'moderators only'; end if;
  return jsonb_build_object(
    'reports', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id, 'kind', r.kind, 'target', r.target, 'reason', r.reason, 'note', r.note, 'copy', r.copy, 'at', r.at,
        'by', (select p.handle from public.profiles p where p.id = r.reporter),
        'person', (select jsonb_build_object('id', p.id, 'name', p.name, 'handle', p.handle) from public.profiles p where p.id = r.person),
        'post', case r.kind when 'post' then r.target when 'comment' then (select c.post_id from public.comments c where c.id = r.target) end
      ) order by r.at desc) from (select * from public.reports where status = 'open' order by at desc limit 200) r), '[]'::jsonb),
    'banned', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'handle', p.handle) order by b.at desc)
      from public.bans b join public.profiles p on p.id = b.user_id), '[]'::jsonb));
end $$;

-- Takes something down. A person's name and photo are cleared; a club's name
-- and description are.
create or replace function public.mod_remove(kind text, target uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'moderators only'; end if;
  if mod_remove.kind = 'post' then delete from public.posts p where p.id = mod_remove.target;
  elsif mod_remove.kind = 'comment' then delete from public.comments c where c.id = mod_remove.target;
  elsif mod_remove.kind = 'message' then delete from public.messages x where x.id = mod_remove.target and x.kind in ('msg', 'post');
  elsif mod_remove.kind = 'person' then update public.profiles p set name = 'Member', avatar = null, bio = '' where p.id = mod_remove.target;
  elsif mod_remove.kind = 'club' then update public.clubs c set name = 'Club', settings = c.settings - 'club.description' where c.id = mod_remove.target;
  else raise exception 'bad kind'; end if;
  update public.reports r set status = 'removed', handled_by = auth.uid(), handled_at = now() where r.target = mod_remove.target and r.status = 'open';
end $$;

create or replace function public.mod_dismiss(report uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'moderators only'; end if;
  update public.reports r set status = 'dismissed', handled_by = auth.uid(), handled_at = now()
    where r.status = 'open' and r.target = (select x.target from public.reports x where x.id = mod_dismiss.report);
end $$;

-- Bans or unbans someone. A ban signs them out everywhere, keeps them out, and
-- hides everything they've posted. Undoing it brings it all back.
create or replace function public.mod_ban(person uuid, banned boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'moderators only'; end if;
  if not exists (select 1 from public.profiles p where p.id = mod_ban.person) then raise exception 'no such person'; end if;
  if mod_ban.banned then
    if exists (select 1 from public.moderators m where m.user_id = mod_ban.person) then raise exception 'You can''t ban a moderator.'; end if;
    insert into public.bans (user_id, by_user) values (mod_ban.person, auth.uid()) on conflict do nothing;
    update auth.users u set banned_until = now() + interval '100 years' where u.id = mod_ban.person;
    delete from auth.sessions s where s.user_id = mod_ban.person;
    update public.reports r set status = 'banned', handled_by = auth.uid(), handled_at = now() where r.person = mod_ban.person and r.status = 'open';
  else
    delete from public.bans b where b.user_id = mod_ban.person;
    update auth.users u set banned_until = null where u.id = mod_ban.person;
  end if;
end $$;

revoke execute on function public.mod_reports(), public.mod_remove(text, uuid), public.mod_dismiss(uuid), public.mod_ban(uuid, boolean) from public, anon;
grant execute on function public.mod_reports(), public.mod_remove(text, uuid), public.mod_dismiss(uuid), public.mod_ban(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Deleting your account
-- ---------------------------------------------------------------------------

create or replace function public.delete_account(password text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  uid uuid := auth.uid();
  m record;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if public.is_banned() then raise exception 'Email us to delete this account.'; end if;
  if not exists (select 1 from auth.users u where u.id = uid and u.encrypted_password = crypt(delete_account.password, u.encrypted_password)) then
    raise exception 'That password isn''t right.';
  end if;
  -- Leave every club first, so the others' parts stay right.
  for m in select x.club_id from public.club_members x where x.user_id = uid and x.left_at is null order by x.club_id loop
    perform public.pay_out(m.club_id, uid, '{}'::jsonb);
  end loop;
  -- Requests to join go. Trades and rule changes the club voted on stay, without a name.
  delete from public.messages x using public.proposals p where x.proposal_id = p.id and p.proposer = uid and p.kind = 'join';
  delete from public.proposals p where p.proposer = uid and p.kind = 'join';
  update public.proposals p set note = '' where p.proposer = uid;
  -- Club chat keeps the vote cards and results; lines that name them go with the account.
  update public.messages x set sender = null
    where x.sender = uid and (x.kind = 'proposal' or (x.kind = 'trade' and (x.body like 'Vote passed:%' or x.body like 'Rule changed:%')));
  -- Clubs nobody else was ever in.
  delete from public.clubs c
    where exists (select 1 from public.club_members x where x.club_id = c.id and x.user_id = uid)
      and not exists (select 1 from public.club_members x where x.club_id = c.id and x.user_id <> uid);
  -- One-on-one chats the other person already left behind.
  delete from public.conversations c
    where c.kind = 'dm' and exists (select 1 from public.conversation_members x where x.conversation_id = c.id and x.user_id = uid)
      and not exists (select 1 from public.conversation_members x where x.conversation_id = c.id and x.user_id <> uid);
  -- Profile, posts, comments, messages, trades, balance and the rest go with it.
  delete from auth.users u where u.id = uid;
end $$;
revoke execute on function public.delete_account(text) from public, anon;
grant execute on function public.delete_account(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Sign-up: remember the Terms version they agreed to
-- ---------------------------------------------------------------------------

create or replace function public.on_agree() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.raw_user_meta_data ->> 'terms', '') <> '' then
    insert into public.agreements (user_id, version) values (new.id, left(new.raw_user_meta_data ->> 'terms', 40)) on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.on_agree() from public, anon, authenticated;
drop trigger if exists on_auth_user_agreed on auth.users;
create trigger on_auth_user_agreed after insert on auth.users for each row execute function public.on_agree();

-- Andrew moderates.
insert into public.moderators (user_id) select p.id from public.profiles p where p.handle = 'andrewjordan' on conflict do nothing;

notify pgrst, 'reload schema';
commit;

-- Should list @andrewjordan.
select p.handle as moderator from public.moderators m join public.profiles p on p.id = m.user_id;
