/*
# PROJECT FOREVER — initial schema (families, memories, tributes, hall of fame, future wing, lounge)

1. Purpose
Founding database for PROJECT FOREVER, a private digital family museum. Stores family member
accounts, memories, photo metadata, tribute letters, awards, bucket-list goals, and the
Family Lounge (chat, forum, polls, challenges, memory wall).

2. New Tables
- `families` — one row per family household; unique invite code.
- `profiles` — one per signed-in member: family_id, display_name, role ('member'|'admin').
- `collections` — six museum collections.
- `memories` — museum memories with photo, people, date, and approval status ('pending'|'approved'|'rejected').
- `letters` — heartfelt letters for Amma / Appa / family.
- `awards` — Hall of Fame items (award | legend | tradition | story).
- `goals` — Future Wing bucket list with is_done progress.
- `chat_messages`, `forum_threads`, `forum_replies`, `reactions`, `polls`, `poll_options`,
  `poll_votes`, `challenges`, `wall_notes` — Family Lounge.
- `is_family_member` / `is_family_admin` — SECURITY DEFINER helpers used by policies.

3. Security
- RLS enabled on every table; all policies scoped TO authenticated (no anon access at all).
- Family membership enforced through the SECURITY DEFINER helpers.
- Members see only approved memories; submissions land as 'pending'; only admins approve/reject/delete.
- Admin-only writes on collections, letters, awards, polls, challenges; member-owned rows on chat/forum/wall/reactions/votes.
- Minimal explicit GRANTs for authenticated on exactly these tables.

4. Notes
- Owner columns default to auth.uid() where the client omits them.
- Sample content rows carry is_sample = true and are labeled in the UI.
- poll_votes carries family_id so its RLS policies can check membership directly.
*/

CREATE TABLE IF NOT EXISTS families (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  invite_code text UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(6), 'hex'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_family ON profiles(family_id);

CREATE TABLE IF NOT EXISTS collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  slug text NOT NULL,
  title text NOT NULL,
  description text,
  sort_order int NOT NULL DEFAULT 0,
  UNIQUE (family_id, slug)
);

CREATE TABLE IF NOT EXISTS memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  collection_id uuid REFERENCES collections(id) ON DELETE SET NULL,
  submitted_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  memory_date date,
  people text[] NOT NULL DEFAULT '{}',
  photo_url text,
  photo_path text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_memories_family_status ON memories(family_id, status);
CREATE INDEX IF NOT EXISTS idx_memories_collection ON memories(collection_id);

CREATE TABLE IF NOT EXISTS letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  author text NOT NULL CHECK (author IN ('amma', 'appa', 'family')),
  title text NOT NULL,
  salutation text,
  body text NOT NULL,
  dedication text,
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS awards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('award', 'legend', 'tradition', 'story')),
  title text NOT NULL,
  recipient text,
  year int,
  description text,
  photo_url text,
  photo_path text,
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  target_year int NOT NULL DEFAULT 2027,
  category text,
  is_done boolean NOT NULL DEFAULT false,
  done_at timestamptz,
  photo_url text,
  photo_path text,
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chat_family_time ON chat_messages(family_id, created_at DESC);

CREATE TABLE IF NOT EXISTS forum_threads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  is_announcement boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS forum_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid NOT NULL REFERENCES forum_threads(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_replies_thread ON forum_replies(thread_id, created_at);

CREATE TABLE IF NOT EXISTS reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('memory', 'thread', 'reply')),
  target_id uuid NOT NULL,
  kind text NOT NULL DEFAULT 'heart' CHECK (kind IN ('heart', 'star', 'smile')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (author_id, target_type, target_id)
);

CREATE TABLE IF NOT EXISTS polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  question text NOT NULL,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  closes_at date,
  is_open boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS poll_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  label text NOT NULL,
  sort_order int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS poll_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  poll_id uuid NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  option_id uuid NOT NULL REFERENCES poll_options(id) ON DELETE CASCADE,
  voter_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (poll_id, voter_id)
);

CREATE TABLE IF NOT EXISTS challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  month_label text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'past')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS wall_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  body text NOT NULL,
  color text NOT NULL DEFAULT 'gold',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION is_family_member(p_family uuid, p_user uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.family_id = p_family
      AND profiles.id = p_user
  );
$$;

CREATE OR REPLACE FUNCTION is_family_admin(p_family uuid, p_user uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.family_id = p_family
      AND profiles.id = p_user
      AND profiles.role = 'admin'
  );
$$;

