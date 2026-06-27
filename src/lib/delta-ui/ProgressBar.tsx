'use client';

import { cn } from '@/lib/delta-utils';

export interface ProgressBarProps {
  /** Progress from 0 to 1 */
  value: number;
  /** Tailwind color class for the fill (e.g. "bg-primary") */
  color?: string;
  /** Bar height in pixels (default 6) */
  height?: number;
  className?: string;
}

export function ProgressBar({
  value,
  color = 'bg-primary',
  height = 6,
  className,
}: ProgressBarProps) {
  const pct = Math.max(0, Math.min(1, value)) * 100;

  return (
    <div
      className={cn('w-full overflow-hidden rounded-full bg-muted', className)}
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn(
          color,
          'h-full rounded-full transition-all duration-500 ease-out',
          'shadow-[0_0_12px_-2px_var(--color-primary)]',
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
