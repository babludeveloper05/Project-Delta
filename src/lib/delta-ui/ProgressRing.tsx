'use client';

import { cn } from '@/lib/delta-utils';

export interface ProgressRingProps {
  /** Current value */
  value: number;
  /** Maximum value (default 100) */
  max?: number;
  /** SVG diameter in px (default 80) */
  size?: number;
  /** Stroke width in px (default 6) */
  stroke?: number;
  /** Stroke CSS color (default uses primary token) */
  color?: string;
  /** Track (background ring) CSS color */
  track?: string;
  /** Centered text label */
  label?: string;
  className?: string;
}

export function ProgressRing({
  value,
  max = 100,
  size = 80,
  stroke = 6,
  color = 'var(--color-primary)',
  track = 'var(--color-muted)',
  label,
  className,
}: ProgressRingProps) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, value / max));
  const offset = circumference * (1 - ratio);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={cn('-rotate-90', className)}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      {/* Track */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={track}
        strokeWidth={stroke}
      />
      {/* Fill */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        className="transition-[stroke-dashoffset] duration-700 ease-out"
        style={{
          filter: `drop-shadow(0 0 6px ${color})`,
        }}
      />
      {/* Label (rotated back to normal) */}
      {label && (
        <text
          x="50%"
          y="50%"
          dominantBaseline="middle"
          textAnchor="middle"
          className="fill-foreground text-[0.75rem] font-bold"
          style={{ fontVariantNumeric: 'tabular-nums' }}
          transform={`rotate(90 ${size / 2} ${size / 2})`}
        >
          {label}
        </text>
      )}
    </svg>
  );
}
