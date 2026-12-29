/*
  PROJECT FOREVER — secure, consistent signup flow.

  The browser may check whether an invite code is valid, but it never receives a
  family UUID before authentication. After signup, the authenticated RPC resolves
  the code again and creates a member profile in one database transaction.
  Bootstrap is serialized so two first-run requests cannot both become admins.
*/

CREATE OR REPLACE FUNCTION family_invite_valid(p_code text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM families
    WHERE invite_code = lower(btrim(coalesce(p_code, '')))
  );
$$;

DROP FUNCTION IF EXISTS create_member_profile(uuid, text, text);
CREATE OR REPLACE FUNCTION create_member_profile(p_code text, p_name text, p_username text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_family uuid;
  v_username text;
  v_name text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'authentication required'; END IF;
  v_username := lower(btrim(coalesce(p_username, '')));
  v_name := btrim(coalesce(p_name, ''));
  IF v_username !~ '^[a-z0-9_.]{3,24}$' THEN RAISE EXCEPTION 'invalid username'; END IF;
  IF v_name = '' THEN RAISE EXCEPTION 'display name is required'; END IF;
  IF EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()) THEN
    RAISE EXCEPTION 'profile already exists';
  END IF;

  SELECT id INTO v_family
  FROM families
  WHERE invite_code = lower(btrim(coalesce(p_code, '')))
  FOR KEY SHARE;
  IF v_family IS NULL THEN RAISE EXCEPTION 'invalid invite code'; END IF;

  INSERT INTO profiles (id, family_id, display_name, role, username)
  VALUES (auth.uid(), v_family, v_name, 'member', v_username)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION bootstrap_family(p_family_name text, p_admin_name text, p_username text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_family uuid;
  v_slug text;
  v_username text;
  v_family_name text;
  v_admin_name text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'authentication required'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('project_forever_first_admin'));
  IF EXISTS (SELECT 1 FROM profiles) THEN
    RAISE EXCEPTION 'museum already has members';
  END IF;

  v_username := lower(btrim(coalesce(p_username, '')));
  v_family_name := btrim(coalesce(p_family_name, ''));
  v_admin_name := btrim(coalesce(p_admin_name, ''));
  v_slug := trim(both '-' from lower(regexp_replace(v_family_name, '[^a-zA-Z0-9]+', '-', 'g')));
  IF v_username !~ '^[a-z0-9_.]{3,24}$' THEN RAISE EXCEPTION 'invalid username'; END IF;
  IF v_family_name = '' OR v_admin_name = '' OR v_slug = '' THEN
    RAISE EXCEPTION 'family name and administrator name are required';
  END IF;

  INSERT INTO families (name, slug) VALUES (v_family_name, v_slug)
  ON CONFLICT (slug) DO NOTHING
  RETURNING id INTO v_family;
  IF v_family IS NULL THEN
    SELECT id INTO v_family FROM families WHERE slug = v_slug;
  END IF;

  INSERT INTO profiles (id, family_id, display_name, role, username)
  VALUES (auth.uid(), v_family, v_admin_name, 'admin', v_username);
  RETURN v_family;
END;
$$;

REVOKE EXECUTE ON FUNCTION family_invite_valid(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION create_member_profile(text, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION bootstrap_family(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION family_invite_valid(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION create_member_profile(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION bootstrap_family(text, text, text) TO authenticated;
