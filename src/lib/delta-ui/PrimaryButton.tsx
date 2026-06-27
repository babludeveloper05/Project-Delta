'use client';

import type { ReactNode, ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/delta-utils';

export interface PrimaryButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children: ReactNode;
}

export function PrimaryButton({
  className,
  disabled,
  children,
  ...rest
}: PrimaryButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5',
        'bg-primary text-primary-foreground font-medium text-sm',
        'hover:brightness-110 active:scale-95',
        'transition-all duration-150',
        'delta-focusable',
        disabled && 'opacity-50 pointer-events-none',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
