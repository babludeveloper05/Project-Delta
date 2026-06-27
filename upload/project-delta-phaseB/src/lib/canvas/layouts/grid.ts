// Project Delta — grid layout strategy.
//
// This is exactly the layout HomePage used before the Canvas/Widget
// refactor: a responsive CSS grid, items read top-to-bottom/left-to-right
// by their seed x/y. No drag, no resize — `x`/`y`/`w`/`h`/`z` on
// DashboardWidget are only used here to derive a stable reading order.

import type { LayoutStrategy } from '../registry';

interface Positioned {
  x: number;
  y: number;
}

export const gridLayout: LayoutStrategy<Positioned> = {
  containerClass: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4',
  itemClass: () => '',
  order: (items) => [...items].sort((a, b) => a.y - b.y || a.x - b.x)
};
