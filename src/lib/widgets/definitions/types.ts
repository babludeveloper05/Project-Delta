'use client';

import type { Behavior } from '../behaviors';

/* ------------------------------------------------------------------ */
/*  NodeDefinition — declarative spec for a dashboard widget           */
/* ------------------------------------------------------------------ */

export interface NodeDefinition {
  /** Unique widget type identifier (e.g. 'streak', 'todayPlan') */
  id: string;
  /** Ordered list of behaviors attached to this node */
  behaviors: Behavior[];
  /** Responsive grid span classes (e.g. 'sm:col-span-2 lg:col-span-3') */
  span?: string;
  /** Additional CSS classes applied to the GlassCard wrapper */
  cardClass?: string;
}
