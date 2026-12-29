import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { supabase } from './supabase';
import type { Profile } from './types';

interface AuthState {
  loading: boolean;
  userId: string | null;
  profile: Profile | null;
  isAdmin: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  loading: true,
  userId: null,
  profile: null,
  isAdmin: false,
  signOut: async () => {},
  refreshProfile: async () => {},
});

async function fetchProfile(uid: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', uid)
    .maybeSingle();
  if (error) throw error;
  return (data as Profile) ?? null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  const refreshProfile = useCallback(async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    const uid = data.user?.id ?? null;
    setUserId(uid);
    setProfile(uid ? await fetchProfile(uid) : null);
  }, []);

  useEffect(() => {
    let active = true;
    let requestVersion = 0;
    let pendingTimer: ReturnType<typeof setTimeout> | undefined;

    // Supabase auth callbacks must stay synchronous. Profile reads are scheduled
    // after the callback returns so they cannot block the auth event lock.
    function applySession(uid: string | null) {
      const version = ++requestVersion;
      if (pendingTimer) clearTimeout(pendingTimer);
      setUserId(uid);
      setProfile(null);

      if (!uid) {
        setLoading(false);
        return;
      }

      setLoading(true);
      pendingTimer = setTimeout(() => {
        void fetchProfile(uid)
          .then((nextProfile) => {
            if (!active || version !== requestVersion) return;
            setProfile(nextProfile);
            setLoading(false);
          })
          .catch(() => {
            if (!active || version !== requestVersion) return;
            setProfile(null);
            setLoading(false);
          });
      }, 0);
    }

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setUserId(null);
        setProfile(null);
        setLoading(false);
        return;
      }
      applySession(data.session?.user?.id ?? null);
    }).catch(() => {
      if (!active) return;
      setUserId(null);
      setProfile(null);
      setLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      applySession(session?.user?.id ?? null);
    });

    return () => {
      active = false;
      requestVersion += 1;
      if (pendingTimer) clearTimeout(pendingTimer);
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUserId(null);
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        loading,
        userId,
        profile,
        isAdmin: profile?.role === 'admin',
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
