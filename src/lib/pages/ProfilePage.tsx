'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  User,
  Flame,
  Trophy,
  Calendar,
  Settings,
  BookOpen,
  GraduationCap,
  Timer,
  Clock,
  TrendingUp,
  StickyNote,
  X,
} from 'lucide-react';
import { useDelta } from '@/lib/store/delta';
import { cn, dateKey } from '@/lib/delta-utils';
import { useAnimatedNumber } from '@/hooks/use-animated-number';
import { fmtRelative, fmtTime } from '@/lib/data/seed';
import { Time } from '@/components/Time';
import {
  GlassCard,
  SectionTitle,
  Avatar,
  Badge,
  Stat,
  PrimaryButton,
  GhostButton,
} from '@/lib/delta-ui';
import { LEADERBOARD, ACHIEVEMENTS, QUIZZES } from '@/lib/data/seed';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

/* ------------------------------------------------------------------ */
/*  ProfilePage                                                        */
/* ------------------------------------------------------------------ */

export function ProfilePage() {
  const store = useDelta();
  const { profile, streak, xp, quizAttempts, studySessions, studyDays, notes, setTab } = store;
  const firstName = profile.name.split(' ')[0];
  const rank = LEADERBOARD.find((e) => e.isYou)?.rank ?? 4;
  const joinDate = new Date(profile.joinedAt).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  // Study-session summaries (persisted store data).
  const totalFocusMinutes = studySessions.reduce((s, x) => s + x.minutes, 0);
  const recentSessions = [...studySessions].reverse().slice(0, 5);

  // Animated count-up values for the headline stats (R8-A polish).
  const animatedXp = useAnimatedNumber(xp, 1000);
  const animatedStreak = useAnimatedNumber(streak, 800);
  const animatedHours = useAnimatedNumber(totalFocusMinutes / 60, 900);

  // ── Streak heatmap data (R10-C — real per-day minutes) ─────────────
  // Reads the persisted `studyDays: Record<dateStr, minutes>` map for the
  // last 30 days (oldest→newest). Each cell carries the raw minute total
  // plus a 0..4 intensity level driven by the same thresholds the
  // StudyCalendar widget uses, so the two views stay visually consistent.
  // For a fresh user (`studyDays === {}`) every cell is 0/level 0 — this
  // is correct: no synthetic filler.
  const heatmap = useMemo(() => {
    const DAY = 24 * 60 * 60 * 1000;
    const todayMid = new Date();
    todayMid.setHours(0, 0, 0, 0);
    const todayMs = todayMid.getTime();
    const cells: { minutes: number; level: number; isToday: boolean; date: Date }[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(todayMs - i * DAY);
      const k = dateKey(d);
      const minutes = studyDays[k] ?? 0;
      const level =
        minutes <= 0 ? 0 :
        minutes <= 30 ? 1 :
        minutes <= 60 ? 2 :
        minutes <= 90 ? 3 : 4;
      cells.push({ minutes, level, isToday: i === 0, date: d });
    }
    return cells;
  }, [studyDays]);

  const activeDays = heatmap.filter((d) => d.level > 0).length;
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  // R11-B — click-to-detail popover state. `selectedDay` holds the index of
  // the heatmap cell whose detail modal is open (null when closed).
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const selectedCell = selectedDay !== null ? heatmap[selectedDay] : null;

  // Filter the persisted activity records to the selected calendar day.
  // `dateKey` produces 'YYYY-MM-DD' for both sides of the comparison so a
  // quiz taken at 11:52 PM and a session ending at 12:08 AM the next day
  // are correctly attributed to their respective calendar days.
  const daySessions = useMemo(() => {
    if (!selectedCell) return [];
    const k = dateKey(selectedCell.date);
    return studySessions.filter((s) => dateKey(new Date(s.completedAt)) === k);
  }, [selectedCell, studySessions]);

  const dayQuizzes = useMemo(() => {
    if (!selectedCell) return [];
    const k = dateKey(selectedCell.date);
    return quizAttempts
      .filter((a) => dateKey(new Date(a.takenAt)) === k)
      .map((a) => ({
        ...a,
        title: QUIZZES.find((q) => q.id === a.quizId)?.title ?? 'Untitled Quiz',
      }));
  }, [selectedCell, quizAttempts]);

  const dayNotes = useMemo(() => {
    if (!selectedCell) return [];
    const k = dateKey(selectedCell.date);
    return notes.filter((n) => dateKey(new Date(n.updatedAt)) === k);
  }, [selectedCell, notes]);

  const selectedDateLabel = selectedCell
    ? selectedCell.date.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  // Close the popover on Escape.
  useEffect(() => {
    if (selectedDay === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setSelectedDay(null);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selectedDay]);

  // Move focus into the dialog when it opens (basic focus trap entry).
  useEffect(() => {
    if (selectedDay !== null && closeBtnRef.current) {
      closeBtnRef.current.focus();
    }
  }, [selectedDay]);

  return (
    <div className="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-8 max-w-2xl mx-auto"
      >
        {/* ── Profile header ─────────────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="delta-shine p-6 flex flex-col sm:flex-row items-center gap-6">
            <div className={cn('relative shrink-0', streak >= 3 && 'delta-ring-spin rounded-full delta-float')}>
              <Avatar name={profile.name} size={16} color={profile.avatarColor} ring />
              {streak >= 3 && (
                <span className="delta-pulse-glow absolute bottom-0 right-0 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-warning text-warning-foreground text-[0.55rem] font-bold uppercase tracking-wider shadow-lg ring-2 ring-background whitespace-nowrap">
                  <Flame className="size-2.5 delta-flame" />
                  On Fire
                </span>
              )}
            </div>
            <div className="text-center sm:text-left flex-1">
              <h1 className="text-2xl font-bold text-foreground">{profile.name}</h1>
              <p className="text-sm text-muted-foreground mt-0.5">{profile.handle}</p>
              <p className="text-sm text-muted-foreground mt-2 max-w-md">
                {profile.bio}
              </p>
            </div>
          </GlassCard>
        </motion.div>

        {/* ── Achievement showcase ───────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <span className="grid place-items-center size-8 rounded-lg bg-primary/15 text-primary">
                <Trophy className="size-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Recent Achievements</h3>
                <p className="text-[11px] text-muted-foreground">Your latest wins</p>
              </div>
            </div>
            {(() => {
              const unlocked = ACHIEVEMENTS.filter((a) => a.unlocked)
                .sort((a, b) => (b.unlockedAt ?? 0) - (a.unlockedAt ?? 0))
                .slice(0, 3);
              if (unlocked.length === 0) {
                return (
                  <div className="rounded-xl border border-dashed border-border/50 px-4 py-6 text-center">
                    <Trophy className="size-5 text-muted-foreground/40 mx-auto mb-1.5" />
                    <p className="text-sm text-muted-foreground">No achievements yet</p>
                    <p className="text-xs text-muted-foreground/70 mt-0.5">Keep studying to unlock your first win!</p>
                  </div>
                );
              }
              return (
                <div className="grid grid-cols-3 gap-3">
                  {unlocked.map((a) => (
                    <div
                      key={a.id}
                      className="delta-fade-in-up flex flex-col items-center gap-1.5 p-3 rounded-xl bg-white/[0.02] border border-white/5"
                    >
                      <span
                        className="text-2xl"
                        role="img"
                        aria-label={a.title}
                      >
                        {a.icon}
                      </span>
                      <span className="text-[10px] font-semibold text-foreground text-center leading-tight">
                        {a.title}
                      </span>
                      <span
                        className="text-[9px] font-medium px-1.5 py-0.5 rounded-full"
                        style={{
                          backgroundColor: `color-mix(in oklch, ${a.color} 15%, transparent)`,
                          color: a.color,
                        }}
                      >
                        {a.rarity}
                      </span>
                    </div>
                  ))}
                </div>
              );
            })()}
          </GlassCard>
        </motion.div>

        {/* ── Stats row ──────────────────────────── */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <GlassCard className="p-4">
            <Stat
              label="Joined"
              value={joinDate}
              icon={<Calendar className="size-3.5" />}
            />
          </GlassCard>
          <GlassCard className="p-4">
            <Stat
              label="Streak"
              value={Math.round(animatedStreak)}
              accent
              delta="days"
              icon={<Flame className="size-3.5 delta-flame" />}
            />
          </GlassCard>
          <GlassCard className="p-4">
            {/* Custom layout (instead of <Stat>) so the XP value can use
                `.delta-text-gradient` for a subtle foreground→primary lift. */}
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <span className="[&_svg]:size-3.5 [&_svg]:shrink-0">
                  <Trophy className="size-3.5" />
                </span>
                <span className="text-xs font-medium uppercase tracking-wider">XP</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-bold tabular-nums leading-tight delta-text-gradient">
                  {Math.round(animatedXp).toLocaleString()}
                </span>
              </div>
            </div>
          </GlassCard>
          <GlassCard className="p-4">
            <Stat
              label="Rank"
              value={`#${rank}`}
              icon={<User className="size-3.5" />}
            />
          </GlassCard>
        </motion.div>

        {/* ── Streak activity heatmap ─────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="grid place-items-center size-8 rounded-lg bg-warning/15 text-warning">
                  <TrendingUp className="size-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Streak Activity</h3>
                  <p className="text-[11px] text-muted-foreground">Last 30 days · {activeDays} active days</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-[0.6rem] text-muted-foreground">
                <span>Less</span>
                {[0, 1, 2, 3, 4].map((lvl) => (
                  <span
                    key={lvl}
                    className="size-2.5 rounded-sm"
                    style={{
                      backgroundColor:
                        lvl === 0
                          ? 'oklch(0.32 0 0 / 0.55)'
                          : `color-mix(in oklch, var(--primary) ${lvl * 25}%, oklch(0.32 0 0))`,
                    }}
                  />
                ))}
                <span>More</span>
              </div>
            </div>

            {/* 30-day grid: 6 cols × 5 rows on mobile, 10 cols × 3 rows on desktop */}
            <div className="relative">
              <div className="grid grid-cols-6 sm:grid-cols-10 gap-1.5">
                {heatmap.map((d, i) => {
                  const isActive = hoveredDay === i;
                  const isOpen = selectedDay === i;
                  return (
                    <div
                      key={i}
                      role="button"
                      tabIndex={0}
                      aria-label={`${d.isToday ? 'Today' : dateKey(d.date)}: ${d.minutes > 0 ? d.minutes + ' min studied' : 'no activity'}. Open day details.`}
                      onMouseEnter={() => setHoveredDay(i)}
                      onMouseLeave={() => setHoveredDay(null)}
                      onClick={() => setSelectedDay(i)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedDay(i);
                        }
                      }}
                      className={cn(
                        'aspect-square rounded-sm transition-all duration-150 cursor-pointer',
                        d.isToday && !isOpen && 'ring-1 ring-primary ring-offset-1 ring-offset-background',
                        isActive && !isOpen && 'scale-125 ring-1 ring-primary/60 z-10',
                        isOpen && 'ring-2 ring-primary ring-offset-1 ring-offset-background z-10 scale-110',
                      )}
                      style={{
                        backgroundColor:
                          d.level === 0
                            ? 'oklch(0.32 0 0 / 0.55)'
                            : `color-mix(in oklch, var(--primary) ${d.level * 25}%, oklch(0.32 0 0))`,
                      }}
                    >
                      {/* Quick-glance tooltip (desktop hover only). The
                          click-to-detail popover below is the primary
                          interaction — this is a secondary glance. */}
                      {isActive && !isOpen && (
                        <div
                          role="tooltip"
                          className="absolute left-1/2 -translate-x-1/2 -translate-y-full top-0 z-20 px-2 py-1 rounded-md glass-strong border border-white/10 shadow-lg whitespace-nowrap pointer-events-none"
                        >
                          <p className="text-[0.65rem] font-semibold text-foreground">
                            {d.isToday ? 'Today' : `${30 - i} days ago`}
                          </p>
                          <p className="text-[0.6rem] text-muted-foreground tabular-nums">
                            {d.minutes > 0
                              ? `${d.minutes} min studied`
                              : 'No activity'}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom summary */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-3 text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Flame className="size-3 text-warning" />
                  <span className="text-foreground font-semibold tabular-nums">{streak}</span> day streak
                </span>
                <span className="text-muted-foreground/40">·</span>
                <span>
                  <span className="text-foreground font-semibold tabular-nums">{Math.round((activeDays / 30) * 100)}%</span> consistency
                </span>
              </div>
              <span className="text-muted-foreground/60 italic">Keep showing up!</span>
            </div>
          </GlassCard>
        </motion.div>

        {/* ── Exam info card ─────────────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-3">
            <div className="flex items-center gap-2">
              <GraduationCap className="size-5 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">Exam Info</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Target exam</p>
                <p className="text-sm text-foreground font-medium mt-0.5">{profile.exam}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Quizzes taken</p>
                <p className="text-sm text-foreground font-medium mt-0.5">{quizAttempts.length}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Best quiz score</p>
                <p className="text-sm text-foreground font-medium mt-0.5">
                  {quizAttempts.length > 0
                    ? `${Math.max(...quizAttempts.map((a) => a.score))}/${quizAttempts[0]?.total ?? 10}`
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Avg accuracy</p>
                <p className="text-sm text-foreground font-medium mt-0.5">
                  {quizAttempts.length > 0
                    ? `${Math.round(
                        (quizAttempts.reduce((s, a) => s + a.score / a.total, 0) /
                          quizAttempts.length) *
                          100,
                      )}%`
                    : '—'}
                </p>
              </div>
            </div>
          </GlassCard>
        </motion.div>

        {/* ── Quick links ────────────────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-4 space-y-2">
            <h3 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Quick links</h3>
            {[
              { label: 'Edit profile', tab: 'settings' as const, icon: <Settings className="size-4" /> },
              { label: 'View syllabus', tab: 'syllabus' as const, icon: <BookOpen className="size-4" /> },
              { label: 'Leaderboard', tab: 'leaderboard' as const, icon: <Trophy className="size-4" /> },
            ].map((link) => (
              <button
                key={link.tab}
                type="button"
                onClick={() => setTab(link.tab)}
                className="delta-focusable w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-left"
              >
                <span className="text-muted-foreground">{link.icon}</span>
                <span className="text-sm text-foreground flex-1">{link.label}</span>
                <span className="text-muted-foreground/40">→</span>
              </button>
            ))}
          </GlassCard>
        </motion.div>

        {/* ── Recent study sessions (persisted) ──── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid place-items-center size-8 rounded-lg bg-primary/15 text-primary">
                  <Timer className="size-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Focus Sessions</h3>
                  <p className="text-[11px] text-muted-foreground">Your recent pomodoro sessions</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold delta-text-gradient tabular-nums">{animatedHours.toFixed(1)}h</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">total focus</p>
              </div>
            </div>

            {recentSessions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border/50 px-4 py-8 text-center">
                <Clock className="size-6 text-muted-foreground/50 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No sessions yet</p>
                <p className="text-xs text-muted-foreground/70 mt-1">
                  Start a focus timer on the dashboard to log your first session.
                </p>
                <PrimaryButton
                  className="mt-4 text-xs gap-1.5"
                  onClick={() => setTab('home')}
                >
                  <Timer className="size-3.5" /> Go to timer
                </PrimaryButton>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-72 overflow-y-auto scroll-thin pr-1">
                {recentSessions.map((s, i) => (
                  <div
                    key={s.id}
                    className="delta-fade-in-up flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[0.02] hover:bg-white/5 transition-colors"
                    style={{ ['--di' as any]: Math.min(i, 8) }}
                  >
                    <span className="grid place-items-center size-8 rounded-lg bg-primary/10 text-primary shrink-0">
                      <Timer className="size-3.5" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground font-medium capitalize truncate">
                        {s.preset} focus
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        <Time ts={s.completedAt} format={fmtRelative} placeholder="just now" />
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-foreground tabular-nums shrink-0">
                      {s.minutes}m
                    </span>
                    <Badge variant="success" size="sm">+10 XP</Badge>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </motion.div>
      </motion.div>

      {/* ── Day-detail popover (R11-B) ───────────────────────────────
          Centered modal overlay showing the selected heatmap day's full
          activity breakdown — sessions, quizzes, and notes edited that
          calendar day. Closes on Escape, backdrop click, or X button. */}
      <AnimatePresence>
        {selectedCell && (
          <motion.div
            key="day-detail-backdrop"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setSelectedDay(null);
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={selectedDateLabel}
              className="w-full max-w-md"
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <GlassCard strong className="overflow-hidden">
                {/* Header — date + today badge + close */}
                <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-white/10">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-semibold text-foreground">
                        {selectedDateLabel}
                      </h3>
                      {selectedCell.isToday && (
                        <Badge variant="primary" size="sm">Today</Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Day activity breakdown
                    </p>
                  </div>
                  <button
                    ref={closeBtnRef}
                    type="button"
                    onClick={() => setSelectedDay(null)}
                    aria-label="Close day details"
                    className="delta-focusable grid place-items-center size-7 shrink-0 rounded-md bg-white/5 border border-border text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                {/* Body — total + scrollable sections */}
                <div className="max-h-72 overflow-y-auto scroll-thin">
                  {/* Total minutes stat */}
                  <div className="px-5 py-3 border-b border-white/10 bg-white/[0.02]">
                    {selectedCell.minutes > 0 ? (
                      <p className="flex items-baseline gap-2">
                        <Calendar className="size-4 text-primary shrink-0 self-center" />
                        <span className="text-2xl font-bold text-foreground tabular-nums">
                          {selectedCell.minutes}
                        </span>
                        <span className="text-sm font-medium text-muted-foreground">
                          min studied
                        </span>
                      </p>
                    ) : (
                      <p className="flex items-center gap-2 text-sm text-muted-foreground italic">
                        <Calendar className="size-4 shrink-0" />
                        No activity recorded
                      </p>
                    )}
                  </div>

                  {/* Study sessions */}
                  <section className="px-5 py-3 border-b border-white/10">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="grid place-items-center size-6 rounded-md bg-primary/15 text-primary">
                        <Timer className="size-3.5" />
                      </span>
                      <h4 className="text-[11px] font-semibold text-foreground uppercase tracking-wider">
                        Study Sessions
                      </h4>
                      {daySessions.length > 0 && (
                        <span className="ml-auto text-[10px] text-muted-foreground tabular-nums">
                          {daySessions.length}
                        </span>
                      )}
                    </div>
                    {daySessions.length === 0 ? (
                      <p className="text-xs text-muted-foreground italic pl-8">
                        No study sessions
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {daySessions.map((s) => (
                          <li
                            key={s.id}
                            className="flex items-center gap-3 px-2 py-1.5 rounded-lg bg-white/[0.02]"
                          >
                            <span className="text-sm text-foreground flex-1 capitalize truncate">
                              {s.preset} focus
                            </span>
                            <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                              <Time ts={s.completedAt} format={fmtTime} placeholder="--:--" />
                            </span>
                            <span className="text-xs font-semibold text-foreground tabular-nums shrink-0">
                              {s.minutes}m
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  {/* Quiz attempts */}
                  <section className="px-5 py-3 border-b border-white/10">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="grid place-items-center size-6 rounded-md bg-warning/15 text-warning">
                        <Trophy className="size-3.5" />
                      </span>
                      <h4 className="text-[11px] font-semibold text-foreground uppercase tracking-wider">
                        Quiz Attempts
                      </h4>
                      {dayQuizzes.length > 0 && (
                        <span className="ml-auto text-[10px] text-muted-foreground tabular-nums">
                          {dayQuizzes.length}
                        </span>
                      )}
                    </div>
                    {dayQuizzes.length === 0 ? (
                      <p className="text-xs text-muted-foreground italic pl-8">
                        No quizzes taken
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {dayQuizzes.map((q, i) => (
                          <li
                            key={`${q.quizId}-${q.takenAt}-${i}`}
                            className="flex items-center gap-3 px-2 py-1.5 rounded-lg bg-white/[0.02]"
                          >
                            <span className="text-sm text-foreground flex-1 truncate">
                              {q.title}
                            </span>
                            <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                              <Time ts={q.takenAt} format={fmtTime} placeholder="--:--" />
                            </span>
                            <span className="text-xs font-semibold text-foreground tabular-nums shrink-0">
                              {q.score}/{q.total}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  {/* Notes edited */}
                  <section className="px-5 py-3">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="grid place-items-center size-6 rounded-md bg-success/15 text-success">
                        <StickyNote className="size-3.5" />
                      </span>
                      <h4 className="text-[11px] font-semibold text-foreground uppercase tracking-wider">
                        Notes Edited
                      </h4>
                      {dayNotes.length > 0 && (
                        <span className="ml-auto text-[10px] text-muted-foreground tabular-nums">
                          {dayNotes.length}
                        </span>
                      )}
                    </div>
                    {dayNotes.length === 0 ? (
                      <p className="text-xs text-muted-foreground italic pl-8">
                        No notes edited
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {dayNotes.map((n) => (
                          <li
                            key={n.id}
                            className="flex items-center gap-3 px-2 py-1.5 rounded-lg bg-white/[0.02]"
                          >
                            <span className="text-sm text-foreground flex-1 truncate">
                              {n.title}
                            </span>
                            <Badge variant="outline" size="sm">{n.tag}</Badge>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              </GlassCard>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
