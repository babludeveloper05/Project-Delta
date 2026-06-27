'use client';

import { Radio } from 'lucide-react';
import { Badge, GhostButton } from '@/lib/delta-ui';
import { fmtTime, fmtDuration } from '@/lib/data/seed';
import { Time } from '@/components/Time';

interface LiveSessionData {
  id: string;
  title: string;
  subject: string;
  instructor: string;
  startsAt: number;
  duration: number;
  status: 'live' | 'upcoming' | 'replay';
  viewers?: number;
  color: string;
}

interface UpcomingData {
  liveNow?: LiveSessionData | null;
  upcomingLive?: LiveSessionData | null;
}

interface UpcomingWidgetProps {
  data: UpcomingData;
  onNavigate: (tab: string) => void;
}

export function UpcomingWidget({ data, onNavigate }: UpcomingWidgetProps) {
  const session = data.liveNow ?? data.upcomingLive;

  return (
    <div className="flex flex-col gap-3 p-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Radio className="size-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Upcoming</span>
        </div>
        {data.liveNow && (
          <Badge variant="danger" size="sm">
            <span className="delta-live-dot inline-block size-1.5 rounded-full bg-current mr-1.5" />
            LIVE
          </Badge>
        )}
      </div>

      {/* Session card */}
      {session ? (
        <div className="flex items-start gap-3 flex-1">
          {/* Color bar */}
          <div
            className="w-1 rounded-full self-stretch shrink-0"
            style={{ backgroundColor: session.color }}
          />

          <div className="flex flex-col gap-1.5 flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground leading-snug line-clamp-2">
              {session.title}
            </p>
            <div className="flex items-center gap-2 text-[0.65rem] text-muted-foreground">
              <span>{session.subject}</span>
              <span className="text-muted-foreground/60">·</span>
              <span>{session.instructor}</span>
              <span className="text-muted-foreground/60">·</span>
              <Time ts={session.startsAt} format={fmtTime} placeholder="--:--" />
              <span className="text-muted-foreground/60">·</span>
              <span>{fmtDuration(session.duration * 60)}</span>
            </div>
            {data.liveNow && session.viewers && (
              <span className="text-[0.65rem] text-primary">
                {session.viewers.toLocaleString()} watching
              </span>
            )}
          </div>

          {/* CTA */}
          <GhostButton
            className="shrink-0"
            onClick={() => onNavigate('live')}
          >
            {data.liveNow ? 'Join' : 'Remind'}
          </GhostButton>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No upcoming sessions</p>
      )}
    </div>
  );
}
