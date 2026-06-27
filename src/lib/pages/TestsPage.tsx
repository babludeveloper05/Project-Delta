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
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const quiz = QUIZZES[activeQuizIdx];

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
    setMode('active');
  }, []);

  // Timer
  useEffect(() => {
    if (mode === 'active') {
      timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [mode]);

  // ── Submit quiz ───────────────────────────────────
  const submitQuiz = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    const q = QUIZZES[activeQuizIdx];
    const score = q.questions.reduce(
      (s, question, i) => s + (answers[i] === question.correctIndex ? 1 : 0),
      0,
    );
    const total = q.questions.length;
    setResultScore(score);
    setResultTotal(total);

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

  // ── Format elapsed ────────────────────────────────
  const fmtElapsed = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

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

            <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {QUIZZES.map((q, idx) => {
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
                <GlassCard className="flex items-center gap-2 px-3 py-1.5">
                  <Clock className="size-3.5 text-primary" />
                  <span className="text-sm font-mono tabular-nums">{fmtElapsed(elapsed)}</span>
                </GlassCard>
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
                    onClick={submitQuiz}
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
            {/* Score circle */}
            <motion.div
              variants={itemVariants}
              className="flex flex-col items-center gap-4 py-6"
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
                  +{resultScore * 20} XP earned · {fmtElapsed(elapsed)}
                </p>
              </div>
            </motion.div>

            {/* Per-question review */}
            <motion.div variants={itemVariants} className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Review</h3>
              {quiz.questions.map((q, i) => {
                const userAnswer = answers[i];
                const correct = userAnswer === q.correctIndex;
                return (
                  <GlassCard key={q.id} className="p-4 space-y-2">
                    <div className="flex items-start gap-2">
                      {correct ? (
                        <CheckCircle2 className="size-4 text-success shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="size-4 text-destructive shrink-0 mt-0.5" />
                      )}
                      <p className="text-sm text-foreground flex-1">{q.prompt}</p>
                    </div>
                    <div className="pl-6 space-y-1">
                      <p className="text-xs text-muted-foreground">
                        Your answer: <span className={correct ? 'text-success' : 'text-destructive'}>{userAnswer !== null ? q.options[userAnswer] : '—'}</span>
                      </p>
                      {!correct && (
                        <p className="text-xs text-muted-foreground">
                          Correct: <span className="text-success">{q.options[q.correctIndex]}</span>
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground/70 italic">{q.explanation}</p>
                    </div>
                  </GlassCard>
                );
              })}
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
