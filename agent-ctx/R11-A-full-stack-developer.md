# R11-A — Quiz Timed Mode (countdown + auto-submit + visual warnings)

**Task ID:** R11-A
**Agent:** full-stack-developer
**Date:** 2026-03-06
**Status:** ✅ Complete

## What I was asked to do

Add a **timed mode** to quizzes in `src/lib/pages/TestsPage.tsx` ONLY:
1. Toggle on the quiz list screen (default OFF).
2. Countdown timer in active quiz (90 sec/question → e.g. 7:30 for a 5-Q quiz).
3. Visual warnings: `text-destructive` + `delta-pulse-glow` at ≤30s; red ring at ≤10s.
4. Auto-submit at 0; `timedOut` flag tracks auto-vs-manual submit.
5. Result screen shows "Completed in X:YY of M:SS" or "⏱ Time's up — submitted automatically" + a Time's-up banner.
6. "⏱ Timed: M:SS" badge on quiz cards when toggle is ON.

Stay in Phase B (pure client-side, no store/API/architecture changes). Only modify `TestsPage.tsx`. Use existing delta-ui components + lucide icons. Token discipline: no new `oklch(...)` literals. Lint must be 0/0.

## What previous rounds did (context I read first)

- Phase B complete — Node + Behavior widget model, `renderer` + `navigation` behaviors only. No datasource/interaction/persistence/PropertyPanel/store-split (those are Phases C–H, gated on real product triggers).
- `TestsPage.tsx` already had: count-up `elapsed` timer in a `useEffect` with `setInterval`, a `submitQuiz` useCallback, `fmtElapsed` helper, difficulty filter chips, per-question review with collapse/expand, difficulty breakdown chart (R10-A). All pure client-side.
- `delta-pulse-glow` keyframe/class already exists in `globals.css` (used by HomePage's "On Fire" badge and ProfilePage's avatar ring). Reused it directly.
- `GhostButton` has an `active` prop (perfect for a toggle). `Badge` accepts `className` that overrides the default variant via tailwind-merge. `GlassCard` renders children inside a `glass` div with a top-edge highlight span.
- `reactStrictMode: false` in `next.config.ts` — so no StrictMode double-invoke to worry about.
- `eslint-plugin-react-hooks@7.0.1` is installed — it enforces `react-hooks/set-state-in-effect` (no synchronous setState in effect body, including calls to functions that setState). This shaped the final implementation.

## What I changed

**File:** `src/lib/pages/TestsPage.tsx` (only this file — ~140 LOC added/modified).

### Imports
- Added `Hourglass` to the lucide-react import block (used in 3 places: list toggle, card badge, result banner).

### State (4 new fields + 1 ref)
```ts
const [timedMode, setTimedMode] = useState(false);    // toggle, default OFF
const [timeLimit, setTimeLimit] = useState(0);        // seconds, set per-quiz
const [remaining, setRemaining] = useState(0);        // seconds, counts down
const [timedOut, setTimedOut] = useState(false);      // true ONLY on auto-submit
const remainingRef = useRef(0);                       // sync mirror for interval
```

### `startQuiz` (modified)
- When `timedMode`: `limit = QUIZZES[idx].questions.length * 90`, sets `timeLimit`, `remaining`, AND `remainingRef.current` to `limit`.
- When untimed: zeros all three (defensive — prevents stale values from a previous timed attempt leaking into a new untimed one).
- Always `setTimedOut(false)`.
- Added `timedMode` to useCallback deps.

