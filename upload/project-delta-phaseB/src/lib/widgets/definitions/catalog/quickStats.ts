import { renderer, navigation } from '../../behaviors';
import type { NodeDefinition } from '../types';
import QuickStatsWidget from '../../kinds/quickStats.svelte';

export const quickStatsDefinition: NodeDefinition = {
  id: 'quickStats',
  behaviors: [renderer(QuickStatsWidget), navigation('analytics', 'View analytics')]
};
