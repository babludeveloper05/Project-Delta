'use client';

import type { NodeDefinition } from './types';
import { streak } from './catalog/streak';
import { todayPlan } from './catalog/todayPlan';
import { quickStats } from './catalog/quickStats';
import { subjectFocus } from './catalog/subjectFocus';
import { recentActivity } from './catalog/recentActivity';
import { weeklyGoal } from './catalog/weeklyGoal';
import { upcoming } from './catalog/upcoming';
import { motivation } from './catalog/motivation';
import { focusChart } from './catalog/focusChart';
import { goalTracker } from './catalog/goalTracker';
import { flashcardReview } from './catalog/flashcardReview';
import { weeklySchedule } from './catalog/weeklySchedule';
import { subjectMastery } from './catalog/subjectMastery';
import { studyCalendar } from './catalog/studyCalendar';

export const definitions: Record<string, NodeDefinition> = {
  streak,
  todayPlan,
  quickStats,
  subjectFocus,
  recentActivity,
  weeklyGoal,
  upcoming,
  motivation,
  focusChart,
  goalTracker,
  flashcardReview,
  weeklySchedule,
  subjectMastery,
  studyCalendar,
};
