'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/delta-utils';

export interface EmptyStateProps {
  title: string;
  hint?: string;
  icon?: ReactNode;
  cta?: ReactNode;
  className?: string;
}

export function EmptyState({ title, hint, icon, cta, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 py-12 px-6 text-center',
        className,
      )}
    >
      {icon && (
        <span className="text-muted-foreground/60 [&_svg]:size-10">
          {icon}
        </span>
      )}
      <h3 className="text-sm font-medium text-foreground">{title}</h3>
      {hint && (
        <p className="text-xs text-muted-foreground max-w-[240px]">{hint}</p>
      )}
      {cta && <div className="mt-1">{cta}</div>}
    </div>
  );
}
