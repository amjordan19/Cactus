-- Private profiles. Someone with a private profile still posts in public,
-- but other people can't see who follows them, who they follow, or which
-- clubs they're in. Safe to run more than once.

alter table public.profiles add column if not exists private boolean not null default false;

-- The owner can switch it on and off along with the other profile fields.
revoke update on public.profiles from authenticated;
grant update (handle, name, avatar, bio, private) on public.profiles to authenticated;

create or replace function public.is_private(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select p.private from public.profiles p where p.id = uid), false)
$$;
revoke execute on function public.is_private(uuid) from public, anon;
grant execute on function public.is_private(uuid) to authenticated;

-- A follow shows to the two people in it. Everyone else sees it only when
-- neither of them is private, so a private person's lists can't be pieced
-- together from other people's lists either.
drop policy if exists "follows read" on public.follows;
create policy "follows read" on public.follows for select to authenticated
  using (
    follower = auth.uid() or followee = auth.uid()
    or (not public.is_private(follower) and not public.is_private(followee))
  );

-- Before joining a club, its members' names show; a private member shows as
-- "Private member" to anyone outside the club.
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
  from public.clubs c where c.code = upper(trim(club_preview.code))
$$;

revoke execute on function public.club_preview(text) from public, anon;
grant execute on function public.club_preview(text) to authenticated;
