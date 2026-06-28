'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Trophy,
  Play,
  RotateCcw,
  Filter,
  ChevronDown,
  ChevronUp,
  Target,
  Zap,
  Timer,
  BarChart3,
  Hourglass,
} from 'lucide-react';
import { QUIZZES } from '@/lib/data/seed';
import { useDelta, type QuizAttempt, type TabId } from '@/lib/store/delta';
import { cn, clamp, range } from '@/lib/delta-utils';
import {
  GlassCard,
  SectionTitle,
  Badge,
  ProgressBar,
  PrimaryButton,
  GhostButton,
  Stat,
  ProgressRing,
} from '@/lib/delta-ui';

/* ------------------------------------------------------------------ */
/*  Types & constants                                                  */
/* ------------------------------------------------------------------ */

type Mode = 'list' | 'active' | 'result';

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

/* ------------------------------------------------------------------ */
/*  TestsPage                                                          */
/* ------------------------------------------------------------------ */

export function TestsPage() {
  const store = useDelta();
  const { quizAttempts, recordQuizAttempt, addXp } = store;

  const [mode, setMode] = useState<Mode>('list');
  const [activeQuizIdx, setActiveQuizIdx] = useState(0);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [resultScore, setResultScore] = useState(0);
  const [resultTotal, setResultTotal] = useState(0);
  // Result-mode review controls
  const [difficultyFilter, setDifficultyFilter] = useState<'' | 'Foundation' | 'Intermediate' | 'Advanced'>('');
  const [showIncorrectOnly, setShowIncorrectOnly] = useState(false);
  const [collapsedSet, setCollapsedSet] = useState<Set<number>>(new Set());
  // Timed-mode state — countdown timer with auto-submit (R11-A).
  // `timedMode` is toggled on the list screen; `timeLimit`/`remaining` are
  // initialised per-quiz in `startQuiz` (90 sec/question); `timedOut` is set
  // ONLY when the auto-submit fires (manual submit leaves it false).
  const [timedMode, setTimedMode] = useState(false);
  const [timeLimit, setTimeLimit] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Mirror of `remaining` kept in a ref so the timer interval can read the
  // current value synchronously and decide whether to auto-submit. (Reading
  // state inside the interval closure would be stale; using an updater
  // callback wouldn't let us trigger submit after the new value is known.)
  const remainingRef = useRef(0);

  const quiz = QUIZZES[activeQuizIdx];

  // Filtered quizzes for difficulty
  const filteredQuizzes = useMemo(() => {
    if (!difficultyFilter) return QUIZZES;
    return QUIZZES.filter((q) => q.questions.some((q2) => q2.difficulty === difficultyFilter));
  }, [difficultyFilter]);

  // Best score & attempt count per quiz
  const quizStats = useMemo(() => {
    const map = new Map<string, { best: number; attempts: number }>();
    for (const a of quizAttempts) {
      const entry = map.get(a.quizId) ?? { best: 0, attempts: 0 };
      entry.attempts++;
      if (a.score > entry.best) entry.best = a.score;
      map.set(a.quizId, entry);
    }
    return map;
  }, [quizAttempts]);

  // ── Start quiz ────────────────────────────────────
  const startQuiz = useCallback((idx: number) => {
    setActiveQuizIdx(idx);
    setCurrentQ(0);
    setAnswers(new Array(QUIZZES[idx].questions.length).fill(null));
    setElapsed(0);
    setShowIncorrectOnly(false);
    setCollapsedSet(new Set());
    // Timed mode: 90 sec/question. Reset countdown + timeout flag.
    // (When untimed, zero both so stale values from a previous timed
    // attempt don't leak into the new one.)
    if (timedMode) {
      const limit = QUIZZES[idx].questions.length * 90;
      setTimeLimit(limit);
      setRemaining(limit);
      remainingRef.current = limit;
    } else {
      setTimeLimit(0);
      setRemaining(0);
      remainingRef.current = 0;
    }
    setTimedOut(false);
    setMode('active');
  }, [timedMode]);

  // ── Submit quiz ───────────────────────────────────
  // `opts.timedOut` is set true only by the auto-submit call inside the
  // timer interval (when the countdown reaches 0); manual Submit-button
  // calls omit it. We settle `timedOut` here (rather than via a separate
  // setState in an effect) so the lint rule about synchronous setState
  // inside effects stays happy. Defined before the timer effect so the
  // effect's deps array can reference it without a TDZ error.
  const submitQuiz = useCallback((opts?: { timedOut?: boolean }) => {
    if (timerRef.current) clearInterval(timerRef.current);
    const q = QUIZZES[activeQuizIdx];
    const score = q.questions.reduce(
      (s, question, i) => s + (answers[i] === question.correctIndex ? 1 : 0),
      0,
    );
    const total = q.questions.length;
    setResultScore(score);
    setResultTotal(total);
    setTimedOut(Boolean(opts?.timedOut));

    const attempt: QuizAttempt = {
      quizId: q.id,
      score,
      total,
      takenAt: Date.now(),
    };
    recordQuizAttempt(attempt);
    addXp(score * 20); // 20 XP per correct answer
    setMode('result');
  }, [activeQuizIdx, answers, recordQuizAttempt, addXp]);

  // Timer — count up `elapsed` always (used by the result-screen timing
  // display in both modes); when in timed mode, also count down `remaining`.
  // The interval is restarted when `mode`, `timedMode`, or `submitQuiz`
  // changes. When the countdown hits 0 we call `submitQuiz({ timedOut: true })`
  // *inside the interval callback* (not the effect body) — this both avoids
  // the lint rule against synchronous setState in effects and lets us act on
  // the freshly-computed `next` value rather than waiting a render cycle.
  useEffect(() => {
    if (mode === 'active') {
      timerRef.current = setInterval(() => {
        setElapsed((e) => e + 1);
        if (timedMode) {
          const next = Math.max(0, remainingRef.current - 1);
          remainingRef.current = next;
          setRemaining(next);
          if (next === 0) {
            submitQuiz({ timedOut: true });
          }
        }
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [mode, timedMode, submitQuiz]);

  // ── Format elapsed ────────────────────────────────
  const fmtElapsed = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  // ── Result-mode review helpers ────────────────────
  const toggleCollapsed = (i: number) => {
    setCollapsedSet((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };
  const allCollapsed = collapsedSet.size === quiz?.questions.length;
  const expandAll = () => setCollapsedSet(new Set());
  const collapseAll = () => setCollapsedSet(new Set(quiz?.questions.map((_, i) => i) ?? []));

  // Filtered review list (incorrect-only when toggled)
  const reviewQuestions = useMemo(() => {
    if (!quiz) return [];
    return quiz.questions
      .map((q, i) => ({ q, i, userAnswer: answers[i], correct: answers[i] === q.correctIndex }))
      .filter((entry) => (showIncorrectOnly ? !entry.correct : true));
  }, [quiz, answers, showIncorrectOnly]);

  const incorrectCount = quiz
    ? quiz.questions.reduce((s, q, i) => s + (answers[i] === q.correctIndex ? 0 : 1), 0)
    : 0;
  const accuracyPct = resultTotal > 0 ? Math.round((resultScore / resultTotal) * 100) : 0;

  // Per-difficulty accuracy breakdown for the result screen (Round 10).
  // Pure client-side computation over `answers` + the quiz's questions array;
  // no store changes, no API calls.
  const difficultyBreakdown = useMemo(() => {
    if (!quiz) return [];
    const levels = ['Foundation', 'Intermediate', 'Advanced'] as const;
    return levels.map((level) => {
      const indices: number[] = [];
      quiz.questions.forEach((q, i) => {
        if (q.difficulty === level) indices.push(i);
      });
      const total = indices.length;
      const correct = indices.reduce(
        (s, i) => s + (answers[i] === quiz.questions[i].correctIndex ? 1 : 0),
        0,
      );
      const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
      return { level, total, correct, accuracy };
    });
  }, [quiz, answers]);

  return (
    <div className="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
      <AnimatePresence mode="wait">
        {/* ════════════════════════════════════════════ */}
        {/* LIST MODE                                    */}
        {/* ════════════════════════════════════════════ */}
        {mode === 'list' && (
          <motion.div
            key="list"
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="space-y-6"
          >
            <motion.div variants={itemVariants}>
              <SectionTitle
                title="Tests"
                subtitle="Practice with quizzes and track your scores"
                icon={<Trophy className="size-5" />}
              />
            </motion.div>

            {/* Difficulty filter chips + Timed-mode toggle */}
            <motion.div variants={itemVariants} className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                {(['', 'Foundation', 'Intermediate', 'Advanced'] as const).map((d) => {
                  const isActive = difficultyFilter === d;
                  const label = d || 'All';
                  const variant =
                    d === 'Advanced' ? 'danger' :
                    d === 'Intermediate' ? 'warning' :
                    d === 'Foundation' ? 'success' : 'default';
                  return (
                    <button
                      key={d || 'all'}
                      type="button"
                      onClick={() => setDifficultyFilter(d)}
                      className={cn(
                        'delta-focusable inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all',
                        isActive
                          ? d === 'Advanced'
                            ? 'border-destructive/50 bg-destructive/15 text-destructive'
                            : d === 'Intermediate'
                              ? 'border-warning/50 bg-warning/15 text-warning'
                              : d === 'Foundation'
                                ? 'border-success/50 bg-success/15 text-success'
                                : 'border-primary/50 bg-primary/15 text-primary'
                          : 'border-border text-muted-foreground hover:text-foreground hover:border-primary/30',
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              {/* Timed-mode toggle — when ON, the next quiz started gets a
                  countdown (90 sec/question). Badges on the cards below
                  update to show each quiz's time limit. */}
              <GhostButton
                active={timedMode}
                onClick={() => setTimedMode((v) => !v)}
                aria-pressed={timedMode}
                aria-label="Toggle timed mode"
                className="gap-2 shrink-0"
              >
                <Hourglass className="size-4" />
                <span>Timed</span>
                {timedMode && (
                  <span className="text-[0.6rem] uppercase tracking-wider opacity-80">90s/Q</span>
                )}
              </GhostButton>
            </motion.div>

            <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredQuizzes.map((q) => {
                const idx = QUIZZES.indexOf(q);
                const stats = quizStats.get(q.id);
                return (
                  <GlassCard key={q.id} hover className="p-5 space-y-3">
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">{q.title}</h3>
                      <p className="text-xs text-muted-foreground mt-1">{q.questions.length} questions</p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant={
                          q.difficulty === 'Advanced' ? 'danger' :
                          q.difficulty === 'Intermediate' ? 'warning' : 'success'
                        }
                        size="sm"
                      >
                        {q.difficulty}
                      </Badge>
                      <Badge variant="default" size="sm">{q.subject}</Badge>
                      {/* Timed-mode badge — shows this quiz's time limit (90s/Q)
                          only while timed mode is toggled on. */}
                      {timedMode && (
                        <Badge
                          size="sm"
                          className="bg-warning/15 text-warning gap-1"
                        >
                          <Hourglass className="size-3" />
                          Timed: {fmtElapsed(q.questions.length * 90)}
                        </Badge>
                      )}
                    </div>

                    {stats && (
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>Best: <span className="text-foreground font-semibold">{stats.best}/{q.questions.length}</span></span>
                        <span>·</span>
                        <span>{stats.attempts} attempt{stats.attempts !== 1 ? 's' : ''}</span>
                      </div>
                    )}

                    <PrimaryButton className="w-full gap-2" onClick={() => startQuiz(idx)}>
                      <Play className="size-4" /> {stats ? 'Retake' : 'Start'}
                    </PrimaryButton>
                  </GlassCard>
                );
              })}
            </motion.div>
          </motion.div>
        )}

        {/* ════════════════════════════════════════════ */}
        {/* ACTIVE MODE                                  */}
        {/* ════════════════════════════════════════════ */}
        {mode === 'active' && quiz && (
          <motion.div
            key="active"
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="space-y-6"
          >
            {/* Header */}
            <motion.div variants={itemVariants} className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h2 className="text-lg font-semibold text-foreground">{quiz.title}</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Question {currentQ + 1} of {quiz.questions.length}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {timedMode ? (
                  // Countdown timer — turns destructive + delta-pulse-glow at
                  // ≤30s, gains a red ring at ≤10s. Uses `text-warning` for
                  // the icon at >30s to visually distinguish from the untimed
                  // count-up clock.
                  <GlassCard
                    className={cn(
                      'flex items-center gap-2 px-3 py-1.5 transition-all',
                      remaining <= 30 && 'delta-pulse-glow',
                      remaining <= 10 && 'ring-2 ring-destructive/50',
                    )}
                  >
                    <Timer
                      className={cn(
                        'size-3.5',
                        remaining <= 30 ? 'text-destructive' : 'text-warning',
                      )}
                    />
                    <span
                      className={cn(
                        'text-sm font-mono tabular-nums',
                        remaining <= 30 ? 'text-destructive' : 'text-foreground',
                      )}
                    >
                      {fmtElapsed(remaining)}
                    </span>
                  </GlassCard>
                ) : (
                  <GlassCard className="flex items-center gap-2 px-3 py-1.5">
                    <Clock className="size-3.5 text-primary" />
                    <span className="text-sm font-mono tabular-nums">{fmtElapsed(elapsed)}</span>
                  </GlassCard>
                )}
                <GhostButton onClick={() => setMode('list')}>Exit</GhostButton>
              </div>
            </motion.div>

            {/* Progress bar */}
            <motion.div variants={itemVariants}>
              <ProgressBar
                value={(currentQ + 1) / quiz.questions.length}
                height={4}
              />
            </motion.div>

            {/* Question */}
            <motion.div
              key={currentQ}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25 }}
              className="space-y-4"
            >
              <GlassCard className="p-6">
                <p className="text-foreground leading-relaxed">{quiz.questions[currentQ].prompt}</p>
              </GlassCard>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {quiz.questions[currentQ].options.map((opt, i) => {
                  const selected = answers[currentQ] === i;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        const next = [...answers];
                        next[currentQ] = i;
                        setAnswers(next);
                      }}
                      className={cn(
                        'delta-focusable text-left p-4 rounded-xl border transition-all duration-150',
                        selected
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border bg-white/[0.03] text-foreground hover:border-primary/30 hover:bg-white/5',
                      )}
                    >
                      <span className="text-sm font-medium mr-2 text-muted-foreground">
                        {String.fromCharCode(65 + i)}.
                      </span>
                      <span className="text-sm">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>

            {/* Dot navigator + nav buttons */}
            <motion.div variants={itemVariants} className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-1.5">
                {range(quiz.questions.length).map((i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setCurrentQ(i)}
                    className={cn(
                      'size-2.5 rounded-full transition-colors',
                      i === currentQ
                        ? 'bg-primary'
                        : answers[i] !== null
                          ? 'bg-primary/40'
                          : 'bg-muted',
                    )}
                    aria-label={`Go to question ${i + 1}`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <GhostButton
                  onClick={() => setCurrentQ(clamp(currentQ - 1, 0, quiz.questions.length - 1))}
                  disabled={currentQ === 0}
                >
                  <ChevronLeft className="size-4" /> Prev
                </GhostButton>

                {currentQ < quiz.questions.length - 1 ? (
                  <PrimaryButton
                    onClick={() => setCurrentQ(currentQ + 1)}
                  >
                    Next <ChevronRight className="size-4" />
                  </PrimaryButton>
                ) : (
                  <PrimaryButton
                    onClick={() => submitQuiz()}
                    disabled={answers.some((a) => a === null)}
                  >
                    Submit
                  </PrimaryButton>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* ════════════════════════════════════════════ */}
        {/* RESULT MODE                                  */}
        {/* ════════════════════════════════════════════ */}
        {mode === 'result' && quiz && (
          <motion.div
            key="result"
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="space-y-6"
          >
            {/* Time's-up banner — only shown when auto-submitted due to timeout */}
            {timedOut && (
              <motion.div variants={itemVariants}>
                <GlassCard className="p-3 flex items-center gap-3 ring-1 ring-destructive/30">
                  <span className="grid place-items-center size-9 rounded-lg bg-destructive/15 text-destructive shrink-0">
                    <Hourglass className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">⏱ Time's up!</p>
                    <p className="text-xs text-muted-foreground">
                      The quiz was submitted automatically when the countdown reached zero.
                    </p>
                  </div>
                </GlassCard>
              </motion.div>
            )}

            {/* Score circle + headline */}
            <motion.div
              variants={itemVariants}
              className="flex flex-col items-center gap-4 py-4"
            >
              <ProgressRing
                value={resultScore}
                max={resultTotal}
                size={140}
                stroke={10}
                label={`${resultScore}/${resultTotal}`}
              />
              <div className="text-center">
                <p className="text-xl font-bold text-foreground">
                  {resultScore === resultTotal
                    ? 'Perfect Score! 🎯'
                    : resultScore >= resultTotal * 0.7
                      ? 'Great job!'
                      : resultScore >= resultTotal * 0.5
                        ? 'Good effort!'
                        : 'Keep practicing!'}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {timedMode && timedOut ? (
                    <>
                      <span className="text-destructive font-medium">⏱ Time's up — submitted automatically</span>
                      {' · +'}{resultScore * 20} XP
                    </>
                  ) : timedMode ? (
                    <>
                      Completed in {fmtElapsed(elapsed)} of {fmtElapsed(timeLimit)}
                      {' · +'}{resultScore * 20} XP
                    </>
                  ) : (
                    <>+{resultScore * 20} XP earned · {fmtElapsed(elapsed)}</>
                  )}
                </p>
              </div>
            </motion.div>

            {/* Summary metrics row */}
            <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <GlassCard className="p-3 flex items-center gap-3">
                <span className="grid place-items-center size-9 rounded-lg bg-success/15 text-success shrink-0">
                  <CheckCircle2 className="size-4" />
                </span>
                <div>
                  <p className="text-lg font-bold text-foreground tabular-nums leading-none">{resultScore}</p>
                  <p className="text-[0.65rem] text-muted-foreground uppercase tracking-wider mt-1">Correct</p>
                </div>
              </GlassCard>
              <GlassCard className="p-3 flex items-center gap-3">
                <span className="grid place-items-center size-9 rounded-lg bg-destructive/15 text-destructive shrink-0">
                  <XCircle className="size-4" />
                </span>
                <div>
                  <p className="text-lg font-bold text-foreground tabular-nums leading-none">{incorrectCount}</p>
                  <p className="text-[0.65rem] text-muted-foreground uppercase tracking-wider mt-1">Wrong</p>
                </div>
              </GlassCard>
              <GlassCard className="p-3 flex items-center gap-3">
                <span className="grid place-items-center size-9 rounded-lg bg-primary/15 text-primary shrink-0">
                  <Target className="size-4" />
                </span>
                <div>
                  <p className="text-lg font-bold delta-text-gradient tabular-nums leading-none">{accuracyPct}%</p>
                  <p className="text-[0.65rem] text-muted-foreground uppercase tracking-wider mt-1">Accuracy</p>
                </div>
              </GlassCard>
              <GlassCard className="p-3 flex items-center gap-3">
                <span className="grid place-items-center size-9 rounded-lg bg-warning/15 text-warning shrink-0">
                  <Timer className="size-4" />
                </span>
                <div>
                  <p className="text-lg font-bold text-foreground tabular-nums leading-none">{fmtElapsed(elapsed)}</p>
                  <p className="text-[0.65rem] text-muted-foreground uppercase tracking-wider mt-1">Time</p>
                </div>
              </GlassCard>
            </motion.div>

            {/* Difficulty breakdown — per-level accuracy (Round 10) */}
            <motion.div variants={itemVariants}>
              <GlassCard className="p-4 sm:p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="size-4 text-primary" />
                  <h3 className="text-sm font-semibold text-foreground">Difficulty Breakdown</h3>
                  <span className="text-xs text-muted-foreground font-normal hidden sm:inline">
                    accuracy by level
                  </span>
                </div>
                <div className="space-y-3">
                  {difficultyBreakdown.map((row, idx) => {
                    const isFoundation = row.level === 'Foundation';
                    const isIntermediate = row.level === 'Intermediate';
                    const barClass = isFoundation
                      ? 'bg-success'
                      : isIntermediate
                        ? 'bg-warning'
                        : 'bg-destructive';
                    const textClass = isFoundation
                      ? 'text-success'
                      : isIntermediate
                        ? 'text-warning'
                        : 'text-destructive';
                    const empty = row.total === 0;
                    return (
                      <motion.div
                        key={row.level}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: 0.1 + idx * 0.08, ease: 'easeOut' }}
                        className="space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span
                            className={cn('font-medium', empty ? 'text-muted-foreground' : textClass)}
                          >
                            {row.level}
                          </span>
                          <span className="text-muted-foreground tabular-nums">
                            {empty ? '0/0 · —' : `${row.correct}/${row.total} · ${row.accuracy}%`}
                          </span>
                        </div>
                        <div
                          className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]"
                          role="progressbar"
                          aria-label={`${row.level} accuracy`}
                          aria-valuenow={empty ? 0 : row.accuracy}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          {empty ? (
                            <div className="h-full w-full rounded-full bg-muted/30" />
                          ) : (
                            <motion.div
                              className={cn('h-full rounded-full', barClass)}
                              initial={{ width: 0 }}
                              animate={{ width: `${row.accuracy}%` }}
                              transition={{ duration: 0.6, delay: 0.2 + idx * 0.08, ease: 'easeOut' }}
                            />
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </GlassCard>
            </motion.div>

            {/* Per-question review */}
            <motion.div variants={itemVariants} className="space-y-3">
              {/* Review header + controls */}
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Zap className="size-4 text-primary" />
                  Review
                  <span className="text-xs text-muted-foreground font-normal">
                    ({reviewQuestions.length} of {quiz.questions.length})
                  </span>
                </h3>
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Expand/collapse all */}
                  <GhostButton
                    className="text-xs gap-1.5"
                    onClick={allCollapsed ? expandAll : collapseAll}
                  >
                    {allCollapsed ? (
                      <>
                        <ChevronUp className="size-3.5" /> Expand all
                      </>
                    ) : (
                      <>
                        <ChevronDown className="size-3.5" /> Collapse all
                      </>
                    )}
                  </GhostButton>
                  {/* Incorrect-only filter — only meaningful if there are wrong answers */}
                  {incorrectCount > 0 && (
                    <GhostButton
                      active={showIncorrectOnly}
                      className="text-xs gap-1.5"
                      onClick={() => setShowIncorrectOnly((v) => !v)}
                    >
                      <Filter className="size-3.5" />
                      {showIncorrectOnly ? 'Showing incorrect' : 'Incorrect only'}
                    </GhostButton>
                  )}
                </div>
              </div>

              {/* Empty state when filter hides everything */}
              {reviewQuestions.length === 0 && (
                <GlassCard className="p-6 text-center">
                  <CheckCircle2 className="size-6 text-success mx-auto mb-2" />
                  <p className="text-sm text-foreground font-medium">All correct!</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    No incorrect answers to review.
                  </p>
                </GlassCard>
              )}

              <AnimatePresence mode="popLayout">
                {reviewQuestions.map(({ q, i, userAnswer, correct }) => {
                  const collapsed = collapsedSet.has(i);
                  return (
                    <motion.div
                      key={q.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                    >
                      <GlassCard className="p-4 space-y-2">
                        {/* Question header row — clickable to expand/collapse */}
                        <button
                          type="button"
                          onClick={() => toggleCollapsed(i)}
                          className="delta-focusable w-full flex items-start gap-2 text-left rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                          aria-label={collapsed ? 'Expand explanation' : 'Collapse explanation'}
                        >
                          {correct ? (
                            <CheckCircle2 className="size-4 text-success shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="size-4 text-destructive shrink-0 mt-0.5" />
                          )}
                          <p className="text-sm text-foreground flex-1">{q.prompt}</p>
                          {/* Round 8 — per-question difficulty badge (was quiz-level) */}
                          <Badge
                            variant={
                              q.difficulty === 'Advanced' ? 'danger' :
                              q.difficulty === 'Intermediate' ? 'warning' : 'success'
                            }
                            size="sm"
                            className="shrink-0"
                          >
                            {q.difficulty}
                          </Badge>
                          {collapsed ? (
                            <ChevronDown className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                          ) : (
                            <ChevronUp className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                          )}
                        </button>
                        {/* Detail — hidden when collapsed */}
                        {!collapsed && (
                          <div className="pl-6 space-y-1">
                            <p className="text-xs text-muted-foreground">
                              Your answer:{' '}
                              <span className={correct ? 'text-success' : 'text-destructive'}>
                                {userAnswer !== null ? q.options[userAnswer] : '—'}
                              </span>
                            </p>
                            {!correct && (
                              <p className="text-xs text-muted-foreground">
                                Correct:{' '}
                                <span className="text-success">{q.options[q.correctIndex]}</span>
                              </p>
                            )}
                            <p className="text-xs text-muted-foreground/70 italic pt-1 border-t border-white/5">
                              {q.explanation}
                            </p>
                          </div>
                        )}
                      </GlassCard>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>

            {/* Actions */}
            <motion.div variants={itemVariants} className="flex items-center gap-3">
              <PrimaryButton className="gap-2" onClick={() => startQuiz(activeQuizIdx)}>
                <RotateCcw className="size-4" /> Retake
              </PrimaryButton>
              <GhostButton onClick={() => setMode('list')}>Back to tests</GhostButton>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
