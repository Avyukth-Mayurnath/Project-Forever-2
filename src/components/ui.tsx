import { Loader2 } from 'lucide-react';

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-champagne/80">
      <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
      {label && <p className="font-sans text-xs uppercase tracking-widest2">{label}</p>}
    </div>
  );
}

export function ErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="border border-red-400/30 bg-red-950/30 px-6 py-5 text-center" role="alert">
      <p className="font-serif text-lg text-red-200">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-3 font-sans text-xs uppercase tracking-widest2 text-champagne-bright underline underline-offset-4 hover:text-champagne"
        >
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="border border-champagne/15 bg-navy-900/50 px-6 py-14 text-center">
      <p className="font-display text-xl text-ivory/80">{title}</p>
      {hint && <p className="mx-auto mt-2 max-w-md font-serif text-base text-ivory/50">{hint}</p>}
    </div>
  );
}

export function SampleTag({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-block border border-champagne/40 bg-navy-950/70 px-2 py-0.5 font-sans text-[10px] uppercase tracking-widest2 text-champagne ${className}`}
    >
      Sample
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  intro,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
}) {
  return (
    <header className="mx-auto max-w-2xl text-center">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-3 font-display text-3xl text-ivory sm:text-4xl lg:text-5xl">{title}</h2>
      {intro && <p className="mt-4 font-serif text-lg leading-relaxed text-ivory/60">{intro}</p>}
      <div className="mx-auto mt-6 h-px w-16 bg-champagne/50" aria-hidden />
    </header>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`glass-panel max-h-[88vh] w-full overflow-y-auto border border-champagne/25 p-6 sm:p-8 ${
          wide ? 'max-w-3xl' : 'max-w-lg'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between">
          <h3 className="font-display text-2xl text-ivory">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1 font-sans text-xs uppercase tracking-widest2 text-ivory/50 transition-colors hover:text-champagne-bright"
          >
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
