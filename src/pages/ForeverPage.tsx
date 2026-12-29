import { useState } from 'react';
import { useAsync } from '@/lib/useAsync';
import { supabase } from '@/lib/supabase';
import type { Letter } from '@/lib/types';
import { Spinner, ErrorNotice, EmptyState, SampleTag } from '@/components/ui';
import { Heart } from 'lucide-react';

export default function ForeverPage() {
  const [step, setStep] = useState(0);
  const { loading, error, data, reload } = useAsync(async () => {
    const { data, error } = await supabase.from('letters').select('*').eq('author', 'family').order('created_at');
    if (error) throw error;
    return data as Letter[];
  }, []);

  if (loading) return <Spinner label="Opening the last room" />;
  if (error) return <ErrorNotice message={error} onRetry={reload} />;
  const letters = data!;

  if (step === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center animate-fadeIn">
        <p className="eyebrow">The Forever Room</p>
        <h1 className="gold-text mt-6 max-w-2xl font-display text-4xl leading-tight sm:text-5xl lg:text-6xl">
          Before you go, there is one more door.
        </h1>
        <p className="mt-6 max-w-md font-serif text-lg italic text-ivory/60">
          Behind it is everything we never quite manage to say out loud.
        </p>
        <button onClick={() => setStep(1)} className="btn-gold mt-10">
          Open the last door <Heart className="h-4 w-4" aria-hidden />
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl animate-fadeUp space-y-10 text-center">
      <div>
        <p className="eyebrow">The Forever Room</p>
        <h1 className="gold-text mt-3 font-display text-4xl sm:text-5xl">For Amma & Appa</h1>
        <div className="mx-auto mt-6 h-px w-16 bg-champagne/50" aria-hidden />
      </div>

      {letters.length === 0 ? (
        <EmptyState title="The final letter is still being written" hint="It will appear here soon." />
      ) : (
        letters.map((l) => (
          <article key={l.id} className="frame-gold bg-navy-900/70 p-8 text-left sm:p-10">
            {l.is_sample && <SampleTag className="mb-4" />}
            {l.salutation && <p className="font-serif text-xl italic text-champagne-bright">{l.salutation}</p>}
            <p className="mt-4 whitespace-pre-line font-serif text-lg leading-relaxed text-ivory/85">{l.body}</p>
            {l.dedication && <p className="mt-6 text-right font-serif italic text-ivory/60">— {l.dedication}</p>}
          </article>
        ))
      )}

      <div className="pt-4">
        <Heart className="mx-auto h-8 w-8 animate-glowPulse text-champagne" fill="currentColor" aria-hidden />
        <p className="mt-4 font-serif italic text-ivory/50">
          Thank you for everything. This museum stays open forever.
        </p>
      </div>
    </div>
  );
}
