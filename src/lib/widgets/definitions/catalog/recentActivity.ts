'use client';

import { renderer } from '../../behaviors';
import type { NodeDefinition } from '../types';
import { RecentActivityWidget } from '../../kinds/recentActivity';

export const recentActivity: NodeDefinition = {
  id: 'recentActivity',
  behaviors: [
    renderer(RecentActivityWidget),
  ],
  span: 'sm:col-span-2',
};
