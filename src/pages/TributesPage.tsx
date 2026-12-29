import { useAsync } from '@/lib/useAsync';
import { supabase } from '@/lib/supabase';
import type { Letter } from '@/lib/types';
import { SectionHeading, Spinner, ErrorNotice, EmptyState, SampleTag } from '@/components/ui';

export default function TributesPage() {
  const { loading, error, data, reload } = useAsync(async () => {
    const { data, error } = await supabase.from('letters').select('*').order('created_at');
    if (error) throw error;
    return data as Letter[];
  }, []);

  if (loading) return <Spinner label="Unsealing the letters" />;
  if (error) return <ErrorNotice message={error} onRetry={reload} />;
  const letters = data!;

  const amma = letters.filter((l) => l.author === 'amma');
  const appa = letters.filter((l) => l.author === 'appa');
  const family = letters.filter((l) => l.author === 'family');

  return (
    <div className="animate-fadeUp space-y-16">
      <SectionHeading
        eyebrow="Amma & Appa"
        title="The Heart of the Museum"
        intro="Every museum needs its founders. These two built everything — the traditions, the laughter, the home we all carry with us. These words are for them."
      />

      <div className="grid gap-8 lg:grid-cols-2">
        <TributeColumn
          name="Amma"
          role="The light of the family"
          letters={amma}
          accent="from-champagne/20"
        />
        <TributeColumn
          name="Appa"
          role="The anchor of the family"
          letters={appa}
          accent="from-navy-500/40"
        />
      </div>

      {family.length > 0 && (
        <section>
          <h2 className="text-center font-display text-2xl italic text-ivory/70">From all of us</h2>
          <div className="mx-auto mt-8 max-w-2xl space-y-6">
            {family.map((l) => (
              <LetterCard key={l.id} letter={l} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function TributeColumn({
  name,
  role,
  letters,
  accent,
}: {
  name: string;
  role: string;
  letters: Letter[];
  accent: string;
}) {
  return (
    <section className={`relative border border-champagne/20 bg-gradient-to-b ${accent} to-transparent p-6 sm:p-8`}>
      <div className="text-center">
        <p className="eyebrow">Dedicated to</p>
        <h2 className="gold-text mt-2 font-display text-4xl sm:text-5xl">{name}</h2>
        <p className="mt-2 font-serif italic text-ivory/60">{role}</p>
      </div>
      <div className="mt-8 space-y-6">
        {letters.length === 0 ? (
          <EmptyState title="The letters are still being written" hint="Words for this parent will appear here soon." />
        ) : (
          letters.map((l) => <LetterCard key={l.id} letter={l} />)
        )}
      </div>
    </section>
  );
}

function LetterCard({ letter }: { letter: Letter }) {
  return (
    <article className="frame-gold bg-navy-900/70 p-6 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-xl text-champagne-bright">{letter.title}</h3>
        {letter.is_sample && <SampleTag />}
      </div>
      {letter.salutation && (
        <p className="mt-4 font-serif text-lg italic text-ivory/80">{letter.salutation}</p>
      )}
      <p className="mt-3 whitespace-pre-line font-serif text-base leading-relaxed text-ivory/75">{letter.body}</p>
      {letter.dedication && (
        <p className="mt-5 text-right font-serif italic text-ivory/60">— {letter.dedication}</p>
      )}
    </article>
  );
}
