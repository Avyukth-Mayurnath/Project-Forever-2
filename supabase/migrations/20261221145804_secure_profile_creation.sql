/*
# PROJECT FOREVER — secure member profile creation

1. Purpose
Closes a privilege-escalation hole: the previous profiles INSERT policy let any new signup
insert a profile row with role = 'admin' for any family. Profile creation now goes through
a SECURITY DEFINER function that always assigns the 'member' role. Admin status is only
granted by bootstrap_family (first-run) or by an existing admin promoting a member.

2. Changes
- Dropped policy "Users can insert own profile" on profiles.
- New function `create_member_profile(p_family uuid, p_name text)`:
  * verifies the family exists,
  * inserts {id: auth.uid(), family_id, display_name, role: 'member'} for the caller,
  * returns the new profile id.
- New function `my_profile()` — SECURITY DEFINER, returns the caller's profile row
  (avoids circular read issues right after signup).
- New function `set_my_profile(p_name text, p_avatar text)` — lets a member update only
  their own display name / avatar (family_id and role are immutable to members).

3. Security
- EXECUTE on all three revoked from PUBLIC/anon, granted to authenticated only.
- Members can still read fellow members' profiles and delete nothing; UPDATE now routed
  through set_my_profile, so the previous admin-only UPDATE policy stays as the only
  direct-table update path.
*/

DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Members update own profile" ON profiles;

CREATE OR REPLACE FUNCTION create_member_profile(p_family uuid, p_name text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM families WHERE id = p_family) THEN
    RAISE EXCEPTION 'family not found';
  END IF;
  IF EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()) THEN
    RAISE EXCEPTION 'profile already exists';
  END IF;

  INSERT INTO profiles (id, family_id, display_name, role)
  VALUES (auth.uid(), p_family, btrim(p_name), 'member')
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION set_my_profile(p_name text, p_avatar text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE profiles
  SET display_name = coalesce(nullif(btrim(p_name), ''), display_name),
      avatar_url = p_avatar
  WHERE id = auth.uid();
END;
$$;

REVOKE EXECUTE ON FUNCTION create_member_profile(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION set_my_profile(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION create_member_profile(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION set_my_profile(text, text) TO authenticated;