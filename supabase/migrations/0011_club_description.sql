-- Club descriptions. A club's description is kept with its rules
-- (settings ->> 'club.description'): set when the club is made, changed by a
-- club vote like any rule. This adds it to the public club list.

create or replace function public.find_clubs() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x ->> 'created_at' desc), '[]'::jsonb) from (
    select jsonb_build_object(
      'slug', c.slug, 'name', c.name, 'code', c.code, 'created_at', c.created_at,
      'description', left(coalesce(c.settings ->> 'club.description', ''), 280),
      'open', public.club_rule(c.settings, 'club.visibility', 'public-request') = 'public-open',
      'members', (select count(*) from public.club_members m where m.club_id = c.id and m.left_at is null),
      'member', exists (select 1 from public.club_members m where m.club_id = c.id and m.user_id = auth.uid() and m.left_at is null)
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
