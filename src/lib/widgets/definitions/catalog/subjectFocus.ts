'use client';

import { renderer } from '../../behaviors';
import type { NodeDefinition } from '../types';
import { SubjectFocusWidget } from '../../kinds/subjectFocus';

export const subjectFocus: NodeDefinition = {
  id: 'subjectFocus',
  behaviors: [
    renderer(SubjectFocusWidget),
  ],
  span: 'sm:col-span-2',
};
