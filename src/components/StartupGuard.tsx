import { Component, type ReactNode } from 'react';
import { useState } from 'react';
import { supabaseConfigMissing, saveRuntimeConfig } from '@/lib/supabase';

function ConfigProblem({ title, detail }: { title: string; detail: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center texture-vignette px-4">
      <div className="max-w-lg border border-champagne/25 bg-navy-900/70 p-8 text-center">
        <p className="eyebrow">Project Forever</p>
        <h1 className="mt-3 font-display text-3xl text-ivory">{title}</h1>
        <div className="mt-4 font-serif text-base leading-relaxed text-ivory/70">{detail}</div>
      </div>
    </div>
  );
}

function SetupScreen() {
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (checking) return;
    setChecking(true);
    setError(null);
    const cleanUrl = url.trim().replace(/\/+$/, '');
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(cleanUrl)) {
      setError('The URL should look like https://your-project.supabase.co');
      setChecking(false);
      return;
    }
    const trimmedKey = key.trim();
    let legacyProjectRef: string | undefined;
    let isLegacyAnonKey = false;
    try {
      const payloadPart = trimmedKey.split('.')[1];
      if (payloadPart) {
        const normalized = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
        const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
        const payload = JSON.parse(atob(padded));
        isLegacyAnonKey = payload.role === 'anon';
        if (typeof payload.ref === 'string') legacyProjectRef = payload.ref;
      }
    } catch {
      isLegacyAnonKey = false;
    }
    const isPublishableKey = trimmedKey.startsWith('sb_publishable_') && trimmedKey.length > 20;
    if (!isLegacyAnonKey && !isPublishableKey) {
      setError('Use the public publishable key (starts with sb_publishable_) or the legacy anon key. Never use a secret or service_role key here.');
      setChecking(false);
      return;
    }
    const projectRef = new URL(cleanUrl).hostname.split('.')[0];
    if (legacyProjectRef && legacyProjectRef !== projectRef) {
      setError('This anon key belongs to a different Supabase project. Copy the key from the same project as the URL.');
      setChecking(false);
      return;
    }
    try {
      const response = await fetch(`${cleanUrl}/auth/v1/settings`, {
        method: 'GET',
        headers: { apikey: trimmedKey },
      });
      if (!response.ok) {
        throw new Error(`Supabase rejected this key (HTTP ${response.status}). Copy the active public key from this exact project.`);
      }
      saveRuntimeConfig(cleanUrl, trimmedKey);
      // Remove the one-time setup query flag before booting the app.
      window.location.assign(window.location.pathname);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not verify the Supabase connection. Check the URL and try again.');
      setChecking(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center texture-vignette px-4">
      <form onSubmit={submit} className="w-full max-w-lg border border-champagne/25 bg-navy-900/70 p-8">
        <p className="eyebrow text-center">Project Forever</p>
        <h1 className="mt-3 text-center font-display text-3xl text-ivory">One-time museum setup</h1>
        <p className="mt-4 text-center font-serif text-base leading-relaxed text-ivory/70">
          This browser is missing the museum's database connection details. Paste the project URL and the
          <span className="text-champagne-bright"> public publishable / anon key</span> from your database settings. They are stored
          in this browser only, and the anon key is safe to share — its access is locked down by the museum's security rules.
        </p>
        <label className="mt-6 block">
          <span className="mb-1.5 block font-sans text-xs uppercase tracking-widest2 text-ivory/70">Project URL</span>
          <input className="input-dark" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://your-project.supabase.co" required />
        </label>
        <label className="mt-4 block">
          <span className="mb-1.5 block font-sans text-xs uppercase tracking-widest2 text-ivory/70">Public anon key</span>
          <textarea className="input-dark min-h-24" value={key} onChange={(e) => setKey(e.target.value)} placeholder="sb_publishable_… or legacy eyJ…" required />
        </label>
        {error && <p className="mt-4 border border-red-400/30 bg-red-950/40 px-4 py-3 font-serif text-red-200">{error}</p>}
        <button type="submit" disabled={checking} className="btn-gold mt-6 w-full">{checking ? 'Checking database connection…' : 'Open the museum'}</button>
      </form>
    </div>
  );
}

interface BoundaryState {
  error: Error | null;
}

export class StartupGuard extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <ConfigProblem
          title="The museum hit an unexpected problem"
          detail={`Something failed while starting up: ${this.state.error.message}. Reload the page to try again — your family's data is safe.`}
        />
      );
    }
    return this.props.children;
  }
}

export function ConfigGate({ children }: { children: ReactNode }) {
  const forceSetup = new URLSearchParams(window.location.search).get('setup') === '1';
  if (forceSetup || supabaseConfigMissing) {
    return <SetupScreen />;
  }
  return <>{children}</>;
}
