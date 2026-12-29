/*
# PROJECT FOREVER — signup helpers (family joining + first-admin bootstrap)

1. Purpose
Makes it possible for a new member to join the right family at signup, and lets the very
first person (the creator / admin) bootstrap the family without any manual SQL.

2. New Functions
- `join_family(p_code text, p_name text)` — SECURITY DEFINER. Returns the family id matching
  an invite code, so a new member's profile can be created for the correct family without
  exposing the families table to pre-membership reads.
- `bootstrap_family(p_family_name text, p_admin_name text)` — SECURITY DEFINER. Called once by
  the first signed-up user: creates the family, inserts an admin profile for the caller, and
  returns the new family id. Fails safely if the caller already has a profile.
- `first_can_bootstrap()` — SECURITY DEFINER. Returns true only when NO profiles exist yet
  (used to show/hide the "Create the museum" option on the sign-in screen).

3. Security
- All three are SECURITY DEFINER with search_path pinned; EXECUTE revoked from PUBLIC/anon,
  granted to authenticated only.
- bootstrap_family enforces one-profile-per-user and only works while the museum has no members,
  so it cannot be used to hijack an existing family.
*/

CREATE OR REPLACE FUNCTION join_family(p_code text, p_name text)
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT id FROM families WHERE invite_code = lower(btrim(p_name || p_code::text)) OR invite_code = btrim(p_code)
$$;

CREATE OR REPLACE FUNCTION bootstrap_family(p_family_name text, p_admin_name text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_family uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM profiles) THEN
    RAISE EXCEPTION 'museum already has members';
  END IF;

  INSERT INTO families (name, slug)
  VALUES (btrim(p_family_name), lower(regexp_replace(btrim(p_family_name), '[^a-zA-Z0-9]+', '-', 'g')))
  ON CONFLICT (slug) DO NOTHING
  RETURNING id INTO v_family;

  IF v_family IS NULL THEN
    SELECT id INTO v_family FROM families WHERE slug = lower(regexp_replace(btrim(p_family_name), '[^a-zA-Z0-9]+', '-', 'g'));
  END IF;

  INSERT INTO profiles (id, family_id, display_name, role)
  VALUES (auth.uid(), v_family, btrim(p_admin_name), 'admin');

  RETURN v_family;
END;
$$;

CREATE OR REPLACE FUNCTION first_can_bootstrap()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT NOT EXISTS (SELECT 1 FROM profiles)
$$;

REVOKE EXECUTE ON FUNCTION join_family(text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION bootstrap_family(text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION first_can_bootstrap() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION join_family(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION bootstrap_family(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION first_can_bootstrap() TO authenticated;