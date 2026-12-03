import { useCallback, useEffect, useRef, useState } from 'react';

const SLOW_REQUEST_THRESHOLD_MS = 7000;

export interface AsyncActionState<TArgs extends unknown[], TResult> {
  loading: boolean;
  slowRequest: boolean;
  error: string | null;
  setError: (message: string | null) => void;
  clearError: () => void;
  run: (
    action: (...args: TArgs) => Promise<TResult>,
    fallbackErrorMessage: string,
    ...args: TArgs
  ) => Promise<TResult | undefined>;
}

/**
 * Standardizes loading, duplicate-submission prevention, slow-request feedback,
 * and user-facing error state for asynchronous UI actions.
 */
export function useAsyncAction<TArgs extends unknown[] = [], TResult = void>(): AsyncActionState<
  TArgs,
  TResult
> {
  const [loading, setLoading] = useState(false);
  const [slowRequest, setSlowRequest] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);
  const slowTimerRef = useRef<number | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (slowTimerRef.current !== null) {
        window.clearTimeout(slowTimerRef.current);
      }
    };
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const run = useCallback(
    async (
      action: (...args: TArgs) => Promise<TResult>,
      fallbackErrorMessage: string,
      ...args: TArgs
    ): Promise<TResult | undefined> => {
      if (inFlightRef.current) {
        return undefined;
      }

      inFlightRef.current = true;
      setLoading(true);
      setSlowRequest(false);
      setError(null);

      if (slowTimerRef.current !== null) {
        window.clearTimeout(slowTimerRef.current);
      }
      slowTimerRef.current = window.setTimeout(() => {
        if (mountedRef.current && inFlightRef.current) {
          setSlowRequest(true);
        }
      }, SLOW_REQUEST_THRESHOLD_MS);

      try {
        return await action(...args);
      } catch (err) {
        if (mountedRef.current) {
          setError(err instanceof Error ? err.message : fallbackErrorMessage);
        }
        return undefined;
      } finally {
        inFlightRef.current = false;
        if (slowTimerRef.current !== null) {
          window.clearTimeout(slowTimerRef.current);
          slowTimerRef.current = null;
        }
        if (mountedRef.current) {
          setLoading(false);
          setSlowRequest(false);
        }
      }
    },
    []
  );

  return { loading, slowRequest, error, setError, clearError, run };
}
