import { supabase } from './supabase';

export async function uploadPhoto(file: File, familyId: string): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Choose an image smaller than 10 MB.');
  const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : 'jpg';
  const path = `${familyId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from('family-photos')
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

const SIGNED_URL_LIFETIME_SECONDS = 60 * 60 * 12;
const CACHE_LIFETIME_MS = 60 * 60 * 11;
const urlCache = new Map<string, { expiresAt: number; promise: Promise<Record<string, string>> }>();

export function getSignedUrls(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return Promise.resolve({});
  const key = paths.slice().sort().join('|');
  const cached = urlCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.promise;
  if (cached) urlCache.delete(key);

  const promise = supabase.storage
    .from('family-photos')
    .createSignedUrls(paths, SIGNED_URL_LIFETIME_SECONDS)
    .then(({ data, error }) => {
      if (error) throw error;
      const map: Record<string, string> = {};
      for (const item of data ?? []) {
        if (item.path && item.signedUrl) map[item.path] = item.signedUrl;
      }
      return map;
    })
    .catch((error: unknown) => {
      const current = urlCache.get(key);
      if (current?.promise === promise) urlCache.delete(key);
      throw error;
    });

  urlCache.set(key, { expiresAt: Date.now() + CACHE_LIFETIME_MS, promise });
  return promise;
}
