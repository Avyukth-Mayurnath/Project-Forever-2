import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// The database URL and public anon key normally arrive through the project's
// environment (VITE_SUPABASE_URL plus VITE_SUPABASE_PUBLISHABLE_KEY or the
// legacy VITE_SUPABASE_ANON_KEY, filled in by the hosting environment).
// If they are missing, the owner can supply them once on the in-app setup
// screen; both values are public-by-design (the anon key's power is bounded by
// row level security) and are kept in this browser only.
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

// A manually entered browser config must override a stale or incorrect host
// environment value. This lets the owner recover without rebuilding the host.
const resolvedUrl = stored?.url ?? envUrl;
const resolvedKey = stored?.anonKey ?? envKey;

export const supabaseConfigMissing = !(resolvedUrl && resolvedKey);
export const supabaseUrl = resolvedUrl ?? 'https://placeholder.supabase.co';
export const supabaseAnonKey = resolvedKey ?? 'public-anon-key-placeholder';

export function saveRuntimeConfig(url: string, anonKey: string) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ url, anonKey }));
}

export function clearRuntimeConfig() {
  localStorage.removeItem(STORAGE_KEY);
}

// Never throw at module scope: a missing configuration must render a visible
// setup screen, not crash the app to a black screen. Calls made against the
// placeholder simply fail and surface as normal data errors.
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
