'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  Clock,
  Flame,
  Calendar,
  Target,
  TrendingUp,
  Award,
  Zap,
} from 'lucide-react';
import {
  HEATMAP,
  WEAKNESS_RADAR,
  WEEKLY_ACTIVITY,
  SUBJECT_DISTRIBUTION,
} from '@/lib/data/seed';
import { useDelta } from '@/lib/store/delta';
import { cn, tint } from '@/lib/delta-utils';
import { useAnimatedNumber } from '@/hooks/use-animated-number';
import {
  GlassCard,
  SectionTitle,
  Stat,
  ProgressBar,
  Badge,
} from '@/lib/delta-ui';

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

const HEATMAP_LEVELS = [
  { bg: 'bg-white/[0.03]', label: '0' },
  { bg: 'bg-primary/20', label: '1' },
  { bg: 'bg-primary/40', label: '2' },
  { bg: 'bg-primary/60', label: '3' },
  { bg: 'bg-primary/90', label: '4' },
];

const SUBJECT_COLORS: Record<string, string> = {
  Physics: 'oklch(0.78 0 65)',
  Chemistry: 'oklch(0.72 0 160)',
  Math: 'oklch(0.8 0 300)',
};

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/* ------------------------------------------------------------------ */
/*  AnalyticsPage                                                      */
/* ------------------------------------------------------------------ */

