import { useEffect, useMemo, useRef, useState } from 'react';
import { useAsync, toErrorMessage } from '@/lib/useAsync';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import type {
  ChatMessage,
  ForumThread,
  ForumReply,
  Poll,
  PollOption,
  PollVote,
  Challenge,
  WallNote,
  Profile,
  Reaction,
} from '@/lib/types';
import { SectionHeading, Spinner, ErrorNotice, EmptyState, SampleTag } from '@/components/ui';
import { Send, MessageCircle, BarChart3, Megaphone, StickyNote, Trash2, Timer } from 'lucide-react';

type Tab = 'chat' | 'forum' | 'polls' | 'challenges' | 'wall';

const TABS: { id: Tab; label: string; icon: typeof Send }[] = [
  { id: 'chat', label: 'Group Chat', icon: MessageCircle },
  { id: 'forum', label: 'Forum', icon: Megaphone },
  { id: 'polls', label: 'Polls', icon: BarChart3 },
  { id: 'challenges', label: 'Challenges', icon: Timer },
  { id: 'wall', label: 'Memory Wall', icon: StickyNote },
];

interface LoungeData {
  chat: ChatMessage[];
  threads: ForumThread[];
  replies: ForumReply[];
  polls: Poll[];
  options: PollOption[];
  votes: PollVote[];
  challenges: Challenge[];
  notes: WallNote[];
  reactions: Reaction[];
  profiles: Profile[];
}

export default function LoungePage() {
  const { profile, isAdmin } = useAuth();
  const [tab, setTab] = useState<Tab>('chat');

  const { loading, error, data, reload } = useAsync<LoungeData>(async () => {
    const [c, t, r, p, o, v, ch, w, re, pr] = await Promise.all([
      supabase.from('chat_messages').select('*').order('created_at'),
      supabase.from('forum_threads').select('*').order('created_at', { ascending: false }),
      supabase.from('forum_replies').select('*').order('created_at'),
      supabase.from('polls').select('*').order('created_at', { ascending: false }),
      supabase.from('poll_options').select('*').order('sort_order'),
      supabase.from('poll_votes').select('*'),
      supabase.from('challenges').select('*').order('created_at', { ascending: false }),
      supabase.from('wall_notes').select('*').order('created_at', { ascending: false }),
      supabase.from('reactions').select('*'),
      supabase.from('profiles').select('id, display_name, role, avatar_url'),
    ]);
    for (const e of [c.error, t.error, r.error, p.error, o.error, v.error, ch.error, w.error, re.error, pr.error]) {
      if (e) throw e;
    }
    return {
      chat: c.data as ChatMessage[],
      threads: t.data as ForumThread[],
      replies: r.data as ForumReply[],
      polls: p.data as Poll[],
      options: o.data as PollOption[],
      votes: v.data as PollVote[],
      challenges: ch.data as Challenge[],
      notes: w.data as WallNote[],
      reactions: re.data as Reaction[],
      profiles: pr.data as Profile[],
    };
  }, []);

  if (loading) return <Spinner label="Warming up the lounge" />;
  if (error) return <ErrorNotice message={error} onRetry={reload} />;

  return (
    <div className="animate-fadeUp space-y-10">
      <SectionHeading
        eyebrow="Family Lounge"
        title="Where the Family Gathers"
        intro="The living room of our museum — talk, plan, vote, and pin little notes to the wall. Everything here is shared with the whole family, and only the family."
      />

      <div className="flex flex-wrap justify-center gap-2" role="tablist" aria-label="Lounge areas">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 border px-4 py-2.5 font-sans text-[11px] uppercase tracking-widest2 transition-colors ${
              tab === t.id
                ? 'border-champagne bg-champagne/15 text-champagne-bright'
                : 'border-ivory/15 text-ivory/60 hover:border-champagne/40'
            }`}
          >
            <t.icon className="h-3.5 w-3.5" aria-hidden />
            {t.label}
          </button>
        ))}
      </div>

      <div className="mx-auto max-w-4xl">
        {tab === 'chat' && <ChatArea data={data!} reload={reload} />}
        {tab === 'forum' && <ForumArea data={data!} reload={reload} isAdmin={isAdmin} />}
        {tab === 'polls' && <PollsArea data={data!} reload={reload} />}
        {tab === 'challenges' && <ChallengesArea data={data!} />}
        {tab === 'wall' && <WallArea data={data!} reload={reload} profileId={profile?.id ?? null} />}
      </div>
    </div>
  );
}

/* ---------------------------------- Chat ---------------------------------- */

function ChatArea({ data, reload }: { data: LoungeData; reload: () => void }) {
  const { profile } = useAuth();
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [data.chat.length]);

  const nameById = useMemo(() => new Map(data.profiles.map((p) => [p.id, p.username ? `@${p.username}` : p.display_name])), [data.profiles]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !draft.trim()) return;
    setBusy(true);
    const { error } = await supabase
      .from('chat_messages')
      .insert({ family_id: profile.family_id, author_id: profile.id, body: draft.trim() });
    setBusy(false);
    if (error) {
      alert(toErrorMessage(error));
      return;
    }
    setDraft('');
    reload();
  }

  return (
    <div className="border border-champagne/20 bg-navy-900/60">
      <div className="max-h-[55vh] space-y-4 overflow-y-auto p-5 sm:p-6">
        {data.chat.length === 0 ? (
          <EmptyState title="No messages yet" hint="Say hello — this chat belongs to the whole family." />
        ) : (
          data.chat.map((m) => {
            const mine = m.author_id === profile?.id;
            return (
              <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] border px-4 py-3 ${
                    mine ? 'border-champagne/40 bg-champagne/10' : 'border-ivory/15 bg-navy-850'
                  }`}
                >
                  <p className="font-sans text-[10px] uppercase tracking-widest2 text-ivory/40">
                    {nameById.get(m.author_id) ?? 'Family'}
                    {'  ·  '}
                    {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  <p className="mt-1 whitespace-pre-line font-serif text-base text-ivory/85">{m.body}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-champagne/15 p-4">
        <input
          className="input-dark flex-1"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={profile ? 'Write to the family…' : 'Sign in to chat'}
          disabled={!profile}
          aria-label="Chat message"
        />
        <button type="submit" className="btn-gold px-5" disabled={busy || !profile || !draft.trim()} aria-label="Send">
          <Send className="h-4 w-4" aria-hidden />
        </button>
      </form>
    </div>
  );
}

