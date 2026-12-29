/*
# Username-based sign-in for PROJECT FOREVER

1. Purpose
Lets family members sign in with a unique username + password instead of an email address.
Supabase authentication still requires an email internally, so each account keeps a private,
synthetic internal address that the app generates and never shows. The password is still
verified exclusively by Supabase's built-in authentication system — passwords are never
stored or seen by this application's own tables.

2. Modified tables
- `profiles`: new column `username` (text, nullable). Nullable so any account created before
  this change keeps working; a backfill step below derives usernames for such accounts from
  their internal address. A CHECK constraint enforces the format (3-24 characters, letters,
  numbers, dot or underscore, lowercase), and a partial UNIQUE index guarantees usernames are
  unique across the whole application (not just within a family).

3. Modified functions
- `bootstrap_family(p_family_name, p_admin_name, p_username)` — now also records the first
  administrator's username (validated + required). The old 2-argument version is removed so
  an administrator can never be created without a username.
- `create_member_profile(p_family, p_name, p_username)` — joining members now also record a
  username, checked for uniqueness. The old 2-argument version is removed.

4. New functions
- `username_signin_lookup(p_username)` — SECURITY DEFINER. Returns the private synthetic
  internal address for a username so the sign-in screen can call Supabase's password sign-in.
  It exposes no secret: the address is an internal identifier, and the password check still
  happens in Supabase authentication. Callable before sign-in (anon) by design.
- `username_available(p_username)` — SECURITY DEFINER. Returns true when a username matches
  the required format and is not taken. Lets the account-creation screens give friendly
  "username is taken" feedback before creating an account. Callable before sign-in (anon).

5. Security
- RLS on `profiles` is unchanged; username lives on the same already-protected row.
- The two new functions are SECURITY DEFINER with search_path pinned and return only a
  synthetic address or a boolean — never passwords or other user data. EXECUTE is granted to
  anon + authenticated because both are used on the pre-login screens; this is intentional
  and limited to those two functions.
- Unique index + CHECK constraint are enforced by the database even if a client misbehaves.
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS username text;

ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_username_format;
ALTER TABLE profiles ADD CONSTRAINT profiles_username_format
CHECK (username IS NULL OR username ~ '^[a-z0-9_.]{3,24}$');

CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_unique
ON profiles (username) WHERE username IS NOT NULL;

-- Backfill any pre-existing accounts (derives a username from the internal address).
UPDATE profiles p
SET username = lower(regexp_replace(split_part(u.email, '@', 1), '[^a-zA-Z0-9_.]', '_', 'g'))
  || '_' || left(p.id::text, 4)
FROM auth.users u
WHERE u.id = p.id AND p.username IS NULL;

-- First-account (administrator) setup now requires a username.
DROP FUNCTION IF EXISTS bootstrap_family(text, text);
CREATE OR REPLACE FUNCTION bootstrap_family(p_family_name text, p_admin_name text, p_username text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_family uuid;
  v_username text;
BEGIN
  v_username := lower(btrim(p_username));
  IF v_username !~ '^[a-z0-9_.]{3,24}$' THEN
    RAISE EXCEPTION 'invalid username';
  END IF;
  IF EXISTS (SELECT 1 FROM profiles WHERE username = v_username) THEN
    RAISE EXCEPTION 'username already taken';
  END IF;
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

  INSERT INTO profiles (id, family_id, display_name, role, username)
  VALUES (auth.uid(), v_family, btrim(p_admin_name), 'admin', v_username);

  RETURN v_family;
END;
$$;

-- Joining members now also record a username.
DROP FUNCTION IF EXISTS create_member_profile(uuid, text);
CREATE OR REPLACE FUNCTION create_member_profile(p_family uuid, p_name text, p_username text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_username text;
BEGIN
  v_username := lower(btrim(p_username));
  IF v_username !~ '^[a-z0-9_.]{3,24}$' THEN
    RAISE EXCEPTION 'invalid username';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM families WHERE id = p_family) THEN
    RAISE EXCEPTION 'family not found';
  END IF;
  IF EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid()) THEN
    RAISE EXCEPTION 'profile already exists';
  END IF;
  IF EXISTS (SELECT 1 FROM profiles WHERE username = v_username) THEN
    RAISE EXCEPTION 'username already taken';
  END IF;

  INSERT INTO profiles (id, family_id, display_name, role, username)
  VALUES (auth.uid(), p_family, btrim(p_name), 'member', v_username)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION username_signin_lookup(p_username text)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT u.email
  FROM profiles p
  JOIN auth.users u ON u.id = p.id
  WHERE p.username = lower(btrim(p_username)) AND u.email IS NOT NULL
  LIMIT 1
$$;

CREATE OR REPLACE FUNCTION username_available(p_username text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT lower(btrim(p_username)) ~ '^[a-z0-9_.]{3,24}$'
    AND NOT EXISTS (SELECT 1 FROM profiles WHERE username = lower(btrim(p_username)))
$$;

REVOKE EXECUTE ON FUNCTION bootstrap_family(text, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION create_member_profile(uuid, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION username_signin_lookup(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION username_available(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION bootstrap_family(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION create_member_profile(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION username_signin_lookup(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION username_available(text) TO anon, authenticated;
