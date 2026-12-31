import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, Compass, Heart, MapPin, Sparkles, Star } from 'lucide-react';
import { useAsync } from '@/lib/useAsync';
import { supabase } from '@/lib/supabase';
import type { Memory } from '@/lib/types';
import { Spinner } from '@/components/ui';

const STAR_POSITIONS = [
  'left-[8%] top-[12%]', 'left-[25%] top-[4%]', 'left-[48%] top-[15%]',
  'right-[25%] top-[6%]', 'right-[8%] top-[20%]', 'left-[20%] bottom-[12%]',
  'right-[18%] bottom-[8%]',
];

export default function HomePage() {
  const [foundStars, setFoundStars] = useState<number[]>([]);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [emblemTaps, setEmblemTaps] = useState(0);
  const [secretDoorOpen, setSecretDoorOpen] = useState(false);
  const [hiddenNoteOpen, setHiddenNoteOpen] = useState(false);

  const { loading, data } = useAsync(async () => {
    const { data, error } = await supabase
      .from('memories')
      .select('id,title,description,location,memory_date,photo_url,is_sample')
      .eq('status', 'approved')
      .eq('is_sample', false)
      .order('memory_date', { ascending: false, nullsFirst: false })
      .limit(3);
    if (error) throw error;
    return data as Memory[];
  }, []);

  useEffect(() => {
    if (foundStars.length === 7) setVaultOpen(true);
  }, [foundStars]);

  function findStar(index: number) {
    setFoundStars((current) => current.includes(index) ? current : [...current, index]);
  }

  function tapEmblem() {
    setEmblemTaps((current) => {
      const next = current + 1;
      if (next >= 5) {
        setSecretDoorOpen(true);
        return 0;
      }
      return next;
    });
  }

  return (
    <div className="animate-fadeUp space-y-20 sm:space-y-28">
      <section className="relative flex min-h-[68vh] flex-col items-center justify-center overflow-hidden border-y border-champagne/15 px-5 py-20 text-center">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-champagne/[0.07]" />
          <div className="absolute left-1/2 top-1/2 h-[25rem] w-[25rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-champagne/[0.09]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(201,169,97,0.10),transparent_65%)]" />
        </div>
        <button onClick={tapEmblem} aria-label="Project Forever family emblem" className="relative mb-8 flex h-16 w-16 items-center justify-center rounded-full border border-champagne/45 font-display text-2xl text-champagne transition-colors hover:bg-champagne/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-champagne">PF</button>
        <p className="eyebrow relative">A little world made of our moments</p>
        <h1 className="gold-text gold-shimmer relative mt-5 font-display text-5xl font-semibold leading-tight sm:text-7xl">PROJECT<br className="sm:hidden" /> FOREVER</h1>
        <p className="relative mt-7 font-display text-2xl text-ivory sm:text-3xl">Welcome, Amma and Appa.</p>
        <p className="relative mt-4 max-w-2xl font-serif text-lg italic leading-relaxed text-ivory/65 sm:text-xl">Every Moment Becomes a Memory. Every Memory Becomes Forever.</p>
        <p className="eyebrow relative mt-5 text-ivory/45">A place for Amma and Appa</p>
        <a href="#our-story" className="relative mt-12 inline-flex items-center gap-2 font-sans text-[10px] uppercase tracking-widest2 text-champagne/70 transition-colors hover:text-champagne-bright">Explore our story <ArrowDown className="h-4 w-4" aria-hidden /></a>
      </section>

      <section id="our-story" className="mx-auto grid max-w-5xl gap-8 md:grid-cols-[1fr_1.15fr] md:items-center">
        <div>
          <p className="eyebrow">The story so far</p>
          <h2 className="mt-3 font-display text-3xl leading-tight text-ivory sm:text-4xl">Not just where we've been.<br/><span className="italic text-champagne">Everything that made it ours.</span></h2>
        </div>
        <p className="font-serif text-lg leading-relaxed text-ivory/65">A growing collection of family journeys, familiar traditions, little adventures and moments worth keeping. Some chapters are already here. Others are waiting for their photographs, stories and the details only our family knows.</p>
      </section>

      <section className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="eyebrow">The journey continues</p><h2 className="mt-2 font-display text-3xl text-ivory sm:text-4xl">Our travels</h2></div>
          <Link to="/travels" className="inline-flex items-center gap-2 font-sans text-[10px] uppercase tracking-widest2 text-champagne hover:text-champagne-bright">Explore destinations <ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[{name:'New Zealand',detail:'Mountains, lakes and unforgettable journeys'},{name:'India',detail:'Temples, traditions and time together'},{name:'Cambodia',detail:'Ancient places and new discoveries'}].map((place) => (
            <Link key={place.name} to="/travels" className="group border border-champagne/20 bg-navy-900/45 p-6 transition-colors hover:border-champagne/50">
              <MapPin className="h-5 w-5 text-champagne/70" aria-hidden />
              <h3 className="mt-5 font-display text-2xl text-ivory group-hover:text-champagne-bright">{place.name}</h3>
              <p className="mt-2 font-serif text-sm italic text-ivory/50">{place.detail}</p>
              <span className="mt-5 inline-flex items-center gap-2 font-sans text-[10px] uppercase tracking-widest2 text-champagne/75">Open travel journal <ArrowRight className="h-3 w-3" aria-hidden /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="eyebrow">Little pieces of forever</p><h2 className="mt-2 font-display text-3xl text-ivory sm:text-4xl">Recent memories</h2></div>
          <Link to="/museum" className="inline-flex items-center gap-2 font-sans text-[10px] uppercase tracking-widest2 text-champagne hover:text-champagne-bright">Visit the museum <ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </div>
        {loading ? <div className="mt-8"><Spinner label="Gathering family memories" /></div> : data?.length ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {data.map((memory) => <Link key={memory.id} to="/museum" className="border border-champagne/15 bg-navy-900/45 p-5 transition-colors hover:border-champagne/45">
              <p className="eyebrow">{memory.location || 'A family moment'}</p><h3 className="mt-3 font-display text-xl text-ivory">{memory.title}</h3>{memory.description && <p className="mt-2 line-clamp-3 font-serif text-sm text-ivory/55">{memory.description}</p>}
            </Link>)}
          </div>
        ) : <div className="mt-6 border border-champagne/15 bg-navy-900/35 p-8 text-center"><Heart className="mx-auto h-5 w-5 text-champagne/70" aria-hidden /><p className="mt-3 font-display text-xl text-ivory">The next memory is waiting to be added.</p><p className="mt-2 font-serif text-sm italic text-ivory/50">Start with a trip, a celebration or an ordinary day worth remembering.</p><Link to="/museum" className="btn-ghost mt-5">Add a memory</Link></div>}
      </section>

      <section className="relative mx-auto max-w-5xl overflow-hidden border border-champagne/20 bg-navy-900/45 px-6 py-12 text-center sm:px-12">
        <p className="eyebrow">A small secret for the curious</p>
        <h2 className="mt-3 font-display text-3xl text-ivory">Seven stars. One hidden surprise.</h2>
        <p className="mx-auto mt-3 max-w-xl font-serif text-base italic text-ivory/55">Somewhere in this little constellation are seven stars waiting to be found. Every one brings you closer to a secret.</p>
        <div className="relative mx-auto mt-8 h-44 max-w-2xl" aria-label="Find all seven hidden stars">
          {STAR_POSITIONS.map((position, index) => <button key={index} onClick={() => findStar(index)} aria-label={foundStars.includes(index) ? `Star ${index + 1} found` : `Find star ${index + 1}`} className={`absolute ${position} rounded-full p-3 transition-all hover:scale-125 focus-visible:outline focus-visible:outline-2 focus-visible:outline-champagne ${foundStars.includes(index) ? 'text-champagne-bright drop-shadow-[0_0_12px_rgba(227,200,127,0.8)]' : 'text-champagne/35 hover:text-champagne'}`}><Star className={`h-5 w-5 ${foundStars.includes(index) ? 'fill-current' : ''}`} aria-hidden /></button>)}
        </div>
        <p className="font-sans text-[10px] uppercase tracking-widest2 text-champagne/65">{foundStars.length} of 7 stars discovered</p>
        <div className="mx-auto mt-4 h-1 max-w-xs overflow-hidden bg-ivory/10"><div className="h-full bg-champagne transition-all" style={{width:`${foundStars.length / 7 * 100}%`}} /></div>
      </section>

      <section className="mx-auto max-w-4xl border-t border-champagne/15 pt-12 text-center">
        <Compass className="mx-auto h-6 w-6 text-champagne/65" aria-hidden />
        <p className="mt-4 font-display text-2xl text-ivory">There are always more stories to discover.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3"><Link to="/memory-of-the-day" className="btn-ghost">Memory of the Day</Link><Link to="/forever" className="btn-ghost">Forever Room</Link><Link to="/museum" className="btn-gold">Explore the museum</Link></div>
      </section>

      {vaultOpen && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/90 p-5 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="vault-title"><div className="relative w-full max-w-lg border border-champagne/40 bg-navy-900 p-8 text-center shadow-2xl"><button onClick={() => setVaultOpen(false)} className="absolute right-4 top-3 px-2 py-1 text-ivory/50 hover:text-ivory" aria-label="Close vault">×</button><Sparkles className="mx-auto h-7 w-7 text-champagne" aria-hidden /><p className="eyebrow mt-4">Secret unlocked</p><h2 id="vault-title" className="mt-2 font-display text-3xl text-ivory">The Forever Vault</h2><p className="mt-4 font-serif text-lg italic leading-relaxed text-ivory/70">The best parts of our story aren't kept in a place. They're carried in the moments we share, the places we return to, and the memories we keep choosing to remember.</p><p className="mt-5 font-sans text-[10px] uppercase tracking-widest2 text-champagne">Every moment. Always.</p><button onClick={() => setVaultOpen(false)} className="btn-gold mt-7">Keep exploring</button></div></div>}

      {secretDoorOpen && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/90 p-5 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="secret-door-title"><div className="relative w-full max-w-md border border-champagne/40 bg-navy-900 p-8 text-center"><button onClick={() => setSecretDoorOpen(false)} className="absolute right-4 top-3 px-2 py-1 text-ivory/50 hover:text-ivory" aria-label="Close secret message">×</button><p className="eyebrow">You found the secret door</p><h2 id="secret-door-title" className="mt-3 font-display text-3xl text-ivory">A note just for you</h2><p className="mt-4 font-serif text-lg italic text-ivory/70">Amma and Appa, this little corner of the internet is a reminder that every chapter of our family story matters.</p><button onClick={() => setSecretDoorOpen(false)} className="btn-ghost mt-6">Back to the story</button></div></div>}
      {hiddenNoteOpen && <div role="dialog" aria-modal="true" className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/90 p-5"><div className="border border-champagne/40 bg-navy-900 p-8 text-center"><p className="eyebrow">A hidden note</p><p className="mt-3 font-serif text-lg italic text-ivory/70">The smallest moments often become the stories we tell for years.</p><button onClick={() => setHiddenNoteOpen(false)} className="btn-ghost mt-5">Close</button></div></div>}
    </div>
  );
}
