'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/delta-utils';

export interface StatProps {
  label: string;
  value: string | number;
  /** Change indicator, e.g. "+12%" */
  delta?: string;
  /** Highlight the value with primary color */
  accent?: boolean;
  icon?: ReactNode;
  className?: string;
  /** className applied to the value span (e.g. `delta-tick` for a bounce). */
  valueClassName?: string;
  /** When provided, used as the React `key` on the value span so changing
      the source value remounts the span and re-triggers `valueClassName`
      CSS animations (e.g. `delta-tick`). */
  valueKey?: string | number;
}

export function Stat({
  label,
  value,
  delta,
  accent,
  icon,
  className,
  valueClassName,
  valueKey,
}: StatProps) {
  return (
    <div className={cn('flex flex-col gap-0.5', className)}>
      {/* Label row */}
      <div className="flex items-center gap-1.5 text-muted-foreground">
        {icon && (
          <span className="[&_svg]:size-3.5 [&_svg]:shrink-0">{icon}</span>
        )}
        <span className="text-xs font-medium uppercase tracking-wider">
          {label}
        </span>
      </div>

      {/* Value row */}
      <div className="flex items-baseline gap-2">
        <span
          key={valueKey}
          className={cn(
            'text-xl font-bold tabular-nums leading-tight',
            accent ? 'text-primary' : 'text-foreground',
            valueClassName,
          )}
        >
          {value}
        </span>
        {delta && (
          <span className="text-xs font-medium text-success">{delta}</span>
        )}
      </div>
    </div>
  );
}
