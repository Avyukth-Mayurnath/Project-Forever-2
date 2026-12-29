import { useCallback, useEffect, useRef, useState } from 'react';

interface AsyncState<T> {
  loading: boolean;
  data: T | null;
  error: string | null;
}

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<AsyncState<T>>({ loading: true, data: null, error: null });
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const run = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await fnRef.current();
      setState({ loading: false, data, error: null });
    } catch (err) {
      setState({ loading: false, data: null, error: toErrorMessage(err) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    void run();
  }, [run]);

  return { ...state, reload: run };
}

export function toErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  if (err && typeof err === 'object') {
    const value = err as Record<string, unknown>;
    const message = [value.message, value.details, value.hint]
      .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
      .join(' ');
    if (message) return message;
    if (typeof value.error_description === 'string') return value.error_description;
    if (typeof value.msg === 'string') return value.msg;
  }
  return 'Something went wrong. Please try again.';
}
