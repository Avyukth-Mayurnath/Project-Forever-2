/*
# PROJECT FOREVER — private photo storage

1. Purpose
Creates a private storage bucket for family photos and locks it to family members.
Photos are uploaded by members (for memory submissions) and managed by admins.

2. Changes
- New storage bucket `family-photos` (private, not public).
- RLS policies on storage.objects:
  - SELECT: family members can view photos inside their family's folder (`<family_id>/...`).
  - INSERT: any family member can upload into their family's folder.
  - UPDATE/DELETE: admins only.
- Explicit grants on storage.objects for authenticated (standard Supabase grants already exist;
  re-asserted here for clarity).

3. Notes
- Objects must be stored under `<family_id>/<filename>` — the app enforces this path layout.
- The bucket is private: photos are served via signed URLs only.
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('family-photos', 'family-photos', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Members view family photos" ON storage.objects;
CREATE POLICY "Members view family photos"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'family-photos'
  AND is_family_member(((storage.foldername(name))[1])::uuid, auth.uid())
);

DROP POLICY IF EXISTS "Members upload family photos" ON storage.objects;
CREATE POLICY "Members upload family photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'family-photos'
  AND is_family_member(((storage.foldername(name))[1])::uuid, auth.uid())
);

DROP POLICY IF EXISTS "Admins update family photos" ON storage.objects;
CREATE POLICY "Admins update family photos"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'family-photos'
  AND is_family_admin(((storage.foldername(name))[1])::uuid, auth.uid())
);

DROP POLICY IF EXISTS "Admins delete family photos" ON storage.objects;
CREATE POLICY "Admins delete family photos"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'family-photos'
  AND is_family_admin(((storage.foldername(name))[1])::uuid, auth.uid())
);