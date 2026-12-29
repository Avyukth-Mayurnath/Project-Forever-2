/*
# Username management helper (admins set member usernames)

1. Purpose
Complements the username sign-in upgrade: gives the administrator a safe way to set or change
any member's username from the admin area, and lets a signed-in member claim a username if
they do not have one yet (e.g. accounts created before the username system existed).

2. New functions
- `set_my_username(p_profile_id uuid, p_username text)` — SECURITY DEFINER. Rules:
  * Valid username format required (3-24 chars: a-z, 0-9, dot, underscore).
  * Uniqueness enforced (raises "username already taken").
  * If the caller is the profile owner (p_profile_id = auth.uid()), the change is allowed —
    this is how members claim their own username.
  * If the caller is an administrator of the same family as the target profile, the change
    is allowed — this is how the admin fixes or sets usernames for relatives.
  * Everyone else is refused.
  * Members can change their own username freely; family_id and role remain untouched.

3. Security
- SECURITY DEFINER with search_path pinned; EXECUTE granted to authenticated only.
- The function re-checks the admin claim itself (via the existing is_family_admin helper),
  so it cannot be used by a member to rename someone else, and by an admin of a different
  family to rename anyone.
*/

CREATE OR REPLACE FUNCTION set_my_username(p_profile_id uuid, p_username text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_username text;
  v_target_family uuid;
BEGIN
  v_username := lower(btrim(p_username));
  IF v_username !~ '^[a-z0-9_.]{3,24}$' THEN
    RAISE EXCEPTION 'invalid username';
  END IF;

  SELECT family_id INTO v_target_family FROM profiles WHERE id = p_profile_id;
  IF v_target_family IS NULL THEN
    RAISE EXCEPTION 'profile not found';
  END IF;

  IF p_profile_id <> auth.uid()
     AND NOT is_family_admin(v_target_family, auth.uid()) THEN
    RAISE EXCEPTION 'not allowed';
  END IF;

  IF EXISTS (SELECT 1 FROM profiles WHERE username = v_username AND id <> p_profile_id) THEN
    RAISE EXCEPTION 'username already taken';
  END IF;

  UPDATE profiles SET username = v_username WHERE id = p_profile_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION set_my_username(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION set_my_username(uuid, text) TO authenticated;
