'use client';

import { useState, useMemo } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn, dateKey } from '@/lib/delta-utils';

interface DayActivity {
  minutes: number;
  sessions: number;
}

interface StudyCalendarData {
  /** Map of 'YYYY-MM-DD' → activity for that day (covers a generous range). */
  activityByDate: Record<string, DayActivity>;
  /** Current streak (for the footer summary). */
  streak: number;
}

interface StudyCalendarWidgetProps {
  data: StudyCalendarData;
  onNavigate: (tab: string) => void;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DOW_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** Map study minutes → 0..4 intensity bucket for heat-dot coloring. */
function intensityFor(minutes: number): number {
  if (minutes <= 0) return 0;
  if (minutes <= 30) return 1;
  if (minutes <= 60) return 2;
  if (minutes <= 90) return 3;
  return 4;
}

/**
 * StudyCalendar — a compact month-grid calendar visualizing daily study
 * activity as heat-dots (GitHub-contribution style). Interactive: prev/next
 * month navigation, hover a day for a minutes/sessions tooltip. Today is
 * highlighted with a primary ring. Reads a precomputed `activityByDate` map
 * (built in HomePage.dataFor from real persisted sessions + a deterministic
 * demo pattern so the calendar always looks populated).
 *
 * Architecture: uses only the `renderer` behavior (no navigation — the
 * prev/next buttons and day cells are interactive and would cause
 * nested-<button> validation errors if the whole card were a button).
 */
export function StudyCalendarWidget({ data }: StudyCalendarWidgetProps) {
  const activityByDate = data?.activityByDate ?? {};
  const streak = data?.streak ?? 0;

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }
  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  // Build a 6-week (42-day) grid starting from the Sunday on/before the 1st.
  const weeks = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startOffset = firstOfMonth.getDay(); // 0=Sun..6=Sat
    const gridStart = new Date(viewYear, viewMonth, 1 - startOffset);
    const rows: { date: Date; key: string; inMonth: boolean; isToday: boolean; minutes: number; sessions: number; intensity: number }[][] = [];
    for (let w = 0; w < 6; w++) {
      const row: typeof rows[number] = [];
      for (let d = 0; d < 7; d++) {
        const date = new Date(gridStart);
        date.setDate(gridStart.getDate() + w * 7 + d);
        const key = dateKey(date);
        const act = activityByDate[key] ?? { minutes: 0, sessions: 0 };
        const isToday =
          date.getFullYear() === today.getFullYear() &&
          date.getMonth() === today.getMonth() &&
          date.getDate() === today.getDate();
        row.push({
          date,
          key,
          inMonth: date.getMonth() === viewMonth,
          isToday,
          minutes: act.minutes,
          sessions: act.sessions,
          intensity: intensityFor(act.minutes),
        });
      }
      rows.push(row);
    }
    return rows;
  }, [viewYear, viewMonth, activityByDate, today]);

  // Month-level stats
  const monthStats = useMemo(() => {
    let totalMin = 0;
    let activeDays = 0;
    for (const row of weeks) {
      for (const cell of row) {
        if (cell.inMonth && cell.minutes > 0) {
          totalMin += cell.minutes;
          activeDays++;
        }
      }
    }
    return { totalMin, activeDays, totalHours: (totalMin / 60).toFixed(1) };
  }, [weeks]);

  const monthLabel = `${MONTH_NAMES[viewMonth]} ${viewYear}`;
  const hoveredCell = hoveredKey
    ? weeks.flat().find((c) => c.key === hoveredKey) ?? null
    : null;

  return (
    <div className="flex flex-col gap-3 p-4 h-full">
      {/* Header — month nav + label */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <CalendarDays className="size-4 text-primary shrink-0" />
          <span className="text-sm font-semibold text-foreground truncate">{monthLabel}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); prevMonth(); }}
            className="delta-focusable grid place-items-center size-6 rounded-md bg-white/5 border border-border text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors"
            aria-label="Previous month"
          >
            <ChevronLeft className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); nextMonth(); }}
            className="delta-focusable grid place-items-center size-6 rounded-md bg-white/5 border border-border text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors"
            aria-label="Next month"
          >
            <ChevronRight className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Month stats line */}
      <div className="flex items-center justify-between text-[0.65rem] text-muted-foreground tabular-nums">
        <span>
          <span className="text-foreground font-semibold">{monthStats.totalHours}h</span> this month
        </span>
        <span>
          <span className="text-foreground font-semibold">{monthStats.activeDays}</span> active day{monthStats.activeDays !== 1 ? 's' : ''}
        </span>
        {streak > 0 && (
          <span className="flex items-center gap-1">
            <span className="size-1.5 rounded-full bg-primary" />
            {streak}d streak
          </span>
        )}
      </div>

      {/* Day-of-week header */}
      <div className="grid grid-cols-7 gap-1">
        {DOW_LABELS.map((d, i) => (
          <span
            key={i}
            className="text-center text-[0.55rem] font-semibold uppercase tracking-wider text-muted-foreground/70"
          >
            {d}
          </span>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="relative flex-1 min-h-0">
        <div className="grid grid-cols-7 gap-1 h-full">
          {weeks.flat().map((cell) => {
            const isHovered = hoveredKey === cell.key;
            return (
              <div
                key={cell.key}
                role="gridcell"
                aria-label={
                  cell.inMonth
                    ? `${cell.date.getDate()} ${MONTH_NAMES[cell.date.getMonth()]} — ${cell.minutes} min${cell.sessions > 0 ? `, ${cell.sessions} session${cell.sessions !== 1 ? 's' : ''}` : ''}`
                    : undefined
                }
                onMouseEnter={() => setHoveredKey(cell.key)}
                onMouseLeave={() => setHoveredKey(null)}
                className={cn(
                  'relative grid place-items-center rounded-md aspect-square transition-all',
                  cell.inMonth ? 'cursor-default' : 'opacity-30',
                )}
              >
                {/* Heat-dot background */}
                <div
                  className={cn(
                    'absolute inset-0.5 rounded-md transition-colors',
                    cell.intensity === 0 && cell.inMonth && 'bg-white/[0.03]',
                    cell.intensity === 1 && 'bg-primary/20',
                    cell.intensity === 2 && 'bg-primary/35',
                    cell.intensity === 3 && 'bg-primary/55',
                    cell.intensity === 4 && 'bg-primary/80',
                    !cell.inMonth && 'bg-transparent',
                    isHovered && cell.intensity > 0 && 'brightness-125 ring-1 ring-primary/50',
                  )}
                />
                {/* Day number */}
                <span
                  className={cn(
                    'relative z-10 text-[0.6rem] tabular-nums leading-none',
                    cell.inMonth
                      ? cell.isToday
                        ? 'text-primary font-bold'
                        : cell.intensity >= 3
                          ? 'text-primary-foreground font-medium'
                          : 'text-muted-foreground'
                      : 'text-muted-foreground/40',
                  )}
                >
                  {cell.date.getDate()}
                </span>
                {/* Today ring */}
                {cell.isToday && (
                  <span
                    aria-hidden
                    className="absolute inset-0.5 rounded-md ring-1 ring-primary pointer-events-none"
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Hover tooltip */}
        {hoveredCell && (
          <div
            role="tooltip"
            className="absolute top-0 right-0 z-20 px-2 py-1 rounded-md glass-strong border border-white/10 shadow-lg whitespace-nowrap pointer-events-none"
          >
            <p className="text-[0.65rem] font-semibold text-foreground">
              {hoveredCell.date.getDate()} {MONTH_NAMES[hoveredCell.date.getMonth()].slice(0, 3)}
              {hoveredCell.isToday ? ' · Today' : ''}
            </p>
            {hoveredCell.minutes > 0 ? (
              <p className="text-[0.6rem] text-muted-foreground tabular-nums">
                {hoveredCell.minutes}m · {hoveredCell.sessions} session{hoveredCell.sessions !== 1 ? 's' : ''}
              </p>
            ) : (
              <p className="text-[0.6rem] text-muted-foreground">No activity</p>
            )}
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-between text-[0.55rem] text-muted-foreground">
        <span>Less</span>
        <div className="flex items-center gap-0.5">
          <span className="size-2 rounded-sm bg-white/[0.03]" />
          <span className="size-2 rounded-sm bg-primary/20" />
          <span className="size-2 rounded-sm bg-primary/35" />
          <span className="size-2 rounded-sm bg-primary/55" />
          <span className="size-2 rounded-sm bg-primary/80" />
        </div>
        <span>More</span>
      </div>
    </div>
  );
}
