import { useEffect, useState } from 'react';
import { useAsync, toErrorMessage } from '@/lib/useAsync';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { getSignedUrls, uploadPhoto } from '@/lib/storage';
import BulkPhotoUpload from '@/components/BulkPhotoUpload';
import type { Memory, Collection, Profile, Reaction } from '@/lib/types';
import { SectionHeading, Spinner, ErrorNotice, EmptyState, SampleTag, Modal } from '@/components/ui';
import { Heart, Columns3, History, LayoutGrid, Camera, Images, ChevronLeft, ChevronRight, X, MapPin, Sparkles } from 'lucide-react';

type ViewMode = 'gallery' | 'timeline' | 'yearbook' | 'wall';

interface Merged extends Memory {
  author_name: string | null;
  collection_title: string | null;
}

function formatDate(date: string, opts: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' }) {
  return new Date(date + 'T00:00:00').toLocaleDateString(undefined, opts);
}

export default function MuseumPage() {
  const { profile } = useAuth();
  const [mode, setMode] = useState<ViewMode>('gallery');
  const [activeCollection, setActiveCollection] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeYear, setActiveYear] = useState('all');
  const [detail, setDetail] = useState<Merged | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);

  const { loading, error, data, reload } = useAsync(async () => {
    const [mem, cols, react] = await Promise.all([
      supabase.from('memories').select('*').eq('status', 'approved').order('memory_date', { ascending: true }),
      supabase.from('collections').select('*').order('sort_order'),
      supabase.from('reactions').select('*').eq('target_type', 'memory'),
    ]);
    for (const e of [mem.error, cols.error, react.error]) if (e) throw e;
    const memoryRows = mem.data as Memory[];
    const photoPaths = memoryRows.map((memory) => memory.photo_path).filter((path): path is string => Boolean(path));
    const signedUrls = await getSignedUrls(photoPaths);
    const authorIds = [...new Set(memoryRows.map((m) => m.submitted_by).filter(Boolean))] as string[];
    const profiles = authorIds.length
      ? (await supabase.from('profiles').select('id, display_name').in('id', authorIds)).data as Profile[]
      : [];
    const nameById = new Map((profiles ?? []).map((p) => [p.id, p.display_name]));
    const colTitle = new Map((cols.data as Collection[]).map((c) => [c.id, c.title]));
    const merged: Merged[] = memoryRows.map((m) => ({
      ...m,
      photo_url: m.photo_path ? signedUrls[m.photo_path] ?? null : m.photo_url,
      author_name: m.submitted_by ? nameById.get(m.submitted_by) ?? null : null,
      collection_title: m.collection_id ? colTitle.get(m.collection_id) ?? null : null,
    }));
    return { memories: merged, collections: cols.data as Collection[], reactions: (react.data as Reaction[]) ?? [] };
  }, []);

  if (loading) return <Spinner label="Unlocking the galleries" />;
  if (error) return <ErrorNotice message={error} onRetry={reload} />;
  const { memories, collections, reactions } = data!;

  const myReactions = new Set(reactions.filter((r) => r.author_id === profile?.id).map((r) => r.target_id));
  const reactionCounts = new Map<string, number>();
  for (const r of reactions) reactionCounts.set(r.target_id, (reactionCounts.get(r.target_id) ?? 0) + 1);

  async function toggleReaction(m: Merged) {
    if (!profile) return;
    try {
      const result = myReactions.has(m.id)
        ? await supabase.from('reactions').delete()
            .eq('author_id', profile.id)
            .eq('target_type', 'memory')
            .eq('target_id', m.id)
        : await supabase.from('reactions').insert({
            family_id: m.family_id,
            target_type: 'memory',
            target_id: m.id,
            kind: 'heart',
          });
      if (result.error) throw result.error;
      reload();
    } catch (err) {
      window.alert(toErrorMessage(err));
    }
  }

  const availableYears = [...new Set(memories.map((m) => m.memory_year ?? (m.memory_date ? new Date(m.memory_date + 'T00:00:00').getFullYear() : null)).filter((year): year is number => year !== null))].sort((a, b) => b - a);
  const query = searchQuery.trim().toLocaleLowerCase();
  const visible = memories.filter((m) => {
    const matchesCollection = !activeCollection || m.collection_id === activeCollection;
    const year = m.memory_year ?? (m.memory_date ? new Date(m.memory_date + 'T00:00:00').getFullYear() : null);
    const matchesYear = activeYear === 'all' || String(year ?? '') === activeYear;
    const matchesSearch = !query || [m.title, m.description, m.location, m.collection_title].some((value) => value?.toLocaleLowerCase().includes(query));
    return matchesCollection && matchesYear && matchesSearch;
  });
  const featured = [...visible].reverse().find((m) => m.photo_url) ?? null;
  const rest = featured ? visible.filter((m) => m.id !== featured.id) : visible;

  function openInViewer(m: Merged) {
    const idx = visible.findIndex((x) => x.id === m.id);
    setDetail(visible[Math.max(idx, 0)] ?? m);
  }

  function step(delta: number) {
    if (!detail || visible.length === 0) return;
    const idx = visible.findIndex((x) => x.id === detail.id);
    const next = visible[(idx + delta + visible.length) % visible.length];
    if (next) setDetail(next);
  }

  return (
    <div className="animate-fadeUp">
      <SectionHeading
        eyebrow="Memory Museum"
        title="The Photography Galleries"
        intro="Every wing of this museum holds pieces of us. Wander the featured frame, browse the collections, follow the years, or drift along the museum wall."
      />

      {/* Featured photograph */}
      {featured && (
        <section className="mx-auto mt-12 max-w-5xl" aria-label="Featured photograph">
          <button onClick={() => openInViewer(featured)} className="group relative block w-full text-left">
            <div className="relative aspect-[16/9] w-full overflow-hidden border border-champagne/25 sm:aspect-[21/9]">
              <img
                src={featured.photo_url!}
                alt={featured.title}
                className="h-full w-full object-cover transition-transform duration-[2s] group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/10 to-transparent" aria-hidden />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                <p className="eyebrow">Featured photograph</p>
                <h3 className="mt-2 font-display text-2xl text-ivory sm:text-3xl">{featured.title}</h3>
                <p className="mt-1 font-sans text-[11px] uppercase tracking-widest2 text-champagne">
                  {featured.memory_date ? formatDate(featured.memory_date) : 'Undated'}
                  {featured.collection_title ? ` — ${featured.collection_title}` : ''}
                </p>
                {featured.description && (
                  <p className="mt-2 hidden max-w-2xl font-serif text-base italic text-ivory/70 sm:block">
                    {featured.description.slice(0, 140)}
                    {featured.description.length > 140 ? '…' : ''}
                  </p>
                )}
              </div>
              {featured.is_sample && <SampleTag className="absolute right-4 top-4" />}
            </div>
          </button>
        </section>
      )}

      {/* Share a memory + view mode switcher */}
      <div className="mx-auto mt-12 flex max-w-3xl flex-col items-center gap-4">
        <div className="flex w-full max-w-md border border-champagne/25" role="tablist" aria-label="Viewing mode">
          {(
            [
              { id: 'gallery', label: 'Gallery', icon: Columns3 },
              { id: 'timeline', label: 'Timeline', icon: History },
              { id: 'yearbook', label: 'Year in Review', icon: History },
              { id: 'wall', label: 'Museum Wall', icon: LayoutGrid },
            ] as const
          ).map((v) => (
            <button
              key={v.id}
              role="tab"
              aria-selected={mode === v.id}
              onClick={() => setMode(v.id)}
              className={`flex flex-1 items-center justify-center gap-2 px-3 py-3 font-sans text-[11px] uppercase tracking-widest2 transition-colors ${
                mode === v.id ? 'bg-champagne/15 text-champagne-bright' : 'text-ivory/50 hover:text-ivory/80'
              }`}
            >
              <v.icon className="h-3.5 w-3.5" aria-hidden />
              <span className="hidden sm:inline">{v.label}</span>
            </button>
          ))}
        </div>

        {profile && (
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button onClick={() => setShareOpen(true)} className="btn-gold">
              <Camera className="h-4 w-4" aria-hidden /> Add a memory or trip
            </button>
            <button onClick={() => setBulkOpen(true)} className="btn-ghost flex items-center gap-2">
              <Images className="h-4 w-4" aria-hidden /> Upload a batch of photos
            </button>
          </div>
        )}
      </div>

      {/* Compact archive controls */}
      <section className="mx-auto mt-8 max-w-5xl border border-champagne/20 bg-navy-900/35 p-4 sm:p-5" aria-label="Filter the museum archive">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_220px]">
          <label className="block">
            <span className="mb-1.5 block font-sans text-[10px] uppercase tracking-widest2 text-ivory/50">Search memories</span>
            <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} className="input-dark" type="search" placeholder="Search titles, places, or stories" />
          </label>
          <label className="block">
            <span className="mb-1.5 block font-sans text-[10px] uppercase tracking-widest2 text-ivory/50">Year</span>
            <select value={activeYear} onChange={(event) => setActiveYear(event.target.value)} className="input-dark">
              <option value="all">All years</option>
              {availableYears.map((year) => <option key={year} value={String(year)}>{year}</option>)}
              <option value="">Undated</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block font-sans text-[10px] uppercase tracking-widest2 text-ivory/50">Collection</span>
            <select value={activeCollection ?? ''} onChange={(event) => setActiveCollection(event.target.value || null)} className="input-dark">
              <option value="">All collections</option>
              {collections.map((collection) => <option key={collection.id} value={collection.id}>{collection.title}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-champagne/10 pt-3">
          <p className="font-sans text-[10px] uppercase tracking-widest2 text-ivory/45">Showing <span className="text-champagne-bright">{visible.length}</span> of {memories.length} approved memories</p>
          {(searchQuery || activeYear !== 'all' || activeCollection) && <button onClick={() => { setSearchQuery(''); setActiveYear('all'); setActiveCollection(null); }} className="font-sans text-[10px] uppercase tracking-widest2 text-champagne underline underline-offset-4">Clear filters</button>}
        </div>
      </section>

      <div className="mt-10">
        {rest.length === 0 && !featured ? (
          <EmptyState
            title="This gallery is waiting for its first photograph"
            hint="Photos will appear here once they are shared by the family and approved by the administrator."
          />
        ) : mode === 'gallery' ? (
          <GalleryView memories={rest} onOpen={openInViewer} />
        ) : mode === 'timeline' ? (
          <TimelineView memories={visible} onOpen={openInViewer} />
        ) : mode === 'yearbook' ? (
          <YearOverviewView memories={visible} onOpen={openInViewer} />
        ) : (
          <WallView memories={rest} onOpen={openInViewer} />
        )}
      </div>

      {/* Full-screen photo viewer */}
      {detail && (
        <Lightbox
          memory={detail}
          onClose={() => setDetail(null)}
          onPrev={() => step(-1)}
          onNext={() => step(1)}
          liked={myReactions.has(detail.id)}
          likes={reactionCounts.get(detail.id) ?? 0}
          onLike={() => toggleReaction(detail)}
        />
      )}

      <ShareMemoryForm
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        collections={collections}
        onSubmitted={() => {
          setShareOpen(false);
          reload();
        }}
      />
      <BulkPhotoUpload
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        collections={collections}
        onUploaded={reload}
      />
    </div>
  );
}

