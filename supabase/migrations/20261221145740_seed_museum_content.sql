/*
# PROJECT FOREVER — seed museum content (all rows labeled is_sample = true)

1. Purpose
Fills the museum with clearly-labeled sample content so the experience feels alive before
real family photos and stories are added. Everything is replaceable through the admin area.

2. Data
- Family: "The Forever Family" (slug: forever-family, fixed invite code 'forever2027').
- Six collections: Growing Up, Family Adventures, Celebrations, Everyday Magic, Big Milestones, Just Because.
- Eight sample memories across collections (Pexels placeholder photos).
- Three letters: Amma, Appa, and family.
- Seven Hall of Fame items across awards / legends / traditions / stories.
- Six 2027 bucket-list goals (two marked done for the progress demo).
- One open poll with three options (created_by left NULL) and one active challenge.
- Chat, forum threads and wall notes require a real author profile, so they start empty and
  fill in at runtime once members join.

3. Security
- No grants or policy changes. All sample rows carry is_sample = true and are labeled in the UI.
*/

INSERT INTO families (id, name, slug, invite_code)
VALUES ('00000000-0000-0000-0000-0000000000f1', 'The Forever Family', 'forever-family', 'forever2027')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO collections (id, family_id, slug, title, description, sort_order) VALUES
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000f1', 'growing-up', 'Growing Up', 'First steps, first words, scraped knees and brave hearts. The early chapters.', 1),
  ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000f1', 'family-adventures', 'Family Adventures', 'Roads taken, maps ignored. Every trip that turned into a story.', 2),
  ('30000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-0000000000f1', 'celebrations', 'Celebrations', 'Cakes, candles, and the loud joyful chaos of us together.', 3),
  ('40000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-0000000000f1', 'everyday-magic', 'Everyday Magic', 'Ordinary evenings that somehow became the ones we remember most.', 4),
  ('50000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-0000000000f1', 'big-milestones', 'Big Milestones', 'The graduations, the firsts, the proud tears. The moments that changed us.', 5),
  ('60000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-0000000000f1', 'just-because', 'Just Because', 'No occasion needed. Just love, caught on camera.', 6)
ON CONFLICT (family_id, slug) DO NOTHING;

