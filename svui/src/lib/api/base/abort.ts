export interface CombinedAbortSignal {
  signal: AbortSignal;
  dispose(): void;
}

export function combineAbortSignals(
  first: AbortSignal | undefined,
  second: AbortSignal
): CombinedAbortSignal {
  if (!first) return { signal: second, dispose: () => {} };
  if (first.aborted) return { signal: first, dispose: () => {} };
  if (second.aborted) return { signal: second, dispose: () => {} };

  const controller = new AbortController();
  const abortFromFirst = () => controller.abort(first.reason);
  const abortFromSecond = () => controller.abort(second.reason);
  first.addEventListener('abort', abortFromFirst, { once: true });
  second.addEventListener('abort', abortFromSecond, { once: true });

  return {
    signal: controller.signal,
    dispose: () => {
      first.removeEventListener('abort', abortFromFirst);
      second.removeEventListener('abort', abortFromSecond);
    },
  };
}
