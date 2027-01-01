import { Component, type ReactNode } from 'react';

function ConfigProblem({ title, detail }: { title: string; detail: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center texture-vignette px-4">
      <div className="max-w-lg border border-champagne/25 bg-navy-900/70 p-8 text-center">
        <p className="eyebrow">Project Forever</p>
        <h1 className="mt-3 font-display text-3xl text-ivory">{title}</h1>
        <div className="mt-4 font-serif text-base leading-relaxed text-ivory/70">{detail}</div>
      </div>
    </div>
  );
}

interface BoundaryState {
  error: Error | null;
}

export class StartupGuard extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <ConfigProblem
          title="The museum hit an unexpected problem"
          detail={`Something failed while starting up: ${this.state.error.message}. Reload the page to try again — your family's data is safe.`}
        />
      );
    }
    return this.props.children;
  }
}

export function ConfigGate({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
