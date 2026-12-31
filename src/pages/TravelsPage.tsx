import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MapPin, CalendarDays, Camera, Compass } from 'lucide-react';
import { useAsync } from '@/lib/useAsync';
import { supabase } from '@/lib/supabase';
import type { Memory } from '@/lib/types';
import { SectionHeading, Spinner, ErrorNotice, EmptyState, SampleTag } from '@/components/ui';

function dateLabel(value: string | null, year: number | null) {
  if (!value) return year ? `${year} · exact date not recorded` : 'Date not recorded';
  return new Date(value + 'T00:00:00').toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
}

export default function TravelsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedPlace = searchParams.get('place')?.trim() ?? '';
  const { loading, error, data, reload } = useAsync(async () => {
    const { data, error } = await supabase
      .from('memories')
      .select('*')
      .not('location', 'is', null)
      .order('memory_date', { ascending: false });
    if (error) throw error;
    return (data as Memory[]).filter((memory) => memory.location?.trim());
  }, []);

  const destinations = useMemo(() => {
    const grouped = new Map<string, Memory[]>();
    for (const memory of data ?? []) {
      const place = memory.location!.trim();
      const current = grouped.get(place) ?? [];
      current.push(memory);
      grouped.set(place, current);
    }
    return [...grouped.entries()].sort((a, b) => {
      const latestA = a[1].reduce((v, m) => m.memory_date && m.memory_date > v ? m.memory_date : v, '');
      const latestB = b[1].reduce((v, m) => m.memory_date && m.memory_date > v ? m.memory_date : v, '');
      return latestB.localeCompare(latestA);
    });
  }, [data]);

  const visibleDestinations = selectedPlace
    ? destinations.filter(([place]) => place.toLocaleLowerCase() === selectedPlace.toLocaleLowerCase())
    : destinations;

  if (loading) return <Spinner label="Unfolding the travel journal" />;
  if (error) return <ErrorNotice message={error} onRetry={reload} />;

  const trips = data ?? [];
  const years = new Set(trips.map((m) => m.memory_year ?? (m.memory_date ? new Date(m.memory_date + 'T00:00:00').getFullYear() : null)).filter((year): year is number => year !== null));

  return (
    <div className="animate-fadeUp">
      <SectionHeading
        eyebrow="The Travel Journal"
        title="Places We've Been"
        intro="A record of the places Amma and Appa have explored, the days spent there, and the little stories worth bringing home."
      />

      <section className="mx-auto mt-10 grid max-w-4xl grid-cols-3 border-y border-champagne/20 py-5 text-center">
        <div><p className="font-display text-3xl text-champagne-bright">{destinations.length}</p><p className="eyebrow mt-1">Destinations</p></div>
        <div><p className="font-display text-3xl text-champagne-bright">{trips.length}</p><p className="eyebrow mt-1">Travel memories</p></div>
        <div><p className="font-display text-3xl text-champagne-bright">{years.size}</p><p className="eyebrow mt-1">Years explored</p></div>
      </section>

      {selectedPlace && (
        <div className="mx-auto mt-8 flex max-w-4xl flex-wrap items-center justify-between gap-3 border border-champagne/20 bg-navy-900/40 px-4 py-3">
          <p className="font-serif text-sm text-ivory/70">Timeline destination: <span className="text-champagne-bright">{selectedPlace}</span></p>
          <button onClick={() => setSearchParams({})} className="font-sans text-[10px] uppercase tracking-widest2 text-champagne underline decoration-champagne/30 underline-offset-4 hover:text-champagne-bright">Show all destinations</button>
        </div>
      )}

      {visibleDestinations.length === 0 ? (
        <div className="mx-auto mt-12 max-w-2xl">
          <EmptyState title={selectedPlace ? 'No matching destination found' : 'The map is waiting for its first pin'} hint={selectedPlace ? 'This location may not have a travel memory yet. Add a memory with the same destination name in the Museum.' : 'When you add a memory or trip in the Museum, enter its destination in the location field. It will appear here automatically. No photograph is needed.'} />
        </div>
      ) : (
        <div className="mx-auto mt-12 max-w-4xl space-y-12">
          {visibleDestinations.map(([place, memories]) => (
            <section key={place} className="border-l border-champagne/35 pl-5 sm:pl-8">
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 text-champagne" aria-hidden />
                <div>
                  <h2 className="font-display text-2xl text-ivory sm:text-3xl">{place}</h2>
                  <p className="font-sans text-[10px] uppercase tracking-widest2 text-ivory/40">{memories.length} {memories.length === 1 ? 'memory' : 'memories'}</p>
                </div>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {memories.map((memory) => (
                  <article key={memory.id} className="frame-gold bg-navy-900/60 p-5">
                    {memory.photo_url && <img src={memory.photo_url} alt={memory.title} loading="lazy" className="mb-4 aspect-[16/9] w-full object-cover" />}
                    <div className="flex items-center gap-2 text-champagne/70"><CalendarDays className="h-3.5 w-3.5" aria-hidden /><span className="font-sans text-[10px] uppercase tracking-widest2">{dateLabel(memory.memory_date, memory.memory_year)}</span></div>
                    <div className="mt-2 flex items-start justify-between gap-2"><h3 className="font-display text-xl text-ivory">{memory.title}</h3>{memory.is_sample && <SampleTag />}</div>
                    {memory.description && <p className="mt-2 whitespace-pre-line font-serif leading-relaxed text-ivory/65">{memory.description}</p>}
                    {!memory.photo_url && <p className="mt-4 flex items-center gap-2 font-sans text-[10px] uppercase tracking-widest text-ivory/35"><Camera className="h-3 w-3" aria-hidden /> Photograph can be added later</p>}
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <div className="mx-auto mt-14 max-w-3xl border border-champagne/15 bg-navy-900/40 p-6 text-center">
        <Compass className="mx-auto h-5 w-5 text-champagne" aria-hidden />
        <p className="mt-3 font-serif italic text-ivory/60">Every destination has a story. Add a trip in the Museum and its chapter will find its place here.</p>
      </div>
    </div>
  );
}
