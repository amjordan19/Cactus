-- Cactus: sample people for demos (Andrew, Dec 21).
-- Adds 14 sample accounts with pictures, their posts and replies, and 3 clubs.
-- Your account and your clubs are not changed.
--
-- Every sample account's email ends in @sample.cactus.invalid and it has no
-- password, so nobody can sign in as one, and they are easy to count out or
-- remove (remove-sample-people.sql).
--
-- Run it again any time to make the posts look recent.

begin;

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
select '00000000-0000-0000-0000-000000000000', v.id::uuid, 'authenticated', 'authenticated', v.email, '', now(), '{"sample": true}', jsonb_build_object('name', v.name), now() - interval '20 days', now(), '', '', '', ''
from (values
  ('7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 'danio@sample.cactus.invalid', 'Dani Okafor'),
  ('21b62316-e0e2-4116-a22f-c1048acd6ad5', 'hweiss@sample.cactus.invalid', 'Hannah Weiss'),
  ('9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', 'priyav@sample.cactus.invalid', 'Priya Venkat'),
  ('ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', 'bigmike_@sample.cactus.invalid', 'bigmike'),
  ('6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 'waltj52@sample.cactus.invalid', 'Walt Jensen'),
  ('cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', 'tess_h@sample.cactus.invalid', 'Tess Holloway'),
  ('f07f1497-bfae-4f21-a492-7a99a4218b3c', 'eli_b04@sample.cactus.invalid', 'eli'),
  ('2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', 'kofim@sample.cactus.invalid', 'Kofi Mensah'),
  ('0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 'junebug@sample.cactus.invalid', 'June Park'),
  ('4922ca7e-dff5-4594-a53e-8b3888903212', 'louf@sample.cactus.invalid', 'Lou Ferrante'),
  ('91b535bd-6d32-45db-a122-eb8d2e8023ee', 'sophtran@sample.cactus.invalid', 'Sophie Tran'),
  ('0baa50e8-b867-47be-a192-c23c5b07c039', 'rubenalv@sample.cactus.invalid', 'Ruben Alvarado'),
  ('0712eef6-6438-45f0-a642-71dd3e087cff', 'carmen_o@sample.cactus.invalid', 'Carmen Ortiz'),
  ('9abb9e68-b455-4740-ad69-968d8fd085ca', 'mtrem@sample.cactus.invalid', 'marcus')
) v(id, email, name)
where not exists (select 1 from auth.users u where u.id = v.id::uuid);

-- Names, handles, bios and pictures.
update public.profiles p set handle = v.handle, name = v.name, bio = v.bio, avatar = v.avatar
from (values
  ('7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 'danio', 'Dani Okafor', 'the cat is named Dividend', '/sample/danio.jpg'),
  ('21b62316-e0e2-4116-a22f-c1048acd6ad5', 'hweiss', 'Hannah Weiss', 'I read the footnotes.', null::text),
  ('9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', 'priyav', 'Priya Venkat', 'New to this. Asking a lot.', '/sample/priyav.jpg'),
  ('ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', 'bigmike_', 'bigmike', '', '/sample/bigmike_.jpg'),
  ('6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 'waltj52', 'Walt Jensen', 'Retired mail carrier. Mostly fishing.', '/sample/waltj52.jpg'),
  ('cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', 'tess_h', 'Tess Holloway', 'Denver. Costco member since birth.', null::text),
  ('f07f1497-bfae-4f21-a492-7a99a4218b3c', 'eli_b04', 'eli', 'econ major, unfortunately', null::text),
  ('2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', 'kofim', 'Kofi Mensah', 'Chips, space, bad puns.', '/sample/kofim.jpg'),
  ('0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 'junebug', 'June Park', 'plants > stocks but only just', '/sample/junebug.jpg'),
  ('4922ca7e-dff5-4594-a53e-8b3888903212', 'louf', 'Lou Ferrante', 'Records and value stocks. Both are overpriced now.', '/sample/louf.jpg'),
  ('91b535bd-6d32-45db-a122-eb8d2e8023ee', 'sophtran', 'Sophie Tran', 'Nurse, night shift.', '/sample/sophtran.jpg'),
  ('0baa50e8-b867-47be-a192-c23c5b07c039', 'rubenalv', 'Ruben Alvarado', 'Usually wrong slowly.', '/sample/rubenalv.jpg'),
  ('0712eef6-6438-45f0-a642-71dd3e087cff', 'carmen_o', 'Carmen Ortiz', 'Two sentences before every buy.', '/sample/carmen_o.jpg'),
  ('9abb9e68-b455-4740-ad69-968d8fd085ca', 'mtrem', 'marcus', 'Mostly cash.', null::text)
) v(id, handle, name, bio, avatar)
where p.id = v.id::uuid;

-- Posts, replies, likes, reposts and follows.
insert into public.posts (id, author, body, sentiment, created_at)
select v.id::uuid, v.author::uuid, v.body, v.take, now() - v.mins * interval '1 minute' from (values
  ('a9b4449c-7635-4c7e-a868-4cb5167ab0ed', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 'ok who else checks the app every 20 minutes knowing full well nothing has changed $SPY', null, 6),
  ('70cd6df7-fda3-4d41-a67f-c25d44e614b8', '21b62316-e0e2-4116-a22f-c1048acd6ad5', 'I like the cars. I just can''t make the price of $TSLA work without assuming a lot goes right.

What are the bulls here actually counting on? Real question, not trying to start something.', 'bear', 24),
  ('4cba3874-dcae-4417-a356-49ad08962e0c', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', 'Bought my first thing today, one share of $VTI. Took me three weeks to pick the most boring option available.', 'bull', 52),
  ('a9ac4dba-75ac-4cbc-abf4-4e83579cc970', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', '$NKE. that''s it that''s the post', 'bull', 60),
  ('230ebbb7-97af-41dc-a52f-c3b2989a9054', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 'I''ve had $KO in one account or another since before some of you were born. It has never once been exciting. My wife says the same about me.', null, 197),
  ('7cd2cfa2-7c04-4389-aae4-f17622082465', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', 'Every time I decide $COST is too expensive I go in for paper towels, spend $240, and change my mind.', 'bull', 244),
  ('a7037eb1-24a9-4cc9-a800-39fcd3eb609f', 'f07f1497-bfae-4f21-a492-7a99a4218b3c', 'dumb question but if i buy $AAPL right before the dividend do i just get free money', null, 302),
  ('dc795d43-2847-4aa4-abad-270c1e73e5b0', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', 'Trying to write down why I''d own $AMD instead of just more $NVDA and all I''ve got is "it''s the other one." Somebody give me a better reason.', 'neutral', 439),
  ('cf3f9b79-9f0e-47dc-a02f-1f55aba22689', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 'Took my niece to a movie and spent the whole time thinking about $DIS instead of watching it. I may need a hobby.', null, 545),
  ('8d729933-81d0-43b6-a0fb-27fc966df5ad', '4922ca7e-dff5-4594-a53e-8b3888903212', 'Sold my $F. Nothing wrong with it. I just couldn''t explain to myself why I still had it.', null, 1513),
  ('13b217df-ec0e-47ec-ac3b-f10276280dc3', '91b535bd-6d32-45db-a122-eb8d2e8023ee', 'My brother is all $QQQ. I''m mostly $SCHD. Whoever is behind at the end of next year cooks Thanksgiving.', null, 1661),
  ('8a83c825-1bb1-47a6-a646-4c68866aa765', '0baa50e8-b867-47be-a192-c23c5b07c039', 'Spent the weekend on $NFLX again. My problem isn''t the business. It''s that I can''t tell how many more price increases people will sit through before they start rotating in and out, because I do it, and so does everyone I know.

Happy to be wrong here.', 'bear', 1868),
  ('f9a5c314-da23-42f5-a879-4f74b2f1bf0b', '0712eef6-6438-45f0-a642-71dd3e087cff', 'New rule this month: I write two sentences before I buy anything. Already talked myself out of one. $JPM survived.', 'bull', 3070),
  ('9990000b-2df2-458d-a6e3-a4f1e3e5cd00', '9abb9e68-b455-4740-ad69-968d8fd085ca', 'Holding more cash than usual. Not calling a top, I''ve been early every single time I tried. $SPY', 'bear', 3385),
  ('8ff191d3-d20e-482d-a79b-566b360e409e', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 'my entire $SBUX research process is how long the line is', null, 4397),
  ('6cc35b81-bc07-427b-aed2-3362f27af70e', '91b535bd-6d32-45db-a122-eb8d2e8023ee', 'Added one $MSFT.', 'bull', 6370),
  ('d36bbe5c-a1cb-47fa-ae24-5c54c722adb5', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 'For the new folks: you don''t need an opinion on everything. Most of mine were wrong. $VTI', null, 7533),
  ('30ed1a20-0a25-4dd9-a2ac-fc2d3021d64e', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', 'saw three $RIVN trucks in one parking lot today. is that a signal or do I just live in Colorado', 'neutral', 8761)
) v(id, author, body, take, mins)
on conflict (id) do nothing;
insert into public.comments (id, post_id, author, reply_to, body, created_at)
select v.id::uuid, v.post::uuid, v.author::uuid, v.parent::uuid, v.body, now() - v.mins * interval '1 minute' from (values
  ('6420533a-7de9-44a4-ae3f-b8da1843feb6', 'a9b4449c-7635-4c7e-a868-4cb5167ab0ed', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', null, 'i feel attacked', 3),
  ('3bac357c-19f2-409e-aa0a-ed6eebf0fd0e', 'a9b4449c-7635-4c7e-a868-4cb5167ab0ed', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', null, 'Once a week, Sunday, with coffee. You''ll sleep better.', 2),
  ('38c55b64-57a8-479c-a997-1aa3080c0395', 'a9b4449c-7635-4c7e-a868-4cb5167ab0ed', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', '3bac357c-19f2-409e-aa0a-ed6eebf0fd0e', 'walt i am on number four today', 1),
  ('85e4acfa-1d08-4fb6-a3c5-88899ea740cd', '70cd6df7-fda3-4d41-a67f-c25d44e614b8', '0baa50e8-b867-47be-a192-c23c5b07c039', null, 'Self-driving, mostly. If you don''t believe in that part I don''t think there''s a case at this price.', 23),
  ('0b08af28-15e4-4457-abb9-a953610e1484', '70cd6df7-fda3-4d41-a67f-c25d44e614b8', '21b62316-e0e2-4116-a22f-c1048acd6ad5', '85e4acfa-1d08-4fb6-a3c5-88899ea740cd', 'That''s where I land too. I just don''t know how you put a number on it.', 19),
  ('5da15404-7fd7-4d0f-a314-6be00802541c', '70cd6df7-fda3-4d41-a67f-c25d44e614b8', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', '0b08af28-15e4-4457-abb9-a953610e1484', 'you don''t, you size it small', 15),
  ('d1ecb26e-8aa5-40fb-ac61-b09ddf3fe79e', '70cd6df7-fda3-4d41-a67f-c25d44e614b8', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', null, 'vibes', 22),
  ('309f63b1-84c6-4f18-adb8-794d835f6be5', '4cba3874-dcae-4417-a356-49ad08962e0c', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', null, 'Boring is good. Welcome.', 50),
  ('0ed4a833-2c1f-4267-ac6d-bdadd2023d75', '4cba3874-dcae-4417-a356-49ad08962e0c', 'f07f1497-bfae-4f21-a492-7a99a4218b3c', null, 'what made you go with that over $VOO?', 45),
  ('42ac7d99-3565-40ce-a173-70fc2cb48e92', '4cba3874-dcae-4417-a356-49ad08962e0c', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', '0ed4a833-2c1f-4267-ac6d-bdadd2023d75', 'VTI has the smaller companies in it too. Honestly they move almost the same, I just had to pick one and stop reading.', 44),
  ('1b173930-7f8a-46b5-ac89-0aa355d4bafe', 'a9ac4dba-75ac-4cbc-abf4-4e83579cc970', '21b62316-e0e2-4116-a22f-c1048acd6ad5', null, 'Could you maybe add a second sentence', 38),
  ('b47b5aed-7e02-4d7a-a9da-afb4e9526fa3', 'a9ac4dba-75ac-4cbc-abf4-4e83579cc970', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', '1b173930-7f8a-46b5-ac89-0aa355d4bafe', 'i like the shoes', 26),
  ('7baf4d2f-abe9-4320-a1ef-c57314bd860c', '230ebbb7-97af-41dc-a52f-c3b2989a9054', '0712eef6-6438-45f0-a642-71dd3e087cff', null, 'WALT 😭', 182),
  ('19761592-a338-481d-ab32-5f1efdb177fd', '230ebbb7-97af-41dc-a52f-c3b2989a9054', '4922ca7e-dff5-4594-a53e-8b3888903212', null, 'The dividend has outlasted three of my cars.', 168),
  ('029af563-60b9-4a12-a0cd-94f182d11d8a', '7cd2cfa2-7c04-4389-aae4-f17622082465', '9abb9e68-b455-4740-ad69-968d8fd085ca', null, 'Great business and overpriced can both be true. I''d wait.', 202),
  ('1de6da47-0314-4355-ac40-5fe32077f497', '7cd2cfa2-7c04-4389-aae4-f17622082465', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', '029af563-60b9-4a12-a0cd-94f182d11d8a', 'you''ve been waiting since I met you', 165),
  ('eef6f08f-43f1-40b7-a1bb-033e5111af70', '7cd2cfa2-7c04-4389-aae4-f17622082465', '9abb9e68-b455-4740-ad69-968d8fd085ca', '1de6da47-0314-4355-ac40-5fe32077f497', 'correct', 152),
  ('3156d9c1-ec6b-4f27-adac-d7e09b8a54d2', 'a7037eb1-24a9-4cc9-a800-39fcd3eb609f', '0712eef6-6438-45f0-a642-71dd3e087cff', null, 'Not dumb. The price usually drops by about the dividend on that day, so it mostly evens out.', 288),
  ('0df19e66-076d-4a69-a0da-598653a01eed', 'a7037eb1-24a9-4cc9-a800-39fcd3eb609f', 'f07f1497-bfae-4f21-a492-7a99a4218b3c', '3156d9c1-ec6b-4f27-adac-d7e09b8a54d2', 'so no free money', 258),
  ('baec5d6c-c0a9-484e-af92-c47c9e0a8e44', 'a7037eb1-24a9-4cc9-a800-39fcd3eb609f', '0712eef6-6438-45f0-a642-71dd3e087cff', '0df19e66-076d-4a69-a0da-598653a01eed', 'so no free money', 219),
  ('3bd70480-9945-40d8-a0dd-753ae07cd3b3', 'a7037eb1-24a9-4cc9-a800-39fcd3eb609f', '4922ca7e-dff5-4594-a53e-8b3888903212', null, 'We have all asked it.', 259),
  ('726f06a4-ae65-46f3-ac0d-4900305d003c', 'dc795d43-2847-4aa4-abad-270c1e73e5b0', '0baa50e8-b867-47be-a192-c23c5b07c039', null, 'Big buyers don''t love having one supplier. That''s most of my case, and it''s a slow one.', 421),
  ('7532004b-e14e-44bb-a012-cfdbbf38c9b1', 'dc795d43-2847-4aa4-abad-270c1e73e5b0', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', null, '"it''s the other one" is how I ended up with my dentist', 379),
  ('c38ddb36-3eb8-4885-aad6-fb3a0778f473', '8d729933-81d0-43b6-a0fb-27fc966df5ad', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', null, 'Best reason to sell there is.', 1374),
  ('bde3ed1f-60ba-4afa-abca-6a28fd8cbd2a', '8d729933-81d0-43b6-a0fb-27fc966df5ad', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', null, 'noooo lou', 1273),
  ('6c2d1414-b20d-4182-a7e1-e667e4ffc3e8', '13b217df-ec0e-47ec-ac3b-f10276280dc3', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', null, 'are you a good cook', 1512),
  ('f7aada14-c055-4242-ab45-68b81ff6203b', '13b217df-ec0e-47ec-ac3b-f10276280dc3', '91b535bd-6d32-45db-a122-eb8d2e8023ee', '6c2d1414-b20d-4182-a7e1-e667e4ffc3e8', 'That''s the problem, he wins either way.', 1376),
  ('40e21d60-d10e-4ca1-a487-2103f2312388', '8a83c825-1bb1-47a6-a646-4c68866aa765', '91b535bd-6d32-45db-a122-eb8d2e8023ee', null, 'I cancelled twice this year and came back both times, for what it''s worth.', 1724),
  ('ba2e3360-8304-4e5e-a390-4c69cf0c5c4d', '8a83c825-1bb1-47a6-a646-4c68866aa765', '0baa50e8-b867-47be-a192-c23c5b07c039', '40e21d60-d10e-4ca1-a487-2103f2312388', 'That might be the bull case, actually.', 1667),
  ('0e5c9856-df96-4bd2-a1e4-46c48cf8cffb', '8a83c825-1bb1-47a6-a646-4c68866aa765', '9abb9e68-b455-4740-ad69-968d8fd085ca', null, 'Same question here. No good answer.', 1634),
  ('80380203-05bb-4d3b-aa0c-b05ba7da707d', 'f9a5c314-da23-42f5-a879-4f74b2f1bf0b', '21b62316-e0e2-4116-a22f-c1048acd6ad5', null, 'Stealing this.', 3022),
  ('5757d17e-3746-48ef-a5db-a2cb12f72473', 'f9a5c314-da23-42f5-a879-4f74b2f1bf0b', 'f07f1497-bfae-4f21-a492-7a99a4218b3c', null, 'what was the one that didn''t make it', 2962),
  ('f12040a2-e609-4007-a015-a6477cc5bb81', 'f9a5c314-da23-42f5-a879-4f74b2f1bf0b', '0712eef6-6438-45f0-a642-71dd3e087cff', '5757d17e-3746-48ef-a5db-a2cb12f72473', 'not telling you, you''ll buy it', 2867),
  ('14a2b08f-efbb-496a-a0a3-60e81269b9d4', '9990000b-2df2-458d-a6e3-a4f1e3e5cd00', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', null, 'early is a nice word for it', 3317),
  ('f50afb5c-3aa2-4a2c-a7f9-34001bde4684', '9990000b-2df2-458d-a6e3-a4f1e3e5cd00', '9abb9e68-b455-4740-ad69-968d8fd085ca', '14a2b08f-efbb-496a-a0a3-60e81269b9d4', 'I''m aware', 3188),
  ('20407d0b-cfc0-4550-a9d2-b7d7eab053eb', '8ff191d3-d20e-482d-a79b-566b360e409e', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', null, 'Which one? This matters.', 4263),
  ('3bd143f6-a096-43cb-a26d-84e15a67747e', '30ed1a20-0a25-4dd9-a2ac-fc2d3021d64e', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', null, 'Colorado.', 8693)
) v(id, post, author, parent, body, mins)
on conflict (id) do nothing;
insert into public.likes (post_id, user_id, at)
select v.post::uuid, v.who::uuid, now() - v.mins * interval '1 minute' from (values
  ('a9b4449c-7635-4c7e-a868-4cb5167ab0ed', '0baa50e8-b867-47be-a192-c23c5b07c039', 1.4),
  ('a9b4449c-7635-4c7e-a868-4cb5167ab0ed', '21b62316-e0e2-4116-a22f-c1048acd6ad5', 3.7),
  ('a9b4449c-7635-4c7e-a868-4cb5167ab0ed', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', 5.3),
  ('a9b4449c-7635-4c7e-a868-4cb5167ab0ed', '4922ca7e-dff5-4594-a53e-8b3888903212', 1.9),
  ('70cd6df7-fda3-4d41-a67f-c25d44e614b8', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 11.8),
  ('70cd6df7-fda3-4d41-a67f-c25d44e614b8', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', 19.5),
  ('70cd6df7-fda3-4d41-a67f-c25d44e614b8', '4922ca7e-dff5-4594-a53e-8b3888903212', 6.0),
  ('4cba3874-dcae-4417-a356-49ad08962e0c', '91b535bd-6d32-45db-a122-eb8d2e8023ee', 31.0),
  ('4cba3874-dcae-4417-a356-49ad08962e0c', '9abb9e68-b455-4740-ad69-968d8fd085ca', 13.3),
  ('4cba3874-dcae-4417-a356-49ad08962e0c', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', 25.2),
  ('4cba3874-dcae-4417-a356-49ad08962e0c', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 30.3),
  ('4cba3874-dcae-4417-a356-49ad08962e0c', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 31.6),
  ('4cba3874-dcae-4417-a356-49ad08962e0c', '0712eef6-6438-45f0-a642-71dd3e087cff', 31.1),
  ('a9ac4dba-75ac-4cbc-abf4-4e83579cc970', '91b535bd-6d32-45db-a122-eb8d2e8023ee', 39.7),
  ('a9ac4dba-75ac-4cbc-abf4-4e83579cc970', '9abb9e68-b455-4740-ad69-968d8fd085ca', 26.9),
  ('230ebbb7-97af-41dc-a52f-c3b2989a9054', '91b535bd-6d32-45db-a122-eb8d2e8023ee', 154.7),
  ('230ebbb7-97af-41dc-a52f-c3b2989a9054', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', 139.7),
  ('230ebbb7-97af-41dc-a52f-c3b2989a9054', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 68.0),
  ('230ebbb7-97af-41dc-a52f-c3b2989a9054', '4922ca7e-dff5-4594-a53e-8b3888903212', 120.1),
  ('230ebbb7-97af-41dc-a52f-c3b2989a9054', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', 112.3),
  ('230ebbb7-97af-41dc-a52f-c3b2989a9054', 'f07f1497-bfae-4f21-a492-7a99a4218b3c', 167.5),
  ('230ebbb7-97af-41dc-a52f-c3b2989a9054', '0712eef6-6438-45f0-a642-71dd3e087cff', 144.5),
  ('230ebbb7-97af-41dc-a52f-c3b2989a9054', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', 74.9),
  ('230ebbb7-97af-41dc-a52f-c3b2989a9054', '9abb9e68-b455-4740-ad69-968d8fd085ca', 184.0),
  ('230ebbb7-97af-41dc-a52f-c3b2989a9054', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', 48.2),
  ('230ebbb7-97af-41dc-a52f-c3b2989a9054', '21b62316-e0e2-4116-a22f-c1048acd6ad5', 95.4),
  ('230ebbb7-97af-41dc-a52f-c3b2989a9054', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 148.9),
  ('7cd2cfa2-7c04-4389-aae4-f17622082465', '0baa50e8-b867-47be-a192-c23c5b07c039', 105.0),
  ('7cd2cfa2-7c04-4389-aae4-f17622082465', '21b62316-e0e2-4116-a22f-c1048acd6ad5', 133.6),
  ('7cd2cfa2-7c04-4389-aae4-f17622082465', '4922ca7e-dff5-4594-a53e-8b3888903212', 192.2),
  ('7cd2cfa2-7c04-4389-aae4-f17622082465', '91b535bd-6d32-45db-a122-eb8d2e8023ee', 50.0),
  ('7cd2cfa2-7c04-4389-aae4-f17622082465', 'f07f1497-bfae-4f21-a492-7a99a4218b3c', 54.9),
  ('7cd2cfa2-7c04-4389-aae4-f17622082465', '9abb9e68-b455-4740-ad69-968d8fd085ca', 89.3),
  ('7cd2cfa2-7c04-4389-aae4-f17622082465', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 172.7),
  ('a7037eb1-24a9-4cc9-a800-39fcd3eb609f', '0712eef6-6438-45f0-a642-71dd3e087cff', 129.1),
  ('a7037eb1-24a9-4cc9-a800-39fcd3eb609f', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', 272.6),
  ('a7037eb1-24a9-4cc9-a800-39fcd3eb609f', '0baa50e8-b867-47be-a192-c23c5b07c039', 131.2),
  ('dc795d43-2847-4aa4-abad-270c1e73e5b0', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 325.2),
  ('dc795d43-2847-4aa4-abad-270c1e73e5b0', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', 205.6),
  ('dc795d43-2847-4aa4-abad-270c1e73e5b0', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 387.8),
  ('dc795d43-2847-4aa4-abad-270c1e73e5b0', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', 240.2),
  ('cf3f9b79-9f0e-47dc-a02f-1f55aba22689', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', 439.0),
  ('cf3f9b79-9f0e-47dc-a02f-1f55aba22689', 'f07f1497-bfae-4f21-a492-7a99a4218b3c', 458.4),
  ('cf3f9b79-9f0e-47dc-a02f-1f55aba22689', '4922ca7e-dff5-4594-a53e-8b3888903212', 203.1),
  ('cf3f9b79-9f0e-47dc-a02f-1f55aba22689', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 262.8),
  ('cf3f9b79-9f0e-47dc-a02f-1f55aba22689', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', 238.2),
  ('8d729933-81d0-43b6-a0fb-27fc966df5ad', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', 1024.0),
  ('8d729933-81d0-43b6-a0fb-27fc966df5ad', '21b62316-e0e2-4116-a22f-c1048acd6ad5', 241.6),
  ('8d729933-81d0-43b6-a0fb-27fc966df5ad', '9abb9e68-b455-4740-ad69-968d8fd085ca', 1232.9),
  ('8d729933-81d0-43b6-a0fb-27fc966df5ad', '0baa50e8-b867-47be-a192-c23c5b07c039', 447.7),
  ('8d729933-81d0-43b6-a0fb-27fc966df5ad', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', 568.2),
  ('13b217df-ec0e-47ec-ac3b-f10276280dc3', '4922ca7e-dff5-4594-a53e-8b3888903212', 1444.4),
  ('13b217df-ec0e-47ec-ac3b-f10276280dc3', '9abb9e68-b455-4740-ad69-968d8fd085ca', 1285.6),
  ('13b217df-ec0e-47ec-ac3b-f10276280dc3', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', 1411.2),
  ('13b217df-ec0e-47ec-ac3b-f10276280dc3', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', 1309.4),
  ('13b217df-ec0e-47ec-ac3b-f10276280dc3', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 770.5),
  ('13b217df-ec0e-47ec-ac3b-f10276280dc3', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 779.3),
  ('13b217df-ec0e-47ec-ac3b-f10276280dc3', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', 386.7),
  ('8a83c825-1bb1-47a6-a646-4c68866aa765', '21b62316-e0e2-4116-a22f-c1048acd6ad5', 788.4),
  ('8a83c825-1bb1-47a6-a646-4c68866aa765', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', 358.8),
  ('8a83c825-1bb1-47a6-a646-4c68866aa765', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', 280.5),
  ('8a83c825-1bb1-47a6-a646-4c68866aa765', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', 506.3),
  ('8a83c825-1bb1-47a6-a646-4c68866aa765', '9abb9e68-b455-4740-ad69-968d8fd085ca', 431.8),
  ('f9a5c314-da23-42f5-a879-4f74b2f1bf0b', '4922ca7e-dff5-4594-a53e-8b3888903212', 1625.0),
  ('f9a5c314-da23-42f5-a879-4f74b2f1bf0b', 'f07f1497-bfae-4f21-a492-7a99a4218b3c', 743.8),
  ('f9a5c314-da23-42f5-a879-4f74b2f1bf0b', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', 1659.2),
  ('f9a5c314-da23-42f5-a879-4f74b2f1bf0b', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 2862.0),
  ('f9a5c314-da23-42f5-a879-4f74b2f1bf0b', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', 1640.4),
  ('f9a5c314-da23-42f5-a879-4f74b2f1bf0b', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 1226.4),
  ('9990000b-2df2-458d-a6e3-a4f1e3e5cd00', '0baa50e8-b867-47be-a192-c23c5b07c039', 2752.3),
  ('9990000b-2df2-458d-a6e3-a4f1e3e5cd00', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 944.9),
  ('9990000b-2df2-458d-a6e3-a4f1e3e5cd00', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', 570.3),
  ('8ff191d3-d20e-482d-a79b-566b360e409e', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', 3326.4),
  ('8ff191d3-d20e-482d-a79b-566b360e409e', '0712eef6-6438-45f0-a642-71dd3e087cff', 1708.1),
  ('8ff191d3-d20e-482d-a79b-566b360e409e', '4922ca7e-dff5-4594-a53e-8b3888903212', 2921.1),
  ('8ff191d3-d20e-482d-a79b-566b360e409e', '21b62316-e0e2-4116-a22f-c1048acd6ad5', 979.7),
  ('6cc35b81-bc07-427b-aed2-3362f27af70e', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 2824.2),
  ('6cc35b81-bc07-427b-aed2-3362f27af70e', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 1806.7),
  ('d36bbe5c-a1cb-47fa-ae24-5c54c722adb5', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', 4249.4),
  ('d36bbe5c-a1cb-47fa-ae24-5c54c722adb5', '4922ca7e-dff5-4594-a53e-8b3888903212', 3272.7),
  ('d36bbe5c-a1cb-47fa-ae24-5c54c722adb5', '0712eef6-6438-45f0-a642-71dd3e087cff', 1304.6),
  ('d36bbe5c-a1cb-47fa-ae24-5c54c722adb5', '0baa50e8-b867-47be-a192-c23c5b07c039', 1298.3),
  ('d36bbe5c-a1cb-47fa-ae24-5c54c722adb5', 'f07f1497-bfae-4f21-a492-7a99a4218b3c', 2813.8),
  ('d36bbe5c-a1cb-47fa-ae24-5c54c722adb5', '9abb9e68-b455-4740-ad69-968d8fd085ca', 2691.8),
  ('d36bbe5c-a1cb-47fa-ae24-5c54c722adb5', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', 5303.4),
  ('d36bbe5c-a1cb-47fa-ae24-5c54c722adb5', '21b62316-e0e2-4116-a22f-c1048acd6ad5', 6894.3),
  ('d36bbe5c-a1cb-47fa-ae24-5c54c722adb5', '91b535bd-6d32-45db-a122-eb8d2e8023ee', 3825.1),
  ('d36bbe5c-a1cb-47fa-ae24-5c54c722adb5', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 6776.8),
  ('d36bbe5c-a1cb-47fa-ae24-5c54c722adb5', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', 7084.3),
  ('d36bbe5c-a1cb-47fa-ae24-5c54c722adb5', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 6885.2),
  ('d36bbe5c-a1cb-47fa-ae24-5c54c722adb5', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', 3327.4),
  ('30ed1a20-0a25-4dd9-a2ac-fc2d3021d64e', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', 4697.0),
  ('30ed1a20-0a25-4dd9-a2ac-fc2d3021d64e', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 8219.6),
  ('30ed1a20-0a25-4dd9-a2ac-fc2d3021d64e', '9abb9e68-b455-4740-ad69-968d8fd085ca', 5591.4),
  ('30ed1a20-0a25-4dd9-a2ac-fc2d3021d64e', 'f07f1497-bfae-4f21-a492-7a99a4218b3c', 1327.5),
  ('30ed1a20-0a25-4dd9-a2ac-fc2d3021d64e', '0baa50e8-b867-47be-a192-c23c5b07c039', 7686.5)
) v(post, who, mins)
on conflict do nothing;
insert into public.posts (id, author, body, repost_of, created_at)
select v.id::uuid, v.author::uuid, '', v.post::uuid, now() - v.mins * interval '1 minute' from (values
  ('6ac9f5e8-a142-4b56-adb3-483a97ad644c', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 'd36bbe5c-a1cb-47fa-ae24-5c54c722adb5', 2924),
  ('12cc7422-fd18-42fb-ac3b-f151d3a0fa44', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', '230ebbb7-97af-41dc-a52f-c3b2989a9054', 131),
  ('d63141ac-164f-4345-aaa7-b0e056062ddc', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', 'f9a5c314-da23-42f5-a879-4f74b2f1bf0b', 1842)
) v(id, author, post, mins)
on conflict do nothing;
insert into public.follows (follower, followee)
select v.a::uuid, v.b::uuid from (values
  ('7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', '21b62316-e0e2-4116-a22f-c1048acd6ad5'),
  ('7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b'),
  ('7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5'),
  ('7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff'),
  ('7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', '0baa50e8-b867-47be-a192-c23c5b07c039'),
  ('21b62316-e0e2-4116-a22f-c1048acd6ad5', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4'),
  ('21b62316-e0e2-4116-a22f-c1048acd6ad5', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b'),
  ('21b62316-e0e2-4116-a22f-c1048acd6ad5', 'f07f1497-bfae-4f21-a492-7a99a4218b3c'),
  ('9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11'),
  ('9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4'),
  ('9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b'),
  ('9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', 'f07f1497-bfae-4f21-a492-7a99a4218b3c'),
  ('9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4'),
  ('9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', '91b535bd-6d32-45db-a122-eb8d2e8023ee'),
  ('9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee', '0712eef6-6438-45f0-a642-71dd3e087cff'),
  ('ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee'),
  ('ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b'),
  ('ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', 'f07f1497-bfae-4f21-a492-7a99a4218b3c'),
  ('ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', '0baa50e8-b867-47be-a192-c23c5b07c039'),
  ('6e9c2693-0235-4ec2-a95d-da4c6eafb80b', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11'),
  ('6e9c2693-0235-4ec2-a95d-da4c6eafb80b', '21b62316-e0e2-4116-a22f-c1048acd6ad5'),
  ('6e9c2693-0235-4ec2-a95d-da4c6eafb80b', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4'),
  ('6e9c2693-0235-4ec2-a95d-da4c6eafb80b', '4922ca7e-dff5-4594-a53e-8b3888903212'),
  ('6e9c2693-0235-4ec2-a95d-da4c6eafb80b', '0baa50e8-b867-47be-a192-c23c5b07c039'),
  ('6e9c2693-0235-4ec2-a95d-da4c6eafb80b', '0712eef6-6438-45f0-a642-71dd3e087cff'),
  ('cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b'),
  ('cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', 'f07f1497-bfae-4f21-a492-7a99a4218b3c'),
  ('cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff'),
  ('cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4'),
  ('cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', '91b535bd-6d32-45db-a122-eb8d2e8023ee'),
  ('cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', '0712eef6-6438-45f0-a642-71dd3e087cff'),
  ('f07f1497-bfae-4f21-a492-7a99a4218b3c', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee'),
  ('f07f1497-bfae-4f21-a492-7a99a4218b3c', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4'),
  ('f07f1497-bfae-4f21-a492-7a99a4218b3c', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b'),
  ('f07f1497-bfae-4f21-a492-7a99a4218b3c', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4'),
  ('2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11'),
  ('2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee'),
  ('2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4'),
  ('2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b'),
  ('2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4'),
  ('2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', '4922ca7e-dff5-4594-a53e-8b3888903212'),
  ('2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', '91b535bd-6d32-45db-a122-eb8d2e8023ee'),
  ('0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11'),
  ('0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', '21b62316-e0e2-4116-a22f-c1048acd6ad5'),
  ('0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee'),
  ('0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4'),
  ('0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b'),
  ('0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5'),
  ('0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff'),
  ('0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', '91b535bd-6d32-45db-a122-eb8d2e8023ee'),
  ('4922ca7e-dff5-4594-a53e-8b3888903212', '21b62316-e0e2-4116-a22f-c1048acd6ad5'),
  ('4922ca7e-dff5-4594-a53e-8b3888903212', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee'),
  ('4922ca7e-dff5-4594-a53e-8b3888903212', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4'),
  ('4922ca7e-dff5-4594-a53e-8b3888903212', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b'),
  ('4922ca7e-dff5-4594-a53e-8b3888903212', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff'),
  ('4922ca7e-dff5-4594-a53e-8b3888903212', '91b535bd-6d32-45db-a122-eb8d2e8023ee'),
  ('4922ca7e-dff5-4594-a53e-8b3888903212', '0712eef6-6438-45f0-a642-71dd3e087cff'),
  ('91b535bd-6d32-45db-a122-eb8d2e8023ee', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11'),
  ('91b535bd-6d32-45db-a122-eb8d2e8023ee', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee'),
  ('91b535bd-6d32-45db-a122-eb8d2e8023ee', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4'),
  ('91b535bd-6d32-45db-a122-eb8d2e8023ee', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5'),
  ('91b535bd-6d32-45db-a122-eb8d2e8023ee', '0712eef6-6438-45f0-a642-71dd3e087cff'),
  ('0baa50e8-b867-47be-a192-c23c5b07c039', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee'),
  ('0baa50e8-b867-47be-a192-c23c5b07c039', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4'),
  ('0baa50e8-b867-47be-a192-c23c5b07c039', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b'),
  ('0baa50e8-b867-47be-a192-c23c5b07c039', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5'),
  ('0baa50e8-b867-47be-a192-c23c5b07c039', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff'),
  ('0baa50e8-b867-47be-a192-c23c5b07c039', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4'),
  ('0baa50e8-b867-47be-a192-c23c5b07c039', '4922ca7e-dff5-4594-a53e-8b3888903212'),
  ('0baa50e8-b867-47be-a192-c23c5b07c039', '91b535bd-6d32-45db-a122-eb8d2e8023ee'),
  ('0712eef6-6438-45f0-a642-71dd3e087cff', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11'),
  ('0712eef6-6438-45f0-a642-71dd3e087cff', '21b62316-e0e2-4116-a22f-c1048acd6ad5'),
  ('0712eef6-6438-45f0-a642-71dd3e087cff', '9bdc905d-0697-4ea5-af4b-df1a6cb6c8ee'),
  ('0712eef6-6438-45f0-a642-71dd3e087cff', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b'),
  ('0712eef6-6438-45f0-a642-71dd3e087cff', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff'),
  ('0712eef6-6438-45f0-a642-71dd3e087cff', '0baa50e8-b867-47be-a192-c23c5b07c039'),
  ('0712eef6-6438-45f0-a642-71dd3e087cff', '9abb9e68-b455-4740-ad69-968d8fd085ca'),
  ('9abb9e68-b455-4740-ad69-968d8fd085ca', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4'),
  ('9abb9e68-b455-4740-ad69-968d8fd085ca', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b'),
  ('9abb9e68-b455-4740-ad69-968d8fd085ca', '4922ca7e-dff5-4594-a53e-8b3888903212'),
  ('9abb9e68-b455-4740-ad69-968d8fd085ca', '91b535bd-6d32-45db-a122-eb8d2e8023ee'),
  ('9abb9e68-b455-4740-ad69-968d8fd085ca', '0baa50e8-b867-47be-a192-c23c5b07c039')
) v(a, b)
on conflict do nothing;

-- Run again later: slide everything forward so the newest post is 6 minutes old.
create temp table sample_shift on commit drop as
  select now() - interval '6 minutes' - max(p.created_at) as by
  from public.posts p join auth.users u on u.id = p.author where u.email like '%@sample.cactus.invalid';
update public.comments c set created_at = least(c.created_at + s.by, now()) from sample_shift s, public.posts p, auth.users u
  where p.id = c.post_id and u.id = p.author and u.email like '%@sample.cactus.invalid' and s.by > interval '1 minute';
update public.posts p set created_at = p.created_at + s.by from sample_shift s, auth.users u
  where u.id = p.author and u.email like '%@sample.cactus.invalid' and s.by > interval '1 minute';

-- Clubs. Buys are at the real closing prices from Friday, Dec 18.
do $$
declare club uuid; conv uuid; prop uuid;
begin
  if not exists (select 1 from public.clubs where id = 'e545fb6d-3385-4b12-acbc-f84378007f47') then
    insert into public.clubs (id, slug, name, code, created_by, start_cents, cash_cents, settings, created_at) values ('e545fb6d-3385-4b12-acbc-f84378007f47', 'thursday-night-money-e545', 'Thursday Night Money', 'WWWWWW', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 200000, 377294, '{"club.description": "Friends from the Thursday trivia team. One vote a week, no lectures.", "club.visibility": "public-open", "club.votingTime": "custom", "club.votingTime.custom": "24:00"}', timestamp '2026-12-18 10:00' at time zone 'America/New_York');
    insert into public.conversations (id, kind, club_id, created_at) values ('a86e3f28-fc70-44fa-a2ee-057182c728b1', 'club', 'e545fb6d-3385-4b12-acbc-f84378007f47', timestamp '2026-12-18 10:00' at time zone 'America/New_York');
    insert into public.club_members (club_id, user_id, paid_in_cents, stake, joined_at) values ('e545fb6d-3385-4b12-acbc-f84378007f47', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 200000, 200000::numeric / 700000, timestamp '2026-12-18 10:00' at time zone 'America/New_York');
    insert into public.club_flows (club_id, user_id, kind, amount_cents, at) values ('e545fb6d-3385-4b12-acbc-f84378007f47', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 'start', 200000, timestamp '2026-12-18 10:00' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('a86e3f28-fc70-44fa-a2ee-057182c728b1', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 'trade', 'Dani started the club with $2,000.00', timestamp '2026-12-18 10:00' at time zone 'America/New_York');
    insert into public.club_members (club_id, user_id, paid_in_cents, stake, joined_at) values ('e545fb6d-3385-4b12-acbc-f84378007f47', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', 150000, 150000::numeric / 700000, timestamp '2026-12-18 10:07' at time zone 'America/New_York');
    insert into public.club_flows (club_id, user_id, kind, amount_cents, at) values ('e545fb6d-3385-4b12-acbc-f84378007f47', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', 'join', 150000, timestamp '2026-12-18 10:07' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('a86e3f28-fc70-44fa-a2ee-057182c728b1', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', 'trade', 'Tess joined with $1,500.00', timestamp '2026-12-18 10:07' at time zone 'America/New_York');
    insert into public.club_members (club_id, user_id, paid_in_cents, stake, joined_at) values ('e545fb6d-3385-4b12-acbc-f84378007f47', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', 250000, 250000::numeric / 700000, timestamp '2026-12-18 10:14' at time zone 'America/New_York');
    insert into public.club_flows (club_id, user_id, kind, amount_cents, at) values ('e545fb6d-3385-4b12-acbc-f84378007f47', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', 'join', 250000, timestamp '2026-12-18 10:14' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('a86e3f28-fc70-44fa-a2ee-057182c728b1', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', 'trade', 'bigmike joined with $2,500.00', timestamp '2026-12-18 10:14' at time zone 'America/New_York');
    insert into public.club_members (club_id, user_id, paid_in_cents, stake, joined_at) values ('e545fb6d-3385-4b12-acbc-f84378007f47', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 100000, 100000::numeric / 700000, timestamp '2026-12-18 10:21' at time zone 'America/New_York');
    insert into public.club_flows (club_id, user_id, kind, amount_cents, at) values ('e545fb6d-3385-4b12-acbc-f84378007f47', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 'join', 100000, timestamp '2026-12-18 10:21' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('a86e3f28-fc70-44fa-a2ee-057182c728b1', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 'trade', 'June joined with $1,000.00', timestamp '2026-12-18 10:21' at time zone 'America/New_York');
    insert into public.trades (club_id, symbol, shares, price_cents, at) values ('e545fb6d-3385-4b12-acbc-f84378007f47', 'SPY', 4, 72739, timestamp '2026-12-18 16:00' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('a86e3f28-fc70-44fa-a2ee-057182c728b1', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 'trade', 'Club bought 4 SPY at $727.39', timestamp '2026-12-18 16:00' at time zone 'America/New_York');
    insert into public.trades (club_id, symbol, shares, price_cents, at) values ('e545fb6d-3385-4b12-acbc-f84378007f47', 'NKE', 10, 3175, timestamp '2026-12-18 16:01' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('a86e3f28-fc70-44fa-a2ee-057182c728b1', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 'trade', 'Club bought 10 NKE at $31.75', timestamp '2026-12-18 16:01' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('a86e3f28-fc70-44fa-a2ee-057182c728b1', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', 'msg', 'ok I''m in. what are we not allowed to buy', least(timestamp '2026-12-18 14:31' at time zone 'America/New_York', now()));
    insert into public.messages (conversation_id, sender, kind, body, at) values ('a86e3f28-fc70-44fa-a2ee-057182c728b1', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', 'msg', 'nothing. democracy', least(timestamp '2026-12-18 14:33' at time zone 'America/New_York', now()));
    insert into public.messages (conversation_id, sender, kind, body, at) values ('a86e3f28-fc70-44fa-a2ee-057182c728b1', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 'msg', 'Half SPY, half whatever mike is wearing', least(timestamp '2026-12-18 14:40' at time zone 'America/New_York', now()));
    insert into public.messages (conversation_id, sender, kind, body, at) values ('a86e3f28-fc70-44fa-a2ee-057182c728b1', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', 'msg', 'NKE then', least(timestamp '2026-12-18 14:41' at time zone 'America/New_York', now()));
    insert into public.messages (conversation_id, sender, kind, body, at) values ('a86e3f28-fc70-44fa-a2ee-057182c728b1', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 'msg', 'I voted yes so he would stop texting me', least(timestamp '2026-12-18 16:20' at time zone 'America/New_York', now()));
    insert into public.messages (conversation_id, sender, kind, body, at) values ('a86e3f28-fc70-44fa-a2ee-057182c728b1', '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 'msg', 'Can we add a little QQQ? Just one share.', least(timestamp '2026-12-21 19:02' at time zone 'America/New_York', now()));
    insert into public.messages (conversation_id, sender, kind, body, at) values ('a86e3f28-fc70-44fa-a2ee-057182c728b1', '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 'msg', 'It''s mostly the same companies we already own though', least(timestamp '2026-12-21 19:10' at time zone 'America/New_York', now()));
    insert into public.messages (conversation_id, sender, kind, body, at) values ('a86e3f28-fc70-44fa-a2ee-057182c728b1', 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', 'msg', 'she''s right but I already voted', least(timestamp '2026-12-21 19:11' at time zone 'America/New_York', now()));
    insert into public.messages (conversation_id, sender, kind, body, at) values ('a86e3f28-fc70-44fa-a2ee-057182c728b1', 'ad6f19ab-0954-4f84-acb3-8fbf7897f0f4', 'msg', 'you can change it', least(timestamp '2026-12-21 19:16' at time zone 'America/New_York', now()));
  end if;
  if not exists (select 1 from public.clubs where id = 'a025c09d-c668-4c8c-a1ca-85204cd4e983') then
    insert into public.clubs (id, slug, name, code, created_by, start_cents, cash_cents, settings, created_at) values ('a025c09d-c668-4c8c-a1ca-85204cd4e983', 'second-opinion-a025', 'Second Opinion', '666666', '21b62316-e0e2-4116-a22f-c1048acd6ad5', 300000, 261050, '{"club.description": "Every idea needs a reason against it before we vote.", "club.visibility": "public-open", "club.votingTime": "custom", "club.votingTime.custom": "24:00"}', timestamp '2026-12-18 10:00' at time zone 'America/New_York');
    insert into public.conversations (id, kind, club_id, created_at) values ('4d0c13a4-6417-4dfc-acd7-e44c971a19fd', 'club', 'a025c09d-c668-4c8c-a1ca-85204cd4e983', timestamp '2026-12-18 10:00' at time zone 'America/New_York');
    insert into public.club_members (club_id, user_id, paid_in_cents, stake, joined_at) values ('a025c09d-c668-4c8c-a1ca-85204cd4e983', '21b62316-e0e2-4116-a22f-c1048acd6ad5', 300000, 300000::numeric / 600000, timestamp '2026-12-18 10:00' at time zone 'America/New_York');
    insert into public.club_flows (club_id, user_id, kind, amount_cents, at) values ('a025c09d-c668-4c8c-a1ca-85204cd4e983', '21b62316-e0e2-4116-a22f-c1048acd6ad5', 'start', 300000, timestamp '2026-12-18 10:00' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('4d0c13a4-6417-4dfc-acd7-e44c971a19fd', '21b62316-e0e2-4116-a22f-c1048acd6ad5', 'trade', 'Hannah started the club with $3,000.00', timestamp '2026-12-18 10:00' at time zone 'America/New_York');
    insert into public.club_members (club_id, user_id, paid_in_cents, stake, joined_at) values ('a025c09d-c668-4c8c-a1ca-85204cd4e983', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', 300000, 300000::numeric / 600000, timestamp '2026-12-18 10:07' at time zone 'America/New_York');
    insert into public.club_flows (club_id, user_id, kind, amount_cents, at) values ('a025c09d-c668-4c8c-a1ca-85204cd4e983', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', 'join', 300000, timestamp '2026-12-18 10:07' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('4d0c13a4-6417-4dfc-acd7-e44c971a19fd', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', 'trade', 'Kofi joined with $3,000.00', timestamp '2026-12-18 10:07' at time zone 'America/New_York');
    insert into public.trades (club_id, symbol, shares, price_cents, at) values ('a025c09d-c668-4c8c-a1ca-85204cd4e983', 'QQQ', 5, 67790, timestamp '2026-12-18 16:00' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('4d0c13a4-6417-4dfc-acd7-e44c971a19fd', '21b62316-e0e2-4116-a22f-c1048acd6ad5', 'trade', 'Club bought 5 QQQ at $677.90', timestamp '2026-12-18 16:00' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('4d0c13a4-6417-4dfc-acd7-e44c971a19fd', '21b62316-e0e2-4116-a22f-c1048acd6ad5', 'msg', '5 shares of QQQ fits what we have. Any reason not to?', least(timestamp '2026-12-18 13:12' at time zone 'America/New_York', now()));
    insert into public.messages (conversation_id, sender, kind, body, at) values ('4d0c13a4-6417-4dfc-acd7-e44c971a19fd', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', 'msg', 'several, but none good enough', least(timestamp '2026-12-18 13:26' at time zone 'America/New_York', now()));
    insert into public.messages (conversation_id, sender, kind, body, at) values ('4d0c13a4-6417-4dfc-acd7-e44c971a19fd', '21b62316-e0e2-4116-a22f-c1048acd6ad5', 'msg', 'That should be the club motto.', least(timestamp '2026-12-18 13:27' at time zone 'America/New_York', now()));
    insert into public.messages (conversation_id, sender, kind, body, at) values ('4d0c13a4-6417-4dfc-acd7-e44c971a19fd', '2c76c69e-8d03-4ff4-a9e5-ee1f78bac1ff', 'msg', 'I am reading about AMD this week. Prepare to be mildly persuaded.', least(timestamp '2026-12-21 18:20' at time zone 'America/New_York', now()));
  end if;
  if not exists (select 1 from public.clubs where id = '558dca8b-a7a8-4fc4-aee2-1bdfd139b61b') then
    insert into public.clubs (id, slug, name, code, created_by, start_cents, cash_cents, settings, created_at) values ('558dca8b-a7a8-4fc4-aee2-1bdfd139b61b', 'slow-steady-558d', 'Slow & Steady', '222222', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 300000, 296605, '{"club.description": "Broad funds, long holds, very little drama.", "club.visibility": "public-open", "club.votingTime": "custom", "club.votingTime.custom": "24:00"}', timestamp '2026-12-18 10:00' at time zone 'America/New_York');
    insert into public.conversations (id, kind, club_id, created_at) values ('e547ec9c-4702-4b46-a9e0-db2b2af6a1ee', 'club', '558dca8b-a7a8-4fc4-aee2-1bdfd139b61b', timestamp '2026-12-18 10:00' at time zone 'America/New_York');
    insert into public.club_members (club_id, user_id, paid_in_cents, stake, joined_at) values ('558dca8b-a7a8-4fc4-aee2-1bdfd139b61b', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 300000, 300000::numeric / 1200000, timestamp '2026-12-18 10:00' at time zone 'America/New_York');
    insert into public.club_flows (club_id, user_id, kind, amount_cents, at) values ('558dca8b-a7a8-4fc4-aee2-1bdfd139b61b', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 'start', 300000, timestamp '2026-12-18 10:00' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('e547ec9c-4702-4b46-a9e0-db2b2af6a1ee', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 'trade', 'Walt started the club with $3,000.00', timestamp '2026-12-18 10:00' at time zone 'America/New_York');
    insert into public.club_members (club_id, user_id, paid_in_cents, stake, joined_at) values ('558dca8b-a7a8-4fc4-aee2-1bdfd139b61b', '4922ca7e-dff5-4594-a53e-8b3888903212', 200000, 200000::numeric / 1200000, timestamp '2026-12-18 10:07' at time zone 'America/New_York');
    insert into public.club_flows (club_id, user_id, kind, amount_cents, at) values ('558dca8b-a7a8-4fc4-aee2-1bdfd139b61b', '4922ca7e-dff5-4594-a53e-8b3888903212', 'join', 200000, timestamp '2026-12-18 10:07' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('e547ec9c-4702-4b46-a9e0-db2b2af6a1ee', '4922ca7e-dff5-4594-a53e-8b3888903212', 'trade', 'Lou joined with $2,000.00', timestamp '2026-12-18 10:07' at time zone 'America/New_York');
    insert into public.club_members (club_id, user_id, paid_in_cents, stake, joined_at) values ('558dca8b-a7a8-4fc4-aee2-1bdfd139b61b', '91b535bd-6d32-45db-a122-eb8d2e8023ee', 200000, 200000::numeric / 1200000, timestamp '2026-12-18 10:14' at time zone 'America/New_York');
    insert into public.club_flows (club_id, user_id, kind, amount_cents, at) values ('558dca8b-a7a8-4fc4-aee2-1bdfd139b61b', '91b535bd-6d32-45db-a122-eb8d2e8023ee', 'join', 200000, timestamp '2026-12-18 10:14' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('e547ec9c-4702-4b46-a9e0-db2b2af6a1ee', '91b535bd-6d32-45db-a122-eb8d2e8023ee', 'trade', 'Sophie joined with $2,000.00', timestamp '2026-12-18 10:14' at time zone 'America/New_York');
    insert into public.club_members (club_id, user_id, paid_in_cents, stake, joined_at) values ('558dca8b-a7a8-4fc4-aee2-1bdfd139b61b', '0712eef6-6438-45f0-a642-71dd3e087cff', 200000, 200000::numeric / 1200000, timestamp '2026-12-18 10:21' at time zone 'America/New_York');
    insert into public.club_flows (club_id, user_id, kind, amount_cents, at) values ('558dca8b-a7a8-4fc4-aee2-1bdfd139b61b', '0712eef6-6438-45f0-a642-71dd3e087cff', 'join', 200000, timestamp '2026-12-18 10:21' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('e547ec9c-4702-4b46-a9e0-db2b2af6a1ee', '0712eef6-6438-45f0-a642-71dd3e087cff', 'trade', 'Carmen joined with $2,000.00', timestamp '2026-12-18 10:21' at time zone 'America/New_York');
    insert into public.club_members (club_id, user_id, paid_in_cents, stake, joined_at) values ('558dca8b-a7a8-4fc4-aee2-1bdfd139b61b', '0baa50e8-b867-47be-a192-c23c5b07c039', 200000, 200000::numeric / 1200000, timestamp '2026-12-18 10:28' at time zone 'America/New_York');
    insert into public.club_flows (club_id, user_id, kind, amount_cents, at) values ('558dca8b-a7a8-4fc4-aee2-1bdfd139b61b', '0baa50e8-b867-47be-a192-c23c5b07c039', 'join', 200000, timestamp '2026-12-18 10:28' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('e547ec9c-4702-4b46-a9e0-db2b2af6a1ee', '0baa50e8-b867-47be-a192-c23c5b07c039', 'trade', 'Ruben joined with $2,000.00', timestamp '2026-12-18 10:28' at time zone 'America/New_York');
    insert into public.club_members (club_id, user_id, paid_in_cents, stake, joined_at) values ('558dca8b-a7a8-4fc4-aee2-1bdfd139b61b', '9abb9e68-b455-4740-ad69-968d8fd085ca', 100000, 100000::numeric / 1200000, timestamp '2026-12-18 10:35' at time zone 'America/New_York');
    insert into public.club_flows (club_id, user_id, kind, amount_cents, at) values ('558dca8b-a7a8-4fc4-aee2-1bdfd139b61b', '9abb9e68-b455-4740-ad69-968d8fd085ca', 'join', 100000, timestamp '2026-12-18 10:35' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('e547ec9c-4702-4b46-a9e0-db2b2af6a1ee', '9abb9e68-b455-4740-ad69-968d8fd085ca', 'trade', 'marcus joined with $1,000.00', timestamp '2026-12-18 10:35' at time zone 'America/New_York');
    insert into public.trades (club_id, symbol, shares, price_cents, at) values ('558dca8b-a7a8-4fc4-aee2-1bdfd139b61b', 'VTI', 15, 35980, timestamp '2026-12-18 16:00' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('e547ec9c-4702-4b46-a9e0-db2b2af6a1ee', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 'trade', 'Club bought 15 VTI at $359.80', timestamp '2026-12-18 16:00' at time zone 'America/New_York');
    insert into public.trades (club_id, symbol, shares, price_cents, at) values ('558dca8b-a7a8-4fc4-aee2-1bdfd139b61b', 'SPY', 5, 72739, timestamp '2026-12-18 16:01' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('e547ec9c-4702-4b46-a9e0-db2b2af6a1ee', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 'trade', 'Club bought 5 SPY at $727.39', timestamp '2026-12-18 16:01' at time zone 'America/New_York');
    insert into public.messages (conversation_id, sender, kind, body, at) values ('e547ec9c-4702-4b46-a9e0-db2b2af6a1ee', '6e9c2693-0235-4ec2-a95d-da4c6eafb80b', 'msg', 'I''d start with VTI and then go fishing.', least(timestamp '2026-12-18 11:05' at time zone 'America/New_York', now()));
    insert into public.messages (conversation_id, sender, kind, body, at) values ('e547ec9c-4702-4b46-a9e0-db2b2af6a1ee', '0712eef6-6438-45f0-a642-71dd3e087cff', 'msg', 'Agreed on both.', least(timestamp '2026-12-18 11:20' at time zone 'America/New_York', now()));
    insert into public.messages (conversation_id, sender, kind, body, at) values ('e547ec9c-4702-4b46-a9e0-db2b2af6a1ee', '91b535bd-6d32-45db-a122-eb8d2e8023ee', 'msg', 'just got off shift, what did we buy', least(timestamp '2026-12-18 17:45' at time zone 'America/New_York', now()));
    insert into public.messages (conversation_id, sender, kind, body, at) values ('e547ec9c-4702-4b46-a9e0-db2b2af6a1ee', '4922ca7e-dff5-4594-a53e-8b3888903212', 'msg', 'Everything, technically.', least(timestamp '2026-12-18 17:52' at time zone 'America/New_York', now()));
    insert into public.messages (conversation_id, sender, kind, body, at) values ('e547ec9c-4702-4b46-a9e0-db2b2af6a1ee', '0712eef6-6438-45f0-a642-71dd3e087cff', 'msg', 'Who voted no? I''m not mad', least(timestamp '2026-12-19 10:08' at time zone 'America/New_York', now()));
    insert into public.messages (conversation_id, sender, kind, body, at) values ('e547ec9c-4702-4b46-a9e0-db2b2af6a1ee', '9abb9e68-b455-4740-ad69-968d8fd085ca', 'msg', 'Me. It''s always me.', least(timestamp '2026-12-19 10:31' at time zone 'America/New_York', now()));
  end if;
  -- An open vote in Thursday Night Money: 2 yes, 1 no, one still to vote.
  club := 'e545fb6d-3385-4b12-acbc-f84378007f47'; conv := 'a86e3f28-fc70-44fa-a2ee-057182c728b1';
  if not exists (select 1 from public.proposals where club_id = club and status = 'open' and closes_at > now()) then
    insert into public.proposals (club_id, proposer, kind, action, symbol, shares, price_cents, note, closes_at)
      values (club, '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 'trade', 'Buy', 'QQQ', 1, public.price_of('{}'::jsonb, 'QQQ'), 'A bit more tech than SPY gives us. Small on purpose.', now() + interval '24 hours') returning id into prop;
    insert into public.votes (proposal_id, user_id, choice) values (prop, '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 'yes'), (prop, 'cfe7b086-ea3f-41eb-a1e5-654eadbcbff5', 'yes'), (prop, '0b0b00cf-5768-48a6-ab07-36f0ed31f0b4', 'no');
    insert into public.messages (conversation_id, sender, kind, body, proposal_id) values (conv, '7f0cf819-ca9c-488d-a78a-b1bfd6a80c11', 'proposal', '', prop);
  end if;
end $$;

commit;

-- Check: should say 14 people, 18 posts, 3 clubs.
select (select count(*) from auth.users where email like '%@sample.cactus.invalid') as people,
       (select count(*) from public.posts p join auth.users u on u.id = p.author where u.email like '%@sample.cactus.invalid' and p.repost_of is null) as posts,
       (select count(*) from public.clubs c join auth.users u on u.id = c.created_by where u.email like '%@sample.cactus.invalid') as clubs;
