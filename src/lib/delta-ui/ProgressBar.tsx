'use client';

import { cn, tint } from '@/lib/delta-utils';

export interface ProgressBarProps {
  /** Progress from 0 to 1 */
  value: number;
  /** CSS color value for the fill (e.g. "var(--primary)", "oklch(0.78 0 65)") */
  color?: string;
  /** Bar height in pixels (default 6) */
  height?: number;
  className?: string;
}

export function ProgressBar({
  value,
  color = 'var(--primary)',
  height = 6,
  className,
}: ProgressBarProps) {
  const pct = Math.max(0, Math.min(1, value)) * 100;

  return (
    <div
      className={cn('w-full overflow-hidden rounded-full bg-white/[0.08]', className)}
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-all duration-700 ease-out"
        style={{
          width: `${pct}%`,
          background: `linear-gradient(90deg, ${color}, ${tint(color, 0.7)})`,
          boxShadow: `0 0 12px -2px ${tint(color, 0.5)}`,
        }}
      />
    </div>
  );
}
