'use client';

import { renderer } from '../../behaviors';
import type { NodeDefinition } from '../types';
import { WeeklyScheduleWidget } from '../../kinds/weeklySchedule';

export const weeklySchedule: NodeDefinition = {
  id: 'weeklySchedule',
  behaviors: [
    renderer(WeeklyScheduleWidget),
  ],
  span: 'sm:col-span-2',
};
