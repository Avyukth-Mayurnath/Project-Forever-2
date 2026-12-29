import { useAsync } from '@/lib/useAsync';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { toErrorMessage } from '@/lib/useAsync';
import type { Goal } from '@/lib/types';
import { SectionHeading, Spinner, ErrorNotice, EmptyState, SampleTag } from '@/components/ui';
import { CheckCircle2, Circle, Target } from 'lucide-react';

export default function FuturePage() {
  const { profile } = useAuth();
  const { loading, error, data, reload } = useAsync(async () => {
    const { data, error } = await supabase.from('goals').select('*').order('created_at');
    if (error) throw error;
    return data as Goal[];
  }, []);

  async function toggleDone(goal: Goal) {
    const { error } = await supabase
      .from('goals')
      .update({ is_done: !goal.is_done, done_at: goal.is_done ? null : new Date().toISOString() })
      .eq('id', goal.id);
    if (error) {
      alert(toErrorMessage(error));
      return;
    }
    reload();
  }

  if (loading) return <Spinner label="Charting the course" />;
  if (error) return <ErrorNotice message={error} onRetry={reload} />;
  const goals = data!;

  const done = goals.filter((g) => g.is_done).length;
  const progress = goals.length === 0 ? 0 : Math.round((done / goals.length) * 100);

  return (
    <div className="animate-fadeUp space-y-12">
      <SectionHeading
        eyebrow="Future Wing"
        title="The 2027 Bucket List"
        intro="The museum looks back. This wing looks forward — every adventure, promise and plan we intend to make real together."
      />

      <section className="mx-auto max-w-2xl border border-champagne/25 bg-navy-900/60 p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-xl text-ivory">
            <Target className="h-5 w-5 text-champagne" aria-hidden />
            Progress tracker
          </h2>
          <p className="font-sans text-sm text-champagne-bright">
            {done} of {goals.length} fulfilled
          </p>
        </div>
        <div className="mt-4 h-3 w-full border border-champagne/30 bg-navy-950" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div
            className="h-full bg-gradient-to-r from-champagne-deep via-champagne to-champagne-bright transition-all duration-1000"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-3 font-serif italic text-ivory/50">
          {progress === 100
            ? 'Every dream checked off. On to 2028.'
            : `${progress}% of the future already lived. The rest is waiting for us.`}
        </p>
      </section>

      {goals.length === 0 ? (
        <EmptyState title="The list is blank — for now" hint="Shared goals and future adventures will appear here." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {goals.map((g, i) => (
            <button
              key={g.id}
              onClick={() => toggleDone(g)}
              className={`frame-gold animate-fadeUp flex items-start gap-4 p-6 text-left transition-colors ${
                g.is_done ? 'bg-champagne/10' : 'bg-navy-900/60 hover:bg-navy-800/60'
              }`}
              style={{ animationDelay: `${i * 50}ms` }}
              aria-pressed={g.is_done}
            >
              {g.is_done ? (
                <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-champagne-bright" aria-hidden />
              ) : (
                <Circle className="mt-1 h-6 w-6 shrink-0 text-ivory/30" aria-hidden />
              )}
              <span className="flex-1">
                <span className="flex items-start justify-between gap-2">
                  <span className={`font-display text-lg ${g.is_done ? 'text-champagne-bright line-through decoration-champagne/50' : 'text-ivory'}`}>
                    {g.title}
                  </span>
                  {g.is_sample && <SampleTag />}
                </span>
                {g.category && <span className="mt-1 block font-sans text-[11px] uppercase tracking-widest2 text-ivory/40">{g.category}</span>}
                {g.description && <span className="mt-2 block font-serif text-base leading-relaxed text-ivory/60">{g.description}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
      {profile === null && <p className="text-center font-serif italic text-ivory/40">Sign in to mark goals as done.</p>}
    </div>
  );
}
