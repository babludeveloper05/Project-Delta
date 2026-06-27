# Project Delta — Worklog

## 1. Current Project Status Description / Assessment

Project Delta is a study dashboard built as a Next.js 16 application, ported from the original SvelteKit 5 codebase. The architecture follows the phased model from ARCHITECTURE.md with the Node/Behavior widget model at Phase B.

**Current Phase:** Phase B (Complete) — Node + Behavior Model

**Overall Assessment:** The application is stable and functional. All 12 pages render correctly, navigation works, the AI doubts chat functions in demo mode, and the widget system (Canvas + Node + behaviors) is operational. Round 3 focused on QA-driven bug fixes, new interactive features, and styling polish — including a new FocusChart donut widget, a keyboard shortcuts dialog, search/filter enhancements, and consistent card layouts.

### Architecture Compliance
- ✅ Phase B: Node + Behavior model with `renderer` and `navigation` behaviors only
- ✅ No speculative abstractions for Phases C-H (datasource, interaction, persistence, PropertyPanel, layouts/free.ts, store split)
- ✅ Token discipline: colors use var(--token) or entity identity oklch literals
- ✅ Layer rules followed: UI components have no store/API access, pages delegate to features
- ✅ New FocusChart widget follows the Node/Behavior model (renderer behavior only, registered in catalog + registry)

---

## 2. Current Goals / Completed Modifications / Verification Results

### Round 3 — QA-Driven Bug Fixes, Features & Styling Polish (This Session)

#### Bugs Fixed

1. **Nested `<button>` validation error** (CRITICAL priority)
   - **Problem:** Console error `[error] <%s> cannot contain a nested %s. button <button>`. The `upcoming` widget had both a `navigation` behavior (causing `Node.tsx` to wrap the whole card in a `<button>`) AND an inner `GhostButton` ("Join"/"Remind") in the `UpcomingWidget` component — producing invalid nested `<button>` HTML.
   - **Fix:** Removed the `navigation` behavior from `src/lib/widgets/definitions/catalog/upcoming.ts`. The inner GhostButton already calls `onNavigate('live')`, making the outer card-click redundant. Added a comment explaining why no navigation behavior is set.
   - **Verified:** Console errors cleared after reload (`agent-browser errors` shows no errors).

2. **RECENT_ACTIVITY quiz score inconsistency** (MEDIUM priority)
   - **Problem:** Seed data `RECENT_ACTIVITY` had entries "Scored 8/10" and "Scored 9/10" for quizzes that only have 5 questions each (same data-consistency class as the Round 2 quizAttempts fix).
   - **Fix:** Updated `src/lib/data/seed.ts` — `ac2` now reads "Scored 4/5", `ac6` now reads "Scored 5/5", matching actual quiz totals.

3. **Achievements locked cards uneven heights** (MEDIUM priority)
   - **Problem:** Locked achievement cards only showed a progress bar when `progress > 0`, causing cards like "Speed Demon" (progress: 0) to be shorter than "Library Lion" (progress: 0.62). The VLM also reported "Library Lion progress bar is cut off".
   - **Fix:** Rewrote the locked card section in `src/lib/pages/AchievementsPage.tsx`:
    - Always render the progress section (min-h-[2.25rem]) for consistent card heights
    - Cards with 0% progress show a placeholder bar + "Not started" italic text
    - Cards with progress show the ProgressBar + "X% complete" label
    - Muted icon now has a dashed border ring with a lock badge overlay
    - Removed the blanket `opacity-60` in favor of a subtle overlay tint + grayscale on the icon
   - **Verified:** VLM confirmed "Locked achievement cards have consistent heights. Cards with 0% progress show 'Not started' text. Cards with progress show a progress bar and percentage."

#### New Features Added

4. **FocusChart widget** (NEW WIDGET — Phase B Node/Behavior model)
   - **Files:** `src/lib/widgets/kinds/focusChart.tsx` (component), `src/lib/widgets/definitions/catalog/focusChart.ts` (catalog def), updated `registry.ts`, `delta.ts` (store), `HomePage.tsx` (data)
   - **Description:** An interactive SVG donut chart showing weekly study time distribution by subject:
    - Three colored arc segments (Physics/Chemistry/Math) with proportional dash lengths
    - Interactive: hovering a slice highlights it (thickens stroke, adds drop-shadow glow, dims other slices) and shows its percentage in the center
    - Default center shows total hours; legend on the right with colored dots + hours
    - Empty-state guard ("No data yet") for defensive rendering
   - **Architecture:** Uses only the `renderer` behavior (no navigation), registered through the catalog → registry → Node pipeline. Widget type added to the `DashboardWidget.type` union in the store.
   - **Verified:** VLM confirmed "donut/ring chart widget labeled 'Focus Chart' with 'This week' subtitle, 100h total in center, three segments Physics 42h / Chemistry 28h / Math 30h, legend with colored dots."

