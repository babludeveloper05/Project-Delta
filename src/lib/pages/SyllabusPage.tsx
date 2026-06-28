'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, CheckCircle2, Circle, Target, BookOpen } from 'lucide-react';
import { SUBJECTS } from '@/lib/data/seed';
import { cn, tint } from '@/lib/delta-utils';
import {
  GlassCard,
  SectionTitle,
  ProgressBar,
  Badge,
  PrimaryButton,
  Stat,
} from '@/lib/delta-ui';

/* ------------------------------------------------------------------ */
/*  Local topic state (tracks done/not done)                           */
/* ------------------------------------------------------------------ */

// Build initial topic state from seed data
function buildInitialTopics(): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const s of SUBJECTS) {
    for (const ch of s.chapters) {
      for (const t of ch.topics) {
        map[t.id] = t.done;
      }
    }
  }
  return map;
}

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] } },
};

export function SyllabusPage() {
  const [topicState, setTopicState] = useState<Record<string, boolean>>(buildInitialTopics);
  const [openSubject, setOpenSubject] = useState<string | null>(SUBJECTS[0]?.id ?? null);

  // Compute topic counts per subject
  const subjectStats = useMemo(() => {
    return SUBJECTS.map((s) => {
      const allTopics = s.chapters.flatMap((ch) => ch.topics);
      const done = allTopics.filter((t) => topicState[t.id]).length;
      const total = allTopics.length;
      return { subject: s, done, total, progress: total > 0 ? done / total : 0 };
    });
  }, [topicState]);

  // Focus: lowest-progress subject
  const focusSubject = subjectStats.reduce((worst, cur) =>
    cur.progress < worst.progress ? cur : worst,
  );

  // First incomplete topic in focus subject
  const firstIncomplete = (() => {
    for (const ch of focusSubject.subject.chapters) {
      for (const t of ch.topics) {
        if (!topicState[t.id]) return { topic: t, chapter: ch };
      }
    }
    return null;
  })();

  function toggleTopic(id: string) {
    setTopicState((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto delta-grid-glow">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-8"
      >
        {/* ── Page header ────────────────────────────── */}
        <motion.div variants={itemVariants}>
          <SectionTitle
            title="Syllabus"
            subtitle="Track your progress across all subjects"
            icon={<BookOpen className="size-5" />}
          />
        </motion.div>

        {/* ── Subject summary cards ──────────────────── */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {subjectStats.map(({ subject, done, total, progress }) => (
            <GlassCard key={subject.id} hover className="p-4 delta-hover-lift">
              <div className="flex items-center gap-3 mb-3">
                <span
                  className="flex items-center justify-center size-10 rounded-xl text-lg"
                  style={{ backgroundColor: tint(subject.color, 0.15) }}
                >
                  {subject.glyph}
                </span>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-foreground">{subject.name}</h3>
                  <p className="text-xs text-muted-foreground">
                    {done}/{total} topics · {subject.chapters.length} chapters
                  </p>
                </div>
                <Badge variant={progress >= 0.7 ? 'success' : progress >= 0.4 ? 'warning' : 'danger'} size="sm">
                  {Math.round(progress * 100)}%
                </Badge>
              </div>
              <ProgressBar value={progress} color="" height={5} className="[&>div]:!bg-primary" />
            </GlassCard>
          ))}
        </motion.div>

        {/* ── Two-column: Accordion + Focus ──────────── */}
        {/* R11-C — decorative shine-line divider between the subject summary
            cards and the two-column accordion + focus section. */}
        <div className="delta-shine-line" aria-hidden="true" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Accordion */}
          <motion.div variants={itemVariants} className="lg:col-span-2 space-y-3">
            {SUBJECTS.map((subject) => {
              const isOpen = openSubject === subject.id;
              const allTopics = subject.chapters.flatMap((ch) => ch.topics);
              const done = allTopics.filter((t) => topicState[t.id]).length;
              const total = allTopics.length;

              return (
                <GlassCard key={subject.id} className="overflow-hidden">
                  {/* Subject header — clickable */}
                  <button
                    type="button"
                    onClick={() => setOpenSubject(isOpen ? null : subject.id)}
                    className="delta-focusable w-full flex items-center gap-3 p-4 text-left"
                  >
                    <span
                      className="flex items-center justify-center size-8 rounded-lg text-sm"
                      style={{ backgroundColor: tint(subject.color, 0.15) }}
                    >
                      {subject.glyph}
                    </span>
                    <span className="flex-1 text-sm font-semibold text-foreground">
                      {subject.name}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {done}/{total}
                    </span>
                    <ChevronDown
                      className={cn(
                        'size-4 text-muted-foreground transition-transform duration-200',
                        isOpen && 'rotate-180',
                      )}
                    />
                  </button>

                  {/* Chapters + Topics */}
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: 'easeInOut' }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 space-y-4">
                          {subject.chapters.map((chapter) => {
                            const chDone = chapter.topics.filter((t) => topicState[t.id]).length;
                            const chTotal = chapter.topics.length;
                            return (
                              <div key={chapter.id}>
                                <div className="flex items-center justify-between mb-2">
                                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    {chapter.title}
                                  </h4>
                                  <span className="text-[0.65rem] text-muted-foreground tabular-nums">
                                    {chDone}/{chTotal}
                                  </span>
                                </div>
                                <div className="space-y-1">
                                  {chapter.topics.map((topic) => {
                                    const checked = topicState[topic.id];
                                    return (
                                      <button
                                        key={topic.id}
                                        type="button"
                                        onClick={() => toggleTopic(topic.id)}
                                        className={cn(
                                          'delta-focusable w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left',
                                          'transition-colors duration-150',
                                          checked
                                            ? 'bg-success/10'
                                            : 'hover:bg-white/5',
                                        )}
                                      >
                                        {checked ? (
                                          <CheckCircle2 className="size-4 text-success shrink-0" />
                                        ) : (
                                          <Circle className="size-4 text-muted-foreground/40 shrink-0" />
                                        )}
                                        <span
                                          className={cn(
                                            'text-sm flex-1',
                                            checked
                                              ? 'text-foreground line-through opacity-60'
                                              : 'text-foreground',
                                          )}
                                        >
                                          {topic.title}
                                        </span>
                                        <span className="text-[0.65rem] text-muted-foreground tabular-nums">
                                          {topic.minutes}m
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </GlassCard>
              );
            })}
          </motion.div>

          {/* Focus card */}
          <motion.div variants={itemVariants} className="space-y-4">
            <GlassCard glow className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <Target className="size-5 text-primary" />
                <h3 className="text-sm font-semibold text-foreground delta-underline-grow">Focus Area</h3>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                    Weakest subject
                  </p>
                  <div className="flex items-center gap-2">
                    <span
                      className="flex items-center justify-center size-8 rounded-lg text-sm"
                      style={{ backgroundColor: tint(focusSubject.subject.color, 0.15) }}
                    >
                      {focusSubject.subject.glyph}
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      {focusSubject.subject.name}
                    </span>
                    <Badge variant="danger" size="sm">
                      {Math.round(focusSubject.progress * 100)}%
                    </Badge>
                  </div>
                </div>

                {firstIncomplete && (
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                      Next to study
                    </p>
                    <p className="text-sm text-foreground">
                      {firstIncomplete.topic.title}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {firstIncomplete.chapter.title} · {firstIncomplete.topic.minutes} min
                    </p>
                  </div>
                )}

                <PrimaryButton
                  className="w-full"
                  onClick={() => {
                    if (firstIncomplete) toggleTopic(firstIncomplete.topic.id);
                  }}
                >
                  Open first incomplete
                </PrimaryButton>
              </div>
            </GlassCard>

            {/* Quick stats */}
            <GlassCard className="p-4 space-y-3">
              <Stat label="Total topics" value={subjectStats.reduce((s, x) => s + x.total, 0)} icon={<BookOpen className="size-3.5" />} />
              <Stat label="Completed" value={subjectStats.reduce((s, x) => s + x.done, 0)} accent delta={`of ${subjectStats.reduce((s, x) => s + x.total, 0)}`} />
            </GlassCard>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
