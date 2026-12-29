import { supabase } from './supabase';

export async function uploadPhoto(file: File, familyId: string): Promise<string> {
  const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : 'jpg';
  const path = `${familyId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from('family-photos')
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

const urlCache = new Map<string, Promise<Record<string, string>>>();

export function getSignedUrls(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return Promise.resolve({});
  const key = paths.slice().sort().join('|');
  const cached = urlCache.get(key);
  if (cached) return cached;

  const promise = supabase.storage
    .from('family-photos')
    .createSignedUrls(paths, 60 * 60 * 12)
    .then(({ data, error }) => {
      if (error) throw error;
      const map: Record<string, string> = {};
      for (const item of data ?? []) {
        if (item.path && item.signedUrl) map[item.path] = item.signedUrl;
      }
      return map;
    });

  urlCache.set(key, promise);
  return promise;
}
