'use client';

import { cn, initials } from '@/lib/delta-utils';

export interface AvatarProps {
  /** Display name — initials are derived from this */
  name?: string;
  /** Diameter in Tailwind sizing (default 9 → 2.25rem) */
  size?: number;
  /** Background oklch/hex color (default: primary) */
  color?: string;
  /** Show a coloured ring around the avatar */
  ring?: boolean;
  className?: string;
}

const sizeMap: Record<number, string> = {
  6: 'size-6 text-[0.55rem]',
  7: 'size-7 text-[0.6rem]',
  8: 'size-8 text-[0.65rem]',
  9: 'size-9 text-xs',
  10: 'size-10 text-sm',
  12: 'size-12 text-base',
  14: 'size-14 text-lg',
  16: 'size-16 text-xl',
};

export function Avatar({
  name = '',
  size = 9,
  color = 'var(--color-primary)',
  ring = false,
  className,
}: AvatarProps) {
  const letters = initials(name) || '?';
  const sizeClass = sizeMap[size] ?? `size-[${size * 0.25}rem]`;

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full font-semibold select-none shrink-0',
        sizeClass,
        ring && 'ring-2 ring-background ring-offset-2 ring-offset-background',
        className,
      )}
      style={{ backgroundColor: color }}
      aria-label={name || 'Avatar'}
    >
      <span className="text-primary-foreground leading-none">{letters}</span>
    </span>
  );
}
