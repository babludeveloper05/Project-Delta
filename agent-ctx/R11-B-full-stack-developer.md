# R11-B — Profile Heatmap Day Detail Popover

**Agent:** full-stack-developer
**Task ID:** R11-B
**Date:** 2026-06-28
**File owned:** `src/lib/pages/ProfilePage.tsx` (ONLY this file)

## Context
Profile page has a 30-day "Streak Activity" heatmap (R10-C — reads real per-day minutes from `studyDays`). Each cell only had a hover tooltip. Task: make each cell **clickable** to open a centered modal popover showing that day's full activity breakdown (sessions, quizzes, notes edited).

## Architecture Compliance
- **Phase B** (Node + Behavior model) — pure client-side computation in a page component reading existing store data. No store changes, no API changes, no new behaviors, no PropertyPanel, no store split.
- **No speculative abstractions** — only `renderer` and `navigation` behaviors exist; no new ones.
- **No dead code** — every new symbol grep-verified to have ≥1 consumer.
- **CSS token discipline** — all colors via Tailwind token classes (`bg-primary/15 text-primary`, `bg-warning/15 text-warning`, `bg-success/15 text-success`, `bg-black/50 backdrop-blur-sm`, `text-muted-foreground italic`). Zero new `oklch(...)` literals (the 4 pre-existing ones — heatmap legend + cells — left untouched per spec).
- **One phase at a time** — feature stayed within Phase B.

## Implementation

### Imports added
- React: `useEffect`, `useRef`
- framer-motion: `AnimatePresence`
- lucide-react: `StickyNote`, `X`
- seed: `QUIZZES`, `fmtTime`
- Store destructure: added `notes`

### State / refs / effects
- `const [selectedDay, setSelectedDay] = useState<number | null>(null)` — heatmap cell index, null when closed
- `const closeBtnRef = useRef<HTMLButtonElement | null>(null)`
- `useEffect` #1: Escape key listener (adds/removes `keydown` document listener while `selectedDay !== null`)
- `useEffect` #2: Focus management — when `selectedDay` opens, focuses `closeBtnRef.current`
- Kept existing `hoveredDay` state — both interactions coexist (hover = quick glance tooltip, click = full detail popover)

### Memos (so they don't recompute on every render)
- `selectedCell = selectedDay !== null ? heatmap[selectedDay] : null`
- `daySessions` — `studySessions.filter(s => dateKey(new Date(s.completedAt)) === selectedKey)`
- `dayQuizzes` — `quizAttempts.filter(...).map(a => ({...a, title: QUIZZES.find(q => q.id === a.quizId)?.title ?? 'Untitled Quiz'}))`
- `dayNotes` — `notes.filter(n => dateKey(new Date(n.updatedAt)) === selectedKey)`
- `selectedDateLabel` — full weekday+month+day+year string for the dialog `aria-label` + header

### Heatmap cell changes
- `cursor-default` → `cursor-pointer`
- Added `role="button"`, `tabIndex={0}`, descriptive `aria-label`
- `onClick={() => setSelectedDay(i)}`
- `onKeyDown` — Enter or Space (with `preventDefault`) opens popover
- Visual indicator for open cell: `ring-2 ring-primary ring-offset-1 ring-offset-background z-10 scale-110` (replaces hover `scale-125` which is suppressed via `!isOpen` guard)
- Today's `ring-1` suppressed while cell is open (avoid double-ring)
- Tooltip suppressed while cell is open (avoid visual clash)

### Popover (centered modal overlay)
- Wrapped in `<AnimatePresence>` — animates in/out
- Backdrop: `fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm` with `onMouseDown` close handler (`e.target === e.currentTarget`)
- Dialog: `role="dialog"`, `aria-modal="true"`, `aria-label={selectedDateLabel}`, `max-w-md`
- Animations: backdrop opacity 0→1 (150ms); dialog opacity+scale 0.95→1 + y 8→0 (200ms easeOut); reversed on exit
- Content: `<GlassCard strong>` with header (date + Today badge + X close button) + scrollable body (`max-h-72 overflow-y-auto scroll-thin`)
- Body sections: Total minutes stat, then 3 sections (Sessions / Quizzes / Notes) separated by `border-b border-white/10`, each with colored icon chip (`bg-primary/15 text-primary`, `bg-warning/15 text-warning`, `bg-success/15 text-success`), uppercase heading, optional count badge, and either rows or italic muted empty-state text

