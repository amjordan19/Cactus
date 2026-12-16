-- Cactus: table access for signed-in people.
--
-- This project doesn't hand out table access automatically, so each table
-- says here what signed-in people may even try. Row-level security (0001)
-- then decides which rows. Anyone not signed in gets nothing.
--
-- Safe to run more than once.

grant usage on schema public to authenticated;

-- Reading: every table, filtered by its row-level security.
grant select on
  public.profiles, public.accounts, public.redemptions, public.watchlist,
  public.clubs, public.club_members, public.trades, public.proposals, public.votes,
  public.conversations, public.conversation_members, public.messages,
  public.posts, public.comments, public.likes, public.follows, public.ticker_follows,
  public.notifications
to authenticated;

-- Adding and removing your own things.
grant insert, delete on
  public.watchlist, public.posts, public.comments, public.likes, public.follows, public.ticker_follows
to authenticated;
grant insert on public.messages to authenticated;

-- Changing only these columns.
grant update (handle, name, avatar, bio) on public.profiles to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Helpers the row-level security rules call.
grant execute on function public.is_member(uuid), public.in_conversation(uuid), public.reserved_handle(text) to authenticated;
grant execute on function public.redeem_code(text) to authenticated;

-- Nothing for people who aren't signed in.
revoke all on all tables in schema public from anon;