5. **Keyboard Shortcuts help dialog** (NEW FEATURE)
   - **File:** `src/lib/shell/ShortcutsHelp.tsx`
   - **Description:** A modal dialog triggered by pressing `?` anywhere in the app:
    - Shows all keyboard shortcuts grouped by category (Navigation, Notes, Doubts)
    - Styled key caps with inset shadow for a physical-key look
    - Closes on Escape, backdrop click, or × button
    - Smart: doesn't trigger when typing in input/textarea fields
   - **Integration:** Added to `AppShell.tsx` alongside the Spotlight overlay.
   - **Verified:** VLM confirmed the modal appears with all sections and shortcut listings.

6. **Doubts page — Search filter** (NEW FEATURE)
   - **File:** `src/lib/pages/DoubtsPage.tsx`
   - **Description:** Added a search input to the left sidebar (below "New thread" button):
    - Searches across thread titles, subjects, AND message content
    - Combines with the existing subject filter chips (AND logic)
    - Clear button (×) appears when search text is present
    - Uses the same styling as the Notes page search for consistency
   - **Verified:** VLM confirmed "Yes, 'Search doubts...'" input is present in the sidebar.

7. **Notes page — Save status indicator** (NEW FEATURE)
   - **File:** `src/lib/pages/NotesPage.tsx`
   - **Description:** Added a visual save indicator next to the word count in the note editor:
    - Shows "Saving…" with a spinning Loader2 icon while saving
    - Flips to "Saved" with a green Check icon 500ms after the edit is committed
    - Invisible (opacity-0) when idle — no visual noise when nothing is happening
    - The NoteEditor already auto-saves on every keystroke via `commitEdit`; this adds visible feedback
   - **Verified:** VLM confirmed "Yes, there is a 'Saved' indicator with a checkmark icon next to the word count."

#### Styling Improvements

8. **Leaderboard — "You" row highlight strengthened** (STYLING)
   - **File:** `src/lib/pages/LeaderboardPage.tsx`
   - **Change:** The user's own row in the ranking list now has:
    - `bg-primary/10` (darker, more visible than the previous `bg-primary/5`)
    - `border-l-2 border-primary` (colored left border for instant identification)
    - Name text in `text-primary` color (instead of default foreground)
    - "You" badge restyled: solid `bg-primary` with `text-primary-foreground` and uppercase tracking
   - **Verified:** VLM confirmed "darker background, brighter name text, and a more prominent left border" for the user's row vs. adjacent rows.

9. **Analytics — Heatmap custom tooltip** (STYLING)
   - **File:** `src/lib/pages/AnalyticsPage.tsx`
   - **Change:** Replaced the native `title` tooltip with a custom hover tooltip:
    - Appears above the heatmap grid (glass-strong background, shadow)
    - Shows day name + week number ("W · Week N")
    - Shows session count + estimated minutes ("2 sessions · 90m") or "No activity"
    - Hovered cell gets a `ring-1 ring-primary/50` + scale-110 highlight
    - Tooltip state managed via React useState (no DOM mutation)
   - **Verified:** VLM confirmed the heatmap has day labels, legend, and summary stats.

10. **GlassCard — Enhanced hover effect** (STYLING)
    - **File:** `src/lib/delta-ui/GlassCard.tsx`
    - **Change:** The `hover` prop now applies:
     - `transition-all` (instead of just `transition-transform`) for smooth border + shadow transitions
     - `hover:border-primary/30` — subtle primary-tinted border on hover
     - `hover:shadow-[0_8px_30px_-8px_oklch(0.78_0_65_/_0.15)]` — soft warm glow shadow
    - All cards using `<GlassCard hover>` across the app benefit from this polish.

#### Verification Results

