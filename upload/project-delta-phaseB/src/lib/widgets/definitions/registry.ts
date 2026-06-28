// Project Delta — Node definition registry.
//
// One entry per registered widget definition. Adding a new widget means
// adding ONE catalog/*.ts file (composed from existing behaviors, or a new
// behavior if it genuinely needs one) + one line here. Node.svelte never
// changes when a new definition is added.

import type { NodeDefinition } from './types';

import { streakDefinition } from './catalog/streak';
import { todayPlanDefinition } from './catalog/todayPlan';
import { quickStatsDefinition } from './catalog/quickStats';
import { subjectFocusDefinition } from './catalog/subjectFocus';
import { recentActivityDefinition } from './catalog/recentActivity';
import { weeklyGoalDefinition } from './catalog/weeklyGoal';
import { upcomingDefinition } from './catalog/upcoming';
import { motivationDefinition } from './catalog/motivation';

export const definitions: Record<string, NodeDefinition> = {
  streak: streakDefinition,
  todayPlan: todayPlanDefinition,
  quickStats: quickStatsDefinition,
  subjectFocus: subjectFocusDefinition,
  recentActivity: recentActivityDefinition,
  weeklyGoal: weeklyGoalDefinition,
  upcoming: upcomingDefinition,
  motivation: motivationDefinition
};
