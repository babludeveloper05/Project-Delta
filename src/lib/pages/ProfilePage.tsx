'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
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
} from 'lucide-react';
import { useDelta } from '@/lib/store/delta';
import { cn } from '@/lib/delta-utils';
import { useAnimatedNumber } from '@/hooks/use-animated-number';
import { fmtRelative } from '@/lib/data/seed';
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
import { LEADERBOARD, ACHIEVEMENTS } from '@/lib/data/seed';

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
  const { profile, streak, xp, quizAttempts, studySessions, setTab } = store;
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

  // ── Streak heatmap data (deterministic 30-day grid) ───────────────
  // Derives a stable "activity level" per day for the last 30 days from
  // streak, studySessions, and quizAttempts. The level (0..4) drives the
  // cell opacity. Uses a deterministic PRNG (mulberry32) seeded by streak
  // so the pattern is stable across renders (avoids hydration mismatches
  // that would arise from Math.random()).
  const heatmap = useMemo(() => {
    // mulberry32 — deterministic PRNG, returns a function that yields 0..1
    const makeRand = (seed: number) => {
      let a = seed >>> 0;
      return () => {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };
    const rand = makeRand(streak * 2654435761);

    // Bucket real user activity by day (last 30 days, oldest→newest).
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const buckets: { count: number; isToday: boolean }[] = [];
    for (let i = 29; i >= 0; i--) {
      buckets.push({ count: 0, isToday: i === 0 });
    }
    const within30 = (ts: number) => ts >= now - 30 * dayMs;
    const bucketIdx = (ts: number) => 29 - Math.floor((now - ts) / dayMs);

    for (const s of studySessions) {
      if (!within30(s.completedAt)) continue;
      const idx = bucketIdx(s.completedAt);
      if (idx >= 0 && idx < 30) buckets[idx].count++;
    }
    for (const q of quizAttempts) {
      if (!within30(q.takenAt)) continue;
      const idx = bucketIdx(q.takenAt);
      if (idx >= 0 && idx < 30) buckets[idx].count++;
    }

    // Convert raw counts to a 0..4 activity level.
    // The most recent `streak` days are guaranteed at least level 2 (current
    // streak); real activity (sessions + quizzes) lifts further; small
    // deterministic noise fills the gaps so the grid looks organic.
    return buckets.map((b, i) => {
      const daysAgo = 29 - i;
      const streakBoost = daysAgo < streak ? 2 : 0;
      const activityBoost =
        b.count >= 3 ? 4 : b.count === 2 ? 3 : b.count === 1 ? 2 : 0;
      const noise = Math.floor(rand() * 2); // 0 or 1
      const level = Math.min(4, Math.max(streakBoost, activityBoost) + (activityBoost > 0 ? noise : 0));
      return { ...b, level };
    });
  }, [streak, studySessions, quizAttempts]);

  const activeDays = heatmap.filter((d) => d.level > 0).length;
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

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
                  return (
                    <div
                      key={i}
                      onMouseEnter={() => setHoveredDay(i)}
                      onMouseLeave={() => setHoveredDay(null)}
                      className={cn(
                        'aspect-square rounded-sm transition-all duration-150 cursor-default',
                        d.isToday && 'ring-1 ring-primary ring-offset-1 ring-offset-background',
                        isActive && 'scale-125 ring-1 ring-primary/60 z-10',
                      )}
                      style={{
                        backgroundColor:
                          d.level === 0
                            ? 'oklch(0.32 0 0 / 0.55)'
                            : `color-mix(in oklch, var(--primary) ${d.level * 25}%, oklch(0.32 0 0))`,
                      }}
                    >
                      {/* Tooltip */}
                      {isActive && (
                        <div
                          role="tooltip"
                          className="absolute left-1/2 -translate-x-1/2 -translate-y-full top-0 z-20 px-2 py-1 rounded-md glass-strong border border-white/10 shadow-lg whitespace-nowrap pointer-events-none"
                        >
                          <p className="text-[0.65rem] font-semibold text-foreground">
                            {d.isToday ? 'Today' : `${30 - i} days ago`}
                          </p>
                          <p className="text-[0.6rem] text-muted-foreground">
                            {d.level === 0
                              ? 'No activity'
                              : d.level >= 3
                                ? 'High activity'
                                : 'Some activity'}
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
    </div>
  );
}
