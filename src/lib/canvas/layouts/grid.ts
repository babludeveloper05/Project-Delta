'use client';

import type { LayoutStrategy } from '../registry';
import type { DashboardWidget } from '@/lib/store/delta';

/**
 * Grid layout — responsive CSS grid with 1 → 2 → 4 columns.
 * Items are sorted by their y then x position.
 */
export const gridLayout: LayoutStrategy<DashboardWidget> = {
  containerClass: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4',

  itemClass: () => '',

  order: (items) =>
    [...items].sort((a, b) => {
      const dy = a.y - b.y;
      return dy !== 0 ? dy : a.x - b.x;
    }),
};
