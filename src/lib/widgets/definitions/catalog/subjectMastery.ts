'use client';

import { renderer } from '../../behaviors';
import type { NodeDefinition } from '../types';
import { SubjectMasteryWidget } from '../../kinds/subjectMastery';

// Note: no `navigation` behavior — the widget has interactive legend
// buttons that would create nested-<button> validation errors if Node.tsx
// wrapped the whole card in a button. The card is intentionally
// non-clickable as a whole.
export const subjectMastery: NodeDefinition = {
  id: 'subjectMastery',
  behaviors: [
    renderer(SubjectMasteryWidget),
  ],
  span: 'sm:col-span-2',
};
