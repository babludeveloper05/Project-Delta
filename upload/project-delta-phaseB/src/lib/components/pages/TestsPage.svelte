<script lang="ts">
  // Project Delta — TestsPage
  // Ported from React/Next.js to Svelte 5 runes.

  import { delta } from '$lib/store/delta.svelte';
  import { QUIZZES, type Quiz } from '$lib/data/seed';
  import { tint } from '$lib/utils';
  import { enter, fade } from '$lib/motion';
  import GlassCard from '$lib/components/ui/GlassCard.svelte';
  import SectionTitle from '$lib/components/ui/SectionTitle.svelte';
  import PrimaryButton from '$lib/components/ui/PrimaryButton.svelte';
  import GhostButton from '$lib/components/ui/GhostButton.svelte';
  import ProgressBar from '$lib/components/ui/ProgressBar.svelte';
  import {
    FileQuestion,
    Clock,
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    XCircle,
    Award,
    RotateCcw,
    Trophy,
    ListChecks
  } from '@lucide/svelte';

  type Mode = 'list' | 'active' | 'result';

  // Subject → OKLCH accent (matches NotesPage / DoubtsPage color map).
  const SUBJECT_COLORS: Record<string, string> = {
    Physics: 'oklch(0.78 0 65)',
    Chemistry: 'oklch(0.72 0 160)',
    Math: 'oklch(0.8 0 300)',
    General: 'oklch(0.7 0 35)'
  };

  const DIFFICULTY_COLORS: Record<string, string> = {
    Foundation: 'oklch(0.72 0 160)',
    Intermediate: 'oklch(0.8 0 75)',
    Advanced: 'oklch(0.7 0 25)'
  };

  function subjectColor(s: string): string {
    return SUBJECT_COLORS[s] ?? 'oklch(0.7 0 35)';
  }
  function difficultyColor(d: string): string {
    return DIFFICULTY_COLORS[d] ?? 'oklch(0.78 0 65)';
  }

  // Shared chip class — the Svelte Badge only exposes `variant`, not a dynamic
  // `color` prop, so we render subject/difficulty chips as plain styled spans
  // (same precedent as NotesPage tag-chips and DoubtsPage subject chips).
  const CHIP_CLASS =
    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider';

  // ----- Page state -----
  let mode = $state<Mode>('list');
  let activeQuiz = $state<Quiz | null>(null);
  let answers = $state<(number | null)[]>([]);
  let currentIdx = $state(0);
  let elapsed = $state(0); // seconds

  // Timer — only ticks while a quiz is active. Self-cleans on mode change.
  $effect(() => {
    if (mode !== 'active') return;
    const id = setInterval(() => {
      elapsed += 1;
    }, 1000);
    return () => clearInterval(id);
  });

  function startQuiz(q: Quiz) {
    activeQuiz = q;
    answers = Array(q.questions.length).fill(null);
    currentIdx = 0;
    elapsed = 0;
    mode = 'active';
  }

  function selectAnswer(qIdx: number, optIdx: number) {
    // Svelte 5's $state proxy makes index assignment reactive.
    answers[qIdx] = optIdx;
  }

  function submit() {
    if (!activeQuiz) return;
    delta.recordQuizAttempt({
      quizId: activeQuiz.id,
      score,
      total: activeQuiz.questions.length,
      takenAt: Date.now()
    });
    delta.addXp(score * 20);
    mode = 'result';
  }

  function retake() {
    if (!activeQuiz) return;
    answers = Array(activeQuiz.questions.length).fill(null);
    currentIdx = 0;
    elapsed = 0;
    mode = 'active';
  }

  function backToList() {
    mode = 'list';
    activeQuiz = null;
    answers = [];
    currentIdx = 0;
    elapsed = 0;
  }

  // ----- Derived values -----
  const score = $derived.by(() => {
    if (!activeQuiz) return 0;
    return activeQuiz.questions.reduce(
      (acc, q, i) => acc + (answers[i] === q.correctIndex ? 1 : 0),
      0
    );
  });

  // Best score per quiz, computed from delta.quizAttempts (matches the React
  // useMemo pattern; we do NOT use the static Quiz.bestScore seed field).
  const bestScoreByQuiz = $derived.by(() => {
    const map = new Map<string, number>();
    for (const a of delta.quizAttempts) {
      const prev = map.get(a.quizId) ?? 0;
      map.set(a.quizId, Math.max(prev, a.score));
    }
    return map;
  });

  function attemptsFor(quizId: string): number {
    return delta.quizAttempts.filter((a) => a.quizId === quizId).length;
  }

  function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }

  // ----- Active-mode derived values -----
  const activeTotal = $derived(activeQuiz?.questions.length ?? 0);
  const activeQuestion = $derived(activeQuiz ? activeQuiz.questions[currentIdx] : null);
  const activeSubjColor = $derived(activeQuiz ? subjectColor(activeQuiz.subject) : 'oklch(0.78 0 65)');
  const activeAnsweredCount = $derived(answers.filter((a) => a !== null).length);
  const activeIsLast = $derived(currentIdx === activeTotal - 1);
  const activeCanSubmit = $derived(activeAnsweredCount === activeTotal);

  // ----- Result-mode derived values -----
  const resultPct = $derived(activeQuiz && activeTotal > 0 ? score / activeTotal : 0);
  const resultRingColor = $derived(
    resultPct >= 0.7 ? 'oklch(0.72 0 160)' : resultPct >= 0.4 ? 'oklch(0.8 0 75)' : 'oklch(0.7 0 25)'
  );
  const resultVerdict = $derived(
    resultPct >= 0.7 ? 'Excellent!' : resultPct >= 0.4 ? 'Good effort' : 'Keep practising'
  );

  // ----- Score-circle SVG math + entrance animation -----
  // The React source animated strokeDashoffset via framer-motion's motion.circle.
  // Svelte equivalent: a $state flag toggled on a rAF after entering result mode,
  // driving a CSS transition on stroke-dashoffset.
  const SCORE_RADIUS = 52;
  const SCORE_CIRC = 2 * Math.PI * SCORE_RADIUS;
  let scoreAnimStarted = $state(false);
  $effect(() => {
    if (mode !== 'result') return;
    scoreAnimStarted = false;
    const id = requestAnimationFrame(() => {
      scoreAnimStarted = true;
    });
    return () => cancelAnimationFrame(id);
  });
  const scoreCircleOffset = $derived(
    scoreAnimStarted ? SCORE_CIRC * (1 - resultPct) : SCORE_CIRC
  );
