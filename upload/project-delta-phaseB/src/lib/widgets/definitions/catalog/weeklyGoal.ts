import { renderer } from '../../behaviors';
import type { NodeDefinition } from '../types';
import WeeklyGoalWidget from '../../kinds/weeklyGoal.svelte';

export const weeklyGoalDefinition: NodeDefinition = {
  id: 'weeklyGoal',
  behaviors: [renderer(WeeklyGoalWidget)],
  cardClass: 'flex flex-col'
};
