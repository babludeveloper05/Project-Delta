// Project Delta — canvas layout registry.
//
// A "layout" is a strategy, not a component: given the items to place, it
// returns container classes, per-item classes, and a render order. Adding a
// new layout (`masonry`, `radial`, ...) means writing one `layouts/*.ts`
// file and adding one line here — `Canvas.svelte` itself never changes.
//
// Only `grid` exists today, because that's the only layout the dashboard
// actually uses. Do not add `free`/`stack` speculatively — see
// ARCHITECTURE.md §7 (Migration Plan).

import { gridLayout } from './layouts/grid';

export interface LayoutStrategy<T = any> {
  /** Classes for the outer container element. */
  containerClass: string;
  /** Classes for an individual item's wrapper, given the item + its index. */
  itemClass(item: T, index: number): string;
  /** Render order for the items (e.g. reading order, z-order). */
  order(items: T[]): T[];
}

export const layouts: Record<string, LayoutStrategy<any>> = {
  grid: gridLayout
};
