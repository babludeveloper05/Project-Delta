'use client';

import { renderer } from '../../behaviors';
import type { NodeDefinition } from '../types';
import { TodayPlanWidget } from '../../kinds/todayPlan';

export const todayPlan: NodeDefinition = {
  id: 'todayPlan',
  behaviors: [
    renderer(TodayPlanWidget),
  ],
  span: 'sm:col-span-2 lg:col-span-2',
};
