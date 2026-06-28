import { renderer, navigation } from '../../behaviors';
import type { NodeDefinition } from '../types';
import StreakWidget from '../../kinds/streak.svelte';

export const streakDefinition: NodeDefinition = {
  id: 'streak',
  behaviors: [renderer(StreakWidget), navigation('analytics', 'View analytics')]
};
