import { useState } from 'react';
import { useAsync, toErrorMessage } from '@/lib/useAsync';
import { supabase } from '@/lib/supabase';
import { uploadPhoto } from '@/lib/storage';
import type { Profile, Memory, MemoryStatus, Letter, Goal, ForumThread, ChatMessage, WallNote, Family } from '@/lib/types';import { Spinner, ErrorNotice, EmptyState, SampleTag, Modal } from '@/components/ui';
import {
  Images,
  MailOpen,
  Inbox,
  MessagesSquare,
  UserPlus,
  Megaphone,
  Target,
  Download,
  Check,
  X,
  Trash2,
  Plus,
} from 'lucide-react';

type Tab = 'memories' | 'letters' | 'queue' | 'moderation' | 'members' | 'lounge' | 'goals' | 'export';

const TABS: { id: Tab; label: string; icon: typeof Plus }[] = [
  { id: 'memories', label: 'Memories', icon: Images },
  { id: 'letters', label: 'Letters', icon: MailOpen },
  { id: 'queue', label: 'Approval Queue', icon: Inbox },
  { id: 'moderation', label: 'Moderation', icon: MessagesSquare },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'members', label: 'Family Access', icon: UserPlus },
  { id: 'lounge', label: 'Announcements & Polls', icon: Megaphone },
  { id: 'export', label: 'Backup & Export', icon: Download },
];