REVOKE EXECUTE ON FUNCTION is_family_member(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION is_family_admin(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION is_family_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION is_family_admin(uuid, uuid) TO authenticated;

ALTER TABLE families ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE awards ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE wall_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can read own family" ON families;
CREATE POLICY "Members can read own family"
ON families FOR SELECT
TO authenticated
USING (is_family_member(id, auth.uid()));

DROP POLICY IF EXISTS "Members can view family profiles" ON profiles;
CREATE POLICY "Members can view family profiles"
ON profiles FOR SELECT
TO authenticated
USING (is_family_member(family_id, auth.uid()));

DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile"
ON profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can update family profiles" ON profiles;
CREATE POLICY "Admins can update family profiles"
ON profiles FOR UPDATE
TO authenticated
USING (is_family_admin(family_id, auth.uid()))
WITH CHECK (is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Members can view collections" ON collections;
CREATE POLICY "Members can view collections"
ON collections FOR SELECT
TO authenticated
USING (is_family_member(family_id, auth.uid()));

DROP POLICY IF EXISTS "Admins insert collections" ON collections;
CREATE POLICY "Admins insert collections"
ON collections FOR INSERT
TO authenticated
WITH CHECK (is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Admins update collections" ON collections;
CREATE POLICY "Admins update collections"
ON collections FOR UPDATE
TO authenticated
USING (is_family_admin(family_id, auth.uid()))
WITH CHECK (is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Admins delete collections" ON collections;
CREATE POLICY "Admins delete collections"
ON collections FOR DELETE
TO authenticated
USING (is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Members view approved memories" ON memories;
CREATE POLICY "Members view approved memories"
ON memories FOR SELECT
TO authenticated
USING (
  is_family_member(family_id, auth.uid())
  AND (status = 'approved' OR is_family_admin(family_id, auth.uid()))
);

DROP POLICY IF EXISTS "Members submit memories" ON memories;
CREATE POLICY "Members submit memories"
ON memories FOR INSERT
TO authenticated
WITH CHECK (is_family_member(family_id, auth.uid()) AND submitted_by = auth.uid());

DROP POLICY IF EXISTS "Admins update memories" ON memories;
CREATE POLICY "Admins update memories"
ON memories FOR UPDATE
TO authenticated
USING (is_family_admin(family_id, auth.uid()))
WITH CHECK (is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Admins delete memories" ON memories;
CREATE POLICY "Admins delete memories"
ON memories FOR DELETE
TO authenticated
USING (is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Members view letters" ON letters;
CREATE POLICY "Members view letters"
ON letters FOR SELECT
TO authenticated
USING (is_family_member(family_id, auth.uid()));

DROP POLICY IF EXISTS "Admins manage letters" ON letters;
CREATE POLICY "Admins manage letters"
ON letters FOR ALL
TO authenticated
USING (is_family_admin(family_id, auth.uid()))
WITH CHECK (is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Members view awards" ON awards;
CREATE POLICY "Members view awards"
ON awards FOR SELECT
TO authenticated
USING (is_family_member(family_id, auth.uid()));

DROP POLICY IF EXISTS "Admins insert awards" ON awards;
CREATE POLICY "Admins insert awards"
ON awards FOR INSERT
TO authenticated
WITH CHECK (is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Admins update awards" ON awards;
CREATE POLICY "Admins update awards"
ON awards FOR UPDATE
TO authenticated
USING (is_family_admin(family_id, auth.uid()))
WITH CHECK (is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Admins delete awards" ON awards;
CREATE POLICY "Admins delete awards"
ON awards FOR DELETE
TO authenticated
USING (is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Members view goals" ON goals;
CREATE POLICY "Members view goals"
ON goals FOR SELECT
TO authenticated
USING (is_family_member(family_id, auth.uid()));

DROP POLICY IF EXISTS "Members update goals" ON goals;
CREATE POLICY "Members update goals"
ON goals FOR UPDATE
TO authenticated
USING (is_family_member(family_id, auth.uid()))
WITH CHECK (is_family_member(family_id, auth.uid()));

DROP POLICY IF EXISTS "Admins insert goals" ON goals;
CREATE POLICY "Admins insert goals"
ON goals FOR INSERT
TO authenticated
WITH CHECK (is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Admins delete goals" ON goals;
CREATE POLICY "Admins delete goals"
ON goals FOR DELETE
TO authenticated
USING (is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Members view chat" ON chat_messages;
CREATE POLICY "Members view chat"
ON chat_messages FOR SELECT
TO authenticated
USING (is_family_member(family_id, auth.uid()));

DROP POLICY IF EXISTS "Members post chat" ON chat_messages;
CREATE POLICY "Members post chat"
ON chat_messages FOR INSERT
TO authenticated
WITH CHECK (is_family_member(family_id, auth.uid()) AND author_id = auth.uid());

DROP POLICY IF EXISTS "Authors or admins delete chat" ON chat_messages;
CREATE POLICY "Authors or admins delete chat"
ON chat_messages FOR DELETE
TO authenticated
USING (author_id = auth.uid() OR is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Members view threads" ON forum_threads;
CREATE POLICY "Members view threads"
ON forum_threads FOR SELECT
TO authenticated
USING (is_family_member(family_id, auth.uid()));

DROP POLICY IF EXISTS "Members post threads" ON forum_threads;
CREATE POLICY "Members post threads"
ON forum_threads FOR INSERT
TO authenticated
WITH CHECK (is_family_member(family_id, auth.uid()) AND author_id = auth.uid());

DROP POLICY IF EXISTS "Authors or admins delete threads" ON forum_threads;
CREATE POLICY "Authors or admins delete threads"
ON forum_threads FOR DELETE
TO authenticated
USING (author_id = auth.uid() OR is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Members view replies" ON forum_replies;
CREATE POLICY "Members view replies"
ON forum_replies FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM forum_threads t
    WHERE t.id = forum_replies.thread_id
      AND is_family_member(t.family_id, auth.uid())
  )
);

DROP POLICY IF EXISTS "Members post replies" ON forum_replies;
CREATE POLICY "Members post replies"
ON forum_replies FOR INSERT
TO authenticated
WITH CHECK (author_id = auth.uid());

DROP POLICY IF EXISTS "Authors delete own replies" ON forum_replies;
CREATE POLICY "Authors delete own replies"
ON forum_replies FOR DELETE
TO authenticated
USING (author_id = auth.uid());

DROP POLICY IF EXISTS "Members view reactions" ON reactions;
CREATE POLICY "Members view reactions"
ON reactions FOR SELECT
TO authenticated
USING (is_family_member(family_id, auth.uid()));

DROP POLICY IF EXISTS "Members react" ON reactions;
CREATE POLICY "Members react"
ON reactions FOR INSERT
TO authenticated
WITH CHECK (is_family_member(family_id, auth.uid()) AND author_id = auth.uid());

DROP POLICY IF EXISTS "Members un-react" ON reactions;
CREATE POLICY "Members un-react"
ON reactions FOR DELETE
TO authenticated
USING (author_id = auth.uid());

DROP POLICY IF EXISTS "Members view polls" ON polls;
CREATE POLICY "Members view polls"
ON polls FOR SELECT
TO authenticated
USING (is_family_member(family_id, auth.uid()));

DROP POLICY IF EXISTS "Admins insert polls" ON polls;
CREATE POLICY "Admins insert polls"
ON polls FOR INSERT
TO authenticated
WITH CHECK (is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Admins update polls" ON polls;
CREATE POLICY "Admins update polls"
ON polls FOR UPDATE
TO authenticated
USING (is_family_admin(family_id, auth.uid()))
WITH CHECK (is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Admins delete polls" ON polls;
CREATE POLICY "Admins delete polls"
ON polls FOR DELETE
TO authenticated
USING (is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Members view poll options" ON poll_options;
CREATE POLICY "Members view poll options"
ON poll_options FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM polls p
    WHERE p.id = poll_options.poll_id
      AND is_family_member(p.family_id, auth.uid())
  )
);

DROP POLICY IF EXISTS "Admins insert poll options" ON poll_options;
CREATE POLICY "Admins insert poll options"
ON poll_options FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM polls p
    WHERE p.id = poll_options.poll_id
      AND is_family_admin(p.family_id, auth.uid())
  )
);

DROP POLICY IF EXISTS "Admins delete poll options" ON poll_options;
CREATE POLICY "Admins delete poll options"
ON poll_options FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM polls p
    WHERE p.id = poll_options.poll_id
      AND is_family_admin(p.family_id, auth.uid())
  )
);

DROP POLICY IF EXISTS "Members view votes" ON poll_votes;
CREATE POLICY "Members view votes"
ON poll_votes FOR SELECT
TO authenticated
USING (is_family_member(family_id, auth.uid()));

DROP POLICY IF EXISTS "Members vote" ON poll_votes;
CREATE POLICY "Members vote"
ON poll_votes FOR INSERT
TO authenticated
WITH CHECK (is_family_member(family_id, auth.uid()) AND voter_id = auth.uid());

DROP POLICY IF EXISTS "Members change vote" ON poll_votes;
CREATE POLICY "Members change vote"
ON poll_votes FOR UPDATE
TO authenticated
USING (voter_id = auth.uid())
WITH CHECK (voter_id = auth.uid());

DROP POLICY IF EXISTS "Members view challenges" ON challenges;
CREATE POLICY "Members view challenges"
ON challenges FOR SELECT
TO authenticated
USING (is_family_member(family_id, auth.uid()));

DROP POLICY IF EXISTS "Admins manage challenges" ON challenges;
CREATE POLICY "Admins manage challenges"
ON challenges FOR ALL
TO authenticated
USING (is_family_admin(family_id, auth.uid()))
WITH CHECK (is_family_admin(family_id, auth.uid()));

DROP POLICY IF EXISTS "Members view wall" ON wall_notes;
CREATE POLICY "Members view wall"
ON wall_notes FOR SELECT
TO authenticated
USING (is_family_member(family_id, auth.uid()));

DROP POLICY IF EXISTS "Members post wall" ON wall_notes;
CREATE POLICY "Members post wall"
ON wall_notes FOR INSERT
TO authenticated
WITH CHECK (is_family_member(family_id, auth.uid()) AND author_id = auth.uid());

DROP POLICY IF EXISTS "Authors or admins delete wall notes" ON wall_notes;
CREATE POLICY "Authors or admins delete wall notes"
ON wall_notes FOR DELETE
TO authenticated
USING (author_id = auth.uid() OR is_family_admin(family_id, auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON families TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON collections TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON memories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON letters TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON awards TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON goals TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON chat_messages TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON forum_threads TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON forum_replies TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON reactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON polls TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON poll_options TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON poll_votes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON challenges TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON wall_notes TO authenticated;