INSERT INTO memories (family_id, collection_id, title, description, memory_date, people, photo_url, status, is_sample) VALUES
  ('00000000-0000-0000-0000-0000000000f1', '10000000-0000-0000-0000-000000000001', 'First Day of School, All Over Again', 'A sample memory. The morning felt enormous — new shoes, new bag, and Amma adjusting the collar one more time than necessary. Sample photo shown until real family photos are added.', '2010-06-01', ARRAY['Amma', 'Appa'], 'https://images.pexels.com/photos/5212317/pexels-photo-5212317.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'approved', true),
  ('00000000-0000-0000-0000-0000000000f1', '10000000-0000-0000-0000-000000000001', 'The Training Wheels Come Off', 'A sample memory. Three tries, one scraped knee, and then — freedom. Appa ran the whole length of the street with one hand on the seat. Sample photo shown until real family photos are added.', '2011-08-14', ARRAY['Appa'], 'https://images.pexels.com/photos/1149831/pexels-photo-1149831.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'approved', true),
  ('00000000-0000-0000-0000-0000000000f1', '20000000-0000-0000-0000-000000000002', 'The Great Coast Road Trip', 'A sample memory. Four days, one playlist everyone secretly hated, and a trunk picnic that beat every restaurant. Sample photo shown until real family photos are added.', '2015-12-20', ARRAY['Everyone'], 'https://images.pexels.com/photos/12932548/pexels-photo-12932548.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'approved', true),
  ('00000000-0000-0000-0000-0000000000f1', '20000000-0000-0000-0000-000000000002', 'Sunset Stop, Nowhere in Particular', 'A sample memory. We pulled over just to watch the sky change, and nobody said much. Sample photo shown until real family photos are added.', '2015-12-21', ARRAY['Everyone'], 'https://images.pexels.com/photos/38474793/pexels-photo-38474793.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'approved', true),
  ('00000000-0000-0000-0000-0000000000f1', '30000000-0000-0000-0000-000000000003', 'Candles, Wishes, and Chaos', 'A sample memory. Everyone blew out the candles before the song finished. The wish still worked. Sample photo shown until real family photos are added.', '2018-03-10', ARRAY['Everyone'], 'https://images.pexels.com/photos/7328336/pexels-photo-7328336.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'approved', true),
  ('00000000-0000-0000-0000-0000000000f1', '40000000-0000-0000-0000-000000000004', 'Sunday Morning Pancakes', 'A sample memory. Amma''s kitchen, a very lopsided pancake tower, and nowhere else to be. Sample photo shown until real family photos are added.', '2019-07-07', ARRAY['Amma'], 'https://images.pexels.com/photos/5637911/pexels-photo-5637911.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'approved', true),
  ('00000000-0000-0000-0000-0000000000f1', '50000000-0000-0000-0000-000000000005', 'Graduation Day', 'A sample memory. Appa wore his best shirt. Amma brought a tissue. Nobody needed the program to know who was proudest. Sample photo shown until real family photos are added.', '2021-05-30', ARRAY['Amma', 'Appa'], 'https://images.pexels.com/photos/7944181/pexels-photo-7944181.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'approved', true),
  ('00000000-0000-0000-0000-0000000000f1', '60000000-0000-0000-0000-000000000006', 'The Backyard Picnic', 'A sample memory. No reason, no guests — just a blanket, a ball, and the whole afternoon. Sample photo shown until real family photos are added.', '2022-04-17', ARRAY['Everyone'], 'https://images.pexels.com/photos/7669127/pexels-photo-7669127.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'approved', true);

INSERT INTO letters (family_id, author, title, salutation, body, dedication, is_sample) VALUES
  ('00000000-0000-0000-0000-0000000000f1', 'amma', 'For Amma, With Everything', 'Dear Amma,', E'This is a sample letter — replace it with your own words in the admin area.\n\nYou are the quiet engine of this family. You noticed everything: the homework half-done, the mood behind a closed door, the extra spoonful nobody asked for. We saw you, even when we never said it.\n\nEvery good habit we have traces back to you. Every recipe that tastes like home. Every December that smells like this house. You built the ordinary days that turned out to be the best ones.\n\nWe love you more than we know how to say. So we built you a museum.', 'With all our love, always.', true),
  ('00000000-0000-0000-0000-0000000000f1', 'appa', 'For Appa, From All of Us', 'Dear Appa,', E'This is a sample letter — replace it with your own words in the admin area.\n\nYou taught us the things that never made it into speeches: how to fix what is broken, how to keep quiet and keep going, how to laugh at your own jokes twice as hard when nobody else does yet.\n\nYou carried more than you showed, and you showed up more than we ever thanked you for. That balance of strength and gentleness is the thing we are all still trying to learn from you.\n\nThis museum has a wing for the future, but everything good in it starts with you.', 'Your grateful family.', true),
  ('00000000-0000-0000-0000-0000000000f1', 'family', 'What This Family Stands For', 'To everyone who opens this book,', E'This is a sample letter — replace it with your own words in the admin area.\n\nWe are not a perfect family. We are a real one. We argue about directions and dessert. We show up anyway.\n\nThis museum is our answer to time: it moves, but we decided what stays. Every photo here is proof that we were together, happy, and completely unaware of how precious the moment was.\n\nHere is to the next chapter.', 'Forever, the whole family.', true);

INSERT INTO awards (family_id, kind, title, recipient, year, description, is_sample) VALUES
  ('00000000-0000-0000-0000-0000000000f1', 'award', 'The Last-Bite Award', 'Appa', 2018, 'A sample award. For the family champion who always volunteers to finish the dessert "so it does not go to waste."', true),
  ('00000000-0000-0000-0000-0000000000f1', 'award', 'Naptime Achievement Medal', 'Amma', 2019, 'A sample award. Amma once fell asleep during her own birthday movie night and woke up just in time for cake. Legendary.', true),
  ('00000000-0000-0000-0000-0000000000f1', 'legend', 'The Lunchbox Incident', 'Amma', 2016, 'A sample legend. The day the lunchbox opened in the car. We still do not talk about it. We definitely still smell it.', true),
  ('00000000-0000-0000-0000-0000000000f1', 'tradition', 'Saturday Morning Coffee', 'Everyone', NULL, 'A sample tradition. The week does not start until the second pot is on. Attendance is mandatory, opinions are free.', true),
  ('00000000-0000-0000-0000-0000000000f1', 'tradition', 'One Gift, Terrible Wrapping', 'Everyone', NULL, 'A sample tradition. Every December, the ugliest wrapped gift contains the best surprise. Wrapping quality inversely proportional to gift quality — every year, without fail.', true),
  ('00000000-0000-0000-0000-0000000000f1', 'story', 'The Cat That Adopted Us', 'Everyone', 2017, 'A sample story. He walked in like he owned the place, ate Appa''s dinner, and stayed eleven years. He was right — he did own the place.', true),
  ('00000000-0000-0000-0000-0000000000f1', 'story', 'The Time We Got Lost on Purpose', 'Everyone', 2020, 'A sample story. The GPS said turn left. We turned right. Best decision of that entire year.', true);

INSERT INTO goals (family_id, title, description, target_year, category, is_done, is_sample) VALUES
  ('00000000-0000-0000-0000-0000000000f1', 'One Big Trip, Everyone Together', 'A sample goal. One proper family holiday in 2027 — the first with everyone''s calendar respected.', 2027, 'adventure', false, true),
  ('00000000-0000-0000-0000-0000000000f1', 'Cook Amma''s Recipes as a Family', 'A sample goal. One Sunday each month, cook a dish from the family notebook. Amma supervises, everyone else chops.', 2027, 'tradition', false, true),
  ('00000000-0000-0000-0000-0000000000f1', 'Family Photo Album, Printed', 'A sample goal. A real paper album of the best photos from this museum — one for Amma, one for Appa.', 2027, 'memory', false, true),
  ('00000000-0000-0000-0000-0000000000f1', 'Learn Amma''s Secret Recipe', 'A sample goal. The one she refuses to measure anything for. We will follow her around the kitchen until it is captured.', 2027, 'tradition', true, true),
  ('00000000-0000-0000-0000-0000000000f1', 'Everyone Together for Pongal', 'A sample goal. All of us under one roof for the harvest festival. No exceptions, no excuses.', 2027, 'tradition', true, true),
  ('00000000-0000-0000-0000-0000000000f1', 'Teach Appa Video Calls, Properly', 'A sample goal. Past the second ring, into the camera-app world. Progress has been encouraging.', 2027, 'milestone', false, true);

INSERT INTO polls (family_id, question, is_open) VALUES
  ('00000000-0000-0000-0000-0000000000f1', 'Where should the 2027 family trip go?', true);

INSERT INTO poll_options (poll_id, label, sort_order)
SELECT id, label, ord FROM polls, (VALUES
  ('The hill station, again', 1),
  ('The beach house', 2),
  ('Somewhere entirely new', 3)
) AS o(label, ord)
WHERE polls.question = 'Where should the 2027 family trip go?'
  AND polls.family_id = '00000000-0000-0000-0000-0000000000f1';

INSERT INTO challenges (family_id, title, description, month_label, status) VALUES
  ('00000000-0000-0000-0000-0000000000f1', 'Photo of the Month: "Golden Hour"', 'A sample challenge. Capture one photo of the family in warm evening light this month and add it to the memory wall.', 'This Month', 'active');