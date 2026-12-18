-- Cactus: deleting your own chat messages (DMs and club chats).
--
-- You can delete a message or shared post you sent. The club's own lines
-- (trades, proposals) can't be deleted. Deleting removes the message for
-- everyone, and if it was the newest line behind someone's unread chat
-- notification, that notification goes too so the deleted words don't linger.
-- Safe to run more than once.

create or replace function public.delete_message(mid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  m public.messages;
  newest uuid;
begin
  select * into m from public.messages where id = mid;
  if not found then return; end if; -- already gone
  if m.sender is distinct from auth.uid() then raise exception 'You can only delete your own messages.'; end if;
  if m.kind not in ('msg', 'post') then raise exception 'This line can''t be deleted.'; end if;
  select id into newest from public.messages
    where conversation_id = m.conversation_id and kind in ('msg', 'post') order by at desc, id desc limit 1;
  delete from public.messages where id = mid;
  if newest = mid then
    delete from public.notifications
      where kind = 'chat' and read_at is null and data ->> 'conv' = m.conversation_id::text and user_id <> m.sender;
  end if;
end $$;

revoke all on function public.delete_message(uuid) from public, anon;
grant execute on function public.delete_message(uuid) to authenticated;
