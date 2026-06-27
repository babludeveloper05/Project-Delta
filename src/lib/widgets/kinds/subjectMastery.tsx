'use client';

import { useState } from 'react';
import { Radar as RadarIcon } from 'lucide-react';
import { cn } from '@/lib/delta-utils';

interface MasterySlice {
  subject: string;
  color: string;          // oklch entity identity color
  scores: { dimension: string; value: number }[];
}

interface SubjectMasteryData {
  slices: MasterySlice[];
  dimensions: string[];
}

interface SubjectMasteryWidgetProps {
  data: SubjectMasteryData;
  onNavigate: (tab: string) => void;
}

/**
 * SubjectMastery — an SVG radar (spider) chart visualizing proficiency
 * per subject across multiple skill dimensions (Theory, Problem Solving,
 * Speed, Accuracy, Application). Interactive: hovering a subject in the
 * legend highlights its polygon and dims the others.
 *
 * Round 7 — new widget under the Phase B Node/Behavior model. Uses only
 * the `renderer` behavior (no navigation — would cause nested-<button>
 * errors since legend items are interactive buttons).
 */
export function SubjectMasteryWidget({ data }: SubjectMasteryWidgetProps) {
  const slices = data?.slices ?? [];
  const dimensions = data?.dimensions ?? [];
  const [hoveredSubject, setHoveredSubject] = useState<string | null>(null);

  if (slices.length === 0 || dimensions.length === 0) {
    return (
      <div className="flex flex-col gap-3 p-4 h-full">
        <div className="flex items-center gap-2">
          <RadarIcon className="size-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Subject Mastery</span>
        </div>
        <div className="flex-1 grid place-items-center">
          <p className="text-xs text-muted-foreground">No mastery data yet</p>
        </div>
      </div>
    );
  }

  // Geometry — viewBox is larger than the chart radius to leave room for
  // axis labels (which sit outside the outer ring). Round 7 tweak: was
  // 200x200 with radius 78, which truncated "Problem Solving" to
  // "Problem So". Now 220x220 with radius 72 gives labels ~28px of
  // clearance on each side.
  const size = 220;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 72;
  const labelOffset = 16;
  const n = dimensions.length;

  // For each dimension i, the angle in radians (start at top, go clockwise).
  const angleFor = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;

  // Compute polygon points for a slice's scores
  function pointsFor(slice: MasterySlice): string {
    return slice.scores
      .map((s, i) => {
        const r = s.value * radius;
        const x = cx + r * Math.cos(angleFor(i));
        const y = cy + r * Math.sin(angleFor(i));
        return `${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(' ');
  }

  // Compute axis line endpoints (full radius)
  const axisEnds = dimensions.map((_, i) => {
    const x = cx + radius * Math.cos(angleFor(i));
    const y = cy + radius * Math.sin(angleFor(i));
    return { x, y };
  });

  // Concentric rings at 0.25 / 0.5 / 0.75 / 1.0
  const ringLevels = [0.25, 0.5, 0.75, 1.0];

  // Average score per subject (for the legend value)
  const avgFor = (slice: MasterySlice) =>
    slice.scores.reduce((s, x) => s + x.value, 0) / slice.scores.length;

  return (
    <div className="flex flex-col gap-3 p-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <RadarIcon className="size-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Subject Mastery</span>
        </div>
        <span className="text-[0.65rem] text-muted-foreground">5 dimensions</span>
      </div>

      {/* Radar + legend */}
      <div className="flex items-center gap-4 flex-1 min-h-0">
        {/* SVG radar */}
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {/* Rings */}
            {ringLevels.map((level) => {
              const r = level * radius;
              const pts = dimensions
                .map((_, i) => {
                  const x = cx + r * Math.cos(angleFor(i));
                  const y = cy + r * Math.sin(angleFor(i));
                  return `${x.toFixed(2)},${y.toFixed(2)}`;
                })
                .join(' ');
              return (
                <polygon
                  key={level}
                  points={pts}
                  fill="none"
                  stroke="oklch(0.32 0 0 / 0.35)"
                  strokeWidth={1}
                  strokeDasharray={level === 1 ? '0' : '2 3'}
                />
              );
            })}

            {/* Axis lines + dimension labels */}
            {axisEnds.map((end, i) => (
              <g key={i}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={end.x}
                  y2={end.y}
                  stroke="oklch(0.32 0 0 / 0.3)"
                  strokeWidth={1}
                />
                <text
                  x={cx + (radius + labelOffset) * Math.cos(angleFor(i))}
                  y={cy + (radius + labelOffset) * Math.sin(angleFor(i))}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="fill-muted-foreground"
                  style={{ fontSize: '0.55rem', fontWeight: 500 }}
                >
                  {dimensions[i]}
                </text>
              </g>
            ))}

            {/* Subject polygons */}
            {slices.map((slice) => {
              const isHovered = hoveredSubject === slice.subject;
              const isDimmed = hoveredSubject !== null && !isHovered;
              return (
                <polygon
                  key={slice.subject}
                  points={pointsFor(slice)}
                  fill={slice.color}
                  fillOpacity={isHovered ? 0.32 : isDimmed ? 0.06 : 0.16}
                  stroke={slice.color}
                  strokeWidth={isHovered ? 2.5 : 1.5}
                  strokeOpacity={isDimmed ? 0.3 : 1}
                  style={{
                    transition: 'fill-opacity 200ms ease, stroke-width 200ms ease, stroke-opacity 200ms ease',
                    filter: isHovered ? `drop-shadow(0 0 6px ${slice.color})` : 'none',
                  }}
                />
              );
            })}

            {/* Vertex dots for the hovered subject */}
            {hoveredSubject &&
              slices
                .filter((s) => s.subject === hoveredSubject)
                .flatMap((slice) =>
                  slice.scores.map((sc, i) => {
                    const r = sc.value * radius;
                    const x = cx + r * Math.cos(angleFor(i));
                    const y = cy + r * Math.sin(angleFor(i));
                    return (
                      <circle
                        key={`${slice.subject}-${i}`}
                        cx={x}
                        cy={y}
                        r={3}
                        fill={slice.color}
                        stroke="var(--background)"
                        strokeWidth={1.5}
                      />
                    );
                  }),
                )}
          </svg>
        </div>

        {/* Legend */}
        <div className="flex-1 flex flex-col gap-1.5 min-w-0">
          {slices.map((s) => {
            const isHovered = hoveredSubject === s.subject;
            const isDimmed = hoveredSubject !== null && !isHovered;
            return (
              <button
                key={s.subject}
                type="button"
                onMouseEnter={() => setHoveredSubject(s.subject)}
                onMouseLeave={() => setHoveredSubject(null)}
                onFocus={() => setHoveredSubject(s.subject)}
                onBlur={() => setHoveredSubject(null)}
                className={cn(
                  'flex items-center gap-2 text-left rounded-md px-1.5 py-1 transition-colors',
                  isHovered ? 'bg-white/[0.05]' : '',
                )}
              >
                <span
                  className="size-2.5 rounded-sm shrink-0 transition-transform"
                  style={{
                    backgroundColor: s.color,
                    transform: isHovered ? 'scale(1.3)' : 'scale(1)',
                  }}
                />
                <span
                  className={cn(
                    'text-xs flex-1 truncate transition-opacity',
                    isDimmed ? 'text-muted-foreground/50' : 'text-foreground',
                  )}
                >
                  {s.subject}
                </span>
                <span className="text-[0.65rem] text-muted-foreground tabular-nums">
                  {Math.round(avgFor(s) * 100)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
