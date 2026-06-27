'use client';

import { renderer } from '../../behaviors';
import type { NodeDefinition } from '../types';
import { UpcomingWidget } from '../../kinds/upcoming';

// NOTE: No navigation behavior here — the UpcomingWidget renders its own
// "Join"/"Remind" GhostButton CTA. Adding a navigation behavior would cause
// Node.tsx to wrap the whole card in a <button>, producing an invalid
// nested-<button> (React validation error). The inner CTA is the primary action.
export const upcoming: NodeDefinition = {
  id: 'upcoming',
  behaviors: [
    renderer(UpcomingWidget),
  ],
  span: 'sm:col-span-2 lg:col-span-3',
};
