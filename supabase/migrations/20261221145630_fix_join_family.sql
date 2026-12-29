/*
# Fix join_family invite-code matching

1. Purpose
The first version of `join_family` concatenated a name parameter into the code comparison,
which could never match correctly. This replaces it with a straight invite-code lookup
(case-insensitive, trimmed).

2. Changed Functions
- `join_family(p_code text, p_name text)` — now returns the family id whose invite_code equals
  the trimmed, lowercased code. The p_name argument is kept for call-signature compatibility
  but ignored.

3. Security
- Same grants as before: EXECUTE for authenticated only.
*/

CREATE OR REPLACE FUNCTION join_family(p_code text, p_name text)
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT id FROM families WHERE invite_code = lower(btrim(p_code))
$$;