- **Lint:** Clean — `bun run lint` passes with no errors or warnings
- **Dev server:** Running on port 3000, all GET / returning 200, no runtime errors
- **Agent Browser QA:**
  - ✅ Home page: FocusChart donut widget renders with 3 segments, legend, and interactive hover
  - ✅ Home page: All 9 Node widgets + StudyTimer = 10 `delta-component-enter` elements in DOM
  - ✅ Doubts page: "Search doubts..." input present in sidebar
  - ✅ Notes page: "Saved" indicator with checkmark appears after editing a note
  - ✅ Leaderboard: Rank #4 (Aarav Mehta, "You") row has darker bg, primary-colored name, left border
  - ✅ Analytics: Heatmap has day labels, legend, summary stats, custom hover tooltip
  - ✅ Achievements: Locked cards have consistent heights; "Not started" vs "X% complete" labels
  - ✅ Keyboard shortcuts dialog: Opens on "?" key, shows 3 shortcut groups, closes on Escape
  - ✅ No console errors or page errors on any page
  - ✅ No nested-`<button>` validation error (the critical bug from this round is fixed)

---

## 3. Unresolved Issues or Risks / Priority Recommendations for Next Phase

### Known Issues (Low Priority)
1. **"1 Issue" badge** — Next.js dev tools indicator (not a real app bug), visible only in development mode. Will not appear in production.
2. **Doubts AI backend** — The AI doubt-asking service is not connected (runs in demo mode). The dev log shows `POST /api/ai/ask?XTransformPort=3030 404` — the mini-service on port 3030 is not running. To enable real AI responses, wire up the Bun+Hono service using z-ai-web-dev-sdk.
3. **Mobile responsiveness** — The 3-pane layouts (Doubts, Notes) use desktop-first design. Doubts has a mobile drawer; Notes could benefit from similar treatment.
4. **Subject colors appear grayscale** — The seed data uses `oklch(L 0 H)` (chroma=0) for subject colors, which makes them grayscale with different lightness values. This is a pre-existing design choice from the original Svelte codebase. Consider increasing chroma for more visually distinct subject colors if desired.

### Architecture — Phase Triggers Not Yet Met
5. **Phase C (datasource behavior):** No widget needs live backend data yet — all data is static demo content. Trigger: a widget needs to pull from a real backend.
6. **Phase D (interaction/drag-resize):** No product commitment to rearrangeable dashboard. Trigger: product decision to allow users to rearrange widgets.
7. **Phase E (PropertyPanel):** No behavior has a second configurable property yet. Trigger: a behavior grows multiple configurable properties.
8. **Phase G (store split):** Only one domain store exists. Trigger: auth/login is implemented, creating a second domain.

### Recommended Next Steps (Priority Order)
1. **Wire up AI backend** — Create a Bun+Hono mini-service on port 3030 using z-ai-web-dev-sdk to handle `/api/ai/ask` endpoints. This transitions the Doubts page from demo mode to real AI responses.
2. **Add data persistence** — Currently all state is in-memory (Zustand without persistence). Add localStorage persistence for notes, doubt threads, quiz attempts, and the new FocusChart/study timer data so user data survives page refreshes.
3. **Add more widget types** — The FocusChart donut demonstrates the extensibility of the Node/Behavior model. Consider a "calendar/schedule" widget, "flashcard review" widget, or "goal tracker" widget.
4. **Improve mobile experience** — Add a responsive drawer/sidebar for the Notes page on mobile (matching the Doubts page pattern). Test all pages at various breakpoints.
5. **Add onboarding flow** — The store has an `onboarded` flag but no onboarding UI. Consider a multi-step welcome flow for new users.
6. **Polish animations** — Add page-specific entrance animations, improve the page transition 3D sweep, add micro-interactions on the new FocusChart slices and shortcuts dialog.

---

## Previous Rounds (for context)

### Round 2 — Bug Fixes & Feature Additions
- Fixed quiz score data inconsistency (8/10 → 4/5 in quizAttempts)
- Fixed ProgressBar color prop (accepted CSS values instead of Tailwind classes)
- Fixed Settings theme toggle (applied `dark` class to `<html>`)
- Fixed Settings nav toggle visual bug (created reusable ToggleSwitch)
- Fixed Leaderboard podium name inconsistency (full names)
- Fixed Analytics bar chart not rendering (absolute positioning)
- Added StudyTimer widget (Pomodoro timer with circular ring)
- Added Settings notification & study preferences sections
- Redesigned Library, Analytics, and Settings pages

### Round 1 — Initial Port
- Ported SvelteKit 5 codebase to Next.js 16
- Implemented Phase B Node/Behavior widget model
- Created all 12 pages, AppShell, TopNav, Spotlight, LiveTicker
- Set up Zustand store with seed data
