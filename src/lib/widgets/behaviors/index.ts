'use client';

import type { ComponentType } from 'react';
import type { TabId } from '@/lib/store/delta';

/* ------------------------------------------------------------------ */
/*  Behavior types — Phase B architecture                              */
/* ------------------------------------------------------------------ */

export interface RendererBehavior {
  kind: 'renderer';
  component: ComponentType<any>;
}

export interface NavigationBehavior {
  kind: 'navigation';
  target: TabId;
  label: string;
}

export type Behavior = RendererBehavior | NavigationBehavior;

/* ------------------------------------------------------------------ */
/*  Helper functions                                                   */
/* ------------------------------------------------------------------ */

export function renderer(component: ComponentType<any>): RendererBehavior {
  return { kind: 'renderer', component };
}

export function navigation(target: TabId, label: string): NavigationBehavior {
  return { kind: 'navigation', target, label };
}

export function findBehavior<T extends Behavior>(
  behaviors: Behavior[],
  kind: T['kind'],
): T | undefined {
  return behaviors.find((b) => b.kind === kind) as T | undefined;
}
