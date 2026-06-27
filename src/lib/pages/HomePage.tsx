'use client';

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  HelpCircle,
  FileText,
  BookOpen,
  StickyNote,
  Trophy,
  BarChart3,
  Flame,
} from 'lucide-react';
import { useDelta, type TabId, type DashboardWidget } from '@/lib/store/delta';
import { cn, greeting, tint, dateKey } from '@/lib/delta-utils';
import {
  GlassCard,
  Badge,
  SectionTitle,
  Avatar,
  Stat,
} from '@/lib/delta-ui';
import { Canvas } from '@/lib/canvas/Canvas';
import { Node } from '@/lib/widgets/Node';
import { StudyTimer } from '@/lib/widgets/StudyTimer';
import {
  SUBJECTS,
  LIVE_SESSIONS,
  RECENT_ACTIVITY,
  LEADERBOARD,
  WEEKLY_ACTIVITY,
  SUBJECT_DISTRIBUTION,
  FLASHCARD_DECKS,
  SUBJECT_MASTERY,
} from '@/lib/data/seed';

/* ------------------------------------------------------------------ */
/*  dataFor — compute per-widget data from store + seed                */
/* ------------------------------------------------------------------ */

function dataFor(widget: DashboardWidget, store: ReturnType<typeof useDelta.getState>) {
  const { streak, xp, profile, quizAttempts } = store;

  switch (widget.type) {
    case 'streak':
      return {
        streak,
        bars: [3, 5, 2, 7, 4, 6, streak],
      };

    case 'todayPlan':
      return {
        items: [
          { time: '9:00', title: 'Rolling motion practice', subject: 'Physics', color: 'oklch(0.78 0 65)' },
          { time: '11:00', title: 'Molecular Orbital Theory', subject: 'Chemistry', color: 'oklch(0.72 0 160)' },
          { time: '2:00', title: "Bayes' theorem problems", subject: 'Math', color: 'oklch(0.8 0 300)' },
          { time: '5:00', title: 'Rotational Dynamics quiz', subject: 'Physics', color: 'oklch(0.78 0 65)' },
        ],
      };

    case 'quickStats':
      return {
        xpK: `${(xp / 1000).toFixed(1)}K`,
        rank: LEADERBOARD.find((e) => e.isYou)?.rank ?? 4,
        totalRanks: LEADERBOARD.length,
        todayXp: 320,
      };

    case 'subjectFocus':
      return {
        subjects: SUBJECTS.map((s) => ({
          glyph: s.glyph,
          name: s.name,
          color: s.color,
          progress: s.progress,
        })),
      };

    case 'recentActivity':
      return { items: RECENT_ACTIVITY.slice(0, 5) };

    case 'weeklyGoal': {
      const totalMin = WEEKLY_ACTIVITY.reduce((s, d) => s + d.minutes, 0);
      const hours = Math.floor(totalMin / 60);
      const minutes = totalMin % 60;
      return { hours, minutes, goalHours: 20, currentMinutes: totalMin };
    }

    case 'upcoming': {
      const liveNow = LIVE_SESSIONS.find((s) => s.status === 'live') ?? null;
      const upcomingLive = LIVE_SESSIONS.find((s) => s.status === 'upcoming') ?? null;
      return { liveNow, upcomingLive };
    }

    case 'motivation':
      return {
        quote: "The only way to do great work is to love what you do. Stay hungry, stay foolish.",
        author: 'Steve Jobs',
      };

    case 'focusChart': {
      const totalHours = SUBJECT_DISTRIBUTION.reduce((s, x) => s + x.value, 0);
      return {
        slices: SUBJECT_DISTRIBUTION.map((s) => ({
          name: s.name,
          value: s.value,
          color: s.color,
        })),
        totalHours,
      };
    }

    case 'goalTracker': {
      const totalMin = WEEKLY_ACTIVITY.reduce((s, d) => s + d.minutes, 0);
      const hours = Math.floor(totalMin / 60);
      // Goals themselves are read from the persisted store by the widget;
      // here we only pass the weekly-hours context for the progress ring.
      return {
        weeklyHoursStudied: hours,
        weeklyHoursGoal: 20,
      };
    }

    case 'flashcardReview': {
      // Round 7 — multi-deck system. Pass deck metadata + per-deck cards.
      return {
        decks: FLASHCARD_DECKS.map((d) => ({
          id: d.id,
          name: d.name,
          subject: d.subject,
          color: d.color,
          description: d.description,
        })),
        cardsByDeck: Object.fromEntries(
          FLASHCARD_DECKS.map((d) => [d.id, d.cards]),
        ),
      };
    }

    case 'subjectMastery': {
      const dimensions = SUBJECT_MASTERY[0]?.scores.map((s) => s.dimension) ?? [];
      return {
        slices: SUBJECT_MASTERY.map((s) => ({
          subject: s.subject,
          color: s.color,
          scores: s.scores,
        })),
        dimensions,
      };
    }

    case 'weeklySchedule': {
      // Map the WEEKLY_ACTIVITY seed into DayDatum, marking "today" as the
      // day at the current weekday index (0=Sun..6=Sat). WEEKLY_ACTIVITY is
      // ordered Mon..Sun, so we shift accordingly.
      const todayIdx = new Date().getDay(); // 0..6, Sun..Sat
      // Convert Sun..Sat index into Mon..Sun index (Mon=0..Sun=6)
      const todayMonFirst = (todayIdx + 6) % 7;
      return {
        goalMinutes: 240,
        days: WEEKLY_ACTIVITY.map((d, i) => ({
          day: d.day,
          minutes: d.minutes,
          xp: d.xp,
          isToday: i === todayMonFirst,
        })),
      };
    }

    case 'studyCalendar': {
      // Build a per-day activity map covering ~120 days so the calendar is
      // populated for any month the user navigates to within the recent past.
      // Combines: (a) a deterministic synthetic pattern so the demo always
      // looks alive, (b) real persisted study sessions, (c) real quiz
      // attempts (counted as ~15 min each). Deterministic (no Math.random)
      // so the map is stable across renders — important to avoid hydration
      // drift and re-computation churn.
      const DAY = 24 * 60 * 60 * 1000;
      const todayMidnight = new Date();
      todayMidnight.setHours(0, 0, 0, 0);
      const todayMs = todayMidnight.getTime();
      const activityByDate: Record<string, { minutes: number; sessions: number; studyMinutes: number; quizMinutes: number }> = {};
      for (let off = 119; off >= 0; off--) {
        const d = new Date(todayMs - off * DAY);
        const key = dateKey(d);
        // Deterministic pseudo-random wave — stable across renders.
        const wave = Math.sin(off * 1.7) * Math.cos(off * 0.55);
        const base = 30 + Math.round(((wave + 1) / 2) * 90); // 30..120
        const isRest = off % 9 === 0; // occasional full rest day
        const isLight = off % 6 === 0; // occasional light day
        const minutes = isRest ? 0 : isLight ? Math.round(base * 0.4) : base;
        // Synthetic split: ~70% study, ~30% quiz
        const studyMinutes = minutes > 0 ? Math.round(minutes * 0.7) : 0;
        const quizMinutes = minutes > 0 ? minutes - studyMinutes : 0;
        activityByDate[key] = {
          minutes,
          sessions: minutes > 90 ? 2 : minutes > 0 ? 1 : 0,
          studyMinutes,
          quizMinutes,
        };
      }
      // Overlay real persisted study sessions.
      for (const ss of store.studySessions) {
        const key = dateKey(new Date(ss.completedAt));
        const e = activityByDate[key] ?? { minutes: 0, sessions: 0, studyMinutes: 0, quizMinutes: 0 };
        activityByDate[key] = { minutes: e.minutes + ss.minutes, sessions: e.sessions + 1, studyMinutes: e.studyMinutes + ss.minutes, quizMinutes: e.quizMinutes };
      }
      // Overlay real quiz attempts (~15 min each).
      for (const qa of store.quizAttempts) {
        const key = dateKey(new Date(qa.takenAt));
        const e = activityByDate[key] ?? { minutes: 0, sessions: 0, studyMinutes: 0, quizMinutes: 0 };
        activityByDate[key] = { minutes: e.minutes + 15, sessions: e.sessions + 1, studyMinutes: e.studyMinutes, quizMinutes: e.quizMinutes + 15 };
      }
      return { activityByDate, streak: store.streak };
    }

    default:
      return {};
  }
}

