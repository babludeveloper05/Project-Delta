'use client';

import { Clock, Radio } from 'lucide-react';
import { useDelta } from '@/lib/store/delta';
import { LIVE_SESSIONS, fmtTime } from '@/lib/data/seed';
import { cn } from '@/lib/delta-utils';
import { Time } from '@/components/Time';

export function LiveTicker() {
  const { setTab } = useDelta();

  // Show live + upcoming sessions
  const items = LIVE_SESSIONS.filter((s) => s.status === 'live' || s.status === 'upcoming');
  if (items.length === 0) return null;

  // Duplicate for seamless loop
  const tickerItems = [...items, ...items];

  return (
    <div className="fixed top-16 inset-x-0 z-40 h-8 overflow-hidden bg-background/60 border-b border-white/[0.04]">
      {/* Gradient fades on both edges */}
      <div className="absolute inset-y-0 left-0 w-12 z-10 bg-gradient-to-r from-background/80 to-transparent pointer-events-none" />
      <div className="absolute inset-y-0 right-0 w-12 z-10 bg-gradient-to-l from-background/80 to-transparent pointer-events-none" />

      <button
        onClick={() => setTab('live')}
        className="flex items-center h-full w-full cursor-pointer hover:bg-white/[0.02] transition-colors"
        aria-label="View live sessions"
      >
        <div className="delta-marquee flex items-center gap-6 whitespace-nowrap pl-6">
          {tickerItems.map((session, i) => (
            <span
              key={`${session.id}-${i}`}
              className="inline-flex items-center gap-2 text-xs"
            >
              {session.status === 'live' ? (
                <>
                  <span className="delta-live-dot inline-block size-1.5 rounded-full bg-destructive" />
                  <span className="text-destructive font-semibold text-[0.65rem] uppercase tracking-wider">
                    LIVE NOW
                  </span>
                  <span className="text-foreground/80 font-medium">
                    {session.title}
                  </span>
                  {session.viewers != null && (
                    <span className="text-muted-foreground">
                      {session.viewers.toLocaleString()} watching
                    </span>
                  )}
                </>
              ) : (
                <>
                  <Clock className="size-3 text-muted-foreground" />
                  {/* Render a stable placeholder until mounted to avoid hydration mismatch. */}
                  <Time ts={session.startsAt} format={fmtTime} placeholder="--:--" className="text-muted-foreground tabular-nums" />
                  <span className="text-foreground/70 font-medium">
                    {session.title}
                  </span>
                </>
              )}

              {/* Separator dot */}
              {i < tickerItems.length - 1 && (
                <span className="text-muted-foreground/30 mx-1">&middot;</span>
              )}
            </span>
          ))}
        </div>
      </button>
    </div>
  );
}
