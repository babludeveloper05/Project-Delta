'use client';

import { useState } from 'react';
import { PieChart } from 'lucide-react';
import { cn } from '@/lib/delta-utils';

interface FocusSlice {
  name: string;
  value: number; // hours
  color: string; // oklch
}

interface FocusChartData {
  slices: FocusSlice[];
  totalHours: number;
}

interface FocusChartWidgetProps {
  data: FocusChartData;
  onNavigate: (tab: string) => void;
}

/**
 * FocusChart — an SVG donut chart showing this week's study time
 * distribution by subject. Interactive: hovering a slice highlights it
 * and shows its percentage in the center.
 */
export function FocusChartWidget({ data }: FocusChartWidgetProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const slices = data?.slices ?? [];
  const totalHours = data?.totalHours ?? 0;

  // Donut geometry
  const size = 120;
  const stroke = 14;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  // Empty state
  if (slices.length === 0) {
    return (
      <div className="flex flex-col gap-3 p-4 h-full">
        <div className="flex items-center gap-2">
          <PieChart className="size-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Focus Chart</span>
        </div>
        <div className="flex-1 grid place-items-center">
          <p className="text-xs text-muted-foreground">No data yet</p>
        </div>
      </div>
    );
  }

  // Compute arc segments — calculate offset from prior slices (no mutation)
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const segments = slices.map((s, i) => {
    const frac = s.value / total;
    const dash = frac * circumference;
    // Offset = sum of fractions of all slices before this one
    const priorFrac = slices.slice(0, i).reduce((sum, x) => sum + x.value / total, 0);
    return {
      ...s,
      index: i,
      frac,
      dash,
      gap: circumference - dash,
      offset: -priorFrac * circumference,
    };
  });

  const activeSlice = hovered !== null ? slices[hovered] : null;

  return (
    <div className="flex flex-col gap-3 p-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <PieChart className="size-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Focus Chart</span>
        </div>
        <span className="text-[0.65rem] text-muted-foreground">This week</span>
      </div>

      {/* Donut + legend */}
      <div className="flex items-center gap-4 flex-1 min-h-0">
        {/* SVG donut */}
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
          >
            {/* Track */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="oklch(0.3 0 0 / 0.15)"
              strokeWidth={stroke}
            />
            {/* Segments */}
            {segments.map((seg) => (
              <circle
                key={seg.index}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={hovered === seg.index ? stroke + 3 : stroke}
                strokeDasharray={`${seg.dash} ${seg.gap}`}
                strokeDashoffset={seg.offset}
                strokeLinecap="butt"
                className="transition-all duration-200 cursor-pointer"
                style={{
                  filter: hovered === seg.index
                    ? `drop-shadow(0 0 6px ${seg.color})`
                    : 'none',
                  opacity: hovered === null || hovered === seg.index ? 1 : 0.4,
                }}
                onMouseEnter={() => setHovered(seg.index)}
                onMouseLeave={() => setHovered(null)}
              />
            ))}
          </svg>

          {/* Center label */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            {activeSlice ? (
              <>
                <span
                  className="text-lg font-bold tabular-nums leading-none"
                  style={{ color: activeSlice.color }}
                >
                  {Math.round(activeSlice.value / total * 100)}%
                </span>
                <span className="text-[0.6rem] text-muted-foreground mt-0.5">
                  {activeSlice.name}
                </span>
              </>
            ) : (
              <>
                <span className="text-lg font-bold tabular-nums text-foreground leading-none">
                  {totalHours}h
                </span>
                <span className="text-[0.6rem] text-muted-foreground mt-0.5">
                  total
                </span>
              </>
            )}
          </div>
        </div>

        {/* Legend */}
        <div className="flex-1 flex flex-col gap-1.5 min-w-0">
          {slices.map((s, i) => (
            <button
              key={s.name}
              type="button"
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              className={cn(
                'flex items-center gap-2 text-left rounded-md px-1.5 py-1 transition-colors',
                hovered === i ? 'bg-white/[0.05]' : '',
              )}
            >
              <span
                className="size-2.5 rounded-sm shrink-0 transition-transform"
                style={{
                  backgroundColor: s.color,
                  transform: hovered === i ? 'scale(1.3)' : 'scale(1)',
                }}
              />
              <span className="text-xs text-foreground flex-1 truncate">{s.name}</span>
              <span className="text-[0.65rem] text-muted-foreground tabular-nums">
                {s.value}h
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