/* ------------------------------------------------------------------ */
/*  Quick-launch rail config                                           */
/* ------------------------------------------------------------------ */

const QUICK_LAUNCH: { tab: TabId; label: string; icon: React.ReactNode; color: string }[] = [
  { tab: 'doubts', label: 'Doubts', icon: <HelpCircle className="size-5" />, color: 'oklch(0.72 0 200)' },
  { tab: 'tests', label: 'Tests', icon: <FileText className="size-5" />, color: 'oklch(0.78 0 300)' },
  { tab: 'library', label: 'Library', icon: <BookOpen className="size-5" />, color: 'oklch(0.72 0 160)' },
  { tab: 'notes', label: 'Notes', icon: <StickyNote className="size-5" />, color: 'oklch(0.78 0 65)' },
  { tab: 'leaderboard', label: 'Ranks', icon: <Trophy className="size-5" />, color: 'oklch(0.82 0 85)' },
  { tab: 'analytics', label: 'Analytics', icon: <BarChart3 className="size-5" />, color: 'oklch(0.7 0 280)' },
];

/* ------------------------------------------------------------------ */
/*  HomePage                                                           */
/* ------------------------------------------------------------------ */

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] } },
};

export function HomePage() {
  const store = useDelta();
  const { profile, streak, xp, widgets, setTab } = store;
  const firstName = profile.name.split(' ')[0];

  const widgetDataMap = useMemo(
    () => Object.fromEntries(widgets.map((w) => [w.id, dataFor(w, store)])),
    [store, widgets],
  );

  return (
    <div className="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
      <AnimatePresence mode="wait">
        <motion.div
          key="home"
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="space-y-8"
        >
          {/* ── Header ─────────────────────────────────── */}
          <motion.div variants={itemVariants} className="flex items-center justify-between flex-wrap gap-4 relative">
            {/* Soft radial accent behind avatar/name area */}
            <span
              aria-hidden
              className="pointer-events-none absolute -left-10 -top-10 size-56 rounded-full opacity-60 -z-0"
              style={{
                background:
                  'radial-gradient(circle, color-mix(in oklch, var(--primary) 18%, transparent), transparent 70%)',
              }}
            />
            <div className="flex items-center gap-4 relative z-10">
              <Avatar name={profile.name} size={14} color={profile.avatarColor} ring />
              <div>
                <h1 className="text-2xl font-bold delta-text-gradient">
                  {greeting()}, {firstName}
                </h1>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Keep the momentum going
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 relative z-10">
              <GlassCard className="flex items-center gap-2 px-4 py-2">
                <Flame className="size-4 text-primary" />
                <span className="text-sm font-semibold tabular-nums">{streak}</span>
                <span className="text-xs text-muted-foreground">day streak</span>
              </GlassCard>

              <GlassCard className="flex items-center gap-2 px-4 py-2">
                <Sparkles className="size-4 text-primary" />
                <span className="text-sm font-semibold tabular-nums">{xp.toLocaleString()}</span>
                <span className="text-xs text-muted-foreground">XP</span>
              </GlassCard>

              {streak >= 7 && (
                <motion.div
                  animate={{
                    boxShadow: [
                      '0 0 0 0px color-mix(in oklch, var(--warning) 0%, transparent)',
                      '0 0 0 6px color-mix(in oklch, var(--warning) 30%, transparent)',
                      '0 0 0 0px color-mix(in oklch, var(--warning) 0%, transparent)',
                    ],
                  }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
                  className="rounded-full"
                >
                  <Badge variant="warning" size="md" className="gap-1">
                    <Flame className="size-3 delta-pulse-glow" /> On Fire
                  </Badge>
                </motion.div>
              )}
            </div>
          </motion.div>

          {/* ── Quick Stats Row ─────────────────────────── */}
          <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <GlassCard className="p-4 flex flex-col gap-1">
              <Stat label="Study hours" value="23.5" accent icon={<BarChart3 className="size-3.5" />} />
              {/* Weekly sparkline */}
              {(() => {
                const vals = WEEKLY_ACTIVITY.map((d) => d.minutes);
                const max = Math.max(...vals);
                const w = 100;
                const h = 28;
                const px = (i: number) => (i / (vals.length - 1)) * w;
                const py = (i: number) => h - (vals[i] / max) * (h - 4) - 2;
                const points = vals.map((_, i) => `${px(i)},${py(i)}`).join(' ');
                return (
                  <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-7 mt-1" preserveAspectRatio="none">
                    <polyline
                      points={points}
                      fill="none"
                      stroke="var(--primary)"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={0.7}
                    />
                    {vals.map((_, i) => (
                      <circle
                        key={i}
                        cx={px(i)}
                        cy={py(i)}
                        r="2"
                        fill="var(--primary)"
                        className="delta-sparkline-dot"
                      />
                    ))}
                  </svg>
                );
              })()}
            </GlassCard>
            <GlassCard className="p-4">
              <Stat label="Topics done" value="18" delta="+3" icon={<BookOpen className="size-3.5" />} />
            </GlassCard>
            <GlassCard className="p-4">
              <Stat label="Accuracy" value="83%" icon={<FileText className="size-3.5" />} />
            </GlassCard>
            <GlassCard className="p-4">
              <Stat label="Doubts asked" value="25" icon={<HelpCircle className="size-3.5" />} />
            </GlassCard>
          </motion.div>

          {/* ── Canvas with Widget Nodes ────────────────── */}
          <motion.div variants={itemVariants}>
            <div className="delta-ring-spin rounded-xl">
              <SectionTitle title="Dashboard" subtitle="Your personalized learning overview" icon={<Sparkles className="size-5" />} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
              {widgets.slice(0, 6).map((w) => (
                <Node
                  key={w.id}
                  widget={w}
                  data={widgetDataMap[w.id]}
                  onNavigate={setTab}
                />
              ))}
              {/* Study Timer — interactive widget, sits in the grid */}
              <StudyTimer />
              {widgets.slice(6).map((w) => (
                <Node
                  key={w.id}
                  widget={w}
                  data={widgetDataMap[w.id]}
                  onNavigate={setTab}
                />
              ))}
            </div>
          </motion.div>

          {/* ── Quick-launch rail ───────────────────────── */}
          <motion.div variants={itemVariants}>
            <SectionTitle title="Quick Launch" subtitle="Jump to any section" />
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mt-4">
              {QUICK_LAUNCH.map((q, i) => (
                <button
                  key={q.tab}
                  type="button"
                  onClick={() => setTab(q.tab)}
                  className={cn(
                    'delta-focusable delta-card-press delta-lit-edge delta-fade-in-up',
                    'flex flex-col items-center gap-2 p-4 rounded-2xl',
                    'transition-all duration-200 hover:-translate-y-0.5 hover:ring-1 hover:ring-white/5',
                  )}
                  style={{ backgroundColor: tint(q.color, 0.13), ['--di' as any]: i }}
                >
                  <span style={{ color: q.color }} className="transition-transform duration-200 hover:scale-110">{q.icon}</span>
                  <span className="text-xs font-medium text-foreground">{q.label}</span>
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
