'use client';

import { renderer } from '../../behaviors';
import type { NodeDefinition } from '../types';
import { GoalTrackerWidget } from '../../kinds/goalTracker';

export const goalTracker: NodeDefinition = {
  id: 'goalTracker',
  behaviors: [
    renderer(GoalTrackerWidget),
  ],
  span: 'sm:col-span-2',
};