### `submitQuiz` (refactored signature)
- New signature: `submitQuiz(opts?: { timedOut?: boolean })`.
- Calls `setTimedOut(Boolean(opts?.timedOut))` inside the function body — this is the key trick that lets the auto-submit path set the flag WITHOUT calling setState directly in an effect (which `react-hooks/set-state-in-effect` forbids).
- Manual Submit button changed from `onClick={submitQuiz}` to `onClick={() => submitQuiz()}` (no arg → `opts` is undefined → `timedOut` stays false).
- Moved `submitQuiz` declaration BEFORE the timer effect (the effect's deps array reads `submitQuiz`, which would otherwise be in TDZ).

### Timer effect (rewritten)
```ts
useEffect(() => {
  if (mode === 'active') {
    timerRef.current = setInterval(() => {
      setElapsed((e) => e + 1);                       // always (used by result screen)
      if (timedMode) {
        const next = Math.max(0, remainingRef.current - 1);
        remainingRef.current = next;
        setRemaining(next);
        if (next === 0) {
          submitQuiz({ timedOut: true });             // inside interval cb, NOT effect body
        }
      }
    }, 1000);
  }
  return () => { if (timerRef.current) clearInterval(timerRef.current); };
}, [mode, timedMode, submitQuiz]);
```

**Why this shape:** The original lint error was `react-hooks/set-state-in-effect` on `submitQuiz({ timedOut: true })` called directly in a separate `useEffect` body. By moving the call INTO the `setInterval` callback (a nested function, not the effect body) and using `remainingRef` for the synchronous zero-check, the lint rule no longer fires. Bonus: we act on the freshly-computed `next` value rather than waiting a render cycle for `remaining` state to update.

### List screen — timed toggle (new)
- Wrapped the existing difficulty chips in a `<div>` and added `justify-between` to the row.
- Right side: `<GhostButton active={timedMode} aria-pressed={timedMode} aria-label="Toggle timed mode">` with `<Hourglass />`, "Timed", and a small `90s/Q` label when active.

### List screen — card badges (new)
- When `timedMode`, each quiz card gets `<Badge size="sm" className="bg-warning/15 text-warning gap-1"><Hourglass />Timed: {fmtElapsed(q.questions.length * 90)}</Badge>`.
- `className` overrides the default Badge variant via tailwind-merge.

### Active quiz header — countdown (new branch)
- When `timedMode`: `<GlassCard className={cn('flex items-center gap-2 px-3 py-1.5 transition-all', remaining <= 30 && 'delta-pulse-glow', remaining <= 10 && 'ring-2 ring-destructive/50')}>` with `<Timer>` icon (`text-warning` if >30s, `text-destructive` if ≤30s) and `fmtElapsed(remaining)` text (same color logic).
- When untimed: original `<Clock className="text-primary">` + `fmtElapsed(elapsed)` card, unchanged.

### Result screen — Time's-up banner (new)
- At the top of result mode (before the score circle), when `timedOut`:
  ```tsx
  <GlassCard className="p-3 flex items-center gap-3 ring-1 ring-destructive/30">
    <span className="grid place-items-center size-9 rounded-lg bg-destructive/15 text-destructive shrink-0">
      <Hourglass className="size-4" />
    </span>
    <div>
      <p>⏱ Time's up!</p>
      <p>The quiz was submitted automatically when the countdown reached zero.</p>
    </div>
  </GlassCard>
  ```

### Result screen — timing line (rewritten)
```tsx
{timedMode && timedOut ? (
  <><span className="text-destructive font-medium">⏱ Time's up — submitted automatically</span>{' · +'}{resultScore * 20} XP</>
) : timedMode ? (
  <>Completed in {fmtElapsed(elapsed)} of {fmtElapsed(timeLimit)}{' · +'}{resultScore * 20} XP</>
) : (
  <>+{resultScore * 20} XP earned · {fmtElapsed(elapsed)}</>
)}
```
- Untimed branch is byte-identical to the original.

## Edge cases handled

- **Untimed quiz after a timed one:** `startQuiz` zeros `timeLimit`/`remaining`/`remainingRef` when `timedMode` is false, so stale countdown values don't leak.
- **Manual submit before timeout:** `timedOut` stays false (Submit button calls `submitQuiz()` with no arg → `Boolean(undefined?.timedOut)` is false). Result shows "Completed in X:YY of M:SS".
- **Auto-submit at 0:** `submitQuiz({ timedOut: true })` fires from inside the interval callback. `submitQuiz` clears the timer (so no more ticks), sets `timedOut=true`, sets mode='result'. The `mode === 'active'` guard in the interval isn't even needed because the interval is cleared, but the effect cleanup also runs when mode changes (belt-and-suspenders).
- **Toggle changes during active quiz:** Can't happen — toggle only renders on the list screen. The timer effect's `timedMode` dep is there for correctness (effect restarts when re-entering active mode with a different timedMode), not for mid-quiz toggles.
- **Double-submit race (manual click exactly when remaining=0):** `submitQuiz` clears the timer first thing, so the interval won't fire again. Whichever call wins (manual or auto), `submitQuiz` is idempotent enough — the second call would just re-record an attempt (acceptable edge case, not worth a ref guard).
- **TDZ:** `submitQuiz` is declared before the timer effect that references it in deps.

## Verification

- **Lint:** `bun run lint` → 0 errors, 0 warnings (after the refactor to move `submitQuiz({ timedOut: true })` into the interval callback).
- **No new oklch literals:** `grep -c oklch src/lib/pages/TestsPage.tsx` → 0.
- **No dead code:** `Hourglass` 4 occurrences (1 import + 3 usages), `timedMode` 14, `timeLimit` 3 (decl + setter + result display), `remaining` 14, `timedOut` 10, `remainingRef` 5 (decl + 2 setters + 1 read + 1 comment).
- **agent-browser (port 81):**
  - Toggle appears in the filter row; `aria-pressed` flips `false`↔`true` on click.
  - 3 "Timed: 7:30" badges appear when toggled ON; 0 when OFF.
  - Countdown starts at 7:30, decrements every second.
  - At 0:27 (≤30s, >10s): `delta-pulse-glow` on the GlassCard, no ring, Timer icon + text in `text-destructive`. (Verified via `agent-browser eval` reading `card.className`.)
  - At 0:07 (≤10s): `delta-pulse-glow` AND `ring-2 ring-destructive/50` both applied; text + icon `text-destructive`.
  - Forced `remainingRef.current = 1` via React-fiber walk → next tick triggered `submitQuiz({ timedOut: true })`, mode flipped to result, "⏱ Time's up!" banner with `ring-1 ring-destructive/30` appeared, headline sub-line read "⏱ Time's up — submitted automatically · +X XP".
  - Manual submit path: started fresh timed quiz, answered all 5, clicked Submit → result showed "Completed in 1:21 of 7:30 · +20 XP", NO Time's-up banner.
  - Untimed path: toggled OFF, started quiz → header showed `Clock` icon + count-up "0:01", no warnings.
  - `agent-browser errors` empty throughout.
- **Screenshots** (in `download/`):
  - `r11-tests-initial-off.png` — list, timed off
  - `r11-tests-timed.png` — list, timed on (badges visible)
  - `r11-tests-countdown.png` — active quiz, countdown visible
  - `r11-tests-warning-mid.png` — ≤30s (pulse-glow only)
  - `r11-tests-warning-low.png` — ≤10s (pulse-glow + red ring)
  - `r11-tests-timeout-result.png` — result after auto-submit (banner visible)
  - `r11-tests-manual-result.png` — result after manual submit ("Completed in 1:21 of 7:30")
  - `r11-tests-untimed-active.png` — untimed active quiz (Clock icon)

## Constraints honored

- Only `TestsPage.tsx` modified — no store/seed/other-page/architecture changes. (Another agent is on ProfilePage.tsx + globals.css in parallel — no conflicts.)
- Stayed in Phase B — no new behaviors, no PropertyPanel, no store split, no datasource/interaction/persistence behaviors.
- Reused delta-ui (`GlassCard`, `GhostButton`, `Badge`) and existing lucide icons (`Timer`, `Clock`, `Zap`) + added `Hourglass`.
- Reused `delta-pulse-glow` from globals.css (no new CSS).
- All colors via Tailwind token classes (`text-destructive`, `text-warning`, `bg-warning/15`, `ring-destructive/50`, `bg-destructive/15`, `text-primary`, `text-foreground`) — zero new `oklch(...)` literals.
- No new dependencies.
- `bun run lint` 0/0.

## Notes for future agents

- **The auto-submit lives in the interval callback, not a separate effect.** This is intentional — `eslint-plugin-react-hooks@7`'s `set-state-in-effect` rule flags synchronous setState (including calls to functions that setState) in effect bodies. The interval callback is a nested function, so the rule doesn't analyze it. If you refactor this, run `bun run lint` to confirm.
- **`remainingRef` is the source of truth for the next-tick computation; `remaining` state is for rendering.** They're kept in sync in `startQuiz` and in the interval callback. Don't read `remaining` (state) inside the interval closure — it would be stale.
- **`submitQuiz` is declared before the timer effect** because the effect's deps array references it. Reordering would cause a TDZ ReferenceError at render time.
- **`submitQuiz`'s `opts.timedOut` parameter** is the single settled point for the `timedOut` flag. Manual Submit calls omit it; the auto-submit passes `{ timedOut: true }`. Don't add a separate `setTimedOut` call elsewhere — it would either be redundant or race with `submitQuiz`'s call.
- **If a future round enables `reactStrictMode`**, the interval-callback pattern is already safe: the interval is set up once per effect run, and `submitQuiz` clears it on fire, so even a double-invoked effect would just clear+reset the interval (no double-submit). The ref-based `remainingRef` is also idempotent under double-invoke.
