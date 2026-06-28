'use client';

import type { ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/delta-utils';

const badgeVariants = cva(
  'inline-flex items-center justify-center rounded-full font-medium whitespace-nowrap transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-muted text-muted-foreground',
        primary: 'bg-primary text-primary-foreground',
        cream: 'bg-cream text-cream-foreground',
        success: 'bg-success text-success-foreground',
        warning: 'bg-warning text-warning-foreground',
        danger: 'bg-destructive text-destructive-foreground',
        outline: 'border border-border bg-transparent text-foreground',
      },
      size: {
        sm: 'px-2 py-0.5 text-[0.65rem] leading-tight',
        md: 'px-2.5 py-0.5 text-xs leading-tight',
        lg: 'px-3 py-1 text-sm leading-tight',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  },
);

export interface BadgeProps
  extends VariantProps<typeof badgeVariants> {
  className?: string;
  children: ReactNode;
}

export function Badge({ variant, size, className, children }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, size }), className)}>
      {children}
    </span>
  );
}
