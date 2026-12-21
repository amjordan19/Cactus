-- Cactus: small safety fixes from the full app test (Dec 19).
--
-- 1. Nobody can set their own timestamps any more. Before, someone could
--    post with a date in 2030 and stay pinned at the top of Social, or
--    backdate a chat message. Now only the fields the app sends can be
--    filled in; times always come from the server.
-- 2. A shared news story saved with a post has a size cap (it had none).
-- 3. Someone waiting on a join request can see the club's name, so
--    "Your requests" shows it instead of just "Club".
--
-- Safe to run more than once.

-- 1. Which fields people may fill in when they add a row.
revoke insert on public.posts, public.comments, public.likes, public.follows,
  public.watchlist, public.ticker_follows, public.messages from authenticated;
grant insert (body, sentiment, stock, news, repost_of) on public.posts to authenticated;
grant insert (post_id, reply_to, body) on public.comments to authenticated;
grant insert (post_id) on public.likes to authenticated;
grant insert (followee) on public.follows to authenticated;
grant insert (symbol, name) on public.watchlist to authenticated;
grant insert (symbol) on public.ticker_follows to authenticated;
grant insert (conversation_id, kind, body, post_id) on public.messages to authenticated;

-- 2. Size caps for what a post carries along.
alter table public.posts drop constraint if exists posts_news_size;
alter table public.posts add constraint posts_news_size check (news is null or octet_length(news::text) <= 8000) not valid;
alter table public.posts drop constraint if exists posts_stock_size;
alter table public.posts add constraint posts_stock_size check (stock is null or char_length(stock) <= 12) not valid;

-- 3. A club you asked to join is readable while you wait (you saw the same
--    details when you looked it up by code).
drop policy if exists "clubs requested" on public.clubs;
create policy "clubs requested" on public.clubs for select to authenticated
  using (exists (select 1 from public.proposals p where p.club_id = clubs.id and p.proposer = auth.uid() and p.kind = 'join'));
