import { renderer, navigation } from '../../behaviors';
import type { NodeDefinition } from '../types';
import UpcomingWidget from '../../kinds/upcoming.svelte';

export const upcomingDefinition: NodeDefinition = {
  id: 'upcoming',
  behaviors: [renderer(UpcomingWidget), navigation('live', 'Open Live page')],
  span: 'sm:col-span-2 lg:col-span-2',
  cardClass: 'relative overflow-hidden'
};