### Row layouts
- Session: capitalized preset + " focus" | `<Time ts={s.completedAt} format={fmtTime} />` (time of day) | `{minutes}m`
- Quiz: title from `QUIZZES` lookup | `<Time ts={q.takenAt} format={fmtTime} />` | `{score}/{total}`
- Note: title | `<Badge variant="outline" size="sm">{n.tag}</Badge>`

## Verification

### Lint
`bun run lint` → 0 errors, 0 warnings

### Grep checks
- `rg -c "oklch\(" src/lib/pages/ProfilePage.tsx` → 4 (all pre-existing, none added)
- Symbol usage counts (every new symbol has ≥2 = declared + consumed):
  - `useEffect`: 3 | `useRef`: 2 | `AnimatePresence`: 3 | `StickyNote`: 2 | `X`: 2
  - `QUIZZES`: 2 | `fmtTime`: 3 | `selectedDay`: 8 | `closeBtnRef`: 4
  - `selectedCell`: 16 | `daySessions`: 5 | `dayQuizzes`: 5 | `dayNotes`: 5 | `selectedDateLabel`: 3

### agent-browser QA (port 81)
1. Opened app, clicked Profile nav button → h1 = "Aarav Mehta"
2. Verified 30 heatmap cells are clickable: `document.querySelectorAll("[role=button][aria-label*=\"Open day details\"]").length === 30`
3. Clicked today cell (idx 29) → dialog opened, `ariaLabel="Sunday, June 28, 2026"`, 3 sections visible, all empty-states (correct — fresh seed has no activity today)
4. Escape → dialog closed ✅
5. Clicked cell 2 (27 days ago) → dialog reopened for "Monday, June 1, 2026" (click-another-cell spec verified)
6. Escape → closed ✅
7. Clicked cell 23 (6 days ago) → "Monday, June 22, 2026" with Quiz "Probability — Bayes & Conditional 12:05 AM 5/5" + Note "Thermodynamics — Signs Physics" (matches seed q3 + n4 at -6d)
8. Clicked cell 27 (2 days ago) → "Friday, June 26, 2026" with Quiz "Rotational Dynamics — Quick Check 12:05 AM 4/5" + Note "Organic — Named Reactions Chemistry" (matches seed q1 + n2 at -2d)
9. Backdrop click (mousedown at top-left) → dialog closed ✅
10. `agent-browser errors` → empty (exit 0) throughout

### Screenshots
Saved to `/home/z/my-project/download/`:
- `r11-profile-heatmap.png` (524 KB) — heatmap with 30 cells, today outlined
- `r11-profile-day-detail.png` (371 KB) — popover open for "Monday, June 22, 2026" showing 1 quiz + 1 note section

## Notes for future agents
- The popover lives as a sibling of the inner `motion.div` container (not inside it) so it's not affected by the page's `containerVariants` stagger.
- `selectedCell` is derived from `heatmap[selectedDay]` (not stored directly) so it stays in sync with `studyDays` changes.
- The `daySessions`/`dayQuizzes`/`dayNotes` memos early-return `[]` when no cell is selected so the popover body doesn't error on stale data during exit animation (`AnimatePresence` keeps children mounted during exit).
- Backdrop uses `onMouseDown` (not `onClick`) so close fires before dialog contents blur.
- **Pre-existing R10-C behavior (not introduced by R11-B):** Seeded quiz attempts in the store's initial state are NOT credited to `studyDays` (only `recordQuizAttempt` calls credit). So a fresh user will see quizzes in the popover but "No activity recorded" for total minutes on those days. Fixing this would require either (a) crediting seeded quiz attempts to `studyDays` in the store's initial state, or (b) computing total minutes in the popover from `daySessions + dayQuizzes*5` instead of reading `studyDays[dateKey]`. Out of scope for R11-B — left the spec's "Total minutes (from `studyDays[dateKey]`)" behavior intact.
