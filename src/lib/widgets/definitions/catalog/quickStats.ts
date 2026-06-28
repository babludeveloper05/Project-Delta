'use client';

import { renderer, navigation } from '../../behaviors';
import type { NodeDefinition } from '../types';
import { QuickStatsWidget } from '../../kinds/quickStats';

export const quickStats: NodeDefinition = {
  id: 'quickStats',
  behaviors: [
    renderer(QuickStatsWidget),
    navigation('leaderboard', 'View leaderboard'),
  ],
  span: 'lg:col-span-1',
};
