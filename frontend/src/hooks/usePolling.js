import { useEffect, useRef } from 'react';

/** Calls `callback` every `ms` milliseconds while the tab is visible. */
export default function usePolling(callback, ms) {
  const saved = useRef(callback);
  saved.current = callback;

  useEffect(() => {
    const id = setInterval(() => {
      if (!document.hidden) saved.current();
    }, ms);
    return () => clearInterval(id);
  }, [ms]);
}
