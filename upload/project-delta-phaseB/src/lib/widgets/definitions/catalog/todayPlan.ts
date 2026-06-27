import { renderer } from '../../behaviors';
import type { NodeDefinition } from '../types';
import TodayPlanWidget from '../../kinds/todayPlan.svelte';

export const todayPlanDefinition: NodeDefinition = {
  id: 'todayPlan',
  behaviors: [renderer(TodayPlanWidget)],
  span: 'sm:col-span-2 lg:col-span-2'
};