/* ----------------------------- Editorial gallery ---------------------------- */

function GalleryView({ memories, onOpen }: { memories: Merged[]; onOpen: (m: Merged) => void }) {
  if (memories.length === 0) {
    return <EmptyState title="No photographs in this collection yet" hint="Choose another collection, or share the first photograph yourself." />;
  }
  return (
    <div className="columns-1 gap-5 sm:columns-2 lg:columns-3 [&>*]:mb-5">
      {memories.map((m, i) => (
        <button
          key={m.id}
          onClick={() => onOpen(m)}
          className="group animate-fadeUp block w-full text-left"
          style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
        >
          {m.photo_url ? (
            <div className="relative overflow-hidden">
              <img
                src={m.photo_url}
                alt={m.title}
                loading="lazy"
                className="w-full transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-navy-950/0 transition-colors duration-500 group-hover:bg-navy-950/25" aria-hidden />
              {m.is_sample && <SampleTag className="absolute right-2 top-2 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />}
              <div className="mt-3">
                <h3 className="font-display text-lg leading-snug text-ivory transition-colors group-hover:text-champagne-bright">{m.title}</h3>
                <p className="mt-0.5 font-sans text-[11px] uppercase tracking-widest2 text-ivory/40">
                  {m.memory_date ? formatDate(m.memory_date, { year: 'numeric', month: 'long' }) : 'Undated'}
                </p>
              </div>
            </div>
          ) : (
            <div className="frame-gold bg-navy-900/60 p-6">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-lg leading-snug text-ivory group-hover:text-champagne-bright">{m.title}</h3>
                {m.is_sample && <SampleTag />}
              </div>
              <p className="mt-1 font-sans text-[11px] uppercase tracking-widest2 text-ivory/40">
                {m.memory_date ? formatDate(m.memory_date, { year: 'numeric', month: 'long' }) : 'Undated'}
              </p>
              {m.description && <p className="mt-2 line-clamp-3 font-serif text-ivory/60">{m.description}</p>}
            </div>
          )}
        </button>
      ))}
    </div>
  );
}

/* --------------------------- Timeline, by year ------------------------------ */

function TimelineView({ memories, onOpen }: { memories: Merged[]; onOpen: (m: Merged) => void }) {
  const withDates = memories.filter((m) => m.memory_date || m.memory_year);
  const without = memories.filter((m) => !m.memory_date && !m.memory_year);
  const byYear = new Map<number, Merged[]>();
  for (const m of withDates) {
    const y = m.memory_year ?? new Date(m.memory_date! + 'T00:00:00').getFullYear();
    if (!byYear.has(y)) byYear.set(y, []);
    byYear.get(y)!.push(m);
  }
  const years = [...byYear.keys()].sort((a, b) => b - a);

  if (memories.length === 0) {
    return <EmptyState title="No dated photographs yet" hint="Add a date to a memory and it will appear on the timeline." />;
  }

  return (
    <div className="mx-auto max-w-4xl">
      {years.map((year) => (
        <section key={year} className="mb-14">
          <div className="flex items-center gap-4">
            <h3 className="gold-text font-display text-3xl">{year}</h3>
            <div className="h-px flex-1 bg-champagne/25" aria-hidden />
            <span className="font-sans text-[11px] uppercase tracking-widest2 text-ivory/40">
              {byYear.get(year)!.length} photo{byYear.get(year)!.length === 1 ? '' : 's'}
            </span>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {byYear.get(year)!.map((m) => (
              <article key={m.id} className="group">
                <button onClick={() => onOpen(m)} className="block w-full text-left">
                  <div className="relative aspect-[4/3] overflow-hidden border border-champagne/15">
                    {m.photo_url ? (
                      <img src={m.photo_url} alt={m.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-navy-800 font-display text-3xl text-champagne/30">PF</div>
                    )}
                  </div>
                  <p className="mt-2 font-sans text-[10px] uppercase tracking-widest2 text-champagne">
                    {m.memory_date ? formatDate(m.memory_date, { month: 'long', day: 'numeric' }) : `Date not recorded · ${year}`}
                  </p>
                  <h4 className="font-display text-base leading-snug text-ivory group-hover:text-champagne-bright">{m.title}</h4>
                </button>
                {m.location?.trim() && (
                  <a
                    href={`/travels?place=${encodeURIComponent(m.location.trim())}`}
                    className="mt-2 inline-flex items-center gap-1.5 font-sans text-[10px] uppercase tracking-widest2 text-champagne/75 underline decoration-champagne/30 underline-offset-4 transition-colors hover:text-champagne-bright"
                    aria-label={`Explore ${m.location} in Our Travels`}
                  >
                    <MapPin className="h-3 w-3" aria-hidden />
                    {m.location}
                  </a>
                )}
              </article>
            ))}
          </div>
        </section>
      ))}
      {without.length > 0 && (
        <section>
          <div className="flex items-center gap-4">
            <h3 className="font-display text-2xl italic text-ivory/60">Undated</h3>
            <div className="h-px flex-1 bg-champagne/15" aria-hidden />
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            {without.map((m) => (
              <button key={m.id} onClick={() => onOpen(m)} className="frame-gold bg-navy-900/70 px-5 py-3 text-left hover:bg-navy-800/70">
                <h4 className="font-display text-base text-ivory">{m.title}</h4>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/* ---------------------------- Year in review -------------------------------- */
function YearOverviewView({ memories, onOpen }: { memories: Merged[]; onOpen: (m: Merged) => void }) {
  const dated = memories.filter((m) => m.memory_date || m.memory_year);
  const undated = memories.filter((m) => !m.memory_date && !m.memory_year);
  const byYear = new Map<number, Merged[]>();
  for (const memory of dated) {
    const year = memory.memory_year ?? new Date(memory.memory_date! + 'T00:00:00').getFullYear();
    if (!byYear.has(year)) byYear.set(year, []);
    byYear.get(year)!.push(memory);
  }
  const years = [...byYear.keys()].sort((a, b) => b - a);

  if (memories.length === 0) {
    return <EmptyState title="Your family yearbook is waiting" hint="Add a dated memory, trip, or celebration. Each year will become a little chapter of your family's story." />;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-16">
      {years.map((year) => {
        const entries = byYear.get(year)!;
        const places = new Map<string, Merged[]>();
        for (const entry of entries) {
          const place = entry.location?.trim() || 'Everyday moments';
          if (!places.has(place)) places.set(place, []);
          places.get(place)!.push(entry);
        }
        const photoCount = entries.filter((entry) => entry.photo_url).length;
        return (
          <section key={year} className="animate-fadeUp">
            <div className="border-b border-champagne/25 pb-6">
              <p className="eyebrow">A year in our story</p>
              <h3 className="gold-text mt-2 font-display text-5xl sm:text-6xl">{year}</h3>
              <p className="mt-3 max-w-2xl font-serif text-base italic text-ivory/60">
                The places we went, the things we did, and the moments we brought home.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <span className="border border-champagne/20 px-3 py-2 font-sans text-[10px] uppercase tracking-widest2 text-champagne">{entries.length} memories</span>
                <span className="border border-champagne/20 px-3 py-2 font-sans text-[10px] uppercase tracking-widest2 text-champagne">{places.size} {places.size === 1 ? 'place or chapter' : 'places or chapters'}</span>
                <span className="border border-champagne/20 px-3 py-2 font-sans text-[10px] uppercase tracking-widest2 text-champagne">{photoCount} photographs</span>
              </div>
            </div>
            <div className="mt-8 space-y-10">
              {[...places.entries()].map(([place, placeMemories]) => (
                <div key={place}>
                  <div className="mb-4 flex items-center gap-3">
                    <span className="h-1.5 w-1.5 rounded-full bg-champagne" aria-hidden />
                    <h4 className="font-display text-2xl text-ivory">{place}</h4>
                    <span className="font-sans text-[10px] uppercase tracking-widest2 text-ivory/35">{placeMemories.length} {placeMemories.length === 1 ? 'moment' : 'moments'}</span>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {placeMemories.map((memory) => (
                      <button key={memory.id} onClick={() => onOpen(memory)} className="group text-left">
                        <div className="relative aspect-[4/3] overflow-hidden border border-champagne/15 bg-navy-900/70">
                          {memory.photo_url ? (
                            <img src={memory.photo_url} alt={memory.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                          ) : (
                            <div className="flex h-full items-center justify-center font-display text-3xl text-champagne/30">PF</div>
                          )}
                          {memory.is_sample && <SampleTag className="absolute right-2 top-2" />}
                        </div>
                        <p className="mt-3 font-sans text-[10px] uppercase tracking-widest2 text-champagne">{memory.memory_date ? formatDate(memory.memory_date, { month: 'long', day: 'numeric' }) : `Date not recorded · ${year}`}</p>
                        <h5 className="font-display text-lg text-ivory group-hover:text-champagne-bright">{memory.title}</h5>
                        {memory.description && <p className="mt-1 line-clamp-3 font-serif text-sm text-ivory/55">{memory.description}</p>}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
      {undated.length > 0 && (
        <section className="border-t border-champagne/20 pt-8">
          <h3 className="font-display text-2xl italic text-ivory/60">Memories waiting for a year</h3>
          <p className="mt-2 font-serif text-sm text-ivory/45">Add a date to place these in the right chapter.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            {undated.map((memory) => <button key={memory.id} onClick={() => onOpen(memory)} className="frame-gold bg-navy-900/70 px-5 py-3 text-left font-display text-ivory">{memory.title}</button>)}
          </div>
        </section>
      )}
    </div>
  );
}

/* -------------------------------- Museum wall ------------------------------- */

function WallView({ memories, onOpen }: { memories: Merged[]; onOpen: (m: Merged) => void }) {
  return (
    <div className="columns-2 gap-4 sm:columns-3 lg:columns-4 [&>*]:mb-4">
      {memories.map((m, i) => (
        <button
          key={m.id}
          onClick={() => onOpen(m)}
          className={`group frame-gold block w-full bg-navy-900/60 text-left transition-transform duration-500 hover:-translate-y-1 ${
            m.photo_url ? '' : i % 5 === 0 ? 'aspect-[3/4]' : i % 5 === 1 ? 'aspect-square' : 'aspect-[4/5]'
          }`}
        >
          {m.photo_url ? (
            <img src={m.photo_url} alt={m.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 bg-navy-800 p-4">
              <p className="font-display text-lg text-ivory/80">{m.title}</p>
              <p className="font-sans text-[10px] uppercase tracking-widest2 text-ivory/40">{m.memory_date?.slice(0, 4) ?? ''}</p>
            </div>
          )}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------ Full-screen viewer -------------------------- */

function Lightbox({
  memory,
  onClose,
  onPrev,
  onNext,
  liked,
  likes,
  onLike,
}: {
  memory: Merged;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  liked: boolean;
  likes: number;
  onLike: () => void;
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onPrev();
      if (e.key === 'ArrowRight') onNext();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, onPrev, onNext]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-navy-950/95 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-label={`Viewing ${memory.title}`}
      onClick={onClose}
    >
      <div className="flex items-center justify-between px-4 py-3 sm:px-6" onClick={(e) => e.stopPropagation()}>
        <span className="font-sans text-[11px] uppercase tracking-widest2 text-ivory/50">Photograph · Project Forever</span>
        <button
          onClick={onClose}
          aria-label="Close viewer"
          className="flex items-center gap-2 border border-ivory/20 px-3 py-2 font-sans text-[11px] uppercase tracking-widest2 text-ivory/70 transition-colors hover:border-champagne/50 hover:text-champagne-bright"
        >
          Close <X className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center gap-2 px-2 sm:gap-6 sm:px-6" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onPrev}
          aria-label="Previous photograph"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-champagne/30 text-champagne-bright transition-colors hover:bg-champagne/15"
        >
          <ChevronLeft className="h-6 w-6" aria-hidden />
        </button>
        {memory.photo_url ? (
          <img src={memory.photo_url} alt={memory.title} className="max-h-[72vh] max-w-full border border-champagne/25 object-contain" />
        ) : (
          <div className="flex h-[50vh] w-full max-w-2xl items-center justify-center border border-champagne/20 bg-navy-900/60">
            <p className="font-display text-3xl text-champagne/40">No photograph</p>
          </div>
        )}
        <button
          onClick={onNext}
          aria-label="Next photograph"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-champagne/30 text-champagne-bright transition-colors hover:bg-champagne/15"
        >
          <ChevronRight className="h-6 w-6" aria-hidden />
        </button>
      </div>

      <div className="px-4 py-5 text-center sm:px-8" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center justify-center gap-3">
            <h3 className="font-display text-xl text-ivory sm:text-2xl">{memory.title}</h3>
            {memory.is_sample && <SampleTag />}
          </div>
          <p className="mt-1 font-sans text-[11px] uppercase tracking-widest2 text-champagne">
            {memory.memory_date ? formatDate(memory.memory_date) : 'Undated'}
            {memory.collection_title ? ` — ${memory.collection_title}` : ''}
            {memory.author_name ? ` — shared by ${memory.author_name}` : ''}
          </p>
          {memory.description && <p className="mt-2 whitespace-pre-line font-serif text-base italic leading-relaxed text-ivory/70">{memory.description}</p>}
          {memory.people.length > 0 && <p className="mt-2 font-serif text-sm text-ivory/50">Featuring: {memory.people.join(', ')}</p>}
          <button
            onClick={onLike}
            className={`mx-auto mt-4 flex items-center gap-2 transition-transform hover:scale-110 ${liked ? 'text-champagne-bright' : 'text-ivory/50'}`}
            aria-label="Send love to this photograph"
          >
            <Heart className={`h-5 w-5 ${liked ? 'fill-current' : ''}`} aria-hidden />
            <span className="font-sans text-sm">{likes}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* --------------------------- Share a photograph ----------------------------- */

function ShareMemoryForm({
  open,
  onClose,
  collections,
  onSubmitted,
}: {
  open: boolean;
  onClose: () => void;
  collections: Collection[];
  onSubmitted: () => void;
}) {
  const { profile } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState('');
  const [people, setPeople] = useState('');
  const [collectionId, setCollectionId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [captionBusy, setCaptionBusy] = useState(false);
  const [captionError, setCaptionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function suggestPhotoCaption() {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setCaptionError('Choose an image smaller than 4 MB for AI caption suggestions.');
      return;
    }
    setCaptionBusy(true);
    setCaptionError(null);
    try {
      const photoDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read this photo.'));
        reader.onerror = () => reject(new Error('Could not read this photo.'));
        reader.readAsDataURL(file);
      });
      const { data, error } = await supabase.functions.invoke('forever-ai', {
        body: {
          task: 'photo_caption',
          photoDataUrl,
          message: 'Suggest a thoughtful title and caption for this family photograph.',
          history: [],
        },
      });
      if (error) throw error;
      if (!data?.title || !data?.caption) throw new Error('The Archivist could not create a title and caption. Please try again.');
      setTitle(data.title);
      setDescription(data.caption);
    } catch (err) {
      setCaptionError(toErrorMessage(err));
    } finally {
      setCaptionBusy(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setBusy(true);
    setError(null);
    try {
      let photo_url: string | null = null;
      let photo_path: string | null = null;
      if (file) {
        photo_path = await uploadPhoto(file, profile.family_id);
        const { data: urlData, error: urlErr } = await supabase.storage
          .from('family-photos')
          .createSignedUrl(photo_path, 60 * 60 * 12);
        if (urlErr) throw urlErr;
        photo_url = urlData.signedUrl;
      }
      const { error: insertErr } = await supabase.from('memories').insert({
        family_id: profile.family_id,
        submitted_by: profile.id,
        title: title.trim(),
        description: description.trim() || null,
        location: location.trim() || null,
        memory_date: date || null,
        people: people.split(',').map((p) => p.trim()).filter(Boolean),
        collection_id: collectionId || null,
        photo_url,
        photo_path,
        status: 'pending',
      });
      if (insertErr) throw insertErr;
      setTitle('');
      setDescription('');
      setLocation('');
      setDate('');
      setPeople('');
      setFile(null);
      onSubmitted();
    } catch (err) {
      setError(toErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Share a memory or trip">
      <form onSubmit={submit} className="space-y-4">
        <p className="font-serif text-sm italic text-ivory/60">
          Your memory will be reviewed by the family administrator before it appears in the yearbook. A photograph is optional.
        </p>
        <label className="block">
          <span className="mb-1.5 block font-sans text-xs uppercase tracking-widest2 text-ivory/70">Photograph (optional)</span>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => { setFile(e.target.files?.[0] ?? null); setCaptionError(null); }}

            className="w-full font-sans text-sm text-ivory/60 file:mr-3 file:border file:border-champagne/40 file:bg-transparent file:px-3 file:py-1.5 file:text-xs file:uppercase file:tracking-widest2 file:text-champagne"
          />
        </label>
        {file && <div className="space-y-2">
          <button type="button" onClick={() => void suggestPhotoCaption()} disabled={captionBusy} className="btn-ghost flex w-full items-center justify-center gap-2 disabled:opacity-50">
            <Sparkles className="h-4 w-4" aria-hidden /> {captionBusy ? 'Writing a thoughtful caption…' : 'Suggest a title & caption with FOREVER AI'}
          </button>
          <p className="font-serif text-xs italic text-ivory/45">The selected photo is sent securely to the AI service for this suggestion. Review and edit the words before saving.</p>
          {captionError && <p role="alert" className="border border-amber-300/20 bg-amber-900/10 px-3 py-2 text-xs text-amber-100/80">{captionError}</p>}
        </div>}
        <input className="input-dark" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" required aria-label="Title" />
        <textarea className="input-dark min-h-24" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What did you do there? Add the highlights, funny moments, and little details." aria-label="What happened" />
        <input className="input-dark" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Place or destination (e.g. Yellowstone, New York City)" aria-label="Place or destination" />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block font-sans text-xs uppercase tracking-widest2 text-ivory/70">Date</span>
            <input type="date" className="input-dark" value={date} onChange={(e) => setDate(e.target.value)} />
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
        {error && <p className="border border-red-400/30 bg-red-950/40 px-4 py-3 font-serif text-red-200">{error}</p>}
        <button type="submit" className="btn-gold w-full" disabled={busy}>
          {busy ? 'Uploading…' : 'Save memory for approval'}
        </button>
      </form>
    </Modal>
  );
}
