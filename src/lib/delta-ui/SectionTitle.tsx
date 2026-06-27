'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/delta-utils';

export interface SectionTitleProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  right?: ReactNode;
  className?: string;
}

export function SectionTitle({
  title,
  subtitle,
  icon,
  right,
  className,
}: SectionTitleProps) {
  return (
    <div className={cn('flex items-center justify-between gap-4', className)}>
      {/* Left: icon + text cluster */}
      <div className="flex items-center gap-3 min-w-0">
        {icon && (
          <span className="flex-shrink-0 text-primary [&_svg]:size-5">
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-lg font-semibold leading-tight truncate">
            {title}
          </h2>
          {subtitle && (
            <p className="text-sm text-muted-foreground mt-0.5 truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Right slot */}
      {right && <div className="flex-shrink-0">{right}</div>}
    </div>
  );
}
