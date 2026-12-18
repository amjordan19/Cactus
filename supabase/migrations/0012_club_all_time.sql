-- All-time performance on the "Join a club" screens. Adds to what someone
-- sees before joining: the money members put in (less payouts), when the
-- club started, and its trades and later money in/out (for the small
-- all-time line). The public club list gets cash, holdings and money put in
-- so each club can show its all-time return. Safe to run more than once.

create or replace function public.club_preview(code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'slug', c.slug, 'name', c.name, 'cash_cents', c.cash_cents, 'settings', c.settings,
    'member', exists (select 1 from public.club_members m where m.club_id = c.id and m.user_id = auth.uid() and m.left_at is null),
    'pending', exists (select 1 from public.proposals p where p.club_id = c.id and p.proposer = auth.uid() and p.kind = 'join' and p.status = 'open'),
    'members', coalesce((select jsonb_agg(public.name_of(m.user_id) order by m.joined_at) from public.club_members m where m.club_id = c.id and m.left_at is null), '[]'::jsonb),
    'holdings', coalesce((select jsonb_agg(jsonb_build_object('symbol', h.symbol, 'shares', h.shares)) from public.club_holdings(c.id) h), '[]'::jsonb),
    'paid_in_cents', coalesce((select sum(f.amount_cents) from public.club_flows f where f.club_id = c.id), c.start_cents),
    'created_at', c.created_at,
    'history', jsonb_build_object(
      'start_cents', c.start_cents,
      'trades', coalesce((select jsonb_agg(jsonb_build_object('symbol', t.symbol, 'shares', t.shares, 'price_cents', t.price_cents, 'at', t.at) order by t.at) from public.trades t where t.club_id = c.id), '[]'::jsonb),
      'flows', coalesce((select jsonb_agg(jsonb_build_object('amount_cents', f.amount_cents, 'at', f.at) order by f.at) from public.club_flows f where f.club_id = c.id and f.kind <> 'start'), '[]'::jsonb)
    )
  )
  from public.clubs c where c.code = upper(trim(club_preview.code))
$$;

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
    where public.club_rule(c.settings, 'club.visibility', 'public-request') in ('public-open', 'public-request')
      and exists (select 1 from public.club_members m where m.club_id = c.id and m.left_at is null)
    order by c.created_at desc
    limit 200
  ) q
$$;

revoke execute on function public.find_clubs() from public, anon;
grant execute on function public.find_clubs() to authenticated;
revoke execute on function public.club_preview(text) from public, anon;
grant execute on function public.club_preview(text) to authenticated;
