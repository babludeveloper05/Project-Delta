# R10-B — Notes Editor Live Stats + Reading Time

**Task ID:** R10-B
**Agent:** full-stack-developer
**Date:** 2026-06-28
**Status:** ✅ Complete

## What I was asked to do

Add a live statistics bar to the Notes editor in `/home/z/my-project/src/lib/pages/NotesPage.tsx` ONLY. The bar must show, updating live as the user types:

1. **Word count** — split on whitespace, filter empty.
2. **Character count** — total characters.
3. **Reading time** — `Math.max(1, Math.round(wordCount / 200))` minutes, formatted "X min read". Minimum 1, never 0.
4. **Last saved indicator** — "Saved · X ago" using `fmtRelative(note.updatedAt)` (reuse the existing formatter from `src/lib/data/seed.ts`).

Constraints: only modify `NotesPage.tsx`; no new dependencies; use existing delta-ui components; pure client-side; responsive; animate the word-count number subtly. Run lint (0 errors) and take a screenshot via agent-browser.

## What previous rounds did (context I read first)

- Phase B is complete — Node + Behavior widget model, 12 pages, single store, single API client. See `worklog.md` and `Project Delta — Target Architecture.md`.
- The pre-existing `NoteEditor` was already keyed on `activeNote.id` and used a `commitEdit` callback that writes through `upsertNote` with `updatedAt = Date.now()`. It already had a small `wordCount` derivation and a top-row word-count + Saving/Saved indicator at `text-[0.65rem]`.
- `fmtRelative` already exists at `src/lib/data/seed.ts:859` — returns "just now" / "N min ago" / "N hr ago" / "N d ago" (supports future times).
- `useAnimatedNumber` already exists at `src/hooks/use-animated-number.ts` — SSR-safe count-up animation with easeOutCubic; animates from previous value on target change; no jump to 0 between target changes.
- `cn`, `Check`, `Loader2` were already imported and used in the file.

## What I changed

**File:** `src/lib/pages/NotesPage.tsx` (39 insertions, 21 deletions — net +18 lines).

1. **Import added:** `useAnimatedNumber` from `@/hooks/use-animated-number`.
2. **Derived state in `NoteEditor`:**
   - `charCount = body.length`
   - `readingTime = Math.max(1, Math.round(wordCount / 200))`
   - `animatedWordCount = useAnimatedNumber(wordCount, 400)` — drives the displayed number, smooth count-up on every keystroke.
3. **5-second tick interval** (new `useEffect`): bumps a dummy `useState` counter to force re-render so `fmtRelative(note.updatedAt)` stays fresh after the user stops typing. Cleaned up on unmount.
4. **Removed the old top-of-editor word-count + Saving/Saved indicator** (consolidated into the new bottom bar to avoid duplication). Top row now keeps only tag chips + Pin/Delete.
5. **New stats bar** at the bottom of the editor `GlassCard`, just below the textarea:
   - Container: `flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground pt-2 border-t border-border/50`
   - Contents: `N words · N chars · N min read · Saved · <relative>`
   - When `saveStatus === 'saving'`: spinner + "Saving…"
   - Otherwise: `<Check className="size-2.5 text-success" />` + `Saved · {fmtRelative(note.updatedAt)}`
   - Decorative `·` separators wrapped as `<span aria-hidden="true" className="opacity-50">·</span>` to hide from screen readers.
   - `whitespace-nowrap` on multi-word stats so they don't break mid-phrase on narrow viewports.
   - `tabular-nums` everywhere for stable digit widths.
   - `flex-wrap` + `gap-y-1` handles mobile gracefully.

## Edge cases handled

- **Empty body:** 0 words · 0 chars · 1 min read · Saved · just now (reading time clamped to 1 per the explicit "never 0" rule in the spec).
- **Note switch:** `key={activeNote.id}` remounts `NoteEditor`; `useAnimatedNumber` animates from 0 → wordCount on the new note (count-up effect).
- **Live typing:** `body` state updates on every keystroke; `wordCount` / `charCount` / `readingTime` recompute; `animatedWordCount` eases to the new target.
- **Stale "Saved · X ago":** 5 s tick keeps the relative string fresh; while typing the indicator reads "Saved · just now" (since `note.updatedAt` is refreshed on every `commitEdit`), then ages naturally after the user stops.
- **Idle state on first mount:** `saveStatus === 'idle'` shows "Saved · {fmtRelative(note.updatedAt)}" using the note's actual last-saved time, which is correct for an existing note opened from the list.

## Verification

- **Lint:** `bun run lint` — clean (0 errors, 0 warnings).
- **Compile:** Dev server compiles cleanly (`✓ Compiled in 4s`); no `⨯` errors in dev.log.
- **Visual QA (agent-browser):** Navigated Home → Notes → opened "Rotational Dynamics — Key Formulas" → appended text via `keyboard type`. Stats bar updated live:
  - Before typing: `35 words · 158 chars · 1 min read · Saved · 5 hr ago`
  - After typing: `52 words · 266 chars · 1 min read · Saved · just now`
- **Screenshot:** `/home/z/my-project/download/r10-qa-notes-stats.png` (951 KB). VLM-verified: confirms exact text "52 words · 266 chars · 1 min read · Saved · just now" displays cleanly in a slim bar below the textarea.
- **Architecture Rule 4 (grep-verify):** `rg "oklch\(" src/lib/pages/NotesPage.tsx` → no matches (no new oklch literals; all styling uses Tailwind tokens like `text-muted-foreground`, `text-success`, `border-border/50`, `opacity-50`).
- **Architecture Rule 2 (no dead code):** All removed code was replaced; `Check`, `Loader2`, `cn`, `fmtRelative` are all still used in the file.
- **Constraint check:** Only `NotesPage.tsx` modified (confirmed via `git diff --stat`). No new dependencies. Pure client-side. Responsive (`flex flex-wrap` + `whitespace-nowrap`).

## Files touched

- `src/lib/pages/NotesPage.tsx` — only this file.
- `worklog.md` — appended R10-B section (do-not-overwrite protocol).
- `download/r10-qa-notes-stats.png` — QA screenshot.
- `agent-ctx/R10-B-full-stack-developer.md` — this work record.

## Notes for future agents

- The `useAnimatedNumber` hook animates from 0 on initial mount. Because `NoteEditor` is keyed on `activeNote.id`, every note switch triggers a fresh count-up animation. This is intentional and looks nice; if a future agent finds it distracting, consider seeding `useAnimatedNumber` with the initial target on mount.
- The 5 s tick interval is per-`NoteEditor`-mount. Since only one `NoteEditor` is mounted at a time, this is fine. If the editor ever appears in a list (multiple instances), revisit the tick cadence to avoid N timers.
- The "Saved · just now" wording during active typing is correct behavior — `note.updatedAt` is genuinely "just now" because `commitEdit` writes `Date.now()` on every keystroke. There is no debounce; the previous round chose immediate save. If a future round adds debounced autosave, the indicator will need to track "last committed save" separately from "last keystroke".
