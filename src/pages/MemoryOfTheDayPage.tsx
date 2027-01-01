import { useMemo } from 'react';
import { CalendarHeart, Sparkles } from 'lucide-react';
import { useAsync } from '@/lib/useAsync';
import { supabase } from '@/lib/supabase';
import { getSignedUrls } from '@/lib/storage';
import type { Memory } from '@/lib/types';
import { SectionHeading, Spinner, ErrorNotice, EmptyState, SampleTag } from '@/components/ui';

export default function MemoryOfTheDayPage() {
  const { loading, error, data, reload } = useAsync(async () => {
    const { data, error } = await supabase.from('memories').select('*')
      .eq('status', 'approved')
      .order('memory_date', { ascending: true });
    if (error) throw error;
    const rows = (data as Memory[]).filter((memory) => !memory.is_sample);
    const photoPaths = rows.map((memory) => memory.photo_path).filter((path): path is string => Boolean(path));
    const signedUrls = await getSignedUrls(photoPaths);
    return rows.map((memory) => ({
      ...memory,
      photo_url: memory.photo_path ? signedUrls[memory.photo_path] ?? null : memory.photo_url,
    }));
  }, []);

  const memory = useMemo(() => {
    if (!data?.length) return null;
    const today = new Date();
    const dayKey = Number(`${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`);
    return data[dayKey % data.length];
  }, [data]);

  if (loading) return <Spinner label="Finding a memory to revisit" />;
  if (error) return <ErrorNotice message={error} onRetry={reload} />;

  return (
    <div className="animate-fadeUp">
      <SectionHeading eyebrow="A Small Trip Back in Time" title="Memory of the Day" intro="A little reminder that the best moments deserve to be revisited." />
      {!memory ? (
        <div className="mx-auto mt-12 max-w-2xl"><EmptyState title="A memory will appear here soon" hint="Once a real family memory has been added and approved, this page will choose one to feature each day." /></div>
      ) : (
        <article className="mx-auto mt-12 max-w-3xl border border-champagne/25 bg-navy-900/60">
          {memory.photo_url && <img src={memory.photo_url} alt={memory.title} className="max-h-[520px] w-full object-cover" />}
          <div className="p-6 sm:p-10">
            <div className="flex items-center gap-2 text-champagne"><Sparkles className="h-4 w-4" aria-hidden /><span className="eyebrow">Today’s memory</span></div>
            <h2 className="mt-4 font-display text-3xl text-ivory sm:text-4xl">{memory.title}</h2>
            <p className="mt-3 flex items-center gap-2 font-sans text-[10px] uppercase tracking-widest2 text-ivory/45"><CalendarHeart className="h-3.5 w-3.5" aria-hidden />{memory.memory_date ? new Date(memory.memory_date + 'T00:00:00').toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : 'A date still to be remembered'}{memory.location ? ` · ${memory.location}` : ''}</p>
            {memory.description && <p className="mt-6 whitespace-pre-line font-serif text-lg leading-relaxed text-ivory/75">{memory.description}</p>}
            {memory.is_sample && <SampleTag className="mt-5" />}
          </div>
        </article>
      )}
    </div>
  );
}
