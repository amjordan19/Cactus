-- Cactus: sign-ups for the test, from the website (Dec 26).
--
-- Someone leaves an email on /join and gets a personal invite code. A friend
-- who opens /join/<code> and signs up is saved as invited by them.
--
-- Nobody can read the list with the public key: the table has no grants, and
-- the only ways in are the functions below. join_test gives back a code and
-- never says whether an email was already there. Only moderators see the list.
--
-- One paste. If any step fails, nothing is saved. Safe to run again.
begin;

create table if not exists public.test_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and char_length(email) <= 254),
  code text not null unique,
  invited_by uuid references public.test_signups (id) on delete set null,
  at timestamptz not null default now()
);
create index if not exists test_signups_invited_by on public.test_signups (invited_by);

-- Recent tries, so one connection can't flood the list. Holds a scrambled IP
-- address for an hour or so, never the address itself.
create table if not exists public.test_signup_tries (
  who text not null,
  at timestamptz not null default now()
);
create index if not exists test_signup_tries_who on public.test_signup_tries (who, at);

alter table public.test_signups enable row level security;
alter table public.test_signup_tries enable row level security;
revoke all on public.test_signups, public.test_signup_tries from public, anon, authenticated;

-- Signs an email up and returns its invite code. The same email again gets the
-- same code back, so a lost link can be found by signing up a second time.
create or replace function public.join_test(email text, invite text default null) returns text
language plpgsql security definer set search_path = public as $$
declare
  clean text := lower(btrim(coalesce(join_test.email, '')));
  headers json := nullif(current_setting('request.headers', true), '')::json;
  ip text := coalesce(headers ->> 'cf-connecting-ip', headers ->> 'x-forwarded-for', '');
  caller text := encode(sha256(convert_to('cactus-signup:' || ip, 'UTF8')), 'hex');
  letters constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
  mine text;
begin
  if char_length(clean) > 254 or clean !~ '^[^@\s<>",;]+@[^@\s<>",;]+\.[^@\s<>",;.]{2,}$' then
    raise exception 'Check that email address.';
  end if;

  delete from public.test_signup_tries t where t.at < now() - interval '1 hour';
  if (select count(*) from public.test_signup_tries t where t.who = caller) >= 30
     or (select count(*) from public.test_signup_tries) >= 1000 then
    raise exception 'Too many sign-ups right now. Try again in an hour.';
  end if;
  insert into public.test_signup_tries (who) values (caller);

  select s.code into mine from public.test_signups s where s.email = clean;
  while mine is null loop
    select string_agg(substr(letters, 1 + (get_byte(b.bytes, i) % char_length(letters)), 1), '')
      into mine from (select uuid_send(gen_random_uuid()) as bytes) b, unnest(array[0, 1, 2, 3, 4, 5, 10, 11]) i;
    insert into public.test_signups (email, code, invited_by)
      values (clean, mine, (select s.id from public.test_signups s where s.code = lower(btrim(join_test.invite))))
      on conflict do nothing;
    -- Taken: either the code (try another) or the email, by a second tap just now.
    if not found then
      select s.code into mine from public.test_signups s where s.email = clean;
    end if;
  end loop;
  return mine;
end $$;
revoke execute on function public.join_test(text, text) from public;
grant execute on function public.join_test(text, text) to anon, authenticated;

-- Moderators: everyone who signed up, newest first, and who invited them.
create or replace function public.mod_signups() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'Only moderators can see sign-ups.'; end if;
  return (
    select coalesce(json_agg(json_build_object(
      'id', s.id, 'email', s.email, 'at', s.at, 'invited_by', i.email,
      'brought', (select count(*) from public.test_signups f where f.invited_by = s.id)) order by s.at desc), '[]'::json)
    from public.test_signups s left join public.test_signups i on i.id = s.invited_by);
end $$;

-- Moderators: take someone off the list, for example because they asked.
create or replace function public.mod_remove_signup(signup uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'Only moderators can change sign-ups.'; end if;
  delete from public.test_signups s where s.id = signup;
end $$;
revoke execute on function public.mod_signups(), public.mod_remove_signup(uuid) from public, anon;
grant execute on function public.mod_signups(), public.mod_remove_signup(uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
