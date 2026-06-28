'use client';

import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { cn } from '@/lib/delta-utils';

interface DayDatum {
  /** 3-letter day label, e.g. "Mon" */
  day: string;
  /** Minutes studied that day */
  minutes: number;
  /** XP earned that day */
  xp: number;
  /** True if this is the current day */
  isToday: boolean;
}

interface WeeklyScheduleData {
  days: DayDatum[];
  /** Weekly minutes goal — used to scale bars and compute percentage */
  goalMinutes: number;
}

interface WeeklyScheduleWidgetProps {
  data: WeeklyScheduleData;
  onNavigate: (tab: string) => void;
}

/**
 * WeeklySchedule — a compact 7-column bar chart showing minutes studied per
 * day for the current week. Interactive: hovering a column highlights it and
 * shows a tooltip with the day, minutes, and XP. The current day is marked
 * with a primary-tinted pill behind the bar and a dot indicator.
 *
 * Architecture: uses only the `renderer` behavior (no navigation). The
 * underlying value is a derived view of WEEKLY_ACTIVITY seed data; the widget
 * itself is pure (state is local hover only).
 */
export function WeeklyScheduleWidget({ data }: WeeklyScheduleWidgetProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const days = data?.days ?? [];
  const goal = data?.goalMinutes ?? 240;

  if (days.length === 0) {
    return (
      <div className="flex flex-col gap-3 p-4 h-full">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">This Week</span>
        </div>
        <div className="flex-1 grid place-items-center">
          <p className="text-xs text-muted-foreground">No data yet</p>
        </div>
      </div>
    );
  }

  const maxMin = Math.max(goal, ...days.map((d) => d.minutes));
  const totalMin = days.reduce((s, d) => s + d.minutes, 0);
  const totalHours = (totalMin / 60).toFixed(1);
  const goalPct = Math.min(100, Math.round((totalMin / (goal * 7)) * 100));

  return (
    <div className="flex flex-col gap-3 p-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">This Week</span>
        </div>
        <div className="text-right">
          <p className="text-sm font-bold text-foreground tabular-nums leading-none">
            {totalHours}<span className="text-[0.65rem] text-muted-foreground font-normal ml-0.5">h</span>
          </p>
          <p className="text-[0.6rem] text-muted-foreground mt-0.5">{goalPct}% of goal</p>
        </div>
      </div>

      {/* Bar chart */}
      <div className="flex-1 grid grid-cols-7 gap-1.5 min-h-0 relative">
        {/* Goal reference line — spans the chart horizontally at the goal height */}
        <div
          aria-hidden
          className="absolute left-0 right-0 border-t border-dashed border-primary/25 pointer-events-none"
          style={{ bottom: `${(goal / maxMin) * 100}%` }}
        />

        {days.map((d, i) => {
          const heightPct = maxMin > 0 ? (d.minutes / maxMin) * 100 : 0;
          const reachedGoal = d.minutes >= goal;
          const isActive = hovered === i;
          return (
            <div
              key={d.day}
              className="relative flex flex-col items-center justify-end gap-1 group"
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
            >
              {/* Tooltip */}
              {isActive && (
                <div
                  role="tooltip"
                  className="absolute -top-1 left-1/2 -translate-x-1/2 -translate-y-full z-10 px-2 py-1 rounded-md glass-strong border border-white/10 shadow-lg whitespace-nowrap pointer-events-none"
                >
                  <p className="text-[0.65rem] font-semibold text-foreground">
                    {d.day}{d.isToday ? ' · Today' : ''}
                  </p>
                  <p className="text-[0.6rem] text-muted-foreground tabular-nums">
                    {d.minutes}m · +{d.xp} XP
                  </p>
                </div>
              )}

              {/* Bar */}
              <div className="relative w-full h-full flex items-end justify-center">
                <div
                  className={cn(
                    'w-full max-w-[18px] rounded-t-md transition-all duration-200',
                    d.isToday
                      ? 'bg-primary/80 delta-today-pulse'
                      : reachedGoal
                        ? 'bg-success/70'
                        : 'bg-white/15',
                    isActive && 'brightness-125 ring-1 ring-primary/40',
                  )}
                  style={{ height: `${Math.max(2, heightPct)}%` }}
                />
                {/* "Today" dot indicator */}
                {d.isToday && (
                  <span
                    aria-hidden
                    className="absolute -bottom-1 size-1 rounded-full bg-primary shadow-[0_0_6px_var(--primary)]"
                  />
                )}
              </div>

              {/* Day label */}
              <span
                className={cn(
                  'text-[0.6rem] tabular-nums transition-colors',
                  d.isToday
                    ? 'text-primary font-semibold'
                    : isActive
                      ? 'text-foreground'
                      : 'text-muted-foreground',
                )}
              >
                {d.day[0]}
              </span>
            </div>
          );
        })}
      </div>

      {/* Footer summary */}
      <div className="flex items-center justify-between text-[0.6rem] text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="size-1.5 rounded-sm bg-primary/80" /> Today
        </span>
        <span className="flex items-center gap-1">
          <span className="size-1.5 rounded-sm bg-success/70" /> Goal hit
        </span>
        <span className="flex items-center gap-1">
          <span className="size-1.5 rounded-sm bg-white/15" /> Below
        </span>
      </div>
    </div>
  );
}
