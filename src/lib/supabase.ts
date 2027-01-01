import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Project Forever's public browser connection defaults. These are intentionally
// public client credentials; access to family data is enforced by Supabase RLS.
// Hosting environment variables can override these defaults when needed.
const DEFAULT_SUPABASE_URL = 'https://meqqfbpigkrfcalhhksr.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_rnXlHFREcpVp8IL7XiWR6Q_iyCQtzGN';
const STORAGE_KEY = 'pf-supabase-config';

interface RuntimeConfig {
  url: string;
  anonKey: string;
}

function readStoredConfig(): RuntimeConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RuntimeConfig;
    if (parsed?.url && parsed?.anonKey) return parsed;
  } catch {
    // ignore malformed stored config
  }
  return null;
}

const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const envKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)
  ?? (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);
const stored = readStoredConfig();

// Existing browser overrides are retained for owner troubleshooting. New
// devices work immediately from the shared public defaults without setup.
const resolvedUrl = stored?.url ?? envUrl ?? DEFAULT_SUPABASE_URL;
const resolvedKey = stored?.anonKey ?? envKey ?? DEFAULT_SUPABASE_PUBLISHABLE_KEY;

export const supabaseConfigMissing = !(resolvedUrl && resolvedKey);
export const supabaseUrl = resolvedUrl;
export const supabaseAnonKey = resolvedKey;

export function saveRuntimeConfig(url: string, anonKey: string) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ url, anonKey }));
}

export function clearRuntimeConfig() {
  localStorage.removeItem(STORAGE_KEY);
}

export const supabase: SupabaseClient = createClient(
  supabaseUrl,
  supabaseAnonKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);
