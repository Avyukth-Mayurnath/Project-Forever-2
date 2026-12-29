/*
  PROJECT FOREVER — close cross-family reply and poll-vote policy gaps.

  This migration changes row-level-security policies only. It does not delete,
  rewrite, or otherwise modify existing family content.
*/

DROP POLICY IF EXISTS "Members post replies" ON forum_replies;
CREATE POLICY "Members post replies"
ON forum_replies FOR INSERT
TO authenticated
WITH CHECK (
  author_id = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM forum_threads t
    WHERE t.id = forum_replies.thread_id
      AND is_family_member(t.family_id, auth.uid())
  )
);

DROP POLICY IF EXISTS "Members vote" ON poll_votes;
CREATE POLICY "Members vote"
ON poll_votes FOR INSERT
TO authenticated
WITH CHECK (
  voter_id = auth.uid()
  AND is_family_member(family_id, auth.uid())
  AND EXISTS (
    SELECT 1
    FROM polls p
    JOIN poll_options o ON o.poll_id = p.id
    WHERE p.id = poll_votes.poll_id
      AND p.family_id = poll_votes.family_id
      AND o.id = poll_votes.option_id
  )
);

DROP POLICY IF EXISTS "Members change vote" ON poll_votes;
CREATE POLICY "Members change vote"
ON poll_votes FOR UPDATE
TO authenticated
USING (
  voter_id = auth.uid()
  AND is_family_member(family_id, auth.uid())
)
WITH CHECK (
  voter_id = auth.uid()
  AND is_family_member(family_id, auth.uid())
  AND EXISTS (
    SELECT 1
    FROM polls p
    JOIN poll_options o ON o.poll_id = p.id
    WHERE p.id = poll_votes.poll_id
      AND p.family_id = poll_votes.family_id
      AND o.id = poll_votes.option_id
  )
);
