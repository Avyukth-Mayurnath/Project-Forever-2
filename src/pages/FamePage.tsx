import { useAsync } from '@/lib/useAsync';
import { supabase } from '@/lib/supabase';
import type { Award, AwardKind } from '@/lib/types';
import { SectionHeading, Spinner, ErrorNotice, EmptyState, SampleTag } from '@/components/ui';
import { Award as AwardIcon, Flame, CalendarHeart, BookOpen } from 'lucide-react';

const GROUPS: { kind: AwardKind; title: string; icon: typeof AwardIcon }[] = [
  { kind: 'award', title: 'Family Awards', icon: AwardIcon },
  { kind: 'legend', title: 'Legendary Moments', icon: Flame },
  { kind: 'tradition', title: 'Traditions', icon: CalendarHeart },
  { kind: 'story', title: 'Family Stories', icon: BookOpen },
];

export default function FamePage() {
  const { loading, error, data, reload } = useAsync(async () => {
    const { data, error } = await supabase.from('awards').select('*').order('created_at');
    if (error) throw error;
    return data as Award[];
  }, []);

  if (loading) return <Spinner label="Polishing the trophies" />;
  if (error) return <ErrorNotice message={error} onRetry={reload} />;
  const awards = data!;

  return (
    <div className="animate-fadeUp space-y-14">
      <SectionHeading
        eyebrow="Family Hall of Fame"
        title="Legends Live Here"
        intro="The inside jokes, the unbeaten records, the traditions nobody dared to question, and the stories told the same way every single time."
      />

      {awards.length === 0 ? (
        <EmptyState title="The hall is quiet for now" hint="Awards and stories will be inducted here by the family." />
      ) : (
        GROUPS.map((group) => {
          const items = awards.filter((a) => a.kind === group.kind);
          if (items.length === 0) return null;
          return (
            <section key={group.kind}>
              <h2 className="flex items-center gap-3 font-display text-2xl text-ivory">
                <group.icon className="h-5 w-5 text-champagne" aria-hidden />
                {group.title}
              </h2>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((a, i) => (
                  <article
                    key={a.id}
                    className="frame-gold animate-fadeUp bg-navy-900/60 p-6"
                    style={{ animationDelay: `${i * 60}ms` }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-lg leading-snug text-champagne-bright">{a.title}</h3>
                      {a.is_sample && <SampleTag />}
                    </div>
                    {(a.recipient || a.year) && (
                      <p className="mt-1 font-sans text-[11px] uppercase tracking-widest2 text-ivory/40">
                        {a.recipient ?? 'The whole family'}
                        {a.year ? ` — ${a.year}` : ''}
                      </p>
                    )}
                    {a.description && (
                      <p className="mt-3 font-serif text-base leading-relaxed text-ivory/70">{a.description}</p>
                    )}
                  </article>
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
