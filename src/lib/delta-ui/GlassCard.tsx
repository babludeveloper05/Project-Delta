'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/delta-utils';

export interface GlassCardProps {
  /** Use `glass-strong` instead of `glass` for a more opaque card */
  strong?: boolean;
  /** Add the `glow-primary` box-shadow halo */
  glow?: boolean;
  /** Hover lift animation */
  hover?: boolean;
  className?: string;
  children: ReactNode;
}

export function GlassCard({
  strong,
  glow,
  hover,
  className,
  children,
}: GlassCardProps) {
  return (
    <div
      className={cn(
        strong ? 'glass-strong' : 'glass',
        'rounded-2xl',
        glow && 'glow-primary',
        hover && 'transition-transform duration-200 hover:-translate-y-0.5',
        className,
      )}
    >
      {children}
    </div>
  );
}
