-- Cactus: deleting a chat from your inbox.
--
-- Like iMessage: deleting a one-on-one chat clears it from YOUR inbox only.
-- The other person keeps their copy. If they write again, the chat comes back
-- for you with only the new messages. Club chats can't be deleted.
-- (Deleting your own posts and comments on Social was already allowed.)
-- Safe to run more than once.

create table if not exists public.chat_clears (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (user_id, conversation_id)
);
alter table public.chat_clears enable row level security;
drop policy if exists "chat_clears own" on public.chat_clears;
create policy "chat_clears own" on public.chat_clears for select to authenticated using (user_id = auth.uid());
grant select on public.chat_clears to authenticated;

create or replace function public.delete_chat(conv uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  if not exists (
    select 1 from public.conversations c
    join public.conversation_members m on m.conversation_id = c.id and m.user_id = auth.uid()
    where c.id = conv and c.kind = 'dm'
  ) then
    raise exception 'Only your own direct messages can be deleted.';
  end if;
  insert into public.chat_clears (user_id, conversation_id, at) values (auth.uid(), conv, now())
    on conflict (user_id, conversation_id) do update set at = excluded.at;
  -- Its unread notification goes too.
  update public.notifications set read_at = now()
    where user_id = auth.uid() and kind = 'chat' and read_at is null and data ->> 'conv' = conv::text;
end $$;

revoke all on function public.delete_chat(uuid) from public, anon;
grant execute on function public.delete_chat(uuid) to authenticated;

-- Your other devices update right away.
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_clears') then
    alter publication supabase_realtime add table public.chat_clears;
  end if;
end $$;
