import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Manages a transient accessible status notice that auto-clears after `durationMs`
 * and cancels pending timers cleanly on unmount.
 */
export function useStatusNotice(durationMs = 3000) {
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (timerRef.current !== undefined) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const showNotice = useCallback(
    (message: string) => {
      setStatusNotice(message);
      if (timerRef.current !== undefined) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        timerRef.current = undefined;
        setStatusNotice(null);
      }, durationMs);
    },
    [durationMs]
  );

  return { statusNotice, showNotice };
}