export function AnalyticsPage() {
  const { streak, xp, quizAttempts } = useDelta();
  const [heatmapHover, setHeatmapHover] = useState<{ week: number; day: number; val: number } | null>(null);

  const totalMinutes = useMemo(
    () => WEEKLY_ACTIVITY.reduce((s, d) => s + d.minutes, 0),
    [],
  );
  const avgDaily = Math.round(totalMinutes / 7);

  // Weekly activity max for scaling
  const maxMinutes = Math.max(...WEEKLY_ACTIVITY.map((d) => d.minutes));

  // Heatmap: show last 4 weeks (4 rows × 7 columns)
  const recentHeatmap = HEATMAP.slice(-4);

  // Quiz stats
  const totalQuestions = quizAttempts.reduce((s, a) => s + a.total, 0);
  const totalCorrect = quizAttempts.reduce((s, a) => s + a.score, 0);
  const accuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

  // Animated count-up values for the headline stats (R8-A polish).
  // Declared after `accuracy`/`avgDaily` so all source values are in scope.
  const animatedHours = useAnimatedNumber(totalMinutes / 60, 900);
  const animatedAvgDaily = useAnimatedNumber(avgDaily, 700);
  const animatedStreak = useAnimatedNumber(streak, 800);
  const animatedAccuracy = useAnimatedNumber(accuracy, 800);

  // Best subject from weakness radar
  const sortedWeakness = [...WEAKNESS_RADAR].sort((a, b) => a.score - b.score);
  const weakest = sortedWeakness[0];
  const strongest = sortedWeakness[sortedWeakness.length - 1];

  return (
    <div className="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-6"
      >
        {/* ── Page header ────────────────────────── */}
        <motion.div variants={itemVariants}>
          <SectionTitle
            title="Analytics"
            subtitle="Understand your study patterns and performance"
            icon={<BarChart3 className="size-5" />}
          />
        </motion.div>

        {/* ── Study time overview ─────────────────── */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <GlassCard className="delta-shine delta-card-hover p-4 relative overflow-hidden">
            <div className="absolute -right-4 -top-4 size-16 rounded-full opacity-15" style={{ background: 'radial-gradient(circle, var(--primary), transparent 70%)' }} />
            {/* Custom layout (instead of <Stat>) so the value can use
                `.delta-text-gradient` for a subtle foreground→primary lift.
                Also carries `.delta-gradient-text` (primary→foreground) and
                `.delta-tick` (re-triggered via `key={totalMinutes}` when the
                underlying source changes — R10-D polish). */}
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <span className="[&_svg]:size-3.5 [&_svg]:shrink-0">
                  <Clock className="size-3.5" />
                </span>
                <span className="text-xs font-medium uppercase tracking-wider">Total hours</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span
                  key={totalMinutes}
                  className="text-xl font-bold tabular-nums leading-tight delta-text-gradient delta-gradient-text delta-tick"
                >
                  {animatedHours.toFixed(1)}
                </span>
              </div>
            </div>
          </GlassCard>
          <GlassCard className="delta-card-hover p-4">
            <Stat
              label="Avg daily"
              value={`${Math.round(animatedAvgDaily)}m`}
              icon={<Calendar className="size-3.5" />}
              valueClassName="delta-tick"
              valueKey={avgDaily}
            />
          </GlassCard>
          <GlassCard className="delta-card-hover p-4">
            <Stat
              label="Streak"
              value={`${Math.round(animatedStreak)}`}
              delta="days"
              icon={<Flame className="size-3.5" />}
              valueClassName="delta-tick"
              valueKey={streak}
            />
          </GlassCard>
          <GlassCard className="delta-card-hover p-4">
            <Stat
              label="Accuracy"
              value={`${Math.round(animatedAccuracy)}%`}
              icon={<Target className="size-3.5" />}
              valueClassName="delta-tick"
              valueKey={accuracy}
            />
          </GlassCard>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ── Weekly activity bar chart ───────────── */}
          <motion.div variants={itemVariants} className="lg:col-span-2">
            <GlassCard className="p-6 space-y-5 h-full">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="grid place-items-center size-7 rounded-lg bg-primary/15 text-primary">
                    <BarChart3 className="size-3.5" />
                  </span>
                  <h3 className="text-sm font-semibold text-foreground">Weekly Activity</h3>
                </div>
                <Badge variant="default" size="sm">This week</Badge>
              </div>

              {/* Bar chart */}
              <div className="flex items-end gap-2 sm:gap-3 h-44 pt-4">
                {WEEKLY_ACTIVITY.map((d, i) => {
                  const pct = maxMinutes > 0 ? (d.minutes / maxMinutes) * 100 : 0;
                  const isToday = i === WEEKLY_ACTIVITY.length - 1;
                  return (
                    <div key={d.day} className="flex-1 h-full flex flex-col items-center gap-2 group">
                      <span className="text-[0.6rem] text-muted-foreground tabular-nums opacity-0 group-hover:opacity-100 transition-opacity h-4">
                        {d.minutes}m
                      </span>
                      <div className="w-full relative flex-1">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${pct}%` }}
                          transition={{ duration: 0.6, delay: 0.2 + i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                          className="absolute bottom-0 w-full rounded-t-lg overflow-hidden transition-[filter] duration-200 group-hover:brightness-110"
                          style={{
                            background: isToday
                              ? 'linear-gradient(180deg, var(--primary), oklch(0.62 0 52))'
                              : 'linear-gradient(180deg, oklch(0.78 0 65 / 0.5), oklch(0.62 0 52 / 0.3))',
                            boxShadow: isToday ? '0 0 16px -2px oklch(0.78 0 65 / 0.5)' : 'none',
                          }}
                        >
                          {/* Inner highlight */}
                          <div className="absolute inset-x-0 top-0 h-1/3 bg-white/10" />
                        </motion.div>
                      </div>
                      <span className={cn(
                        'text-[0.6rem] font-medium h-4',
                        isToday ? 'text-primary' : 'text-muted-foreground',
                      )}>
                        {d.day}
                      </span>
                    </div>
                  );
                })}
              </div>
            </GlassCard>
          </motion.div>

          {/* ── Quick insights ─────────────────────── */}
          <motion.div variants={itemVariants}>
            <GlassCard className="p-6 space-y-4 h-full">
              <div className="flex items-center gap-2">
                <span className="grid place-items-center size-7 rounded-lg bg-primary/15 text-primary">
                  <Zap className="size-3.5" />
                </span>
                <h3 className="text-sm font-semibold text-foreground">Insights</h3>
              </div>

              <div className="space-y-3">
                {/* Strongest subject */}
                <div className="rounded-xl p-3 bg-white/[0.03] border border-border/40">
                  <div className="flex items-center gap-2 mb-1">
                    <Award className="size-3.5 text-success" />
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Strongest</span>
                  </div>
                  <p className="text-sm font-semibold text-foreground">{strongest.subject}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{Math.round(strongest.score * 100)}% mastery</p>
                </div>

                {/* Weakest subject */}
                <div className="rounded-xl p-3 bg-white/[0.03] border border-border/40">
                  <div className="flex items-center gap-2 mb-1">
                    <Target className="size-3.5 text-warning" />
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Focus area</span>
                  </div>
                  <p className="text-sm font-semibold text-foreground">{weakest.subject}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{Math.round(weakest.score * 100)}% mastery — needs work</p>
                </div>

                {/* XP trend */}
                <div className="rounded-xl p-3 bg-white/[0.03] border border-border/40">
                  <div className="flex items-center gap-2 mb-1">
                    <TrendingUp className="size-3.5 text-primary" />
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">XP earned</span>
                  </div>
                  <p className="text-sm font-semibold text-foreground">{xp.toLocaleString()} XP</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">+320 today</p>
                </div>

                {/* Next milestone — skeleton placeholder (computing).
                    `.delta-shimmer` (R10-D) layers a diagonal foreground-tinted
                    sweep alongside the existing `.delta-skeleton`. */}
                <div className="rounded-xl p-3 bg-white/[0.03] border border-border/40">
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="size-3.5 text-muted-foreground" />
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Next milestone</span>
                  </div>
                  <div className="delta-skeleton delta-shimmer h-3 w-3/4 mb-2" />
                  <div className="delta-skeleton delta-shimmer h-2.5 w-1/2" />
                </div>
              </div>
            </GlassCard>
          </motion.div>
        </div>

        {/* ── Subject distribution + Weakness radar ─ */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Subject distribution */}
          <motion.div variants={itemVariants}>
            <GlassCard className="p-6 space-y-4">
              <div className="flex items-center gap-2">
                <span className="grid place-items-center size-7 rounded-lg bg-primary/15 text-primary">
                  <BarChart3 className="size-3.5" />
                </span>
                <h3 className="text-sm font-semibold text-foreground">Subject Distribution</h3>
              </div>

              {/* Stacked bar */}
              <div className="flex h-3 rounded-full overflow-hidden">
                {SUBJECT_DISTRIBUTION.map((s, idx) => {
                  const total = SUBJECT_DISTRIBUTION.reduce((sum, x) => sum + x.value, 0);
                  const widthPct = (s.value / total) * 100;
                  return (
                    <motion.div
                      key={s.name}
                      initial={{ width: 0 }}
                      animate={{ width: `${widthPct}%` }}
                      transition={{ duration: 0.6, delay: 0.2 + idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full"
                      style={{ backgroundColor: s.color }}
                      title={`${s.name}: ${s.value}h`}
                    />
                  );
                })}
              </div>

              {/* Legend with bars */}
              <div className="space-y-3 pt-2">
                {SUBJECT_DISTRIBUTION.map((s, idx) => {
                  const maxVal = Math.max(...SUBJECT_DISTRIBUTION.map((x) => x.value));
                  const pct = (s.value / maxVal) * 100;
                  return (
                    <div key={s.name} className="delta-lit-edge delta-card-press hover:-translate-y-0.5 transition-transform space-y-1.5 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="size-2.5 rounded-sm" style={{ background: s.color }} />
                          <span className="text-sm text-foreground">{s.name}</span>
                        </div>
                        <span className="text-xs font-semibold text-foreground tabular-nums">{s.value}h</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.6, delay: 0.3 + idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: s.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </GlassCard>
          </motion.div>

          {/* Weakness radar */}
          <motion.div variants={itemVariants}>
            <GlassCard className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="grid place-items-center size-7 rounded-lg bg-primary/15 text-primary">
                    <Target className="size-3.5" />
                  </span>
                  <h3 className="text-sm font-semibold text-foreground">Mastery by Subject</h3>
                </div>
                <Badge variant="warning" size="sm">Needs attention</Badge>
              </div>

              <div className="space-y-4">
                {sortedWeakness.map((w) => {
                  const color = w.score >= 0.8 ? 'oklch(0.72 0 160)' : w.score >= 0.6 ? 'oklch(0.8 0 75)' : 'oklch(0.7 0 25)';
                  return (
                    <div key={w.subject} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-foreground font-medium">{w.subject}</span>
                        <span
                          className="text-xs font-bold tabular-nums"
                          style={{ color }}
                        >
                          {Math.round(w.score * 100)}%
                        </span>
                      </div>
                      <ProgressBar
                        value={w.score}
                        height={6}
                        color={color}
                      />
                    </div>
                  );
                })}
              </div>
            </GlassCard>
          </motion.div>
        </div>

        {/* ── Heatmap ─────────────────────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid place-items-center size-7 rounded-lg bg-primary/15 text-primary">
                  <Calendar className="size-3.5" />
                </span>
                <h3 className="text-sm font-semibold text-foreground">Study Heatmap</h3>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[0.6rem] text-muted-foreground">Less</span>
                {HEATMAP_LEVELS.map((lvl, i) => (
                  <span key={i} className={cn('size-3 rounded-sm', lvl.bg)} />
                ))}
                <span className="text-[0.6rem] text-muted-foreground">More</span>
              </div>
            </div>

            <div className="flex gap-3">
              {/* Day labels column */}
              <div className="flex flex-col gap-1 pt-0">
                {DAYS.map((d, i) => (
                  <span key={i} className="text-[0.55rem] text-muted-foreground/60 h-6 flex items-center">
                    {i % 2 === 0 ? d : ''}
                  </span>
                ))}
              </div>

              {/* Heatmap grid */}
              <div className="flex-1 space-y-1 relative">
                {recentHeatmap.map((week, wi) => (
                  <div key={wi} className="flex gap-1">
                    {week.map((val, di) => (
                      <span
                        key={di}
                        className={cn(
                          'delta-fade-in-up flex-1 aspect-square rounded-sm min-w-4 transition-all duration-150 cursor-default',
                          'hover:ring-1 hover:ring-primary/50 hover:scale-110 hover:shadow-[0_0_8px_color-mix(in_oklch,var(--primary)_55%,transparent)] hover:z-10 relative',
                          HEATMAP_LEVELS[val]?.bg ?? HEATMAP_LEVELS[0].bg,
                        )}
                        style={{ ['--di' as any]: Math.min(wi * 7 + di, 8) }}
                        onMouseEnter={() => setHeatmapHover({ week: wi, day: di, val })}
                        onMouseLeave={() => setHeatmapHover(null)}
                      />
                    ))}
                  </div>
                ))}

                {/* Hover tooltip */}
                {heatmapHover && (
                  <div
                    className="absolute z-20 pointer-events-none -top-2 left-1/2 -translate-x-1/2 -translate-y-full glass-strong rounded-lg px-2.5 py-1.5 shadow-lg whitespace-nowrap"
                  >
                    <p className="text-[0.65rem] font-semibold text-foreground">
                      {DAYS[heatmapHover.day]} · Week {heatmapHover.week + 1}
                    </p>
                    <p className="text-[0.6rem] text-muted-foreground">
                      {heatmapHover.val === 0
                        ? 'No activity'
                        : `${heatmapHover.val} session${heatmapHover.val > 1 ? 's' : ''} · ${heatmapHover.val * 45}m`}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom day labels */}
            <div className="flex gap-1 pl-7">
              {DAYS.map((d, i) => (
                <span key={i} className="flex-1 text-center text-[0.55rem] text-muted-foreground">
                  {d}
                </span>
              ))}
            </div>

            {/* Summary */}
            <div className="flex items-center justify-between pt-2 border-t border-border/40 text-xs">
              <span className="text-muted-foreground">
                <span className="text-foreground font-semibold">28 days</span> tracked
              </span>
              <span className="text-muted-foreground">
                <span className="text-foreground font-semibold">
                  {recentHeatmap.flat().filter((v) => v > 0).length}
                </span>{' '}
                active days
              </span>
            </div>
          </GlassCard>
        </motion.div>
      </motion.div>
    </div>
  );
}
