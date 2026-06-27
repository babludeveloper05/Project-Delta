'use client';

import { renderer, navigation } from '../../behaviors';
import type { NodeDefinition } from '../types';
import { StreakWidget } from '../../kinds/streak';

export const streak: NodeDefinition = {
  id: 'streak',
  behaviors: [
    renderer(StreakWidget),
    navigation('analytics', 'View analytics'),
  ],
  span: '',
};