</script>

<!-- PageShell equivalent -->
<div class="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
  <!-- Header -->
  <div in:enter={{ delay: 0 }}>
    <SectionTitle title="Tests" subtitle="Self-assess with adaptive quizzes">
      {#snippet icon()}
        <FileQuestion class="size-5" />
      {/snippet}
      {#snippet right()}
        <span
          class={CHIP_CLASS}
          style="background: {tint('oklch(0.78 0 65)', 0.13)}; color: oklch(0.78 0 65);"
        >
          <ListChecks class="size-3" />
          {QUIZZES.length} quizzes
        </span>
      {/snippet}
    </SectionTitle>
  </div>

  <!-- Mode content (keyed so each mode re-animates on switch, replacing
       framer-motion's AnimatePresence mode="wait") -->
  {#key mode}
    <div in:enter={{ delay: 0.05, y: 12 }}>
      {#if mode === 'list'}
        <!-- ====================== LIST MODE ====================== -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {#each QUIZZES as q, i (q.id)}
            {@const subjColor = subjectColor(q.subject)}
            {@const diffColor = difficultyColor(q.difficulty)}
            {@const best = bestScoreByQuiz.get(q.id)}
            {@const attempts = attemptsFor(q.id)}
            <div class="h-full" in:enter={{ delay: 0.1 + Math.min(i, 8) * 0.04 }}>
              <GlassCard class="p-5 flex flex-col gap-3 h-full" hover>
                <!-- Title + subject/difficulty chips + subject icon -->
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <h3 class="text-sm font-semibold text-foreground line-clamp-2">{q.title}</h3>
                    <div class="flex items-center gap-1.5 mt-1.5">
                      <span
                        class={CHIP_CLASS}
                        style="background: {tint(subjColor, 0.13)}; color: {subjColor};"
                      >
                        {q.subject}
                      </span>
                      <span
                        class={CHIP_CLASS}
                        style="background: {tint(diffColor, 0.13)}; color: {diffColor};"
                      >
                        {q.difficulty}
                      </span>
                    </div>
                  </div>
                  <span
                    class="grid place-items-center size-10 rounded-xl shrink-0"
                    style="background: {tint(subjColor, 0.13)}; color: {subjColor};"
                  >
                    <FileQuestion class="size-5" />
                  </span>
                </div>

                <!-- Question count + attempt count -->
                <div class="flex items-center gap-3 text-[11px] text-muted-foreground">
                  <span>{q.questions.length} questions</span>
                  <span>·</span>
                  <span>{attempts} {attempts === 1 ? 'attempt' : 'attempts'}</span>
                </div>

                <!-- Best score / CTA -->
                <div class="mt-auto">
                  {#if best !== undefined}
                    <div class="mb-3">
                      <div class="flex items-center justify-between text-[11px] text-muted-foreground mb-1">
                        <span>Best score</span>
                        <span class="font-semibold text-foreground">
                          {best}/{q.questions.length} ({Math.round((best / q.questions.length) * 100)}%)
                        </span>
                      </div>
                      <ProgressBar value={best / q.questions.length} color={subjColor} />
                    </div>
                  {:else}
                    <div class="mb-3 text-[11px] text-muted-foreground italic">Not attempted yet</div>
                  {/if}
                  <PrimaryButton onclick={() => startQuiz(q)} class="w-full">
                    {best !== undefined ? 'Retake quiz' : 'Start quiz'}
                  </PrimaryButton>
                </div>
              </GlassCard>
            </div>
          {/each}
        </div>
      {:else if mode === 'active' && activeQuiz}
        <!-- ====================== ACTIVE MODE ====================== -->
        <GlassCard class="overflow-hidden" hover={false}>
          <!-- Top bar: title + subject + question counter + timer + quit -->
          <div class="flex items-center gap-3 px-5 py-3.5 border-b border-border bg-white/[0.02]">
            <div class="min-w-0 flex-1">
              <h3 class="text-sm font-semibold text-foreground line-clamp-1">{activeQuiz.title}</h3>
              <div class="flex items-center gap-2 mt-0.5">
                <span
                  class={CHIP_CLASS}
                  style="background: {tint(activeSubjColor, 0.13)}; color: {activeSubjColor};"
                >
                  {activeQuiz.subject}
                </span>
                <span class="text-[11px] text-muted-foreground">
                  Question {currentIdx + 1} of {activeTotal}
                </span>
              </div>
            </div>
            <div class="flex items-center gap-2 text-xs text-muted-foreground font-mono">
              <Clock class="size-3.5" />
              <span>{formatTime(elapsed)}</span>
            </div>
            <GhostButton onclick={backToList}>Quit</GhostButton>
          </div>

          <!-- Progress bar + answered/left counters -->
          <div class="px-5 pt-3">
            <ProgressBar value={(currentIdx + 1) / activeTotal} color={activeSubjColor} />
            <div class="flex justify-between mt-1.5 text-[10px] text-muted-foreground">
              <span>{activeAnsweredCount} answered</span>
              <span>{activeTotal - activeAnsweredCount} left</span>
            </div>
          </div>

          <!-- Question (keyed by currentIdx to re-animate on navigation,
               replacing framer-motion's AnimatePresence mode="wait" keyed by q.id) -->
          <div class="px-5 py-6">
            {#if activeQuestion}
              {#key activeQuestion.id}
                <div in:fade={{ duration: 200 }}>
                  <div class="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">
                    Q{currentIdx + 1} · {activeQuestion.subject}
                  </div>
                  <p class="text-base sm:text-lg font-medium text-foreground leading-snug mb-5">
                    {activeQuestion.prompt}
                  </p>

                  <div class="grid gap-2.5">
                    {#each activeQuestion.options as opt, i (i)}
                      {@const selected = answers[currentIdx] === i}
                      <button
                        type="button"
                        onclick={() => selectAnswer(currentIdx, i)}
                        class={`flex items-start gap-3 rounded-xl border px-4 py-3 text-left transition-all delta-focusable ${selected ? 'bg-primary/10 border-primary/40' : 'bg-white/[0.02] border-border hover:bg-white/5 hover:border-primary/20'}`}
                      >
                        <span
                          class={`grid place-items-center size-6 rounded-full text-xs font-semibold shrink-0 mt-0.5 ${selected ? 'bg-primary text-primary-foreground' : 'bg-white/5 text-muted-foreground'}`}
                        >
                          {String.fromCharCode(65 + i)}
                        </span>
                        <span class="text-sm text-foreground leading-relaxed">{opt}</span>
                      </button>
                    {/each}
                  </div>
                </div>
              {/key}
            {/if}
          </div>

          <!-- Footer: Previous / dot navigator / Next-or-Submit -->
          <div class="flex items-center justify-between px-5 py-4 border-t border-border bg-white/[0.02]">
            <GhostButton
              onclick={() => (currentIdx = Math.max(0, currentIdx - 1))}
              class={currentIdx === 0 ? 'pointer-events-none opacity-40' : ''}
            >
              <ArrowLeft class="size-3.5" /> Previous
            </GhostButton>
            <div class="flex items-center gap-1.5">
              {#each activeQuiz.questions as _, i (i)}
                <button
                  type="button"
                  onclick={() => (currentIdx = i)}
                  aria-label="Go to question {i + 1}"
                  class={`size-2 rounded-full transition-all delta-focusable ${i === currentIdx ? 'bg-primary w-5' : answers[i] !== null ? 'bg-primary/50' : 'bg-white/10'}`}
                ></button>
              {/each}
            </div>
            {#if activeIsLast}
              <PrimaryButton onclick={submit} disabled={!activeCanSubmit}>
                <CheckCircle2 class="size-4" /> Submit
              </PrimaryButton>
            {:else}
              <PrimaryButton onclick={() => (currentIdx = Math.min(activeTotal - 1, currentIdx + 1))}>
                Next <ArrowRight class="size-4" />
              </PrimaryButton>
            {/if}
          </div>
          {#if activeIsLast && !activeCanSubmit}
            <div class="px-5 pb-4 -mt-1 text-[11px] text-muted-foreground text-right">
              Answer all {activeTotal} questions to submit
            </div>
          {/if}
        </GlassCard>
      {:else if mode === 'result' && activeQuiz}
        <!-- ====================== RESULT MODE ====================== -->
        <div class="space-y-4">
          <!-- Score summary card -->
          <GlassCard class="p-6 sm:p-8 relative overflow-hidden" hover={false}>
            <div
              class="absolute -top-12 -right-12 size-48 rounded-full opacity-20"
              style="background: radial-gradient(circle, {resultRingColor}, transparent 70%);"
            ></div>
            <div class="relative flex flex-col sm:flex-row items-center gap-6">
              <!-- Score circle (hand-rolled SVG; framer-motion's motion.circle
                   replaced by a CSS transition on stroke-dashoffset driven by
                   the scoreAnimStarted flag — see $effect above) -->
              <div class="relative size-36 shrink-0">
                <svg viewBox="0 0 120 120" class="size-full -rotate-90">
                  <circle cx="60" cy="60" r={SCORE_RADIUS} fill="none" stroke="oklch(0.3 0 60)" stroke-width="8" />
                  <circle
                    cx="60"
                    cy="60"
                    r={SCORE_RADIUS}
                    fill="none"
                    stroke={resultRingColor}
                    stroke-width="8"
                    stroke-linecap="round"
                    stroke-dasharray={SCORE_CIRC}
                    stroke-dashoffset={scoreCircleOffset}
                    style="transition: stroke-dashoffset 1s ease-out; filter: drop-shadow(0 0 8px {resultRingColor}80);"
                  />
                </svg>
                <div class="absolute inset-0 flex flex-col items-center justify-center">
                  <span class="text-3xl font-bold text-foreground leading-none">
                    {score}/{activeTotal}
                  </span>
                  <span class="text-xs text-muted-foreground mt-1">{Math.round(resultPct * 100)}%</span>
                </div>
              </div>

              <div class="flex-1 text-center sm:text-left">
                <div class="flex items-center gap-2 justify-center sm:justify-start mb-1">
                  <Trophy class="size-5" style="color: {resultRingColor};" />
                  <span class="text-2xl font-bold text-foreground">{resultVerdict}</span>
                </div>
                <p class="text-sm text-muted-foreground mb-3">
                  You scored <span class="text-foreground font-semibold">{score}</span> out of
                  <span class="text-foreground font-semibold">{activeTotal}</span> on
                  <span class="text-foreground font-medium">{activeQuiz.title}</span>.
                </p>
                <div class="flex items-center gap-3 justify-center sm:justify-start text-xs text-muted-foreground mb-4">
                  <span class="inline-flex items-center gap-1.5">
                    <Clock class="size-3.5" /> {formatTime(elapsed)}
                  </span>
                  <span class="inline-flex items-center gap-1.5">
                    <Award class="size-3.5" /> +{score * 20} XP earned
                  </span>
                  <span
                    class={CHIP_CLASS}
                    style="background: {tint(activeSubjColor, 0.13)}; color: {activeSubjColor};"
                  >
                    {activeQuiz.subject}
                  </span>
                </div>
                <div class="flex flex-wrap gap-2 justify-center sm:justify-start">
                  <PrimaryButton onclick={retake}>
                    <RotateCcw class="size-4" /> Retake quiz
                  </PrimaryButton>
                  <GhostButton onclick={backToList}>Back to tests</GhostButton>
                </div>
              </div>
            </div>
          </GlassCard>

          <!-- Per-question review -->
          <div>
            <div class="flex items-center gap-2 mb-3 px-1">
              <ListChecks class="size-4 text-primary" />
              <h3 class="text-sm font-semibold text-foreground">Review</h3>
              <span class="text-[11px] text-muted-foreground">— each question with the correct answer</span>
            </div>
            <div class="space-y-3">
              {#each activeQuiz.questions as q, i (q.id)}
                {@const userAns = answers[i]}
                {@const correct = userAns === q.correctIndex}
                {@const correctColor = 'oklch(0.72 0 160)'}
                {@const wrongColor = 'oklch(0.7 0 25)'}
                {@const reviewColor = correct ? correctColor : wrongColor}
                <!-- Plain glass div (not GlassCard) so we can apply a
                     correctness-tinted border via inline style — matches the
                     SyllabusPage Focus-card / LivePage session-card precedent.
                     The Svelte GlassCard doesn't expose a `style` prop. -->
                <div
                  class="glass rounded-2xl p-5 delta-component-enter"
                  style="border-color: {tint(reviewColor, 0.4)};"
                >
                  <div class="flex items-start gap-3 mb-3">
                    <span
                      class="grid place-items-center size-7 rounded-full shrink-0 mt-0.5"
                      style="background: {tint(reviewColor, 0.2)}; color: {reviewColor};"
                    >
                      {#if correct}
                        <CheckCircle2 class="size-4" />
                      {:else}
                        <XCircle class="size-4" />
                      {/if}
                    </span>
                    <div class="min-w-0 flex-1">
                      <div class="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">
                        Q{i + 1} · {q.subject}
                      </div>
                      <p class="text-sm font-medium text-foreground leading-snug">{q.prompt}</p>
                    </div>
                  </div>

                  <div class="grid sm:grid-cols-2 gap-2 ml-10">
                    <div
                      class={`rounded-lg border px-3 py-2 text-xs ${correct ? 'bg-white/[0.02] border-border' : 'bg-neutral-500/10 border-neutral-500/30'}`}
                    >
                      <div class="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">
                        Your answer
                      </div>
                      <div class="text-foreground">
                        {#if userAns === null}
                          <span class="italic text-muted-foreground">— skipped —</span>
                        {:else}
                          {q.options[userAns]}
                        {/if}
                      </div>
                    </div>
                    <div class="rounded-lg border border-neutral-500/30 bg-neutral-500/10 px-3 py-2 text-xs">
                      <div class="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">
                        Correct answer
                      </div>
                      <div class="text-foreground">{q.options[q.correctIndex]}</div>
                    </div>
                  </div>

                  <div class="ml-10 mt-3 text-xs text-muted-foreground leading-relaxed bg-white/[0.02] border border-border rounded-lg px-3 py-2">
                    <span class="font-semibold text-foreground">Explanation: </span>
                    {q.explanation}
                  </div>
                </div>
              {/each}
            </div>
          </div>
        </div>
      {/if}
    </div>
  {/key}
</div>
