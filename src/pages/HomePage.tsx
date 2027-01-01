import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, Compass, MapPin, Sparkles, Star } from 'lucide-react';

export default function HomePage() {
  const [foundStars, setFoundStars] = useState<number[]>([]);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [, setEmblemTaps] = useState(0);
  const [secretDoorOpen, setSecretDoorOpen] = useState(false);
  const [titleTaps, setTitleTaps] = useState(0);
  const [taglineTaps, setTaglineTaps] = useState(0);
  const [compassTaps, setCompassTaps] = useState(0);
  const [extraEgg, setExtraEgg] = useState<number | null>(null);

  useEffect(() => {
    if (foundStars.length === 7) setVaultOpen(true);
  }, [foundStars]);

  function findStar(index: number) {
    setFoundStars((current) => current.includes(index) ? current : [...current, index]);
  }

  function tapTitle() {
    setTitleTaps((current) => {
      const next = current + 1;
      if (next >= 3) { setExtraEgg(1); return 0; }
      return next;
    });
  }

  function tapTagline() {
    setTaglineTaps((current) => {
      const next = current + 1;
      if (next >= 5) { setExtraEgg(2); return 0; }
      return next;
    });
  }

  function tapCompass() {
    setCompassTaps((current) => {
      const next = current + 1;
      if (next >= 4) { setExtraEgg(3); return 0; }
      return next;
    });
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
    <div className="relative animate-fadeUp space-y-20 sm:space-y-28">
      <div className="pointer-events-none absolute inset-0 z-10">
        {[
          'left-[7%] top-[9rem]', 'right-[11%] top-[25rem]',
          'left-[18%] top-[48rem]', 'right-[6%] top-[70rem]',
          'left-[9%] top-[94rem]', 'right-[20%] top-[117rem]',
          'left-[48%] top-[139rem]',
        ].map((position, index) => (
          <button key={index} type="button" aria-label={`Find hidden star ${index + 1}`} onClick={() => findStar(index)}
            className={`pointer-events-auto absolute ${position} h-4 w-4 rounded-full text-champagne/0 hover:text-champagne/20 focus-visible:text-champagne/70 focus-visible:outline focus-visible:outline-1 focus-visible:outline-champagne`}>
            <Star className="h-2 w-2" fill="currentColor" />
          </button>
        ))}
      </div>
      <section className="relative flex min-h-[68vh] flex-col items-center justify-center overflow-hidden border-y border-champagne/15 px-5 py-20 text-center">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-champagne/[0.07]" />
          <div className="absolute left-1/2 top-1/2 h-[25rem] w-[25rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-champagne/[0.09]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(201,169,97,0.10),transparent_65%)]" />
        </div>
        <div onClick={tapEmblem} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); tapEmblem(); } }} role="button" tabIndex={0} aria-label="Project Forever" className="relative mb-8 flex h-16 w-16 cursor-default items-center justify-center rounded-full border border-champagne/45 font-display text-2xl text-champagne">PF</div>
        <p className="eyebrow relative">A little world made of our moments</p>
        <h1 onClick={tapTitle} className="gold-text gold-shimmer relative mt-5 cursor-default font-display text-5xl font-semibold leading-tight sm:text-7xl">PROJECT<br className="sm:hidden" /> FOREVER</h1>
        <p className="relative mt-7 font-display text-2xl text-ivory sm:text-3xl">Welcome, Amma and Appa.</p>
        <p onClick={tapTagline} className="relative mt-4 max-w-2xl cursor-default font-serif text-lg italic leading-relaxed text-ivory/65 sm:text-xl">Every Moment Becomes a Memory. Every Memory Becomes Forever.</p>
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
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            { name: 'New Zealand', date: 'Late March 2026', detail: 'A South Island journey through mountains, lakes, wildlife and unforgettable landscapes.' },
            { name: 'India', date: 'June 18 – July 20, 2026 (approx.)', detail: 'Time together across Kerala, Shirdi and Vijayawada, with temple visits and family moments.' },
            { name: 'Cambodia', date: 'Late November 2026', detail: 'Ancient temples, floating villages, local crafts and discoveries across Cambodia.' },
          ].map((trip) => (
            <Link key={trip.name} to="/travels" className="group border border-champagne/15 bg-navy-900/45 p-5 transition-colors hover:border-champagne/45">
              <p className="eyebrow">{trip.date}</p>
              <h3 className="mt-3 font-display text-xl text-ivory group-hover:text-champagne-bright">{trip.name}</h3>
              <p className="mt-2 font-serif text-sm leading-relaxed text-ivory/55">{trip.detail}</p>
              <span className="mt-5 inline-flex items-center gap-2 font-sans text-[10px] uppercase tracking-widest2 text-champagne/75">Explore this journey <ArrowRight className="h-3 w-3" aria-hidden /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl border-t border-champagne/15 pt-12 text-center">
        <button type="button" onClick={tapCompass} aria-label="A quiet compass" className="rounded-full p-2 text-champagne/65 transition-colors hover:text-champagne focus-visible:outline focus-visible:outline-1 focus-visible:outline-champagne"><Compass className="h-6 w-6" aria-hidden /></button>
        <p className="mt-4 font-display text-2xl text-ivory">There are always more stories to discover.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3"><Link to="/memory-of-the-day" className="btn-ghost">Memory of the Day</Link><Link to="/forever" className="btn-ghost">Forever Room</Link><Link to="/museum" className="btn-gold">Explore the museum</Link></div>
      </section>

      {vaultOpen && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/90 p-5 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="vault-title"><div className="relative w-full max-w-lg border border-champagne/40 bg-navy-900 p-8 text-center shadow-2xl"><button onClick={() => setVaultOpen(false)} className="absolute right-4 top-3 px-2 py-1 text-ivory/50 hover:text-ivory" aria-label="Close vault">×</button><Sparkles className="mx-auto h-7 w-7 text-champagne" aria-hidden /><p className="eyebrow mt-4">Secret unlocked</p><h2 id="vault-title" className="mt-2 font-display text-3xl text-ivory">The Forever Vault</h2><p className="mt-4 font-serif text-lg italic leading-relaxed text-ivory/70">The best parts of our story aren't kept in a place. They're carried in the moments we share, the places we return to, and the memories we keep choosing to remember.</p><p className="mt-5 font-sans text-[10px] uppercase tracking-widest2 text-champagne">Every moment. Always.</p><button onClick={() => setVaultOpen(false)} className="btn-gold mt-7">Keep exploring</button></div></div>}

      {secretDoorOpen && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/90 p-5 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="secret-door-title"><div className="relative w-full max-w-md border border-champagne/40 bg-navy-900 p-8 text-center"><button onClick={() => setSecretDoorOpen(false)} className="absolute right-4 top-3 px-2 py-1 text-ivory/50 hover:text-ivory" aria-label="Close secret message">×</button><p className="eyebrow">You found the secret door</p><h2 id="secret-door-title" className="mt-3 font-display text-3xl text-ivory">A note just for you</h2><p className="mt-4 font-serif text-lg italic text-ivory/70">Amma and Appa, this little corner of the internet is a reminder that every chapter of our family story matters.</p><button onClick={() => setSecretDoorOpen(false)} className="btn-ghost mt-6">Back to the story</button></div></div>}

      {extraEgg !== null && <div className="fixed inset-0 z-[75] flex items-center justify-center bg-navy-950/90 p-5 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="extra-egg-title"><div className="relative w-full max-w-md border border-champagne/40 bg-navy-900 p-8 text-center"><button onClick={() => setExtraEgg(null)} className="absolute right-4 top-3 px-2 py-1 text-ivory/50 hover:text-ivory" aria-label="Close secret message">×</button><Sparkles className="mx-auto h-6 w-6 text-champagne" aria-hidden /><p className="eyebrow mt-4">A little secret</p><h2 id="extra-egg-title" className="mt-3 font-display text-3xl text-ivory">{extraEgg === 1 ? 'The Name We Made' : extraEgg === 2 ? 'The Words That Stay' : 'Our True North'}</h2><p className="mt-4 font-serif text-lg italic leading-relaxed text-ivory/70">{extraEgg === 1 ? 'PROJECT FOREVER is more than a name. It is a promise to keep the little moments close, long after the day has passed.' : extraEgg === 2 ? 'The words on this page are the heart of this place: moments become memories, and memories become part of our forever.' : 'Wherever our journeys take us, home is the people we share them with. They are our true north.'}</p><button onClick={() => setExtraEgg(null)} className="btn-gold mt-7">Keep exploring</button></div></div>}

    </div>
  );
}
