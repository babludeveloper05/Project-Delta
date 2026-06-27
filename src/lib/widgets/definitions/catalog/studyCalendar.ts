'use client';

import { renderer } from '../../behaviors';
import type { NodeDefinition } from '../types';
import { StudyCalendarWidget } from '../../kinds/studyCalendar';

// Note: no `navigation` behavior — the widget has interactive prev/next
// month buttons + day hover tooltips that would create nested-<button>
// validation errors if Node.tsx wrapped the whole card in a button.
export const studyCalendar: NodeDefinition = {
  id: 'studyCalendar',
  behaviors: [
    renderer(StudyCalendarWidget),
  ],
  span: 'sm:col-span-2',
};
