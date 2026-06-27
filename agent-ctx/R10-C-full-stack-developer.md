# Task R10-C — Persist study activity per day (`studyDays`)

**Agent:** full-stack-developer
**Phase:** B (extending existing single store — not a store split, not a datasource behavior)

## Task
Replace the synthetic 120-day activity pattern with a real, persisted
`studyDays: Record<dateStr, minutes>` field so the Profile heatmap and the
StudyCalendar widget show accurate, accumulated history.

## Files modified
1. `src/lib/store/delta.ts` — added `studyDays` field, bumped persist
   version v3→v4, added migrate fn that backfills from existing
   studySessions (real minutes) + quizAttempts (5 min each), updated
   `recordStudySession` and `recordQuizAttempt` actions.
2. `src/lib/pages/ProfilePage.tsx` — heatmap now reads `studyDays` instead
   of synthetic mulberry32 PRNG. Tooltip shows real minutes.
3. `src/lib/pages/HomePage.tsx` — `dataFor('studyCalendar')` projects
   `studyDays` into the widget's `activityByDate` map. Dropped synthetic
   120-day generator and quizAttempts overlay.
4. `src/lib/widgets/kinds/studyCalendar.tsx` — dropped `studyMinutes` /
   `quizMinutes` from `DayActivity`. Popover now shows total minutes +
   session count (no study-vs-quiz split).

## Verification
- `bun run lint`: 0 errors.
- agent-browser: opened http://localhost:81/, verified migration
  populated `studyDays` with 5 entries (one per existing quizAttempt,
  5 min each). Profile heatmap shows 5 active days. StudyCalendar shows
  the same 5 active days. Ran a Short 5m session via the StudyTimer
  (fast-ticked via setInterval override); verified `studyDays[today]`
  increased by 5 (from 5→10 because a quiz was also taken today during
  navigation, exercising both `recordQuizAttempt` and
  `recordStudySession` paths). Calendar cell for today shows
  "10 min, 1 session".
- Screenshots: `download/r10-qa-profile-real-heatmap.png`,
  `download/r10-qa-calendar-real-data.png`.

## Migration logic note (tricky)
The v3→v4 migrate backfills `studyDays` from existing persisted
`studySessions` (real `minutes` per `completedAt` day) AND `quizAttempts`
(5 min each per `takenAt` day, matching the new `recordQuizAttempt`
behavior). This preserves historical activity for existing demo users
rather than silently zeroing their heatmap. Fresh users default to
`{}` → empty heatmap (correct per spec).

## No speculative abstractions introduced
- No datasource behavior (Phase C).
- No store split (Phase G).
- No new dependencies.
- Single store file extended in place.
