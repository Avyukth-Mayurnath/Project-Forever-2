import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useAuth } from '@/lib/auth';

export default function Doors({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<'closed' | 'open' | 'gone'>('closed');
  const navigate = useNavigate();
  const { loading, userId } = useAuth();

  useEffect(() => {
    if (phase !== 'open') return;
    const t = setTimeout(() => setPhase('gone'), 1900);
    return () => clearTimeout(t);
  }, [phase]);

  function enter() {
    if (phase !== 'closed' || loading) return;
    setPhase('open');
    setTimeout(() => navigate(userId ? '/museum' : '/auth'), 1200);
  }

  if (phase === 'gone') return <>{children}</>;

  return (
    <>
      <div className="fixed inset-0 z-[60] overflow-hidden" aria-hidden={phase === 'open'}>
        {/* left door */}
        <div
          className={`door-panel absolute inset-y-0 left-0 w-1/2 border-r border-champagne/25 ${
            phase === 'open' ? 'animate-doorLeft' : ''
          }`}
          style={{ transformOrigin: 'left center', boxShadow: 'inset -30px 0 60px rgba(0,0,0,0.6)' }}
        >
          <div className="absolute right-6 top-1/2 h-16 w-[3px] -translate-y-1/2 rounded bg-gradient-to-b from-champagne/70 via-champagne-bright to-champagne/70" />
        </div>
        {/* right door */}
        <div
          className={`door-panel absolute inset-y-0 right-0 w-1/2 border-l border-champagne/25 ${
            phase === 'open' ? 'animate-doorRight' : ''
          }`}
          style={{ transformOrigin: 'right center', boxShadow: 'inset 30px 0 60px rgba(0,0,0,0.6)' }}
        >
          <div className="absolute left-6 top-1/2 h-16 w-[3px] -translate-y-1/2 rounded bg-gradient-to-b from-champagne/70 via-champagne-bright to-champagne/70" />
        </div>

        {/* title overlay */}
        <div
          className={`absolute inset-0 flex flex-col items-center justify-center gap-8 bg-navy-950/60 px-6 text-center transition-opacity duration-700 ${
            phase === 'open' ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <p className="eyebrow animate-fadeIn">The Family Museum of</p>
          <h1 className="gold-text gold-shimmer font-display text-[13vw] font-bold leading-none tracking-wide sm:text-7xl lg:text-8xl">
            PROJECT FOREVER
          </h1>
          <p className="max-w-md font-serif text-xl italic text-ivory/70 sm:text-2xl">
            A collection of moments. A lifetime of love.
          </p>
          <button
            onClick={enter}
            disabled={phase !== 'closed'}
            className="btn-gold mt-2"
          >
            {phase === 'closed' ? 'Enter' : 'Opening…'} <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
      {children}
    </>
  );
}
