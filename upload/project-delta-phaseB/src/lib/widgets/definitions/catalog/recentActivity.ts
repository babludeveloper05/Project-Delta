import { renderer } from '../../behaviors';
import type { NodeDefinition } from '../types';
import RecentActivityWidget from '../../kinds/recentActivity.svelte';

export const recentActivityDefinition: NodeDefinition = {
  id: 'recentActivity',
  behaviors: [renderer(RecentActivityWidget)],
  span: 'sm:col-span-2'
};
