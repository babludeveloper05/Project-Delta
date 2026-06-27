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
        'relative rounded-2xl',
        strong ? 'glass-strong' : 'glass',
        glow && 'glow-primary',
        hover &&
          'transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_8px_30px_-8px_oklch(0.78_0_65_/_0.15)] active:scale-[0.99]',
        className,
      )}
    >
      {/* Top-edge highlight — thin gradient line for a subtle "lit from above" feel */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent via-white/[0.06] to-transparent"
      />
      {children}
    </div>
  );
}
