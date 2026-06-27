'use client';

/* ------------------------------------------------------------------ */
/*  Layout Strategy — pluggable layout algorithms for the Canvas       */
/* ------------------------------------------------------------------ */

export interface LayoutStrategy<T> {
  /** CSS class(es) applied to the outer container */
  containerClass: string;
  /** CSS class(es) applied to each item wrapper */
  itemClass: (item: T, index: number) => string;
  /** Reorder / sort items before rendering */
  order: (items: T[]) => T[];
}

import { gridLayout } from './layouts/grid';

export const layouts: Record<string, LayoutStrategy<any>> = {
  grid: gridLayout,
};