export default function AdminPage({ profile }: { profile: Profile }) {
  const [tab, setTab] = useState<Tab>('memories');

  return (
    <div className="animate-fadeUp">
      <header className="text-center">
        <p className="eyebrow">Administration</p>
        <h1 className="mt-3 font-display text-4xl text-ivory">The Keeper's Office</h1>
        <p className="mt-3 font-serif text-lg text-ivory/60">
          Curate the museum, welcome the family, and keep the halls tidy.
        </p>
      </header>

      <div className="mt-8 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Admin areas">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 border px-4 py-2.5 font-sans text-[11px] uppercase tracking-widest2 transition-colors ${
              tab === t.id ? 'border-champagne bg-champagne/15 text-champagne-bright' : 'border-ivory/15 text-ivory/60 hover:border-champagne/40'
            }`}
          >
            <t.icon className="h-3.5 w-3.5" aria-hidden />
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-10">
        {tab === 'memories' && <MemoriesAdmin familyId={profile.family_id} />}
        {tab === 'letters' && <LettersAdmin familyId={profile.family_id} />}
        {tab === 'queue' && <QueueAdmin />}
        {tab === 'moderation' && <ModerationAdmin />}
        {tab === 'goals' && <GoalsAdmin familyId={profile.family_id} />}
        {tab === 'members' && <MembersAdmin familyId={profile.family_id} />}
        {tab === 'lounge' && <LoungeAdmin familyId={profile.family_id} />}
        {tab === 'export' && <ExportAdmin />}
      </div>
    </div>
  );
}

/* ------------------------------ Memories CRUD ------------------------------ */

interface Collection { id: string; title: string }

function MemoriesAdmin({ familyId }: { familyId: string }) {
  const { loading, error, data, reload } = useAsync(async () => {
    const [m, c] = await Promise.all([
      supabase.from('memories').select('*').order('created_at', { ascending: false }),
      supabase.from('collections').select('id, title').order('sort_order'),
    ]);
    if (m.error) throw m.error;
    if (c.error) throw c.error;
    return { memories: m.data as Memory[], collections: c.data as Collection[] };
  }, []);
  const [editing, setEditing] = useState<Memory | 'new' | null>(null);

  if (loading) return <Spinner label="Fetching the collection" />;
  if (error) return <ErrorNotice message={error} onRetry={reload} />;

  async function remove(id: string, photoPath: string | null) {
    if (!confirm('Delete this memory permanently?')) return;
    if (photoPath) await supabase.storage.from('family-photos').remove([photoPath]);
    const { error } = await supabase.from('memories').delete().eq('id', id);
    if (error) alert(toErrorMessage(error));
    reload();
  }

  return (
    <div>
      <div className="mb-6 text-right">
        <button onClick={() => setEditing('new')} className="btn-gold">
          <Plus className="h-4 w-4" aria-hidden /> Add memory
        </button>
      </div>
      {data!.memories.length === 0 ? (
        <EmptyState title="No memories yet" hint="Add the first photo and story to open the gallery." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data!.memories.map((m) => (
            <article key={m.id} className="frame-gold bg-navy-900/60 p-4">
              {m.photo_url && <img src={m.photo_url} alt="" className="mb-3 aspect-[4/3] w-full object-cover" />}
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-base text-ivory">{m.title}</h3>
                {m.is_sample && <SampleTag />}
              </div>
              <p className="mt-1 font-sans text-[10px] uppercase tracking-widest2 text-ivory/40">
                {m.status} · {m.memory_date ?? (m.memory_year ? `${m.memory_year} · exact date not recorded` : 'undated')}
              </p>
              <div className="mt-3 flex gap-2">
                <button onClick={() => setEditing(m)} className="btn-ghost flex-1 px-2 py-1.5 text-[10px]">Edit</button>
                <button
                  onClick={() => remove(m.id, m.photo_path)}
                  className="border border-red-400/30 px-3 py-1.5 text-red-300 transition-colors hover:bg-red-950/40"
                  aria-label={`Delete ${m.title}`}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <MemoryForm
        key={editing === 'new' ? 'new' : editing?.id ?? 'closed'}
        open={editing !== null}
        onClose={() => setEditing(null)}
        memory={editing === 'new' ? null : editing}
        collections={data?.collections ?? []}
        familyId={familyId}
        onSaved={() => {
          setEditing(null);
          reload();
        }}
      />
    </div>
  );
}

function MemoryForm({
  open,
  onClose,
  memory,
  collections,
  familyId,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  memory: Memory | null;
  collections: Collection[];
  familyId: string;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(memory?.title ?? '');
  const [description, setDescription] = useState(memory?.description ?? '');
  const [date, setDate] = useState(memory?.memory_date ?? '');
  const [people, setPeople] = useState((memory?.people ?? []).join(', '));
  const [collectionId, setCollectionId] = useState(memory?.collection_id ?? collections[0]?.id ?? '');
  const [status, setStatus] = useState<MemoryStatus>(memory?.status ?? 'approved');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      let photo_path = memory?.photo_path ?? null;
      let photo_url = memory?.photo_url ?? null;
      if (file) {
        photo_path = await uploadPhoto(file, familyId);
        const { data: urlData, error: urlErr } = await supabase.storage
          .from('family-photos')
          .createSignedUrl(photo_path, 60 * 60 * 12);
        if (urlErr) throw urlErr;
        photo_url = urlData.signedUrl;
      }
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        memory_date: date || null,
        people: people.split(',').map((p) => p.trim()).filter(Boolean),
        collection_id: collectionId || null,
        status,
        photo_path,
        photo_url,
      };
      const { error } = memory
        ? await supabase.from('memories').update(payload).eq('id', memory.id)
        : await supabase.from('memories').insert({ ...payload, family_id: familyId, submitted_by: null });
      if (error) throw error;
      onSaved();
    } catch (err) {
      setError(toErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={memory ? 'Edit memory' : 'Add memory'} wide>
      <form onSubmit={save} className="space-y-4">
        <input className="input-dark" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" required aria-label="Title" />
        <textarea className="input-dark min-h-28" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" aria-label="Description" />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block font-sans text-xs uppercase tracking-widest2 text-ivory/70">Date</span>
            <input type="date" className="input-dark" value={date ?? ''} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1.5 block font-sans text-xs uppercase tracking-widest2 text-ivory/70">Collection</span>
            <select className="input-dark" value={collectionId} onChange={(e) => setCollectionId(e.target.value)}>
              <option value="">None</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </label>
        </div>
        <input className="input-dark" value={people} onChange={(e) => setPeople(e.target.value)} placeholder="People featured (comma-separated)" aria-label="People" />
        <label className="block">
          <span className="mb-1.5 block font-sans text-xs uppercase tracking-widest2 text-ivory/70">Photo</span>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="w-full font-sans text-sm text-ivory/60 file:mr-3 file:border file:border-champagne/40 file:bg-transparent file:px-3 file:py-1.5 file:text-xs file:uppercase file:tracking-widest2 file:text-champagne"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block font-sans text-xs uppercase tracking-widest2 text-ivory/70">Status</span>
          <select className="input-dark" value={status} onChange={(e) => setStatus(e.target.value as MemoryStatus)}>
            <option value="approved">Approved (published)</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
          </select>
        </label>
        {error && <p className="border border-red-400/30 bg-red-950/40 px-4 py-3 font-serif text-red-200">{error}</p>}
        <button type="submit" className="btn-gold w-full" disabled={busy}>
          {busy ? 'Saving…' : 'Save memory'}
        </button>
      </form>
    </Modal>
  );
}

/* ------------------------------ Letters CRUD ------------------------------- */

function LettersAdmin({ familyId }: { familyId: string }) {
  const { loading, error, data, reload } = useAsync(async () => {
    const { data, error } = await supabase.from('letters').select('*').order('created_at');
    if (error) throw error;
    return data as Letter[];
  }, []);
  const [editing, setEditing] = useState<Letter | 'new' | null>(null);

  if (loading) return <Spinner label="Fetching the letters" />;
  if (error) return <ErrorNotice message={error} onRetry={reload} />;

  return (
    <div>
      <div className="mb-6 text-right">
        <button onClick={() => setEditing('new')} className="btn-gold">
          <Plus className="h-4 w-4" aria-hidden /> Write a letter
        </button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {data!.map((l) => (
          <article key={l.id} className="frame-gold bg-navy-900/60 p-5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-lg text-ivory">{l.title}</h3>
              {l.is_sample && <SampleTag />}
            </div>
            <p className="mt-1 font-sans text-[10px] uppercase tracking-widest2 text-ivory/40">To: {l.author}</p>
            <div className="mt-3 flex gap-2">
              <button onClick={() => setEditing(l)} className="btn-ghost flex-1 px-2 py-1.5 text-[10px]">Edit</button>
              <button
                onClick={async () => {
                  if (!confirm('Delete this letter?')) return;
                  await supabase.from('letters').delete().eq('id', l.id);
                  reload();
                }}
                className="border border-red-400/30 px-3 py-1.5 text-red-300 hover:bg-red-950/40"
                aria-label={`Delete ${l.title}`}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          </article>
        ))}
      </div>

      {editing !== null && (
        <LetterForm
          open
          onClose={() => setEditing(null)}
          letter={editing === 'new' ? null : editing}
          familyId={familyId}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </div>
  );
}

function LetterForm({
  open,
  onClose,
  letter,
  familyId,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  letter: Letter | null;
  familyId: string;
  onSaved: () => void;
}) {
  const [author, setAuthor] = useState<Letter['author']>(letter?.author ?? 'amma');
  const [title, setTitle] = useState(letter?.title ?? '');
  const [salutation, setSalutation] = useState(letter?.salutation ?? '');
  const [body, setBody] = useState(letter?.body ?? '');
  const [dedication, setDedication] = useState(letter?.dedication ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const payload = { author, title: title.trim(), salutation: salutation.trim() || null, body, dedication: dedication.trim() || null, updated_at: new Date().toISOString() };
      const { error } = letter
        ? await supabase.from('letters').update(payload).eq('id', letter.id)
        : await supabase.from('letters').insert({ ...payload, family_id: familyId });
      if (error) throw error;
      onSaved();
    } catch (err) {
      setError(toErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={letter ? 'Edit letter' : 'Write a letter'} wide>
      <form onSubmit={save} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block font-sans text-xs uppercase tracking-widest2 text-ivory/70">Dedicated to</span>
          <select className="input-dark" value={author} onChange={(e) => setAuthor(e.target.value as Letter['author'])}>
            <option value="amma">Amma</option>
            <option value="appa">Appa</option>
            <option value="family">The whole family</option>
          </select>
        </label>
        <input className="input-dark" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Letter title" required aria-label="Title" />
        <input className="input-dark" value={salutation} onChange={(e) => setSalutation(e.target.value)} placeholder="Salutation (e.g. Dear Amma,)" aria-label="Salutation" />
        <textarea className="input-dark min-h-48" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Your letter…" required aria-label="Letter body" />
        <input className="input-dark" value={dedication} onChange={(e) => setDedication(e.target.value)} placeholder="Closing (e.g. With all our love)" aria-label="Closing" />
        {error && <p className="border border-red-400/30 bg-red-950/40 px-4 py-3 font-serif text-red-200">{error}</p>}
        <button type="submit" className="btn-gold w-full" disabled={busy}>
          {busy ? 'Saving…' : 'Save letter'}
        </button>
      </form>
    </Modal>
  );
}

/* ------------------------------ Approval queue ----------------------------- */

function QueueAdmin() {
  const { loading, error, data, reload } = useAsync(async () => {
    const { data, error } = await supabase.from('memories').select('*').eq('status', 'pending').order('created_at');
    if (error) throw error;
    return data as Memory[];
  }, []);

  async function decide(m: Memory, status: MemoryStatus) {
    const { error } = await supabase.from('memories').update({ status }).eq('id', m.id);
    if (error) alert(toErrorMessage(error));
    reload();
  }

  if (loading) return <Spinner label="Checking the inbox" />;
  if (error) return <ErrorNotice message={error} onRetry={reload} />;
  const pending = data!;

  return (
    <div className="space-y-5">
      <h2 className="font-display text-2xl text-ivory">Submitted memories awaiting approval</h2>
      {pending.length === 0 ? (
        <EmptyState title="Nothing waiting" hint="Family submissions will appear here for your approval." />
      ) : (
        pending.map((m) => (
          <article key={m.id} className="frame-gold flex flex-col gap-4 bg-navy-900/60 p-5 sm:flex-row sm:items-center">
            {m.photo_url && <img src={m.photo_url} alt="" className="h-24 w-full border border-champagne/20 object-cover sm:w-36" />}
            <div className="flex-1">
              <h3 className="font-display text-lg text-ivory">{m.title}</h3>
              <p className="mt-1 line-clamp-2 font-serif text-ivory/60">{m.description}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => decide(m, 'approved')} className="btn-gold px-4 py-2 text-[10px]">
                <Check className="h-4 w-4" aria-hidden /> Approve
              </button>
              <button onClick={() => decide(m, 'rejected')} className="btn-ghost px-4 py-2 text-[10px]">
                <X className="h-4 w-4" aria-hidden /> Reject
              </button>
            </div>
          </article>
        ))
      )}
    </div>
  );
}

/* --------------------------------- Goals ---------------------------------- */

function GoalsAdmin({ familyId }: { familyId: string }) {
  const { loading, error, data, reload } = useAsync(async () => {
    const { data, error } = await supabase.from('goals').select('*').order('created_at');
    if (error) throw error;
    return data as Goal[];
  }, []);

  if (loading) return <Spinner label="Charting the future" />;
  if (error) return <ErrorNotice message={error} onRetry={reload} />;
  const goals = data!;

  async function toggle(g: Goal) {
    const { error } = await supabase
      .from('goals')
      .update({ is_done: !g.is_done, done_at: g.is_done ? null : new Date().toISOString() })
      .eq('id', g.id);
    if (error) alert(toErrorMessage(error));
    reload();
  }

  async function remove(id: string) {
    if (!confirm('Remove this goal?')) return;
    const { error } = await supabase.from('goals').delete().eq('id', id);
    if (error) alert(toErrorMessage(error));
    reload();
  }

  async function addGoal(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const title = String(fd.get('title') ?? '').trim();
    if (!title) return;
    const { error } = await supabase.from('goals').insert({
      family_id: familyId,
      title,
      description: String(fd.get('description') ?? '').trim() || null,
      category: String(fd.get('category') ?? '').trim() || null,
      target_year: Number(fd.get('target_year')) || 2027,
    });
    if (error) {
      alert(toErrorMessage(error));
      return;
    }
    form.reset();
    reload();
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section>
        <h2 className="font-display text-xl text-ivory">2027 Bucket List</h2>
        <div className="mt-4 space-y-2">
          {goals.length === 0 && <p className="font-serif italic text-ivory/40">The list is empty.</p>}
          {goals.map((g) => (
            <div key={g.id} className="flex items-center gap-3 border border-ivory/10 bg-navy-900/60 p-3">
              <input
                type="checkbox"
                checked={g.is_done}
                onChange={() => toggle(g)}
                className="accent-[#C9A961]"
                aria-label={`Mark ${g.title} as ${g.is_done ? 'not done' : 'done'}`}
              />
              <div className="flex-1">
                <p className={`font-display text-ivory ${g.is_done ? 'line-through opacity-60' : ''}`}>{g.title}</p>
                <p className="font-sans text-[10px] uppercase tracking-widest2 text-ivory/40">{g.category ?? 'general'} · {g.target_year}</p>
              </div>
              <button onClick={() => remove(g.id)} aria-label={`Delete ${g.title}`} className="text-ivory/30 hover:text-red-300">
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-xl text-ivory">Add a goal</h2>
        <form onSubmit={addGoal} className="mt-4 space-y-3 border border-champagne/20 bg-navy-900/60 p-5">
          <input name="title" className="input-dark" placeholder="Goal title" required aria-label="Goal title" />
          <textarea name="description" className="input-dark min-h-20" placeholder="Description" aria-label="Goal description" />
          <div className="grid gap-3 sm:grid-cols-2">
            <input name="category" className="input-dark" placeholder="Category (e.g. adventure)" aria-label="Category" />
            <input name="target_year" type="number" defaultValue={2027} className="input-dark" placeholder="Target year" aria-label="Target year" />
          </div>
          <button type="submit" className="btn-gold w-full">Add goal</button>
        </form>
      </section>
    </div>
  );
}

/* -------------------------------- Moderation ------------------------------- */

function ModerationAdmin() {
  const { loading, error, data, reload } = useAsync(async () => {
    const [c, t, w] = await Promise.all([
      supabase.from('chat_messages').select('*').order('created_at', { ascending: false }).limit(50),
      supabase.from('forum_threads').select('*').order('created_at', { ascending: false }),
      supabase.from('wall_notes').select('*').order('created_at', { ascending: false }),
    ]);
    if (c.error) throw c.error;
    if (t.error) throw t.error;
    if (w.error) throw w.error;
    return { chat: c.data as ChatMessage[], threads: t.data as ForumThread[], notes: w.data as WallNote[] };
  }, []);

  if (loading) return <Spinner label="Reading the room" />;
  if (error) return <ErrorNotice message={error} onRetry={reload} />;

  const del = async (table: 'chat_messages' | 'forum_threads' | 'wall_notes', id: string) => {
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) alert(toErrorMessage(error));
    reload();
  };

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <section>
        <h2 className="font-display text-xl text-ivory">Chat</h2>
        <div className="mt-4 space-y-2">
          {data!.chat.length === 0 && <p className="font-serif italic text-ivory/40">Quiet so far.</p>}
          {data!.chat.map((m) => (
            <div key={m.id} className="flex items-center justify-between gap-2 border border-ivory/10 bg-navy-900/60 p-3">
              <p className="line-clamp-2 flex-1 font-serif text-sm text-ivory/75">{m.body}</p>
              <button onClick={() => del('chat_messages', m.id)} aria-label="Delete message" className="text-ivory/30 hover:text-red-300">
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 className="font-display text-xl text-ivory">Forum threads</h2>
        <div className="mt-4 space-y-2">
          {data!.threads.length === 0 && <p className="font-serif italic text-ivory/40">None yet.</p>}
          {data!.threads.map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-2 border border-ivory/10 bg-navy-900/60 p-3">
              <p className="flex-1 font-serif text-sm text-ivory/75">{t.title}</p>
              <button onClick={() => del('forum_threads', t.id)} aria-label="Delete thread" className="text-ivory/30 hover:text-red-300">
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 className="font-display text-xl text-ivory">Wall notes</h2>
        <div className="mt-4 space-y-2">
          {data!.notes.length === 0 && <p className="font-serif italic text-ivory/40">The wall is bare.</p>}
          {data!.notes.map((n) => (
            <div key={n.id} className="flex items-center justify-between gap-2 border border-ivory/10 bg-navy-900/60 p-3">
              <p className="line-clamp-2 flex-1 font-serif text-sm text-ivory/75">{n.body}</p>
              <button onClick={() => del('wall_notes', n.id)} aria-label="Delete note" className="text-ivory/30 hover:text-red-300">
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* --------------------------------- Members --------------------------------- */

function MembersAdmin({ familyId }: { familyId: string }) {
  const { loading, error, data, reload } = useAsync(async () => {
    const [p, f] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at'),
      supabase.from('families').select('*').eq('id', familyId).maybeSingle(),
    ]);
    if (p.error) throw p.error;
    if (f.error) throw f.error;
    return { profiles: p.data as Profile[], family: f.data as Family | null };
  }, []);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [usernameDraft, setUsernameDraft] = useState('');

  if (loading) return <Spinner label="Opening the guest book" />;
  if (error) return <ErrorNotice message={error} onRetry={reload} />;

  async function setRole(p: Profile, role: 'member' | 'admin') {
    const { error } = await supabase.from('profiles').update({ role }).eq('id', p.id);
    if (error) {
      alert(toErrorMessage(error));
      return;
    }
    reload();
  }

  async function saveUsername(p: Profile) {
    const { error } = await supabase.rpc('set_my_username', { p_profile_id: p.id, p_username: usernameDraft.trim().toLowerCase() });
    if (error) {
      alert(toErrorMessage(error));
      return;
    }
    setEditingId(null);
    reload();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <section className="frame-gold bg-navy-900/60 p-6">
        <h2 className="font-display text-xl text-ivory">Invite code</h2>
        <p className="mt-2 font-serif text-ivory/60">
          Share this code with relatives. They choose “Join with invite” on the sign-in screen, pick a username, and enter the code.
        </p>
        <p className="mt-4 border border-champagne/40 bg-navy-950 px-4 py-3 text-center font-sans text-lg tracking-widest2 text-champagne-bright">
          {data!.family?.invite_code ?? '—'}
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl text-ivory">Members</h2>
        <div className="mt-4 space-y-2">
          {data!.profiles.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-3 border border-ivory/10 bg-navy-900/60 p-4">
              <div>
                <p className="font-display text-ivory">
                  {p.display_name}
                  {p.username ? <span className="ml-2 font-sans text-xs text-champagne">@{p.username}</span> : null}
                </p>
                <p className="font-sans text-[10px] uppercase tracking-widest2 text-ivory/40">{p.role}</p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                {editingId === p.id ? (
                  <>
                    <input
                      className="input-dark w-40 py-1.5 text-xs"
                      value={usernameDraft}
                      onChange={(e) => setUsernameDraft(e.target.value.toLowerCase())}
                      placeholder="new username"
                      aria-label="New username"
                    />
                    <button onClick={() => saveUsername(p)} className="btn-gold px-3 py-1.5 text-[10px]">
                      Save
                    </button>
                    <button onClick={() => setEditingId(null)} className="btn-ghost px-3 py-1.5 text-[10px]">
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        setEditingId(p.id);
                        setUsernameDraft(p.username ?? '');
                      }}
                      className="btn-ghost px-3 py-1.5 text-[10px]"
                    >
                      {p.username ? 'Change username' : 'Set username'}
                    </button>
                    {p.role === 'member' ? (
                      <button onClick={() => setRole(p, 'admin')} className="btn-ghost px-3 py-1.5 text-[10px]">
                        Make admin
                      </button>
                    ) : (
                      <button onClick={() => setRole(p, 'member')} className="btn-ghost px-3 py-1.5 text-[10px]">
                        Make member
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ------------------------------ Lounge admin ------------------------------- */

function LoungeAdmin({ familyId }: { familyId: string }) {
  const { loading, error, data, reload } = useAsync(async () => {
    const [p, o, v, ch] = await Promise.all([
      supabase.from('polls').select('*').order('created_at', { ascending: false }),
      supabase.from('poll_options').select('*').order('sort_order'),
      supabase.from('poll_votes').select('*'),
      supabase.from('challenges').select('*').order('created_at', { ascending: false }),
    ]);
    if (p.error) throw p.error;
    if (o.error) throw o.error;
    if (v.error) throw v.error;
    if (ch.error) throw ch.error;
    return { polls: p.data as import('@/lib/types').Poll[], options: o.data as import('@/lib/types').PollOption[], votes: v.data as import('@/lib/types').PollVote[], challenges: ch.data as import('@/lib/types').Challenge[] };
  }, []);
  const [showPoll, setShowPoll] = useState(false);
  const [showChallenge, setShowChallenge] = useState(false);

  if (loading) return <Spinner label="Setting the stage" />;
  if (error) return <ErrorNotice message={error} onRetry={reload} />;

  return (
    <div className="space-y-10">
      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl text-ivory">Polls</h2>
          <button onClick={() => setShowPoll(true)} className="btn-gold">
            <Plus className="h-4 w-4" aria-hidden /> New poll
          </button>
        </div>
        <div className="mt-5 space-y-3">
          {data!.polls.length === 0 && <p className="font-serif italic text-ivory/40">No polls yet.</p>}
          {data!.polls.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-3 border border-ivory/10 bg-navy-900/60 p-4">
              <div>
                <p className="font-display text-ivory">{p.question}</p>
                <p className="font-sans text-[10px] uppercase tracking-widest2 text-ivory/40">
                  {data!.votes.filter((v) => v.poll_id === p.id).length} votes · {p.is_open ? 'open' : 'closed'}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    await supabase.from('polls').update({ is_open: !p.is_open }).eq('id', p.id);
                    reload();
                  }}
                  className="btn-ghost px-3 py-1.5 text-[10px]"
                >
                  {p.is_open ? 'Close' : 'Reopen'}
                </button>
                <button
                  onClick={async () => {
                    if (!confirm('Delete poll?')) return;
                    await supabase.from('polls').delete().eq('id', p.id);
                    reload();
                  }}
                  className="border border-red-400/30 px-3 py-1.5 text-red-300 hover:bg-red-950/40"
                  aria-label="Delete poll"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl text-ivory">Challenges</h2>
          <button onClick={() => setShowChallenge(true)} className="btn-gold">
            <Plus className="h-4 w-4" aria-hidden /> New challenge
          </button>
        </div>
        <div className="mt-5 space-y-3">
          {data!.challenges.length === 0 && <p className="font-serif italic text-ivory/40">No challenges yet.</p>}
          {data!.challenges.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-3 border border-ivory/10 bg-navy-900/60 p-4">
              <div>
                <p className="font-display text-ivory">{c.title}</p>
                <p className="font-sans text-[10px] uppercase tracking-widest2 text-ivory/40">{c.month_label}</p>
              </div>
              <button
                onClick={async () => {
                  if (!confirm('Delete challenge?')) return;
                  await supabase.from('challenges').delete().eq('id', c.id);
                  reload();
                }}
                className="border border-red-400/30 px-3 py-1.5 text-red-300 hover:bg-red-950/40"
                aria-label="Delete challenge"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          ))}
        </div>
      </section>

      {showPoll && (
        <PollForm
          open
          onClose={() => setShowPoll(false)}
          familyId={familyId}
          onSaved={() => {
            setShowPoll(false);
            reload();
          }}
        />
      )}
      {showChallenge && (
        <ChallengeForm
          open
          onClose={() => setShowChallenge(false)}
          familyId={familyId}
          onSaved={() => {
            setShowChallenge(false);
            reload();
          }}
        />
      )}
    </div>
  );
}

function PollForm({ open, onClose, familyId, onSaved }: { open: boolean; onClose: () => void; familyId: string; onSaved: () => void }) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { data: poll, error: pollErr } = await supabase
        .from('polls')
        .insert({ family_id: familyId, question: question.trim() })
        .select('id')
        .maybeSingle();
      if (pollErr) throw pollErr;
      const rows = options
        .map((label, i) => ({ poll_id: poll!.id, label: label.trim(), sort_order: i + 1 }))
        .filter((r) => r.label);
      if (rows.length) {
        const { error: optErr } = await supabase.from('poll_options').insert(rows);
        if (optErr) throw optErr;
      }
      onSaved();
    } catch (err) {
      setError(toErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="New poll">
      <form onSubmit={save} className="space-y-4">
        <input className="input-dark" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Question" required aria-label="Poll question" />
        {options.map((o, i) => (
          <input
            key={i}
            className="input-dark"
            value={o}
            onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))}
            placeholder={`Option ${i + 1}`}
            aria-label={`Option ${i + 1}`}
          />
        ))}
        <button type="button" onClick={() => setOptions([...options, ''])} className="btn-ghost w-full">
          Add another option
        </button>
        {error && <p className="border border-red-400/30 bg-red-950/40 px-4 py-3 font-serif text-red-200">{error}</p>}
        <button type="submit" className="btn-gold w-full" disabled={busy}>
          {busy ? 'Creating…' : 'Create poll'}
        </button>
      </form>
    </Modal>
  );
}

function ChallengeForm({ open, onClose, familyId, onSaved }: { open: boolean; onClose: () => void; familyId: string; onSaved: () => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [monthLabel, setMonthLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await supabase.from('challenges').insert({
      family_id: familyId,
      title: title.trim(),
      description: description.trim() || null,
      month_label: monthLabel.trim() || null,
    });
    setBusy(false);
    if (error) {
      setError(toErrorMessage(error));
      return;
    }
    onSaved();
  }

  return (
    <Modal open={open} onClose={onClose} title="New challenge">
      <form onSubmit={save} className="space-y-4">
        <input className="input-dark" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Challenge title" required aria-label="Challenge title" />
        <textarea className="input-dark min-h-24" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Details" aria-label="Challenge details" />
        <input className="input-dark" value={monthLabel} onChange={(e) => setMonthLabel(e.target.value)} placeholder="Month label (e.g. January 2027)" aria-label="Month label" />
        {error && <p className="border border-red-400/30 bg-red-950/40 px-4 py-3 font-serif text-red-200">{error}</p>}
        <button type="submit" className="btn-gold w-full" disabled={busy}>
          {busy ? 'Creating…' : 'Create challenge'}
        </button>
      </form>
    </Modal>
  );
}

/* --------------------------------- Export ---------------------------------- */

function ExportAdmin() {
  const [busy, setBusy] = useState(false);

  async function exportAll() {
    setBusy(true);
    try {
      const tables = ['memories', 'letters', 'awards', 'goals', 'chat_messages', 'forum_threads', 'forum_replies', 'polls', 'poll_options', 'poll_votes', 'challenges', 'wall_notes'];
      const dump: Record<string, unknown[]> = {};
      for (const t of tables) {
        const { data, error } = await supabase.from(t).select('*');
        if (error) throw error;
        dump[t] = data ?? [];
      }
      const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `project-forever-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(toErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl text-center">
      <h2 className="font-display text-2xl text-ivory">Backup & export</h2>
      <p className="mt-3 font-serif text-ivory/60">
        Download every memory, letter, award, goal, message, poll and note as a single JSON file — a full snapshot of the museum.
      </p>
      <button onClick={exportAll} className="btn-gold mt-8" disabled={busy}>
        <Download className="h-4 w-4" aria-hidden /> {busy ? 'Preparing…' : 'Download backup'}
      </button>
    </div>
  );
}
