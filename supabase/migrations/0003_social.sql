-- Cactus: Social fixes.
-- A post's take uses the app's words: bull, bear or neutral.
-- Safe to run more than once.

alter table public.posts drop constraint if exists posts_sentiment_check;
update public.posts set sentiment = 'bull' where sentiment = 'bullish';
update public.posts set sentiment = 'bear' where sentiment = 'bearish';
alter table public.posts add constraint posts_sentiment_check check (sentiment in ('bull', 'bear', 'neutral'));
