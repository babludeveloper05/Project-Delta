'use client';

import { renderer } from '../../behaviors';
import type { NodeDefinition } from '../types';
import { MotivationWidget } from '../../kinds/motivation';

export const motivation: NodeDefinition = {
  id: 'motivation',
  behaviors: [
    renderer(MotivationWidget),
  ],
  span: 'lg:col-span-1',
};
