'use client';

import { useMounted } from '@/hooks/use-mounted';

/**
 * Time — renders a formatted timestamp without causing SSR hydration mismatches.
 *
 * During SSR and the first client render, renders a stable placeholder (`—` or
 * the `placeholder` prop). After mount, renders `format(ts)`.
 *
 * @example
 * <Time ts={note.updatedAt} format={fmtRelative} />
 * <Time ts={session.startsAt} format={fmtTime} placeholder="--:--" />
 */
interface TimeProps {
  /** Epoch milliseconds. */
  ts: number;
  /** Format function. Defaults to `String(ts)`. */
  format?: (ts: number) => string;
  /** Placeholder shown until mounted. Defaults to `—`. */
  placeholder?: string;
  /** Optional className for the wrapping span. */
  className?: string;
}

export function Time({ ts, format, placeholder = '—', className }: TimeProps) {
  const mounted = useMounted();
  return (
    <span className={className} suppressHydrationWarning>
      {mounted ? (format ? format(ts) : String(ts)) : placeholder}
    </span>
  );
}
