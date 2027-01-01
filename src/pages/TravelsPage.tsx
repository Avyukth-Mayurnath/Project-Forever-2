import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MapPin, CalendarDays, Camera, Compass, Search, ChevronDown, ChevronUp } from 'lucide-react';
import { useAsync } from '@/lib/useAsync';
import { supabase } from '@/lib/supabase';
import { getSignedUrls } from '@/lib/storage';
import type { Memory } from '@/lib/types';
import { SectionHeading, Spinner, ErrorNotice, EmptyState, SampleTag } from '@/components/ui';

function dateLabel(value: string | null, year: number | null) {
  if (!value) return year ? `${year} · exact date not recorded` : 'Date not recorded';
  return new Date(value + 'T00:00:00').toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
}

function memoryYear(memory: Memory) {
  return memory.memory_year ?? (memory.memory_date ? new Date(memory.memory_date + 'T00:00:00').getFullYear() : null);
}

export default function TravelsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedPlace = searchParams.get('place')?.trim() ?? '';
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('all');
  const [expanded, setExpanded] = useState<string[]>([]);
  const { loading, error, data, reload } = useAsync(async () => {
    const { data, error } = await supabase.from('memories').select('*')
      .eq('status', 'approved').not('location', 'is', null).order('memory_date', { ascending: false });
    if (error) throw error;
    const rows = data as Memory[];
    const photoPaths = rows.map((memory) => memory.photo_path).filter((path): path is string => Boolean(path));
    const signedUrls = await getSignedUrls(photoPaths);
    return rows
      .filter((memory) => memory.location?.trim())
      .map((memory) => ({
        ...memory,
        photo_url: memory.photo_path ? signedUrls[memory.photo_path] ?? null : memory.photo_url,
      }));
  }, []);

  const memories = useMemo(() => data ?? [], [data]);
  const years = useMemo(() => [...new Set(memories.map(memoryYear).filter((year): year is number => year !== null))].sort((a, b) => b - a), [memories]);
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filtered = memories.filter((memory) => {
    const year = memoryYear(memory);
    const matchesYear = yearFilter === 'all' || String(year ?? '') === yearFilter;
    const matchesPlace = !selectedPlace || memory.location?.toLocaleLowerCase() === selectedPlace.toLocaleLowerCase();
    const matchesSearch = !normalizedSearch || [memory.location, memory.title, memory.description].some((value) => value?.toLocaleLowerCase().includes(normalizedSearch));
    return matchesYear && matchesPlace && matchesSearch;
  });

  const yearGroups = useMemo(() => {
    const groups = new Map<string, Map<string, Memory[]>>();
    for (const memory of filtered) {
      const year = String(memoryYear(memory) ?? 'Undated');
      const place = memory.location!.trim();
      if (!groups.has(year)) groups.set(year, new Map());
      const places = groups.get(year)!;
      if (!places.has(place)) places.set(place, []);
      places.get(place)!.push(memory);
    }
    return [...groups.entries()].sort((a, b) => {
      if (a[0] === 'Undated') return 1;
      if (b[0] === 'Undated') return -1;
      return Number(b[0]) - Number(a[0]);
    });
  }, [filtered]);

  const destinationCount = new Set(filtered.map((memory) => memory.location!.trim())).size;
  const photoCount = filtered.filter((memory) => memory.photo_url).length;

  if (loading) return <Spinner label="Unfolding the travel journal" />;
  if (error) return <ErrorNotice message={error} onRetry={reload} />;

  return (
    <div className="animate-fadeUp">
      <SectionHeading eyebrow="The Travel Journal" title="Places We've Been" intro="A year-by-year record of the places Amma and Appa have explored, with each destination gathered into its own chapter." />

      <section className="mx-auto mt-9 grid max-w-5xl grid-cols-3 divide-x divide-champagne/15 border-y border-champagne/20 py-5 text-center">
        <div><p className="font-display text-3xl text-champagne-bright">{destinationCount}</p><p className="eyebrow mt-1">Places shown</p></div>
        <div><p className="font-display text-3xl text-champagne-bright">{filtered.length}</p><p className="eyebrow mt-1">Memories</p></div>
        <div><p className="font-display text-3xl text-champagne-bright">{photoCount}</p><p className="eyebrow mt-1">Photographs</p></div>
      </section>

      <section className="mx-auto mt-7 max-w-5xl border border-champagne/20 bg-navy-900/35 p-4 sm:p-5" aria-label="Search and filter travel memories">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_190px]">
          <label className="block">
            <span className="mb-1.5 block font-sans text-[10px] uppercase tracking-widest2 text-ivory/50">Find a place or memory</span>
            <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ivory/35" aria-hidden /><input value={search} onChange={(event) => setSearch(event.target.value)} className="input-dark pl-10" type="search" placeholder="Search destinations, titles, stories" /></div>
          </label>
          <label className="block">
            <span className="mb-1.5 block font-sans text-[10px] uppercase tracking-widest2 text-ivory/50">Travel year</span>
            <select value={yearFilter} onChange={(event) => setYearFilter(event.target.value)} className="input-dark">
              <option value="all">All years</option>
              {years.map((year) => <option key={year} value={String(year)}>{year}</option>)}
              <option value="">Undated</option>
            </select>
          </label>
        </div>
        {(selectedPlace || search || yearFilter !== 'all') && <div className="mt-3 flex justify-between gap-3 border-t border-champagne/10 pt-3"><p className="font-serif text-sm text-ivory/60">Filtered travel journal</p><button onClick={() => { setSearch(''); setYearFilter('all'); setSearchParams({}); }} className="font-sans text-[10px] uppercase tracking-widest2 text-champagne underline underline-offset-4">Clear filters</button></div>}
      </section>

      {yearGroups.length === 0 ? (
        <div className="mx-auto mt-12 max-w-2xl"><EmptyState title={selectedPlace ? 'No matching travel chapter' : 'The travel journal is waiting'} hint="Try another search or year, or add a memory with a destination in the Museum." /></div>
      ) : (
        <div className="mx-auto mt-12 max-w-5xl space-y-14">
          {yearGroups.map(([year, places]) => {
            const yearMemories = [...places.values()].flat();
            const photoTotal = yearMemories.filter((memory) => memory.photo_url).length;
            return <section key={year} className="animate-fadeUp">
              <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-champagne/25 pb-5">
                <div><p className="eyebrow">Travel year</p><h2 className="gold-text mt-1 font-display text-5xl sm:text-6xl">{year}</h2></div>
                <div className="flex gap-4 font-sans text-[10px] uppercase tracking-widest2 text-ivory/45"><span>{places.size} places</span><span>{yearMemories.length} memories</span><span>{photoTotal} photos</span></div>
              </header>
              <div className="grid gap-4 md:grid-cols-2">
                {[...places.entries()].map(([place, placeMemories]) => {
                  const key = `${year}::${place}`;
                  const isOpen = expanded.includes(key) || Boolean(selectedPlace);
                  return <article key={key} className="border border-champagne/20 bg-navy-900/45">
                    <button type="button" onClick={() => setExpanded((current) => isOpen ? current.filter((item) => item !== key) : [...current, key])} aria-expanded={isOpen} className="flex w-full items-center justify-between gap-4 p-4 text-left transition-colors hover:bg-champagne/5 sm:p-5">
                      <div className="flex min-w-0 items-start gap-3"><MapPin className="mt-1 h-4 w-4 shrink-0 text-champagne" aria-hidden /><div className="min-w-0"><h3 className="font-display text-xl text-ivory sm:text-2xl">{place}</h3><p className="mt-1 font-sans text-[10px] uppercase tracking-widest2 text-ivory/40">{placeMemories.length} {placeMemories.length === 1 ? 'memory' : 'memories'} · {placeMemories.filter((memory) => memory.photo_url).length} photos</p></div></div>
                      {isOpen ? <ChevronUp className="h-4 w-4 shrink-0 text-champagne" /> : <ChevronDown className="h-4 w-4 shrink-0 text-champagne" />}
                    </button>
                    {isOpen && <div className="grid gap-3 border-t border-champagne/10 p-3 sm:p-4">
                      {placeMemories.map((memory) => <article key={memory.id} className="grid gap-3 sm:grid-cols-[116px_minmax(0,1fr)]">
                        {memory.photo_url ? <img src={memory.photo_url} alt={memory.title} loading="lazy" className="aspect-[4/3] w-full object-cover sm:aspect-square" /> : <div className="flex aspect-[4/3] items-center justify-center bg-navy-800 text-champagne/35 sm:aspect-square"><Camera className="h-6 w-6" /></div>}
                        <div className="min-w-0"><p className="flex items-center gap-1.5 font-sans text-[10px] uppercase tracking-widest2 text-champagne/70"><CalendarDays className="h-3 w-3" />{dateLabel(memory.memory_date, memory.memory_year)}</p><div className="mt-1 flex flex-wrap items-start gap-2"><h4 className="font-display text-lg leading-snug text-ivory">{memory.title}</h4>{memory.is_sample && <SampleTag />}</div>{memory.description && <p className="mt-1 line-clamp-4 whitespace-pre-line font-serif text-sm leading-relaxed text-ivory/60">{memory.description}</p>}</div>
                      </article>)}
                    </div>}
                  </article>;
                })}
              </div>
            </section>;
          })}
        </div>
      )}

      <div className="mx-auto mt-14 max-w-3xl border border-champagne/15 bg-navy-900/40 p-6 text-center"><Compass className="mx-auto h-5 w-5 text-champagne" aria-hidden /><p className="mt-3 font-serif italic text-ivory/60">Every destination has a story. Each year is a chapter; each place is a collection of moments.</p></div>
    </div>
  );
}
