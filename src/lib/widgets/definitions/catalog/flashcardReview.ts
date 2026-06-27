'use client';

import { renderer } from '../../behaviors';
import type { NodeDefinition } from '../types';
import { FlashcardReviewWidget } from '../../kinds/flashcardReview';

// Note: no `navigation` behavior — the widget has internal interactive
// elements (flip, mark-result, prev/next buttons) that would create
// nested <button> validation errors if Node.tsx wrapped the whole card
// in a button. The card is intentionally non-clickable as a whole.
export const flashcardReview: NodeDefinition = {
  id: 'flashcardReview',
  behaviors: [
    renderer(FlashcardReviewWidget),
  ],
  span: 'sm:col-span-2',
};
