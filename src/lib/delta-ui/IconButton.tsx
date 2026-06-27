'use client';

import type { ReactNode, ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/delta-utils';

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Accessible label */
  label: string;
  /** Optional badge node (e.g. a count dot) rendered in the top-right corner */
  badge?: ReactNode;
  /** Button size in Tailwind units (default 9) */
  size?: number;
  children: ReactNode;
}

export function IconButton({
  label,
  badge,
  size = 9,
  className,
  disabled,
  children,
  ...rest
}: IconButtonProps) {
  const dim = size * 0.25; // rem

  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      className={cn(
        'relative inline-flex items-center justify-center rounded-full',
        'text-muted-foreground hover:text-foreground hover:bg-white/5',
        'transition-colors duration-150',
        'delta-focusable',
        disabled && 'opacity-40 pointer-events-none',
        className,
      )}
      style={{ width: `${dim}rem`, height: `${dim}rem` }}
      {...rest}
    >
      {children}
      {badge && (
        <span className="absolute -top-0.5 -right-0.5">{badge}</span>
      )}
    </button>
  );
}
