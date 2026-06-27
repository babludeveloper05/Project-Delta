'use client';

import { renderer } from '../../behaviors';
import type { NodeDefinition } from '../types';
import { FocusChartWidget } from '../../kinds/focusChart';

export const focusChart: NodeDefinition = {
  id: 'focusChart',
  behaviors: [
    renderer(FocusChartWidget),
  ],
  span: 'sm:col-span-2',
};
