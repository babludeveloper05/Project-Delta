// Project Delta — NodeDefinition.
//
// A NodeDefinition is the "Main Component" (Figma) / prefab asset (Unity):
// registered once, composed from behaviors. A placed NodeInstance (today,
// an entry in `delta.widgets`) references a definition by `type`/id.
//
// `span` and `cardClass` stay OUTSIDE the behavior list deliberately — they
// are layout/chrome concerns (how the node sits in the grid), not content
// or capability. Mixing them into behaviors would make `Canvas` need to
// know about behaviors, which it shouldn't — see ARCHITECTURE.md §4's note
// on Canvas keeping its own simpler registry.

import type { Behavior } from '../behaviors';

export interface NodeDefinition {
  id: string;
  behaviors: Behavior[];
  /** Responsive column span for the bento grid. */
  span?: string;
  /** Extra classes for the chrome GlassCard (e.g. flex layout, overflow). */
  cardClass?: string;
}
