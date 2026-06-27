'use client';

import { renderer } from '../../behaviors';
import type { NodeDefinition } from '../types';
import { WeeklyGoalWidget } from '../../kinds/weeklyGoal';

export const weeklyGoal: NodeDefinition = {
  id: 'weeklyGoal',
  behaviors: [
    renderer(WeeklyGoalWidget),
  ],
  span: '',
};
