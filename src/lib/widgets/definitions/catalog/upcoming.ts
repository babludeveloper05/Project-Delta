'use client';

import { renderer, navigation } from '../../behaviors';
import type { NodeDefinition } from '../types';
import { UpcomingWidget } from '../../kinds/upcoming';

export const upcoming: NodeDefinition = {
  id: 'upcoming',
  behaviors: [
    renderer(UpcomingWidget),
    navigation('live', 'Join live session'),
  ],
  span: 'sm:col-span-2 lg:col-span-3',
};
