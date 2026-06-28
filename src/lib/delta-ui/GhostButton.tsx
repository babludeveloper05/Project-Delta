'use client';

import type { ReactNode, ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/delta-utils';

export interface GhostButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Whether the button is in its active / selected state */
  active?: boolean;
  children: ReactNode;
}

export function GhostButton({
  active,
  className,
  children,
  ...rest
}: GhostButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5',
        'text-sm font-medium transition-all duration-150',
        'delta-focusable',
        active
          ? 'bg-primary text-primary-foreground shadow-sm'
          : 'bg-white/5 border border-border text-muted-foreground hover:text-foreground hover:bg-white/10',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
