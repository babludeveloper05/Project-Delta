'use client';

import { useEffect, useRef, useState } from 'react';

/* ------------------------------------------------------------------ */
/*  easeOutCubic — standard ease-out curve for count-up animations.    */
/* ------------------------------------------------------------------ */

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/* ------------------------------------------------------------------ */
/*  useAnimatedNumber                                                  */
/* ------------------------------------------------------------------ */

/**
 * Animates a number from its previous value to `target` using
 * `requestAnimationFrame` and an easeOutCubic easing curve.
 *
 * - SSR-safe: returns `0` on the server and the first client render
 *   (matching SSR), then animates to `target` after mount. `useEffect`
 *   does not run on the server, so no rAF access occurs during SSR.
 * - On `target` changes, animates from the current animated value
 *   (captured in a ref) to the new target — smooth transitions.
 * - All `setState` calls happen inside the rAF tick callback (never
 *   synchronously in the effect body), satisfying the
 *   `react-hooks/set-state-in-effect` rule.
 *
 * @param target     The number to animate towards.
 * @param durationMs Animation duration in milliseconds (default 800).
 * @returns The current animated (float) value — round/format at the
 *          call site as needed.
 *
 * @example
 * const animatedXp = useAnimatedNumber(xp, 1000);
 * return <span>{Math.round(animatedXp).toLocaleString()} XP</span>;
 */
export function useAnimatedNumber(target: number, durationMs = 800): number {
  const [value, setValue] = useState(0);
  // Tracks the live animated value across target changes so the next
  // animation starts from where the last one left off (no jump to 0).
  const currentRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const from = currentRef.current;
    const delta = target - from;

    // No-op when target hasn't meaningfully changed.
    if (delta === 0) return;

    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, durationMs > 0 ? elapsed / durationMs : 1);
      const eased = easeOutCubic(t);
      const next = from + delta * eased;
      currentRef.current = next;
      setValue(next);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        // Snap to exact target on completion (avoids float drift).
        currentRef.current = target;
        setValue(target);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [target, durationMs]);

  return value;
}