/* ---------------------------------- Forum --------------------------------- */

function ForumArea({ data, reload, isAdmin }: { data: LoungeData; reload: () => void; isAdmin: boolean }) {
  const { profile } = useAuth();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [announcement, setAnnouncement] = useState(false);
  const [openThreadId, setOpenThreadId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [busy, setBusy] = useState(false);

  const nameById = useMemo(() => new Map(data.profiles.map((p) => [p.id, p.username ? `@${p.username}` : p.display_name])), [data.profiles]);

  async function postThread(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !title.trim() || !body.trim()) return;
    setBusy(true);
    const { error } = await supabase.from('forum_threads').insert({
      family_id: profile.family_id,
      author_id: profile.id,
      title: title.trim(),
      body: body.trim(),
      is_announcement: announcement,
    });
    setBusy(false);
    if (error) {
      alert(toErrorMessage(error));
      return;
    }
    setTitle('');
    setBody('');
    setAnnouncement(false);
    reload();
  }

  async function postReply(threadId: string) {
    if (!profile || !replyDraft.trim()) return;
    setBusy(true);
    const { error } = await supabase
      .from('forum_replies')
      .insert({ thread_id: threadId, author_id: profile.id, body: replyDraft.trim() });
    setBusy(false);
    if (error) {
      alert(toErrorMessage(error));
      return;
    }
    setReplyDraft('');
    reload();
  }

  async function removeThread(id: string) {
    if (!confirm('Delete this thread for the whole family?')) return;
    const { error } = await supabase.from('forum_threads').delete().eq('id', id);
    if (error) alert(toErrorMessage(error));
    reload();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={postThread} className="space-y-3 border border-champagne/20 bg-navy-900/60 p-5 sm:p-6">
        <h3 className="font-display text-lg text-ivory">Start a discussion</h3>
        <input className="input-dark" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Topic" required />
        <textarea
          className="input-dark min-h-24"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="What's on your mind?"
          required
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 font-sans text-xs uppercase tracking-widest2 text-ivory/60">
            <input type="checkbox" checked={announcement} onChange={(e) => setAnnouncement(e.target.checked)} className="accent-[#C9A961]" />
            Pin as announcement
          </label>
          <button type="submit" className="btn-gold" disabled={busy || !profile}>
            Post
          </button>
        </div>
      </form>

      {data.threads.length === 0 ? (
        <EmptyState title="No discussions yet" hint="Start the first family conversation above." />
      ) : (
        data.threads.map((t) => {
          const replies = data.replies.filter((r) => r.thread_id === t.id);
          const open = openThreadId === t.id;
          return (
            <article
              key={t.id}
              className={`frame-gold p-5 sm:p-6 ${t.is_announcement ? 'border-champagne/50 bg-champagne/5' : 'bg-navy-900/60'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {t.is_announcement && (
                      <span className="flex items-center gap-1 border border-champagne/50 px-2 py-0.5 font-sans text-[10px] uppercase tracking-widest2 text-champagne-bright">
                        <Megaphone className="h-3 w-3" aria-hidden /> Announcement
                      </span>
                    )}
                    <h3 className="font-display text-xl text-ivory">{t.title}</h3>
                  </div>
                  <p className="mt-1 font-sans text-[11px] uppercase tracking-widest2 text-ivory/40">
                    {nameById.get(t.author_id) ?? 'Family'} · {new Date(t.created_at).toLocaleDateString()}
                  </p>
                </div>
                {(isAdmin || t.author_id === profile?.id) && (
                  <button onClick={() => removeThread(t.id)} aria-label="Delete thread" className="p-1 text-ivory/30 transition-colors hover:text-red-300">
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                )}
              </div>
              <p className="mt-3 whitespace-pre-line font-serif text-base leading-relaxed text-ivory/75">{t.body}</p>

              <button
                onClick={() => setOpenThreadId(open ? null : t.id)}
                className="mt-4 font-sans text-xs uppercase tracking-widest2 text-champagne-bright underline underline-offset-4"
              >
                {open ? 'Hide replies' : `Replies (${replies.length})`}
              </button>

              {open && (
                <div className="mt-4 space-y-3 border-l border-champagne/25 pl-4">
                  {replies.map((r) => (
                    <div key={r.id}>
                      <p className="font-sans text-[10px] uppercase tracking-widest2 text-ivory/40">{nameById.get(r.author_id) ?? 'Family'}</p>
                      <p className="font-serif text-ivory/75">{r.body}</p>
                    </div>
                  ))}
                  {replies.length === 0 && <p className="font-serif italic text-ivory/40">No replies yet.</p>}
                  <div className="flex gap-2 pt-2">
                    <input
                      className="input-dark flex-1"
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      placeholder="Write a reply…"
                      aria-label="Reply"
                    />
                    <button onClick={() => postReply(t.id)} className="btn-gold px-4" disabled={busy || !replyDraft.trim()}>
                      <Send className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })
      )}
    </div>
  );
}

/* ---------------------------------- Polls --------------------------------- */

function PollsArea({ data, reload }: { data: LoungeData; reload: () => void }) {
  const { profile } = useAuth();
  const myVotes = new Map(data.votes.filter((v) => v.voter_id === profile?.id).map((v) => [v.poll_id, v.option_id]));

  async function vote(poll: Poll, optionId: string) {
    if (!profile) return;
    const existing = myVotes.get(poll.id);
    if (existing) {
      const { error } = await supabase.from('poll_votes').update({ option_id: optionId }).eq('poll_id', poll.id).eq('voter_id', profile.id);
      if (error) alert(toErrorMessage(error));
    } else {
      const { error } = await supabase.from('poll_votes').insert({
        family_id: poll.family_id,
        poll_id: poll.id,
        option_id: optionId,
        voter_id: profile.id,
      });
      if (error) alert(toErrorMessage(error));
    }
    reload();
  }

  if (data.polls.length === 0) {
    return <EmptyState title="No polls yet" hint="Family polls will appear here when they are opened." />;
  }

  return (
    <div className="space-y-6">
      {data.polls.map((poll) => {
        const options = data.options.filter((o) => o.poll_id === poll.id);
        const votes = data.votes.filter((v) => v.poll_id === poll.id);
        const total = votes.length || 1;
        const myVote = myVotes.get(poll.id);
        return (
          <section key={poll.id} className="frame-gold bg-navy-900/60 p-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-xl text-ivory">{poll.question}</h3>
              <span className={`font-sans text-[10px] uppercase tracking-widest2 ${poll.is_open ? 'text-champagne-bright' : 'text-ivory/40'}`}>
                {poll.is_open ? 'Open' : 'Closed'}
              </span>
            </div>
            <div className="mt-5 space-y-3">
              {options.map((o) => {
                const count = votes.filter((v) => v.option_id === o.id).length;
                const pct = Math.round((count / total) * 100);
                const mine = myVote === o.id;
                return (
                  <button
                    key={o.id}
                    onClick={() => vote(poll, o.id)}
                    disabled={!poll.is_open}
                    className={`relative block w-full overflow-hidden border px-4 py-3 text-left transition-colors ${
                      mine ? 'border-champagne' : 'border-ivory/15 hover:border-champagne/40'
                    }`}
                    aria-pressed={mine}
                  >
                    <span className="absolute inset-y-0 left-0 bg-champagne/15 transition-all duration-700" style={{ width: `${pct}%` }} aria-hidden />
                    <span className="relative flex items-center justify-between font-serif text-ivory/85">
                      <span>
                        {mine && <span className="text-champagne-bright">✓ </span>}
                        {o.label}
                      </span>
                      <span className="font-sans text-xs text-ivory/50">
                        {count} · {pct}%
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-4 font-sans text-[11px] uppercase tracking-widest2 text-ivory/40">{votes.length} vote{votes.length === 1 ? '' : 's'} cast</p>
          </section>
        );
      })}
    </div>
  );
}

/* -------------------------------- Challenges ------------------------------- */

function ChallengesArea({ data }: { data: LoungeData }) {
  if (data.challenges.length === 0) {
    return <EmptyState title="No challenges right now" hint="A monthly family challenge will be posted here." />;
  }
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {data.challenges.map((c) => (
        <article key={c.id} className="frame-gold bg-navy-900/60 p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg text-champagne-bright">{c.title}</h3>
            <span className="border border-champagne/40 px-2 py-0.5 font-sans text-[10px] uppercase tracking-widest2 text-champagne">
              {c.month_label ?? c.status}
            </span>
          </div>
          {c.description && <p className="mt-3 font-serif text-base leading-relaxed text-ivory/70">{c.description}</p>}
        </article>
      ))}
    </div>
  );
}

/* --------------------------------- Wall ----------------------------------- */

const WALL_COLORS: Record<string, string> = {
  gold: 'bg-[#C9A961]/15 border-champagne/40',
  cream: 'bg-[#F3EDDF]/10 border-ivory/30',
  navy: 'bg-navy-700/50 border-navy-500',
};

function WallArea({ data, reload, profileId }: { data: LoungeData; reload: () => void; profileId: string | null }) {
  const { profile } = useAuth();
  const [draft, setDraft] = useState('');
  const [color, setColor] = useState('gold');
  const [busy, setBusy] = useState(false);

  const nameById = useMemo(() => new Map(data.profiles.map((p) => [p.id, p.username ? `@${p.username}` : p.display_name])), [data.profiles]);

  async function post(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !draft.trim()) return;
    setBusy(true);
    const { error } = await supabase
      .from('wall_notes')
      .insert({ family_id: profile.family_id, author_id: profile.id, body: draft.trim(), color });
    setBusy(false);
    if (error) {
      alert(toErrorMessage(error));
      return;
    }
    setDraft('');
    reload();
  }

  async function remove(id: string) {
    const { error } = await supabase.from('wall_notes').delete().eq('id', id);
    if (error) alert(toErrorMessage(error));
    reload();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={post} className="border border-champagne/20 bg-navy-900/60 p-5">
        <textarea
          className="input-dark min-h-20"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Pin a memory, a thought, a thank-you…"
          aria-label="Wall note"
          required
        />
        <div className="mt-3 flex items-center justify-between">
          <div className="flex gap-2">
            {Object.keys(WALL_COLORS).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={`Use ${c} note`}
                className={`h-6 w-6 border ${WALL_COLORS[c]} ${color === c ? 'ring-2 ring-champagne' : ''}`}
              />
            ))}
          </div>
          <button type="submit" className="btn-gold" disabled={busy || !profile}>
            Pin note
          </button>
        </div>
      </form>

      {data.notes.length === 0 ? (
        <EmptyState title="The wall is bare" hint="Be the first to pin a note for the family." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.notes.map((n, i) => (
            <article
              key={n.id}
              className={`relative border p-5 ${WALL_COLORS[n.color] ?? WALL_COLORS.gold} ${i % 3 === 1 ? 'rotate-1' : i % 3 === 2 ? '-rotate-1' : ''}`}
            >
              <p className="whitespace-pre-line font-serif text-base leading-relaxed text-ivory/85">{n.body}</p>
              <div className="mt-3 flex items-center justify-between">
                <p className="font-sans text-[10px] uppercase tracking-widest2 text-ivory/40">{nameById.get(n.author_id) ?? 'Family'}</p>
                {(n.author_id === profileId || profile?.role === 'admin') && (
                  <button onClick={() => remove(n.id)} aria-label="Remove note" className="text-ivory/30 hover:text-red-300">
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
