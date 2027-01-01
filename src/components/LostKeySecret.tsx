import { useEffect, useState } from 'react';
import type { PointerEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { DoorClosed, KeyRound, Sparkles } from 'lucide-react';
import { useAuth } from '@/lib/auth';

export default function LostKeySecret() {
  const { profile } = useAuth();
  const location = useLocation();
  const familyId = profile?.family_id ?? null;
  const storageKey = familyId ? `project-forever-lost-key-${familyId}` : null;
  const [ready, setReady] = useState(false);
  const [keyFound, setKeyFound] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [roomOpen, setRoomOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [position, setPosition] = useState({ x: 42, y: 0 });
  const [hint, setHint] = useState(false);

  useEffect(() => {
    if (!storageKey) {
      setReady(false);
      setKeyFound(false);
      setUnlocked(false);
      return;
    }
    try {
      const saved = window.localStorage.getItem(storageKey);
      const state = saved ? JSON.parse(saved) as { keyFound?: boolean; unlocked?: boolean } : {};
      setKeyFound(Boolean(state.keyFound));
      setUnlocked(Boolean(state.unlocked));
    } catch {
      setKeyFound(false);
      setUnlocked(false);
    }
    setReady(true);
  }, [storageKey]);

  useEffect(() => {
    if (!storageKey || !ready) return;
    window.localStorage.setItem(storageKey, JSON.stringify({ keyFound, unlocked }));
  }, [keyFound, unlocked, ready, storageKey]);

  function dropKey(event: PointerEvent<HTMLButtonElement>) {
    if (!dragging) return;
    const target = document.elementFromPoint(event.clientX, event.clientY);
    if (target?.closest('[data-lost-key-door]')) {
      setUnlocked(true);
      setRoomOpen(true);
      setHint(false);
    } else {
      setHint(true);
      window.setTimeout(() => setHint(false), 2200);
    }
    setDragging(false);
  }

  if (!familyId || !ready) return null;

  return <>
    {roomOpen && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-navy-950/95 p-5 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="lost-key-title">
      <div className="w-full max-w-lg border border-champagne/40 bg-navy-900 p-8 text-center shadow-2xl sm:p-10">
        <Sparkles className="mx-auto h-7 w-7 text-champagne" aria-hidden />
        <p className="eyebrow mt-5">The hidden room</p>
        <h2 id="lost-key-title" className="mt-2 font-display text-3xl text-ivory sm:text-4xl">The Things We Almost Forgot</h2>
        <p className="mt-5 font-serif text-lg italic leading-relaxed text-ivory/75">Some doors aren't opened by keys. They're opened by remembering.</p>
        <p className="mt-5 font-serif text-base leading-relaxed text-ivory/55">A quiet room for the little moments, funny stories and details that might otherwise slip away. The memories that make our family story ours.</p>
        <button type="button" onClick={() => setRoomOpen(false)} className="btn-gold mt-8">Return to the museum</button>
      </div>
    </div>}
    {location.pathname === '/travels' && !keyFound && <button type="button" onClick={() => setKeyFound(true)} aria-label="Pick up a tiny hidden golden key" title="A tiny glint catches your eye" className="fixed left-[13%] top-[58%] z-30 rounded-full p-2 text-champagne/25 transition hover:scale-125 hover:text-champagne/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-champagne"><KeyRound className="h-3.5 w-3.5" aria-hidden /></button>}
    {location.pathname === '/museum' && <button type="button" data-lost-key-door onClick={() => { if (unlocked) setRoomOpen(true); else setHint(true); }} aria-label={unlocked ? 'Open the unlocked hidden room' : 'A small hidden door'} title={unlocked ? 'The hidden room is unlocked' : 'A small, almost-forgotten door'} className="fixed bottom-24 right-[9%] z-30 rounded-sm border border-champagne/15 bg-navy-900/70 p-2 text-champagne/30 transition hover:border-champagne/50 hover:text-champagne focus-visible:outline focus-visible:outline-2 focus-visible:outline-champagne"><DoorClosed className="h-5 w-5" aria-hidden /></button>}
    {keyFound && !unlocked && <button type="button" aria-label="Drag the golden key to the hidden door" title="Drag this key to the hidden door in the Museum" onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setDragging(true); setPosition({ x: event.clientX, y: event.clientY }); }} onPointerMove={(event) => { if (dragging) setPosition({ x: event.clientX, y: event.clientY }); }} onPointerUp={dropKey} onPointerCancel={() => setDragging(false)} style={dragging ? { position: 'fixed', left: position.x - 22, top: position.y - 22, touchAction: 'none' } : { position: 'fixed', left: 20, bottom: 88, touchAction: 'none' }} className="z-[80] flex h-11 w-11 cursor-grab items-center justify-center rounded-full border border-champagne/70 bg-navy-900 text-champagne shadow-[0_0_22px_rgba(201,169,97,0.25)] active:cursor-grabbing"><KeyRound className="h-5 w-5" aria-hidden /></button>}
    {hint && <div role="status" className="fixed bottom-24 left-1/2 z-[85] -translate-x-1/2 border border-champagne/30 bg-navy-900 px-4 py-3 text-center font-serif text-sm italic text-ivory/80 shadow-xl">{keyFound ? 'Drag the key into the keyhole.' : 'Something is missing...'}</div>}
  </>;

  return <>
    {location.pathname === '/travels' && !keyFound && <button type="button" onClick={() => setKeyFound(true)} aria-label="Pick up a tiny hidden golden key" title="A tiny glint catches your eye" className="fixed left-[13%] top-[58%] z-30 rounded-full p-2 text-champagne/25 transition hover:scale-125 hover:text-champagne/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-champagne"><KeyRound className="h-3.5 w-3.5" aria-hidden /></button>}
    {location.pathname === '/museum' && !unlocked && <button type="button" data-lost-key-door onClick={() => { if (!keyFound) setHint(true); }} aria-label="A small hidden door" title="A small, almost-forgotten door" className="fixed bottom-24 right-[9%] z-30 rounded-sm border border-champagne/15 bg-navy-900/70 p-2 text-champagne/30 transition hover:border-champagne/50 hover:text-champagne focus-visible:outline focus-visible:outline-2 focus-visible:outline-champagne"><DoorClosed className="h-5 w-5" aria-hidden /></button>}
    {keyFound && !unlocked && <button type="button" aria-label="Drag the golden key to the hidden door" title="Drag this key to the hidden door in the Museum" onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setDragging(true); setPosition({ x: event.clientX, y: event.clientY }); }} onPointerMove={(event) => { if (dragging) setPosition({ x: event.clientX, y: event.clientY }); }} onPointerUp={dropKey} onPointerCancel={() => setDragging(false)} style={dragging ? { position: 'fixed', left: position.x - 22, top: position.y - 22, touchAction: 'none' } : { position: 'fixed', left: 20, bottom: 88, touchAction: 'none' }} className="z-[80] flex h-11 w-11 cursor-grab items-center justify-center rounded-full border border-champagne/70 bg-navy-900 text-champagne shadow-[0_0_22px_rgba(201,169,97,0.25)] active:cursor-grabbing"><KeyRound className="h-5 w-5" aria-hidden /></button>}
    {hint && <div role="status" className="fixed bottom-24 left-1/2 z-[85] -translate-x-1/2 border border-champagne/30 bg-navy-900 px-4 py-3 text-center font-serif text-sm italic text-ivory/80 shadow-xl">{keyFound ? 'Drag the key into the keyhole.' : 'Something is missing...'}</div>}
  </>;
}
