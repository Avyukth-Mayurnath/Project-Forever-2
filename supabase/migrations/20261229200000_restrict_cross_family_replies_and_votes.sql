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

DROP POLICY IF EXISTS "Members post threads" ON forum_threads;
CREATE POLICY "Members post threads"
ON forum_threads FOR INSERT
TO authenticated
WITH CHECK (
  is_family_member(family_id, auth.uid())
  AND author_id = auth.uid()
  AND (is_announcement = false OR is_family_admin(family_id, auth.uid()))
);

DROP POLICY IF EXISTS "Members react" ON reactions;
CREATE POLICY "Members react"
ON reactions FOR INSERT
TO authenticated
WITH CHECK (
  is_family_member(family_id, auth.uid())
  AND author_id = auth.uid()
  AND (
    (target_type = 'memory' AND EXISTS (
      SELECT 1 FROM memories m
      WHERE m.id = reactions.target_id
        AND m.family_id = reactions.family_id
    ))
    OR
    (target_type = 'thread' AND EXISTS (
      SELECT 1 FROM forum_threads t
      WHERE t.id = reactions.target_id
        AND t.family_id = reactions.family_id
    ))
    OR
    (target_type = 'reply' AND EXISTS (
      SELECT 1
      FROM forum_replies r
      JOIN forum_threads t ON t.id = r.thread_id
      WHERE r.id = reactions.target_id
        AND t.family_id = reactions.family_id
    ))
  )
);
