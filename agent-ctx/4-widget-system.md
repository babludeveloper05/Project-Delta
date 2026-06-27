# Task 4: Widget System (Node/Behavior model) and Canvas

**Agent**: widget-system
**Status**: ✅ Complete

### What was done

Built the complete Widget system following Phase B architecture and Canvas layout infrastructure:

#### Behaviors layer (`src/lib/widgets/behaviors/index.ts`)
- `RendererBehavior` type: `{ kind: 'renderer', component: React.ComponentType<any> }`
- `NavigationBehavior` type: `{ kind: 'navigation', target: TabId, label: string }`
- `Behavior` union type
- Helper functions: `renderer()`, `navigation()`, `findBehavior()`

#### Definitions layer (`src/lib/widgets/definitions/`)
- `types.ts`: `NodeDefinition` interface with `id`, `behaviors`, `span`, `cardClass`
- `registry.ts`: `definitions` record mapping widget type → NodeDefinition
- 8 catalog files in `catalog/`:
  - `streak.ts` — renderer + navigation('analytics'), span: ''
  - `todayPlan.ts` — renderer only, span: 'sm:col-span-2 lg:col-span-2'
  - `quickStats.ts` — renderer + navigation('leaderboard'), span: 'lg:col-span-1'
  - `subjectFocus.ts` — renderer only, span: 'sm:col-span-2'
  - `recentActivity.ts` — renderer only, span: 'sm:col-span-2'
  - `weeklyGoal.ts` — renderer only, span: ''
  - `upcoming.ts` — renderer + navigation('live'), span: 'sm:col-span-2 lg:col-span-3'
  - `motivation.ts` — renderer only, span: 'lg:col-span-1'

#### Node chrome component (`src/lib/widgets/Node.tsx`)
- Looks up definition from registry by `widget.type`
- Finds renderer and navigation behaviors
- If navigation behavior exists: wraps in a clickable button with hover lift
- Renders GlassCard with `delta-component-enter` animation
- Passes `{ data, onNavigate }` to renderer component

#### Canvas system (`src/lib/canvas/`)
- `registry.ts`: `LayoutStrategy<T>` interface + `layouts` record with grid registered
- `layouts/grid.ts`: Grid layout — `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4`, sorted by y then x
- `Canvas.tsx`: Generic layout container component — looks up strategy, renders ordered items with per-item classes

#### Widget kind renderers (`src/lib/widgets/kinds/`)
8 components, each 'use client', receiving `{ data, onNavigate }`:
- `streak.tsx`: Flame icon with delta-flame animation, streak count, 14-bar sparkline, Century Club progress
- `todayPlan.tsx`: Plan item list with time, color dot, title, subject badge
- `quickStats.tsx`: XP display, rank progress bar, "+320 today" badge
- `subjectFocus.tsx`: Per-subject progress bars with inline oklch colors, glyph, name, View syllabus link
- `recentActivity.tsx`: Activity list with type-specific icons, title, subject, relative time
- `weeklyGoal.tsx`: Hours/minutes display, progress bar toward goal, remaining time
- `upcoming.tsx`: Live session or next upcoming, LIVE pulse dot, color bar, Join/Remind CTA
- `motivation.tsx`: Quote display with Quote icon, "View achievements" button

### Bug fix
- Fixed pre-existing `IconButton.tsx` — `children` was not destructured from props, causing runtime ReferenceError

### Files created
- `src/lib/widgets/behaviors/index.ts`
- `src/lib/widgets/definitions/types.ts`
- `src/lib/widgets/definitions/registry.ts`
- `src/lib/widgets/definitions/catalog/streak.ts`
- `src/lib/widgets/definitions/catalog/todayPlan.ts`
- `src/lib/widgets/definitions/catalog/quickStats.ts`
- `src/lib/widgets/definitions/catalog/subjectFocus.ts`
- `src/lib/widgets/definitions/catalog/recentActivity.ts`
- `src/lib/widgets/definitions/catalog/weeklyGoal.ts`
- `src/lib/widgets/definitions/catalog/upcoming.ts`
- `src/lib/widgets/definitions/catalog/motivation.ts`
- `src/lib/widgets/Node.tsx`
- `src/lib/widgets/kinds/streak.tsx`
- `src/lib/widgets/kinds/todayPlan.tsx`
- `src/lib/widgets/kinds/quickStats.tsx`
- `src/lib/widgets/kinds/subjectFocus.tsx`
- `src/lib/widgets/kinds/recentActivity.tsx`
- `src/lib/widgets/kinds/weeklyGoal.tsx`
- `src/lib/widgets/kinds/upcoming.tsx`
- `src/lib/widgets/kinds/motivation.tsx`
- `src/lib/canvas/registry.ts`
- `src/lib/canvas/layouts/grid.ts`
- `src/lib/canvas/Canvas.tsx`

### Files modified
- `src/lib/delta-ui/IconButton.tsx` — fixed missing `children` destructure
