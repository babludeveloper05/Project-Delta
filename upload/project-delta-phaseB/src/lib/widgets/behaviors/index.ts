// Project Delta — Node behaviors.
//
// A Behavior is an attachable capability (Unity Component / Figma trait).
// A Node's identity is its combination of behaviors, not a single `kind`
// string — see ARCHITECTURE.md §4.
//
// Only two behavior kinds exist right now, because those are the only two
// capabilities actually duplicated across widgets today:
//   - `renderer`   — every widget needs this; it's what draws the content.
//   - `navigation` — 3 of 8 widgets (streak, quickStats, upcoming) already
//                    duplicate "click this whole widget → navigate to a tab".
//
// Do NOT add `datasource`, `interaction` (drag/resize), or `persistence`
// here speculatively. Add a new behavior kind only when a real widget needs
// it — see ARCHITECTURE.md §7, Phase B, step 7: "introduce one Behavior
// type at a time, starting with whichever capability is actually
// duplicated across two widgets right now."

import type { Component } from 'svelte';
import type { TabId } from '$lib/store/delta.svelte';

export interface RendererBehavior {
  kind: 'renderer';
  /** Content-only component — renders no chrome, receives `data` + `onNavigate`. */
  component: Component<any>;
}

export interface NavigationBehavior {
  kind: 'navigation';
  /** Tab to navigate to when the whole node is clicked. */
  target: TabId;
  /** Accessible label for the resulting button. */
  label: string;
}

export type Behavior = RendererBehavior | NavigationBehavior;

export function renderer(component: Component<any>): RendererBehavior {
  return { kind: 'renderer', component };
}

export function navigation(target: TabId, label: string): NavigationBehavior {
  return { kind: 'navigation', target, label };
}

/** Find the behavior of a given kind on a list, if any. Each Node has at most one of each kind. */
export function findBehavior<K extends Behavior['kind']>(
  behaviors: Behavior[],
  kind: K
): Extract<Behavior, { kind: K }> | undefined {
  return behaviors.find((b) => b.kind === kind) as Extract<Behavior, { kind: K }> | undefined;
}
