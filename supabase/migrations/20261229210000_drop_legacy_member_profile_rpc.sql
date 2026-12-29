/*
  PROJECT FOREVER — remove the obsolete family-ID profile creation RPC.

  The current signup UI uses create_member_profile(text, text, text), which
  resolves and validates a family invite code inside the database. The older
  create_member_profile(uuid, text) overload accepted a caller-selected family
  ID and did not verify an invite code or family membership. It is no longer
  used by the application and must not remain callable by authenticated users.
*/
DROP FUNCTION IF EXISTS public.create_member_profile(uuid, text);
