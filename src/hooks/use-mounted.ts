'use client';

import { useSyncExternalStore } from 'react';

/**
 * Returns `false` during SSR and the first client render, then `true` after
 * the component mounts (post-hydration). Use this to gate rendering of
 * time-sensitive or client-only content (e.g. `fmtRelative`, `fmtTime`,
 * `Date.now()` calls) so the server-rendered HTML matches the first client
 * render and avoids hydration mismatches.
 *
 * Implemented via `useSyncExternalStore` (React's canonical primitive for
 * external/client-only state) to avoid the `react-hooks/set-state-in-effect`
 * lint rule that flags the older `useState` + `useEffect` pattern.
 *
 * @example
 * const mounted = useMounted();
 * return <span>{mounted ? fmtRelative(ts) : '—'}</span>;
 */
export function useMounted(): boolean {
  return useSyncExternalStore(
    // subscribe — noop. We rely on React's automatic post-hydration transition
    // from getServerSnapshot to getSnapshot to flip the value from false to true.
    () => () => {},
    // getSnapshot — client: always true (called after hydration).
    () => true,
    // getServerSnapshot — SSR + first client render: false (matches server HTML).
    () => false,
  );
}
