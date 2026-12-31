import { useState } from 'react';
import { Bot, Send, Sparkles, BookOpen, MapPin, Search, Camera, LoaderCircle, Globe2, ExternalLink } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { SectionHeading } from '@/components/ui';

type Source = { title: string; url: string };
type Message = { role: 'user' | 'assistant'; content: string; sources?: Source[]; webSearchUsed?: boolean };

const suggestions = [
  { icon: MapPin, text: 'What did we do in Cambodia?' },
  { icon: BookOpen, text: 'What is the history of Angkor Wat?' },
  { icon: Search, text: 'Find memories about temples and explain their history.' },
  { icon: Globe2, text: 'Research the best time of year to visit New Zealand.' },
];

export default function ForeverAIPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function sendMessage(value = draft) {
    const message = value.trim();
    if (!message || loading) return;
    setDraft('');
    setError('');
    const next = [...messages, { role: 'user' as const, content: message }];
    setMessages(next);
    setLoading(true);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke('forever-ai', {
        body: { message, history: next.slice(-8) },
      });
      if (invokeError) throw invokeError;
      if (!data?.reply) throw new Error('The Archivist did not return a response.');
      setMessages((current) => [...current, {
        role: 'assistant',
        content: data.reply,
        sources: Array.isArray(data.sources) ? data.sources : [],
        webSearchUsed: Boolean(data.webSearchUsed),
      }]);
    } catch (err) {
      const text = err instanceof Error ? err.message : 'Something went wrong.';
      setError(text.includes('Failed to send a request') || text.includes('404')
        ? 'FOREVER AI is not connected yet. The secure AI service needs to be deployed and configured.'
        : text);
    } finally {
      setLoading(false);
    }
  }

  return <div className="animate-fadeUp">
    <SectionHeading eyebrow="The Family Archivist" title="FOREVER AI" intro="A guide to your family's memories and the wider world, with sources for online research." />
    <div className="mx-auto mt-9 max-w-4xl overflow-hidden border border-champagne/20 bg-navy-900/55 shadow-2xl">
      <div className="flex items-center gap-4 border-b border-champagne/15 bg-navy-950/70 px-5 py-4 sm:px-7">
        <div className="flex h-11 w-11 items-center justify-center border border-champagne/40 bg-champagne/10 text-champagne-bright"><Bot className="h-5 w-5" /></div>
        <div className="min-w-0 flex-1"><p className="font-display text-lg text-ivory">The Archivist</p><p className="font-sans text-[10px] uppercase tracking-widest2 text-ivory/40">Private family archive + public web research</p></div>
        <span className="flex items-center gap-2 font-sans text-[9px] uppercase tracking-widest2 text-champagne/70"><span className="h-1.5 w-1.5 rounded-full bg-champagne" /> Two knowledge sources</span>
      </div>
      <div className="min-h-[360px] space-y-5 px-5 py-6 sm:px-7">
        {messages.length === 0 ? <div className="mx-auto max-w-xl py-7 text-center">
          <Sparkles className="mx-auto h-7 w-7 text-champagne/80" />
          <h2 className="mt-4 font-display text-2xl text-ivory">Every memory has a story.</h2>
          <p className="mt-3 font-serif leading-relaxed text-ivory/55">Ask about your family's trips, explore the history of places you visited, or research something entirely new. FOREVER AI can use approved museum memories and search the wider internet when useful.</p>
          <div className="mt-7 grid gap-2 text-left sm:grid-cols-2">
            {suggestions.map(({ icon: Icon, text }) => <button key={text} onClick={() => void sendMessage(text)} className="flex items-center gap-3 border border-champagne/15 bg-navy-950/50 px-4 py-3 text-left font-serif text-sm text-ivory/75 transition-colors hover:border-champagne/40 hover:text-champagne-bright"><Icon className="h-4 w-4 shrink-0 text-champagne/70" />{text}</button>)}
          </div>
        </div> : messages.map((item, index) => <div key={index} className={item.role === 'user' ? 'ml-auto max-w-[88%]' : 'mr-auto max-w-[92%]'}>
          <p className="mb-1 flex items-center gap-2 font-sans text-[9px] uppercase tracking-widest2 text-champagne/55">{item.role === 'user' ? 'You' : 'The Archivist'}{item.role === 'assistant' && item.webSearchUsed && <span className="inline-flex items-center gap-1 text-ivory/35"><Globe2 className="h-3 w-3" /> Web research</span>}</p>
          <div className={item.role === 'user' ? 'border border-champagne/25 bg-champagne/10 px-4 py-3 text-ivory' : 'border-l-2 border-champagne/50 bg-navy-950/55 px-4 py-3 text-ivory/80'}><p className="whitespace-pre-wrap font-serif leading-relaxed">{item.content}</p>
            {item.sources && item.sources.length > 0 && <div className="mt-4 border-t border-champagne/15 pt-3"><p className="mb-2 flex items-center gap-2 font-sans text-[9px] uppercase tracking-widest2 text-champagne/65"><Globe2 className="h-3 w-3" /> Sources</p><ul className="space-y-2">{item.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-2 font-sans text-xs text-champagne-bright/80 underline decoration-champagne/30 underline-offset-2 hover:text-champagne-bright"><ExternalLink className="mt-0.5 h-3 w-3 shrink-0" /><span className="break-all">{source.title}</span></a></li>)}</ul></div>}
          </div>
        </div>)}
        {loading && <div className="flex items-center gap-3 text-champagne/70"><LoaderCircle className="h-4 w-4 animate-spin" /><span className="font-serif text-sm italic">Checking the family archive and researching…</span></div>}
        {error && <div role="alert" className="border border-amber-300/20 bg-amber-900/10 px-4 py-3 text-sm text-amber-100/80">{error}</div>}
      </div>
      <form onSubmit={(event) => { event.preventDefault(); void sendMessage(); }} className="border-t border-champagne/15 bg-navy-950/70 p-4 sm:p-5">
        <label htmlFor="forever-ai-message" className="sr-only">Ask the family archivist</label>
        <div className="flex items-end gap-3">
          <textarea id="forever-ai-message" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }} rows={2} maxLength={1200} placeholder="Ask about a memory or research anything…" className="min-h-[54px] flex-1 resize-y border border-champagne/20 bg-navy-900 px-4 py-3 font-serif text-sm text-ivory outline-none placeholder:text-ivory/30 focus:border-champagne/55" />
          <button type="submit" disabled={loading || !draft.trim()} aria-label="Send message" className="flex h-[54px] w-[54px] shrink-0 items-center justify-center bg-champagne text-navy-950 transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40"><Send className="h-4 w-4" /></button>
        </div>
        <p className="mt-2 font-sans text-[9px] uppercase tracking-widest text-ivory/30">Private archive · Web research may send your question and relevant archive context to the AI provider. Do not enter passwords or sensitive personal information.</p>
      </form>
    </div>
    <p className="mx-auto mt-5 max-w-3xl text-center font-serif text-xs italic leading-relaxed text-ivory/35">FOREVER AI is an AI assistant, not a literal copy of ChatGPT. It combines the approved family archive with public web research when needed.</p>
  </div>;
}
