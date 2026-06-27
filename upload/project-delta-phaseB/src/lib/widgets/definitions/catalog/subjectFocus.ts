import { renderer } from '../../behaviors';
import type { NodeDefinition } from '../types';
import SubjectFocusWidget from '../../kinds/subjectFocus.svelte';

export const subjectFocusDefinition: NodeDefinition = {
  id: 'subjectFocus',
  behaviors: [renderer(SubjectFocusWidget)],
  span: 'sm:col-span-2'
};
