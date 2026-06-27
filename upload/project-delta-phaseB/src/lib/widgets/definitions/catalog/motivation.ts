import { renderer } from '../../behaviors';
import type { NodeDefinition } from '../types';
import MotivationWidget from '../../kinds/motivation.svelte';

export const motivationDefinition: NodeDefinition = {
  id: 'motivation',
  behaviors: [renderer(MotivationWidget)],
  span: 'sm:col-span-2 lg:col-span-2',
  cardClass: 'relative overflow-hidden'
};
