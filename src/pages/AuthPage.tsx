import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clearRuntimeConfig, supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { toErrorMessage } from '@/lib/useAsync';
import { KeyRound, Sparkles, Users } from 'lucide-react';

type Mode = 'signin' | 'bootstrap' | 'join';
const USERNAME_HINT = '3–24 characters: letters, numbers, dot or underscore.';

export default function AuthPage() {
  const { refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('signin');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const normalized = username.trim().toLowerCase();
  const usernameValid = /^[a-z0-9_.]{3,24}$/.test(normalized);

  async function checkAvailable(value: string): Promise<boolean> {
    const { data, error: rpcError } = await supabase.rpc('username_available', { p_username: value });
    if (rpcError) throw rpcError;
    return data === true;
  }

  async function createAuthenticatedAccount() {
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
    });
    if (signUpError) throw signUpError;
    if (!data.user) throw new Error('Account creation succeeded but no user was returned.');
    if (!data.session) {
      throw new Error(
        'Supabase created the account but did not start a session, so the family profile could not be created. Do not retry with a new username yet. The administrator must check the Email confirmation setting and safely remove the incomplete account before you try again.'
      );
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (!usernameValid) throw new Error('Use 3–24 lowercase letters, numbers, dots, or underscores.');
      if (mode !== 'signin' && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email.trim())) {
        throw new Error('Enter a valid email address. It is used privately for account recovery and authentication.');
      }
      if (mode === 'signin') {
        const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/username-signin`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({ username: normalized, password }),
        });
        const result = await response.json();
        if (!response.ok || !result.session?.access_token || !result.session?.refresh_token) {
          throw new Error(result.error || 'Sign-in failed. Check your username and password.');
        }
        const { error: sessionError } = await supabase.auth.setSession(result.session);
        if (sessionError) throw sessionError;
      } else {
        if (!(await checkAvailable(normalized))) {
          throw new Error('That username is already taken. Please choose another.');
        }
        if (!displayName.trim()) throw new Error('Please enter your name.');
        if (mode === 'bootstrap') {
          await createAuthenticatedAccount();
          const { error: bootstrapError } = await supabase.rpc('bootstrap_family', {
            p_family_name: familyName,
            p_admin_name: displayName,
            p_username: normalized,
          });
          if (bootstrapError) throw bootstrapError;
        } else {
          if (!inviteCode.trim()) throw new Error('Please enter the family invite code.');
          const { data: valid, error: inviteError } = await supabase.rpc('family_invite_valid', {
            p_code: inviteCode.trim(),
          });
          if (inviteError) throw inviteError;
          if (valid !== true) throw new Error('That invite code does not match any family. Check it and try again.');
          await createAuthenticatedAccount();
          const { error: profileError } = await supabase.rpc('create_member_profile', {
            p_code: inviteCode.trim(),
            p_name: displayName,
            p_username: normalized,
          });
          if (profileError) throw profileError;
        }
      }
      await refreshProfile();
      navigate('/museum');
    } catch (err) {
      setError(toErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const tabs: { id: Mode; label: string; icon: typeof KeyRound }[] = [
    { id: 'signin', label: 'Sign in', icon: KeyRound },
    { id: 'bootstrap', label: 'Create the museum', icon: Sparkles },
    { id: 'join', label: 'Join with invite', icon: Users },
  ];

  return (
    <div className="flex min-h-screen items-center justify-center texture-vignette px-4 py-16">
      <div className="w-full max-w-md">
        <div className="text-center">
          <p className="eyebrow">Project Forever</p>
          <h1 className="mt-3 font-display text-4xl text-ivory">Welcome home</h1>
          <p className="mt-3 font-serif text-lg text-ivory/60">This museum is private. Please sign in to wander the halls.</p>
        </div>
        <div className="mt-8 flex border border-champagne/25">
          {tabs.map((tab) => (
            <button key={tab.id} type="button" onClick={() => { setMode(tab.id); setError(null); }}
              className={`flex flex-1 items-center justify-center gap-2 px-2 py-3 font-sans text-[10px] uppercase tracking-widest2 transition-colors sm:text-[11px] ${mode === tab.id ? 'bg-champagne/15 text-champagne-bright' : 'text-ivory/50 hover:text-ivory/80'}`}>
              <tab.icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4 border border-champagne/15 bg-navy-900/60 p-6 sm:p-8">
          {mode === 'bootstrap' && <div>
            <label htmlFor="familyName" className="mb-1.5 block font-sans text-xs uppercase tracking-widest2 text-ivory/70">Family name</label>
            <input id="familyName" className="input-dark" value={familyName} onChange={(e) => setFamilyName(e.target.value)} placeholder="e.g. The Forever Family" required />
          </div>}
          {mode === 'join' && <div>
            <label htmlFor="inviteCode" className="mb-1.5 block font-sans text-xs uppercase tracking-widest2 text-ivory/70">Invite code</label>
            <input id="inviteCode" className="input-dark" value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} placeholder="Given to you by the administrator" required />
          </div>}
          {mode !== 'signin' && <div>
            <label htmlFor="email" className="mb-1.5 block font-sans text-xs uppercase tracking-widest2 text-ivory/70">Private email address</label>
            <input id="email" type="email" className="input-dark" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required />
            <p className="mt-1 font-sans text-[11px] text-ivory/40">Used privately for authentication. Your family username remains what you use to sign in.</p>
          </div>}
          {mode !== 'signin' && <div>
            <label htmlFor="displayName" className="mb-1.5 block font-sans text-xs uppercase tracking-widest2 text-ivory/70">Your name</label>
            <input id="displayName" className="input-dark" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="How the family knows you" required />
          </div>}
          <div>
            <label htmlFor="username" className="mb-1.5 block font-sans text-xs uppercase tracking-widest2 text-ivory/70">Username</label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-sans text-ivory/40">@</span>
              <input id="username" className="input-dark pl-7" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} placeholder="yourname" autoComplete="username" required />
            </div>
            {mode !== 'signin' && <p className={`mt-1 font-sans text-[11px] ${username && !usernameValid ? 'text-red-300' : 'text-ivory/40'}`}>{USERNAME_HINT}</p>}
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block font-sans text-xs uppercase tracking-widest2 text-ivory/70">Password</label>
            <input id="password" type="password" className="input-dark" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'signin' ? 'Your password' : 'Choose a password'} minLength={mode === 'signin' ? undefined : 8} required />
            {mode !== 'signin' && <p className="mt-1 font-sans text-[11px] text-ivory/40">At least 8 characters.</p>}
          </div>
          {error && <p role="alert" className="border border-red-400/30 bg-red-950/40 px-4 py-3 font-serif text-red-200">{error}</p>}
          <button type="submit" disabled={busy} className="btn-gold w-full">
            {busy ? 'One moment…' : mode === 'signin' ? 'Enter the museum' : mode === 'bootstrap' ? 'Create the museum' : 'Join the family'}
          </button>
        </form>
        <button type="button" onClick={() => { clearRuntimeConfig(); window.location.assign('/?setup=1'); }} className="mt-5 w-full text-center font-sans text-xs text-champagne-bright underline decoration-champagne/40 underline-offset-4 hover:text-ivory">Database connection not working? Reconfigure it</button>
        <p className="mt-6 text-center font-serif text-sm italic text-ivory/40">
          {mode === 'bootstrap'
            ? 'First-run setup: this creates the museum and makes you its administrator. It works only while the museum has no members yet.'
            : mode === 'join'
              ? 'Received an invite code from the family administrator? Create your username here.'
              : 'Setting up for the first time? Use “Create the museum”. Family members with an invite code can use “Join with invite”.'}
        </p>
      </div>
    </div>
  );
}
