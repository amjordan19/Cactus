-- Cactus: feedback from testers (Dec 26).
--
-- The Feedback button in the app and the feedback box on the website both
-- send here. Nobody can read it with the public key: the tables have no
-- grants, and the only ways in are the functions below. Only moderators see
-- the list. Deleting your account deletes the feedback you sent from it.
--
-- One paste. If any step fails, nothing is saved. Safe to run again.
begin;

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  -- Empty when it came from the website, where nobody is signed in.
  user_id uuid references auth.users (id) on delete cascade,
  kind text not null check (kind in ('broken', 'idea', 'website')),
  body text not null check (char_length(body) between 1 and 4000),
  -- Which part of the app, and what kind of phone or computer.
  page text not null default '' check (char_length(page) <= 60),
  device text not null default '' check (char_length(device) <= 60),
  -- Only if someone on the website leaves one.
  email text check (char_length(email) <= 254),
  -- A small JPEG for the list and the full one, as data URLs.
  thumb text check (char_length(thumb) <= 60000),
  shot text check (char_length(shot) <= 1500000),
  at timestamptz not null default now(),
  done_at timestamptz
);
create index if not exists feedback_at on public.feedback (at desc);
create index if not exists feedback_user on public.feedback (user_id, at);

-- Recent sends from the website, so one connection can't flood the list. Holds
-- a scrambled IP address for a day at most, never the address itself.
create table if not exists public.feedback_tries (
  who text not null,
  at timestamptz not null default now()
);
create index if not exists feedback_tries_who on public.feedback_tries (who, at);

alter table public.feedback enable row level security;
alter table public.feedback_tries enable row level security;
revoke all on public.feedback, public.feedback_tries from public, anon, authenticated;

-- From the app.
create or replace function public.send_feedback(kind text, body text, page text default '', device text default '', thumb text default null, shot text default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  words text := btrim(coalesce(send_feedback.body, ''), E' \n\r\t');
  picture constant text := '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$';
  m record;
begin
  if me is null then raise exception 'Sign in to send feedback.'; end if;
  if send_feedback.kind is null or send_feedback.kind not in ('broken', 'idea') then raise exception 'bad kind'; end if;
  if words = '' then raise exception 'Write something first.'; end if;
  if char_length(words) > 4000 then raise exception 'That''s too long. Try to say it shorter.'; end if;
  if (send_feedback.shot is null) <> (send_feedback.thumb is null) or send_feedback.shot !~ picture or send_feedback.thumb !~ picture
     or char_length(send_feedback.shot) > 1500000 or char_length(send_feedback.thumb) > 60000 then
    raise exception 'That screenshot didn''t work. Try another one.';
  end if;
  if (select count(*) from public.feedback f where f.user_id = me and f.at > now() - interval '1 day') >= 30 then
    raise exception 'That''s a lot for one day. Email us instead.';
  end if;
  insert into public.feedback (user_id, kind, body, page, device, thumb, shot)
    values (me, send_feedback.kind, words, left(coalesce(send_feedback.page, ''), 60), left(coalesce(send_feedback.device, ''), 60), send_feedback.thumb, send_feedback.shot);
  for m in select user_id from public.moderators where user_id <> me loop
    perform public.notify(m.user_id, 'result', 'New feedback from ' || public.name_of(me) || '.', '/settings/feedback');
  end loop;
end $$;
revoke execute on function public.send_feedback(text, text, text, text, text, text) from public, anon;
grant execute on function public.send_feedback(text, text, text, text, text, text) to authenticated;

-- From the website, without an account. The email is optional.
create or replace function public.send_site_feedback(body text, email text default null, device text default '') returns void
language plpgsql security definer set search_path = public as $$
declare
  words text := btrim(coalesce(send_site_feedback.body, ''), E' \n\r\t');
  clean text := nullif(lower(btrim(coalesce(send_site_feedback.email, ''))), '');
  headers json := nullif(current_setting('request.headers', true), '')::json;
  ip text := coalesce(headers ->> 'cf-connecting-ip', headers ->> 'x-forwarded-for', '');
  caller text := encode(sha256(convert_to('cactus-feedback:' || ip, 'UTF8')), 'hex');
begin
  if words = '' then raise exception 'Write something first.'; end if;
  if char_length(words) > 4000 then raise exception 'That''s too long. Try to say it shorter.'; end if;
  if char_length(clean) > 254 or clean !~ '^[^@\s<>",;]+@[^@\s<>",;]+\.[^@\s<>",;.]{2,}$' then
    raise exception 'Check that email address.';
  end if;
  delete from public.feedback_tries t where t.at < now() - interval '1 day';
  if (select count(*) from public.feedback_tries t where t.who = caller) >= 20
     or (select count(*) from public.feedback_tries) >= 500 then
    raise exception 'Too much feedback right now. Try again tomorrow.';
  end if;
  insert into public.feedback_tries (who) values (caller);
  insert into public.feedback (kind, body, page, device, email)
    values ('website', words, 'Website', left(coalesce(send_site_feedback.device, ''), 60), clean);
end $$;
revoke execute on function public.send_site_feedback(text, text, text) from public;
grant execute on function public.send_site_feedback(text, text, text) to anon, authenticated;

-- Moderators: new or done feedback, newest first, and how many of each.
create or replace function public.mod_feedback(done boolean default false) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'Only moderators can see feedback.'; end if;
  return json_build_object(
    'new', (select count(*) from public.feedback f where f.done_at is null),
    'done', (select count(*) from public.feedback f where f.done_at is not null),
    'rows', (select coalesce(json_agg(json_build_object(
        'id', f.id, 'kind', f.kind, 'body', f.body, 'page', f.page, 'device', f.device, 'at', f.at, 'thumb', f.thumb,
        'name', p.name, 'handle', p.handle, 'email', coalesce(f.email, u.email)) order by f.at desc), '[]'::json)
      from (select * from public.feedback x where (x.done_at is not null) = mod_feedback.done order by x.at desc limit 200) f
      left join public.profiles p on p.id = f.user_id
      left join auth.users u on u.id = f.user_id));
end $$;

-- Moderators: the full screenshot of one.
create or replace function public.mod_feedback_shot(feedback uuid) returns text
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'Only moderators can see feedback.'; end if;
  return (select f.shot from public.feedback f where f.id = mod_feedback_shot.feedback);
end $$;

-- Moderators: mark one as done, or as new again.
create or replace function public.mod_feedback_done(feedback uuid, done boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'Only moderators can change feedback.'; end if;
  update public.feedback f set done_at = case when mod_feedback_done.done then now() end where f.id = mod_feedback_done.feedback;
end $$;

-- Moderators: delete one, for example because they asked.
create or replace function public.mod_feedback_delete(feedback uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'Only moderators can change feedback.'; end if;
  delete from public.feedback f where f.id = mod_feedback_delete.feedback;
end $$;
revoke execute on function public.mod_feedback(boolean), public.mod_feedback_shot(uuid), public.mod_feedback_done(uuid, boolean), public.mod_feedback_delete(uuid) from public, anon;
grant execute on function public.mod_feedback(boolean), public.mod_feedback_shot(uuid), public.mod_feedback_done(uuid, boolean), public.mod_feedback_delete(uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
