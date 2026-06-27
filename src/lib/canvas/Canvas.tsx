'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/delta-utils';
import { layouts } from './registry';

/* ------------------------------------------------------------------ */
/*  Canvas — generic layout container                                  */
/* ------------------------------------------------------------------ */

interface CanvasProps<T> {
  /** Named layout strategy (key in the `layouts` registry) */
  layout?: string;
  /** Items to render */
  items: T[];
  /** Stable key for each item (avoids remounts) */
  itemKey: (item: T, index: number) => string;
  /** Additional per-item CSS class */
  classFor?: (item: T, index: number) => string;
  /** Render function for each item */
  children: (item: T, index: number) => ReactNode;
}

export function Canvas<T>({
  layout = 'grid',
  items,
  itemKey,
  classFor,
  children,
}: CanvasProps<T>) {
  const strategy = layouts[layout];

  if (!strategy) {
    return (
      <div className="text-sm text-muted-foreground p-4">
        Unknown layout: {layout}
      </div>
    );
  }

  const ordered = strategy.order(items);

  return (
    <div className={strategy.containerClass}>
      {ordered.map((item, i) => {
        const key = itemKey(item, i);
        const cls = cn(
          strategy.itemClass(item, i),
          classFor?.(item, i),
        );

        return (
          <div key={key} className={cls}>
            {children(item, i)}
          </div>
        );
      })}
    </div>
  );
}
